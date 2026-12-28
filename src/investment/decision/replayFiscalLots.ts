/** Internal synthetic replay accounting. Not a tax assessment or broker record.
 * The current simulator assumes eligible same-batch transfers and prorates the
 * source's consumed FIFO lots across the deferred amount; no timing claim. */
export interface ReplayFiscalLot {
  units: number;
  costEur: number;
  acquisitionDate: string;
}

export function fiscalBasis(lots: readonly ReplayFiscalLot[]): number {
  return lots.reduce((sum, lot) => sum + lot.costEur, 0);
}

export function consumeReplayFiscalLots(lots: readonly ReplayFiscalLot[], unitsToSell: number): {
  remaining: ReplayFiscalLot[]; consumed: ReplayFiscalLot[]; costEur: number;
} {
  let remainingUnits = Math.max(0, unitsToSell);
  const remaining: ReplayFiscalLot[] = [], consumed: ReplayFiscalLot[] = [];
  let costEur = 0;
  for (const lot of lots) {
    if (remainingUnits <= 1e-12) { remaining.push(lot); continue; }
    const used = Math.min(remainingUnits, lot.units);
    const usedCost = lot.costEur * (used / lot.units);
    costEur += usedCost;
    if (used > 0) consumed.push({ ...lot, units: used, costEur: usedCost });
    const unitsLeft = lot.units - used;
    if (unitsLeft > 1e-12) remaining.push({ ...lot, units: unitsLeft, costEur: lot.costEur * (unitsLeft / lot.units) });
    remainingUnits -= used;
  }
  if (remainingUnits > Math.max(1e-9, unitsToSell * 1e-12)) throw new Error('REPLAY_FISCAL_LOT_UNITS_NOT_COVERED');
  return { remaining, consumed, costEur };
}

/** Split by the same gross fraction as the existing taxable-gain assumption.
 * Destination units use the destination purchase price, not source units.
 * Each fiscal acquisition date remains the original simulated lot date. */
export function deferredReplayFiscalLots(
  consumed: readonly ReplayFiscalLot[], grossEur: number, pairedEur: number, destinationPriceEur: number
): ReplayFiscalLot[] {
  const soldUnits = consumed.reduce((sum, lot) => sum + lot.units, 0);
  if (!(soldUnits > 0 && grossEur > 0 && destinationPriceEur > 0 && pairedEur >= 0 && pairedEur <= grossEur + 1e-9)) {
    throw new Error('REPLAY_FISCAL_TRANSFER_INVALID_ALLOCATION');
  }
  if (pairedEur === 0) return [];
  const fraction = Math.min(1, pairedEur / grossEur);
  const destinationUnits = pairedEur / destinationPriceEur;
  let assignedUnits = 0;
  return consumed.map((lot, index) => {
    const units = index === consumed.length - 1
      ? destinationUnits - assignedUnits
      : destinationUnits * (lot.units / soldUnits);
    assignedUnits += units;
    return { units, costEur: lot.costEur * fraction, acquisitionDate: lot.acquisitionDate };
  });
}
