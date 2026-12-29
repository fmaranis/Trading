import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { REPLAY_AUDIT_VALUATION_VERSION as version, hasCurrentReplayAuditValuation as current, isReadableReplayProjection, REPLAY_READABLE_PROJECTION_NOTICE } from '../src/investment/decision/replayAuditValuationVersion';
import { runDynamicReplayWithRotationExperiment } from '../src/investment/decision/replayRotationPolicyExperiment';
import { createReplayCashBookCapture } from '../src/investment/decision/replayCashBookCapture';
import { applyReplayAuditEngineValuation } from '../src/investment/decision/replayAuditEngineValuation';
import type { AssetUniverseItem } from '../src/investment/decision/assetUniverse';
import type { MultiAssetDataset } from '../src/investment/portfolioBacktesting/types';
const messages:any[]=[];
(globalThis as any).self={onmessage:null,postMessage:(message:any)=>messages.push(structuredClone(message))};
(globalThis as any).BroadcastChannel=undefined;
await import('../src/workers/historicalReplayAudit.worker');
const post=async(message:any)=>{await (globalThis as any).self.onmessage({data:message});return messages.at(-1)};
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString();
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic instrument',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'ETF_ETC'}];
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...catalog[0],bars:Array.from({length:300},(_,i)=>{const price=100+Math.max(0,i-250)*.5;return {timestamp:date(i),open:price,high:price,low:price,close:price,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV112'}}]};
let checks=0;const eq=(a:any,b:any)=>{assert.deepEqual(a,b);checks++};
for(const simulationMode of ['CUSTODIA_ENGINE','HOLD_ONLY'] as const)for(const mode of ['FIXED_USER_RATE','HISTORICAL_ECB_DFR_FLOOR_0'] as const)for(const seed of [0,5000,10000,null]){
 const startDate=date(252).slice(0,10),endDate=date(299).slice(0,10);
 const input={dataset,catalog,startDate,frequency:'WEEKLY' as const,initialCapitalEur:10000,riskProfile:'MEDIUM' as const,horizonYears:3 as const,cashBenchmarkMode:mode,cashBenchmarkAnnualPct:8,minimumBars:252,taxSettings:{contextConfirmed:true,priorSavingsTaxableBaseEur:5990},simulationMode,...(seed!==null?{initialPortfolio:{source:'MANUAL' as const,cashEur:seed,allocations:seed<10000?[{assetId:'A',amountEur:10000-seed}]:[]}}:{})};
 eq((await post({type:'INIT',...input})).type,'ERROR');
 eq((await post({type:'RUN',endDate})).type,'ERROR');
 const ready=await post({type:'INIT',...input,engineValuationVersion:version});eq(ready.type,'READY');eq(current(ready),true);
 const message=await post({type:'RUN',endDate,verifyEconomicParity:simulationMode!=='HOLD_ONLY'});
 assert.equal(message.type,'RESULT',JSON.stringify(message));checks++;eq(current(message),true);
 const r=message.result, raw=runDynamicReplayWithRotationExperiment(input,'CORE_ARCHITECTURE_V1');
 const token=createReplayCashBookCapture();const captured=runDynamicReplayWithRotationExperiment({...input,researchCashBookCapture:token},'CORE_ARCHITECTURE_V1');
 eq(captured,raw);const original=JSON.stringify(captured);
 const correction=applyReplayAuditEngineValuation(captured,input,token);eq(JSON.stringify(captured),original);
 eq(r.equityPath,correction.equityPath);eq(r.decisionPathMaxDrawdownPct,correction.decisionPathMaxDrawdownPct);
 eq(r.deploymentHorizons,correction.deploymentHorizons);
 for(const key of ['finalValueEur','totalEstimatedTaxEur','totalFeesEur','allCashFinalEur','staticBuyHoldFinalEur','staticHoldPath','decisions','events'])eq(r[key],(raw as any)[key]);
 assert.ok(Math.abs(r.equityPath.at(-1).equityEur-r.finalValueEur)<.00002);checks++;
 for(let i=0;i<r.equityPath.length;i++){const {cashEur,equityEur,cashFlowAdjustedEquityEur,...rest}=r.equityPath[i];const {cashEur:_c,equityEur:_e,cashFlowAdjustedEquityEur:_a,...rawRest}=raw.equityPath[i];eq(rest,rawRest);assert.equal(cashEur+rest.investedEur,equityEur);checks++;}
 if(simulationMode==='CUSTODIA_ENGINE')eq(r.notes.some((n:string)=>n.startsWith('ECONOMIC_PARITY_PASS:')),true);
 eq(JSON.stringify(message).includes('researchCashBookCapture'),false);
 eq((await post({type:'RESET'})).type,'RESET_DONE');
}
// Execute actual carrier functions and configuration guard to check old/new reads.
const parse=(path:string)=>ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true);
const extract=(file:ts.SourceFile,names:string[])=>file.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.includes(s.name?.text??'')).map(s=>s.getText(file)).join('\n');
const code=extract(parse('src/components/HistoricalAuditJsonControls.tsx'),['finite','normalizeExecution','normalizePathPoint','extractTrendProtectionV2Counterfactual','extractStructuralCoreBenchmark','attachAuditExtensionsToSummary','normalizeSession','unwrapImport','buildPayload']);
const configCode=extract(parse('src/components/HistoricalReplayProgressivePanel.tsx'),['sameConfiguration','savedCashMode','savedSimulationMode','savedPortfolioSource','initialPortfolioSignature']);
const compile=(s:string)=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const functions=new Function('SUPPORTED_REPLAY_STORAGE_VERSIONS','REPLAY_WAIT_PRICE_VOLUME_VERSION','FORMAT','EXPORT_SCHEMA_VERSION','hasCurrentReplayAuditValuation','isReadableReplayProjection','REPLAY_READABLE_PROJECTION_NOTICE',compile(code+'\n'+configCode+'\nreturn {normalizeSession,unwrapImport,buildPayload,sameConfiguration}'))(new Set([3,4]),'TEST','TRADING_HISTORICAL_REPLAY_AUDIT',1,current,isReadableReplayProjection,REPLAY_READABLE_PROJECTION_NOTICE);
const base={startDate:'2024-01-02',frequency:'DAILY',runMode:'MANUAL',durationMonths:1,chunkDays:3,initialCapitalEur:1000,cashBenchmarkMode:'FIXED_USER_RATE',cashBenchmarkAnnualPct:3,simulationMode:'CUSTODIA_ENGINE',initialPortfolioSource:'ZERO',valuationRiskProfile:'MEDIUM',valuationHorizonYears:3,valuationTaxSettings:{contextConfirmed:true,priorSavingsTaxableBaseEur:5990},checkpoints:[],executions:[],path:[],signals:[]};
for(const v of [3,4])for(const method of [undefined,version,'FUTURE']){
 const original={...base,version:v,...(method?{engineValuationVersion:method}:{})},norm=functions.normalizeSession(original);
 const restored=functions.normalizeSession(functions.unwrapImport(functions.buildPayload(norm)));
 eq(restored.engineValuationVersion,method);eq(current(restored),method===version);
 eq(functions.sameConfiguration(restored,{...base,engineValuationVersion:version}),method===version);
 eq(functions.sameConfiguration(restored,{...base,engineValuationVersion:version,chunkDays:5}),false);
 eq(functions.sameConfiguration(restored,{...base,engineValuationVersion:version,valuationTaxSettings:{contextConfirmed:true,priorSavingsTaxableBaseEur:0}}),false);
}
const panel=readFileSync('src/components/HistoricalReplayProgressivePanel.tsx','utf8');
assert(panel.indexOf('if (!hasCurrentReplayAuditValuation(stored))')<panel.indexOf('AssetUniverseScanner.scan('));
assert(!panel.includes('if (!resume) { localStorage.removeItem'));
assert(panel.indexOf('if (!hasCurrentReplayAuditValuation(response))',panel.indexOf("response.type === 'RESULT'"))<panel.indexOf('finishWorkerResult(response.requestedEndDate'));
console.log('NAV112',checks+3,'actual worker and versioned carrier checks PASS');
