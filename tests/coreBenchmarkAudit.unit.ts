import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function source(relativePath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf8');
}

const worker = source('src/workers/historicalReplayAudit.worker.ts');
const auditControls = source('src/components/HistoricalAuditJsonControls.tsx');
const replayPublic = source('src/investment/decision/dynamicHistoricalReplay.ts');
const progressive = source('src/components/HistoricalReplayProgressivePanel.tsx');
assert.match(progressive,/const nextSummary: ReplaySummary = \{\s*structuralCoreBenchmark: buildStructuralCoreBenchmarkReceipt\(result\)/);

assert.match(replayPublic, /structuralCoreBenchmarkFinalEur/);
assert.match(replayPublic, /structuralCoreBenchmarkStartDate/);
assert.match(replayPublic, /structuralCoreBenchmarkEndDate/);
assert.match(replayPublic, /excessReturnVsStructuralCorePctPoints/);
assert.match(replayPublic, /beatsStructuralCoreBenchmark/);
assert.match(replayPublic, /MAX_CORE_BENCHMARK_EDGE_LAG_DAYS/);
assert.match(replayPublic, /startLagDays > MAX_CORE_BENCHMARK_EDGE_LAG_DAYS/);
assert.match(replayPublic, /endLagDays > MAX_CORE_BENCHMARK_EDGE_LAG_DAYS/);

assert.match(worker, /structuralCoreBenchmark/);
assert.match(worker, /auditExtensions/);
assert.match(worker, /STRUCTURAL_CORE_BENCHMARK/);
assert.match(worker, /const REPLAY_ROTATION_EXPERIMENT = 'CORE_ARCHITECTURE_V1'/);
for (const field of ['forwardRiskResearchData','forwardRiskForecastV1','forwardRiskForecastV2','forwardRiskForecastV3','forwardRiskForecastV31']) {
  assert.match(worker, new RegExp(field + ': null'));
}
assert.match(worker, /RETIRED_FROM_REPLAY_V3_1_ADVERSARIAL_HOLDOUT_FAILED/);
assert.match(worker, /replayPolicy/);

assert.match(auditControls, /extractStructuralCoreBenchmark/);
assert.match(auditControls, /summary:\s*\{/);
assert.match(auditControls, /structuralCoreBenchmark/);
assert.match(auditControls, /Motor vs 100% core global/);
assert.match(auditControls, /MOTOR > CORE/);
assert.match(auditControls, /CORE ≥ MOTOR/);
assert.match(auditControls, /new Set\(\[3, 4\]\)/);



/** Actual worker route on synthetic bars, mock message transport only. */
import {buildStructuralCoreBenchmarkReceipt} from '../src/investment/decision/replayStructuralCoreBenchmarkReceipt';
import {REPLAY_AUDIT_VALUATION_VERSION} from '../src/investment/decision/replayAuditValuationVersion';
import {buildReplayRotationExecutionReport} from '../src/investment/decision/replayRotationExecutionReport';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
const messages:any[]=[];let requests=0;globalThis.fetch=async()=>{requests++;throw Error('NETWORK_DISABLED_SYNTHETIC_TEST')};
const scope={onmessage:null as any,postMessage:(msg:unknown)=>messages.push(msg)};
Object.defineProperty(globalThis,'self',{value:scope,configurable:true});
Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
await import('../src/workers/historicalReplayAudit.worker');
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const core:AssetUniverseItem={assetId:'FUND_VANGUARD_GLOBAL',ticker:'SYNTH_GLOBAL',isin:'SYNTH_GLOBAL',name:'Synthetic Global',currency:'EUR',category:'GLOBAL_EQUITY',instrumentType:'MUTUAL_FUND'};
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...core,bars:Array.from({length:310},(_,i)=>{const a=40+i/10;return {timestamp:date(i)+'T00:00:00Z',open:a,high:a,low:a,close:a,volume:1000};}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:core.ticker,datasetFingerprint:'NAV167_SYNTHETIC',isReproducible:true}}]};
const base={type:'INIT',engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION,dataset,catalog:[core],startDate:date(300),frequency:'MONTHLY',initialCapitalEur:1000,riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkMode:'FIXED_USER_RATE',cashBenchmarkAnnualPct:0,minimumBars:252,taxSettings:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}};
for(const simulationMode of ['CUSTODIA_ENGINE','HOLD_ONLY']){
 await scope.onmessage({data:{...base,simulationMode}});assert.equal(messages.at(-1).type,'READY');
 await scope.onmessage({data:{type:'RUN',endDate:date(309),verifyEconomicParity:simulationMode==='CUSTODIA_ENGINE'}});
 const response=messages.at(-1);assert.equal(response.type,'RESULT',response.error);
 const r=response.result;
 assert.equal(response.rotationExperiment,'CORE_ARCHITECTURE_V1');
 assert.equal(response.trendProtectionV2Counterfactual,false);
 for(const key of ['forwardRiskResearchData','forwardRiskForecastV1','forwardRiskForecastV2','forwardRiskForecastV3','forwardRiskForecastV31'])assert.equal(response[key],null,key);
 assert.equal(response.forwardRiskResearchStatus,'RETIRED_FROM_REPLAY_V3_1_ADVERSARIAL_HOLDOUT_FAILED');
 const first=dataset.assets[0].bars.find(b=>b.timestamp.slice(0,10)>=r.startDate)!;
 const last=dataset.assets[0].bars.filter(b=>b.timestamp.slice(0,10)<=r.endDate).at(-1)!;
 const benchmark=base.initialCapitalEur*last.close/first.close;
 assert.equal(r.structuralCoreBenchmarkStartDate,first.timestamp.slice(0,10));assert.equal(r.structuralCoreBenchmarkEndDate,last.timestamp.slice(0,10));
 assert.ok(Math.abs(r.structuralCoreBenchmarkFinalEur-benchmark)<1e-10);
 assert.ok(Math.abs(r.structuralCoreBenchmarkReturnPct-(benchmark/base.initialCapitalEur-1)*100)<1e-10);
 assert.equal(r.structuralCoreBenchmarkMaxDrawdownPct,0);
 const receipt=buildStructuralCoreBenchmarkReceipt(r);
 assert.ok(Math.abs((receipt.finalEur??0)-benchmark)<1e-10);
 const carrier=r.signals.find((s:any)=>s.auditExtensions?.structuralCoreBenchmark);
 if(carrier)assert.deepEqual(receipt,(carrier as any).auditExtensions.structuralCoreBenchmark);
 assert.deepEqual(buildStructuralCoreBenchmarkReceipt({...r,signals:[]}),receipt);
 assert.equal(buildStructuralCoreBenchmarkReceipt({...r,structuralCoreBenchmarkFinalEur:null}).available,false);
 console.log('actual worker',simulationMode,'synthetic benchmark',benchmark,'forward risk retired');
 if(simulationMode==='CUSTODIA_ENGINE'){
  assert.equal(r.rotationExecutionAudit.schema,'ACTUAL_ROTATION_EXECUTION_V1');
  const binding={startDate:base.startDate,endDate:r.endDate,frequency:r.frequency,initialCapitalEur:r.initialCapitalEur,decisionCount:r.decisions};
  const e={signals:r.signals,executions:r.signals.filter((s:any)=>s.executed&&s.executionDate&&['BUY','ADD','EXIT','REDUCE'].includes(s.action))};
  assert.ok(buildReplayRotationExecutionReport(r.rotationExecutionAudit,binding,e));
  assert.ok(r.notes.some((x:string)=>x.includes('ECONOMIC_PARITY_PASS')));
 }else assert.equal(r.rotationExecutionAudit,undefined);
 await scope.onmessage({data:{type:'RESET'}});assert.equal(messages.at(-1).type,'RESET_DONE');
}
assert.equal(requests,0);console.log('PASS actual worker benchmark + explicit retired/null output, no network');

console.log('coreBenchmarkAudit.unit: PASS');
