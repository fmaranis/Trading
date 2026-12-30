import assert from 'node:assert/strict';
import { TaxLotLedgerService, normalizeStoredTaxLots, type TrackedTaxLot } from '../src/investment/decision/spanishTaxModel';
import { applyTaxAwareExecutionOverlay } from '../src/investment/decision/taxAwareExecutionOverlay';
import { PortfolioRotationReviewEngine } from '../src/investment/decision/portfolioRotationReview';
const old=process.env.NAV159_BASELINE==='1';
const ticker='OLD.DE';
const settings={priorSavingsTaxableBaseEur:0,contextConfirmed:false};
let storage='{}';
Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{getItem:(key:string)=>key==='custodia_spanish_tax_lots_v1'?storage:null}}});
const lot=(shares:number,cost:number,date='2025-01-01'):TrackedTaxLot=>({shares,acquisitionCostEur:cost,acquisitionDate:date});
const set=(lots:TrackedTaxLot[])=>{storage=JSON.stringify({[ticker]:lots});};
const strongBars=Array.from({length:320},(_,i)=>{const price=100*1.0024**(i+1); return {timestamp:new Date(Date.UTC(2025,0,1+i)).toISOString(),open:price*.999,high:price*1.002,low:price*.998,close:price,volume:1000};});
const target:any={asset:{assetId:'TARGET_FUND',ticker:'TARGET123456',isin:'TARGET123456',name:'Target',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND',marketDataProvider:'EODHD_FUND'},status:'ACCEPTED',bars:320,asOfDate:strongBars.at(-1)!.timestamp.slice(0,10),lastClose:strongBars.at(-1)!.close,momentum20Pct:6.5,momentum60Pct:13,momentum120Pct:26,annualizedVolatilityPct:15,maxDrawdownPct:8,score:21};
const series:any={timeframe:'1d',assets:[{assetId:target.asset.assetId,ticker:target.asset.ticker,name:target.asset.name,currency:'EUR',bars:strongBars,provenance:{sourceType:'REAL',provider:'unit',symbol:target.asset.ticker,isReproducible:true}}]};
const source:any={asset:{assetId:ticker,ticker,name:'Old',category:'OTHER',currency:'EUR',instrumentType:'ETF'},status:'ACCEPTED',momentum120Pct:0};
const scan:any={scanned:2,accepted:2,rejected:0,rejectionCounts:{},selected:[target],candidates:[target,source],acceptedDataset:series,dataset:series};
const portfolio:any={cashEur:0,holdings:[{ticker,shares:100}],funds:[],stagedCapitalPlan:{availableEur:0,horizonMonths:12,preferredMode:'MONTHLY'},updatedAt:'2026-08-30T00:00:00Z'};
const pos:any={key:ticker,label:'Old',tickerOrIsin:ticker,action:'WATCH',reason:'Synthetic',source:'ARBITRARY_REAL_SERIES',currency:'EUR',currentUnitPrice:100,currentValueEur:10000,consensusScore:0,favorableVotes:1,unfavorableVotes:1,structuralDowntrend:false,excessVsCashPctPoints:-1,suggestedReductionPct:null};
const health:any={generatedAt:'2026-08-30T00:00:00Z',byKey:{[ticker]:pos},positions:[pos],warnings:[]};
const plan:any={id:'plan',createdAt:'2026-08-30T00:00:00Z',decisionAsOf:'2026-08-30',cashBenchmarkAnnualPct:2.5,warnings:[],lines:[{id:'sell',action:'SELL_ETF',status:'PENDING',instrumentType:'ETF',sourceId:ticker,targetTicker:ticker,amountEur:5000,shares:50,estimatedPriceEur:100,estimatedFeeEur:1,instruction:'Reduce',rationale:'Synthetic'},{id:'buy',action:'SUBSCRIBE_FUND',status:'PENDING',instrumentType:'MUTUAL_FUND',targetTicker:target.asset.ticker,amountEur:4999,estimatedAnnualReturnProxyPct:5,instruction:'Buy',rationale:'Synthetic'}]};
const overlay=(action:string)=>applyTaxAwareExecutionOverlay({plan,portfolio,portfolioDecision:{existingPositions:[{id:ticker,action}]} as any,scan,horizonYears:1,taxSettings:settings});
const rotate=(lots?:Record<string,TrackedTaxLot[]>)=>PortfolioRotationReviewEngine.evaluate({portfolio,scan,positionHealth:health,cashBenchmarkAnnualPct:2.5,horizonYears:3,privateContext:{taxSettings:settings,...(lots===undefined?{}:{taxLotsByTicker:lots})}});
const out:any[]=[];let checks=0;
function eq(a:unknown,b:unknown){assert.deepEqual(a,b);checks++;}
for(const [name,lots,expected] of [
 ['exact', [lot(60,6000),lot(40,4000,'2025-02-01')],5000],
 ['reordered',[lot(40,3200,'2025-02-01'),lot(60,6000)],5000],
 ['same-day legitimate duplicate',[lot(50,5000),lot(50,5000)],5000],
 ['zero cost explicit',[lot(100,0)],0],
 ['short',[lot(99,9900)],null],
 ['surplus',[lot(100,10000),lot(10,1000)],old?5000:null],
 ['duplicate full holdings',[lot(100,10000),lot(100,10000)],old?5000:null],
 ['empty',[],null],
] as [string,TrackedTaxLot[],number|null][]) {
 set(lots); const basis=TaxLotLedgerService.fifoCostBasis(ticker,100,50);
 eq(basis.costBasisEur,expected);eq(basis.precision,expected===null?'UNKNOWN':'FIFO_TRACKED');
 const r=rotate({[ticker]:lots}),b=rotate(),p=overlay('REDUCE'),exit=overlay('EXIT');
 eq(r.status,b.status);eq(r.assessment?.tax.method,b.assessment?.tax.method);
 eq(exit.lines[0].action,'SELL_ETF');
 if(expected===null){eq(r.status,'NEEDS_TAX_DATA');eq(p.lines[0].action,'REVIEW');eq(p.lines[0].taxNote?.includes('UNKNOWN_COST_BASIS'),true);}
 else if(expected===5000){eq(r.status,'ROTATE_NOW');eq(p.lines[0].action,'SELL_ETF');}
 out.push({name,basis,rotation:r.status,overlay:p.lines[0].action,exit:exit.lines[0].action,tax:r.assessment?.tax.method});
}
set([lot(100,10000)]); const explicitMissing=rotate({});eq(explicitMissing.status,old?'ROTATE_NOW':'NEEDS_TAX_DATA');out.push({name:'explicit private context missing ticker',rotation:explicitMissing.status});
// Browser's decoder intentionally currently maps absent cost to zero; not evidence of valid acquisition cost.
const raw=normalizeStoredTaxLots({[ticker]:[{shares:100,acquisitionDate:'2025-01-01'}]});eq(raw[ticker][0].acquisitionCostEur,0);out.push({name:'missing stored acquisition cost',normalized:raw[ticker][0],limitation:'indistinguishable from explicit zero in existing decoder'});
for(const [name,lots] of [['negative cost',[lot(100,-100)]],['nonfinite cost',[lot(100,Infinity)]],['nonfinite shares',[lot(Infinity,10000)]]] as [string,TrackedTaxLot[]][]){const r=rotate({[ticker]:lots});if(!old)eq(r.status,'NEEDS_TAX_DATA');out.push({name,rotation:r.status,tax:r.assessment?.tax.method});}
const invalid=TaxLotLedgerService.fifoCostBasis(ticker,100,101);eq(invalid.precision,'UNKNOWN');
// Independent arithmetic: consume 30 shares at 60 EUR, then 20 at 90 EUR.
set([lot(70,6300,'2025-02-01'),lot(30,1800,'2025-01-01')]);
eq(TaxLotLedgerService.fifoCostBasis(ticker,100,50),{costBasisEur:3600,precision:'FIFO_TRACKED'});
eq(TaxLotLedgerService.fifoCostBasis(ticker,100,100),{costBasisEur:8100,precision:'FIFO_TRACKED'});
eq(TaxLotLedgerService.fifoCostBasis(ticker,100,0),{costBasisEur:0,precision:'FIFO_TRACKED'});
// Actual health helper, not a second model: surplus rejects basis in both versions.
const { PortfolioPositionHealthService }=await import('../src/investment/decision/portfolioPositionHealth');
const healthAsset={...source.asset,assetId:'OPEN_SYNTH_EU',category:'EUROPE_EQUITY',currentDiscoveryQuoteType:'EQUITY'};
const healthCandidate={...source,asset:healthAsset,bars:320,asOfDate:target.asOfDate,lastClose:target.lastClose,momentum20Pct:2,momentum60Pct:6,momentum120Pct:12,annualizedVolatilityPct:10,maxDrawdownPct:10,score:10};
const healthSeries={...series,assets:[{...series.assets[0],assetId:healthAsset.assetId,ticker,name:'Old',provenance:{sourceType:'SYNTHETIC',provider:'unit-test',isReproducible:true}}]};
const healthScan={...scan,candidates:[healthCandidate],selected:[healthCandidate],acceptedDataset:healthSeries,dataset:healthSeries};
const oldFetch=globalThis.fetch; globalThis.fetch=async()=>{throw Error('NETWORK_FORBIDDEN_TEST')};
try {
 for(const [name,lots,complete] of [['exact',[lot(100,10000)],true],['surplus',[lot(100,10000),lot(10,1000)],false]] as [string,TrackedTaxLot[],boolean][]){
  const h=await PortfolioPositionHealthService.evaluate(portfolio,healthScan,2.5,{executionHistory:[],taxLotsByTicker:{[ticker]:lots}});
  eq(h.warnings.some(w=>w.startsWith('POSITION_COST_BASIS_INCOMPLETE:')),!complete);
  eq(h.positions.length,1);
  set(lots); const basis=TaxLotLedgerService.fifoCostBasis(ticker,100,50);
  eq(basis.precision,complete||old?'FIFO_TRACKED':'UNKNOWN');
  out.push({name:'actual health '+name,warning:h.warnings,returnPct:h.positions[0].currentReturnPct,basis});
 }
}finally{globalThis.fetch=oldFetch;}
console.log(JSON.stringify({baseline:old,checks,out},null,2));
delete (globalThis as any).window;
