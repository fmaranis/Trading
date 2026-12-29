/** Synthetic executor contract diagnostic only. No market data or live orders. */
import assert from 'node:assert/strict';
import baseline from '../docs/REPLAY_SHARED_DESTINATION_NAV144_RESULT.json';
import { DynamicHistoricalReplayEngine } from '../src/investment/decision/dynamicHistoricalReplay';
import { buildPortfolioExecutionPlan } from '../src/investment/decision/portfolioExecutionPlan';
import { applyCoreArchitectureV1 } from '../src/investment/decision/portfolioCoreGatePolicy';
import { createReplayCashBookCapture, readReplayCashBookCapture } from '../src/investment/decision/replayCashBookCapture';
import type { PortfolioDecisionResult, PortfolioPositionDecision } from '../src/investment/decision/portfolioDecisionEngine';
import type { AssetUniverseItem } from '../src/investment/decision/assetUniverse';
import type { MultiAssetDataset } from '../src/investment/portfolioBacktesting/types';
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const core='FUND_VANGUARD_GLOBAL';
const catalog:AssetUniverseItem[]=[{assetId:core,ticker:'SYNTH_GLOBAL',isin:'SYNTH_GLOBAL',name:'Synthetic global core',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'},...['A','B','C'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,isin:'SYNTH_'+assetId,name:'Synthetic fund '+assetId,category:'US_EQUITY' as const,currency:'EUR' as const,instrumentType:'MUTUAL_FUND' as const}))];
const dataset:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:310},(_,i)=>{
 const price=item.assetId===core?70+i*.1:10;
 return {timestamp:date(i)+'T00:00:00Z',open:price,high:price,low:price,close:price,volume:1000};}),
 // Local test adapter follows the existing replay fixture contract: the production decision engine rejects SYNTHETIC provenance.
 provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,datasetFingerprint:'SYNTHETIC_NAV144_'+item.assetId,isReproducible:true}}))};
const results=[];
for(const order of [['A'],['A','B'],['B','A'],['A','B','C'],['C','A','B']]){
  const amount=order.length*1000, cash=2000, capital=amount+cash;
  const token=createReplayCashBookCapture();
  let plan:PortfolioDecisionResult|undefined;
  let manualLines:ReturnType<typeof buildPortfolioExecutionPlan>['lines']=[];
  const evaluate=(input:Parameters<typeof applyCoreArchitectureV1>[0])=>{
    const existingPositions:PortfolioPositionDecision[]=order.map(assetId=>({id:assetId,assetId,label:assetId,instrumentType:'MUTUAL_FUND',category:'US_EQUITY',currentValueEur:1000,action:'EXIT',reason:'Synthetic isolated forced exit for executor test',suggestedReductionPct:100}));
    const base:PortfolioDecisionResult={currentInvestedValueEur:amount,currentCashEur:cash,pendingCapitalEur:0,totalPlannedCapitalEur:capital,targetCashEur:cash,deployableToAssetsEur:0,plannedRotationProceedsEur:0,maxPortfolioPositions:12,occupiedPortfolioPositions:order.length,availablePortfolioSlots:12-order.length,recommendedNewInvestmentEur:0,residualPlannedCashEur:cash,exposures:[],existingPositions,contributions:[],warnings:[]};
    plan=applyCoreArchitectureV1(input,base);
    assert.equal(plan.existingPositions.length,order.length);
    assert.ok(plan.existingPositions.every(p=>p.rotationChallengerAssetId===core));
    assert.equal(plan.contributions.length,1);
    assert.equal(plan.contributions[0].assetId,core);
    assert.equal(plan.contributions[0].amountEur,capital-capital*.05);
    assert.equal(plan.residualPlannedCashEur,capital*.05);
    manualLines=buildPortfolioExecutionPlan({portfolio:input.portfolio, scan:input.scan, decisionAsOf:input.decision.asOfDate, portfolioDecision:plan, cashBenchmarkAnnualPct:0}).lines;
    assert.equal(manualLines.filter(x=>x.action==='TRANSFER_FUND').length,order.length);
    assert.equal(manualLines.filter(x=>x.action==='SUBSCRIBE_FUND').reduce((n,x)=>n+(x.amountEur??0),0),cash-capital*.05);
    assert.equal(manualLines.filter(x=>x.action==='TRANSFER_FUND').reduce((n,x)=>n+(x.amountEur??0),0),amount);
    return plan;
  };
  const common={dataset,catalog,startDate:date(300),initialCapitalEur:capital,initialPortfolio:{source:'MANUAL' as const,cashEur:cash,allocations:order.map(assetId=>({assetId,amountEur:1000}))},riskProfile:'MEDIUM' as const,horizonYears:3 as const,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE' as const,minimumBars:252,explicitDecisionDates:[date(301)]};
  const replay=DynamicHistoricalReplayEngine.run({...common,researchCashBookCapture:token},evaluate);
  assert.ok(plan);
  const control=DynamicHistoricalReplayEngine.run(common,evaluate);
  assert.deepEqual(replay,control);
  const sales=replay.signals.filter(s=>s.signalDate===date(301)&&s.action==='EXIT');
  const purchase=replay.signals.find(s=>s.signalDate===date(301)&&s.assetId===core&&s.action==='BUY');
  assert.ok(purchase);
  const book=readReplayCashBookCapture(token),last=book.at(-1)!;
  // Verify ledger accounting independently. No claim on actual fund settlement.
  assert.equal(last.cashEur,replay.equityPath.at(-1)!.cashEur);
  const expectedCash=cash+sales.filter(s=>s.executed).reduce((sum,s)=>sum+s.notionalEur-s.feeEur-s.estimatedTaxEur,0)-(purchase.executed?purchase.notionalEur+purchase.feeEur:0);
  assert.ok(Math.abs(last.cashEur-expectedCash)<1e-7);
  const failure=order.length>1&&sales.some(s=>s.executed)&&!purchase.executed;
  assert.equal(failure,false);
  assert.equal(sales.filter(s=>s.executed).length,order.length);
  assert.equal(purchase.executed,true);assert.equal(last.cashEur,capital*.05);
  assert.equal(replay.totalTransferredEur,amount);
  assert.ok(Math.abs(purchase.notionalEur-(capital-capital*.05))<1e-8);
  results.push({order,oneSidedRotationObserved:failure,manualLines:manualLines.map(x=>({action:x.action,sourceId:x.sourceId??null,targetAssetId:x.targetAssetId??null,amountEur:x.amountEur})),plannedSales:order.length,plannedContributionEur:plan.contributions[0].amountEur,plannedReserveEur:plan.residualPlannedCashEur,sales:sales.map(s=>({asset:s.assetId,executed:s.executed,notionalEur:s.notionalEur,reason:s.reason})),purchase:{executed:purchase.executed,notionalEur:purchase.notionalEur},finalCashEur:last.cashEur,totalTransferredEur:replay.totalTransferredEur,actualReplayCaptureParity:true});
}
assert.deepEqual(results[0],baseline.results[0],'single-source execution and manual plan identical to NAV144');
for(const [a,b] of [[results[1],results[2]],[results[3],results[4]]]){
 assert.equal(a.finalCashEur,b.finalCashEur);assert.equal(a.totalTransferredEur,b.totalTransferredEur);assert.deepEqual(a.purchase,b.purchase);
}
console.log(JSON.stringify({scope:'SYNTHETIC_EXECUTOR_REGRESSION_NO_MARKET_REPLAY',results},null,2));
