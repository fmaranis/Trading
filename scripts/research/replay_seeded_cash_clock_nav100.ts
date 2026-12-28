/** Synthetic reproduction and verification of seeded cash accounting. No live portfolio or trades. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult} from '../../src/investment/decision/portfolioDecisionEngine';
const day=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString(),date=(i:number)=>day(i).slice(0,10);
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic instrument',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'ETF_ETC'}];
const price=(i:number)=>i<=250?100:100+(i-250)*.5;
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...catalog[0],bars:Array.from({length:281},(_,i)=>({timestamp:day(i),open:price(i),high:price(i),low:price(i),close:price(i),volume:1000})),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV100'}}]};
type Case={id:string;rate:number;start:number;dates:number[];seed:number|null;flows?:number[][];hold?:boolean;changed?:boolean};
const cases:Case[]=[
 {id:'seeded_mixed_delay_8',rate:8,start:250,dates:[250,260,270],seed:5000,changed:true},
 {id:'seeded_mixed_delay_0',rate:0,start:250,dates:[250,260,270],seed:5000,changed:true},
 {id:'seeded_all_cash_delay_8',rate:8,start:250,dates:[250,260,270],seed:10000,changed:true},
 {id:'seeded_with_late_flows',rate:8,start:250,dates:[250,260,270],seed:5000,flows:[[263,1000],[266,-500]],changed:true},
 {id:'seeded_no_cash_delay',rate:8,start:250,dates:[250,260,270],seed:0},
 {id:'seeded_no_delay',rate:8,start:260,dates:[260,270],seed:5000},
 {id:'from_zero_delay',rate:8,start:250,dates:[250,260,270],seed:null},
 {id:'seeded_early_flow_already_corrected',rate:8,start:250,dates:[250,260,270],seed:5000,flows:[[252,1000],[256,-500]]},
 {id:'seeded_hold_only',rate:8,start:250,dates:[250,260,270],seed:5000,hold:true},
 {id:'seeded_no_delay_flow',rate:8,start:260,dates:[260,270],seed:5000,flows:[[263,1000]]},
];
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const near=(a:number,b:number,t=1e-8)=>{assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);checks++};
function independent(s:Case){
 let cash=s.seed!,last=s.start,gross=0,tax=0;const snapshots=new Map<number,number>();
 const events=[...new Set([...s.dates.filter(i=>i>250),...(s.flows??[]).map(x=>x[0]),280])].sort((a,b)=>a-b);
 for(const d of events){
  const g=cash*(Math.pow(1+s.rate/100,(d-last)/365)-1),t=g*.19;
  cash+=g-t;gross+=g;tax+=t;last=d;
  for(const [f,a] of s.flows??[])if(f===d)cash+=a;
  snapshots.set(d,cash);
 }
 return {cash,gross,tax,snapshots};
}
const baseline:Record<string,string>={"seeded_no_cash_delay":"e728823b8c1873e51b494e428eee469c9643c64aaf04ec4bab453ab2c680fb65","seeded_no_delay":"5ac5b0987d5d0f39c46185685a12ba9603bba478e6c55e52b17cb8ac8e9d0fd4","from_zero_delay":"d3a5a90ad19f771e775d0f106dd6749467e909234078e9204120e62cb4cee42e","seeded_early_flow_already_corrected":"1066b2f22866ff7288186c1f8e629d7346c38b3d2910028535d6c368bff28908","seeded_hold_only":"4bf5e92ed6b5d7346af6de1910e8f748af18c07aedbdad65181923313601a5a2","seeded_no_delay_flow":"0cad0c66ad95621223d7fc124afe914096438f88962d1ab7366d6b9c4e60cf3f"};
const rows:any[]=[];
for(const s of cases){
 const snapshots:any[]=[];
 const r=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:date(s.start),initialCapitalEur:10000,...(s.seed!==null?{initialPortfolio:{source:'MANUAL',cashEur:s.seed,allocations:s.seed<10000?[{assetId:'A',amountEur:10000-s.seed}]:[]}} as const:{}),riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:s.rate,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:s.dates.map(date),externalCashFlows:(s.flows??[]).map(([i,amountEur],j)=>({id:'f'+j,date:date(i),amountEur,label:'Synthetic cash flow'})),...(s.hold?{simulationMode:'HOLD_ONLY'} as const:{})},input=>{
  snapshots.push({date:input.portfolio.updatedAt.slice(0,10),cash:input.portfolio.cashEur,funds:input.portfolio.funds,holdings:input.portfolio.holdings});
  return {existingPositions:[],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
 });
 const hash=crypto.createHash('sha256').update(JSON.stringify({r,snapshots})).digest('hex');
 if(!process.argv.includes('--reproduce-baseline')){
  if(s.changed){
   const ref=independent(s);const valueAtEnd=(10000-s.seed!)/price(s.start)*price(280);
   eq(r.startDate,date(s.start));eq(r.firstCausalDecisionDate,date(260));eq(snapshots.map(x=>x.date),[date(260),date(270)]);
   for(const [i,d] of [260,270].entries())near(snapshots[i].cash,ref.snapshots.get(d)!);
   near(r.finalValueEur,ref.cash+valueAtEnd);near(r.cashInterestTaxEur,ref.tax);near(r.cashInterestEur,ref.gross);near(r.equityPath.at(-1)!.cashEur,ref.cash,.01);near(r.equityPath.at(-1)!.investedEur,valueAtEnd);
   eq(r.equityPath.filter(p=>p.date<date(260)).every(p=>p.regime==='UNKNOWN'&&p.method==='N/D'),true);
   eq(r.signals.filter(x=>x.executed&&!x.isInitialAllocation).length,0);eq(r.signals.filter(x=>x.isInitialAllocation).length,s.seed!<10000?1:0);
   eq(r.appliedExternalCashFlows.map(x=>[x.scheduledDate,x.appliedDate,x.amountEur]),(s.flows??[]).map(([d,a])=>[date(d),date(d),a]));
   eq(r.materialSignals,0);eq(r.equityPath[0].cashEur,s.seed);
  }else eq(hash,baseline[s.id]);
 }
 rows.push({id:s.id,hash,start:r.startDate,first:r.firstCausalDecisionDate??snapshots[0]?.date,snapshots,final:r.finalValueEur,pathFinal:r.equityPath.at(-1)?.equityEur,cashPath:r.equityPath.at(-1)?.cashEur,gross:r.cashInterestEur,tax:r.cashInterestTaxEur,benchmark:r.allCashFinalEur,staticFinal:r.staticBuyHoldFinalEur,flows:r.appliedExternalCashFlows});
}
console.log(JSON.stringify(rows));if(!process.argv.includes('--reproduce-baseline'))console.error('NAV100 PASS',checks,'independent cash/seed dates, causal prefix, positions and byte-exact unaffected paths');
