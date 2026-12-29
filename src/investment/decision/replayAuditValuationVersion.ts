/** Stored separately from the JSON carrier schema: v3/v4 remain readable,
 * but only this valuation method may continue a progressive calculation. */
export const REPLAY_AUDIT_VALUATION_VERSION = 'ENGINE_BOOKED_CASH_V5' as const;
export const REPLAY_AUDIT_VALUATION_LEGACY_NOTICE = 'La prueba guardada utiliza una valoración anterior. Puedes consultarla y exportarla, pero no reanudarla con el método corregido. Exporta la prueba antes de pulsar «Nueva sesión».';
/** The ChatGPT-readable archive intentionally omits checkpoint metrics,
 * asset paths and some signals. It is not a replay carrier. Detect the
 * metadata and the counts sentinel retained if an older app unwrapped it. */
export const REPLAY_READABLE_PROJECTION_NOTICE = 'Este JSON es la versión resumida de lectura, no una prueba completa. Conserva el archivo y utiliza latest-chatgpt-full.json o una exportación completa de la app. No se puede importar, reanudar ni publicar como prueba completa.';
export function isReadableReplayProjection(value: unknown): boolean {
  if(typeof value !== 'object' || value === null)return false;
  const x=value as Record<string,unknown>;
  const meta=x.metadata as Record<string,unknown>|null|undefined;
  if(meta && typeof meta==='object' && ('readableAuditVersion' in meta || 'sourceFullReplayPath' in meta))return true;
  const session=x.session && typeof x.session==='object' ? x.session as Record<string,unknown> : x;
  const counts=session.counts as Record<string,unknown>|null|undefined;
  return !!counts && typeof counts==='object' && 'diagnosticSignals' in counts && 'signals' in counts;
}
export function hasCurrentReplayAuditValuation(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !isReadableReplayProjection(value) &&
    (value as { engineValuationVersion?: unknown }).engineValuationVersion === REPLAY_AUDIT_VALUATION_VERSION;
}
