import type { FundPosition } from '../investment/decision/fundPortfolio';
import type { PortfolioPositionHealthResult, PortfolioPositionHealthSnapshot } from '../investment/decision/portfolioPositionHealth';

export const normalizeFundIsin = (isin: string): string => isin.trim().toUpperCase();
export const validFundIsin = (isin: string): boolean => /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(isin);

/** Position value depends on identity and recorded quantity/entry. */
export function fundValuationKey(fund: FundPosition): string {
  return JSON.stringify([fund.id, normalizeFundIsin(fund.isin), fund.units ?? null,
    fund.investedEur, fund.acquisitionDate, fund.fiscalBasisReviewRequired === true, fund.broker ?? null]);
}
export type FundPresentationQuality = 'REGISTERED_UNITS' | 'ESTIMATED_UNITS' | 'UNVERIFIED_IDENTITY' | 'UNVERIFIED_IDENTITY_ESTIMATED_UNITS' | 'UNCLASSIFIED' | 'UNAVAILABLE';
export type PresentedFundQuote = { key: string; value: number | null; quality?: FundPresentationQuality };

export function fundPresentationQuality(value: number | null, identityEstablished: boolean, precision: 'EXACT_WITH_UNITS' | 'ESTIMATED_FROM_ENTRY_NAV' | 'UNAVAILABLE'): FundPresentationQuality {
  if (moneyOrNull(value) === null || precision === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (!identityEstablished) return precision === 'ESTIMATED_FROM_ENTRY_NAV' ? 'UNVERIFIED_IDENTITY_ESTIMATED_UNITS' : 'UNVERIFIED_IDENTITY';
  return precision === 'EXACT_WITH_UNITS' ? 'REGISTERED_UNITS' : 'ESTIMATED_UNITS';
}

export function presentedFundQuoteQuality(fund: FundPosition, quote: PresentedFundQuote | undefined): FundPresentationQuality {
  if (presentedFundValue(fund, quote, null) === null) return 'UNAVAILABLE';
  switch (quote?.quality) {
    case 'REGISTERED_UNITS': return typeof fund.units === 'number' && Number.isFinite(fund.units) && fund.units > 0 ? 'REGISTERED_UNITS' : 'UNCLASSIFIED';
    case 'ESTIMATED_UNITS': case 'UNVERIFIED_IDENTITY': case 'UNVERIFIED_IDENTITY_ESTIMATED_UNITS': return quote.quality;
    default: return 'UNCLASSIFIED';
  }
}

export function marketSubtotalLabel(value: number, missing: number, provisional: number): string {
  // An estimate may overstate the actual value; it is not a lower bound.
  return `${provisional > 0 ? '≈ ' : missing > 0 ? '≥ ' : ''}${value.toFixed(2)} €${missing > 0 && provisional > 0 ? ' (parcial)' : ''}`;
}

export function fundQualityLabel(quality: FundPresentationQuality): string {
  switch (quality) {
    case 'REGISTERED_UNITS': return 'participaciones registradas · identidad acreditada';
    case 'ESTIMATED_UNITS': return 'estimada · participaciones inferidas';
    case 'UNVERIFIED_IDENTITY': return 'provisional · identidad pendiente';
    case 'UNVERIFIED_IDENTITY_ESTIMATED_UNITS': return 'provisional · identidad y participaciones pendientes';
    case 'UNCLASSIFIED': return 'provisional · precisión no acreditada';
    default: return 'sin valoración';
  }
}

/** A prior manual position value is not a quote for a different position. */
export function editFundPresentation(fund: FundPosition, patch: Partial<FundPosition>): FundPosition {
  const next = { ...fund, ...patch };
  return fundValuationKey(next) === fundValuationKey(fund) ? next : { ...next, currentValueEur: null };
}

/** Never use another position's amount, including another holding of the same ISIN. */
export function matchingFundHealth(fund: FundPosition, health: PortfolioPositionHealthResult | null): PortfolioPositionHealthSnapshot | undefined {
  const isin = normalizeFundIsin(fund.isin);
  if (!validFundIsin(isin)) return undefined;
  const snapshot = health?.byKey[fund.id];
  return snapshot?.key === fund.id && normalizeFundIsin(snapshot.tickerOrIsin) === isin ? snapshot : undefined;
}
function moneyOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}
/** Only independently currency-checked live presentation quotes enter the
 * visible market aggregate. Health and recorded amounts stay separate:
 * the canonical engine has its own legacy assumptions and is not changed. */
export function presentedFundValue(fund: FundPosition, quote: PresentedFundQuote | undefined, _health: PortfolioPositionHealthResult | null): number | null {
  if (!validFundIsin(normalizeFundIsin(fund.isin))) return null;
  if (quote?.key === fundValuationKey(fund)) return moneyOrNull(quote.value);
  return null;
}
