import assert from 'node:assert/strict';
import {listedDirectHistoryEvidence,fundDirectHistoryEvidence} from '../src/investment/decision/positionHistoryEvidence';
import {portfolioAlertEvidenceDate} from '../server/portfolioAlertEvidenceDate';
import {formatTelegramPortfolioDailyMessages,portfolioDailyRowKey} from '../server/telegramNotifier';
import {PortfolioPositionHealthService} from '../src/investment/decision/portfolioPositionHealth';
import {HistoricalMarketDataService} from '../src/investment/data/marketData/historicalMarketDataService';
import {FundMarketDataService} from '../src/investment/data/marketData/fundMarketData';
import type {HistoricalMarketDataResponse} from '../src/investment/data/marketData/types';
import type {FundMarketDataResult} from '../src/investment/data/marketData/fundMarketData';
import type {AssetUniverseScanResult} from '../src/investment/decision/assetUniverseScanner';

const start=new Date();start.setUTCDate(start.getUTCDate()-325);
const bars=Array.from({length:300},(_,i)=>{const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);const price=100+i*.2;return {timestamp:d.toISOString().slice(0,10)+'T00:00:00.000Z',open:price,high:price,low:price,close:price,volume:0}});
const last=bars.at(-1)!;const date=last.timestamp.slice(0,10);
const upper=new Date().toISOString().slice(0,10);
const listed={bars,provenance:{sourceType:'REAL',symbol:'SYNTH.DE',timeframe:'1d',endDate:last.timestamp,isReproducible:false},metadata:{symbol:'SYNTH.DE',timeframe:'1d',actualEndDate:last.timestamp,currency:'EUR'}} as HistoricalMarketDataResponse;
const isin='IE00B03HD191';
const fund={provider:'yahoo_finance_fund_alias',isin,symbol:'0P00000WLG.F',currency:'EUR',currencyEvidence:'PROVIDER_METADATA',aliasIdentityEvidence:'CURATED',points:bars.map(b=>({date:b.timestamp.slice(0,10),nav:b.close})),latestDate:date,latestNav:last.close,fetchedAt:new Date().toISOString(),cached:false} as FundMarketDataResult;
const expectedListed={identifier:'SYNTH.DE',historicalLabelDate:date,lastClose:last.close,source:'REAL_LISTED_SERIES'};
const expectedFund={identifier:isin,historicalLabelDate:date,lastClose:last.close,source:'VERIFIED_FUND_ALIAS'};
assert.deepEqual(listedDirectHistoryEvidence('synth.de',listed,upper),expectedListed);
assert.deepEqual(fundDirectHistoryEvidence(isin,fund,upper),expectedFund);
let checks=2;
for(const mutate of [
 (r:any)=>r.provenance.sourceType='SYNTHETIC',
 (r:any)=>r.provenance.symbol='OTHER.DE',
 (r:any)=>r.metadata.symbol='OTHER.DE',
 (r:any)=>r.metadata.timeframe='1mo',
 (r:any)=>r.metadata.actualEndDate='2026-02-31',
 (r:any)=>r.provenance.endDate=r.bars[0].timestamp,
 (r:any)=>r.bars[5].timestamp=r.bars[4].timestamp,
 (r:any)=>r.bars[2].open=0,
 (r:any)=>r.bars.reverse(),
 (r:any)=>r.bars[0]=null,
 (r:any)=>r.metadata.actualEndDate=undefined,
]){
 const f=structuredClone(listed);mutate(f);assert.equal(listedDirectHistoryEvidence('SYNTH.DE',f,upper),null);checks++;
}
for(const mutate of [
 (r:any)=>r.aliasIdentityEvidence='UNVERIFIED_SEARCH',
 (r:any)=>r.symbol='0P00012I6A.F',
 (r:any)=>r.isin='IE0031786696',
 (r:any)=>r.currencyEvidence='UNVERIFIED',
 (r:any)=>r.currency='USD',
 (r:any)=>r.latestNav=1,
 (r:any)=>r.latestDate='2026-02-31',
 (r:any)=>r.points[4].date=r.points[3].date,
 (r:any)=>r.points.reverse(),
 (r:any)=>r.points[0]=null,
]){
 const f=structuredClone(fund);mutate(f);assert.equal(fundDirectHistoryEvidence(isin,f,upper),null);checks++;
}
assert.equal(listedDirectHistoryEvidence('SYNTH.DE',listed,bars[5].timestamp.slice(0,10)),null);checks++;
assert.equal(fundDirectHistoryEvidence(isin,fund,bars[5].timestamp.slice(0,10)),null);checks++;
const scan={candidates:[],acceptedDataset:{assets:[]}} as unknown as AssetUniverseScanResult;
let currentListed=listed, currentFund=fund;
const origListed=HistoricalMarketDataService.getHistoricalBars,origFund=FundMarketDataService.history;
try{
 HistoricalMarketDataService.getHistoricalBars=async()=>currentListed;
 FundMarketDataService.history=async()=>currentFund;
 const portfolio={portfolioDataVersion:2,holdings:[{ticker:'SYNTH.DE',shares:1}],funds:[{id:'fund-id',isin,name:'Fixture',units:3,investedEur:200,category:'OTHER',transferable:true}],cashEur:0} as any;
 const context={executionHistory:[],taxLotsByTicker:{}};
 const result=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5,context);
 assert.equal(result.positions.length,2);
 for(const [p,expected] of result.positions.map((p,i)=>[p,i?expectedFund:expectedListed] as const)){
  assert.notEqual(p.action,'DATA_MISSING');assert.deepEqual(p.directHistoricalEvidence,expected);
  assert.equal(portfolioAlertEvidenceDate(scan,p,upper),date);
  assert.equal(portfolioAlertEvidenceDate(scan,{...p,currentUnitPrice:1},upper),null);
  assert.equal(portfolioAlertEvidenceDate(scan,{...p,tickerOrIsin:'WRONG'},upper),null);
  assert.equal(portfolioAlertEvidenceDate(scan,{...p,action:'DATA_MISSING'},upper),null);
  const row={...p,historicalLabelDate:portfolioAlertEvidenceDate(scan,p,upper)};
  const text=formatTelegramPortfolioDailyMessages({localDate:upper,marketDate:upper,rows:[row],totalPositions:1})[0].text;
  assert(text.includes('Histórico hasta: '+date));
  assert.equal(portfolioDailyRowKey(row),portfolioDailyRowKey({...row,historicalLabelDate:null}));
  checks+=8;
 }
 currentListed={...listed,provenance:{...listed.provenance,sourceType:'SYNTHETIC'}};
 currentFund={...fund,aliasIdentityEvidence:'UNVERIFIED_SEARCH'};
 const missing=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5,context);
 for(let i=0;i<2;i++){
  const p=missing.positions[i],b=result.positions[i];assert.equal(p.directHistoricalEvidence,undefined);
  assert.equal(portfolioAlertEvidenceDate(scan,p,upper),null);
  const {directHistoricalEvidence:_,...prior}=b;assert.deepEqual(p,prior,'identity/coverage/date display does not change decision');
  checks+=3;
 }
}finally{HistoricalMarketDataService.getHistoricalBars=origListed;FundMarketDataService.history=origFund;}
console.log('Direct history label: '+checks+' assertions PASS (synthetic transport; no actual quote, alert or trade)');
