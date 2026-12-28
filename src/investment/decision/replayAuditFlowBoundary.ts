/** The browser audit format has no dated-flow input or flow-aware hold comparator.
 * Reject explicit or evidenced external flows at its boundary, not in the engine.
 * Missing fields are legitimate in older no-flow exports. */
export const REPLAY_AUDIT_FLOW_UNSUPPORTED = 'Esta sesión contiene aportaciones o retiradas externas. La auditoría histórica de la web todavía no permite recalcularlas ni comparar la primera cartera con esos flujos. Conserva el JSON original.';

function hasAmount(record: Record<string, unknown>, key: string): boolean {
  const value = record[key];
  return value != null && value !== '' && (!Number.isFinite(Number(value)) || Number(value) !== 0);
}
function hasEvidence(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  if (row.externalCashFlowMode != null && row.externalCashFlowMode !== 'NONE') return true;
  for (const key of ['externalCashFlows','appliedExternalCashFlows']) {
    const field = row[key];
    if (field != null && (!Array.isArray(field) || field.length > 0)) return true;
  }
  return ['externalCashFlowEur','cumulativeNetExternalCashFlowEur','totalExternalContributionsEur','totalExternalWithdrawalsEur','netExternalCashFlowEur','contributionsEur','withdrawalsEur'].some(key => hasAmount(row,key));
}
export function replayAuditHasExternalFlows(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return hasEvidence(row) || hasEvidence(row.summary)
    || ['path','equityPath','checkpoints'].some(key => Array.isArray(row[key]) && (row[key] as unknown[]).some(hasEvidence));
}
