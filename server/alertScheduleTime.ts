/** Canonical, read-only rendering of the existing scheduler threshold.
 * Keep the legacy Number/clamp behaviour: changing the configured time is
 * an operator decision. A fractional hour takes effect at the next hour;
 * a fractional minute takes effect at the next minute. Do not expose the
 * raw environment value, which may be malformed or contain unrelated text.
 */
export function resolveAlertScheduleTime(configured: string | undefined) {
  const raw = configured || '22:30';
  const [h, m] = raw.split(':').map(Number);
  const legacyHour = Number.isFinite(h) ? Math.max(0, Math.min(23, h)) : 22;
  const legacyMinute = Number.isFinite(m) ? Math.max(0, Math.min(59, m)) : 30;
  const hour = Math.ceil(legacyHour);
  const minute = Number.isInteger(legacyHour) ? Math.ceil(legacyMinute) : 0;
  const runTimeLocal = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const valid = /^\d{1,2}:\d{1,2}$/.test(raw.trim()) &&
    Number.isInteger(h) && h >= 0 && h <= 23 &&
    Number.isInteger(m) && m >= 0 && m <= 59;
  return { hour, minute, runTimeLocal, adjusted: !valid };
}
