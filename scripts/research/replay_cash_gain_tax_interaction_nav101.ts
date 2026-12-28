/** Reproduction of app-internal progressive tax ledger separation, not a tax/legal opinion. */
import assert from 'node:assert/strict';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult,PortfolioPositionDecision} from '../../src/investment/decision/portfolioDecisionEngine';
const start='2022-01-03',end='2022-03-01',review='2022-02-01',saleDate='2022-02-02';
const days=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000;
const dates=Array.from({length:Math.round(days('2020-01-01',end))+1},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
const catalog:AssetUniverseItem[]=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic fund',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}];
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...catalog[0],bars:dates.map(x=>{const p=x>=saleDate?120:100;return {timestamp:x+'T00:00:00Z',open:p,high:p,low:p,close:p,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV101_TAX'}}]};
const prior=5990;let k=0;
const r=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:start,initialCapitalEur:1000000,initialPortfolio:{source:'MANUAL',cashEur:500000,allocations:[{assetId:'A',amountEur:500000}]},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkMode:'FIXED_USER_RATE',cashBenchmarkAnnualPct:8,taxSettings:{contextConfirmed:true,priorSavingsTaxableBaseEur:prior},minimumBars:252,explicitDecisionDates:[start,review]},()=>{
 k++;const exit={id:'A',assetId:'A',label:'A',instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action:'EXIT',reduceAmountEur:0,reason:'Synthetic isolated sale'} as PortfolioPositionDecision;
 return {existingPositions:k===2?[exit]:[],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
});
const sell=r.signals.find(x=>x.executed&&x.action==='EXIT')!;assert.equal(sell.executionDate,saleDate);assert.ok(sell.realizedGainEur>0);
function bracket(x:number){return Math.min(x,6000)*.19+Math.max(0,Math.min(x-6000,44000))*.21+Math.max(0,Math.min(x-50000,150000))*.23+Math.max(0,Math.min(x-200000,100000))*.27+Math.max(0,x-300000)*.30}
let cash=500000,gross=0,tax=0,last=start;
for(const date of [review,saleDate]){
 const g=cash*(Math.pow(1.08,days(last,date)/365)-1),t=bracket(prior+gross+g)-bracket(prior+gross);
 cash+=g-t;gross+=g;tax+=t;last=date;
}
const currentSeparate=bracket(prior+sell.realizedGainEur)-bracket(prior);
const linkedIncome=bracket(prior+gross+sell.realizedGainEur)-bracket(prior+gross);
assert.ok(Math.abs(currentSeparate-sell.estimatedTaxEur)<1e-8);
assert.ok(linkedIncome>sell.estimatedTaxEur+1);
console.log(JSON.stringify({scope:'SYNTHETIC_MODEL_DIAGNOSTIC_NOT_TAX_ADVICE',saleDate:sell.executionDate,realizedGain:sell.realizedGainEur,grossInterestBeforeSale:gross,interestTaxBeforeSale:tax,currentSaleTax:sell.estimatedTaxEur,sharedBaseSaleTaxUnderSameModel:linkedIncome,deltaSaleTax:linkedIncome-sell.estimatedTaxEur,final:r.finalValueEur,cashInterestTax:r.cashInterestTaxEur,totalTax:r.totalEstimatedTaxEur}));
