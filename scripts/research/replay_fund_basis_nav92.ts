/** Synthetic reproduction only; no policy, no market fetch, no user holdings.
 * This intentionally verifies the observed baseline defect rather than fixing it.
 */
import assert from 'node:assert/strict';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../../src/investment/decision/portfolioDecisionEngine';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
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
 approximately(saleB.realizedGainEur,s.transferAmount*(s.exitB/10-1));
 approximately(saleB.estimatedTaxEur,Math.max(0,saleB.realizedGainEur)*.30);
 assert.equal(transferEvent.date,purchaseB.executionDate);assert.equal(purchaseB.executionDate,saleA.executionDate);
 assert.equal(b.acquisitionDate,purchaseB.executionDate);
 assert.notEqual(b.investedEur,expectedBasis);
 assert.notEqual(b.acquisitionDate,date(start));
 assert.ok(Math.abs(saleB.estimatedTaxEur-expectedTaxB)>0.01);
 console.log(JSON.stringify({scenario:s.id,sourceBasis:1000,sourceGross:saleA.notionalEur,transferred:s.transferAmount,sourceTax:saleA.estimatedTaxEur,actualDestinationBasis:b.investedEur,expectedDeferredBasisUnderSameDateAssumption:expectedBasis,actualAcquisitionDate:b.acquisitionDate,expectedAcquisitionDate:date(start),saleBProceeds:saleB.notionalEur,actualGain:saleB.realizedGainEur,expectedGain,actualTaxB:saleB.estimatedTaxEur,expectedTaxB,actualFinal:result.finalValueEur,expectedFinalSameDate:result.finalValueEur+saleB.estimatedTaxEur-expectedTaxB,sourceAndTargetExecutionDate:transferEvent.date,eligibilityUnknown:true}));
}
