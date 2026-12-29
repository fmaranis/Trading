/** Synthetic explicit evaluator to exercise actual replay executor, no financial orders. */
import assert from 'node:assert/strict';
import {DynamicHistoricalReplayEngine} from '../src/investment/decision/dynamicHistoricalReplay';
import {appendRotationCounterfactualAudit} from '../src/investment/decision/rotationCounterfactualAudit';
import {buildReplayRotationExecutionReport} from '../src/investment/decision/replayRotationExecutionReport';
import {readRotationCounterfactualRows} from '../src/investment/decision/replayRotationCounterfactualPresentation';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult} from '../src/investment/decision/portfolioDecisionEngine';
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const start=date(300);
const catalog:AssetUniverseItem[]=['A','T'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,isin:'SYNTH_'+assetId,name:'Synthetic '+assetId,currency:'EUR',category:'GLOBAL_EQUITY',instrumentType:'ETF_ETC'}));
const dataset:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:320},(_,i)=>({timestamp:date(i)+'T00:00:00Z',open:10,high:10,low:10,close:10,volume:10000})).filter((_,i)=>i!==300),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,datasetFingerprint:'SYNTHETIC_NAV151_'+item.assetId,isReproducible:true}}))};
for(const seeded of [false,true]){
 let calls=0;
 const run=(capture:boolean)=>{
  calls=0;
  return DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:start,frequency:'DAILY',initialCapitalEur:5000,riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,minimumBars:252,captureRotationExecutionAudit:capture,explicitDecisionDates:seeded?[date(301)]:[date(301),date(303)],...(seeded?{initialPortfolio:{source:'MANUAL',cashEur:4000,allocations:[{assetId:'A',amountEur:1000}]}}:{})},()=>{
   calls++;
   const sale=seeded||calls===2;
   return {existingPositions:sale?[{id:'A',assetId:'A',label:'A',instrumentType:'ETF_ETC',category:'GLOBAL_EQUITY',currentValueEur:1000,action:'EXIT',rotationChallengerAssetId:'T',reason:'Rotación competitiva persistente 1:1: SYNTH_T aparece'}]:[],contributions:[{assetId:sale?'T':'A',ticker:sale?'SYNTH_T':'SYNTH_A',name:'Synthetic',instrumentType:'ETF_ETC',category:'GLOBAL_EQUITY',amountEur:sale?1500:1000,targetCategoryGapEur:0.2,reason:sale?'Entrada por rotación persistente':'Synthetic test buy'}],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
  });
 };
 const r=run(true),control=run(false),{rotationExecutionAudit,...rest}=r;
 assert.deepEqual(rest,control);
 assert.equal(r.requestedStartDate,start);
 assert.equal(r.startDate,seeded?start:date(301));
 const sale=r.signals.find(s=>s.assetId==='A'&&s.executed&&s.action==='EXIT');
 assert.ok(sale,'actual singleton sale');
 const g=rotationExecutionAudit?.decisions.flatMap(d=>d.groups).find(g=>g.sources.some(s=>s.signalId===sale.id));
 assert.ok(g&&g.mode==='SINGLE_SOURCE'&&g.preflight==='PASSED'&&g.execution==='ALL_EXECUTED');
 const bind=(startDate:string)=>({startDate,endDate:r.endDate,frequency:r.frequency,initialCapitalEur:r.initialCapitalEur,decisionCount:r.decisions});
 const evidence={signals:r.signals,executions:r.signals.filter(s=>s.executed&&s.executionDate&&['EXIT','REDUCE','BUY','ADD'].includes(s.action)).map(s=>({...s,executionDate:s.executionDate!}))};
 assert.ok(buildReplayRotationExecutionReport(rotationExecutionAudit,bind(r.startDate),evidence));
 assert.ok(buildReplayRotationExecutionReport(rotationExecutionAudit,bind(r.requestedStartDate),evidence));
 appendRotationCounterfactualAudit({result:r,dataset,catalog});
 const after={...evidence,executions:r.signals.filter(s=>s.executed&&s.executionDate&&['EXIT','REDUCE','BUY','ADD'].includes(s.action)).map(s=>({...s,executionDate:s.executionDate!}))};
 const report=buildReplayRotationExecutionReport(rotationExecutionAudit,bind(start),after);
 const rows=readRotationCounterfactualRows(report,bind(start),after);
 assert.equal(rows.rows[0].status,'OBSERVED_PROXY');
 console.log(seeded?'seeded':'unseeded','requested',start,'accounting',r.startDate,'actual sale',sale.executionDate,'both bindings accepted, actual proxy',rows.rows[0].status);
}
