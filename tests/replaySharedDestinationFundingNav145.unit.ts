/** Synthetic executor contract: group preflight, earmarks, independent routes. */
import assert from 'node:assert/strict';
import { DynamicHistoricalReplayEngine } from '../src/investment/decision/dynamicHistoricalReplay';
import {brokerCommission} from '../src/investment/decision/costAwareExecutionPolicy';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../src/investment/decision/portfolioDecisionEngine';
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
type Type='MUTUAL_FUND'|'ETF_ETC';
type Holding={id:string;amount:number;type?:Type;nextPrice?:number};
type Order={id:string;amount:number;type?:Type;nextPrice?:number;missing?:boolean};
type Sale={id:string;to?:string;type?:Type};
function run(holdings:Holding[],cash:number,sales:Sale[],orders:Order[],laterExit?:string){
 const names=new Map<string,Holding|Order>();for(const i of holdings)names.set(i.id,i);for(const i of orders)names.set(i.id,i);
 const catalog:AssetUniverseItem[]=[...names.values()].map(i=>({assetId:i.id,ticker:'SYNTH_'+i.id,isin:'SYNTH_'+i.id,name:'Synthetic '+i.id,instrumentType:i.type??'MUTUAL_FUND',currency:'EUR',category:'GLOBAL_EQUITY'}));
 const data:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:310},(_,i)=>{const a=names.get(item.assetId)!;const price=i>=302?a.nextPrice??10:10;return {timestamp:date(i)+'T00:00:00Z',open:price,high:price,low:price,close:price,volume:10000}}).filter((_,i)=>!('missing' in names.get(item.assetId)! && (names.get(item.assetId) as Order).missing && i>=302)),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,datasetFingerprint:'SYNTHETIC_NAV145_'+item.assetId,isReproducible:true}}))};
 const initialCapitalEur=cash+holdings.reduce((n,h)=>n+h.amount,0);
 let calls=0;
 const result=DynamicHistoricalReplayEngine.run({dataset:data,catalog,startDate:date(300),initialCapitalEur,initialPortfolio:{source:'MANUAL',cashEur:cash,allocations:holdings.map(h=>({assetId:h.id,amountEur:h.amount}))},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:laterExit?[date(301),date(303)]:[date(301)]},()=>{
  calls++;
  if(calls===2&&laterExit)return {existingPositions:[{id:laterExit,assetId:laterExit,label:laterExit,instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action:'EXIT',reason:'Synthetic later taxable exit'}],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
  return ({
  existingPositions:sales.map(s=>({id:s.id,assetId:s.id,label:s.id,instrumentType:s.type??holdings.find(h=>h.id===s.id)?.type??'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:holdings.find(h=>h.id===s.id)?.amount??1000,action:'EXIT',rotationChallengerAssetId:s.to??null,reason:'Synthetic isolated forced exit'} as PortfolioPositionDecision)),
  contributions:orders.map(o=>({assetId:o.id,ticker:'SYNTH_'+o.id,name:'Synthetic '+o.id,instrumentType:o.type??'MUTUAL_FUND',category:'GLOBAL_EQUITY',amountEur:o.amount,targetCategoryGapEur:o.amount,reason:'Synthetic allocated purchase'} as ContributionRecommendation)),warnings:[],exposures:[]
 } as unknown as PortfolioDecisionResult);
 });
 return result;
}
const executed=(r:ReturnType<typeof run>,id:string,action:string)=>r.signals.find(s=>s.assetId===id&&s.action===action&&s.executed);
const transferPairs=(r:ReturnType<typeof run>)=>r.events.filter(e=>e.type==='TRANSFER').map(e=>[e.sourceTicker,e.targetTicker,e.amountEur]).sort();
const approx=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
const groups=[{id:'A',to:'T'},{id:'B',to:'T'}];
const pair=[{id:'A',amount:1000},{id:'B',amount:1000}];
// Missing incumbent in actual holdings: no sales of the remaining member.
let r=run([pair[0]],2000,groups,[{id:'T',amount:2800}]);
assert.equal(executed(r,'A','EXIT'),undefined);assert.equal(executed(r,'T','BUY'),undefined);
assert.match(r.signals.find(s=>s.assetId==='A'&&s.action==='EXIT')!.reason,/MULTI_SOURCE_ROTATION_BLOCKED/);
approx(r.equityPath.at(-1)!.cashEur,2000);
console.log('missing member blocks whole group PASS');
// Missing subsequent bar: existing synchronized-batch behaviour executes none.
r=run(pair,2000,groups,[{id:'T',amount:3800,missing:true}]);
assert.equal(executed(r,'A','EXIT'),undefined);assert.equal(executed(r,'B','EXIT'),undefined);assert.equal(executed(r,'T','BUY'),undefined);approx(r.equityPath.at(-1)!.cashEur,2000);
console.log('missing destination bar PASS');
// Price of one ETF unit exceeds group funding.
r=run(pair,2000,groups,[{id:'T',amount:3800,type:'ETF_ETC',nextPrice:10000}]);
assert.equal(executed(r,'A','EXIT'),undefined);assert.equal(executed(r,'B','EXIT'),undefined);assert.equal(executed(r,'T','BUY'),undefined);
approx(r.equityPath.at(-1)!.cashEur,2000);
console.log('destination whole-unit affordability PASS');
// Tiny listed member cannot economically sell; block group, but independent sale remains.
r=run([{id:'A',amount:1000},{id:'B',amount:5,type:'ETF_ETC'},{id:'C',amount:1000}],2000,[...groups,{id:'C'}],[{id:'T',amount:2800}]);
assert.equal(executed(r,'A','EXIT'),undefined);assert.equal(executed(r,'B','EXIT'),undefined);assert.ok(executed(r,'C','EXIT'));assert.equal(executed(r,'T','BUY'),undefined);
approx(r.equityPath.at(-1)!.cashEur,3000);
console.log('unviable sale blocks group without blocking independent sale PASS');
// Mixed origins, one fund and one ETF. Only actual fund proceeds receive fiscal transfer.
r=run([{id:'A',amount:1000},{id:'B',amount:1000,type:'ETF_ETC'}],2000,groups,[{id:'T',amount:3800}]);
assert.ok(executed(r,'A','EXIT')&&executed(r,'B','EXIT')&&executed(r,'T','BUY'));
assert.deepEqual(transferPairs(r),[['SYNTH_A','SYNTH_T',1000]]);
approx(r.equityPath.at(-1)!.cashEur,200-brokerCommission(1000));
console.log('mixed source fund/ETF PASS');
// Two distinct shared destinations, one is ETF; do not reuse its fund gains as transfer to an unrelated fund.
const all=[...pair,{id:'C',amount:1000,nextPrice:20},{id:'D',amount:1000,nextPrice:20},{id:'E',amount:1000}];
const multiSales=[...groups,{id:'C',to:'U'},{id:'D',to:'U'},{id:'E'}];
const buys=[{id:'T',amount:2000},{id:'U',amount:2000,type:'ETF_ETC' as const},{id:'V',amount:1000}];
r=run(all,2000,multiSales,buys);
assert.ok(['A','B','C','D','E'].every(id=>executed(r,id,'EXIT')));
assert.ok(['T','U','V'].every(id=>executed(r,id,'BUY')));
assert.deepEqual(transferPairs(r),[['SYNTH_A','SYNTH_T',1000],['SYNTH_B','SYNTH_T',1000],['SYNTH_E','SYNTH_V',1000]]);
approx(r.totalEstimatedTaxEur,600);approx(r.totalTransferredEur,3000);
const reordered=run([...all].reverse(),2000,[...multiSales].reverse(),[...buys].reverse());
assert.deepEqual(transferPairs(reordered),transferPairs(r));approx(reordered.totalEstimatedTaxEur,r.totalEstimatedTaxEur);approx(reordered.finalValueEur,r.finalValueEur);
console.log('two groups, unrelated legacy fund purchase, ETF tax and permutation PASS');
// Two destinations each individually count shared initial cash. A late whole-unit
// conflict must not be returned as a unilateral report.
assert.throws(()=>run([{id:'A',amount:100},{id:'B',amount:100},{id:'C',amount:100},{id:'D',amount:100}],1000,[...groups,{id:'C',to:'U'},{id:'D',to:'U'}],[{id:'T',amount:1000,type:'ETF_ETC',nextPrice:900},{id:'U',amount:1000,type:'ETF_ETC',nextPrice:900}]),/REPLAY_MULTI_SOURCE_ROTATION_INCOMPLETE_GROUP/);
console.log('shared cash conflict fails closed instead of unilateral report PASS');

// Fiscal basis must survive both same-day transfers and later taxable exit.
r=run([{id:'A',amount:1000,nextPrice:20},{id:'B',amount:1000,nextPrice:15}],0,groups,[{id:'T',amount:3500}],'T');
assert.deepEqual(transferPairs(r),[['SYNTH_A','SYNTH_T',2000],['SYNTH_B','SYNTH_T',1500]]);
approx(executed(r,'A','EXIT')!.estimatedTaxEur,0);approx(executed(r,'B','EXIT')!.estimatedTaxEur,0);
approx(executed(r,'T','EXIT')!.realizedGainEur,1500);approx(executed(r,'T','EXIT')!.estimatedTaxEur,450);
approx(r.finalValueEur,3050);
console.log('two source fiscal lots retain original basis across later taxable exit PASS');
