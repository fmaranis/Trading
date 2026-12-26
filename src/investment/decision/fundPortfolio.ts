export type FundPositionAction = 'HOLD' | 'REVIEW_TRANSFER' | 'REVIEW_REDEEM' | 'DATA_MISSING';

export interface FundPosition {
  id: string;
  isin: string;
  name: string;
  category: 'GLOBAL_EQUITY' | 'EMERGING_EQUITY' | 'OTHER';
  investedEur: number;
  acquisitionDate: string;
  currentValueEur?: number | null;
  units?: number | null;
  transferable: boolean;
  /** Recorded market entry is not verified fiscal acquisition data after a transfer. */
  fiscalBasisReviewRequired?: true;
  broker?: string;
}

/** A confirmed movement identifies one portfolio record, not every holding of an ISIN. */
export function findFundExecutionSource(funds: readonly FundPosition[], sourceId?: string, sourceIsin?: string): FundPosition | undefined {
  const isin = sourceIsin?.trim().toUpperCase();
  const matches = sourceId
    ? funds.filter(fund => fund.id === sourceId && (!isin || fund.isin.toUpperCase() === isin))
    : isin ? funds.filter(fund => fund.isin.toUpperCase() === isin) : [];
  return matches.length === 1 ? matches[0] : undefined;
}

/** Existing private transfer history is evidence a position may contain
 * deferred fiscal lots, not proof of their cost/date. Match only identifiers.
 * A matching historic transfer is conservatively flagged even if the current
 * position was subsequently edited; a broker reconciliation is still needed. */
export function markFundFiscalReviewFromTransfers(
  funds: readonly FundPosition[],
  history: readonly { action: string; sourceId?: string; sourceIsin?: string; targetAssetId?: string; targetIsin?: string; targetTicker?: string }[]
): FundPosition[] {
  const transfers = history.filter(row => row.action === 'TRANSFER_FUND');
  const match = (fund: FundPosition, id?: string, isin?: string) => {
    const key = typeof isin === 'string' ? isin.trim().toUpperCase() : '';
    const fundIsin = fund.isin.trim().toUpperCase();
    return (!!key && key === fundIsin) || (!!id && id === fund.id && (!key || key === fundIsin));
  };
  return funds.map(fund => fund.fiscalBasisReviewRequired || transfers.some(row =>
    match(fund, row.sourceId, row.sourceIsin) ||
    match(fund, row.targetAssetId, row.targetIsin ?? row.targetTicker))
    ? { ...fund, fiscalBasisReviewRequired: true as const } : fund);
}

export interface StagedCapitalPlan {
  availableEur: number;
  horizonMonths: number;
  preferredMode: 'MONTHLY';
}

export interface FundTaxReview {
  unrealizedGainEur: number | null;
  redemptionCreatesTaxEvent: boolean;
  transferDefersTax: boolean;
  preferredExitRoute: 'TRANSFER_IF_ELIGIBLE' | 'REDEMPTION' | 'NO_EXIT_RECOMMENDATION';
  note: string;
}

export interface FundNavValuation {
  currentValueEur: number | null;
  gainEur: number | null;
  gainPct: number | null;
  entryNav: number | null;
  latestNav: number | null;
  inferredUnits: number | null;
  unitsUsed: number | null;
  precision: 'EXACT_WITH_UNITS' | 'ESTIMATED_FROM_ENTRY_NAV' | 'UNAVAILABLE';
}

/**
 * Privacy-safe empty defaults for a newly created account.
 *
 * Historical builds used user-specific real holdings here to bootstrap a single-user
 * browser. Multi-user production must never embed a person's portfolio in source code.
 * Existing browser state is migrated by UserCloudStateService to the first authorized UID.
 */
export const USER_REAL_FUND_POSITIONS: FundPosition[] = [];
export const USER_REAL_STAGED_CAPITAL_PLAN: StagedCapitalPlan = { availableEur: 0, horizonMonths: 12, preferredMode: 'MONTHLY' };

// Backward-compatible aliases for older imports/tests. They are intentionally empty/private-safe.
export const EXAMPLE_FUND_POSITIONS = USER_REAL_FUND_POSITIONS;
export const EXAMPLE_STAGED_CAPITAL_PLAN = USER_REAL_STAGED_CAPITAL_PLAN;

export function valueFundFromNav(
  position: FundPosition,
  points: Array<{ date: string; nav: number }>,
  latestNav?: number | null
): FundNavValuation {
  const valid = points
    .filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Number.isFinite(p.nav) && p.nav > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const latest = latestNav != null && Number.isFinite(latestNav) && latestNav > 0 ? latestNav : valid.at(-1)?.nav ?? null;
  const entryPoint = valid.find(p => p.date >= position.acquisitionDate) ?? valid.filter(p => p.date <= position.acquisitionDate).at(-1) ?? null;
  const entryNav = entryPoint?.nav ?? null;
  const explicitUnits = position.units != null && Number.isFinite(position.units) && position.units > 0 ? position.units : null;
  const inferredUnits = !position.fiscalBasisReviewRequired && !explicitUnits && entryNav && position.investedEur > 0 ? position.investedEur / entryNav : null;
  const unitsUsed = explicitUnits ?? inferredUnits;
  if (!latest || !unitsUsed) {
    return { currentValueEur: null, gainEur: null, gainPct: null, entryNav, latestNav: latest, inferredUnits, unitsUsed: null, precision: 'UNAVAILABLE' };
  }
  const currentValueEur = unitsUsed * latest;
  const gainEur = currentValueEur - position.investedEur;
  return {
    currentValueEur,
    gainEur,
    gainPct: position.investedEur > 0 ? gainEur / position.investedEur * 100 : null,
    entryNav,
    latestNav: latest,
    inferredUnits,
    unitsUsed,
    precision: explicitUnits ? 'EXACT_WITH_UNITS' : 'ESTIMATED_FROM_ENTRY_NAV'
  };
}

export function assessFundTaxReview(position: FundPosition): FundTaxReview {
  const current = position.currentValueEur;
  const gain = !position.fiscalBasisReviewRequired && current != null && Number.isFinite(current)
    ? current - position.investedEur : null;
  return {
    unrealizedGainEur: gain,
    redemptionCreatesTaxEvent: position.fiscalBasisReviewRequired === true || (gain != null && Math.abs(gain) > 1e-9),
    transferDefersTax: position.transferable,
    preferredExitRoute: position.transferable ? 'TRANSFER_IF_ELIGIBLE' : 'NO_EXIT_RECOMMENDATION',
    note: position.fiscalBasisReviewRequired
      ? 'Base fiscal pendiente de reconciliar con el justificante del broker: los importes y fechas de entrada registrados no acreditan el coste fiscal de los lotes. Un traspaso elegible conserva su valor y fecha de adquisición fiscales.'
      : position.transferable
      ? 'Antes de reembolsar, comparar un traspaso elegible: difiere la tributación y conserva valor/fecha fiscal de adquisición. La fiscalidad no convierte por sí sola una mala inversión en MANTENER.'
      : 'No se ha confirmado diferimiento fiscal por traspaso para esta posición.'
  };
}

export function monthlyStagedAmount(plan: StagedCapitalPlan): number {
  return plan.horizonMonths > 0 ? plan.availableEur / plan.horizonMonths : 0;
}
