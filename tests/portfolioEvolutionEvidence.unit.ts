import assert from 'node:assert/strict';
import { reconstructPortfolioEvolution } from '../src/components/PortfolioEvolutionChart';
import { FundMarketDataService } from '../src/investment/data/marketData/fundMarketData';
import { HistoricalMarketDataService } from '../src/investment/data/marketData/historicalMarketDataService';
import { PortfolioCashFlowHistoryService, PortfolioExecutionHistoryService } from '../src/investment/decision';
import type { FundPosition, AssetUniverseScanResult } from '../src/investment/decision';

const date = '2024-01-02';
const fund: FundPosition = {id:'fixture', isin:'IE0000000001', name:'Synthetic test', category:'OTHER', investedEur:1000, acquisitionDate:date, units:10, transferable:true};
const empty = {candidates:[], acceptedDataset:{assets:[]}} as unknown as AssetUniverseScanResult;
const bars = [{timestamp:date+'T00:00:00Z', close:100, open:100, high:100, low:100}];
const metadata = {currency:'EUR', providerId:'yahoo_finance', symbol:fund.isin};
const scan = {candidates:[{asset:{ticker:fund.isin, isin:fund.isin, assetId:'t'}, status:'ACCEPTED', response:{metadata, provenance:{sourceType:'REAL'},bars}}], acceptedDataset:{assets:[{assetId:'t',currency:'EUR',provenance:{sourceType:'REAL'},bars}]}} as unknown as AssetUniverseScanResult;

let calls = 0, listedCalls = 0, checks = 0;
const original = FundMarketDataService.history;
const originalListed = HistoricalMarketDataService.getHistoricalBars;
const originalFlows = PortfolioCashFlowHistoryService.load;
const originalHistory = PortfolioExecutionHistoryService.load;
const good = {isin:fund.isin, provider:'yahoo_finance_fund_alias', currency:'EUR', currencyEvidence:'PROVIDER_METADATA', points:[{date,nav:100}], latestDate:date, latestNav:100};
const assertCheck = (condition:unknown, label:string) => {assert.ok(condition,label); checks++; console.log('PASS',label);};
try {
  PortfolioCashFlowHistoryService.load = () => [{date, id:'cash', amountEur:1000, kind:'BASELINE', label:'Synthetic deposit'}];
  PortfolioExecutionHistoryService.load = () => [];
  HistoricalMarketDataService.getHistoricalBars = async () => { listedCalls++; throw new Error('prohibited unexpected listed request'); };
  FundMarketDataService.history = async () => { calls++; return good as any; };
  const clean = await reconstructPortfolioEvolution([fund], [], empty);
  assertCheck(clean.warnings.length===0,'direct verified EUR accepted');
  assertCheck(clean.points.at(-1)?.investedEur===1000,'10 x 100 EUR');
  assertCheck(clean.points.at(-1)?.cashEur===0,'recorded cash consumed');
  assertCheck(clean.inferredEvents===0 && clean.inferredContributionsEur===0,'no inferred events or cash');
  let rejected = await reconstructPortfolioEvolution([fund], [], scan);
  assertCheck(rejected.warnings.some(w=>w.includes('divisa EUR')),'scanner EUR label cannot verify fund currency');
  assertCheck(rejected.points.length===0,'unverified scan cannot produce euro history');
  assertCheck(calls===1,'no extra provider calls for unverified scan');
  for(const [label, patch] of [
    ['USD', {currency:'USD'}], ['unknown marker',{currencyEvidence:undefined}], ['unverified marker',{currencyEvidence:'UNVERIFIED'}],
    ['EODHD default EUR',{provider:'eodhd'}], ['different ISIN',{isin:'IE0000000002'}], ['empty series',{points:[]}],
    ['invalid NAV',{points:[{date,nav:-100}]}],
  ] as const) {
    FundMarketDataService.history = async () => {calls++; return {...good,...patch} as any;};
    rejected=await reconstructPortfolioEvolution([fund],[],empty);
    assertCheck(rejected.warnings.length>0, label+' rejected with reason');
    assertCheck(rejected.points.length===0,label+' no euro historical points');
  }
  FundMarketDataService.history=async()=>({...good,points:[{date:'2024-01-03',nav:100}]}) as any;
  const late=await reconstructPortfolioEvolution([fund],[],empty);
  assertCheck(late.warnings.some(w=>w.includes('posición abierta')),'historical missing open-position price flagged even if closing total matches');
  assertCheck(late.points.at(-1)?.investedEur===1000,'matching terminal investment alone insufficient');
  assertCheck(listedCalls===0,'no network or listed requests');
  // Synthetic cash ledger: withdrawal of realised profits may exceed the
  // cumulative original capital. Net external contributions are signed.
  const ticker='FIXTURE.EUR', saleDate='2024-01-03', withdrawalDate='2024-01-04';
  const trade=(id:string,action:'BUY_ETF'|'SELL_ETF',day:string,amountEur:number)=>({id,action,appliedAt:day+'T12:00:00.000Z',targetTicker:ticker,category:'OTHER',amountEur,shares:10,feeEur:0});
  const flow=(id:string,day:string,amountEur:number,kind:'BASELINE'|'WITHDRAWAL'|'CONTRIBUTION')=>({id,date:day,amountEur,kind,label:id});
  const listedBars=[{timestamp:date+'T00:00:00Z', close:100, open:100, high:100, low:100},{timestamp:saleDate+'T00:00:00Z',close:150,open:150,high:150,low:150}];
  const listedScan={candidates:[{asset:{ticker,assetId:'listed'},status:'ACCEPTED',response:{metadata:{currency:'EUR',providerId:'yahoo_finance',symbol:ticker},provenance:{sourceType:'REAL'},bars:listedBars}}],acceptedDataset:{assets:[{assetId:'listed',currency:'EUR',provenance:{sourceType:'REAL'},bars:listedBars}]}} as unknown as AssetUniverseScanResult;
  PortfolioExecutionHistoryService.load=()=>[trade('buy','BUY_ETF',date,1000),trade('sell','SELL_ETF',saleDate,1500)];
  PortfolioCashFlowHistoryService.load=()=>[flow('deposit',date,1000,'BASELINE'),flow('withdraw',withdrawalDate,-1200,'WITHDRAWAL')];
  let result=await reconstructPortfolioEvolution([],[],listedScan), last=result.points.at(-1)!;
  assertCheck(last.contributedEur===-200,'net contributions can be negative after withdrawal of gains');
  assertCheck(last.cashEur===300 && last.valueEur-last.contributedEur===500,'actual gains remain 500 despite 1200 withdrawal');
  assertCheck(result.warnings.length===0 && result.inferredContributionsEur===0,'fully funded later withdrawal is not a warning');
  PortfolioCashFlowHistoryService.load=()=>[flow('deposit',date,1000,'BASELINE'),flow('withdraw',withdrawalDate,-1600,'WITHDRAWAL')];
  result=await reconstructPortfolioEvolution([],[],listedScan);last=result.points.at(-1)!;
  assertCheck(last.cashEur===-100 && last.contributedEur===-600,'unfunded withdrawal remains visible in diagnostic arithmetic');
  assertCheck(result.warnings.some(w=>w.includes('retirada sin financiación acreditada')),'unfunded withdrawal blocks reconciliation even if registered cash is zero');
  PortfolioCashFlowHistoryService.load=()=>[flow('deposit',date,1000,'BASELINE'),flow('withdraw',saleDate,-1200,'WITHDRAWAL')];
  result=await reconstructPortfolioEvolution([],[],listedScan);
  assertCheck(result.points.at(-1)?.cashEur===300,'same-day sale can balance signed cash without inventing funds');
  assertCheck(result.warnings.some(w=>w.includes('retirada sin financiación acreditada')),'same-day order is not proven by a date only');
  assertCheck(listedCalls===0,'new cash cases reuse synthetic verified scan, no external requests');
  // A sale cannot create proceeds from unrecorded titles, even when the
  // closing holding and cash happen to match the separately registered totals.
  PortfolioCashFlowHistoryService.load=()=>[flow('deposit',date,1000,'BASELINE')];
  PortfolioExecutionHistoryService.load=()=>[trade('buy','BUY_ETF',date,1000),{...trade('sell','SELL_ETF',saleDate,1800),shares:12}];
  result=await reconstructPortfolioEvolution([],[],listedScan);last=result.points.at(-1)!;
  assertCheck(last.cashEur===1800 && last.investedEur===0,'closing totals can match despite 2 missing shares');
  assertCheck(result.warnings.some(w=>w.includes('unidades superiores al saldo reconstruido') && w.includes(ticker)),'oversale cannot silently reconcile with matching closing totals');
  PortfolioExecutionHistoryService.load=()=>[trade('buy','BUY_ETF',date,1000),trade('sell','SELL_ETF',saleDate,1500)];
  result=await reconstructPortfolioEvolution([],[],listedScan);
  assertCheck(result.warnings.length===0 && result.points.at(-1)?.cashEur===1500,'exact sale remains reconciliable');
  PortfolioExecutionHistoryService.load=()=>[{...trade('buy','BUY_ETF',date,1000),shares:10.1},{...trade('sell1','SELL_ETF',saleDate,150),shares:1.1},{...trade('sell2','SELL_ETF',saleDate,1350),shares:9}];
  result=await reconstructPortfolioEvolution([],[],listedScan);
  assertCheck(result.warnings.length===0 && result.points.at(-1)?.investedEur===0,'floating-point residual is not an oversale');
  PortfolioExecutionHistoryService.load=()=>[trade('buy','BUY_ETF',date,1000),{...trade('sell','SELL_ETF',saleDate,1500),shares:10.00001}];
  result=await reconstructPortfolioEvolution([],[],listedScan);
  assertCheck(result.warnings.some(w=>w.includes('unidades superiores al saldo reconstruido')),'tiny but real excess is not hidden by rounding');
  assertCheck(listedCalls===0,'all share-balance cases use synthetic data only');
} finally {
  FundMarketDataService.history=original;
  HistoricalMarketDataService.getHistoricalBars=originalListed;
  PortfolioCashFlowHistoryService.load=originalFlows;
  PortfolioExecutionHistoryService.load=originalHistory;
}
console.log('PASS',checks,'assertions synthetic only');
