import assert from 'node:assert/strict';
import { runDynamicReplayWithRotationExperiment } from '../src/investment/decision/replayRotationPolicyExperiment';
import { DynamicHistoricalReplayEngine } from '../src/investment/decision/dynamicHistoricalReplay';
import { createReplayCashBookCapture,readReplayCashBookCapture } from '../src/investment/decision/replayCashBookCapture';
import { applyReplayAuditEngineValuation } from '../src/investment/decision/replayAuditEngineValuation';
import { hasCurrentReplayAuditValuation,REPLAY_AUDIT_VALUATION_VERSION } from '../src/investment/decision/replayAuditValuationVersion';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
const date=(i:number)=>new Date(Date.UTC(2023,1,i+1)).toISOString();
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic instrument',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'ETF_ETC'}];
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...catalog[0],bars:Array.from({length:400},(_,i)=>{const price=100+Math.max(0,i-250)*.5;return {timestamp:date(i),open:price,high:price,low:price,close:price,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV115'}}]};
let n=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);n++};const ck=(b:unknown)=>{assert.ok(b);n++};const near=(a:number,b:number)=>ck(Math.abs(a-b)<1e-8);
const base={dataset,catalog,startDate:date(0).slice(0,10),frequency:'WEEKLY' as const,initialCapitalEur:10000,riskProfile:'MEDIUM' as const,horizonYears:3 as const,cashBenchmarkAnnualPct:8,minimumBars:252,taxSettings:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}};
for(const mode of ['FIXED_USER_RATE','HISTORICAL_ECB_DFR_FLOOR_0'] as const)for(const tax of [false,true])for(const cashEur of [0,5000,10000]){
 const input={...base,cashBenchmarkMode:mode,taxSettings:{contextConfirmed:tax,priorSavingsTaxableBaseEur:5990},initialPortfolio:{source:'MANUAL' as const,cashEur,allocations:cashEur<10000?[{assetId:'A',amountEur:10000-cashEur}]:[]}};
 const result=runDynamicReplayWithRotationExperiment(input,'CORE_ARCHITECTURE_V1');
 const hold=runDynamicReplayWithRotationExperiment({...input,simulationMode:'HOLD_ONLY'},'CORE_ARCHITECTURE_V1');
 eq(result.staticBuyHoldFinalEur,hold.finalValueEur);eq(result.staticBuyHoldReturnPct,hold.totalReturnPct);
 eq(result.excessFinalEurVsStatic,result.finalValueEur-hold.finalValueEur);
 eq(result.excessReturnVsStaticPctPoints,result.totalReturnPct-hold.totalReturnPct);
 eq(hold.decisions,0);eq(hold.executedBuys,0);eq(hold.totalFeesEur,0);
 const token=createReplayCashBookCapture(),captured=runDynamicReplayWithRotationExperiment({...input,researchCashBookCapture:token},'CORE_ARCHITECTURE_V1');
 eq(captured,result);
 // Worker correction uses engine anchors only; this independently booked comparator stays exact.
 const projected=applyReplayAuditEngineValuation(captured,input,token);
 eq(projected.staticBuyHoldFinalEur,hold.finalValueEur);eq(projected.staticBuyHoldReturnPct,hold.totalReturnPct);
 eq(projected.finalValueEur,result.finalValueEur);eq(projected.totalEstimatedTaxEur,result.totalEstimatedTaxEur);
 ck(readReplayCashBookCapture(token).length>0);
 if(cashEur===0)eq(hold.finalValueEur,17450);
 if(mode==='FIXED_USER_RATE'&&!tax&&cashEur>0){
  // Independent closed-form net interest at the actual year boundaries, not daily observations.
  const day=(x:string,y:string)=>(Date.parse(y)-Date.parse(x))/86400000;
  const grow=(c:number,a:string,b:string)=>c*(1+.81*(Math.pow(1.08,day(a,b)/365)-1));
  const residual=grow(grow(cashEur,input.startDate,'2024-01-01'),'2024-01-01',hold.endDate);
  near(hold.finalValueEur,(10000-cashEur)*1.745+residual);
  ck(Math.abs((hold.equityPath.at(-1)?.equityEur??0)-hold.finalValueEur)>.1); // legacy chart discrepancy, not comparator
 }
}
for(const mode of ['FIXED_USER_RATE','HISTORICAL_ECB_DFR_FLOOR_0'] as const){
 const input={...base,cashBenchmarkMode:mode,initialPortfolio:{source:'MANUAL' as const,cashEur:5000,allocations:[{assetId:'A',amountEur:5000}]},externalCashFlows:[{id:'in',date:'2023-02-05',amountEur:200},{id:'out',date:'2023-10-10',amountEur:-75}]};
 const result=DynamicHistoricalReplayEngine.run(input),hold=DynamicHistoricalReplayEngine.run({...input,simulationMode:'HOLD_ONLY'});
 eq(result.appliedExternalCashFlows,hold.appliedExternalCashFlows);
 near(result.staticBuyHoldFinalEur!,hold.finalValueEur);near(result.staticBuyHoldReturnPct!,hold.totalReturnPct);
 eq(result.structuralCoreBenchmarkFinalEur,null);eq(hold.structuralCoreBenchmarkFinalEur,null);
}
eq(REPLAY_AUDIT_VALUATION_VERSION,'ENGINE_BOOKED_CASH_V3');
eq(hasCurrentReplayAuditValuation({engineValuationVersion:'ENGINE_BOOKED_CASH_V2'}),false);
eq(hasCurrentReplayAuditValuation({engineValuationVersion:'ENGINE_BOOKED_CASH_V1'}),false);
eq(hasCurrentReplayAuditValuation({engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION}),true);
console.log('NAV115',n,'checks PASS; seeded comparator equals actual HOLD_ONLY, independent cash and flow chronology, no engine-anchor reuse');
