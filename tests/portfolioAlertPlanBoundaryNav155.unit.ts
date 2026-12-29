import assert from 'node:assert/strict';
import { InvestmentDecisionEngine, PortfolioCandidateGate, PortfolioPositionHealthService, evaluatePortfolioDecision, buildPortfolioExecutionPlan, applyTaxAwareExecutionOverlay, type AssetUniverseScanResult } from '../src/investment/decision';
import { portfolioForLiveValuation } from '../src/investment/decision/liveFundValuation';
import { applyStrategicCoreAlertProtection, planManagementEvents, portfolioDailyRows } from '../server/portfolioManagementAlerts';
import { formatTelegramPortfolioDailyMessages, formatTelegramManagementMessages } from '../server/telegramNotifier';
// All bars and holdings fabricated for deterministic tests. Mock provider REAL
// tag solely exercises the production gate as in investmentDecision.unit.ts.
// A separately checked unmodified SYNTHETIC tag must still be rejected. Never
// publish this fixture as market evidence, make a request, or execute a plan.
const good={assetId:'FUND_VANGUARD_GLOBAL',isin:'IE00B03HD191',ticker:'IE00B03HD191',name:'Synthetic global destination',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'} as const;
const bad={assetId:'FUND_VANGUARD_ESG_DEVELOPED',isin:'IE00B5456744',ticker:'IE00B5456744',name:'Synthetic incumbent',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'} as const;
const start=Date.UTC(2025,0,1),asOf=new Date(start+319*86400000).toISOString().slice(0,10),now=new Date(asOf+'T12:00:00Z');
const market=[good,bad].map((asset,j)=>{
 const bars=Array.from({length:320},(_,i)=>{const mult=j?0.9975:1.002;const close=100/mult**(319-i);return{timestamp:new Date(start+i*86400000).toISOString(),open:close*.999,high:close*1.001,low:close*.998,close,volume:0};});
 const mom=(n:number)=>(bars.at(-1)!.close/bars.at(-1-n)!.close-1)*100;
 return {asset,bars,candidate:{asset,status:'ACCEPTED',bars:320,asOfDate:asOf,lastClose:100,momentum20Pct:mom(20),momentum60Pct:mom(60),momentum120Pct:mom(120),annualizedVolatilityPct:10,maxDrawdownPct:j?55:0,score:mom(120)}};
});
const dataset={timeframe:'1d',assets:market.map(x=>({assetId:x.asset.assetId,ticker:x.asset.ticker,name:x.asset.name,currency:'EUR',bars:x.bars,provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ADAPTER',symbol:x.asset.ticker,isReproducible:false,datasetFingerprint:'SYNTHETIC_TEST_ONLY'}}))};
const scan={candidates:market.map(x=>x.candidate),selected:market.map(x=>x.candidate),acceptedDataset:dataset,dataset,scanned:2,accepted:2,rejected:0,rejectionCounts:{}} as unknown as AssetUniverseScanResult;
const portfolio={portfolioDataVersion:2,cashEur:2000,holdings:[],funds:[{id:'incumbent',name:bad.name,isin:bad.isin,category:'GLOBAL_EQUITY' as const,investedEur:16000,currentValueEur:8000,acquisitionDate:'2025-01-01',units:80,transferable:true}],updatedAt:now.toISOString()};
const oldFetch=globalThis.fetch;globalThis.fetch=async()=>{throw Error('NETWORK_FORBIDDEN_SYNTHETIC_FIXTURE')};
let checks=0;
function eq(a:unknown,b:unknown,reason:string){assert.deepEqual(a,b,reason);checks++}
try {
 const gate=PortfolioCandidateGate.apply(scan,2.5,12);eq(gate.scan.selected.map(x=>x.asset.assetId),[good.assetId],'real gate selected synthetic rising destination');
 assert.throws(()=>InvestmentDecisionEngine.decide({...gate.scan.dataset,assets:gate.scan.dataset.assets.map(a=>({...a,provenance:{sourceType:'SYNTHETIC',isReproducible:true}}))},{capitalEur:2000,riskProfile:'MEDIUM',horizonYears:3},now),/exclusivamente datos REAL/);checks++;
 const health=await PortfolioPositionHealthService.evaluate(portfolio,gate.scan,2.5,{executionHistory:[],taxLotsByTicker:{}});
 console.log('SYNTHETIC raw health',health.positions.map(p=>[p.action,p.reason]));
 eq(health.positions[0].action,'EXIT','real classifier with synthetic broken core');
 const alertHealth=structuredClone(health);applyStrategicCoreAlertProtection(alertHealth,scan,portfolio);eq(alertHealth.positions[0].action,'WATCH','existing private health layer');
 const event=planManagementEvents(alertHealth.positions,{}).actionEvents;eq(event[0].action,'WATCH','private event');
 const daily=formatTelegramPortfolioDailyMessages({localDate:asOf,marketDate:asOf,rows:portfolioDailyRows(alertHealth.positions),totalPositions:1})[0].text;
 const management=formatTelegramManagementMessages({marketDate:asOf,actionEvents:event})[0].text;
 for(const text of [daily,management]){assert.match(text,/VIGILAR/);assert.match(text,/no se ha calculado la decisión de Inicio con tu perfil de riesgo y horizonte/);assert.match(text,/VIGILAR no descarta un traspaso del core/);checks+=3;}
 const results=[];
 for(const riskProfile of ['LOW','MEDIUM','HIGH'] as const)for(const horizonYears of [1,3,5] as const){
  const marketDecision=InvestmentDecisionEngine.decide(gate.scan.dataset,{capitalEur:2000,riskProfile,horizonYears},now);
  const valuation=portfolioForLiveValuation(portfolio,health);
  const canonicalInput={portfolio:valuation,scan:gate.scan,decision:marketDecision,positionHealth:health.byKey,cashBenchmarkAnnualPct:2.5};
  let baselineSelection: any;
  const baseline=evaluatePortfolioDecision(canonicalInput,{onCoreSelection:(_i,c)=>{baselineSelection=c;}});
  const held=baseline.existingPositions.find(x=>x.id==='incumbent')!;
  eq(held.action,'HOLD','observed live identity mismatch, not desired behavior');eq(baselineSelection.incumbentState,'DEGRADED','selector cannot see EXIT under record/ISIN key');
  eq(Object.keys(health.byKey).sort(),[bad.isin,'incumbent'].sort(),'actual health map identity');
  // Counterfactual identity alias ONLY in a synthetic in-memory test; do not
  // modify live data or selector. Exact single position, same ISIN, same asset.
  const aliased={...health.byKey,[bad.assetId]:health.byKey.incumbent};
  let counterSelection:any;
  const canonical=evaluatePortfolioDecision({...canonicalInput,positionHealth:aliased},{onCoreSelection:(_i,c)=>{counterSelection=c;}});
  const protectedPosition=canonical.existingPositions.find(x=>x.id==='incumbent')!;
  eq(counterSelection.incumbentState,'BROKEN','counterfactual exact asset identity visible');eq(protectedPosition.action,'EXIT','counterfactual structural transfer');eq(protectedPosition.rotationChallengerAssetId,good.assetId,'counterfactual destination');
  const raw=buildPortfolioExecutionPlan({portfolio:valuation,scan:gate.scan,decisionAsOf:asOf,portfolioDecision:canonical,cashBenchmarkAnnualPct:2.5});
  const tax=applyTaxAwareExecutionOverlay({plan:raw,portfolio:valuation,portfolioDecision:canonical,scan:gate.scan,horizonYears,taxSettings:{priorSavingsTaxableBaseEur:0,contextConfirmed:true},currentValueByKey:{incumbent:8000}});
  const transfer=tax.lines.find(x=>x.action==='TRANSFER_FUND');eq(transfer?.amountEur,8000,'synthetic paired transfer, no execution');eq(transfer?.targetAssetId,good.assetId,'plan target');
  results.push({riskProfile,horizonYears,health:alertHealth.positions[0].action,actualLive:held.action,aliasCounterfactual:protectedPosition.action,method:marketDecision.recommendedMethod,residual:canonical.residualPlannedCashEur,lines:tax.lines.map(line=>({action:line.action,amount:line.amountEur,target:line.targetAssetId}))});
 }
 console.log('SYNTHETIC comparison',JSON.stringify(results));console.log('NAV155 '+checks+' assertions PASS');
} finally {globalThis.fetch=oldFetch;}
