import type { FundPosition } from '../investment/decision/fundPortfolio';
import type { PortfolioPositionHealthResult, PortfolioPositionHealthSnapshot } from '../investment/decision/portfolioPositionHealth';

export const normalizeFundIsin = (isin: string): string => isin.trim().toUpperCase();
export const validFundIsin = (isin: string): boolean => /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(isin);

/** Position value depends on identity and recorded quantity/entry. */
export function fundValuationKey(fund: FundPosition): string {
  return JSON.stringify([fund.id, normalizeFundIsin(fund.isin), fund.units ?? null,
    fund.investedEur, fund.acquisitionDate, fund.fiscalBasisReviewRequired === true, fund.broker ?? null]);
}
export type PresentedFundQuote = { key: string; value: number | null };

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
/** An identity-matched health quote may value current explicit units, not an old amount. */
export function presentedFundValue(fund: FundPosition, quote: PresentedFundQuote | undefined, health: PortfolioPositionHealthResult | null): number | null {
  if (!validFundIsin(normalizeFundIsin(fund.isin))) return null;
  if (quote?.key === fundValuationKey(fund)) {
    const current = moneyOrNull(quote.value);
    if (current != null) return current;
  }
  const snapshot = matchingFundHealth(fund, health);
  const nav = snapshot?.currentUnitPrice;
  if (snapshot?.currency === 'EUR' && typeof nav === 'number' && Number.isFinite(nav) && nav > 0
    && typeof fund.units === 'number' && Number.isFinite(fund.units) && fund.units > 0) {
    return moneyOrNull(nav * fund.units);
  }
  return moneyOrNull(fund.currentValueEur);
}
