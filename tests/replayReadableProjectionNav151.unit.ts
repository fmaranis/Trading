import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {isReadableReplayProjection,REPLAY_READABLE_PROJECTION_NOTICE,hasCurrentReplayAuditValuation,REPLAY_AUDIT_VALUATION_VERSION} from '../src/investment/decision/replayAuditValuationVersion';
const extract=(path:string,names:string[])=>{const f=ts.createSourceFile(path,fs.readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true);return f.statements.filter(s=>ts.isFunctionDeclaration(s)&&names.includes(s.name?.text??'')).map(s=>s.getText(f)).join('\n');};
const compile=(s:string)=>ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const server=extract('server.ts',['finiteOrNull','signalIsDiagnostic','buildReadableReplayAudit','validateHistoricalAuditPayload']);
const functions=new Function('CHATGPT_REPLAY_FULL_PATH','HISTORICAL_AUDIT_FORMAT','HISTORICAL_AUDIT_SCHEMA_VERSION','SUPPORTED_REPLAY_STORAGE_VERSIONS','isReadableReplayProjection','REPLAY_READABLE_PROJECTION_NOTICE',compile(server+'\nreturn {buildReadableReplayAudit,validateHistoricalAuditPayload};'))('validation-runs/latest-chatgpt-full.json','TRADING_HISTORICAL_REPLAY_AUDIT',1,new Set([3,4]),isReadableReplayProjection,REPLAY_READABLE_PROJECTION_NOTICE);
const controls=extract('src/components/HistoricalAuditJsonControls.tsx',['finite','normalizeExecution','normalizePathPoint','extractTrendProtectionV2Counterfactual','extractStructuralCoreBenchmark','attachAuditExtensionsToSummary','normalizeSession','unwrapImport','buildPayload']);
const ui=new Function('FORMAT','EXPORT_SCHEMA_VERSION','SUPPORTED_REPLAY_STORAGE_VERSIONS','REPLAY_WAIT_PRICE_VOLUME_VERSION','isReadableReplayProjection','REPLAY_READABLE_PROJECTION_NOTICE',compile(controls+'\nreturn {normalizeSession,unwrapImport,buildPayload};'))('TRADING_HISTORICAL_REPLAY_AUDIT',1,new Set([3,4]),'TEST',isReadableReplayProjection,REPLAY_READABLE_PROJECTION_NOTICE);
const reason='Rotación competitiva persistente 1:1: B aparece [ROTATION_CF_V2]{"version":2}';
const payload={metadata:{format:'TRADING_HISTORICAL_REPLAY_AUDIT',schemaVersion:1},session:{version:4,engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION,startDate:'2020-01-01',frequency:'DAILY',initialCapitalEur:1000,runMode:'MANUAL',durationMonths:1,chunkDays:3,checkpoints:[{requestedEndDate:'2020-01-10',endDate:'2020-01-10',decisions:3,finalValueEur:1050}],executions:[{id:'s',action:'EXIT',reason}],signals:[{id:'s',executed:true,action:'EXIT',reason},{id:'u',action:'WAIT',reason:'unrelated'}],path:[{date:'2020-01-10',assetValuesEur:{A:700}}],positions:[],summary:{endDate:'2020-01-10',engineFinalEur:1050}}};
assert.equal(isReadableReplayProjection(payload),false);assert.equal(hasCurrentReplayAuditValuation(payload.session),true);
assert.equal(ui.unwrapImport(payload),payload.session);functions.validateHistoricalAuditPayload(payload);
const full=ui.buildPayload(ui.normalizeSession(ui.unwrapImport(payload)));functions.validateHistoricalAuditPayload(full);
assert.equal(full.session.signals[0].reason,reason);assert.equal(full.session.executions[0].reason,reason);
for(const strict of [false,true]){
 const readable=functions.buildReadableReplayAudit(payload,strict);
 assert.equal(readable.session.checkpoints[0].decisions,undefined);assert.equal(readable.session.path[0].assetValuesEur,undefined);
 assert.equal(readable.session.signals.length,1);assert.equal(readable.session.signals[0].reason,reason);assert.equal(readable.session.executions[0].reason,reason);
 assert.equal(isReadableReplayProjection(readable),true);assert.equal(isReadableReplayProjection(readable.session),true);
 assert.equal(hasCurrentReplayAuditValuation(readable.session),false);
 assert.throws(()=>ui.unwrapImport(readable),/versión resumida/);
 assert.throws(()=>ui.unwrapImport(readable.session),/versión resumida/);
 const exported=ui.buildPayload(ui.normalizeSession(readable.session));
 assert.equal(exported.metadata.readableAuditVersion,1);assert.equal(exported.metadata.sourceFullReplayPath,'validation-runs/latest-chatgpt-full.json');
 assert.deepEqual(exported.session.counts,readable.session.counts);
 assert.equal(exported.session.signals[0].reason,reason);assert.equal(exported.session.executions[0].reason,reason);
 assert.throws(()=>functions.validateHistoricalAuditPayload(readable),/versión resumida/);
 assert.throws(()=>functions.validateHistoricalAuditPayload(exported),/versión resumida/);
 const markerless={metadata:payload.metadata,session:readable.session};assert.throws(()=>ui.unwrapImport(markerless),/versión resumida/);
}
for(const v of [3,4]){
 const old={...payload.session,version:v,engineValuationVersion:undefined};assert.equal(ui.unwrapImport(old),old);assert.equal(isReadableReplayProjection(old),false);assert.equal(hasCurrentReplayAuditValuation(old),false);
}
const source=fs.readFileSync('src/components/HistoricalAuditJsonControls.tsx','utf8');
assert.ok(source.indexOf('normalizeSession(unwrapImport(JSON.parse')<source.indexOf('const existing = replayStorageSnapshot()'));
assert.ok(source.indexOf('if (isReadableReplayProjection(session)) throw')<source.indexOf("fetch('/api/validation/historical-audit/save'"));
const serverSource=fs.readFileSync('server.ts','utf8');const route=serverSource.slice(serverSource.indexOf("app.post('/api/validation/historical-audit/save'"));
assert.ok(route.indexOf('validateHistoricalAuditPayload(req.body)')<route.indexOf('await writeFile(latestPath'));
console.log('NAV151 actual normal/strict readable projection, full + raw legacy, reject import/resume/publication, preserve metadata and both reason carriers PASS');
if(process.env.NAV151_FIXTURE)fs.writeFileSync(process.env.NAV151_FIXTURE,JSON.stringify({full,readable:functions.buildReadableReplayAudit(full,true)}));
