import assert from'node:assert/strict';
import {buildReplayChunkReceipt,replayChunkReceiptMatches} from '../src/investment/decision/replayChunkReceipt';
import {REPLAY_AUDIT_VALUATION_VERSION} from '../src/investment/decision/replayAuditValuationVersion';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
const messages:any[]=[];let requests=0;globalThis.fetch=async()=>{requests++;throw Error('NETWORK_DISABLED')};
const scope={onmessage:null as any,postMessage:(msg:unknown)=>messages.push(msg)};
Object.defineProperty(globalThis,'self',{value:scope,configurable:true});
Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
await import('../src/workers/historicalReplayAudit.worker');
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const core:AssetUniverseItem={assetId:'FUND_VANGUARD_GLOBAL',ticker:'SYNTH_GLOBAL',isin:'SYNTH_GLOBAL',name:'Synthetic Global',currency:'EUR',category:'GLOBAL_EQUITY',instrumentType:'MUTUAL_FUND'};
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...core,bars:Array.from({length:310},(_,i)=>({timestamp:date(i)+'T00:00:00Z',open:40+i/10,high:40+i/10,low:40+i/10,close:40+i/10,volume:1000})),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:core.ticker,datasetFingerprint:'NAV170',isReproducible:true}}]};
const config={startDate:date(300),frequency:'MONTHLY' as const,initialCapitalEur:1000,cashBenchmarkMode:'FIXED_USER_RATE' as const,cashBenchmarkAnnualPct:0,valuationTaxSettings:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}};
let n=0,id=0;
for(const [simulationMode,initialPortfolioSource] of [['CUSTODIA_ENGINE','ZERO'],['HOLD_ONLY','ZERO'],['HOLD_ONLY','MANUAL']] as const){
 const initialPortfolio=initialPortfolioSource==='MANUAL'?{source:'MANUAL' as const,cashEur:500,allocations:[{assetId:core.assetId,amountEur:500}]}:undefined;
 const cfg={...config,simulationMode,initialPortfolioSource,initialPortfolio};
 const runDataset=initialPortfolio?{...dataset,assets:dataset.assets.map(a=>({...a,bars:a.bars.filter(b=>b.timestamp.slice(0,10)!==date(300))}))}:dataset;
 await scope.onmessage({data:{...cfg,type:'INIT',engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION,dataset:runDataset,catalog:[core],riskProfile:'MEDIUM',horizonYears:3,minimumBars:252,taxSettings:cfg.valuationTaxSettings}});assert.equal(messages.at(-1).type,'READY');
 const runId=++id,requestedEndDate=date(312),receipt=buildReplayChunkReceipt(runId,requestedEndDate,cfg,runDataset);
 await scope.onmessage({data:{type:'RUN',runId,endDate:requestedEndDate}});
 const response=messages.at(-1);assert.equal(response.type,'RESULT',simulationMode+' '+initialPortfolioSource+' '+response.error);assert.equal(response.runId,runId);assert.equal(receipt.expectedEndDate,date(309));assert.equal(receipt.expectedStartDate,initialPortfolio?date(301):date(300));assert.ok(replayChunkReceiptMatches(receipt,response));n++;
 const r=response.result;
 for(const [field,value] of Object.entries({requestedStartDate:date(302),endDate:date(308),startDate:date(299),initialCapitalEur:9999,frequency:'DAILY',simulationMode:simulationMode==='HOLD_ONLY'?'CUSTODIA_ENGINE':'HOLD_ONLY',initialPortfolioSource:initialPortfolioSource==='ZERO'?'MANUAL':'ZERO',cashBenchmarkMode:'HISTORICAL_ECB_DFR_FLOOR_0',cashBenchmarkFixedAnnualPct:0.1,taxMethod:'CONFIGURED_PROGRESSIVE'})){
  assert.equal(replayChunkReceiptMatches(receipt,{...response,result:{...r,[field]:value}}),false,field);n++;
 }
 for(const v of [{...response,runId:runId+1},{...response,runId:undefined},{...response,requestedEndDate:date(311)}]){assert.equal(replayChunkReceiptMatches(receipt,v),false);n++;}
 await scope.onmessage({data:{type:'RUN',runId:runId+100,endDate:date(299)}});assert.equal(messages.at(-1).type,'ERROR');assert.equal(messages.at(-1).runId,runId+100);n++;
 await scope.onmessage({data:{type:'RESET'}});assert.equal(messages.at(-1).type,'RESET_DONE');
}
assert.equal(requests,0);console.log('NAV170 actual worker receipt',n,'checks; seeded dates, prior observed end, wrong identities, error receipt, no network');
