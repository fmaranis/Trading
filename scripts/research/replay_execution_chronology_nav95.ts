/** NAV95: synthetic reproduction of execution-date and cash chronology; no provider, user portfolio or holdout. */
import assert from 'node:assert/strict';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../../src/investment/decision/portfolioDecisionEngine';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
const day=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString(),date=(i:number)=>day(i).slice(0,10);
const catalog:AssetUniverseItem[]=['A','B','C'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,isin:'SYNTH_'+assetId,name:'Synthetic fund '+assetId,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}));
const sell=(assetId:string):PortfolioPositionDecision=>({id:assetId,assetId,label:assetId,instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action:'EXIT',reason:'Synthetic isolated chronology fixture'});
const buy=(assetId:string,amountEur:number):ContributionRecommendation=>({category:'GLOBAL_EQUITY',assetId,ticker:'SYNTH_'+assetId,name:'Synthetic '+assetId,instrumentType:'MUTUAL_FUND',amountEur,targetCategoryGapEur:amountEur,reason:'Synthetic fixed purchase'});
const create=(laterA:number,overlap:boolean):MultiAssetDataset=>({timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:310},(_,i)=>i).filter(i=>!(item.assetId==='A'&&(overlap?[302,303,304]:[303,304]).includes(i))&&!(item.assetId==='B'&&(overlap?[302,303,304]:[302]).includes(i))).map(i=>{const price=item.assetId==='A'&&i>=305?laterA:10;return {timestamp:day(i),open:price,high:price,low:price,close:price,volume:1000};}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,isReproducible:true,datasetFingerprint:'SYNTH_NAV95_'+item.assetId}}))});
function run(laterA:number,overlap:boolean){
 const dataset=create(laterA,overlap), snap:any[]=[];
 const result=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:date(300),initialCapitalEur:1000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000}]},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:overlap?[date(301),date(303)]:[date(301)]},input=>{
  snap.push({date:input.portfolio.updatedAt.slice(0,10),funds:input.portfolio.funds?.map(f=>({id:f.id,investedEur:f.investedEur,acquisitionDate:f.acquisitionDate})),cash:input.portfolio.cashEur});
  return {existingPositions:snap.length===1?[sell('A')]:[],contributions:snap.length===1?[buy('B',3000)]:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
 });
 const sale=result.signals.find(s=>s.assetId==='A'&&s.action==='EXIT'&&s.executed)!,purchase=result.signals.find(s=>s.assetId==='B'&&s.action==='BUY'&&s.executed)!;
 const saleEvent=result.events.find(e=>e.type==='EXIT'&&e.ticker==='SYNTH_A')!,transfer=result.events.find(e=>e.type==='TRANSFER')!;
 return {laterA,overlap,snap,sale:{date:sale.executionDate,amount:sale.notionalEur,tax:sale.estimatedTaxEur},buy:{date:purchase.executionDate,amount:purchase.notionalEur,units:purchase.unitsDelta},saleEventDate:saleEvent.date,transferEventDate:transfer.date,transferAmount:transfer.amountEur,pathEarly:result.equityPath.find(p=>p.date===date(303))!,finalEngine:result.finalValueEur,finalPath:result.equityPath.at(-1)!.equityEur};
}
if(!process.argv.includes('--reproduce-baseline')){
 for(const future of [20,40]){assert.throws(()=>run(future,false),(e:Error)=>e.message===`REPLAY_EXECUTION_BATCH_DATE_MISMATCH:${date(301)}:${date(303)}:${date(305)}`);assert.throws(()=>run(future,true),(e:Error)=>e.message===`REPLAY_EXECUTION_DECISION_OVERLAP:${date(301)}:${date(305)}:${date(303)}`);}
 console.log('NAV95 candidate: 4 invalid scenarios fail closed; no false successful replay');
}else for(const overlap of [false,true]){
 const inputs=[create(20,overlap),create(40,overlap)];assert.deepEqual(inputs[0].assets.map(a=>a.bars.filter(b=>b.timestamp<day(305))),inputs[1].assets.map(a=>a.bars.filter(b=>b.timestamp<day(305))),'strictly identical data before changed future quote');
 const a=run(20,overlap),b=run(40,overlap);
 assert.deepEqual(a.snap[0],b.snap[0]);assert.equal(a.sale.date,date(305));assert.equal(b.sale.date,date(305));
 assert.ok(a.buy.amount!==b.buy.amount);
 if(!overlap){assert.equal(a.buy.date,date(303));assert.equal(b.buy.date,date(303));assert.equal(a.saleEventDate,a.buy.date);assert.notEqual(a.finalEngine,a.finalPath);assert.notEqual(b.finalEngine,b.finalPath);assert.notEqual(a.pathEarly.equityEur,b.pathEarly.equityEur);}
 else{assert.equal(a.buy.date,date(305));assert.equal(b.buy.date,date(305));assert.equal(a.snap.length,2);assert.equal(a.snap[1].date,date(303));assert.equal(b.snap[1].date,date(303));assert.ok(a.snap[1].funds?.some((f:any)=>f.id==='B'&&f.acquisitionDate===date(305)));assert.notDeepEqual(a.snap[1],b.snap[1]);}
 console.log(JSON.stringify({scenario:overlap?'future_state_before_next_decision':'buy_before_sale_future_cash',prefixIdenticalThrough:date(304),firstChangedQuote:date(305),a,b}));
}
if(process.argv.includes('--reproduce-baseline'))console.log('NAV95 REPRODUCED: this test deliberately asserts defects in baseline; not a passing correctness gate.');
