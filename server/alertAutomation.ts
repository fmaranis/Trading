import fs from 'node:fs';
import path from 'path';
import { HistoricalMarketDataService } from '../src/investment/data/marketData/historicalMarketDataService';
import { MarketDataProviderRegistry } from '../src/investment/data/marketData/registry';
import { RealMarketDataProvider } from '../src/investment/data/marketData/providers/realMarketDataProvider';
import {
  assessCrossProviderEvidence,
  AssetUniverseScanner,
  CurrentOpportunityAlertEngine,
  EUR_PORTFOLIO_DISCOVERY_UNIVERSE,
  PortfolioCandidateGate,
  type CurrentOpportunityAlert
} from '../src/investment/decision';
import { firebaseAdminConfigured, firebaseAdminServices } from './firebaseAdmin';
import { notifyTelegramOpportunity, telegramNotificationConfigured, opportunityEventKey, type TelegramDeliveryReceipt } from './telegramNotifier';
import { runPortfolioManagementAlerts } from './portfolioManagementAlerts';

const STATE_DIR = path.join(process.cwd(), '.runtime');
const STATE_FILE = path.join(STATE_DIR, 'alertAutomationState.json');
const FIRESTORE_STATE_DOCUMENT = 'system/alertAutomation';
type NotifiedOpportunityLevel = 'GOOD_ENTRY' | 'HIGH_CONVICTION';

export interface AlertAutomationState {
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  lastRunLocalDate: string | null;
  lastMarketDate: string | null;
  lastError: string | null;
  lastAlerts: CurrentOpportunityAlert[];
  lastDecision: unknown | null;
  lastEvidenceState: string | null;
  lastNotificationAt: string | null;
  lastNotificationEventCount: number;
  lastNotificationEventKeys: string[];
  lastNotifiedActionableLevels: Record<string, NotifiedOpportunityLevel>;
  // Legacy global fields are scrubbed; account-specific evidence lives only under users/{uid}.
  lastPortfolioManagementAt: null;
  lastPortfolioManagementSummary: null;
}

const EMPTY_STATE: AlertAutomationState = {
  lastAttemptAt: null, lastSuccessAt: null, lastRunLocalDate: null, lastMarketDate: null, lastError: null,
  lastAlerts: [], lastDecision: null, lastEvidenceState: null, lastNotificationAt: null,
  lastNotificationEventCount: 0, lastNotificationEventKeys: [], lastNotifiedActionableLevels: {},
  lastPortfolioManagementAt: null, lastPortfolioManagementSummary: null
};

function normalizeState(parsed: any): AlertAutomationState {
  return {
    ...EMPTY_STATE,
    ...(parsed && typeof parsed === 'object' ? parsed : {}),
    lastAlerts: Array.isArray(parsed?.lastAlerts) ? parsed.lastAlerts : [],
    lastNotificationEventKeys: Array.isArray(parsed?.lastNotificationEventKeys) ? parsed.lastNotificationEventKeys : [],
    lastNotifiedActionableLevels: parsed?.lastNotifiedActionableLevels && typeof parsed.lastNotifiedActionableLevels === 'object'
      ? parsed.lastNotifiedActionableLevels
      : {},
    lastPortfolioManagementAt: null,
    lastPortfolioManagementSummary: null
  };
}

function persistentStateRequired(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.FIREBASE_AUTH_REQUIRED === 'true';
}

function loadLocalState(): AlertAutomationState {
  try {
    if (!fs.existsSync(STATE_FILE)) return { ...EMPTY_STATE };
    return normalizeState(JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')));
  } catch { return { ...EMPTY_STATE }; }
}

function saveLocalState(state: AlertAutomationState): void {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

async function loadState(): Promise<AlertAutomationState> {
  if (firebaseAdminConfigured()) {
    const { db } = firebaseAdminServices();
    const snapshot = await db.doc(FIRESTORE_STATE_DOCUMENT).get();
    return snapshot.exists ? normalizeState(snapshot.data()) : { ...EMPTY_STATE };
  }
  if (persistentStateRequired()) throw new Error('ALERT_STATE_PERSISTENCE_NOT_CONFIGURED');
  return loadLocalState();
}

async function saveState(state: AlertAutomationState): Promise<void> {
  if (firebaseAdminConfigured()) {
    const { db } = firebaseAdminServices();
    await db.doc(FIRESTORE_STATE_DOCUMENT).set({
      ...state,
      persistence: 'FIRESTORE',
      updatedAt: new Date().toISOString()
    });
    return;
  }
  if (persistentStateRequired()) throw new Error('ALERT_STATE_PERSISTENCE_NOT_CONFIGURED');
  saveLocalState(state);
}

function isoDate(d: Date): string { return d.toISOString().slice(0, 10); }
function liveDecisionHistoryStart(): string { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - 3); return isoDate(d); }
function baseUrl(): string {
  const configured = process.env.ALERT_INTERNAL_BASE_URL?.trim() || process.env.APP_URL?.trim();
  return configured ? configured.replace(/\/$/, '') : 'http://127.0.0.1:3000';
}
function isActionable(alert: CurrentOpportunityAlert | undefined): alert is CurrentOpportunityAlert & { level: NotifiedOpportunityLevel } {
  return alert?.level === 'HIGH_CONVICTION' || alert?.level === 'GOOD_ENTRY';
}
function levelRank(level: NotifiedOpportunityLevel | undefined): number {
  if (level === 'HIGH_CONVICTION') return 2;
  if (level === 'GOOD_ENTRY') return 1;
  return 0;
}
function uniqueActionable(current: CurrentOpportunityAlert[]): CurrentOpportunityAlert[] {
  const best = new Map<string, CurrentOpportunityAlert & { level: NotifiedOpportunityLevel }>();
  for (const alert of current.filter(isActionable)) {
    if (levelRank(alert.level) > levelRank(best.get(alert.assetId)?.level)) best.set(alert.assetId, alert);
  }
  return [...best.values()];
}
export function newOpportunityEvents(previousNotified: Record<string, NotifiedOpportunityLevel>, current: CurrentOpportunityAlert[]): CurrentOpportunityAlert[] {
  return uniqueActionable(current).filter(alert => isActionable(alert) && levelRank(alert.level) > levelRank(previousNotified[alert.assetId]));
}
export function nextNotifiedLevels(
  previous: Record<string, NotifiedOpportunityLevel>,
  current: CurrentOpportunityAlert[],
  deliveredEvents: CurrentOpportunityAlert[],
  confirmedNonActionable: ReadonlySet<string>
): Record<string, NotifiedOpportunityLevel> {
  const currentActionable = new Map(uniqueActionable(current).filter(isActionable).map(alert => [alert.assetId, alert.level]));
  const next: Record<string, NotifiedOpportunityLevel> = {};
  for (const [assetId, level] of Object.entries(previous)) {
    if (currentActionable.has(assetId) || !confirmedNonActionable.has(assetId)) next[assetId] = level;
  }
  for (const alert of deliveredEvents) if (isActionable(alert)) next[alert.assetId] = alert.level;
  return next;
}

// A Telegram acceptance proves only that one batch was accepted. Fallback
// includes only definite rejections or batches never attempted, not uncertain
// responses; unknown events remain pending until a later evaluation.
export async function deliverOpportunityEvents(
  events: CurrentOpportunityAlert[],
  telegram: ((rows: CurrentOpportunityAlert[]) => Promise<TelegramDeliveryReceipt>) | null,
  webhook: (rows: CurrentOpportunityAlert[]) => Promise<boolean>
): Promise<CurrentOpportunityAlert[]> {
  const unique = uniqueActionable(events);
  if (!unique.length) return [];
  const delivered = new Set<string>();
  let fallback = unique;
  if (telegram) {
    const receipt = await telegram(unique).catch((): TelegramDeliveryReceipt => ({
      deliveredKeys: [], retryableKeys: [], uncertainKeys: unique.map(opportunityEventKey)
    }));
    const keys = new Set(unique.map(opportunityEventKey));
    const uncertain = new Set(receipt.uncertainKeys);
    for (const key of receipt.deliveredKeys) if (keys.has(key) && !uncertain.has(key)) delivered.add(key);
    const retryable = new Set(receipt.retryableKeys);
    fallback = unique.filter(row => {
      const key = opportunityEventKey(row);
      return retryable.has(key) && !delivered.has(key) && !uncertain.has(key);
    });
  }
  if (fallback.length && await webhook(fallback).catch(() => false)) {
    for (const row of fallback) delivered.add(opportunityEventKey(row));
  }
  return unique.filter(row => delivered.has(opportunityEventKey(row)));
}

async function crossValidateEodhd(scan: Awaited<ReturnType<typeof AssetUniverseScanner.scan>>): Promise<any | null> {
  const statusResponse = await fetch(`${baseUrl()}/api/eodhd/status`);
  if (!statusResponse.ok) return null;
  const status: any = await statusResponse.json();
  if (!status.configured) return null;
  const response = await fetch(`${baseUrl()}/api/eodhd/cross-check`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assets: scan.selected.map(c => ({ ticker: c.asset.ticker, asOfDate: c.asOfDate, lastClose: c.lastClose })) })
  });
  return response.ok ? response.json() : null;
}

async function notifyWebhook(payload: unknown): Promise<boolean> {
  const url = process.env.ALERT_WEBHOOK_URL?.trim();
  if (!url) return false;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: controller.signal
    });
    return response.ok;
  } finally { clearTimeout(timeout); }
}

function madridClock(now = new Date()): { date: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now);
  const value = (type: string) => parts.find(p => p.type === type)?.value ?? '0';
  return { date: `${value('year')}-${value('month')}-${value('day')}`, hour: Number(value('hour')), minute: Number(value('minute')) };
}
function configuredRunTime(): { hour: number; minute: number } {
  const [h, m] = (process.env.ALERT_RUN_TIME_LOCAL || '22:30').split(':').map(Number);
  return { hour: Number.isFinite(h) ? Math.max(0, Math.min(23, h)) : 22, minute: Number.isFinite(m) ? Math.max(0, Math.min(59, m)) : 30 };
}

let opportunityRunInFlight: Promise<AlertAutomationState> | null = null;
export function runDailyOpportunityCheck(): Promise<AlertAutomationState> {
  // Coalesce scheduler and manual run-now within this process. This does not
  // claim cross-instance/distributed exactly-once delivery.
  if (!opportunityRunInFlight) {
    opportunityRunInFlight = runDailyOpportunityCheckOnce().finally(() => { opportunityRunInFlight = null; });
  }
  return opportunityRunInFlight;
}
async function runDailyOpportunityCheckOnce(): Promise<AlertAutomationState> {
  const state = await loadState();
  const localRunDate = madridClock().date;
  state.lastAttemptAt = new Date().toISOString();
  state.lastRunLocalDate = localRunDate;
  state.lastError = null;
  await saveState(state);
  let privateInput: Parameters<typeof runPortfolioManagementAlerts>[0] = { scan: null, marketDate: null, defaultCashBenchmarkAnnualPct: 2.5 };
  try {
    const registry = new MarketDataProviderRegistry();
    registry.register(new RealMarketDataProvider(`${baseUrl()}/api/market-data/history`));
    registry.setDefaultProvider('yahoo_finance');
    HistoricalMarketDataService.setRegistry(registry);

    const scan = await AssetUniverseScanner.scan(EUR_PORTFOLIO_DISCOVERY_UNIVERSE, liveDecisionHistoryStart(), isoDate(new Date()), {
      forceRefresh: true, concurrency: 3, maxSelected: 12, minimumBars: 252, maxDataAgeDays: 7
    });
    // A provider outage is not a successful evaluation with zero opportunities.
    // Preserve the last successful evidence and confirmed-event history in the
    // existing failure path; never evaluate private positions on a fabricated
    // date. Any private unavailability notice is explicitly undated.
    const today = isoDate(new Date());
    const validMarketDate = (date: string | null): date is string => typeof date === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today
      && Number.isFinite(Date.parse(date)) && isoDate(new Date(date)) === date;
    const acceptedCandidates = scan.candidates.filter(c => c.status === 'ACCEPTED' && validMarketDate(c.asOfDate));
    const marketDate = acceptedCandidates.map(c => c.asOfDate!).sort().at(-1);
    if (!marketDate) throw new Error('ALERT_MARKET_EVIDENCE_UNAVAILABLE');
    const rawCashBenchmark = process.env.ALERT_CASH_BENCHMARK_PCT?.trim();
    const configuredCashBenchmark = rawCashBenchmark ? Number(rawCashBenchmark) : NaN;
    const cashBenchmarkAnnualPct = Number.isFinite(configuredCashBenchmark)
      ? Math.min(50, Math.max(0, configuredCashBenchmark)) : 2.5;
    // Retain the same verified scan and market date before the public
    // opportunities branch. Its later failure must not discard the private
    // portfolio's independent evaluation attempt.
    privateInput = { scan, marketDate, defaultCashBenchmarkAnnualPct: cashBenchmarkAnnualPct };
    const gate = PortfolioCandidateGate.apply(scan, cashBenchmarkAnnualPct, 12);
    const alerts = CurrentOpportunityAlertEngine.evaluate(gate.scan, cashBenchmarkAnnualPct);
    // Absence from the evaluated surface is not a confirmed end to an
    // episode: a provider failure, missing consensus or shortlist exclusion
    // can temporarily hide the same opportunity. Only explicit evaluated
    // non-actionability with accepted market evidence resets its receipt.
    const acceptedIds = new Set(acceptedCandidates.map(c => c.asset.assetId));
    const evaluatedNonActionableReasons = new Set([
      'DOES_NOT_BEAT_CASH', 'STRUCTURAL_DOWNTREND', 'CONSENSUS_WATCH',
      'CONSENSUS_AVOID', 'ENTRY_TIMING_WAIT'
    ]);
    const confirmedNonActionable = new Set([
      ...gate.entries.filter(entry => entry.status === 'REJECTED' && evaluatedNonActionableReasons.has(entry.reason)).map(entry => entry.assetId),
      ...alerts.filter(alert => alert.level === 'VALID_ENTRY').map(alert => alert.assetId)
    ].filter(assetId => acceptedIds.has(assetId)));
    const actionable = uniqueActionable(alerts);
    const firstRealTelegramDelivery = telegramNotificationConfigured() && state.lastNotificationAt === null;
    const events = firstRealTelegramDelivery ? actionable : newOpportunityEvents(state.lastNotifiedActionableLevels, alerts);

    const eodhd = await crossValidateEodhd(gate.scan).catch(() => null);
    const evidence = eodhd ? assessCrossProviderEvidence({
      primaryProvider: 'Yahoo Finance', secondaryProvider: 'EODHD', requested: eodhd.requested,
      checked: eodhd.checked, matched: eodhd.matched, divergent: eodhd.divergent,
      summaryState: eodhd.summaryState, checkedAt: eodhd.checkedAt
    }) : null;


    let deliveredEvents: CurrentOpportunityAlert[] = [];
    if (events.length > 0) {
      const evidenceState = evidence?.state ?? 'PRIMARY_ONLY';
      deliveredEvents = await deliverOpportunityEvents(
        events,
        telegramNotificationConfigured() ? rows => notifyTelegramOpportunity({ marketDate, events: rows, evidenceState }) : null,
        rows => notifyWebhook({
          source: 'Custodia', kind: 'CURRENT_ENTRY_OPPORTUNITY_EVENTS', generatedAt: new Date().toISOString(),
          marketDate, cashBenchmarkAnnualPct,
          executionAuthority: 'NONE_INFORMATIONAL_SIGNAL',
          evidence: evidence ? { state: evidence.state, summary: evidence.summary } : { state: 'PRIMARY_ONLY' },
          eventRule: 'NEW_GOOD_ENTRY_OR_ESCALATION_TO_HIGH_CONVICTION',
          events: rows,
          highConviction: rows.filter(alert => alert.level === 'HIGH_CONVICTION'),
          goodEntries: rows.filter(alert => alert.level === 'GOOD_ENTRY'),
          currentActionableCount: actionable.length
        })
      );
    }
    const notificationSent = deliveredEvents.length > 0;

    const next: AlertAutomationState = {
      lastAttemptAt: state.lastAttemptAt, lastSuccessAt: new Date().toISOString(), lastRunLocalDate: localRunDate,
      lastMarketDate: marketDate, lastError: null, lastAlerts: alerts, lastDecision: null,
      lastEvidenceState: evidence?.state ?? 'PRIMARY_ONLY',
      lastNotificationAt: notificationSent ? new Date().toISOString() : state.lastNotificationAt,
      lastNotificationEventCount: deliveredEvents.length,
      lastNotificationEventKeys: deliveredEvents.map(opportunityEventKey),
      lastNotifiedActionableLevels: nextNotifiedLevels(state.lastNotifiedActionableLevels, alerts, deliveredEvents, confirmedNonActionable),
      lastPortfolioManagementAt: null,
      lastPortfolioManagementSummary: null
    };
    // Persist market delivery before evaluating private account health, which
    // is a separate protected informational stream. A process crash between
    // transport acceptance and persistence is still not exactly-once.
    await saveState(next);
    return next;
  } catch (error: any) {
    const failed = { ...state, lastRunLocalDate: localRunDate, lastError: error?.message || String(error) };
    await saveState(failed);
    throw error;
  } finally {
    // One protected portfolio attempt per started market run, even if an
    // opportunities evaluation or its persistence fails after a valid scan.
    // Without verified market evidence pass nulls: private notices must not
    // fabricate a date or inspect holdings on a total market failure. The
    // existing UID, account, channel and receipt checks remain authoritative.
    await runPortfolioManagementAlerts(privateInput).catch(() => undefined);
  }
}

export async function getAlertAutomationStatus() {
  const webhookConfigured = Boolean(process.env.ALERT_WEBHOOK_URL?.trim());
  const telegramConfigured = telegramNotificationConfigured();
  const state = await loadState();
  const actionable = uniqueActionable(state.lastAlerts);
  const firstRealTelegramDelivery = telegramConfigured && state.lastNotificationAt === null;
  const pendingEvents = firstRealTelegramDelivery ? actionable : newOpportunityEvents(state.lastNotifiedActionableLevels, state.lastAlerts);
  return {
    enabled: process.env.ALERT_AUTOMATION_ENABLED === 'true',
    timezone: 'Europe/Madrid', runTimeLocal: process.env.ALERT_RUN_TIME_LOCAL || '22:30',
    webhookConfigured,
    telegramConfigured,
    notificationChannelConfigured: telegramConfigured || webhookConfigured,
    persistence: firebaseAdminConfigured() ? 'FIRESTORE' : persistentStateRequired() ? 'UNAVAILABLE' : 'LOCAL_DEV',
    actionableAlertCount: actionable.length,
    pendingNotificationEventCount: pendingEvents.length,
    pendingNotificationEventKeys: pendingEvents.map(alert => `${alert.assetId}:${alert.level}`),
    state
  };
}

export function startDailyAlertScheduler(): NodeJS.Timeout | null {
  if (process.env.ALERT_AUTOMATION_ENABLED !== 'true') return null;
  let running = false;
  const tick = async () => {
    if (running) return;
    const clock = madridClock();
    const target = configuredRunTime();
    let state: AlertAutomationState;
    try { state = await loadState(); }
    catch (err) { console.error('[Custodia] alert state persistence unavailable:', err); return; }
    const reached = clock.hour > target.hour || (clock.hour === target.hour && clock.minute >= target.minute);
    if (!reached || state.lastRunLocalDate === clock.date) return;
    running = true;
    try { await runDailyOpportunityCheck(); }
    catch (err) { console.error('[Custodia] daily alert automation failed:', err); }
    finally { running = false; }
  };
  void tick();
  return setInterval(() => void tick(), 15 * 60 * 1000);
}
