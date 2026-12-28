/** Synthetic byte-equivalence test for NAV97: same decisions/date contract,
 * no user data, provider calls, holdout or order. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../../src/investment/decision/portfolioDecisionEngine';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
const day=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString(),date=(i:number)=>day(i).slice(0,10);
const catalog:AssetUniverseItem[]=['A','B','C'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,isin:'SYNTH_'+assetId,name:'Synthetic fund '+assetId,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:assetId==='C'?'ETF_ETC':'MUTUAL_FUND'}));
const sell=(assetId:string,action:'EXIT'|'REDUCE'='EXIT',amount=0):PortfolioPositionDecision=>({id:assetId,assetId,label:assetId,instrumentType:assetId==='C'?'ETF_ETC':'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action,reduceAmountEur:amount,reason:'Synthetic isolated chronology fixture'} as PortfolioPositionDecision);
const buy=(assetId:string,amountEur:number):ContributionRecommendation=>({category:'GLOBAL_EQUITY',assetId,ticker:'SYNTH_'+assetId,name:'Synthetic '+assetId,instrumentType:assetId==='C'?'ETF_ETC':'MUTUAL_FUND',amountEur,targetCategoryGapEur:amountEur,reason:'Synthetic fixed purchase'});
const fixtures=[
 {id:'full',amount:2000,future:20,dates:[301,303],skipA:[],skipB:[],nextExit:true},
 {id:'partial',amount:600,future:20,dates:[301,303],skipA:[],skipB:[],nextExit:true},
 {id:'loss',amount:500,future:5,dates:[301,303],skipA:[],skipB:[],nextExit:true},
 {id:'same_execution_day_decision',amount:2000,future:20,dates:[301,302,304],skipA:[],skipB:[],nextExit:true},
 {id:'synchronized_later_with_flow',amount:2300,future:20,dates:[301,305],skipA:[302,303],skipB:[302,303],nextExit:true,flow:true},
 {id:'staggered_first_bars_same_batch',amount:2000,future:20,dates:[301,305],skipA:[302],skipB:[],nextExit:true},
 {id:'unavailable_destination',amount:2000,future:20,dates:[301],skipA:[],skipB:[302,303,304,305,306,307,308,309],nextExit:false},
 {id:'terminal_batch',amount:2000,future:20,dates:[308],skipA:[],skipB:[],nextExit:false},
 {id:'fund_to_etf',amount:1500,future:20,dates:[301,303],skipA:[],skipB:[],nextExit:true,etf:true},
 {id:'no_trade',amount:0,future:20,dates:[301,303],skipA:[],skipB:[],nextExit:false},
];
const output:any[]=[];
for(const s of fixtures){
 const target=s.etf?'C':'B';
 const dataset:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:310},(_,i)=>i).filter(i=>!(item.assetId==='A'&&s.skipA.includes(i))&&!(item.assetId==='B'&&s.skipB.includes(i))).map(i=>{const price=item.assetId==='A'&&i>=302?s.future:item.assetId===target&&i>=304?15:10;return {timestamp:day(i),open:price,high:price,low:price,close:price,volume:1000};}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,isReproducible:true,datasetFingerprint:'SYNTH_NAV97_'+item.assetId}}))};
 let snapshots:any[]=[];
 const result=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:date(300),initialCapitalEur:1000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000}]},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:s.dates.map(date),...(s.flow?{externalCashFlows:[{id:'deposit',date:date(303),amountEur:300,label:'synthetic flow'}]}:{})},input=>{
  snapshots.push({date:input.portfolio.updatedAt.slice(0,10),funds:input.portfolio.funds,holdings:input.portfolio.holdings,cash:input.portfolio.cashEur});
  const first=snapshots.length===1;
  return {existingPositions:s.amount?(first?[sell('A')]:s.nextExit&&snapshots.length===2?[sell(target)]:[]):[],contributions:s.amount&&first?[buy(target,s.amount)]:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
 });
 const hash=crypto.createHash('sha256').update(JSON.stringify({result,snapshots})).digest('hex');
 assert.ok(Math.abs((result.equityPath.at(-1)?.equityEur??0)-result.finalValueEur)<1e-6);
 if(s.id==='same_execution_day_decision')assert.ok(snapshots[1].funds?.some((x:any)=>x.id==='B'&&x.acquisitionDate===date(302)));
 if(s.id==='unavailable_destination')assert.ok(!result.signals.some(x=>x.action==='EXIT'&&x.executed));
 if(s.id==='terminal_batch')assert.ok(result.signals.some(x=>x.action==='BUY'&&x.executionDate===date(309)));
 output.push({id:s.id,hash,final:result.finalValueEur,executed:result.signals.filter(x=>x.executed).map(x=>[x.action,x.assetId,x.executionDate]),flow:result.appliedExternalCashFlows});
}
// Frozen NAV96 baseline hashes from identical synthetic fixtures, including full result and decision snapshots.
const nav96Expected={"full":"b4baddfb63522fdee3f9b5c7b9914bc6f67f993734665f9319aba18bfa1a0171","partial":"eacfc9c19207d43516efa41319d04b88caab55a686e3675e62bd33c107c1c0ef","loss":"1ed578031ddfca3e2ba62beac0f98765355d1119084da944be40244b62350d89","same_execution_day_decision":"3d20363d85000beef94540c743fafffac446b8b6663cc18276d05fc78032740a","synchronized_later_with_flow":"5c179226f5d961920d337d20dbfa1602a94f2dfcaee151e0e3a122749ca96e1e","staggered_first_bars_same_batch":"16f91178ee61f75dbf9071d034c19222dcd4afa532c0d8aa6233576365980268","unavailable_destination":"f7352d36cb85bd7e90daa66d530aebf5320f728ae14d220d842c7aa2a8bbc6c3","terminal_batch":"12b828a564a0539824e0819ab8a84888f07b305193cd162e82ee660066f96b31","fund_to_etf":"e79fdd49c70bd34bbf8df14c2ae323d4dfefa0c5b59562b4a42f200df31aaaf1","no_trade":"3a184702aed589a93671801e5230ad01593aa8e940f27da6ea8df724dfb3c70d"};
if(process.argv.includes('--compare-nav96'))assert.deepEqual(Object.fromEntries(output.map(x=>[x.id,x.hash])),nav96Expected);
console.log(JSON.stringify(output));
