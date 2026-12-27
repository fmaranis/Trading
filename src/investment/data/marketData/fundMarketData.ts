export interface FundNavPoint {
  date: string;
  nav: number;
}

export interface FundMarketDataResult {
  provider: 'eodhd' | 'yahoo_finance_fund_alias';
  isin: string;
  symbol: string;
  currency: string;
  /** Legacy currency is preserved for existing engine consumers. The
   * presentation layer must not treat a default as verified metadata. */
  currencyEvidence?: 'PROVIDER_METADATA' | 'UNVERIFIED';
  /** Identity of the share class is distinct from the currency metadata. */
  aliasIdentityEvidence?: 'CURATED' | 'PROVIDER_EXPLICIT_ISIN' | 'UNVERIFIED_SEARCH';
  points: FundNavPoint[];
  latestDate: string | null;
  latestNav: number | null;
  fetchedAt: string;
  cached: boolean;
}

interface YahooResolvedAlias {
  symbol: string;
  name?: string;
  quoteType?: string;
  resolvedAt?: string;
  providerIsin?: string;
}

/**
 * Explicitly verified Yahoo Finance aliases for funds whose public identity is an ISIN
 * but whose Yahoo REAL series is published under a provider-specific 0P... symbol.
 * Keep this registry curated: never guess aliases for arbitrary ISINs.
 */
export const VERIFIED_YAHOO_FUND_ALIASES: Record<string, string> = {
  IE00B03HD191: '0P00000WLG.F',
  IE0031786696: '0P00012I6A.F',
  ES0174115065: '0P0001PBAK.F'
};

export const FUND_ALIAS_IDENTITY_CONTRADICTION = 'FUND_ALIAS_IDENTITY_CONTRADICTION';
export class FundAliasIdentityError extends Error {
  constructor() {
    super('La identidad del alias Yahoo contradice el ISIN o el tipo de fondo solicitado.');
    this.name = FUND_ALIAS_IDENTITY_CONTRADICTION;
  }
}
const identityText = (value: string) => value.trim().toUpperCase();
export function knownFundAliasConflict(isin: string, symbol: string): boolean {
  if (typeof isin !== 'string' || typeof symbol !== 'string') return false;
  const requested = identityText(isin), alias = identityText(symbol);
  return Object.entries(VERIFIED_YAHOO_FUND_ALIASES).some(([owner, known]) =>
    identityText(known) === alias && owner !== requested);
}
function explicitMismatch(value: unknown, expected: string): boolean {
  return value != null && value !== '' && (typeof value !== 'string' || (value.trim() !== '' && identityText(value) !== identityText(expected)));
}
function aliasContradicts(isin: string, alias: YahooResolvedAlias): boolean {
  return typeof alias.symbol !== 'string' || !alias.symbol.trim() || knownFundAliasConflict(isin, alias.symbol)
    || explicitMismatch(alias.providerIsin, isin) || explicitMismatch(alias.quoteType, 'MUTUALFUND');
}
export function fundAliasIdentityEstablished(result: FundMarketDataResult): boolean {
  if (result.provider !== 'yahoo_finance_fund_alias' || typeof result.isin !== 'string'
    || typeof result.symbol !== 'string' || knownFundAliasConflict(result.isin, result.symbol)) return false;
  const curated = VERIFIED_YAHOO_FUND_ALIASES[identityText(result.isin)];
  return ((result.aliasIdentityEvidence === 'CURATED' && curated === identityText(result.symbol))
      || result.aliasIdentityEvidence === 'PROVIDER_EXPLICIT_ISIN');
}

const runtimeAliasCache = new Map<string, YahooResolvedAlias>();
const BROWSER_ALIAS_CACHE_KEY = 'custodia_yahoo_isin_alias_cache_v1';

function apiBase(): string {
  if (typeof window !== 'undefined') return '';
  return String(process.env.ALERT_INTERNAL_BASE_URL || process.env.MARKET_DATA_INTERNAL_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
}

function oneYearAgo(): string {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

function today(): string { return new Date().toISOString().slice(0, 10); }

function readBrowserAlias(isin: string): YahooResolvedAlias | null {
  if (typeof window === 'undefined') return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(BROWSER_ALIAS_CACHE_KEY) || '{}') as Record<string, YahooResolvedAlias>;
    const cached = parsed[isin];
    return cached?.symbol && !aliasContradicts(isin, cached) ? cached : null;
  } catch { return null; }
}

function persistBrowserAlias(isin: string, alias: YahooResolvedAlias): void {
  if (typeof window === 'undefined') return;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(BROWSER_ALIAS_CACHE_KEY) || '{}') as Record<string, YahooResolvedAlias>;
    parsed[isin] = alias;
    window.localStorage.setItem(BROWSER_ALIAS_CACHE_KEY, JSON.stringify(parsed));
  } catch { /* cache failure must never block market data */ }
}

async function resolveYahooAlias(isin: string): Promise<YahooResolvedAlias | null> {
  const verified = VERIFIED_YAHOO_FUND_ALIASES[isin];
  if (verified) return { symbol: verified, quoteType: 'MUTUALFUND', resolvedAt: 'CURATED' };

  const memory = runtimeAliasCache.get(isin);
  if (memory && !aliasContradicts(isin, memory)) return memory;
  const browser = readBrowserAlias(isin);
  if (browser) {
    runtimeAliasCache.set(isin, browser);
    return browser;
  }

  const params = new URLSearchParams({ isin });
  const response = await fetch(`${apiBase()}/api/market-data/resolve-symbol?${params.toString()}`);
  const payload = await response.json().catch(() => null) as (YahooResolvedAlias & { code?: string }) | null;
  if (!response.ok) {
    if (payload?.code === FUND_ALIAS_IDENTITY_CONTRADICTION) throw new FundAliasIdentityError();
    return null;
  }
  if (!payload?.symbol) return null;
  if (aliasContradicts(isin, payload)) throw new FundAliasIdentityError();
  runtimeAliasCache.set(isin, payload);
  persistBrowserAlias(isin, payload);
  return payload;
}

async function yahooAliasHistory(isin: string, alias: YahooResolvedAlias, from?: string, to?: string): Promise<FundMarketDataResult> {
  if (aliasContradicts(isin, alias)) throw new FundAliasIdentityError();
  const symbol = alias.symbol;
  const startDate = from || oneYearAgo();
  const endDate = to || today();
  const params = new URLSearchParams({ symbol, startDate, endDate, timeframe: '1d', adjusted: 'true' });
  const response = await fetch(`${apiBase()}/api/market-data/history?${params.toString()}`);
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (payload?.code === FUND_ALIAS_IDENTITY_CONTRADICTION) throw new FundAliasIdentityError();
    throw new Error(payload?.error || `YAHOO_FUND_ALIAS_HTTP_${response.status}`);
  }
  if (explicitMismatch(payload?.metadata?.symbol, symbol) || explicitMismatch(payload?.metadata?.providerSymbol, symbol)
    || explicitMismatch(payload?.metadata?.providerIsin, isin)
    || explicitMismatch(payload?.metadata?.instrumentType, 'MUTUALFUND')) throw new FundAliasIdentityError();
  const points: FundNavPoint[] = (payload?.bars ?? [])
    .map((bar: any) => ({ date: String(bar?.timestamp ?? '').slice(0, 10), nav: Number(bar?.close) }))
    .filter((point: FundNavPoint) => /^\d{4}-\d{2}-\d{2}$/.test(point.date) && Number.isFinite(point.nav) && point.nav > 0)
    .sort((a: FundNavPoint, b: FundNavPoint) => a.date.localeCompare(b.date));
  if (!points.length) throw new Error(`NO_YAHOO_FUND_ALIAS_HISTORY:${isin}`);
  const latest = points.at(-1)!;
  const curated = VERIFIED_YAHOO_FUND_ALIASES[isin];
  return {
    provider: 'yahoo_finance_fund_alias',
    isin,
    symbol,
    currency: payload?.metadata?.currency || 'EUR',
    currencyEvidence: typeof payload?.metadata?.currency === 'string' && payload.metadata.currency.trim()
      ? 'PROVIDER_METADATA' : 'UNVERIFIED',
    aliasIdentityEvidence: curated === identityText(symbol) ? 'CURATED'
      : (typeof alias.providerIsin === 'string' && identityText(alias.providerIsin) === identityText(isin))
        || (typeof payload?.metadata?.providerIsin === 'string' && identityText(payload.metadata.providerIsin) === identityText(isin))
        ? 'PROVIDER_EXPLICIT_ISIN' : 'UNVERIFIED_SEARCH',
    points,
    latestDate: latest.date,
    latestNav: latest.nav,
    fetchedAt: payload?.metadata?.fetchedAt || new Date().toISOString(),
    cached: Boolean(payload?.metadata?.cached)
  };
}

export function fundQuoteHasVerifiedEur(result: FundMarketDataResult): boolean {
  return result.provider === 'yahoo_finance_fund_alias'
    && !knownFundAliasConflict(result.isin, result.symbol)
    && result.currencyEvidence === 'PROVIDER_METADATA'
    && typeof result.currency === 'string' && result.currency.trim().toUpperCase() === 'EUR';
}

export class FundMarketDataService {
  static async history(isin: string, from?: string, to?: string): Promise<FundMarketDataResult> {
    const normalizedIsin = isin.trim().toUpperCase();
    const verifiedAlias = VERIFIED_YAHOO_FUND_ALIASES[normalizedIsin];

    if (verifiedAlias) {
      try { return await yahooAliasHistory(normalizedIsin, { symbol: verifiedAlias, quoteType: 'MUTUALFUND' }, from, to); }
      catch (error) { if (error instanceof FundAliasIdentityError) throw error; /* fall through to EODHD */ }
    }

    const params = new URLSearchParams({ isin: normalizedIsin });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const response = await fetch(`${apiBase()}/api/eodhd/fund-history?${params.toString()}`);
    const payload = await response.json().catch(() => null);
    if (response.ok) return { ...payload, currencyEvidence: 'UNVERIFIED' } as FundMarketDataResult;

    if (verifiedAlias) return yahooAliasHistory(normalizedIsin, { symbol: verifiedAlias, quoteType: 'MUTUALFUND' }, from, to);

    // Unknown ISIN: discover the Yahoo alias lazily, validate it server-side and cache it.
    // This keeps the UI as one search box while avoiding a manually curated exhaustive list.
    const resolvedAlias = await resolveYahooAlias(normalizedIsin).catch(error => {
      if (error instanceof FundAliasIdentityError) throw error;
      return null;
    });
    if (resolvedAlias?.symbol) return yahooAliasHistory(normalizedIsin, resolvedAlias, from, to);

    throw new Error(payload?.error || `FUND_MARKET_DATA_HTTP_${response.status}`);
  }
}
