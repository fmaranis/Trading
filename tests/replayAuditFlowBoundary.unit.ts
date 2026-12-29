import {isReadableReplayProjection, REPLAY_READABLE_PROJECTION_NOTICE} from '../src/investment/decision/replayAuditValuationVersion';
import assert from 'node:assert/strict';
import { replayAuditHasExternalFlows as has } from '../src/investment/decision/replayAuditFlowBoundary';
const base={version:4,initialCapitalEur:1000,summary:{engineFinalEur:1200},path:[{date:'2024-01-02',cashBenchmarkEur:1000}]};
for (const value of [base,{...base,version:3},{...base,externalCashFlowMode:'NONE',appliedExternalCashFlows:[],externalCashFlows:[]},{...base,path:[{externalCashFlowEur:0,cumulativeNetExternalCashFlowEur:0}]},{...base,summary:{netExternalCashFlowEur:0}},null,undefined]) assert.equal(has(value),false);
const flow={id:'a',amountEur:100,date:'2024-01-03'};
for(const extra of [{externalCashFlowMode:'EXPLICIT'},{externalCashFlows:[flow]},{appliedExternalCashFlows:[flow]},{externalCashFlows:'bad'},{totalExternalContributionsEur:100,totalExternalWithdrawalsEur:100,netExternalCashFlowEur:0},{netExternalCashFlowEur:-50},{summary:{totalExternalWithdrawalsEur:50}},{summary:{externalCashFlowMode:'EXPLICIT'}},{path:[{externalCashFlowEur:100},{externalCashFlowEur:-100}]},{equityPath:[{cumulativeNetExternalCashFlowEur:-100}]},{checkpoints:[{netExternalCashFlowEur:1}]},{netExternalCashFlowEur:'bad'},{externalCashFlowMode:'UNKNOWN'}]) { const x={...base,...extra}; const snapshot=JSON.stringify(x); assert.equal(has(x),true); assert.equal(JSON.stringify(x),snapshot); }
console.log('Replay audit external-flow boundary: PASS');
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source=(p:string)=>readFileSync(p,'utf8');
const parse=(p:string)=>ts.createSourceFile(p,source(p),ts.ScriptTarget.Latest,true);
const worker=parse('src/workers/historicalReplayAudit.worker.ts');
const input=worker.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text==='replayInput') as ts.FunctionDeclaration;
const returned=input.body!.statements.find(ts.isReturnStatement)!.expression!;
assert(ts.isObjectLiteralExpression(returned));
assert(!returned.properties.some(p=>ts.isSpreadAssignment(p)||p.name?.getText(worker)==='externalCashFlows'),'worker does not forward external flows');
const progressive=source('src/components/HistoricalReplayProgressivePanel.tsx');
const importer=source('src/components/HistoricalAuditJsonControls.tsx');
function before(s:string,a:string,b:string){assert(s.indexOf(a)>=0&&s.indexOf(b)>s.indexOf(a),a+' precedes '+b);}
before(importer,'if (replayAuditHasExternalFlows(session))','const existing = replayStorageSnapshot()');
before(progressive,'if (replayAuditHasExternalFlows(saved))','setCheckpoints(saved.checkpoints');
before(progressive,'if (replayAuditHasExternalFlows(legacy))','setCheckpoints(legacy.checkpoints');
before(progressive,'if (replayAuditHasExternalFlows(result))','const exactHold = buildExactInitialHold');
before(progressive,'if (replayAuditHasExternalFlows(loadPersistedAudit())','AssetUniverseScanner.scan(');
assert(!source('src/components/HistoricalDecisionReplayPanel.tsx').includes('externalCashFlows'));
assert(!source('src/components/HistoricalReplayRobustnessPanel.tsx').includes('externalCashFlows'));
console.log('Worker, legacy, import and result boundaries: PASS');
// Execute the actual JSON normalization boundary, not a mock of the carrier.
const imports=parse('src/components/HistoricalAuditJsonControls.tsx');
const names=new Set(['finite','normalizeExecution','normalizePathPoint','extractTrendProtectionV2Counterfactual','extractStructuralCoreBenchmark','attachAuditExtensionsToSummary','normalizeSession','unwrapImport']);
const code=imports.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.has(s.name?.text??'')).map(s=>s.getText(imports)).join('\n');
const evaluate=new Function('SUPPORTED_REPLAY_STORAGE_VERSIONS','REPLAY_WAIT_PRICE_VOLUME_VERSION','FORMAT','EXPORT_SCHEMA_VERSION','isReadableReplayProjection','REPLAY_READABLE_PROJECTION_NOTICE',ts.transpileModule(code+'\nreturn {normalizeSession,unwrapImport};',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText);
const actual=evaluate(new Set([3,4]),'TEST','TRADING_HISTORICAL_REPLAY_AUDIT',1,isReadableReplayProjection,REPLAY_READABLE_PROJECTION_NOTICE);
const valid={...base,startDate:'2024-01-02',frequency:'DAILY',runMode:'MANUAL',durationMonths:1,chunkDays:3,checkpoints:[],executions:[],signals:[]};
assert.equal(has(actual.normalizeSession(valid)),false);
for(const data of [{...valid,externalCashFlows:[flow]},{...valid,path:[{date:'2024-01-02',cashBenchmarkEur:1100,externalCashFlowEur:100}]},{...valid,summary:{totalExternalContributionsEur:100,totalExternalWithdrawalsEur:100}}]){
 const wrapped={metadata:{format:'TRADING_HISTORICAL_REPLAY_AUDIT',schemaVersion:1},session:data};
 assert.equal(has(actual.normalizeSession(actual.unwrapImport(wrapped))),true);
}
console.log('Real imported JSON normalization: PASS');
