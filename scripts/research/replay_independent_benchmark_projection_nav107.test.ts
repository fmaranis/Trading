import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import {beginReplayCashContext,endReplayCashContext,activeReplayCashContextSnapshot,type CashBenchmarkMode} from '../../src/investment/decision/cashBenchmark';
import {allCashBenchmarkWithAppliedFlows,type DynamicReplayAppliedCashFlow} from '../../src/investment/decision/replayExternalCashFlows';
import {independentBenchmarkAnchorsNav107,independentBenchmarkValuesNav107} from './replay_independent_benchmark_projection_nav107';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult} from '../../src/investment/decision/portfolioDecisionEngine';
const start='2022-01-03',end='2025-12-31',day=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10),dates=Array.from({length:2192},(_,i)=>day(i)).filter(x=>x<=end&&![0,6].includes(new Date(x+'T00:00:00Z').getUTCDay()));
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic cash reference',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}];
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...catalog[0],bars:dates.map(x=>({timestamp:x+'T00:00:00Z',open:100,high:100,low:100,close:100,volume:1000})),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV107'}}]};
const sessions=dates.filter(x=>x>=start),reviews=sessions.filter((x,i)=>i===0||x.slice(0,7)!==sessions[i-1].slice(0,7)).filter(x=>x<end);
const f=(id:string,date:string,amountEur:number)=>({id,date,amountEur,label:'Synthetic cash flow'});
const flows=[f('a','2022-05-07',50000),f('b','2023-08-08',-30000)];
type Case={id:string;rate:number;mode:CashBenchmarkMode;confirmed:boolean;prior:number;flows:ReturnType<typeof f>[];hold?:boolean;delayed?:boolean};
const cases:Case[]=[
 {id:'fixed_confirmed',rate:8,mode:'FIXED_USER_RATE',confirmed:true,prior:5990,flows},
 {id:'BCE_confirmed',rate:8,mode:'HISTORICAL_ECB_DFR_FLOOR_0',confirmed:true,prior:49990,flows},
 {id:'withholding',rate:8,mode:'FIXED_USER_RATE',confirmed:false,prior:0,flows},
 {id:'zero',rate:0,mode:'FIXED_USER_RATE',confirmed:true,prior:0,flows},
 {id:'no_flow',rate:8,mode:'FIXED_USER_RATE',confirmed:true,prior:5990,flows:[]},
 {id:'same_day',rate:8,mode:'FIXED_USER_RATE',confirmed:true,prior:5990,flows:[f('z','2022-05-07',-20000),f('a','2022-05-07',50000),f('c',end,1000)]},
 {id:'early_weekend',rate:8,mode:'FIXED_USER_RATE',confirmed:true,prior:5990,flows:[f('a','2022-01-08',10000),...flows],delayed:true},
 {id:'hold_BCE',rate:8,mode:'HISTORICAL_ECB_DFR_FLOOR_0',confirmed:true,prior:49990,flows,hold:true},
];
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};const near=(a:number,b:number)=>{assert.ok(Math.abs(a-b)<.00002,`${a} vs ${b}`);checks++};
const hash=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const rows=[];
// Frozen NAV108 wrapper hashes, captured before changing the chart comparator only.
const frozen={"fixed_confirmed":{"hash":"9921a1369b19a1f6ead1a61bade344fbb8763f7b6917356fa29eb82c1d6cd55a","without":"ad68bb7b185bbb46cd4d35d5f16085dc43b377071251151c20003d7090f39df6","legacyTerminal":1298612.0473112126},"BCE_confirmed":{"hash":"1e3104502663aa8954a6330cb1388d3e5936588db7a11997098e09dc3c2833ae","without":"c02107fcb46f3184a05cccd8d0a16e1770f377e6c2a58bd20894037c6b748341","legacyTerminal":1098036.9254740058},"withholding":{"hash":"4482a871797d8f2ed72bfd7ff7a8f49a9a3dda31addb9055c096286c1084152f","without":"34c168d4aa237a77da9cfb84d9796bdd920f2b0a15e82c44e073ba9a494315d3","legacyTerminal":1310700.759278146},"zero":{"hash":"e48662ad8fe7d2249fa5d68ae329cb8d70fc5a50d4ab44f80e6a8f81750c1f07","without":"556cf8a7c0de4b10cf511c957dd01f107db14d39900fb4aa004bbbc9f0ddc443","legacyTerminal":1020000},"no_flow":{"hash":"7289979b04cd0799c3ea3675727bb0f36ac21121dd7e02bda143fbe2d629765f","without":"b739a7f61a5af3fb47860c92a9c7aa4b2b952bbb5a17e87b0d1cba3b93442c14","legacyTerminal":1272677.2756954643},"same_day":{"hash":"409b614f9017fa374b065c0703653fab96f14dacbc54d84a997a84170af8e24f","without":"c9337dd011d8f0f0cf5b88c8a947a3820176191f85b996b82e8092a105096c02","legacyTerminal":1309368.4675031719},"early_weekend":{"hash":"76a9ff3c5096d71524c39bcc2db9ca891edc828c23102c67c4500b5183f5d557","without":"ed15b015e152809c85c24695e44d5bc5092aae4da237cb5d09b8b4e5199772d9","legacyTerminal":1311293.3991193683},"hold_BCE":{"hash":"b30230fa358bdbdecd3d9f3a181e86eb180bd8341f17b7a39b352069c4f56cff","without":"58664f8b2e33587c8fa963a6c97bafe5673e155187bc82149a35464c98fde5f5","legacyTerminal":1098036.9254740058}} as Record<string,{hash:string;without:string;legacyTerminal:number}>;
for(const c of cases){
 const settings={mode:c.mode,fixedAnnualPct:c.rate,tax:{contextConfirmed:c.confirmed,priorSavingsTaxableBaseEur:c.prior}};
 const r=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:start,initialCapitalEur:1e6,initialPortfolio:{source:'MANUAL',cashEur:1e6,allocations:[]},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkMode:c.mode,cashBenchmarkAnnualPct:c.rate,taxSettings:settings.tax,minimumBars:252,explicitDecisionDates:c.delayed?reviews.slice(1):reviews,externalCashFlows:c.flows,...(c.hold?{simulationMode:'HOLD_ONLY'} as const:{})},()=>({existingPositions:[],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult));
 eq(activeReplayCashContextSnapshot(),null);
 const baseline=hash(r),input={initialCapitalEur:r.initialCapitalEur,startDate:r.startDate,endDate:r.endDate,appliedFlows:r.appliedExternalCashFlows,settings};
 const query=r.equityPath.map(p=>p.date),anchors=independentBenchmarkAnchorsNav107(input),values=independentBenchmarkValuesNav107(input,query);
 near(anchors.at(-1)!.cashEur,r.allCashFinalEur);eq(query.at(-1),r.endDate);
 eq(anchors.map(a=>a.date),[...new Set([r.startDate,...r.appliedExternalCashFlows.map(f=>f.appliedDate),r.endDate])].sort());
 eq(independentBenchmarkValuesNav107(input,query.filter((_,i)=>i%23===0)),values.filter((_,i)=>i%23===0));
 eq(independentBenchmarkValuesNav107(input,[...query].reverse()),[...values].reverse());
 beginReplayCashContext({mode:c.mode,fixedAnnualPct:c.rate,startDate:r.startDate,taxSettings:settings.tax});
 try{
  const snapshot=activeReplayCashContextSnapshot();
  for(const [i,d] of query.entries())near(values[i],allCashBenchmarkWithAppliedFlows({...input,annualPct:c.rate,endDate:d,appliedFlows:input.appliedFlows.filter(f=>f.appliedDate<=d)}).finalEur);
  eq(activeReplayCashContextSnapshot(),snapshot);
 }finally{endReplayCashContext()}
 near(values.at(-1)!,r.allCashFinalEur);eq(hash(r),baseline);
 const deltas=values.map((v,i)=>v-r.equityPath[i].cashBenchmarkEur);
 for(const delta of deltas)near(delta,0);
 eq(hash({...r,equityPath:r.equityPath.map(({cashBenchmarkEur:_,...p})=>p)}),frozen[c.id].without);
 if(!c.flows.length||c.rate===0)eq(baseline,frozen[c.id].hash);
 if(!c.flows.length||c.rate===0)for(const d of deltas)near(d,0);
 const clone={...r,equityPath:r.equityPath.map((p,i)=>({...p,cashBenchmarkEur:values[i]}))};
 eq({...clone,equityPath:clone.equityPath.map(({cashBenchmarkEur:_,...p})=>p)},{...r,equityPath:r.equityPath.map(({cashBenchmarkEur:_,...p})=>p)});
 rows.push({id:c.id,hash:baseline,flows:r.appliedExternalCashFlows,points:query.length,legacyTerminal:frozen[c.id].legacyTerminal,actualTerminal:r.equityPath.at(-1)!.cashBenchmarkEur,projectedTerminal:values.at(-1),summary:r.allCashFinalEur,largestAbsoluteDelta:Math.max(...deltas.map(Math.abs)),maximumPositiveDelta:Math.max(...deltas),minimumDelta:Math.min(...deltas),changedPoints:deltas.filter(d=>Math.abs(d)>1e-8).length});
}
// Pure non-market observation, terminal Sunday and same-day order.
const ap=(id:string,appliedDate:string,amountEur:number):DynamicReplayAppliedCashFlow=>({id,appliedDate,scheduledDate:appliedDate,amountEur,label:'Synthetic',kind:amountEur>0?'CONTRIBUTION':'WITHDRAWAL'});
const pure={initialCapitalEur:1000,startDate:'2024-01-01',endDate:'2024-01-07',appliedFlows:[ap('z','2024-01-06',-1000),ap('a','2024-01-06',1000)],settings:{mode:'FIXED_USER_RATE' as const,fixedAnnualPct:8,tax:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}}};
const v=independentBenchmarkValuesNav107(pure,['2024-01-05','2024-01-06','2024-01-07']);assert(v[0]<v[2]);checks++;
const same={...pure,appliedFlows:[ap('z','2024-01-06',-1500),ap('a','2024-01-06',1000)]};eq(independentBenchmarkAnchorsNav107(same).length,3);
assert.throws(()=>independentBenchmarkAnchorsNav107({...same,appliedFlows:[ap('a','2024-01-06',-1500),ap('z','2024-01-06',1000)]}),/WITHDRAWAL_EXCEEDS/);checks++;
// Dependency evidence: progressive UI multiplies residual holdings by a cash
// comparator balance ratio. A cash contribution is not an interest rate.
const ui=readFileSync(new URL('../../src/components/HistoricalReplayProgressivePanel.tsx',import.meta.url),'utf8');
assert(ui.includes('residualCash *= benchmark / lastBenchmark')&&ui.includes('residualCash *= benchmarkEnd / lastBenchmark'));checks++;
const zeroFlow={...pure,initialCapitalEur:1000,settings:{...pure.settings,fixedAnnualPct:0},appliedFlows:[ap('a','2024-01-06',1000)]};
const zeroValues=independentBenchmarkValuesNav107(zeroFlow,['2024-01-05','2024-01-06']);eq(zeroValues,[1000,2000]);eq(200*zeroValues[1]/zeroValues[0],400); // not valid cash interest on residual 200
// Execute the actual pure function isolated from React and the network. The only
// external dependency is a deterministic synthetic terminal price.
const sf=ts.createSourceFile('panel.tsx',ui,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const fn=sf.statements.find((s):s is ts.FunctionDeclaration=>ts.isFunctionDeclaration(s)&&s.name?.text==='buildExactInitialHold');assert(fn);checks++;
const code=ts.transpileModule(fn.getText(sf),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
const actualHold=new Function('latestPrice',code+'\nreturn buildExactInitialHold;')(()=>100);
const fixture={scan:{},executions:[{id:'one',signalDate:'2024-01-04',executionDate:'2024-01-05',assetId:'A',unitsDelta:8,notionalEur:800,feeEur:0}],path:[{date:'2024-01-04',cashBenchmarkEur:1000},{date:'2024-01-05',cashBenchmarkEur:1000},{date:'2024-01-06',cashBenchmarkEur:2000}],initialCapitalEur:1000,endDate:'2024-01-06'};
const actual=actualHold(fixture),noContribution=actualHold({...fixture,path:fixture.path.map(p=>({...p,cashBenchmarkEur:1000}))});eq(actual.finalEur,1200);eq(noContribution.finalEur,1000);
console.log(JSON.stringify({scope:'NAV109_FLOW_BENCHMARK_PROJECTION_ONLY',checks,rows,uiDependency:{residual:200,zeroRate:0,contribution:1000,ratioResult:400,interestOnlyResidual:200,actualProgressiveHold:actual.finalEur,actualNoContribution: noContribution.finalEur,scope:'existing UI synthetic function isolated; no change to user portfolio'}}));
