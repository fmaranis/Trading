import assert from 'node:assert/strict';
import { InvestmentDecisionEngine,PortfolioCandidateGate,evaluatePortfolioDecision,buildPortfolioExecutionPlan,applyTaxAwareExecutionOverlay, type AssetUniverseScanResult } from '../src/investment/decision';
import { applyPortfolioExecutionLine } from '../src/investment/decision/portfolioStateExecution';
import { applyBrokerAvailabilityOverlay } from '../src/components/MarketUtilityDashboard';
import { applyCurrentCashFundingReview } from '../src/investment/decision/executionFundingReview';
const base=process.env.NAV160_BASELINE==='1';
const core={assetId:'FUND_VANGUARD_GLOBAL',isin:'IE00B03HD191',ticker:'IE00B03HD191',name:'Synthetic global destination',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'} as const;
const etf={assetId:'SYNTH_TACTICAL_A',ticker:'SYNTHA.DE',name:'Synthetic tactical ETF',category:'TECHNOLOGY',currency:'EUR',instrumentType:'ETF_ETC'} as const;
const second={assetId:'SYNTH_TACTICAL_B',ticker:'SYNTHB.DE',name:'Synthetic tactical ETF B',category:'SMALL_CAP',currency:'EUR',instrumentType:'ETF_ETC'} as const;
const fund={assetId:'SYNTH_TACTICAL_C',isin:'SYNTH_C',ticker:'SYNTH_C',name:'Synthetic fund C',category:'EUROPE_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'} as const;
const start=Date.UTC(2025,0,1),asOf=new Date(start+319*86400000).toISOString().slice(0,10),now=new Date(asOf+'T12:00:00Z');
const market=[core,etf,second,fund].map((asset,j)=>{const bars=Array.from({length:320},(_,i)=>{const mult=j?0.999:1.002;const close=100/mult**(319-i);return{timestamp:new Date(start+i*86400000).toISOString(),open:close*.999,high:close*1.001,low:close*.998,close,volume:0};});const mom=(n:number)=>(bars.at(-1)!.close/bars.at(-1-n)!.close-1)*100;return {asset,bars,candidate:{asset,status:'ACCEPTED',bars:320,asOfDate:asOf,lastClose:100,momentum20Pct:mom(20),momentum60Pct:mom(60),momentum120Pct:mom(120),annualizedVolatilityPct:10,maxDrawdownPct:j?25:0,score:mom(120)}};});
const dataset={timeframe:'1d',assets:market.map(x=>({assetId:x.asset.assetId,ticker:x.asset.ticker,name:x.asset.name,currency:'EUR',bars:x.bars,provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ADAPTER',symbol:x.asset.ticker,isReproducible:false,datasetFingerprint:'SYNTHETIC_NAV160'}}))};
const scan0={candidates:market.map(x=>x.candidate),selected:market.map(x=>x.candidate),acceptedDataset:dataset,dataset,scanned:4,accepted:4,rejected:0,rejectionCounts:{}} as unknown as AssetUniverseScanResult;
const {scan}=PortfolioCandidateGate.apply(scan0,2.5,12);
const storage:Record<string,string>={}; Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{getItem:(key:string)=>storage[key]??null}}});const oldFetch=globalThis.fetch; globalThis.fetch=async()=>{throw Error('NETWORK_FORBIDDEN_TEST')};
const cases=[{name:'REDUCE unknown FIFO',cash:0,staged:0,reduce:true},{name:'REDUCE with independent cash',cash:2000,staged:500,reduce:true},{name:'REDUCE exact cost FIFO',cash:0,staged:0,reduce:true,validLots:true},{name:'two origins REDUCE and EXIT',cash:1000,staged:0,reduce:true,exit:true},{name:'structural EXIT alone',cash:0,staged:0,exit:true},{name:'fund transfer and independent cash',cash:2000,staged:0,fund:true},{name:'broker destination veto',cash:1000,staged:0,reduce:true,broker:true},{name:'new cash only',cash:2000,staged:0}];
let checks=0;const eq=(a:unknown,b:unknown,msg:string)=>{assert.deepEqual(a,b,msg);checks++};const out:any[]=[];
try{for(const c of cases){
 const holdings=[...(c.reduce?[{ticker:etf.ticker,shares:80}]:[]),...(c.exit?[{ticker:second.ticker,shares:30}]:[])];const funds=c.fund?[{id:'fund_c',isin:fund.isin,name:fund.name,category:'OTHER' as const,investedEur:2000,acquisitionDate:'2025-01-01',currentValueEur:3000,units:30,transferable:true}]:[];
 const portfolio={portfolioDataVersion:2,cashEur:c.cash,holdings,funds,stagedCapitalPlan:{availableEur:c.staged,horizonMonths:12,preferredMode:'MONTHLY' as const},updatedAt:now.toISOString()};
 const h=(key:string,name:string,action:string,value:number)=>({key,label:name,tickerOrIsin:key,action,reason:'Synthetic isolated health fixture',source:'ACCEPTED_REAL_SERIES',currency:'EUR',currentUnitPrice:100,currentValueEur:value,consensusScore:-2,favorableVotes:1,unfavorableVotes:2,structuralDowntrend:false,excessVsCashPctPoints:-1,suggestedReductionPct:action==='REDUCE'?50:100});
 const health:any={...(c.reduce?{[etf.ticker]:h(etf.ticker,etf.name,'REDUCE',8000)}:{}),...(c.exit?{[second.ticker]:h(second.ticker,second.name,'EXIT',3000)}:{}),...(c.fund?{fund_c:h('fund_c',fund.name,'EXIT',3000)}:{})};
 const decision=InvestmentDecisionEngine.decide(scan.dataset,{capitalEur:Math.max(1,c.cash+c.staged),riskProfile:'MEDIUM',horizonYears:3},now);
 const canonical=evaluatePortfolioDecision({portfolio,scan,decision,positionHealth:health,cashBenchmarkAnnualPct:2.5});
 if(c.reduce){const p=canonical.existingPositions.find(x=>x.id===etf.ticker)!;eq(p.action,'REDUCE','actual canonical REDUCE');eq(p.rotationChallengerAssetId,core.assetId,'actual return to core');}
 if(c.exit){const p=canonical.existingPositions.find(x=>x.id===second.ticker)!;eq(p.action,'EXIT','actual canonical EXIT');eq(p.rotationChallengerAssetId,core.assetId,'actual EXIT to core');}
 storage.custodia_spanish_tax_lots_v1=JSON.stringify(c.validLots?{[etf.ticker]:[{shares:80,acquisitionCostEur:8000,acquisitionDate:'2025-01-01'}]}:{});
 storage.custodia_myinvestor_manual_availability_v1=JSON.stringify(c.broker?{[core.isin]:{isinOrTicker:core.isin,value:'UNAVAILABLE',confirmedAt:now.toISOString()}}:{});
 const raw=buildPortfolioExecutionPlan({portfolio,scan,decisionAsOf:asOf,portfolioDecision:canonical,cashBenchmarkAnnualPct:2.5});
 const tax=applyTaxAwareExecutionOverlay({plan:raw,portfolio,portfolioDecision:canonical,scan,horizonYears:3,taxSettings:{priorSavingsTaxableBaseEur:0,contextConfirmed:false}});
 const overlay=applyBrokerAvailabilityOverlay(tax,scan);
 const broker=base?overlay:applyCurrentCashFundingReview(overlay,portfolio,canonical);
 if(!base){
  const dependent=Boolean(c.reduce||c.exit);
  if(!c.broker&&dependent)eq(broker.lines.find(x=>x.targetAssetId===core.assetId)?.action,'REVIEW','dependent cash purchase waits for settlement');
  if(c.fund||(!dependent&&!c.broker))eq(broker,overlay,'independent cash and transfers unchanged');
  eq(broker.lines.map(x=>x.amountEur),overlay.lines.map(x=>x.amountEur),'no resizing');
  eq(broker.lines.filter(x=>x.sourceId),overlay.lines.filter(x=>x.sourceId),'no change risk exit or other source');
 }
 const buy=broker.lines.find(x=>x.targetAssetId===core.assetId&&x.action==='SUBSCRIBE_FUND');
 const sale=broker.lines.find(x=>x.sourceId===etf.ticker);
 const transfer=broker.lines.find(x=>x.action==='TRANSFER_FUND');
 if(c.reduce&&!c.validLots)eq(sale?.action,'REVIEW','actual tax veto');
 if(c.validLots)eq(sale?.action,'SELL_ETF','known cost sale preserved');
 if(c.fund)eq(transfer?.amountEur,3000,'paired transfer retained');
 if(c.broker)eq(buy,undefined,'broker veto retained');
 if(!base&&!c.broker&&(c.reduce||c.exit))eq(buy,undefined,'registration not offered for unfunded purchase');
 let registration:string|null=null;
 // Pure state function only on a fictitious in-memory copy, no actual registration.
 if(buy){try{const receipt=applyPortfolioExecutionLine(portfolio,buy);registration=String(receipt.liquidityAfterEur);}catch(err){registration=String(err);}}
 const simple=(p:typeof raw)=>p.lines.map(x=>({action:x.action,source:x.sourceId??null,target:x.targetAssetId??null,amount:x.amountEur,fee:x.estimatedFeeEur??0,tax:x.taxNote?.includes('UNKNOWN_COST_BASIS')?'UNKNOWN':null}));
 if(c.validLots){
  const settled=applyPortfolioExecutionLine(portfolio,sale!).portfolio;
  const recalc=evaluatePortfolioDecision({portfolio:settled,scan,decision,positionHealth:{[etf.ticker]:h(etf.ticker,etf.name,'HOLD',4000)} as any,cashBenchmarkAnnualPct:2.5});
  const raw2=buildPortfolioExecutionPlan({portfolio:settled,scan,decisionAsOf:asOf,portfolioDecision:recalc,cashBenchmarkAnnualPct:2.5});
  const plan2=applyCurrentCashFundingReview(applyBrokerAvailabilityOverlay(applyTaxAwareExecutionOverlay({plan:raw2,portfolio:settled,portfolioDecision:recalc,scan,horizonYears:3,taxSettings:{priorSavingsTaxableBaseEur:0,contextConfirmed:false}}),scan),settled,recalc);
  eq(settled.cashEur,3995.2,'actual fee net received');
  const next=plan2.lines.find(x=>x.targetAssetId===core.assetId&&x.action==='SUBSCRIBE_FUND');
  assert.ok(next&&next.amountEur!=null&&next.amountEur<=settled.cashEur-recalc.targetCashEur+1e-8);checks++;
  out.push({name:'recompute after synthetic confirmed sale',cash:settled.cashEur,targetCash:recalc.targetCashEur,lines:simple(plan2)});
 }
 out.push({name:c.name,cash:c.cash,staged:c.staged,targetCash:canonical.targetCashEur,plannedRotationProceeds:canonical.plannedRotationProceedsEur,contributions:canonical.contributions.map(x=>({assetId:x.assetId,amount:x.amountEur,stage:x.positionStage})),raw:simple(raw),tax:simple(tax),broker:simple(broker),registration});
}
console.log(JSON.stringify({checks,out},null,2));}finally{globalThis.fetch=oldFetch;delete (globalThis as any).window;}
