/** Synthetic runtime proof of the shared evaluator, not investment advice. */
import assert from 'node:assert/strict';
import {DynamicHistoricalReplayEngine} from '../src/investment/decision/dynamicHistoricalReplay';
import {PortfolioDecisionEngine} from '../src/investment/decision/portfolioDecisionEngine';
import {PortfolioCandidateGate} from '../src/investment/decision/portfolioCandidateGate';
import {runDynamicReplayWithRotationExperiment} from '../src/investment/decision/replayRotationPolicyExperiment';
import {applyCoreArchitectureV1,applyCoreGateV1} from '../src/investment/decision/portfolioCoreGatePolicy';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString();
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic fixture',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}];
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...catalog[0],bars:Array.from({length:400},(_,i)=>{const px=100*Math.exp(i*.0005)*(.999+.001*Math.sin(i/9));return {timestamp:date(i),open:px,high:px*1.001,low:px*.999,close:px,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'NAV103_SYNTH'}}]};
const input={dataset,catalog,startDate:date(300).slice(0,10),initialCapitalEur:10000,riskProfile:'MEDIUM' as const,horizonYears:3 as const,cashBenchmarkMode:'FIXED_USER_RATE' as const,cashBenchmarkAnnualPct:2.5,minimumBars:252,explicitDecisionDates:[300,330,360].map(i=>date(i).slice(0,10))};
const realEval=PortfolioDecisionEngine.evaluate,realGate=PortfolioCandidateGate.apply;
const baseline=DynamicHistoricalReplayEngine.run(structuredClone(input));assert.equal(baseline.decisions,3);
let calls=0,gates=0,hooks=0,latest:ReturnType<typeof realGate>['scan']|undefined,checks=1;
const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
try{
 PortfolioCandidateGate.apply=function(...args:Parameters<typeof realGate>){gates++;const r=realGate.apply(this,args);latest=r.scan;return r};
 PortfolioDecisionEngine.evaluate=function(e:Parameters<typeof realEval>[0]){calls++;eq(this,PortfolioDecisionEngine);eq(e.scan,latest);return realEval.call(this,e)};
 const def=DynamicHistoricalReplayEngine.run(structuredClone(input));
 eq(calls,baseline.decisions);assert.ok(gates>=baseline.decisions);checks++;const defaultGateCount=gates;eq(def,baseline);
 calls=0;gates=0;
 const explicit=DynamicHistoricalReplayEngine.run(structuredClone(input),e=>{hooks++;eq(e.scan,latest);return realEval.call(PortfolioDecisionEngine,e)});
 eq(calls,0);eq(gates,defaultGateCount);eq(hooks,baseline.decisions);eq(explicit,baseline);
 calls=0;gates=0;hooks=0;
 const hold=DynamicHistoricalReplayEngine.run({...structuredClone(input),simulationMode:'HOLD_ONLY'},()=>{throw Error('HOLD_ONLY unexpectedly evaluated')});
 eq(hold.decisions,0);eq(hold.operationalParity,'HOLD_ONLY_NO_DECISIONS');eq(calls,0);eq(gates,0);
 const after=DynamicHistoricalReplayEngine.run(structuredClone(input));eq(after,baseline);eq(calls,baseline.decisions);
 calls=0;gates=0;
 const canonical=runDynamicReplayWithRotationExperiment(structuredClone(input),'CORE_ARCHITECTURE_V1');
 eq(calls,baseline.decisions);assert.ok(gates>=baseline.decisions);checks++;
 const reference=DynamicHistoricalReplayEngine.run(structuredClone(input),e=>applyCoreArchitectureV1(e,applyCoreGateV1(e,realEval.call(PortfolioDecisionEngine,e))));
 const economic=(r:typeof reference)=>r.signals.map(s=>{const{auditExtensions:_audit,...rest}=s as typeof s&{auditExtensions?:unknown};return rest});
 eq(economic(canonical),economic(reference));eq(canonical.equityPath,reference.equityPath);eq(canonical.events,reference.events);eq(canonical.finalValueEur,reference.finalValueEur);
}finally{PortfolioDecisionEngine.evaluate=realEval;PortfolioCandidateGate.apply=realGate}
eq(PortfolioDecisionEngine.evaluate,realEval);eq(PortfolioCandidateGate.apply,realGate);
console.log('NAV103 runtime '+checks+' assertions PASS: default, scoped hook, HOLD_ONLY, shared gated canonical and restoration');
