import { projectReplayEngineValuationPath } from './replayEngineValuationProjection';
import { readReplayCashBookCapture, type ReplayCashBookCapture } from './replayCashBookCapture';
import type { DynamicHistoricalReplayResult, DynamicHistoricalReplayInput } from './dynamicHistoricalReplay';
import { DEFAULT_REPLAY_CASH_BENCHMARK_MODE } from './cashBenchmark';

/** Apply after economic parity on the unchanged replay result. No strategy,
 * trades, tax bookings, comparator paths or terminal summaries are rewritten. */
export function applyReplayAuditEngineValuation(result: DynamicHistoricalReplayResult, input: Pick<DynamicHistoricalReplayInput, 'startDate'|'initialPortfolio'|'cashBenchmarkMode'|'cashBenchmarkAnnualPct'|'taxSettings'>, token: ReplayCashBookCapture): DynamicHistoricalReplayResult {
  const projection = projectReplayEngineValuationPath({
    bookings: readReplayCashBookCapture(token),
    path: result.equityPath,
    settings: {
      mode: input.cashBenchmarkMode ?? DEFAULT_REPLAY_CASH_BENCHMARK_MODE,
      fixedAnnualPct: Number.isFinite(input.cashBenchmarkAnnualPct) ? Math.min(50, Math.max(0, Number(input.cashBenchmarkAnnualPct))) : 2.5,
      tax: {
        priorSavingsTaxableBaseEur: Math.max(0, Number(input.taxSettings?.priorSavingsTaxableBaseEur) || 0),
        contextConfirmed: Boolean(input.taxSettings?.contextConfirmed)
      }
    },
    initialCapitalEur: result.initialCapitalEur,
    appliedFlowCount: result.appliedExternalCashFlows.length,
    finalValueEur: result.finalValueEur,
    ...(input.initialPortfolio?.cashEur === 0 && input.initialPortfolio.allocations.length
      ? {zeroSeedPrefixProof: {source:'SEEDED_PORTFOLIO_NO_CASH' as const,startDate:input.startDate,initialSeedCashEur:0 as const}}
      : {})
  });
  if (projection.status !== 'PROJECTED') throw new Error('REPLAY_AUDIT_VALUATION_UNAVAILABLE:' + projection.reason);
  return {
    ...result,
    equityPath: projection.path,
    decisionPathMaxDrawdownPct: projection.maxDrawdownPct,
    deploymentHorizons: result.deploymentHorizons.map(horizon => {
      const point = projection.path[horizon.sessionsFromStart];
      if (!point) return horizon;
      if (point.date !== horizon.date) throw new Error('REPLAY_AUDIT_VALUATION_HORIZON_MISMATCH');
      return {...horizon, investedPctOfEquity: point.equityEur > 0 ? point.investedEur / point.equityEur * 100 : null};
    })
  };
}
