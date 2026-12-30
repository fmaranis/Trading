import assert from'node:assert/strict';
import {beginReplayCashContext,endReplayCashContext,activeReplayCashContextSnapshot,readReplayEngineCashLedger,resolveReplayAwareCashBenchmarkAnnualPct,assessAgainstCashBenchmark,recordActiveReplayRealizedGain,setActiveReplayCashDate,beginIndependentReplayCashPath} from '../src/investment/decision/cashBenchmark';
import {accrueRemuneratedCash} from '../src/investment/decision/remuneratedCash';
import {buildReplayChunkReceipt,replayChunkReceiptMatches} from '../src/investment/decision/replayChunkReceipt';
import {REPLAY_AUDIT_VALUATION_VERSION} from '../src/investment/decision/replayAuditValuationVersion';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
let n=0;
beginReplayCashContext({mode:'HISTORICAL_ECB_DFR_FLOOR_0',fixedAnnualPct:2.5,startDate:'2022-09-14',taxSettings:{contextConfirmed:true,priorSavingsTaxableBaseEur:0}});
try {
 recordActiveReplayRealizedGain(100); const before=readReplayEngineCashLedger()!;
 assert.equal(resolveReplayAwareCashBenchmarkAnnualPct(2.5,'2022-09-13'),0);n++;
 assert.equal(assessAgainstCashBenchmark({momentum120Pct:5}).benchmarkAnnualPct,0);n++;
 assert.deepEqual(readReplayEngineCashLedger(),before);n++;
 assert.equal(activeReplayCashContextSnapshot()?.currentDate,'2022-09-14');n++;
 const v=accrueRemuneratedCash(1000,2.5,'2022-09-14','2022-09-15');
 const expectedGross=1000*(Math.pow(1.0075,1/365)-1);
 assert.ok(Math.abs(v.interestEur-expectedGross)<1e-10);n++;
 assert.ok(Math.abs(readReplayEngineCashLedger()!.grossInterestEur-expectedGross)<1e-10);n++;
 assert.equal(resolveReplayAwareCashBenchmarkAnnualPct(2.5),0.75);n++;
 assert.equal(activeReplayCashContextSnapshot()?.currentDate,'2022-09-15');n++;
 beginIndependentReplayCashPath('2022-09-14');assert.equal(readReplayEngineCashLedger(),null);n++;
 assert.equal(resolveReplayAwareCashBenchmarkAnnualPct(2.5),.75);n++;
} finally {endReplayCashContext();}
beginReplayCashContext({mode:'FIXED_USER_RATE',fixedAnnualPct:5,startDate:'2022-10-01'});
try {setActiveReplayCashDate('2022-09-30');assert.equal(readReplayEngineCashLedger(),null);n++;} finally{endReplayCashContext();}
// Actual worker, isolated synthetic data. Missing requested observation after causal warm-up.
const messages:any[]=[];let requests=0;globalThis.fetch=async()=>{requests++;throw Error('NETWORK_DISABLED')};
const scope={onmessage:null as any,postMessage:(msg:unknown)=>messages.push(msg)};
Object.defineProperty(globalThis,'self',{value:scope,configurable:true});
Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
await import('../src/workers/historicalReplayAudit.worker');
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const core:AssetUniverseItem={assetId:'FUND_VANGUARD_GLOBAL',ticker:'SYNTH_GLOBAL',isin:'SYNTH_GLOBAL',name:'Synthetic Global',currency:'EUR',category:'GLOBAL_EQUITY',instrumentType:'MUTUAL_FUND'};
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...core,bars:Array.from({length:310},(_,i)=>({timestamp:date(i)+'T00:00:00Z',open:40+i/10,high:40+i/10,low:40+i/10,close:40+i/10,volume:1000})),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:core.ticker,datasetFingerprint:'NAV172',isReproducible:true}}]};
const gap={...dataset,assets:dataset.assets.map(a=>({...a,bars:a.bars.filter(b=>b.timestamp.slice(0,10)!==date(300))}))};
let id=0;
for(const frequency of ['DAILY','WEEKLY','MONTHLY','QUARTERLY'] as const)for(const mode of ['CUSTODIA_ENGINE','HOLD_ONLY'] as const)for(const rate of [0,5]){
 const cfg={startDate:date(300),frequency,initialCapitalEur:1000,cashBenchmarkMode:'FIXED_USER_RATE' as const,cashBenchmarkAnnualPct:rate,valuationTaxSettings:{contextConfirmed:false,priorSavingsTaxableBaseEur:0},initialPortfolioSource:'ZERO' as const,simulationMode:mode};
 await scope.onmessage({data:{...cfg,type:'INIT',engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION,dataset:gap,catalog:[core],riskProfile:'MEDIUM',horizonYears:3,minimumBars:252,taxSettings:cfg.valuationTaxSettings}});
 const runId=++id, requestedEndDate=date(309);
 await scope.onmessage({data:{type:'RUN',runId,endDate:requestedEndDate,verifyEconomicParity:mode==='CUSTODIA_ENGINE'}});
 const response=messages.at(-1);assert.equal(response.type,'RESULT',frequency+' '+mode+' '+rate+' '+response.error);n++;
 assert.ok(replayChunkReceiptMatches(buildReplayChunkReceipt(runId,requestedEndDate,cfg,gap),response));n++;
 const r=response.result;assert.equal(r.equityPath[0].date,date(301));n++;
 assert.ok(r.signals.filter((s:any)=>s.executed).every((s:any)=>s.executionDate>=date(301)));n++;
 assert.ok(Math.abs(r.equityPath.at(-1).equityEur-r.finalValueEur)<.00002);n++;
 if(mode==='HOLD_ONLY'){assert.equal(r.decisions,0);n++;assert.equal(r.signals.length,0);n++;}
 if(rate===0){assert.equal(r.cashInterestEur,0);n++;}else{assert.ok(r.cashInterestEur>0);n++;}
 await scope.onmessage({data:{type:'RESET'}});assert.equal(messages.at(-1).type,'RESET_DONE');n++;
}
assert.equal(requests,0);console.log('NAV172 independent assessment clock and real worker gap',n,'checks; no market requests');
