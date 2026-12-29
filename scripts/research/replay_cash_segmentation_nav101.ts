/** Synthetic diagnostics for model cash segmentation. Frozen app assumptions, not legal/investment advice. */
import assert from 'node:assert/strict';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult,PortfolioPositionDecision} from '../../src/investment/decision/portfolioDecisionEngine';
const d=(n:number)=>new Date(Date.UTC(2020,0,1)+n*86400000).toISOString().slice(0,10),day=(s:string)=>Math.round((Date.parse(s+'T00:00:00Z')-Date.UTC(2020,0,1))/86400000);
const start='2022-01-03',end='2025-12-31',dates=Array.from({length:day(end)+1},(_,i)=>d(i)).filter(x=>![0,6].includes(new Date(x+'T00:00:00Z').getUTCDay()));
const sessions=dates.filter(x=>x>=start),reviews=sessions.filter((x,i)=>i===0||x.slice(0,7)!==sessions[i-1].slice(0,7)).filter(x=>x<end);
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic cash reference',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}];
const makeDataset=(gain=false):MultiAssetDataset=>({timeframe:'1d',assets:[{...catalog[0],bars:dates.map(x=>{const p=gain&&x>='2022-02-02'?120:100;return {timestamp:x+'T00:00:00Z',open:p,high:p,low:p,close:p,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV101'}}]});
type F={id:string;date:string;amountEur:number;label:string};
type C={id:string;capital:number;fixed:number;mode:'FIXED_USER_RATE'|'HISTORICAL_ECB_DFR_FLOOR_0';prior:number;confirmed:boolean;flow?:F[];hold?:boolean;review?:string[]};
const flow=[{id:'a',date:'2022-05-07',amountEur:50000,label:'Synthetic off-market contribution'},{id:'b',date:'2023-08-08',amountEur:-30000,label:'Synthetic withdrawal'}];
const cases:C[]=[
 {id:'zero',capital:1000000,fixed:0,mode:'FIXED_USER_RATE',prior:0,confirmed:true},
 {id:'fixed_small',capital:10000,fixed:8,mode:'FIXED_USER_RATE',prior:0,confirmed:false},
 {id:'fixed_large',capital:1000000,fixed:8,mode:'FIXED_USER_RATE',prior:0,confirmed:false},
 {id:'progressive_large',capital:1000000,fixed:8,mode:'FIXED_USER_RATE',prior:5990,confirmed:true},
 {id:'progressive_BCE',capital:1000000,fixed:8,mode:'HISTORICAL_ECB_DFR_FLOOR_0',prior:49990,confirmed:true},
 {id:'flow_BCE',capital:1000000,fixed:8,mode:'HISTORICAL_ECB_DFR_FLOOR_0',prior:49990,confirmed:true,flow},
 {id:'flow_fixed',capital:1000000,fixed:8,mode:'FIXED_USER_RATE',prior:5990,confirmed:true,flow},
 {id:'quarterly_fixed',capital:1000000,fixed:8,mode:'FIXED_USER_RATE',prior:5990,confirmed:true,review:reviews.filter((_,i)=>i%3===0)},
 {id:'hold_fixed',capital:1000000,fixed:8,mode:'FIXED_USER_RATE',prior:5990,confirmed:true,hold:true},
];
// Independently restate the frozen application rate and tax input table for
// these ranges; these are simulation assumptions, not verified legal rates.
const bce:[string,number][]=[['2022-01-01',0],['2022-07-27',0],['2022-09-14',.75],['2022-11-02',1.5],['2022-12-21',2],['2023-02-08',2.5],['2023-03-22',3],['2023-05-10',3.25],['2023-06-21',3.5],['2023-08-02',3.75],['2023-09-20',4],['2024-06-12',3.75],['2024-09-18',3.5],['2024-10-23',3.25],['2024-12-18',3],['2025-02-05',2.75],['2025-03-12',2.5],['2025-04-23',2.25],['2025-06-11',2]];
function bracket(x:number){return Math.min(x,6000)*.19+Math.max(0,Math.min(x-6000,44000))*.21+Math.max(0,Math.min(x-50000,150000))*.23+Math.max(0,Math.min(x-200000,100000))*.27+Math.max(0,x-300000)*.30}
function rate(c:C,date:string){return c.mode==='FIXED_USER_RATE'?c.fixed:bce.filter(x=>x[0]<=date).at(-1)?.[1]??0}
function reference(c:C,clockDates:string[],flows:F[]=[],initial=c.capital,startingTaxHistory:Map<string,number>=new Map()){
 let cash=initial,last=start,gross=0,tax=0;const yearGross=new Map(startingTaxHistory),snap=new Map<string,number>();
 const all=[...new Set([start,end,...clockDates,...flows.map(f=>f.date)])].sort();
 for(const target of all){
  const inner=[...new Set([last,target,...['2023-01-01','2024-01-01','2025-01-01'].filter(x=>x>last&&x<target),...(c.mode==='HISTORICAL_ECB_DFR_FLOOR_0'?bce.map(x=>x[0]).filter(x=>x>last&&x<target):[])])].sort();
  for(let i=1;i<inner.length;i++){
   const a=inner[i-1],b=inner[i],g=cash*(Math.pow(1+rate(c,a)/100,(day(b)-day(a))/365)-1),y=b.slice(0,4),prior=c.prior+(yearGross.get(y)??0);
   const t=c.confirmed?Math.max(0,bracket(prior+g)-bracket(prior)):g*.19;
   cash+=g-t;gross+=g;tax+=t;yearGross.set(y,(yearGross.get(y)??0)+g);
  }
  for(const f of flows)if(f.date===target)cash+=f.amountEur;
  last=target;snap.set(target,cash);
 }
 return {cash,gross,tax,snap,yearGross};
}
const frozenEngine:Record<string,number[]>={"zero":[1000000,0,1000000],"fixed_small":[12829.519250772792,663.7143921565805,12850.549953666447],"fixed_large":[1282951.9250772798,66371.43921565815,1285054.9953666443],"progressive_large":[1271335.7611722664,76474.83775275495,1272677.2756954643],"progressive_BCE":[1076025.0610268994,22707.74550154133,1076080.9685104876],"flow_BCE":[1098056.1305331902,23314.428600823125,1098113.0439592903],"flow_fixed":[1298846.864850198,78718.41417603305,1300096.5051030098],"quarterly_fixed":[1271783.0598677874,76608.44645401431,1272677.2756954643],"hold_fixed":[1272677.2756954643,78018.92650643739,1272677.2756954643]};
let checks=0;const near=(a:number,b:number,t=.00002)=>{assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);checks++};
const rows:any[]=[];
const empty=()=>({existingPositions:[],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult);
for(const c of cases){
 const ds=c.review??reviews,snap:any[]=[];
 const r=DynamicHistoricalReplayEngine.run({dataset:makeDataset(),catalog,startDate:start,initialCapitalEur:c.capital,initialPortfolio:{source:'MANUAL',cashEur:c.capital,allocations:[]},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkMode:c.mode,cashBenchmarkAnnualPct:c.fixed,taxSettings:{contextConfirmed:c.confirmed,priorSavingsTaxableBaseEur:c.prior},minimumBars:252,explicitDecisionDates:ds,externalCashFlows:c.flow??[],...(c.hold?{simulationMode:'HOLD_ONLY'} as const:{})},input=>{snap.push({date:input.portfolio.updatedAt.slice(0,10),cash:input.portfolio.cashEur});return empty()});
 const applied=r.appliedExternalCashFlows.map(f=>({id:f.id,date:f.appliedDate,amountEur:f.amountEur,label:f.label}));
 const eng=reference(c,snap.map(x=>x.date),applied);
 const pathFlows=applied.map(f=>({...f,date:sessions.find(d=>d>=f.date)!}));const path=reference(c,sessions,pathFlows);
 const bench=reference(c,[],applied);
 assert.deepEqual([r.finalValueEur,r.cashInterestTaxEur,r.allCashFinalEur],frozenEngine[c.id]);checks++;
 near(r.finalValueEur,eng.cash);near(r.cashInterestTaxEur,eng.tax);near(r.cashInterestEur,eng.gross);near(r.allCashFinalEur,bench.cash);
 const contaminated=reference(c,sessions,pathFlows,c.capital,path.yearGross);
 // A previously rendered static-hold path leaves its tax ledger in PATH;
 // a second historical path restarts the date but does not clear PATH years.
 if(c.confirmed&&!c.hold){near(r.staticBuyHoldFinalEur!,path.cash);near(r.equityPath.at(-1)!.cashEur,process.argv.includes('--reproduce-baseline')?contaminated.cash:path.cash)}
 else near(r.equityPath.at(-1)!.cashEur,path.cash);
 // The chart now observes the independent booked comparator, not the daily-mutating portfolio path.
 near(r.equityPath.at(-1)!.cashBenchmarkEur,bench.cash);
 for(const x of snap)near(x.cash,eng.snap.get(x.date)!);
 rows.push({id:c.id,capital:c.capital,mode:c.mode,confirmed:c.confirmed,decisions:snap.length,days:sessions.length,final:r.finalValueEur,pathFinal:r.equityPath.at(-1)!.cashEur,benchmark:r.allCashFinalEur,pathBenchmark:r.equityPath.at(-1)!.cashBenchmarkEur,engineMinusPath:r.finalValueEur-r.equityPath.at(-1)!.cashEur,engineMinusBenchmark:r.finalValueEur-r.allCashFinalEur,engineTax:r.cashInterestTaxEur,pathModeledTax:path.tax,benchmarkModeledTax:bench.tax,independentPathFinal:path.cash,staticFinal:r.staticBuyHoldFinalEur,contaminationGap:r.equityPath.at(-1)!.cashEur-path.cash,contaminatedReference:contaminated.cash,applied});
}
console.log(JSON.stringify(rows));console.error('NAV101 cash-only parity PASS',checks,'independent model checks');
