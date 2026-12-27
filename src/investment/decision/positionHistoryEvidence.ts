import type { PriceBar } from '../backtesting/types';
import type { HistoricalMarketDataResponse } from '../data/marketData/types';
import { fundAliasIdentityEstablished, fundQuoteHasVerifiedEur, type FundMarketDataResult } from '../data/marketData/fundMarketData';

/** Display-only evidence of the final historical label used by a directly
 * monitored position, not a quotation/publication timestamp or trade signal. */
export interface DirectPositionHistoryEvidence {
  identifier: string;
  historicalLabelDate: string;
  lastClose: number;
  source: 'REAL_LISTED_SERIES' | 'VERIFIED_FUND_ALIAS';
}
const identity=(s:unknown)=>typeof s==='string'?s.trim().toUpperCase():'';
export function validHistoricalLabelDate(value:unknown):value is string {
  return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
}
export function historyBarLabel(timestamp:unknown):string|null {
  if(typeof timestamp!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(timestamp)||!Number.isFinite(Date.parse(timestamp)))return null;
  const date=timestamp.slice(0,10);
  return validHistoricalLabelDate(date)&&new Date(timestamp).toISOString().slice(0,10)===date?date:null;
}
function verifiedEnd(bars:readonly Pick<PriceBar,'timestamp'|'open'|'close'>[],upper:string):{date:string;close:number}|null {
  if(!validHistoricalLabelDate(upper)||!Array.isArray(bars)||!bars.length)return null;
  let previous='';
  for(const bar of bars){
    const label=historyBarLabel(bar.timestamp);
    if(!label||label<=previous||label>upper||!Number.isFinite(bar.open)||bar.open<=0||!Number.isFinite(bar.close)||bar.close<=0)return null;
    previous=label;
  }
  return {date:previous,close:bars.at(-1)!.close};
}
export function listedDirectHistoryEvidence(symbol:string,response:HistoricalMarketDataResponse,upper:string):DirectPositionHistoryEvidence|null {
  try {
  const expected=identity(symbol);
  if(!expected||response?.provenance?.sourceType!=='REAL'||identity(response.provenance.symbol)!==expected
    ||identity(response.metadata?.symbol)!==expected||response.metadata?.timeframe!=='1d'||response.provenance.timeframe!=='1d')return null;
  const end=verifiedEnd(response.bars,upper);
  if(!end||historyBarLabel(response.metadata.actualEndDate)!==end.date||historyBarLabel(response.provenance.endDate)!==end.date)return null;
  return {identifier:expected,historicalLabelDate:end.date,lastClose:end.close,source:'REAL_LISTED_SERIES'};
  }catch{return null;}
}
export function fundDirectHistoryEvidence(isin:string,fund:FundMarketDataResult,upper:string):DirectPositionHistoryEvidence|null {
  try {
  const expected=identity(isin);
  if(!/^[A-Z]{2}[A-Z0-9]{10}$/.test(expected)||identity(fund?.isin)!==expected||!fundAliasIdentityEstablished(fund)||!fundQuoteHasVerifiedEur(fund)||!Array.isArray(fund.points))return null;
  const bars=fund.points.map(point=>({timestamp:point.date,open:point.nav,close:point.nav}));
  const end=verifiedEnd(bars,upper);
  if(!end||fund.latestDate!==end.date||fund.latestNav!==end.close)return null;
  return {identifier:expected,historicalLabelDate:end.date,lastClose:end.close,source:'VERIFIED_FUND_ALIAS'};
  }catch{return null;}
}
