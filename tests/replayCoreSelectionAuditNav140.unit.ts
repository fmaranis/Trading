import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DynamicHistoricalReplayEngine } from '../src/investment/decision/dynamicHistoricalReplay';
import { PortfolioDecisionEngine } from '../src/investment/decision/portfolioDecisionEngine';
import { applyCoreArchitectureV1, applyCoreGateV1 } from '../src/investment/decision/portfolioCoreGatePolicy';
import { runDynamicReplayWithRotationExperiment } from '../src/investment/decision/replayRotationPolicyExperiment';
import { buildReplayCoreSelectionReport, readReplayCoreSelectionReport } from '../src/investment/decision/replayCoreSelectionAudit';
import { ReplayCoreSelectionAuditPanel } from '../src/components/ReplayCoreSelectionAuditPanel';
import type { AssetUniverseItem } from '../src/investment/decision/assetUniverse';
import type { MultiAssetDataset } from '../src/investment/portfolioBacktesting/types';
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString();
const catalog:AssetUniverseItem[]=['FUND_VANGUARD_GLOBAL','FUND_VANGUARD_ESG_DEVELOPED'].map((assetId,i)=>({assetId,ticker:'SYNTH_'+i,name:'Synthetic fixture '+i,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}));
const dataset:MultiAssetDataset={timeframe:'1d',assets:catalog.map((asset,j)=>({...asset,bars:Array.from({length:400},(_,i)=>{const px=100*Math.exp(i*(.0007+j*.0003))*(.999+.001*Math.sin(i/9));return {timestamp:date(i),open:px,high:px*1.001,low:px*.999,close:px,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:asset.ticker,isReproducible:true,datasetFingerprint:'NAV140_SYNTH_'+j}}))};
const input={dataset,catalog,startDate:date(300).slice(0,10),initialCapitalEur:10000,riskProfile:'MEDIUM' as const,horizonYears:3 as const,cashBenchmarkMode:'FIXED_USER_RATE' as const,cashBenchmarkAnnualPct:2.5,minimumBars:252,explicitDecisionDates:[300,330,360].map(i=>date(i).slice(0,10))};
const canonical=runDynamicReplayWithRotationExperiment(structuredClone(input),'CORE_ARCHITECTURE_V1');
const reference=DynamicHistoricalReplayEngine.run(structuredClone(input),e=>applyCoreArchitectureV1(e,applyCoreGateV1(e,PortfolioDecisionEngine.evaluate(e))));
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const economic=(r:typeof reference)=>r.signals.map(s=>{const{auditExtensions:_audit,...rest}=s as typeof s&{auditExtensions?:unknown};return rest});
eq(economic(canonical),economic(reference));eq(canonical.equityPath,reference.equityPath);eq(canonical.events,reference.events);
for(const key of ['finalValueEur','totalFeesEur','totalEstimatedTaxEur','allCashFinalEur','staticBuyHoldFinalEur','decisions','totalTransferredEur'] as const)eq(canonical[key],reference[key]);
eq(canonical.coreSelectionAudit.length,canonical.decisions);eq(canonical.coreSelectionAudit.map(x=>x.decisionDate),input.explicitDecisionDates);
assert.ok(canonical.coreSelectionAudit[0].candidates.length===2);checks++;
assert.ok(canonical.coreSelectionAudit[0].selectedAssetId);checks++;
const binding={startDate:input.startDate,endDate:canonical.endDate,frequency:canonical.frequency,initialCapitalEur:canonical.initialCapitalEur,decisionCount:canonical.decisions};
const report=buildReplayCoreSelectionReport(canonical.coreSelectionAudit,binding)!;assert.ok(report);checks++;
eq(report.entries,canonical.coreSelectionAudit);eq(readReplayCoreSelectionReport(JSON.parse(JSON.stringify(report)),binding),report);
eq(readReplayCoreSelectionReport(undefined,binding),null);
for(const mutate of [(r:any)=>r.endDate='2099-01-01',(r:any)=>r.startDate='2021-06-01',(r:any)=>r.entries.pop(),(r:any)=>r.entries[0].decisionDate='2099-01-01',(r:any)=>r.entries[0].decisionAsOfDate='2099-01-01',(r:any)=>r.entries[0].candidates[0].rawScore='1',(r:any)=>r.entries[0].selectedAssetId='OTHER',(r:any)=>r.entries[0].candidates.push(r.entries[0].candidates[0]),(r:any)=>r.entries[0].candidates[0].healthy=1,(r:any)=>r.authority='PRODUCTION']){const changed=structuredClone(report);mutate(changed);eq(readReplayCoreSelectionReport(changed,binding),null)}
eq(readReplayCoreSelectionReport(report,{...binding,frequency:'DAILY'}),null);
const hold=runDynamicReplayWithRotationExperiment({...structuredClone(input),simulationMode:'HOLD_ONLY'},'CORE_ARCHITECTURE_V1');
eq(hold.coreSelectionAudit,[]);eq(buildReplayCoreSelectionReport(hold.coreSelectionAudit,{...binding,decisionCount:0}),null);
const html=renderToStaticMarkup(React.createElement(ReplayCoreSelectionAuditPanel,{report,binding}));
assert.match(html,/Por qué se eligió el core/);assert.match(html,/SYNTH_0/);assert.match(html,/SYNTH_1/);assert.match(html,/No equivale a una orden/);checks+=4;
assert.match(renderToStaticMarkup(React.createElement(ReplayCoreSelectionAuditPanel,{report:undefined,binding})),/N\/D/);checks++;
// Execute the actual server's readable serialization in isolation (no server,
// credentials, requests or GitHub publication). Strict mode may discard signals,
// but must preserve the bound report in summary.
const source=fs.readFileSync('server.ts','utf8');
const code=source.slice(source.indexOf('function finiteOrNull('),source.indexOf('\n}',source.indexOf('function buildReadableReplayAudit('))+2);
const fn=ts.transpileModule("const CHATGPT_REPLAY_FULL_PATH='validation-runs/latest-chatgpt-full.json';\n"+code+'\nexport { buildReadableReplayAudit };',{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
const mod=await import('data:text/javascript;base64,'+Buffer.from(fn).toString('base64'));
const payload={metadata:{format:'TRADING_HISTORICAL_REPLAY_AUDIT'},session:{startDate:binding.startDate,summary:{endDate:binding.endDate,coreSelectionReport:report},checkpoints:[],executions:[],path:[],positions:[],signals:[{action:'AVOID',executed:false}]}};
const full=JSON.parse(JSON.stringify(payload));eq(full.session.summary.coreSelectionReport,report);
for(const strict of [false,true]){const re=mod.buildReadableReplayAudit(payload,strict);eq(re.session.summary.coreSelectionReport,report);eq(re.session.signals,[])}
console.log('NAV140 replay actual core audit + economic parity + export '+checks+' assertions PASS (synthetic only)');
