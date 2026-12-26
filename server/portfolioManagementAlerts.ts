import type { AssetUniverseScanResult } from '../src/investment/decision/assetUniverseScanner';
import {
  PortfolioPositionHealthService,
  type PortfolioPositionHealthResult
} from '../src/investment/decision/portfolioPositionHealth';
import { applyStrategicCoreShortTermProtection } from '../src/investment/decision/strategicCorePolicy';
import { PortfolioCandidateGate } from '../src/investment/decision/portfolioCandidateGate';
import { migrateUserPortfolioState, type UserPortfolioState } from '../src/investment/decision/userPortfolio';
import type { PortfolioExecutionHistoryEntry } from '../src/investment/decision/portfolioExecutionHistory';
import type { TrackedTaxLot } from '../src/investment/decision/spanishTaxModel';
import { firebaseAdminConfigured, firebaseAdminServices } from './firebaseAdmin';
import { notifyTelegramPortfolioManagement, telegramNotificationConfigured, managementEventKey, type ManagementEvent, type TelegramDeliveryReceipt } from './telegramNotifier';

type ManagementAction = 'ADD' | 'WATCH' | 'REDUCE' | 'EXIT';

interface PortfolioAlertState {
  lastDeliveredActions: Record<string, ManagementAction>;
  lastNotificationAt: string | null;
  lastMarketDate: string | null;
  lastError: string | null;
  updatedAt: string | null;
}

export interface PortfolioManagementAlertSummary {
  configured: boolean;
  evaluated: boolean;
  evaluatedPositions: number;
  pendingEventCount: number;
  rotationStatus: string | null;
  notificationSent: boolean;
  error: string | null;
}

const EMPTY_ALERT_STATE: PortfolioAlertState = {
  lastDeliveredActions: {},
  lastNotificationAt: null,
  lastMarketDate: null,
  lastError: null,
  updatedAt: null
};

function parseStoredJson<T>(values: Record<string, unknown>, key: string, fallback: T): T {
  const raw = values[key];
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export function resolvePortfolioAlertUid(): string | null {
  const explicit = process.env.ALERT_PORTFOLIO_UID?.trim();
  if (explicit) return explicit;
  const bootstrapUids = (process.env.FIREBASE_BOOTSTRAP_ADMIN_UIDS ?? '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);
  return bootstrapUids.length === 1 ? bootstrapUids[0] : null;
}

function normalizeExecutionHistory(raw: unknown): PortfolioExecutionHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry: any) => entry && typeof entry === 'object' && typeof entry.id === 'string' && typeof entry.appliedAt === 'string') as PortfolioExecutionHistoryEntry[];
}

function normalizeTaxLots(raw: unknown): Record<string, TrackedTaxLot[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, TrackedTaxLot[]> = {};
  for (const [ticker, lots] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(lots)) continue;
    const normalized = lots
      .map((lot: any) => ({
        shares: Math.max(0, Number(lot?.shares) || 0),
        acquisitionDate: String(lot?.acquisitionDate ?? ''),
        acquisitionCostEur: Math.max(0, Number(lot?.acquisitionCostEur) || 0)
      }))
      .filter(lot => lot.shares > 0 && /^\d{4}-\d{2}-\d{2}$/.test(lot.acquisitionDate));
    if (normalized.length) result[ticker.trim().toUpperCase()] = normalized;
  }
  return result;
}

function parseCashBenchmark(values: Record<string, unknown>, fallback: number): number {
  const raw = values['custodia_cash_benchmark_annual_pct_v1'];
  if (typeof raw !== 'string') return fallback;
  let parsed: unknown = raw;
  try { parsed = JSON.parse(raw); } catch { /* localStorage may contain a plain number string */ }
  const value = Number(parsed);
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : fallback;
}

function candidateFor(scan: AssetUniverseScanResult, key: string) {
  const normalized = key.toUpperCase();
  return scan.candidates.find(candidate =>
    candidate.asset.assetId === key
    || candidate.asset.ticker.toUpperCase() === normalized
    || candidate.asset.isin?.toUpperCase() === normalized
  );
}

function rebuildByKey(result: PortfolioPositionHealthResult): void {
  const byKey: PortfolioPositionHealthResult['byKey'] = {};
  for (const position of result.positions) {
    byKey[position.key] = position;
    byKey[position.tickerOrIsin.toUpperCase()] = position;
  }
  result.byKey = byKey;
}

function applyStrategicCoreAlertProtection(result: PortfolioPositionHealthResult, scan: AssetUniverseScanResult): void {
  result.positions = result.positions.map(position => {
    const candidate = candidateFor(scan, position.key) ?? candidateFor(scan, position.tickerOrIsin);
    return applyStrategicCoreShortTermProtection(candidate?.asset.assetId ?? null, position);
  });
  rebuildByKey(result);
}

async function evaluateWithPrivateContext(input: {
  portfolio: UserPortfolioState;
  scan: AssetUniverseScanResult;
  cashBenchmarkAnnualPct: number;
  executionHistory: PortfolioExecutionHistoryEntry[];
  taxLots: Record<string, TrackedTaxLot[]>;
}): Promise<PortfolioPositionHealthResult> {
  // Identical health service and classification used by interactive Custodia.
  // Inject the authenticated user's lots/history once rather than recomputing
  // positions with a second implementation (which lost listed-equity identity).
  const gatedScan = PortfolioCandidateGate.apply(input.scan, input.cashBenchmarkAnnualPct, 12).scan;
  const result = await PortfolioPositionHealthService.evaluate(input.portfolio, gatedScan, input.cashBenchmarkAnnualPct, {
    executionHistory: input.executionHistory,
    taxLotsByTicker: input.taxLots
  });
  applyStrategicCoreAlertProtection(result, input.scan);
  return result;
}

function isManagementAction(action: string): action is ManagementAction {
  return action === 'ADD' || action === 'WATCH' || action === 'REDUCE' || action === 'EXIT';
}

type ManagementPosition = Pick<PortfolioPositionHealthResult['positions'][number],
  'key' | 'label' | 'tickerOrIsin' | 'action' | 'reason' | 'suggestedReductionPct'>;

export function planManagementEvents(positions: ManagementPosition[], previous: Record<string, ManagementAction>) {
  const events = new Map<string, ManagementEvent>();
  for (const position of positions) {
    if (!isManagementAction(position.action)) continue;
    const key = position.key || position.tickerOrIsin.toUpperCase();
    if (!key) throw new Error('PORTFOLIO_ALERT_POSITION_IDENTITY_MISSING');
    const before = events.get(key);
    if (before && before.action !== position.action) throw new Error('PORTFOLIO_ALERT_POSITION_ACTION_CONFLICT');
    if (!before) events.set(key, {
      key, label: position.label, tickerOrIsin: position.tickerOrIsin, action: position.action,
      reason: position.reason, suggestedReductionPct: position.suggestedReductionPct
    });
  }
  const currentActions = Object.fromEntries([...events].map(([key, event]) => [key, event.action]));
  const actionEvents = [...events.values()].filter(event => previous[event.key] !== event.action);
  return { currentActions, actionEvents };
}

export function nextManagementActions(previous: Record<string, ManagementAction>,
  current: Record<string, ManagementAction>, actionEvents: ManagementEvent[], receipt: TelegramDeliveryReceipt
): Record<string, ManagementAction> {
  const retained = new Map<string, ManagementAction>();
  for (const [key, action] of Object.entries(previous)) {
    if (current[key] === action) retained.set(key, action);
  }
  const confirmed = new Set(receipt.deliveredKeys);
  const uncertain = new Set(receipt.uncertainKeys);
  for (const event of actionEvents) {
    const key = managementEventKey(event);
    if (confirmed.has(key) && !uncertain.has(key) && current[event.key] === event.action) retained.set(event.key, event.action);
  }
  return Object.fromEntries(retained);
}

function normalizeAlertState(raw: unknown): PortfolioAlertState {
  const value: any = raw && typeof raw === 'object' ? raw : {};
  const actions: Record<string, ManagementAction> = {};
  if (value.lastDeliveredActions && typeof value.lastDeliveredActions === 'object') {
    for (const [key, action] of Object.entries(value.lastDeliveredActions)) {
      if (typeof action === 'string' && isManagementAction(action)) actions[key] = action;
    }
  }
  return {
    ...EMPTY_ALERT_STATE,
    lastDeliveredActions: actions,
    lastNotificationAt: typeof value.lastNotificationAt === 'string' ? value.lastNotificationAt : null,
    lastMarketDate: typeof value.lastMarketDate === 'string' ? value.lastMarketDate : null,
    lastError: typeof value.lastError === 'string' ? value.lastError : null,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null
  };
}

export async function runPortfolioManagementAlerts(input: {
  scan: AssetUniverseScanResult;
  marketDate: string;
  defaultCashBenchmarkAnnualPct: number;
}): Promise<PortfolioManagementAlertSummary> {
  const uid = resolvePortfolioAlertUid();
  if (!uid || !firebaseAdminConfigured() || !telegramNotificationConfigured()) {
    return { configured: false, evaluated: false, evaluatedPositions: 0, pendingEventCount: 0, rotationStatus: null, notificationSent: false, error: uid ? null : 'PORTFOLIO_ALERT_UID_NOT_CONFIGURED' };
  }

  const { auth, db } = firebaseAdminServices();
  const stateRef = db.doc(`users/${uid}/private/portfolioAlertAutomation`);
  async function recordUnavailable(reason: string): Promise<PortfolioManagementAlertSummary> {
    await stateRef.set({ lastError: reason, updatedAt: new Date().toISOString(), lastMarketDate: input.marketDate }, { merge: true }).catch(() => undefined);
    return { configured: true, evaluated: false, evaluatedPositions: 0, pendingEventCount: 0, rotationStatus: null, notificationSent: false, error: reason };
  }
  try {
    const user = await auth.getUser(uid);
    const active = !user.disabled && (user.customClaims?.accessGranted === true || user.customClaims?.isAdmin === true);
    if (!active) return { configured: true, evaluated: false, evaluatedPositions: 0, pendingEventCount: 0, rotationStatus: null, notificationSent: false, error: 'PORTFOLIO_ALERT_ACCOUNT_NOT_ACTIVE' };

    const privateSnapshot = await db.doc(`users/${uid}/private/state`).get();
    if (!privateSnapshot.exists) return recordUnavailable('PORTFOLIO_PRIVATE_STATE_NOT_FOUND');
    const values = (privateSnapshot.data()?.values ?? {}) as Record<string, unknown>;
    const rawPortfolio = parseStoredJson<any>(values, 'custodia_user_portfolio_v1', null);
    if (!rawPortfolio) return recordUnavailable('PORTFOLIO_STATE_NOT_FOUND');

    const portfolio = migrateUserPortfolioState(rawPortfolio);
    const executionHistory = normalizeExecutionHistory(parseStoredJson<unknown>(values, 'custodia_portfolio_execution_history_v1', []));
    const taxLots = normalizeTaxLots(parseStoredJson<unknown>(values, 'custodia_spanish_tax_lots_v1', {}));
    const cashBenchmarkAnnualPct = parseCashBenchmark(values, input.defaultCashBenchmarkAnnualPct);
    const health = await evaluateWithPrivateContext({ portfolio, scan: input.scan, cashBenchmarkAnnualPct, executionHistory, taxLots });

    const previousSnapshot = await stateRef.get();
    const previous = normalizeAlertState(previousSnapshot.exists ? previousSnapshot.data() : null);
    const { currentActions, actionEvents } = planManagementEvents(health.positions, previous.lastDeliveredActions);
    const pendingEventCount = actionEvents.length;
    const receipt: TelegramDeliveryReceipt = pendingEventCount > 0
      ? await notifyTelegramPortfolioManagement({ marketDate: input.marketDate, actionEvents }).catch(() => ({
          deliveredKeys: [], retryableKeys: [], uncertainKeys: actionEvents.map(managementEventKey)
        }))
      : { deliveredKeys: [], retryableKeys: [], uncertainKeys: [] };
    const deliveredActions = nextManagementActions(previous.lastDeliveredActions, currentActions, actionEvents, receipt);
    const deliveredCount = actionEvents.filter(event => deliveredActions[event.key] === event.action).length;
    const notificationSent = pendingEventCount > 0 && deliveredCount === pendingEventCount;
    const now = new Date().toISOString();
    await stateRef.set({
      lastDeliveredActions: deliveredActions,
      lastNotificationAt: deliveredCount > 0 ? now : previous.lastNotificationAt,
      lastMarketDate: input.marketDate,
      lastEvaluationMarketDate: input.marketDate,
      lastError: null,
      updatedAt: now,
      lastEvaluationAt: now,
      lastEvaluatedPositionCount: health.positions.length,
      lastPendingEventCount: pendingEventCount,
      lastConfirmedEventCount: deliveredCount,
      lastNotificationFailed: deliveredCount < pendingEventCount,
      lastRotationStatus: null
    }, { merge: false });

    return {
      configured: true,
      evaluated: true,
      evaluatedPositions: health.positions.length,
      pendingEventCount,
      rotationStatus: null,
      notificationSent,
      error: null
    };
  } catch {
    return recordUnavailable('PORTFOLIO_ALERT_EVALUATION_FAILED');
  }
}
