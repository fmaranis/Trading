import type {AssetUniverseScanResult} from '../src/investment/decision/assetUniverseScanner';
import type {PortfolioPositionHealthSnapshot} from '../src/investment/decision/portfolioPositionHealth';

/** A label of the selected history, not a publication time or an issuer NAV
 * certification. Do not repair scanner provenance or change a health action. */
import {validHistoricalLabelDate,historyBarLabel as barLabel} from '../src/investment/decision/positionHistoryEvidence';
export {validHistoricalLabelDate} from '../src/investment/decision/positionHistoryEvidence';
const identity=(s:unknown)=>typeof s==='string'?s.trim().toUpperCase():'';
export function portfolioAlertEvidenceDate(scan:AssetUniverseScanResult,position:PortfolioPositionHealthSnapshot,referenceDate:string):string|null {
  try {
  if(position.action==='DATA_MISSING'||!validHistoricalLabelDate(referenceDate)||
    typeof position.currentUnitPrice!=='number'||!Number.isFinite(position.currentUnitPrice)||position.currentUnitPrice<=0)return null;
  const key=identity(position.tickerOrIsin);
  if(position.source==='ARBITRARY_REAL_SERIES'){
    const evidence=position.directHistoricalEvidence;
    return key && evidence && identity(evidence.identifier)===key && evidence.lastClose===position.currentUnitPrice
      && validHistoricalLabelDate(evidence.historicalLabelDate) && evidence.historicalLabelDate<=referenceDate
      && ((evidence.source==='REAL_LISTED_SERIES' && !/^[A-Z]{2}[A-Z0-9]{10}$/.test(key))
        || (evidence.source==='VERIFIED_FUND_ALIAS' && /^[A-Z]{2}[A-Z0-9]{10}$/.test(key) && position.fundQuoteCurrencyStatus==='VERIFIED_EUR'))
      ? evidence.historicalLabelDate : null;
  }
  if(position.source!=='UNIVERSE_SCAN')return null;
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
