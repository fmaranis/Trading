import { firebaseAdminConfigured, firebaseAdminServices } from './firebaseAdmin';
import { resolvePortfolioAlertUid } from './portfolioManagementAlerts';

function timestamp(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value ? value : null;
}
function marketDate(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value ? value : null;
}
function madridDayAt(value: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
  return ['year','month','day'].map(name=>parts.find(p=>p.type===name)?.value).join('-');
}
function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

type PrivateAttemptIssue = 'PORTFOLIO_SYNC_REQUIRED' | 'PORTFOLIO_STATE_INVALID'
  | 'MARKET_DATA_UNAVAILABLE' | 'HEALTH_INCOMPLETE' | 'EVALUATION_FAILED' | 'RECEIPT_UNCONFIRMED' | 'UNKNOWN';

/** Only the existing literal, coarse writer's reasons are classified. Never
 * carry arbitrary error strings, prefixes, objects or identifiers to the UI. */
function classifyPrivateAttemptIssue(value: unknown): PrivateAttemptIssue | null {
  if (!value) return null;
  switch (value) {
    case 'PORTFOLIO_PRIVATE_STATE_NOT_FOUND':
    case 'PORTFOLIO_STATE_NOT_FOUND':
    case 'PORTFOLIO_STATE_NEEDS_SYNC': return 'PORTFOLIO_SYNC_REQUIRED';
    case 'PORTFOLIO_STATE_INVALID': return 'PORTFOLIO_STATE_INVALID';
    case 'PORTFOLIO_MARKET_EVIDENCE_UNAVAILABLE': return 'MARKET_DATA_UNAVAILABLE';
    case 'PORTFOLIO_HEALTH_COVERAGE_INCOMPLETE': return 'HEALTH_INCOMPLETE';
    case 'PORTFOLIO_ALERT_EVALUATION_FAILED': return 'EVALUATION_FAILED';
    case 'PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED': return 'RECEIPT_UNCONFIRMED';
    default: return 'UNKNOWN';
  }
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
  // Absence is legacy; an explicit invalid/newer-than-write timestamp is
  // contradictory evidence, not grounds for imputing a successful attempt.
  const evaluationInput = timestamp(state.lastEvaluationAt);
  const lastEvaluatedAt = Object.hasOwn(state,'lastEvaluationAt')
    ? (evaluationInput && lastCheckedAt && evaluationInput <= lastCheckedAt && positions !== null ? evaluationInput : null)
    : (!errorPresent && positions !== null ? lastCheckedAt : null);
  const observedMarketDate = (value:unknown,at:string|null) => {
    const date=marketDate(value);
    return date && at && date<=madridDayAt(at) ? date : null;
  };
  const detected = lastEvaluatedAt ? count(state.lastPendingEventCount) : null;
  const failed = lastEvaluatedAt && typeof state.lastNotificationFailed === 'boolean' ? state.lastNotificationFailed : null;
  const confirmedInput = count(state.lastConfirmedEventCount);
  // Only an explicit, internally consistent receipt count is evidence of confirmation.
  const confirmed = detected !== null && confirmedInput !== null && confirmedInput <= detected
    && failed === (confirmedInput < detected) ? confirmedInput : null;
  // A legacy merged error can have overwritten lastMarketDate. Never infer the
  // previously evaluated market date from that failed attempt.
  const evaluatedMarketDate = lastEvaluatedAt
    ? (Object.hasOwn(state, 'lastEvaluationMarketDate')
      ? observedMarketDate(state.lastEvaluationMarketDate,lastEvaluatedAt)
      : !errorPresent ? observedMarketDate(state.lastMarketDate,lastEvaluatedAt) : null)
    : null;
  // The writer stores the daily confirmation date and receipt timestamp together.
  // A run can finish after Madrid midnight, so do not insist on equal days.
  // A mismatched or incomplete pair is never evidence of a complete summary.
  const dayInput = marketDate(state.summaryLocalDate);
  const summaryLocalDate = dayInput && lastCheckedAt && dayInput <= madridDayAt(lastCheckedAt) ? dayInput : null;
  const completedInput = marketDate(state.lastCompletedSummaryLocalDate);
  const receivedInput = timestamp(state.lastSummaryConfirmedAt);
  const summaryPairValid = Boolean(summaryLocalDate && completedInput && receivedInput && lastEvaluatedAt && lastCheckedAt
    && completedInput <= summaryLocalDate && completedInput <= madridDayAt(receivedInput)
    && receivedInput <= lastEvaluatedAt && receivedInput <= lastCheckedAt);
  const summaryConfirmedLocalDate = summaryPairValid ? completedInput : null;
  const summaryConfirmedAt = summaryPairValid ? receivedInput : null;
  const pendingInput = count(state.lastSummaryPendingCount);
  // A genuinely empty portfolio uses one explicit EMPTY summary row.
  // Zero pending without a confirmed complete pair for that day is ambiguous.
  const summaryPendingPositions = summaryLocalDate && positions !== null && lastEvaluatedAt && pendingInput !== null
    && pendingInput <= Math.max(1, positions) && (pendingInput > 0 || summaryConfirmedLocalDate === summaryLocalDate)
    ? pendingInput : null;
  const notificationInput=timestamp(state.lastNotificationAt);
  const lastNotificationAt=notificationInput && lastCheckedAt && notificationInput<=lastCheckedAt && (!lastEvaluatedAt || notificationInput<=lastEvaluatedAt) ? notificationInput : null;
  return {
    lastCheckedAt,
    lastEvaluatedAt,
    lastMarketDate: observedMarketDate(state.lastMarketDate,lastCheckedAt),
    lastEvaluationMarketDate: evaluatedMarketDate,
    evaluatedPositions: lastEvaluatedAt ? positions : null,
    detectedEvents: detected,
    confirmedEvents: confirmed,
    unconfirmedEvents: confirmed !== null && detected !== null ? detected - confirmed : null,
    lastNotificationAt,
    notificationFailed: failed,
    errorPresent,
    lastAttemptIssue: classifyPrivateAttemptIssue(state.lastError),
    summaryLocalDate,
    summaryConfirmedLocalDate,
    summaryConfirmedAt,
    summaryPendingPositions,
    unavailableNoticeLocalDate: observedMarketDate(state.lastUnavailableNoticeLocalDate,lastCheckedAt)
  };
}
