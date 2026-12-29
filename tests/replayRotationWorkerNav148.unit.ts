/** Actual worker route on synthetic bars, mock message transport only. */
import assert from 'node:assert/strict';
import {REPLAY_AUDIT_VALUATION_VERSION} from '../src/investment/decision/replayAuditValuationVersion';
import {buildReplayRotationExecutionReport} from '../src/investment/decision/replayRotationExecutionReport';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
const messages:any[]=[];
const scope={onmessage:null as any,postMessage:(msg:unknown)=>messages.push(msg)};
Object.defineProperty(globalThis,'self',{value:scope,configurable:true});
Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
await import('../src/workers/historicalReplayAudit.worker');
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const core:AssetUniverseItem={assetId:'FUND_VANGUARD_GLOBAL',ticker:'SYNTH_GLOBAL',isin:'SYNTH_GLOBAL',name:'Synthetic Global',currency:'EUR',category:'GLOBAL_EQUITY',instrumentType:'MUTUAL_FUND'};
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...core,bars:Array.from({length:310},(_,i)=>{const a=40+i/10;return {timestamp:date(i)+'T00:00:00Z',open:a,high:a,low:a,close:a,volume:1000};}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:core.ticker,datasetFingerprint:'NAV148_SYNTHETIC',isReproducible:true}}]};
const base={type:'INIT',engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION,dataset,catalog:[core],startDate:date(300),frequency:'MONTHLY',initialCapitalEur:1000,riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkMode:'FIXED_USER_RATE',cashBenchmarkAnnualPct:0,minimumBars:252,taxSettings:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}};
for(const simulationMode of ['CUSTODIA_ENGINE','HOLD_ONLY']){
 await scope.onmessage({data:{...base,simulationMode}});assert.equal(messages.at(-1).type,'READY');
 await scope.onmessage({data:{type:'RUN',endDate:date(309),verifyEconomicParity:simulationMode==='CUSTODIA_ENGINE'}});
 const response=messages.at(-1);assert.equal(response.type,'RESULT',response.error);
 const r=response.result;
 if(simulationMode==='CUSTODIA_ENGINE'){
  assert.equal(r.rotationExecutionAudit.schema,'ACTUAL_ROTATION_EXECUTION_V1');
  const binding={startDate:base.startDate,endDate:r.endDate,frequency:r.frequency,initialCapitalEur:r.initialCapitalEur,decisionCount:r.decisions};
  const e={signals:r.signals,executions:r.signals.filter((s:any)=>s.executed&&s.executionDate&&['BUY','ADD','EXIT','REDUCE'].includes(s.action))};
  assert.ok(buildReplayRotationExecutionReport(r.rotationExecutionAudit,binding,e));
  assert.ok(r.notes.some((x:string)=>x.includes('ECONOMIC_PARITY_PASS')));
 }else assert.equal(r.rotationExecutionAudit,undefined);
 await scope.onmessage({data:{type:'RESET'}});assert.equal(messages.at(-1).type,'RESET_DONE');
}
console.log('actual canonical worker capture, economic parity, HOLD_ONLY exclusion and retained signal binding PASS');
