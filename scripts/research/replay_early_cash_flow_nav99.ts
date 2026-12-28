/** Synthetic reproduction and regression checks. No live portfolio, orders, providers or strategy selection. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult} from '../../src/investment/decision/portfolioDecisionEngine';
const day=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString(),date=(i:number)=>day(i).slice(0,10);
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic instrument',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'ETF_ETC'}];
const makeDataset=(missing:number[]):MultiAssetDataset=>({timeframe:'1d',assets:[{...catalog[0],bars:Array.from({length:281},(_,i)=>i).filter(i=>!missing.includes(i)).map(i=>({timestamp:day(i),open:100,high:100,low:100,close:100,volume:1000})),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV99'}}]});
const cases=[
 {id:'early_zero',rate:0,flows:[[252,1000],[256,-500]],missing:[],seed:false,decisions:[250,260,270]},
 {id:'early_interest',rate:8,flows:[[252,1000],[256,-500]],missing:[],seed:false,decisions:[250,260,270]},
 {id:'early_seeded_interest',rate:8,flows:[[252,1000],[256,-500]],missing:[],seed:true,decisions:[250,260,270]},
 {id:'early_seeded_position',rate:8,flows:[[252,1000],[256,-500]],missing:[],seed:true,decisions:[250,260,270]},
 {id:'early_non_market_date',rate:8,flows:[[252,1000],[256,-500]],missing:[252,253,256],seed:false,decisions:[250,260,270]},
 {id:'no_early_flow',rate:8,flows:[[263,1000],[266,-500]],missing:[],seed:false,decisions:[250,260,270]},
 {id:'no_flow',rate:8,flows:[],missing:[],seed:false,decisions:[250,260,270]},
 {id:'empty_seeded_no_flow',rate:8,flows:[],missing:[],seed:true,decisions:[250,260,270]},
 {id:'early_full_withdrawal',rate:0,flows:[[252,-10000],[256,1000]],missing:[],seed:false,decisions:[250,260,270]},
];
// Independent fixed-rate net cash calculation at the original event/decision
// boundaries. 19% withholding is the existing unconfirmed-context cash rule.
function independent(rate:number,flows:number[][],decisionDates:number[],last=280,initial=10000){
 let c=initial,lastDate=250,gross=0,tax=0;const snapshots=new Map<number,number>();
 const dates=[...new Set([...flows.map(f=>f[0]),...decisionDates.filter(i=>i>250),last])].sort((a,b)=>a-b);
 for(const d of dates){
  const g=c*(Math.pow(1+rate/100,(d-lastDate)/365)-1),t=g*.19;
  c+=g-t;gross+=g;tax+=t;lastDate=d;
  for(const [f,a] of flows)if(f===d)c+=a;
  snapshots.set(d,c);
 }
 return {c,gross,tax,snapshots};
}
const legacyHashes:Record<string,string>={no_early_flow:'c9b1c44b80f755eaff1fe8227675e78c397248dc4c9700e5f6f84e940dfbd41e',no_flow:'4f3fb421cede2de53efe7dde917b61f9021831fc90cb9ad09857abb50d7307d6',empty_seeded_no_flow:'f4e280c60dc99b9bfc77e1be75d2cfb5aa1f000c162b890c73cba072d79c3d3e'};
const results:any[]=[];let checks=0;
const close=(a:number,b:number,tol=1e-8)=>{assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);checks++};
const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
for(const s of cases){
 const snapshots:any[]=[]; const seededPosition=s.id==='early_seeded_position';
 const r=DynamicHistoricalReplayEngine.run({dataset:makeDataset(s.missing),catalog,startDate:date(250),initialCapitalEur:10000,...(s.seed?{initialPortfolio:{source:'MANUAL',cashEur:seededPosition?5000:10000,allocations:seededPosition?[{assetId:'A',amountEur:5000}]:[]}} as const:{}),riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:s.rate,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:s.decisions.map(date),externalCashFlows:s.flows.map(([i,amountEur],j)=>({id:'f'+j,date:date(i),amountEur,label:'Synthetic cash flow'}))},input=>{
  snapshots.push({date:input.portfolio.updatedAt.slice(0,10),cash:input.portfolio.cashEur});
  return {existingPositions:[],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
 });
 const hash=crypto.createHash('sha256').update(JSON.stringify({r,snapshots})).digest('hex');
 if(!process.argv.includes('--reproduce-baseline')){
  if(s.id.startsWith('early')){
   const ref=independent(s.rate,s.flows,s.decisions,280,seededPosition?5000:10000);
   eq(r.startDate,date(250));eq(r.firstCausalDecisionDate,date(260));eq(snapshots.map(x=>x.date),[date(260),date(270)]);
   eq(r.appliedExternalCashFlows.map(f=>[f.scheduledDate,f.appliedDate,f.amountEur]),s.flows.map(([i,a])=>[date(i),date(i),a]));
   close(r.finalValueEur,ref.c+(seededPosition?5000:0));close(r.cashInterestTaxEur,ref.tax);close(r.cashInterestEur,ref.gross);
   for(const [i,d] of [260,270].entries())close(snapshots[i].cash,ref.snapshots.get(d)!);
   const benchmark=independent(s.rate,s.flows,[]);close(r.allCashFinalEur,benchmark.c);
   close(r.equityPath.at(-1)!.cashEur,ref.c,.01);
   eq(r.equityPath.filter(p=>p.date<date(260)).every(p=>p.regime==='UNKNOWN'&&p.method==='N/D'),true);
   eq(r.signals.filter(x=>x.executed&&!x.isInitialAllocation).length,0);eq(r.signals.filter(x=>x.isInitialAllocation).length,seededPosition?1:0);eq(r.materialSignals,0);
   eq(r.equityPath.reduce((sum,p)=>sum+(p.externalCashFlowEur??0),0),s.flows.reduce((sum,f)=>sum+f[1],0));
  } else if(s.id==='empty_seeded_no_flow'){
   const ref=independent(s.rate,[],s.decisions);
   eq(r.startDate,date(250));eq(r.firstCausalDecisionDate,date(260));
   close(r.finalValueEur,ref.c);close(r.cashInterestTaxEur,ref.tax);close(r.cashInterestEur,ref.gross);
   for(const [i,d] of [260,270].entries())close(snapshots[i].cash,ref.snapshots.get(d)!);
  } else eq(hash,legacyHashes[s.id]);
 }
 results.push({id:s.id,hash,start:r.startDate,firstDecision:snapshots[0].date,snapshots,final:r.finalValueEur,pathFinal:r.equityPath.at(-1)?.cashEur,pathStart:r.equityPath[0],gross:r.cashInterestEur,tax:r.cashInterestTaxEur,net:r.cashInterestNetEur,benchmark:r.allCashFinalEur,flows:r.appliedExternalCashFlows.map(x=>[x.scheduledDate,x.appliedDate,x.amountEur]),pathFlow:r.equityPath.filter(p=>p.externalCashFlowEur).map(p=>[p.date,p.externalCashFlowEur,p.cashEur]),material:r.materialSignals,executed:r.signals.filter(x=>x.executed).length});
}
if(!process.argv.includes('--reproduce-baseline')){
 assert.throws(()=>DynamicHistoricalReplayEngine.run({dataset:makeDataset([]),catalog,startDate:date(250),initialCapitalEur:10000,riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:[date(260)],externalCashFlows:[{id:'early',date:date(252),amountEur:-10001,label:'Synthetic withdrawal'},{id:'later',date:date(256),amountEur:10000,label:'Synthetic contribution'}]},()=>({existingPositions:[],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult)),/REPLAY_EXTERNAL_WITHDRAWAL_EXCEEDS_CASH:2020-09-09/);checks++;
 console.error('NAV99 PASS',checks,'independent cash, dates, past-only prefix, positive/negative flows, and byte-exact unaffected results');
}
console.log(JSON.stringify(results));
