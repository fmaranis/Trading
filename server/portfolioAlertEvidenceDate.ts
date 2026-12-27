import type {AssetUniverseScanResult} from '../src/investment/decision/assetUniverseScanner';
import type {PortfolioPositionHealthSnapshot} from '../src/investment/decision/portfolioPositionHealth';

/** A label of the selected history, not a publication time or an issuer NAV
 * certification. Do not repair scanner provenance or change a health action. */
export function validHistoricalLabelDate(value:unknown):value is string {
  return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
}
const identity=(s:unknown)=>typeof s==='string'?s.trim().toUpperCase():'';
function barLabel(timestamp:unknown):string|null {
  if(typeof timestamp!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(timestamp)||!Number.isFinite(Date.parse(timestamp)))return null;
  const date=timestamp.slice(0,10);
  return validHistoricalLabelDate(date)&&new Date(timestamp).toISOString().slice(0,10)===date?date:null;
}
export function portfolioAlertEvidenceDate(scan:AssetUniverseScanResult,position:PortfolioPositionHealthSnapshot,referenceDate:string):string|null {
  try {
  if(position.source!=='UNIVERSE_SCAN'||position.action==='DATA_MISSING'||!validHistoricalLabelDate(referenceDate)||
    typeof position.currentUnitPrice!=='number'||!Number.isFinite(position.currentUnitPrice)||position.currentUnitPrice<=0)return null;
  const key=identity(position.tickerOrIsin);
  if(!key||!Array.isArray(scan?.candidates)||!Array.isArray(scan?.acceptedDataset?.assets))return null;
  const candidates=scan.candidates.filter(c=>c.status==='ACCEPTED'&&(identity(c.asset?.isin)===key||identity(c.asset?.ticker)===key));
  if(candidates.length!==1)return null;
  const c=candidates[0];
  if(!c.asset.assetId||scan.candidates.filter(x=>x.asset?.assetId===c.asset.assetId).length!==1||
    (c.asset.instrumentType==='MUTUAL_FUND'&&identity(c.asset.isin)!==key))return null;
  const series=scan.acceptedDataset.assets.filter(a=>a.assetId===c.asset.assetId);
  if(series.length!==1||series[0].provenance?.sourceType!=='REAL'||identity(series[0].ticker)!==identity(c.asset.ticker)||
    !Array.isArray(series[0].bars)||series[0].bars.length!==c.bars)return null;
  const last=series[0].bars.at(-1),date=barLabel(last?.timestamp);
  if(!date||!last||date!==c.asOfDate||date>referenceDate||
    last.close!==c.lastClose||last.close!==position.currentUnitPrice)return null;
  let previous='';
  for(const bar of series[0].bars){
    const label=barLabel(bar.timestamp);if(!label||label<=previous||label>date)return null;previous=label;
  }
  return date;
  }catch{return null;} // Untrusted optional display evidence never suppresses a health evaluation.
}
