import assert from'node:assert/strict';
import {replayWorkerFailurePresentation} from '../src/components/replayFiscalPresentation';
import {buildReplayChunkReceipt,replayChunkReceiptMatches} from '../src/investment/decision/replayChunkReceipt';
import {REPLAY_AUDIT_VALUATION_VERSION} from '../src/investment/decision/replayAuditValuationVersion';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
let n=0;
// Actual worker, isolated synthetic data. Missing requested observation after causal warm-up.
const messages:any[]=[];let requests=0;globalThis.fetch=async()=>{requests++;throw Error('NETWORK_DISABLED')};
const scope={onmessage:null as any,postMessage:(msg:unknown)=>messages.push(msg)};
Object.defineProperty(globalThis,'self',{value:scope,configurable:true});
Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
await import('../src/workers/historicalReplayAudit.worker');
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const core:AssetUniverseItem={assetId:'FUND_VANGUARD_GLOBAL',ticker:'SYNTH_GLOBAL',isin:'SYNTH_GLOBAL',name:'Synthetic Global',currency:'EUR',category:'GLOBAL_EQUITY',instrumentType:'MUTUAL_FUND'};
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...core,bars:Array.from({length:310},(_,i)=>({timestamp:date(i)+'T00:00:00Z',open:40+i/10,high:40+i/10,low:40+i/10,close:40+i/10,volume:1000})),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:core.ticker,datasetFingerprint:'NAV172',isReproducible:true}}]};

const other:AssetUniverseItem={...core,assetId:'FUND_SYNTH_2',ticker:'SYNTH_2',isin:'SYNTH_2',name:'Synthetic 2',category:'EUROPE_EQUITY'};
const mk=(item:AssetUniverseItem,missing:number[])=>({...dataset.assets[0],...item,bars:dataset.assets[0].bars.filter((_,i)=>!missing.includes(i)),provenance:{...dataset.assets[0].provenance,symbol:item.ticker}});
const mixed:MultiAssetDataset={...dataset,assets:[mk(core,[300,302]),mk(other,[301,303])]};
let id=0;let failures=0;
for(const frequency of ['DAILY','WEEKLY','MONTHLY','QUARTERLY'] as const)for(const mode of ['CUSTODIA_ENGINE','HOLD_ONLY'] as const)for(const rate of [0,5])for(const seeded of [false,true]){
 const initialPortfolio=seeded?{source:'MANUAL' as const,cashEur:200,allocations:[{assetId:core.assetId,amountEur:400},{assetId:other.assetId,amountEur:400}]}:undefined;
 const cfg={startDate:date(300),frequency,initialCapitalEur:1000,cashBenchmarkMode:'FIXED_USER_RATE' as const,cashBenchmarkAnnualPct:rate,valuationTaxSettings:{contextConfirmed:false,priorSavingsTaxableBaseEur:0},initialPortfolioSource:seeded?'MANUAL' as const:'ZERO' as const,simulationMode:mode,initialPortfolio};
 await scope.onmessage({data:{...cfg,type:'INIT',engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION,dataset:mixed,catalog:[core,other],riskProfile:'MEDIUM',horizonYears:3,minimumBars:252,taxSettings:cfg.valuationTaxSettings}});
 const runId=++id, requestedEndDate=date(309);
 await scope.onmessage({data:{type:'RUN',runId,endDate:requestedEndDate,verifyEconomicParity:mode==='CUSTODIA_ENGINE'}});
 const response=messages.at(-1);console.log(frequency,mode,rate,seeded,response.type,response.error??'',response.result?.requestedStartDate,response.result?.startDate);
 if(frequency==='DAILY'&&mode==='CUSTODIA_ENGINE'&&rate===5&&!seeded){assert.equal(response.type,'ERROR');assert.equal(response.error,'REPLAY_EXECUTION_DECISION_OVERLAP:2020-10-28:2020-10-30:2020-10-29');assert.equal(response.result,undefined);const notice=replayWorkerFailurePresentation(response.error,requestedEndDate);assert.match(notice.error,/frecuencia de revisión más espaciada/);assert.match(notice.error,/no es el mismo cálculo/);failures++;n+=5;await scope.onmessage({data:{type:'RESET'}});continue;} assert.equal(response.type,'RESULT');n++;
 assert.ok(replayChunkReceiptMatches(buildReplayChunkReceipt(runId,requestedEndDate,cfg,mixed),response));n++;
 const r=response.result;assert.equal(r.equityPath[0].date,seeded?date(304):date(300));n++;
 assert.ok(r.signals.filter((s:any)=>s.executed).every((s:any)=>s.executionDate>=(seeded?date(304):date(300))));n++;
 assert.ok(Math.abs(r.equityPath.at(-1).equityEur-r.finalValueEur)<.00002);n++;
 await scope.onmessage({data:{type:'RESET'}});assert.equal(messages.at(-1).type,'RESET_DONE');n++;
}
assert.equal(failures,1);assert.equal(requests,0);console.log('NAV173 mixed calendars + actual worker seed',n,'checks; no market requests');
