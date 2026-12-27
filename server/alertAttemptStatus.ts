/** Read-only public scheduler progress. A previous successful scan is not
 * evidence that the latest daily attempt completed. No account data or raw
 * error strings are projected, and a missing completion is not called running. */
function isoTimestamp(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value ? value : null;
}
function isoDay(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value ? value : null;
}
export function projectAlertAttempt(state: { lastAttemptAt?: unknown; lastSuccessAt?: unknown; lastRunLocalDate?: unknown; lastError?: unknown }) {
  const lastAttemptAt = isoTimestamp(state.lastAttemptAt);
  const lastSuccessAt = isoTimestamp(state.lastSuccessAt);
  const lastRunLocalDate = isoDay(state.lastRunLocalDate);
  const lastAttemptOutcome = !lastAttemptAt ? 'NOT_CONFIRMED' as const
    : state.lastError ? 'FAILED' as const
    : lastSuccessAt && lastSuccessAt >= lastAttemptAt ? 'SUCCEEDED' as const
    : 'NO_COMPLETION_RECORDED' as const;
  return { lastAttemptAt, lastRunLocalDate, lastAttemptOutcome };
}
