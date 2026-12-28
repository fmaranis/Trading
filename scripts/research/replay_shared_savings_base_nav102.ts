/** Synthetic reproduction of the existing configured model, not tax advice. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DynamicHistoricalReplayEngine} from '../../src/investment/decision/dynamicHistoricalReplay';
import type {AssetUniverseItem} from '../../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../../src/investment/decision/portfolioDecisionEngine';
const start='2022-01-03',end='2023-02-01',review1='2022-02-01',sale1='2022-02-02',review2='2022-03-01',sale2='2022-03-02',review3='2023-01-03',sale3='2023-01-04';
const day=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000;
const dates=Array.from({length:Math.round(day('2020-01-01',end))+1},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
const catalog:AssetUniverseItem[]=['A','B','C'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,name:'Synthetic fund '+assetId,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}));
const sell=(assetId:string):PortfolioPositionDecision=>({id:assetId,assetId,label:assetId,instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action:'EXIT',reason:'Synthetic isolated cash/accounting fixture'});
const buy=(assetId:string,amountEur:number):ContributionRecommendation=>({category:'GLOBAL_EQUITY',assetId,ticker:'SYNTH_'+assetId,name:'Synthetic '+assetId,instrumentType:'MUTUAL_FUND',amountEur,targetCategoryGapEur:amountEur,reason:'Synthetic paired purchase'});
function bracket(x:number){return Math.min(x,6000)*.19+Math.max(0,Math.min(x-6000,44000))*.21+Math.max(0,Math.min(x-50000,150000))*.23+Math.max(0,Math.min(x-200000,100000))*.27+Math.max(0,x-300000)*.30}
type Case={id:string;confirmed:boolean;rate:number;prior:number;transfer:number;loss?:boolean;multiple?:boolean};
const cases:Case[]=[
 {id:'sale_interest_then_gain_then_interest',confirmed:true,rate:8,prior:5990,transfer:0},
 {id:'two_sales_same_day_cross_year',confirmed:true,rate:8,prior:49990,transfer:0,multiple:true},
 {id:'partial_transfer',confirmed:true,rate:8,prior:5990,transfer:300000},
 {id:'full_transfer',confirmed:true,rate:8,prior:5990,transfer:600000},
 {id:'loss',confirmed:true,rate:8,prior:5990,transfer:0,loss:true},
 {id:'zero_rate',confirmed:true,rate:0,prior:5990,transfer:0,multiple:true},
 {id:'unconfirmed',confirmed:false,rate:8,prior:5990,transfer:0},
 {id:'unconfirmed_transfer',confirmed:false,rate:8,prior:5990,transfer:300000},
];
const untouchedHashes={"zero_rate":"3719189468a6f28a6ed14133b2dfd81363ad91d571f47de0f9b225c7ae1d2758","unconfirmed":"6db6a2e8bf2258a36e5a547ffe415532ed53c6d7cb51c8b730eb2d5219dacaf7","unconfirmed_transfer":"da45b85cf3a0867a56fb4923c8e18ec9b11a3a7aa47cedf3e324a977cf0cf82e"} as Record<string,string>;
let checks=0;const near=(a:number,b:number,t=1e-5)=>{assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);checks++};
for(const c of cases){
 const dataset:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:dates.map(d=>{
  const p=item.assetId==='A'?(d>=sale1?(c.loss?80:120):100):item.assetId==='B'?(d>=(c.multiple?sale1:sale2)?115:100):d>=sale3?130:100;
  return {timestamp:d+'T00:00:00Z',open:p,high:p,low:p,close:p,volume:1000}
 }),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,isReproducible:true,datasetFingerprint:'SYNTH_NAV102'}}))};
 const decisionDates=[start,review1,review2,review3],snap:string[]=[];
 const allocations=[{assetId:'A',amountEur:500000},{assetId:'C',amountEur:100000},...(c.multiple?[{assetId:'B',amountEur:100000}]:[])];
 const seedCash=1000000-allocations.reduce((s,x)=>s+x.amountEur,0);
 const result=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:start,initialCapitalEur:1000000,initialPortfolio:{source:'MANUAL',cashEur:seedCash,allocations},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkMode:'FIXED_USER_RATE',cashBenchmarkAnnualPct:c.rate,taxSettings:{contextConfirmed:c.confirmed,priorSavingsTaxableBaseEur:c.prior},minimumBars:252,explicitDecisionDates:decisionDates},input=>{
  const d=input.portfolio.updatedAt.slice(0,10);snap.push(d);
  return {existingPositions:d===review1?[sell('A'),...(c.multiple?[sell('B')]:[])]:d===review2&&c.transfer>0?[sell('B')]:d===review3?[sell('C')]:[],contributions:d===review1&&c.transfer>0?[buy('B',c.transfer)]:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
 });
 const executed=result.signals.filter(s=>s.executed&&!s.isInitialAllocation);const sales=executed.filter(s=>s.unitsDelta<0);
 assert.equal(sales.length,2+(c.transfer>0||c.multiple?1:0));checks++;
 assert.equal(sales[0].executionDate,sale1);checks++;
 assert.equal(sales.at(-1)!.executionDate,sale3);checks++;
 if(c.multiple){near(sales[1].realizedGainEur,15000);assert.equal(sales[1].executionDate,sale1);checks++;}
 if(c.transfer>0){near(sales[0].taxDeferredTransferEur,c.transfer);near(sales[1].realizedGainEur,c.transfer*1.15-500000*c.transfer/600000)}
 const ref=(path:boolean,check=true)=>{
  const clock=path?dates.filter(d=>d>=start):[...new Set([start,end,...snap,...executed.map(s=>s.executionDate!)])].sort();
  let last=start,cash=seedCash,gross=0,interestTax=0,saleTax=0;
  const byYear=new Map<string,number>(),snapshots=new Map<string,number>();
  for(const date of clock){
   const parts=[...new Set([last,date,...['2023-01-01'].filter(x=>x>last&&x<date)])].sort();
   for(let i=1;i<parts.length;i++){
    const t=parts[i],g=cash*(Math.pow(1+c.rate/100,day(parts[i-1],t)/365)-1),year=t.slice(0,4),base=c.prior+(byYear.get(year)??0);
    const tax=c.confirmed?bracket(base+g)-bracket(base):g*.19;
    cash+=g-tax;gross+=g;interestTax+=tax;byYear.set(year,(byYear.get(year)??0)+g);
   }
   for(const s of executed.filter(s=>s.executionDate===date).sort((a,b)=>Math.sign(a.unitsDelta)-Math.sign(b.unitsDelta))){
    if(s.unitsDelta<0){
     const taxable=Math.max(0,s.realizedGainEur)*(1-s.taxDeferredTransferEur/s.notionalEur),y=date.slice(0,4),base=c.prior+(byYear.get(y)??0);
     const t=c.confirmed?bracket(base+taxable)-bracket(base):taxable*.30;
     if(!path&&check)near(s.estimatedTaxEur,t);
     if(taxable>1e-9)byYear.set(y,(byYear.get(y)??0)+taxable);
     const booked=path?s.estimatedTaxEur:t;saleTax+=booked;cash+=s.notionalEur-s.feeEur-booked;
    }else cash-=s.notionalEur+s.feeEur;
   }
   last=date;snapshots.set(date,cash);
  }
  return {cash,interestTax,gross,saleTax,snapshots};
 };
 const baseline=process.argv.includes('--baseline');
 const e=ref(false,!baseline),p=ref(true,!baseline);
 if(!baseline){near(result.finalValueEur,e.cash);near(result.cashInterestTaxEur,e.interestTax);near(result.totalEstimatedTaxEur,e.saleTax+e.interestTax);near(result.cashInterestEur,e.gross);near(result.equityPath.at(-1)!.cashEur,p.cash);for(const d of result.equityPath)near(d.cashEur,p.snapshots.get(d.date)!);}
 const hash=createHash('sha256').update(JSON.stringify(result)).digest('hex');
 if(untouchedHashes[c.id]){assert.equal(hash,untouchedHashes[c.id]);checks++;}
 console.log(JSON.stringify({id:c.id,hash,confirmed:c.confirmed,sales:sales.map(s=>({date:s.executionDate,gain:s.realizedGainEur,deferred:s.taxDeferredTransferEur,tax:s.estimatedTaxEur})),final:result.finalValueEur,cashTax:result.cashInterestTaxEur,totalTax:result.totalEstimatedTaxEur,path:result.equityPath.at(-1)!.cashEur,independentEngine:e.cash,independentPath:p.cash}));
}
console.error('NAV102',checks,'independent configured-model checks');
// Alternate HOLD_ONLY research liquidation reaches the other sale-tax call.
{
 const ds=['2022-01-03','2022-01-04','2022-02-01','2022-03-01'];
 const assets=['X','Y'].map((assetId,i)=>({assetId,ticker:'ETF_'+assetId,name:'Synthetic ETF '+assetId,category:'GLOBAL_EQUITY' as const,currency:'EUR' as const,instrumentType:'ETF_ETC' as const,bars:ds.map((d,j)=>{const p=(i?170000:110000)*(1+j*.1);return {timestamp:d+'T00:00:00Z',open:p,high:p,low:p,close:p,volume:1000}}),provenance:{sourceType:'SYNTHETIC' as const,provider:'DETERMINISTIC_UNIT_FIXTURE',seed:i,isReproducible:true}}));
 const r=DynamicHistoricalReplayEngine.run({dataset:{timeframe:'1d',assets},catalog:assets,startDate:ds[0],initialCapitalEur:1000000,riskProfile:'MEDIUM',horizonYears:5,cashBenchmarkMode:'FIXED_USER_RATE',cashBenchmarkAnnualPct:8,taxSettings:{contextConfirmed:true,priorSavingsTaxableBaseEur:5990},simulationMode:'HOLD_ONLY',researchStaticBuyHold:{targetWeights:{X:.5,Y:.5},slippagePct:.1,liquidateAtEnd:true}});
 const buys=r.signals.filter(s=>s.action==='BUY'),sales=r.signals.filter(s=>s.action==='EXIT');
 assert.equal(buys.length,2);assert.equal(sales.length,2);checks+=2;
 let cash=1000000,base=5990,taxInterest=0,taxSale=0;
 const accrue=(a:string,b:string)=>{const g=cash*(Math.pow(1.08,day(a,b)/365)-1),t=bracket(base+g)-bracket(base);cash+=g-t;base+=g;taxInterest+=t};
 accrue(ds[0],ds[1]);for(const b of buys)cash-=b.notionalEur+b.feeEur;assert.ok(cash>0);checks++;
 accrue(ds[1],ds[3]);for(const s of sales){const gain=Math.max(0,s.realizedGainEur),t=bracket(base+gain)-bracket(base);if(!process.argv.includes('--baseline'))near(s.estimatedTaxEur,t);taxSale+=t;base+=gain;cash+=s.notionalEur-s.feeEur-t}
 if(!process.argv.includes('--baseline')){near(r.finalValueEur,cash);near(r.cashInterestTaxEur,taxInterest);near(r.totalEstimatedTaxEur,taxSale+taxInterest)}
 console.log(JSON.stringify({id:'hold_only_terminal',confirmed:true,hash:createHash('sha256').update(JSON.stringify(r)).digest('hex'),sales:sales.map(s=>({date:s.executionDate,gain:s.realizedGainEur,deferred:s.taxDeferredTransferEur,tax:s.estimatedTaxEur})),final:r.finalValueEur,cashTax:r.cashInterestTaxEur,totalTax:r.totalEstimatedTaxEur,path:r.equityPath.at(-1)!.cashEur,independentEngine:cash}));
}
console.error('NAV102 final',checks,'independent configured-model checks');
