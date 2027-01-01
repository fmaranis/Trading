import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import express from 'express';
import type { AddressInfo } from 'node:net';
import { alertAutomationRouter, mountAlertStatusRoutes } from '../server/alertAutomationRoutes';
import { requireActiveAccount, type VerifiedAccount } from '../server/authSecurity';
import { projectPortfolioAlertStatus, readPortfolioAlertStatus } from '../server/portfolioAlertStatus';
import { resolvePortfolioAlertUid } from '../server/portfolioManagementAlerts';
import { telegramPrivatePortfolioConfigured } from '../server/telegramNotifier';
import type { AlertAutomationState } from '../server/alertAutomation';

const oldTime = '2026-12-24T11:00:00.000Z';
const newTime = '2026-12-25T11:00:00.000Z';
const marketOnly = {
  lastAttemptAt: newTime, lastSuccessAt: newTime, lastRunLocalDate: '2026-12-25',
  lastMarketDate: '2026-12-24', lastError: 'raw secret error',
  lastAlerts: [], lastDecision: { sensitive: 'private-original' }, lastEvidenceState: 'PRIMARY_ONLY',
  lastNotificationAt: newTime, lastNotificationEventCount: 1, lastNotificationEventKeys: ['MARKET:GOOD_ENTRY'],
  lastNotifiedActionableLevels: {}, lastPortfolioManagementAt: oldTime,
  lastPortfolioManagementSummary: { evaluatedPositions: 12345, error: 'former-owner-private' }
} as unknown as AlertAutomationState;
const rawOwner = {
  updatedAt: newTime, lastEvaluationAt: oldTime, lastMarketDate: '2026-12-24',
  lastEvaluatedPositionCount: 7, lastPendingEventCount: 2, lastConfirmedEventCount: 1, lastEvaluationMarketDate: '2026-12-23', lastNotificationAt: oldTime,
  lastError: 'private error text', lastNotificationFailed: true,
  lastDeliveredActions: { 'private-position': 'EXIT' }, lastDeliveredIdentifiers: {'private-position':'PRIVATE_ASSET_IDENTIFIER'}, uid: 'owner'
};
const rawOther = { ...rawOwner, lastEvaluatedPositionCount: 42, uid: 'other' };
let readUids: string[] = [];
let configuredUid: string | null = 'owner';
let configChecks = 0, privateChannelConfigured = true;
let readsFail = false, marketFails = false, runFails = false, runs = 0;
let scheduleAdjusted = false;
let pendingOverride: Record<string, unknown> = {};
const router = express.Router();
mountAlertStatusRoutes(router, {
  getAlertAutomationStatus: async () => {
    if (marketFails) throw new Error('market-error-with-private-data');
    return { enabled: true, timezone: 'Europe/Madrid', runTimeLocal: scheduleAdjusted ? '23:59' : '22:30', runTimeLocalAdjusted: scheduleAdjusted,
      telegramConfigured: true, webhookConfigured: false, notificationChannelConfigured: true,
      persistence: 'FIRESTORE', actionableAlertCount: 1, pendingNotificationEventCount: 1,
      pendingNotificationEventKeys: ['MARKET:GOOD_ENTRY'], state: marketOnly, ...pendingOverride };
  },
  runDailyOpportunityCheck: async () => {
    runs++;
    if (runFails) throw new Error('scheduler-private-error');
    return marketOnly;
  },
  requireActiveAccount: async (req, res) => {
    // Missing header exercises the actual production auth helper (no external service).
    if (!req.header('authorization')) return requireActiveAccount(req, res);
    // Verified identities/claims are injected for HTTP contract testing, no actual Firebase.
    const token = req.header('authorization')!.replace('Bearer ', '');
    if (token === 'invalid' || token === 'revoked') { res.status(401).json({error:'INVALID_OR_REVOKED_AUTH_TOKEN'}); return null; }
    if (token === 'inactive') { res.status(403).json({error:'ACCOUNT_ACCESS_PENDING_OR_REVOKED'}); return null; }
    return { uid: token, isAdmin: token === 'admin', accessGranted: true } as VerifiedAccount;
  },
  resolvePortfolioAlertUid: () => configuredUid,
  privateTelegramConfigured: () => { configChecks++; return privateChannelConfigured; },
  readPortfolioAlertStatus: async uid => {
    readUids.push(uid);
    if (readsFail) throw new Error('private-error-detail');
    return uid === 'owner' ? rawOwner : uid === 'other' ? rawOther : null;
  }
});
const app = express(); app.use('/api/alerts', router); app.use('/actual', alertAutomationRouter);
const server = app.listen(0, '127.0.0.1');
await new Promise<void>((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
const root = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
async function call(path: string, token?: string, method='GET', adminToken?:string) {
  const headers: Record<string,string> = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (adminToken) headers['x-alert-admin-token'] = adminToken;
  const r = await fetch(root + path,{ method, headers });
  const body = await r.json();
  return {status:r.status,body,cache:r.headers.get('cache-control')};
}
let cases=0;
function pass(){cases++;}
const envKeys=['NODE_ENV','FIREBASE_AUTH_REQUIRED','ALERT_ADMIN_TOKEN','ALERT_PORTFOLIO_UID','FIREBASE_BOOTSTRAP_ADMIN_UIDS','TELEGRAM_CHAT_ID','TELEGRAM_BOT_TOKEN','ALERT_WEBHOOK_URL'];
const before=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));
try {
  const p=await call('/api/alerts/status');
  assert.equal(p.status,200); assert.equal(p.body.persistence,'FIRESTORE'); assert.equal(p.body.telegramConfigured,true);
  assert.equal(p.body.runTimeLocal,'22:30'); assert.equal(p.body.runTimeLocalAdjusted,false);
  scheduleAdjusted=true;
  const adjusted=await call('/api/alerts/status');
  assert.equal(adjusted.body.runTimeLocal,'23:59'); assert.equal(adjusted.body.runTimeLocalAdjusted,true);
  assert.equal(runs,0); assert.equal(configChecks,0); assert.deepEqual(readUids,[]);
  scheduleAdjusted=false; pass();
  assert.deepEqual(p.body.lastNotificationEventKeys,['MARKET:GOOD_ENTRY']); assert.equal(p.body.lastAlertCount,0);
  assert.equal(p.cache,'no-store'); assert.doesNotMatch(JSON.stringify(p.body),/portfolioManagement|12345|private|raw secret/); pass();

  assert.equal(p.body.lastAttemptAt,newTime); assert.equal(p.body.lastRunLocalDate,'2026-12-25'); assert.equal(p.body.lastAttemptOutcome,'FAILED'); pass();
  const priorMarket={...marketOnly};
  try {
    for(const [patch,expected] of [
      [{lastAttemptAt:newTime,lastSuccessAt:oldTime,lastError:null},'NO_COMPLETION_RECORDED'],
      [{lastAttemptAt:newTime,lastSuccessAt:newTime,lastError:null},'SUCCEEDED'],
      [{lastAttemptAt:'private-timestamp',lastSuccessAt:oldTime,lastRunLocalDate:'private-jornada',lastError:'private-detail'},'NOT_CONFIRMED']
    ] as const) {
      Object.assign(marketOnly,patch);
      const r=await call('/api/alerts/status');
      assert.equal(r.status,200);assert.equal(r.body.lastAttemptOutcome,expected);
      if(expected==='NOT_CONFIRMED'){assert.equal(r.body.lastAttemptAt,null);assert.equal(r.body.lastRunLocalDate,null);}
      assert.doesNotMatch(JSON.stringify(r.body),/private-timestamp|private-jornada|private-detail/);pass();
    }
  } finally {Object.assign(marketOnly,priorMarket);}
  // NAV187: persisted fields can be malformed despite their TS type. Exercise
  // real HTTP and the same client read model, never a real market or account.
  const baselineMarket = {...marketOnly};
  const badValues: [string, unknown][] = [
    ['lastSuccessAt', 'invalid-private-detail'],
    ['lastNotificationAt', '2026-02-31T00:00:00.000Z'],
    ['lastMarketDate', '2026-02-31'],
    ['lastEvidenceState', 'private-unrecognized-evidence'],
    ['lastEvidenceState', { secret: 'private-detail' }],
    ['lastNotificationEventCount', -1],
    ['lastNotificationEventCount', '1'],
    ['lastNotificationEventCount', 2],
    ['lastNotificationEventKeys', null],
    ['lastNotificationEventKeys', [{private:'private-detail'}]],
    ['lastNotificationEventKeys', ['private detail:GOOD_ENTRY']],
    ['lastNotificationEventKeys', ['MARKET:WATCH']],
    ['lastNotificationEventKeys', ['MARKET:GOOD_ENTRY','MARKET:GOOD_ENTRY']],
    ['lastAlerts', null]
  ];
  try {
    for(const [key,value] of badValues) {
      Object.assign(marketOnly,baselineMarket,{[key]:value});
      const result=await call('/api/alerts/status');
      assert.equal(result.status,503,key + ': invalid state must not be reported as healthy');
      assert.deepEqual(result.body,{ok:false,error:'ALERT_STATUS_UNAVAILABLE',persistence:'UNAVAILABLE'});
      assert.equal(result.cache,'no-store'); pass();
    }
    for(const evidence of ['PRIMARY_ONLY','CROSS_PROVIDER_PARTIAL','CROSS_PROVIDER_CONFIRMED','CROSS_PROVIDER_DIVERGENCE','CROSS_PROVIDER_UNAVAILABLE']) {
      Object.assign(marketOnly,baselineMarket,{lastEvidenceState:evidence,lastNotificationEventKeys:['DYNAMIC_XDWS_DE:HIGH_CONVICTION']});
      const result=await call('/api/alerts/status');
      assert.equal(result.status,200); assert.equal(result.body.lastEvidenceState,evidence);
      assert.deepEqual(result.body.lastNotificationEventKeys,['DYNAMIC_XDWS_DE:HIGH_CONVICTION']); pass();
    }
    Object.assign(marketOnly,baselineMarket,{lastNotificationEventCount:0,lastNotificationEventKeys:[]});
    const noReceipt=await call('/api/alerts/status');
    assert.equal(noReceipt.status,200);
    assert.deepEqual(noReceipt.body.lastNotificationEventKeys,[]);
    assert.equal(noReceipt.body.lastNotificationEventCount,0);
    // Previous send date remains valid even when this latest attempt sent none.
    assert.equal(noReceipt.body.lastNotificationAt,newTime); pass();
    for (const patch of [
      {pendingNotificationEventCount:-1}, {pendingNotificationEventCount:2},
      {pendingNotificationEventKeys:[{private:'private-detail'}]},
      {pendingNotificationEventCount:2,pendingNotificationEventKeys:['MARKET:GOOD_ENTRY','MARKET:GOOD_ENTRY']},
      {pendingNotificationEventKeys:['INVALID:SELL']},
    ]) {
      pendingOverride=patch;
      const result=await call('/api/alerts/status');
      assert.equal(result.status,503); assert.deepEqual(result.body,{ok:false,error:'ALERT_STATUS_UNAVAILABLE',persistence:'UNAVAILABLE'}); pass();
    }
    pendingOverride={pendingNotificationEventCount:0,pendingNotificationEventKeys:[],actionableAlertCount:0};
    Object.assign(marketOnly,baselineMarket,{lastAttemptAt:null,lastSuccessAt:null,lastRunLocalDate:null,lastMarketDate:null,lastNotificationAt:null,lastEvidenceState:null,lastNotificationEventCount:0,lastNotificationEventKeys:[],lastError:null});
    const emptyResult=await call('/api/alerts/status');
    assert.equal(emptyResult.status,200); assert.equal(emptyResult.body.lastAttemptOutcome,'NOT_CONFIRMED');
    assert.equal(emptyResult.body.lastNotificationAt,null); assert.equal(emptyResult.body.lastNotificationEventCount,0); pass();
    assert.equal(runs,0); assert.equal(configChecks,0); assert.deepEqual(readUids,[]);
  } finally { Object.assign(marketOnly,baselineMarket); pendingOverride={}; }
  const noAuth=await call('/actual/portfolio-status'); assert.equal(noAuth.status,401); assert.equal(noAuth.cache,'private, no-store'); pass();
  for(const [token,expected] of [[undefined,401],['invalid',401],['revoked',401],['inactive',403],['other',403],['admin',403],['Owner',403]] as const) {
    const r=await call('/api/alerts/portfolio-status?uid=owner',token);
    assert.equal(r.status,expected); assert.equal(r.cache,'private, no-store'); assert.doesNotMatch(JSON.stringify(r.body),/former-owner|private-position|evaluatedPositions/); pass();
  }
  assert.deepEqual(readUids,[]); assert.equal(configChecks,0); assert.equal(Object.hasOwn(p.body,'directTelegramPrivateConfigured'),false); pass();
  const o=await call('/api/alerts/portfolio-status?uid=other','owner');
  assert.equal(o.status,200); assert.equal(o.cache,'private, no-store'); assert.deepEqual(readUids,['owner']);
  assert.equal(o.body.directTelegramPrivateConfigured,true);
  assert.deepEqual(o.body,{lastCheckedAt:newTime,lastEvaluatedAt:oldTime,lastMarketDate:'2026-12-24',lastEvaluationMarketDate:'2026-12-23',evaluatedPositions:7,detectedEvents:2,confirmedEvents:1,unconfirmedEvents:1,lastNotificationAt:oldTime,notificationFailed:true,errorPresent:true,lastAttemptIssue:'UNKNOWN',summaryLocalDate:null,summaryConfirmedLocalDate:null,summaryConfirmedAt:null,summaryPendingPositions:null,unavailableNoticeLocalDate:null,directTelegramPrivateConfigured:true});
  assert.doesNotMatch(JSON.stringify(o.body),/private-position|PRIVATE_ASSET_IDENTIFIER|private error text|owner|former-owner|lastDeliveredActions|lastDeliveredIdentifiers/); pass();

  configuredUid='other';
  const former=await call('/api/alerts/portfolio-status','owner'); assert.equal(former.status,403); assert.deepEqual(readUids,['owner']); pass();
  const other=await call('/api/alerts/portfolio-status','other'); assert.equal(other.body.evaluatedPositions,42); assert.deepEqual(readUids,['owner','other']); pass();
  configuredUid='empty'; privateChannelConfigured=false;
  const empty=await call('/api/alerts/portfolio-status','empty'); assert.equal(empty.status,200);
  assert.deepEqual(empty.body,{lastCheckedAt:null,lastEvaluatedAt:null,lastMarketDate:null,lastEvaluationMarketDate:null,evaluatedPositions:null,detectedEvents:null,confirmedEvents:null,unconfirmedEvents:null,lastNotificationAt:null,notificationFailed:null,errorPresent:false,lastAttemptIssue:null,summaryLocalDate:null,summaryConfirmedLocalDate:null,summaryConfirmedAt:null,summaryPendingPositions:null,unavailableNoticeLocalDate:null,directTelegramPrivateConfigured:false});
  assert.deepEqual(readUids,['owner','other','empty']); assert.equal(configChecks,3); pass();
  configuredUid=null;
  assert.equal((await call('/api/alerts/portfolio-status','admin')).status,403); assert.equal(readUids.length,3); assert.equal(configChecks,3); pass();

  configuredUid='owner'; readsFail=true;
  const badRead=await call('/api/alerts/portfolio-status','owner');
  assert.equal(badRead.status,503); assert.deepEqual(badRead.body,{error:'PORTFOLIO_ALERT_STATUS_UNAVAILABLE'}); pass();
  marketFails=true;
  const badMarket=await call('/api/alerts/status');
  assert.equal(badMarket.status,503); assert.equal(badMarket.body.error,'ALERT_STATUS_UNAVAILABLE'); pass();

  // Test protected dev server as well as production, always mock execution.
  process.env.NODE_ENV='development'; process.env.FIREBASE_AUTH_REQUIRED='true'; delete process.env.ALERT_ADMIN_TOKEN;
  assert.equal((await call('/api/alerts/run-now',undefined,'POST','guess')).status,403); assert.equal(runs,0); pass();
  process.env.ALERT_ADMIN_TOKEN='test-token';
  for(const token of [undefined,'bad','test-tokeN']) {
    assert.equal((await call('/api/alerts/run-now',undefined,'POST',token)).status,403); assert.equal(runs,0); pass();
  }
  process.env.NODE_ENV='production'; delete process.env.FIREBASE_AUTH_REQUIRED;
  assert.equal((await call('/api/alerts/run-now',undefined,'POST','bad')).status,403); assert.equal(runs,0); pass();
  const ok=await call('/api/alerts/run-now',undefined,'POST','test-token'); assert.equal(ok.status,200); assert.equal(runs,1); assert.equal(ok.body.state.lastMarketDate,'2026-12-24');
  assert.doesNotMatch(JSON.stringify(ok.body),/portfolioManagement|12345|private|raw secret|lastDecision/); assert.equal(Object.hasOwn(ok.body.state,'directTelegramPrivateConfigured'),false); assert.equal(Object.hasOwn(ok.body.state,'lastAttemptIssue'),false); assert.equal(configChecks,3); pass();
  runFails=true;
  const fail=await call('/api/alerts/run-now',undefined,'POST','test-token'); assert.equal(fail.status,500);
  assert.deepEqual(fail.body,{ok:false,error:'ALERT_RUN_FAILED'}); pass();

  const legacyReason = projectPortfolioAlertStatus({ ...rawOwner, lastError: 'PORTFOLIO_STATE_NEEDS_SYNC' });
  assert.equal(legacyReason.lastAttemptIssue,'PORTFOLIO_SYNC_REQUIRED','owner needs actionable allowlisted sync diagnosis');
  const legacy=projectPortfolioAlertStatus({updatedAt:oldTime,lastEvaluatedPositionCount:3,lastPendingEventCount:0});
  assert.equal(legacy.lastEvaluatedAt,oldTime); assert.equal(legacy.evaluatedPositions,3); assert.equal(legacy.detectedEvents,0); pass();
  const legacyError=projectPortfolioAlertStatus({updatedAt:newTime,lastEvaluatedPositionCount:3,lastError:'x'});
  assert.equal(legacyError.lastEvaluatedAt,null); assert.equal(legacyError.evaluatedPositions,null); assert.equal(legacyError.errorPresent,true); pass();
  const corrupt=projectPortfolioAlertStatus({updatedAt:'private-string',lastEvaluationAt:'invalid',lastMarketDate:'secret', lastEvaluatedPositionCount:'7',lastPendingEventCount:-1});
  assert.equal(corrupt.lastCheckedAt,null); assert.equal(corrupt.lastMarketDate,null); assert.equal(corrupt.evaluatedPositions,null); pass();

  const uncertainLegacy=projectPortfolioAlertStatus({...rawOwner,lastEvaluationMarketDate:undefined,lastConfirmedEventCount:undefined});
  assert.equal(uncertainLegacy.lastEvaluationMarketDate,null); assert.equal(uncertainLegacy.confirmedEvents,null); assert.equal(uncertainLegacy.unconfirmedEvents,null); pass();
  const overCount=projectPortfolioAlertStatus({...rawOwner,lastConfirmedEventCount:3});
  assert.equal(overCount.confirmedEvents,null); assert.equal(overCount.unconfirmedEvents,null); pass();
  const inconsistent=projectPortfolioAlertStatus({...rawOwner,lastConfirmedEventCount:2});
  assert.equal(inconsistent.confirmedEvents,null); assert.equal(inconsistent.unconfirmedEvents,null); pass();
  const daily=projectPortfolioAlertStatus({...rawOwner,summaryLocalDate:'2026-12-25',lastCompletedSummaryLocalDate:'2026-12-24',lastSummaryConfirmedAt:oldTime,lastSummaryPendingCount:3,lastUnavailableNoticeLocalDate:'2026-12-25',summaryDeliveredKeys:['private-secret-row']});
  assert.equal(daily.summaryLocalDate,'2026-12-25');assert.equal(daily.summaryConfirmedLocalDate,'2026-12-24');assert.equal(daily.summaryPendingPositions,3);assert.equal(daily.unavailableNoticeLocalDate,'2026-12-25');assert.doesNotMatch(JSON.stringify(daily),/private-secret-row|summaryDeliveredKeys/);pass();
  const invalidDate=projectPortfolioAlertStatus({...rawOwner,lastEvaluationMarketDate:'2026-02-31'});
  assert.equal(invalidDate.lastEvaluationMarketDate,null); pass();

  delete process.env.ALERT_PORTFOLIO_UID; process.env.FIREBASE_BOOTSTRAP_ADMIN_UIDS='one, two';
  assert.equal(resolvePortfolioAlertUid(),null); process.env.FIREBASE_BOOTSTRAP_ADMIN_UIDS=' one '; assert.equal(resolvePortfolioAlertUid(),'one');
  process.env.ALERT_PORTFOLIO_UID=' exact '; assert.equal(resolvePortfolioAlertUid(),'exact'); pass();
  await assert.rejects(() => readPortfolioAlertStatus('other'), /PORTFOLIO_ALERT_STATUS_NOT_AVAILABLE/); pass();
  process.env.ALERT_WEBHOOK_URL='https://invalid.example/never-called'; delete process.env.TELEGRAM_BOT_TOKEN; delete process.env.TELEGRAM_CHAT_ID;
  assert.equal(telegramPrivatePortfolioConfigured(),false); pass();
  process.env.TELEGRAM_BOT_TOKEN='synthetic-inert';
  for(const [chatId,expected] of [['-100123',false],['@group',false],['0',false],['123',true],[' 123 ',true]] as const) {
    process.env.TELEGRAM_CHAT_ID=chatId; assert.equal(telegramPrivatePortfolioConfigured(),expected); pass();
  }
  // Actual owner-only HTTP projection: known reasons are coarse, unknown
  // values (including provider fragments/identities/objects) never escape.
  configuredUid='owner'; readsFail=false; marketFails=false; runFails=false;
  const priorError: unknown = rawOwner.lastError;
  const reasonCases: [unknown, string|null][] = [
    ['PORTFOLIO_PRIVATE_STATE_NOT_FOUND','PORTFOLIO_SYNC_REQUIRED'],
    ['PORTFOLIO_STATE_NOT_FOUND','PORTFOLIO_SYNC_REQUIRED'],
    ['PORTFOLIO_STATE_NEEDS_SYNC','PORTFOLIO_SYNC_REQUIRED'],
    ['PORTFOLIO_STATE_INVALID','PORTFOLIO_STATE_INVALID'],
    ['PORTFOLIO_MARKET_EVIDENCE_UNAVAILABLE','MARKET_DATA_UNAVAILABLE'],
    ['PORTFOLIO_HEALTH_COVERAGE_INCOMPLETE','HEALTH_INCOMPLETE'],
    ['PORTFOLIO_ALERT_EVALUATION_FAILED','EVALUATION_FAILED'],
    ['PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED','RECEIPT_UNCONFIRMED'],
    ['PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED: private-fragment','UNKNOWN'],
    ['PORTFOLIO_STATE_NEEDS_SYNC: secret-account-fragment','UNKNOWN'],
    ['  PORTFOLIO_STATE_NEEDS_SYNC','UNKNOWN'],
    ['secret-account-fragment','UNKNOWN'],
    [{message:'secret-account-fragment'},'UNKNOWN'],
    ['__proto__','UNKNOWN'],
    [true,'UNKNOWN'], [null,null], [undefined,null], ['',null]
  ];
  try {
    for(const [raw,expected] of reasonCases) {
      (rawOwner as Record<string,unknown>).lastError=raw;
      const owner=await call('/api/alerts/portfolio-status','owner');
      assert.equal(owner.status,200); assert.equal(owner.cache,'private, no-store');
      assert.equal(owner.body.lastAttemptIssue,expected); assert.equal(owner.body.errorPresent,Boolean(raw));
      assert.equal(owner.body.lastEvaluatedAt,oldTime); assert.equal(owner.body.lastEvaluationMarketDate,'2026-12-23');
      assert.doesNotMatch(JSON.stringify(owner.body),/secret-account-fragment|private-fragment|private-position|PRIVATE_ASSET_IDENTIFIER|PORTFOLIO_STATE_NEEDS_SYNC|PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED/);
      const oldReads=readUids.length, oldCfg=configChecks;
      const unauthorized=await call('/api/alerts/portfolio-status','admin');
      assert.equal(unauthorized.status,403); assert.equal(readUids.length,oldReads); assert.equal(configChecks,oldCfg);
      assert.equal(Object.hasOwn(unauthorized.body,'lastAttemptIssue'),false);
      const publicStatus=await call('/api/alerts/status');
      assert.equal(Object.hasOwn(publicStatus.body,'lastAttemptIssue'),false);
      pass();
    }
  } finally { (rawOwner as Record<string,unknown>).lastError=priorError; }
  assert.equal(projectPortfolioAlertStatus({lastError:null}).lastAttemptIssue,null); pass();
  const ui=readFileSync('src/components/AlertAutomationStatusPanel.tsx','utf8');
  assert.match(ui,/accountFetch<PrivateAlertStatus>\(user, '\/api\/alerts\/portfolio-status', \{ cache: 'no-store' \}\)/);
  assert.match(ui,/generation === request && auth\.currentUser\?\.uid === user\.uid/);
  assert.match(ui,/setPortfolioStatus\(null\)/);
  assert.match(ui,/status\.pendingNotificationEventCount > 0/);
  assert.match(ui,/sin confirmación de envío/);
  assert.match(ui,/directTelegramPrivateConfigured === false/);
  assert.match(ui,/directTelegramPrivateConfigured === true/);
  assert.match(ui,/directTelegramPrivateConfigured === undefined/);
  const persistence=readFileSync('server/alertAutomation.ts','utf8');
  assert.doesNotMatch(persistence,/lastPortfolioManagementSummary: portfolioManagementSummary|parsed\?\.lastPortfolioManagementSummary/);
  const ownerReader=readFileSync('server/portfolioAlertStatus.ts','utf8');
  assert.match(ownerReader,/users\/\$\{uid\}\/private\/portfolioAlertAutomation/); pass();
  console.log(`Portfolio alert privacy: ${cases} cases PASS (HTTP, no account cross-read, no raw error or global private state, no external calls).`);
} finally {
  for(const [key,value] of Object.entries(before)) { if(value===undefined) delete process.env[key]; else process.env[key]=value; }
  await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()));
}
