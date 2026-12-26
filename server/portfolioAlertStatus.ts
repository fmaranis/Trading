import { firebaseAdminConfigured, firebaseAdminServices } from './firebaseAdmin';
import { resolvePortfolioAlertUid } from './portfolioManagementAlerts';

function timestamp(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) ? value : null;
}
function marketDate(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}
function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/** Only an already authenticated, exact configured account may call this reader. */
export async function readPortfolioAlertStatus(uid: string): Promise<unknown> {
  if (uid !== resolvePortfolioAlertUid()) throw new Error('PORTFOLIO_ALERT_STATUS_NOT_AVAILABLE');
  if (!firebaseAdminConfigured()) throw new Error('PORTFOLIO_ALERT_PERSISTENCE_UNAVAILABLE');
  const { db } = firebaseAdminServices();
  const result = await db.doc(`users/${uid}/private/portfolioAlertAutomation`).get();
  return result.exists ? result.data() : null;
}

/** Allowlist owner-visible history. No account IDs, holdings, action keys, status error texts or global fallback. */
export function projectPortfolioAlertStatus(raw: unknown) {
  const state = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const errorPresent = Boolean(state.lastError);
  const lastCheckedAt = timestamp(state.updatedAt);
  const positions = count(state.lastEvaluatedPositionCount);
  // Older documents without an explicit evaluated timestamp are valid only if the
  // latest recorded attempt succeeded. A merged error must not masquerade as success.
  const lastEvaluatedAt = timestamp(state.lastEvaluationAt) ??
    (!errorPresent && positions !== null ? lastCheckedAt : null);
  return {
    lastCheckedAt,
    lastEvaluatedAt,
    lastMarketDate: marketDate(state.lastMarketDate),
    evaluatedPositions: lastEvaluatedAt ? positions : null,
    detectedEvents: lastEvaluatedAt ? count(state.lastPendingEventCount) : null,
    lastNotificationAt: timestamp(state.lastNotificationAt),
    notificationFailed: lastEvaluatedAt && typeof state.lastNotificationFailed === 'boolean' ? state.lastNotificationFailed : null,
    errorPresent
  };
}
