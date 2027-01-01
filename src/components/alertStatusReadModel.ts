export interface AlertAutomationStatus {
  enabled: boolean;
  timezone: string;
  runTimeLocal: string;
  runTimeLocalAdjusted?: boolean;
  notificationChannelConfigured: boolean;
  lastSuccessAt: string | null;
  lastAttemptAt?: string | null;
  lastRunLocalDate?: string | null;
  lastAttemptOutcome?: 'NOT_CONFIRMED' | 'FAILED' | 'SUCCEEDED' | 'NO_COMPLETION_RECORDED';
  lastMarketDate: string | null;
  lastEvidenceState: string | null;
  lastNotificationAt: string | null;
  lastNotificationEventCount: number;
  pendingNotificationEventCount: number;
  lastNotificationEventKeys: string[];
  lastErrorPresent: boolean;
  lastAlertCount: number;
}

export interface PrivateAlertStatus {
  directTelegramPrivateConfigured?: boolean;
  lastCheckedAt: string | null;
  lastEvaluatedAt: string | null;
  lastMarketDate: string | null;
  lastEvaluationMarketDate: string | null;
  evaluatedPositions: number | null;
  detectedEvents: number | null;
  confirmedEvents: number | null;
  unconfirmedEvents: number | null;
  lastNotificationAt: string | null;
  notificationFailed: boolean | null;
  errorPresent: boolean;
  lastAttemptIssue?: 'PORTFOLIO_SYNC_REQUIRED' | 'PORTFOLIO_STATE_INVALID' | 'MARKET_DATA_UNAVAILABLE' | 'HEALTH_INCOMPLETE' | 'EVALUATION_FAILED' | 'RECEIPT_UNCONFIRMED' | 'UNKNOWN' | null;
  summaryLocalDate: string | null;
  summaryConfirmedLocalDate: string | null;
  summaryConfirmedAt: string | null;
  summaryPendingPositions: number | null;
  unavailableNoticeLocalDate: string | null;
}

// The API is read-only, but a proxy/older server can return a partial
// HTTP 200 response. Do not turn missing evidence into a healthy status
// or let a malformed array/date crash the whole alerts surface.
type Fields = Record<string, unknown>;
function record(x: unknown): Fields | null {
  return x !== null && typeof x === 'object' && !Array.isArray(x) ? x as Fields : null;
}
const count = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;
const text = (x: unknown): x is string => typeof x === 'string';
const day = (x: unknown): boolean => text(x) && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
const timestamp = (x: unknown): boolean => text(x) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x) &&
  Number.isFinite(Date.parse(x)) && new Date(x).toISOString() === x;
const nullable = (x: unknown, check: (a: unknown) => boolean): boolean => x === null || check(x);
const boolean = (x: unknown): boolean => typeof x === 'boolean';
const valid = (row: Fields, key: string, check: (a: unknown) => boolean): boolean => Object.hasOwn(row, key) && check(row[key]);
const optional = (row: Fields, key: string, check: (a: unknown) => boolean): boolean => !Object.hasOwn(row, key) || check(row[key]);
const assertStatus = (ok: boolean) => { if (!ok) throw new Error('Formato de estado no acreditado por el servidor.'); };

export function parsePublicAlertStatus(value: unknown): AlertAutomationStatus {
  const row=record(value);
  assertStatus(Boolean(row && ['enabled','notificationChannelConfigured','lastErrorPresent'].every(k=>valid(row,k,boolean))
    && ['timezone','runTimeLocal'].every(k=>valid(row,k,text))
    && ['lastNotificationEventCount','pendingNotificationEventCount','lastAlertCount'].every(k=>valid(row,k,count))
    && valid(row,'lastNotificationEventKeys',x=>Array.isArray(x)&&x.every(text))
    && ['lastSuccessAt','lastNotificationAt'].every(k=>valid(row,k,x=>nullable(x,timestamp)))
    && valid(row,'lastMarketDate',x=>nullable(x,day)) && valid(row,'lastEvidenceState',x=>nullable(x,text))
    && optional(row,'runTimeLocalAdjusted',boolean) && optional(row,'lastAttemptAt',x=>nullable(x,timestamp))
    && optional(row,'lastRunLocalDate',x=>nullable(x,day))
    && optional(row,'lastAttemptOutcome',x=>typeof x==='string'&&['NOT_CONFIRMED','FAILED','SUCCEEDED','NO_COMPLETION_RECORDED'].includes(x))));
  return value as AlertAutomationStatus;
}

export function parsePrivateAlertStatus(value: unknown): PrivateAlertStatus {
  const row=record(value);
  assertStatus(Boolean(row && valid(row,'errorPresent',boolean)
    && ['lastCheckedAt','lastEvaluatedAt','lastNotificationAt'].every(k=>valid(row,k,x=>nullable(x,timestamp)))
    && valid(row,'lastMarketDate',x=>nullable(x,day))
    && ['evaluatedPositions','detectedEvents','confirmedEvents','unconfirmedEvents'].every(k=>valid(row,k,x=>nullable(x,count)))
    && valid(row,'notificationFailed',x=>nullable(x,boolean))
    // Later fields are optional for older safe server versions. Missing values
    // are not inferred from other dates/counts or represented as a receipt.
    && optional(row,'directTelegramPrivateConfigured',boolean)
    && ['lastEvaluationMarketDate','summaryLocalDate','summaryConfirmedLocalDate','unavailableNoticeLocalDate'].every(k=>optional(row,k,x=>nullable(x,day)))
    && optional(row,'summaryConfirmedAt',x=>nullable(x,timestamp))
    && optional(row,'summaryPendingPositions',x=>nullable(x,count))
    && optional(row,'lastAttemptIssue',x=>nullable(x,text))));
  return {
    ...(value as PrivateAlertStatus),
    lastEvaluationMarketDate:(value as PrivateAlertStatus).lastEvaluationMarketDate ?? null,
    summaryLocalDate:(value as PrivateAlertStatus).summaryLocalDate ?? null,
    summaryConfirmedLocalDate:(value as PrivateAlertStatus).summaryConfirmedLocalDate ?? null,
    summaryConfirmedAt:(value as PrivateAlertStatus).summaryConfirmedAt ?? null,
    summaryPendingPositions:(value as PrivateAlertStatus).summaryPendingPositions ?? null,
    unavailableNoticeLocalDate:(value as PrivateAlertStatus).unavailableNoticeLocalDate ?? null,
  };
}
