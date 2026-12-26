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
} finally {
  FundMarketDataService.history=original;
  HistoricalMarketDataService.getHistoricalBars=originalListed;
  PortfolioCashFlowHistoryService.load=originalFlows;
  PortfolioExecutionHistoryService.load=originalHistory;
}
console.log('PASS',checks,'assertions synthetic only');
