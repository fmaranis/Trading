/** Synthetic fiscal continuity regression: no market fetch or user holdings. */
import assert from 'node:assert/strict';
import {DynamicHistoricalReplayEngine} from '../src/investment/decision/dynamicHistoricalReplay';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../src/investment/decision/portfolioDecisionEngine';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
const day=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString();
const date=(i:number)=>day(i).slice(0,10);
const start=300,transfer=302,exit=304,end=307;
const catalog:AssetUniverseItem[]=['A','B'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,isin:'SYNTH_'+assetId,name:'Synthetic fund '+assetId,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}));
const sell=(assetId:string):PortfolioPositionDecision=>({id:assetId,assetId,label:assetId,instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action:'EXIT',reason:'Synthetic isolated cash/accounting fixture'});
const buy=(amountEur:number):ContributionRecommendation=>({category:'GLOBAL_EQUITY',assetId:'B',ticker:'SYNTH_B',name:'Synthetic B',instrumentType:'MUTUAL_FUND',amountEur,targetCategoryGapEur:amountEur,reason:'Synthetic paired purchase'});
const scenarios=[{id:'full_gain',exitA:20,transferAmount:2000,exitB:15},{id:'partial_gain',exitA:20,transferAmount:600,exitB:15},{id:'full_loss',exitA:5,transferAmount:500,exitB:15}];
const approximately=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const s of scenarios){
 const dataset:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:end+1},(_,i)=>{
 const price=item.assetId==='A'?(i<=start?10:i>=transfer?s.exitA:(10+s.exitA)/2):(i>=exit?s.exitB:10);
 return {timestamp:day(i),open:price,high:price,low:price,close:price,volume:1000};
 }),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,isReproducible:true,datasetFingerprint:'SYNTHETIC_NAV92_'+item.assetId}}))};
 let snapshots:any[]=[];
 const result=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:date(start),initialCapitalEur:1000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000}]},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:[date(transfer-1),date(exit-1)]}, input=>{
   snapshots.push({date:input.portfolio.updatedAt.slice(0,10),funds:input.portfolio.funds,cash:input.portfolio.cashEur});
   const first=snapshots.length===1;
   return {existingPositions:[sell(first?'A':'B')],contributions:first?[buy(s.transferAmount)]:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
 });
 assert.equal(snapshots.length,2);
 const transferEvent=result.events.find(e=>e.type==='TRANSFER')!;
 const saleA=result.signals.find(e=>e.assetId==='A'&&e.action==='EXIT'&&e.executed)!;
 const purchaseB=result.signals.find(e=>e.assetId==='B'&&e.action==='BUY'&&e.executed)!;
 const saleB=result.signals.find(e=>e.assetId==='B'&&e.action==='EXIT'&&e.executed)!;
 const b=snapshots[1].funds.find((x:any)=>x.id==='B');
 const expectedBasis=1000*s.transferAmount/(100*s.exitA);
 const expectedGain=s.transferAmount*s.exitB/10-expectedBasis;
 const expectedTaxB=Math.max(0,expectedGain)*.30;
 approximately(transferEvent.amountEur,s.transferAmount);approximately(saleA.taxDeferredTransferEur,s.transferAmount);
 approximately(purchaseB.notionalEur,s.transferAmount);approximately(b.investedEur,s.transferAmount);
 approximately(saleB.realizedGainEur,expectedGain);
 approximately(saleB.estimatedTaxEur,expectedTaxB);
 assert.equal(transferEvent.date,purchaseB.executionDate);assert.equal(purchaseB.executionDate,saleA.executionDate);
 assert.equal(b.acquisitionDate,purchaseB.executionDate);
 // Market cost/date remain new entry for health; fiscal gain/estimated tax use original lot.
 approximately(result.finalValueEur,100*s.exitA-saleA.estimatedTaxEur-s.transferAmount+saleB.notionalEur-expectedTaxB);
 approximately(result.equityPath.at(-1)!.equityEur,result.finalValueEur);
 approximately(result.totalEstimatedTaxEur,saleA.estimatedTaxEur+expectedTaxB);
 console.log(JSON.stringify({scenario:s.id,sourceBasis:1000,sourceGross:saleA.notionalEur,transferred:s.transferAmount,sourceTax:saleA.estimatedTaxEur,marketDestinationBasis:b.investedEur,expectedDeferredBasisUnderSameDateAssumption:expectedBasis,marketEntryDate:b.acquisitionDate,expectedAcquisitionDate:date(start),saleBProceeds:saleB.notionalEur,actualGain:saleB.realizedGainEur,expectedGain,actualTaxB:saleB.estimatedTaxEur,expectedTaxB,actualFinal:result.finalValueEur,sourceAndTargetExecutionDate:transferEvent.date,eligibilityUnknown:true}));
}
import {consumeReplayFiscalLots,deferredReplayFiscalLots,fiscalBasis} from '../src/investment/decision/replayFiscalLots';
// Multiple FIFO lots, partial consumption and two transfer destinations under
// the declared proportional allocation: retain dates and every cent of basis.
const consumed=consumeReplayFiscalLots([
 {units:100,costEur:1000,acquisitionDate:'2019-01-01'},
 {units:100,costEur:1500,acquisitionDate:'2020-01-01'},
],150);
approximately(consumed.costEur,1750);
assert.deepEqual(consumed.remaining,[{units:50,costEur:750,acquisitionDate:'2020-01-01'}]);
const first=deferredReplayFiscalLots(consumed.consumed,3000,1200,12),second=deferredReplayFiscalLots(consumed.consumed,3000,900,15);
approximately(fiscalBasis(first),700);approximately(fiscalBasis(second),525);
approximately(fiscalBasis(first)+fiscalBasis(second)+1750*(900/3000),consumed.costEur);
approximately(first.reduce((s,l)=>s+l.units,0),100);approximately(second.reduce((s,l)=>s+l.units,0),60);
assert.deepEqual(first.map(x=>x.acquisitionDate),['2019-01-01','2020-01-01']);
assert.deepEqual(second.map(x=>x.acquisitionDate),['2019-01-01','2020-01-01']);
const mixed=[...first,{units:25,costEur:300,acquisitionDate:'2021-01-01'}];
const sale=consumeReplayFiscalLots(mixed,100);
approximately(sale.costEur,700);approximately(fiscalBasis(sale.remaining),300);
assert.equal(sale.remaining[0].acquisitionDate,'2021-01-01');
assert.throws(()=>consumeReplayFiscalLots(consumed.remaining,51),/NOT_COVERED/);
assert.throws(()=>deferredReplayFiscalLots(consumed.consumed,3000,3100,12),/INVALID_ALLOCATION/);
console.log('Replay fiscal continuity full/partial/loss, FIFO, multiple destinations, mixed fresh money PASS');

// Full integration: one source funds two destinations, with additional cash.
const multiCatalog:AssetUniverseItem[]=['A','B','C'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,isin:'SYNTH_'+assetId,name:'Synthetic fund '+assetId,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}));
const makeDataset=(prices:(assetId:string,i:number)=>number):MultiAssetDataset=>({timeframe:'1d',assets:multiCatalog.map(item=>({...item,bars:Array.from({length:312},(_,i)=>{const price=prices(item.assetId,i);return {timestamp:day(i),open:price,high:price,low:price,close:price,volume:1000};}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,isReproducible:true,datasetFingerprint:'SYNTHETIC_NAV93_'+item.assetId}}))});
const buyOther=(assetId:string,amountEur:number):ContributionRecommendation=>({...buy(amountEur),assetId,ticker:'SYNTH_'+assetId,name:'Synthetic '+assetId});
const common={catalog:multiCatalog,startDate:date(start),riskProfile:'MEDIUM' as const,horizonYears:3 as const,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE' as const,minimumBars:252};
let call=0;
const multi=DynamicHistoricalReplayEngine.run({...common,dataset:makeDataset((k,i)=>k==='A'?(i>=302?20:10):(i>=304?15:10)),initialCapitalEur:1500,initialPortfolio:{source:'MANUAL',cashEur:500,allocations:[{assetId:'A',amountEur:1000}]},explicitDecisionDates:[date(301),date(303)]},({portfolio})=>{
 call++;
 if(call===2){approximately(portfolio.funds!.find(f=>f.id==='B')!.investedEur,1200);approximately(portfolio.funds!.find(f=>f.id==='C')!.investedEur,1300);}
 return {existingPositions:call===1?[sell('A')]:[sell('B'),sell('C')],contributions:call===1?[buyOther('B',1200),buyOther('C',1300)]:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
});
assert.equal(call,2);approximately(multi.totalTransferredEur,2000);
approximately(multi.signals.find(s=>s.assetId==='B'&&s.action==='BUY'&&s.executed)!.taxDeferredTransferEur,700);
approximately(multi.signals.find(s=>s.assetId==='C'&&s.action==='BUY'&&s.executed)!.taxDeferredTransferEur,1300);
approximately(multi.signals.find(s=>s.assetId==='B'&&s.action==='EXIT'&&s.executed)!.realizedGainEur,950);
approximately(multi.signals.find(s=>s.assetId==='C'&&s.action==='EXIT'&&s.executed)!.realizedGainEur,1300);
approximately(multi.totalEstimatedTaxEur,675);approximately(multi.finalValueEur,3075);
approximately(multi.equityPath.at(-1)!.equityEur,multi.finalValueEur);

// Repeated transfer carries original base twice rather than resetting it.
call=0;
const chain=DynamicHistoricalReplayEngine.run({...common,dataset:makeDataset((k,i)=>k==='A'?(i>=302?20:10):k==='B'?(i>=304?15:10):(i>=306?20:15)),initialCapitalEur:1000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000}]},explicitDecisionDates:[date(301),date(303),date(305)]},()=>{
 call++;
 return {existingPositions:[sell(['A','B','C'][call-1])],contributions:call===1?[buyOther('B',2000)]:call===2?[buyOther('C',3000)]:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
});
approximately(chain.totalTransferredEur,5000);
approximately(chain.signals.find(s=>s.assetId==='C'&&s.action==='EXIT'&&s.executed)!.notionalEur,4000);
approximately(chain.signals.find(s=>s.assetId==='C'&&s.action==='EXIT'&&s.executed)!.realizedGainEur,3000);
approximately(chain.totalEstimatedTaxEur,900);approximately(chain.finalValueEur,3100);
approximately(chain.equityPath.at(-1)!.equityEur,chain.finalValueEur);
console.log('Replay integration: two destinations + cash and chained transfers PASS');

// A priority ETF rotation may use free cash, but not cash whose fiscal
// deferral was already justified by a paired fund subscription.
const mixedCatalog:AssetUniverseItem[]=[...multiCatalog.slice(0,2),...['E','F'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,name:'Synthetic ETF '+assetId,category:'GLOBAL_EQUITY' as const,currency:'EUR' as const,instrumentType:'ETF_ETC' as const}))];
const market:MultiAssetDataset={timeframe:'1d',assets:mixedCatalog.map(item=>({...item,bars:Array.from({length:310},(_,i)=>{const price=item.assetId==='A'&&i>=302?20:10;return {timestamp:day(i),open:price,high:price,low:price,close:price,volume:1000};}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,isReproducible:true,datasetFingerprint:'SYNTHETIC_NAV93_MIXED_'+item.assetId}}))};
const reserve=DynamicHistoricalReplayEngine.run({...common,catalog:mixedCatalog,dataset:market,initialCapitalEur:2000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000},{assetId:'E',amountEur:1000}]},explicitDecisionDates:[date(301)]},()=>({
 existingPositions:[sell('A'),{...sell('E'),instrumentType:'ETF_ETC',rotationChallengerAssetId:'F'}],
 contributions:[buyOther('B',2000),{...buyOther('F',2000),instrumentType:'ETF_ETC'}],
 warnings:[],exposures:[]
} as unknown as PortfolioDecisionResult));
approximately(reserve.totalTransferredEur,2000);
approximately(reserve.signals.find(s=>s.assetId==='B'&&s.action==='BUY'&&s.executed)!.notionalEur,2000);
const etf=reserve.signals.find(s=>s.assetId==='F'&&s.action==='BUY'&&s.executed)!;
assert.ok(etf.notionalEur>0&&etf.notionalEur+etf.feeEur<=1000);
approximately(reserve.equityPath.at(-1)!.equityEur,reserve.finalValueEur);

// No future bar for B on the actual common execution date: don't credit
// a phantom transfer merely because B had a next bar at an earlier date.
const unavailable:MultiAssetDataset={...market,assets:market.assets.map(a=>a.assetId==='B'?{...a,bars:a.bars.filter(b=>b.timestamp<=day(302))}:a.assetId==='F'?{...a,bars:a.bars.filter(b=>b.timestamp!==day(302))}:a)};
const absent=DynamicHistoricalReplayEngine.run({...common,catalog:mixedCatalog,dataset:unavailable,initialCapitalEur:1000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000}]},explicitDecisionDates:[date(301)]},()=>({
 existingPositions:[sell('A')],contributions:[buyOther('B',2000),{...buyOther('F',1000),instrumentType:'ETF_ETC'}],warnings:[],exposures:[]
} as unknown as PortfolioDecisionResult));
approximately(absent.totalTransferredEur,0);approximately(absent.signals.find(s=>s.assetId==='A'&&s.action==='EXIT'&&s.executed)!.estimatedTaxEur,300);
assert.ok(!absent.signals.some(s=>s.assetId==='B'&&s.action==='BUY'&&s.executed));
approximately(absent.equityPath.at(-1)!.equityEur,absent.finalValueEur);
console.log('Replay integration: earmarked transfer reserve and unavailable destination PASS');
assert.throws(()=>DynamicHistoricalReplayEngine.run({...common,catalog:mixedCatalog,dataset:market,initialCapitalEur:1000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000}]},explicitDecisionDates:[date(301)]},()=>({
 existingPositions:[{...sell('A'),rotationChallengerAssetId:'F'}],contributions:[buyOther('B',2000),{...buyOther('F',1000),instrumentType:'ETF_ETC'}],warnings:[],exposures:[]
} as unknown as PortfolioDecisionResult)),/REPLAY_FISCAL_TRANSFER_ROTATION_CASH_CONFLICT/);
console.log('Replay integration: conflicting paired rotation fails explicitly; no one-sided report');
