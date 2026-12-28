import type { AssetUniverseScanResult } from '../src/investment/decision/assetUniverseScanner';
import {
  PortfolioPositionHealthService,
  resolveFundScanCandidate,
  type PortfolioPositionHealthResult
} from '../src/investment/decision/portfolioPositionHealth';
import { applyStrategicCoreShortTermProtection } from '../src/investment/decision/strategicCorePolicy';
import { PortfolioCandidateGate } from '../src/investment/decision/portfolioCandidateGate';
import { migrateUserPortfolioState, type UserPortfolioState } from '../src/investment/decision/userPortfolio';
import type { PortfolioExecutionHistoryEntry } from '../src/investment/decision/portfolioExecutionHistory';
import type { TrackedTaxLot } from '../src/investment/decision/spanishTaxModel';
import { portfolioAlertEvidenceDate } from './portfolioAlertEvidenceDate';
import { firebaseAdminConfigured, firebaseAdminServices } from './firebaseAdmin';
import { notifyTelegramPortfolioManagement, notifyTelegramPortfolioDaily, telegramPrivatePortfolioConfigured, portfolioDailyRowKey, managementEventKey, alertAssetIdentity, type PortfolioDailyRow, type ManagementEvent, type TelegramDeliveryReceipt } from './telegramNotifier';

type ManagementAction = 'ADD' | 'WATCH' | 'REDUCE' | 'EXIT';

interface PortfolioAlertState {
  lastDeliveredActions: Record<string, ManagementAction>;
  lastDeliveredIdentifiers: Record<string, string>;
  lastNotificationAt: string | null;
  lastMarketDate: string | null;
  lastError: string | null;
  updatedAt: string | null;
  summaryLocalDate: string | null;
  summaryDeliveredKeys: string[];
  lastCompletedSummaryLocalDate: string | null;
  lastSummaryConfirmedAt: string | null;
  lastUnavailableNoticeLocalDate: string | null;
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
  lastDeliveredIdentifiers: {},
  lastNotificationAt: null,
  lastMarketDate: null,
  lastError: null,
  updatedAt: null,
  summaryLocalDate: null, summaryDeliveredKeys: [], lastCompletedSummaryLocalDate: null,
  lastSummaryConfirmedAt: null, lastUnavailableNoticeLocalDate: null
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

export function applyStrategicCoreAlertProtection(result: PortfolioPositionHealthResult, scan: AssetUniverseScanResult, portfolio: UserPortfolioState): void {
  result.positions = result.positions.map(position => {
    const fund = (portfolio.funds ?? []).find(f => f.id === position.key
      && f.isin.trim().toUpperCase() === position.tickerOrIsin.trim().toUpperCase());
    const candidate = fund
      ? resolveFundScanCandidate(scan, fund.id, fund.isin).candidate
      : candidateFor(scan, position.key) ?? candidateFor(scan, position.tickerOrIsin);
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
  applyStrategicCoreAlertProtection(result, input.scan, input.portfolio);
  return result;
}

function isManagementAction(action: string): action is ManagementAction {
  return action === 'ADD' || action === 'WATCH' || action === 'REDUCE' || action === 'EXIT';
}

type ManagementPosition = Pick<PortfolioPositionHealthResult['positions'][number],
  'key' | 'label' | 'tickerOrIsin' | 'action' | 'reason' | 'suggestedReductionPct'> & { historicalLabelDate?: string | null };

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
      reason: position.reason, suggestedReductionPct: position.suggestedReductionPct, historicalLabelDate: position.historicalLabelDate ?? null
    });
  }
  const currentActions = Object.fromEntries([...events].map(([key, event]) => [key, event.action]));
  const actionEvents = [...events.values()].filter(event => previous[event.key] !== event.action);
  const unavailableKeys = new Set(positions.filter(position => position.action === 'DATA_MISSING').map(position => position.key || position.tickerOrIsin.toUpperCase()));
  return { currentActions, actionEvents, unavailableKeys };
}

export function nextManagementActions(previous: Record<string, ManagementAction>,
  current: Record<string, ManagementAction>, actionEvents: ManagementEvent[], receipt: TelegramDeliveryReceipt, unavailableKeys: ReadonlySet<string> = new Set()
): Record<string, ManagementAction> {
  const retained = new Map<string, ManagementAction>();
  for (const [key, action] of Object.entries(previous)) {
    if (current[key] === action || unavailableKeys.has(key)) retained.set(key, action);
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
  const identifiers = Object.fromEntries(Object.entries(value.lastDeliveredIdentifiers && typeof value.lastDeliveredIdentifiers === 'object' ? value.lastDeliveredIdentifiers : {}).filter(([key, ident]) => Object.hasOwn(actions,key) && typeof ident === 'string' && ident.trim()).map(([key,ident]) => [key,alertAssetIdentity(ident as string)]));
  return {
    ...EMPTY_ALERT_STATE,
    lastDeliveredActions: actions,
    lastDeliveredIdentifiers: identifiers,
    lastNotificationAt: typeof value.lastNotificationAt === 'string' ? value.lastNotificationAt : null,
    lastMarketDate: typeof value.lastMarketDate === 'string' ? value.lastMarketDate : null,
    lastError: typeof value.lastError === 'string' ? value.lastError : null,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null,
    summaryLocalDate: typeof value.summaryLocalDate === 'string' ? value.summaryLocalDate : null,
    summaryDeliveredKeys: Array.isArray(value.summaryDeliveredKeys) ? value.summaryDeliveredKeys.filter((key: unknown) => typeof key === 'string') : [],
    lastCompletedSummaryLocalDate: typeof value.lastCompletedSummaryLocalDate === 'string' ? value.lastCompletedSummaryLocalDate : null,
    lastSummaryConfirmedAt: typeof value.lastSummaryConfirmedAt === 'string' ? value.lastSummaryConfirmedAt : null,
    lastUnavailableNoticeLocalDate: typeof value.lastUnavailableNoticeLocalDate === 'string' ? value.lastUnavailableNoticeLocalDate : null
  };
}

// A daily row's exact action is needed while assembling the first summary.
// Once complete, its instrument identity proves that position was already included
// that day, even if a later evaluation changes its action.
function dailyRowIdentity(key: string): string | null {
  try {
    const row: unknown = JSON.parse(key);
    if (!Array.isArray(row) || row.length !== 3 || typeof row[0] !== 'string'
      || typeof row[1] !== 'string' || typeof row[2] !== 'string'
      || !(isManagementAction(row[2]) || ['HOLD','DATA_MISSING','EMPTY'].includes(row[2]))) return null;
    return JSON.stringify([row[0], row[1]]);
  } catch { return null; }
}

const noReceipt = (): TelegramDeliveryReceipt => ({ deliveredKeys: [], retryableKeys: [], uncertainKeys: [] });

function localDate(now: Date): string {
  const values = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(name => values.find(part => part.type === name)?.value).join('-');
}

export function portfolioDailyRows(positions: ManagementPosition[]): PortfolioDailyRow[] {
  const rows = new Map<string, PortfolioDailyRow>();
  for (const position of positions) {
    const key = position.key || position.tickerOrIsin.toUpperCase();
    if (!key || !(isManagementAction(position.action) || position.action === 'HOLD' || position.action === 'DATA_MISSING')) throw new Error('PORTFOLIO_DAILY_IDENTITY_OR_ACTION_INVALID');
    const before = rows.get(key);
    if(before) throw new Error('PORTFOLIO_DAILY_ACTION_CONFLICT');
    if(!before) rows.set(key, {key,label:position.label,tickerOrIsin:position.tickerOrIsin,action:position.action,reason:position.reason,suggestedReductionPct:position.suggestedReductionPct,historicalLabelDate:position.historicalLabelDate??null});
  }
  return rows.size ? [...rows.values()] : [{key:'EMPTY',label:'',tickerOrIsin:'',action:'EMPTY',reason:'',suggestedReductionPct:null}];
}

type PortfolioAlertDependencies = {
  resolveUid: typeof resolvePortfolioAlertUid; firebaseConfigured: typeof firebaseAdminConfigured;
  firebaseServices: typeof firebaseAdminServices; privateTelegramConfigured: typeof telegramPrivatePortfolioConfigured;
  evaluate: typeof evaluateWithPrivateContext; notifyDaily: typeof notifyTelegramPortfolioDaily;
  notifyManagement: typeof notifyTelegramPortfolioManagement; now: () => Date;
};
const productionDependencies: PortfolioAlertDependencies = {
  resolveUid:resolvePortfolioAlertUid, firebaseConfigured:firebaseAdminConfigured, firebaseServices:firebaseAdminServices,
  privateTelegramConfigured:telegramPrivatePortfolioConfigured, evaluate:evaluateWithPrivateContext,
  notifyDaily:notifyTelegramPortfolioDaily, notifyManagement:notifyTelegramPortfolioManagement, now:()=>new Date()
};

export async function runPortfolioManagementAlerts(input: {
  scan: AssetUniverseScanResult | null;
  marketDate: string | null;
  defaultCashBenchmarkAnnualPct: number;
}, deps: PortfolioAlertDependencies = productionDependencies): Promise<PortfolioManagementAlertSummary> {
  const uid = deps.resolveUid();
  if (!uid || !deps.firebaseConfigured() || !deps.privateTelegramConfigured()) {
    return { configured: false, evaluated: false, evaluatedPositions: 0, pendingEventCount: 0, rotationStatus: null, notificationSent: false, error: !uid ? 'PORTFOLIO_ALERT_UID_NOT_CONFIGURED' : !deps.firebaseConfigured() ? 'PORTFOLIO_ALERT_PERSISTENCE_UNAVAILABLE' : 'PORTFOLIO_ALERT_PRIVATE_CHANNEL_UNAVAILABLE' };
  }

  const { auth, db } = deps.firebaseServices();
  const day = localDate(deps.now());
  let authenticated = false;
  let deliveryMayHaveBeenAttempted = false;
  const stateRef = db.doc(`users/${uid}/private/portfolioAlertAutomation`);
  async function recordUnavailable(reason: string, sendNotice = true): Promise<PortfolioManagementAlertSummary> {
    // Never send even the generic private error to an unverified/disabled account.
    let unavailableNoticeConfirmed = false;
    if (authenticated && sendNotice) {
      try {
        const previousSnapshot = await stateRef.get();
        const previous = normalizeAlertState(previousSnapshot.exists ? previousSnapshot.data() : null);
        if (previous.lastUnavailableNoticeLocalDate !== day) {
          const row: PortfolioDailyRow = {key:'UNAVAILABLE',label:'',tickerOrIsin:'',action:'UNAVAILABLE',reason:'',suggestedReductionPct:null};
          const receipt = await deps.notifyDaily({localDate:day,marketDate:input.marketDate ?? 'No acreditada',rows:[row],totalPositions:0});
          const key = portfolioDailyRowKey(row);
          unavailableNoticeConfirmed = receipt.deliveredKeys.includes(key) && !receipt.uncertainKeys.includes(key);
        }
      } catch { /* report only recorded evaluation error; no external fallback */ }
    }
    if(authenticated) await stateRef.set({ lastError: reason, updatedAt: deps.now().toISOString(), lastMarketDate: input.marketDate,
      ...(unavailableNoticeConfirmed ? {lastUnavailableNoticeLocalDate:day} : {}) }, { merge: true }).catch(() => undefined);
    return { configured: true, evaluated: false, evaluatedPositions: 0, pendingEventCount: 0, rotationStatus: null, notificationSent: false, error: reason };
  }
  try {
    const user = await auth.getUser(uid);
    const active = !user.disabled && (user.customClaims?.accessGranted === true || user.customClaims?.isAdmin === true);
    if (!active) return { configured: true, evaluated: false, evaluatedPositions: 0, pendingEventCount: 0, rotationStatus: null, notificationSent: false, error: 'PORTFOLIO_ALERT_ACCOUNT_NOT_ACTIVE' };

    authenticated = true;
    if (!input.scan || !input.marketDate) return recordUnavailable('PORTFOLIO_MARKET_EVIDENCE_UNAVAILABLE');
    const privateSnapshot = await db.doc(`users/${uid}/private/state`).get();
    if (!privateSnapshot.exists) return recordUnavailable('PORTFOLIO_PRIVATE_STATE_NOT_FOUND');
    const values = (privateSnapshot.data()?.values ?? {}) as Record<string, unknown>;
    const rawPortfolio = parseStoredJson<any>(values, 'custodia_user_portfolio_v1', null);
    if (!rawPortfolio) return recordUnavailable('PORTFOLIO_STATE_NOT_FOUND');
    // A legacy migration can append the built-in historical baseline. The
    // notification backend must never infer a person's real holdings from it.
    if (!Number.isSafeInteger(rawPortfolio.portfolioDataVersion) || rawPortfolio.portfolioDataVersion < 2
      || !Array.isArray(rawPortfolio.holdings) || !Array.isArray(rawPortfolio.funds)
      || rawPortfolio.funds.some((fund: any) => typeof fund?.id !== 'string' || !fund.id.trim())) {
      return recordUnavailable('PORTFOLIO_STATE_NEEDS_SYNC');
    }
    const portfolio = migrateUserPortfolioState(rawPortfolio);
    if (portfolio.holdings.length !== rawPortfolio.holdings.length || (portfolio.funds?.length ?? 0) !== rawPortfolio.funds.length) {
      return recordUnavailable('PORTFOLIO_STATE_INVALID');
    }
    const executionHistory = normalizeExecutionHistory(parseStoredJson<unknown>(values, 'custodia_portfolio_execution_history_v1', []));
    const taxLots = normalizeTaxLots(parseStoredJson<unknown>(values, 'custodia_spanish_tax_lots_v1', {}));
    const cashBenchmarkAnnualPct = parseCashBenchmark(values, input.defaultCashBenchmarkAnnualPct);
    const health = await deps.evaluate({ portfolio, scan: input.scan, cashBenchmarkAnnualPct, executionHistory, taxLots });
    const expectedEntries: [string,string][] = [
      ...portfolio.holdings.map(h => [h.ticker.toUpperCase(), alertAssetIdentity(h.ticker)] as [string,string]),
      ...(portfolio.funds ?? []).map(fund => [fund.id, alertAssetIdentity(fund.isin)] as [string,string])
    ];
    const expectedIdentities = new Map(expectedEntries);
    const actualKeys = new Set(health.positions.map(position => position.key));
    if (expectedEntries.length !== health.positions.length || actualKeys.size !== expectedEntries.length
      || expectedIdentities.size !== expectedEntries.length || health.positions.some(position =>
        !expectedIdentities.has(position.key) || expectedIdentities.get(position.key) !== alertAssetIdentity(position.tickerOrIsin)
        || (!alertAssetIdentity(position.tickerOrIsin) && isManagementAction(position.action)))) {
      return recordUnavailable('PORTFOLIO_HEALTH_COVERAGE_INCOMPLETE');
    }

    const previousSnapshot = await stateRef.get();
    const previous = normalizeAlertState(previousSnapshot.exists ? previousSnapshot.data() : null);
    // A fund record keeps its ID when its ISIN changes. A receipt belongs to
    // both the record and instrument, never to the reused record alone.
    // Legacy receipts lack instrument evidence: do not infer new confirmations.
    const previousActions = Object.fromEntries(Object.entries(previous.lastDeliveredActions)
      .filter(([key]) => expectedIdentities.has(key) && Object.hasOwn(previous.lastDeliveredIdentifiers,key)
        && previous.lastDeliveredIdentifiers[key] === expectedIdentities.get(key)));
    const datedPositions = health.positions.map(p => ({ ...p, historicalLabelDate: portfolioAlertEvidenceDate(input.scan!, p, input.marketDate!) }));
    const { currentActions, actionEvents, unavailableKeys } = planManagementEvents(datedPositions, previousActions);
    const pendingEventCount = actionEvents.length;
    const dailyRows = portfolioDailyRows(datedPositions);
    let summaryDelivered = new Set(previous.summaryLocalDate === day ? previous.summaryDeliveredKeys : []);
    let summaryCompleteDate = previous.lastCompletedSummaryLocalDate;
    let summaryConfirmedAt = previous.lastSummaryConfirmedAt;
    let summaryPendingCount: number | null = null;
    let receipt = noReceipt();
    // Send all positions once per Madrid day, including HOLD and DATA_MISSING.
    // The full daily snapshot also carries today's changed action signals; do
    // not send them a second time in a separate event message.
    if (summaryCompleteDate !== day) {
      const remaining = dailyRows.filter(row => !summaryDelivered.has(portfolioDailyRowKey(row)));
      if (remaining.length) deliveryMayHaveBeenAttempted = true;
      const dailyReceipt = remaining.length ? await deps.notifyDaily({localDate:day,marketDate:input.marketDate,rows:remaining,totalPositions:health.positions.length}).catch(() => ({
        deliveredKeys: [], retryableKeys: [], uncertainKeys: remaining.map(portfolioDailyRowKey)
      })) : noReceipt();
      const delivered = new Set(dailyReceipt.deliveredKeys);
      const uncertain = new Set(dailyReceipt.uncertainKeys);
      for (const row of remaining) {
        const key = portfolioDailyRowKey(row);
        if (delivered.has(key) && !uncertain.has(key)) summaryDelivered.add(key);
      }
      summaryPendingCount = dailyRows.filter(row => !summaryDelivered.has(portfolioDailyRowKey(row))).length;
      if (summaryPendingCount === 0) { summaryCompleteDate = day; summaryConfirmedAt = deps.now().toISOString(); }
      // A receipt for an exact daily row proves the corresponding action was
      // notified as part of this summary, not as a separate duplicate message.
      for (const event of actionEvents) {
        const key = portfolioDailyRowKey(event);
        if (summaryDelivered.has(key)) receipt.deliveredKeys.push(managementEventKey(event));
        else if (uncertain.has(key)) receipt.uncertainKeys.push(managementEventKey(event));
        else receipt.retryableKeys.push(managementEventKey(event));
      }
    } else {
      // A receipt for an earlier action on the same position is not proof
      // that the new health status was communicated. Keep only the latest
      // confirmed daily row per identity; legacy multi-action sets cannot
      // establish which was last, so refresh that status once.
      const keysByIdentity = new Map<string, string[]>();
      for (const key of summaryDelivered) {
        const identity = dailyRowIdentity(key);
        if (identity) keysByIdentity.set(identity, [...(keysByIdentity.get(identity) ?? []), key]);
      }
      const exactCurrentReceipt = (key: string) => {
        const identity = dailyRowIdentity(key);
        const keys = identity ? keysByIdentity.get(identity) : undefined;
        return keys?.length === 1 && keys[0] === key;
      };
      const confirmCurrentRow = (key: string) => {
        const identity = dailyRowIdentity(key);
        for (const previousKey of summaryDelivered)
          if (dailyRowIdentity(previousKey) === identity) summaryDelivered.delete(previousKey);
        summaryDelivered.add(key);
      };
      // Management changes use their existing dedicated event. Any other
      // changed health state is a non-order supplementary daily status.
      const changing = new Set(actionEvents.map(event => dailyRowIdentity(portfolioDailyRowKey(event))));
      const supplementary = dailyRows.filter(row => !changing.has(dailyRowIdentity(portfolioDailyRowKey(row)))
        && !exactCurrentReceipt(portfolioDailyRowKey(row)));
      if (supplementary.length) {
        deliveryMayHaveBeenAttempted = true;
        const extra = await deps.notifyDaily({localDate:day,marketDate:input.marketDate,rows:supplementary,totalPositions:health.positions.length,supplementary:true}).catch(() => noReceipt());
        const delivered = new Set(extra.deliveredKeys), uncertain = new Set(extra.uncertainKeys);
        for (const row of supplementary) {
          const key = portfolioDailyRowKey(row);
          if (delivered.has(key) && !uncertain.has(key)) confirmCurrentRow(key);
        }
      }
      if (pendingEventCount > 0) deliveryMayHaveBeenAttempted = true;
      if (pendingEventCount > 0) receipt = await deps.notifyManagement({ marketDate: input.marketDate, actionEvents }).catch(() => ({
        deliveredKeys: [], retryableKeys: [], uncertainKeys: actionEvents.map(managementEventKey)
      }));
      // A separately confirmed management change also proves the new identity
      // was included in today's notifications; never use an uncertain receipt.
      for (const event of actionEvents) {
        const key = managementEventKey(event);
        if (receipt.deliveredKeys.includes(key) && !receipt.uncertainKeys.includes(key)) confirmCurrentRow(portfolioDailyRowKey(event));
      }
      summaryPendingCount = dailyRows.filter(row => {
        const key = portfolioDailyRowKey(row), identity = dailyRowIdentity(key);
        const keys = [...summaryDelivered].filter(previousKey => dailyRowIdentity(previousKey) === identity);
        return keys.length !== 1 || keys[0] !== key;
      }).length;
    }
    // Preserve identity evidence through action changes after a complete summary.
    // During an incomplete first summary, require exact current rows as before.
    const currentIdentities = new Set(dailyRows.map(row => dailyRowIdentity(portfolioDailyRowKey(row))));
    const currentDailyKeys = new Set(dailyRows.map(portfolioDailyRowKey));
    summaryDelivered = new Set([...summaryDelivered].filter(key => summaryCompleteDate === day
      ? currentIdentities.has(dailyRowIdentity(key)) : currentDailyKeys.has(key)));
    const deliveredActions = nextManagementActions(previousActions, currentActions, actionEvents, receipt, unavailableKeys);
    const deliveredCount = actionEvents.filter(event => deliveredActions[event.key] === event.action).length;
    const notificationSent = pendingEventCount > 0 && deliveredCount === pendingEventCount;
    const now = deps.now().toISOString();
    await stateRef.set({
      lastDeliveredActions: deliveredActions,
      lastDeliveredIdentifiers: Object.fromEntries(Object.keys(deliveredActions).map(key => [key, expectedIdentities.get(key)])),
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
      lastRotationStatus: null,
      summaryLocalDate: day, summaryDeliveredKeys: [...summaryDelivered],
      lastCompletedSummaryLocalDate: summaryCompleteDate, lastSummaryConfirmedAt: summaryConfirmedAt,
      lastSummaryPendingCount: summaryPendingCount ?? 0,
      lastUnavailableNoticeLocalDate: previous.lastUnavailableNoticeLocalDate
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
    // Once delivery may have occurred, an additional unavailable message could
    // contradict a received summary and cannot establish whether it was delivered.
    // Keep an owner-only diagnostic; never infer or retry a receipt here.
    return deliveryMayHaveBeenAttempted
      ? recordUnavailable('PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED', false)
      : recordUnavailable('PORTFOLIO_ALERT_EVALUATION_FAILED');
  }
}
