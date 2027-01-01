import { timingSafeEqual } from 'node:crypto';
import express, { Request, Response, type Router } from 'express';
import { getAlertAutomationStatus, runDailyOpportunityCheck } from './alertAutomation';
import { accountRouter } from './accountRoutes';
import { researchValidationRouter } from './researchValidationRoutes';
import { researchValidationRecoveryRouter } from './researchValidationRecoveryRoutes';
import { assetDiscoveryRouter } from './assetDiscoveryRoutes';
import { requireActiveAccount } from './authSecurity';
import { firebaseAdminConfigured } from './firebaseAdmin';
import { resolvePortfolioAlertUid } from './portfolioManagementAlerts';
import { projectAlertAttempt } from './alertAttemptStatus';
import { parsePublicAlertStatus } from '../src/components/alertStatusReadModel';
import type { CrossProviderEvidenceState } from '../src/investment/decision/evidenceQuality';
import { projectPortfolioAlertStatus, readPortfolioAlertStatus } from './portfolioAlertStatus';
import { telegramPrivatePortfolioConfigured } from './telegramNotifier';

export const alertAutomationRouter = express.Router();

// Mounted here to avoid widening the root server surface while the authenticated
// product layer is introduced. Public path: /api/alerts/account/*.
alertAutomationRouter.use('/account', accountRouter);

// Fixed local research jobs: no arbitrary shell command and no AI API.
alertAutomationRouter.use('/research-validation', researchValidationRouter);
// Recovery/archival maintenance stays under the same validation surface instead
// of creating a second product panel or parallel research center.
alertAutomationRouter.use('/research-validation', researchValidationRecoveryRouter);

// Open Yahoo discovery used by replay/research when an asset is not present in
// the curated production catalogue. It only returns EUR instruments as usable.
alertAutomationRouter.use('/asset-discovery', assetDiscoveryRouter);

type StatusDependencies = {
  getAlertAutomationStatus: typeof getAlertAutomationStatus;
  runDailyOpportunityCheck: typeof runDailyOpportunityCheck;
  requireActiveAccount: typeof requireActiveAccount;
  resolvePortfolioAlertUid: typeof resolvePortfolioAlertUid;
  readPortfolioAlertStatus: typeof readPortfolioAlertStatus;
  privateTelegramConfigured: typeof telegramPrivatePortfolioConfigured;
};

function schedulerTokenRequired(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.FIREBASE_AUTH_REQUIRED === 'true'
    || firebaseAdminConfigured() || Boolean(process.env.ALERT_ADMIN_TOKEN?.trim())
    || Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() || process.env.ALERT_WEBHOOK_URL?.trim());
}

function schedulerTokenMatches(expected: string, supplied: string): boolean {
  const a = Buffer.from(expected), b = Buffer.from(supplied);
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

// Validate the explicitly projected market status before returning HTTP 200.
// A malformed persisted value must not masquerade as an empty receipt, nor
// should raw invalid evidence strings/objects appear on a public endpoint.
const PUBLIC_EVIDENCE_STATES: ReadonlySet<CrossProviderEvidenceState> = new Set([
  'PRIMARY_ONLY', 'CROSS_PROVIDER_PARTIAL', 'CROSS_PROVIDER_CONFIRMED',
  'CROSS_PROVIDER_DIVERGENCE', 'CROSS_PROVIDER_UNAVAILABLE'
]);
function validatePublicMarketStatus(value: unknown): void {
  const status = parsePublicAlertStatus(value);
  // Public IDs include dynamic discovered instruments, not a closed catalogue.
  const validKeys = (keys: unknown, count: number) => Array.isArray(keys)
    && keys.length === count
    && new Set(keys).size === keys.length
    && keys.every(key => typeof key === 'string' && /^[A-Z0-9_]+:(GOOD_ENTRY|HIGH_CONVICTION)$/.test(key));
  const pending = (value as {pendingNotificationEventKeys?: unknown}).pendingNotificationEventKeys;
  if ((status.lastEvidenceState !== null && !PUBLIC_EVIDENCE_STATES.has(status.lastEvidenceState as CrossProviderEvidenceState))
    || !validKeys(status.lastNotificationEventKeys, status.lastNotificationEventCount)
    || !validKeys(pending, status.pendingNotificationEventCount)) {
    throw new Error('ALERT_STATUS_UNAVAILABLE');
  }
}

export function mountAlertStatusRoutes(router: Router, {
  getAlertAutomationStatus, runDailyOpportunityCheck, requireActiveAccount,
  resolvePortfolioAlertUid, readPortfolioAlertStatus, privateTelegramConfigured
}: StatusDependencies): void {
  router.get('/status', async (_req: Request, res: Response): Promise<void> => {
    res.set('Cache-Control', 'no-store');
    try {
      const status = await getAlertAutomationStatus();
      const projected = {
        enabled: status.enabled,
        timezone: status.timezone,
        runTimeLocal: status.runTimeLocal,
        runTimeLocalAdjusted: status.runTimeLocalAdjusted,
        notificationChannelConfigured: status.notificationChannelConfigured,
        telegramConfigured: status.telegramConfigured,
        persistence: status.persistence,
        actionableAlertCount: status.actionableAlertCount,
        pendingNotificationEventCount: status.pendingNotificationEventCount,
        pendingNotificationEventKeys: status.pendingNotificationEventKeys,
        ...projectAlertAttempt(status.state),
        lastSuccessAt: status.state.lastSuccessAt,
        lastMarketDate: status.state.lastMarketDate,
        lastEvidenceState: status.state.lastEvidenceState,
        lastNotificationAt: status.state.lastNotificationAt,
        lastNotificationEventCount: status.state.lastNotificationEventCount,
        lastNotificationEventKeys: status.state.lastNotificationEventKeys,
        lastErrorPresent: Boolean(status.state.lastError),
        lastAlertCount: status.state.lastAlerts.length
      };
      validatePublicMarketStatus(projected);
      res.json(projected);
    } catch {
      res.status(503).json({ ok: false, error: 'ALERT_STATUS_UNAVAILABLE', persistence: 'UNAVAILABLE' });
    }
  });

  router.get('/portfolio-status', async (req: Request, res: Response): Promise<void> => {
    res.set('Cache-Control', 'private, no-store');
    const account = await requireActiveAccount(req, res);
    if (!account) return;
    if (account.uid !== resolvePortfolioAlertUid()) {
      res.status(403).json({ error: 'PORTFOLIO_ALERT_STATUS_NOT_AVAILABLE' });
      return;
    }
    try {
      const raw = await readPortfolioAlertStatus(account.uid);
      res.json({ ...projectPortfolioAlertStatus(raw), directTelegramPrivateConfigured: privateTelegramConfigured() });
    } catch {
      res.status(503).json({ error: 'PORTFOLIO_ALERT_STATUS_UNAVAILABLE' });
    }
  });

  router.post('/run-now', async (req: Request, res: Response): Promise<void> => {
    res.set('Cache-Control', 'no-store');
    if (schedulerTokenRequired()) {
      const expected = process.env.ALERT_ADMIN_TOKEN?.trim() ?? '';
      const supplied = String(req.header('x-alert-admin-token') ?? '').trim();
      if (!schedulerTokenMatches(expected, supplied)) {
        res.status(403).json({ ok: false, error: 'ALERT_ADMIN_AUTH_REQUIRED' });
        return;
      }
    }
    try {
      const state = await runDailyOpportunityCheck();
      // The scheduler credential authorizes a run, not access to account health.
      res.json({ ok: true, state: {
        lastAttemptAt: state.lastAttemptAt,
        lastSuccessAt: state.lastSuccessAt,
        lastRunLocalDate: state.lastRunLocalDate,
        lastMarketDate: state.lastMarketDate,
        lastEvidenceState: state.lastEvidenceState,
        lastErrorPresent: Boolean(state.lastError),
        lastAlertCount: state.lastAlerts.length,
        lastNotificationAt: state.lastNotificationAt,
        lastNotificationEventCount: state.lastNotificationEventCount,
        lastNotificationEventKeys: state.lastNotificationEventKeys
      } });
    } catch {
      res.status(500).json({ ok: false, error: 'ALERT_RUN_FAILED' });
    }
  });
}

mountAlertStatusRoutes(alertAutomationRouter, {
  getAlertAutomationStatus, runDailyOpportunityCheck, requireActiveAccount,
  resolvePortfolioAlertUid, readPortfolioAlertStatus, privateTelegramConfigured: telegramPrivatePortfolioConfigured
});
