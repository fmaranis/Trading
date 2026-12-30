import type { DynamicHistoricalReplayResult } from './dynamicHistoricalReplay';

/** A projection of the accepted replay's existing benchmark, not a new
 * calculation. Keep it even when no compacted signal can carry extensions. */
export function buildStructuralCoreBenchmarkReceipt(result: DynamicHistoricalReplayResult) {
  return {
    available: result.structuralCoreBenchmarkFinalEur != null,
    assetId: result.structuralCoreBenchmarkAssetId,
    ticker: result.structuralCoreBenchmarkTicker,
    startDate: result.structuralCoreBenchmarkStartDate,
    endDate: result.structuralCoreBenchmarkEndDate,
    finalEur: result.structuralCoreBenchmarkFinalEur,
    returnPct: result.structuralCoreBenchmarkReturnPct,
    cagrPct: result.structuralCoreBenchmarkCagrPct,
    maxDrawdownPct: result.structuralCoreBenchmarkMaxDrawdownPct,
    excessFinalEur: result.excessFinalEurVsStructuralCore,
    excessReturnPctPoints: result.excessReturnVsStructuralCorePctPoints,
    beats: result.beatsStructuralCoreBenchmark
  };
}
export type StructuralCoreBenchmarkReceipt = ReturnType<typeof buildStructuralCoreBenchmarkReceipt>;
