/** Stored separately from the JSON carrier schema: v3/v4 remain readable,
 * but only this valuation method may continue a progressive calculation. */
export const REPLAY_AUDIT_VALUATION_VERSION = 'ENGINE_BOOKED_CASH_V3' as const;
export const REPLAY_AUDIT_VALUATION_LEGACY_NOTICE = 'La prueba guardada utiliza una valoración anterior. Puedes consultarla y exportarla, pero no reanudarla con el método corregido. Exporta la prueba antes de pulsar «Nueva sesión».';
export function hasCurrentReplayAuditValuation(value: unknown): boolean {
  return typeof value === 'object' && value !== null &&
    (value as { engineValuationVersion?: unknown }).engineValuationVersion === REPLAY_AUDIT_VALUATION_VERSION;
}
