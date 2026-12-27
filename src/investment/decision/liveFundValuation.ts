import type { UserPortfolioState } from './userPortfolio';
import type { PortfolioPositionHealthResult } from './portfolioPositionHealth';

/** Current account view only. Explicitly rejected direct NAV evidence must not
 * inherit a registered amount as a current economic input. Do not persist this
 * copy or touch the canonical decision/replay engine. */
export function portfolioForLiveValuation(portfolio: UserPortfolioState, health: PortfolioPositionHealthResult | null): UserPortfolioState {
  if (!health) return portfolio;
  let changed = false;
  const funds = (portfolio.funds ?? []).map(fund => {
    const snapshot = health.byKey[fund.id];
    if (snapshot?.key !== fund.id || snapshot.tickerOrIsin.trim().toUpperCase() !== fund.isin.trim().toUpperCase()
      || snapshot.action !== 'DATA_MISSING') return fund;
    const rejectedCurrency = snapshot.source === 'ARBITRARY_REAL_SERIES' && snapshot.fundQuoteCurrencyStatus === 'UNVERIFIED';
    const rejectedIdentity = (snapshot.source === 'UNIVERSE_SCAN' || snapshot.source === 'ARBITRARY_REAL_SERIES')
      && snapshot.fundQuoteIdentityStatus === 'UNVERIFIED';
    if (!rejectedCurrency && !rejectedIdentity) return fund;
    changed = true;
    return { ...fund, currentValueEur: undefined };
  });
  return changed ? { ...portfolio, funds } : portfolio;
}
