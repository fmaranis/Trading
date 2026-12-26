import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AssetUniverseScanner, PortfolioCandidateGate, CurrentOpportunityAlertEngine, type CurrentOpportunityAlert } from '../src/investment/decision';
import type { AssetUniverseScanResult, AssetScanCandidate } from '../src/investment/decision/assetUniverseScanner';

const originalCwd = process.cwd();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custodia-alert-evidence-'));
const envKeys = ['NODE_ENV','FIREBASE_AUTH_REQUIRED','FIREBASE_PROJECT_ID','GOOGLE_CLOUD_PROJECT','GCLOUD_PROJECT','FIREBASE_WEB_API_KEY','FIREBASE_APP_ID','TELEGRAM_BOT_TOKEN','TELEGRAM_CHAT_ID','ALERT_WEBHOOK_URL','ALERT_PORTFOLIO_UID','FIREBASE_BOOTSTRAP_ADMIN_UIDS'];
const originalEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
const scanOriginal = AssetUniverseScanner.scan;
const gateOriginal = PortfolioCandidateGate.apply;
const evaluateOriginal = CurrentOpportunityAlertEngine.evaluate;
const fetchOriginal = globalThis.fetch;
let scanCalls = 0, gateCalls = 0, evaluateCalls = 0, fetchCalls = 0;
const oldEvent = { assetId:'TEST', level:'GOOD_ENTRY', ticker:'TEST', name:'Synthetic' };
const initial = {
  lastAttemptAt:'2025-01-02T00:00:00.000Z', lastSuccessAt:'2025-01-02T00:00:01.000Z',
  lastRunLocalDate:'2025-01-02',lastMarketDate:'2025-01-01',lastError:null,lastAlerts:[oldEvent],
  lastDecision:null,lastEvidenceState:'PRIMARY_ONLY',lastNotificationAt:'2025-01-02T00:00:02.000Z',
  lastNotificationEventCount:1,lastNotificationEventKeys:['TEST:GOOD_ENTRY'],
  lastNotifiedActionableLevels:{TEST:'GOOD_ENTRY'},lastPortfolioManagementAt:null,lastPortfolioManagementSummary:null
};
const candidate=(status:AssetScanCandidate['status'],asOfDate:string|null,assetId='TEST')=>({status,asOfDate,asset:{assetId}} as AssetScanCandidate);
let current:AssetScanCandidate[]=[];
let checks=0;
let gateEntries: ReturnType<typeof PortfolioCandidateGate.apply>['entries']=[];
let currentAlerts: CurrentOpportunityAlert[]=[];
let telegramCalls=0;
const rejected=(reason:string,assetId='TEST')=>({assetId,status:'REJECTED',reason} as typeof gateEntries[number]);
const action={...oldEvent,asOfDate:'2025-01-03',timingState:'ENTRY_READY',timingScore:70,rankingScore:1} as CurrentOpportunityAlert;
try {
  for(const key of envKeys)delete process.env[key];
  process.env.NODE_ENV='test';
  process.env.TELEGRAM_BOT_TOKEN='synthetic';
  process.env.TELEGRAM_CHAT_ID='synthetic';
  process.env.ALERT_WEBHOOK_URL='https://invalid.example/';
  process.chdir(dir);
  const statePath=path.join(dir,'.runtime','alertAutomationState.json');
  fs.mkdirSync(path.dirname(statePath));
  const {runDailyOpportunityCheck,getAlertAutomationStatus}=await import('../server/alertAutomation');
  AssetUniverseScanner.scan=async()=>{scanCalls++;return {candidates:current, selected:[], accepted:current.filter(c=>c.status==='ACCEPTED').length} as unknown as AssetUniverseScanResult;};
  PortfolioCandidateGate.apply=((scan:AssetUniverseScanResult)=>{gateCalls++;return {scan,entries:gateEntries,eligibleCount:0,rejectedCount:0,selectedCount:0,selectionPolicy:'LEGACY'};}) as typeof PortfolioCandidateGate.apply;
  CurrentOpportunityAlertEngine.evaluate=()=>{evaluateCalls++;return currentAlerts;};
  globalThis.fetch=async (url)=>{fetchCalls++;
    if(String(url)==='https://api.telegram.org/botsynthetic/sendMessage'){telegramCalls++;return Response.json({ok:true,result:{message_id:telegramCalls}});}
    assert.ok(String(url).endsWith('/api/eodhd/status'),'no real transport or market data');return Response.json({configured:false});};
  for(const candidates of [[],[candidate('REJECTED','2025-01-02')],[candidate('ACCEPTED',null)],[candidate('ACCEPTED','2025-02-31')],[candidate('ACCEPTED','9999-12-31')]]){
    current=candidates;
    fs.writeFileSync(statePath,JSON.stringify(initial));
    const before=[scanCalls,gateCalls,evaluateCalls,fetchCalls];
    await assert.rejects(runDailyOpportunityCheck(),/ALERT_MARKET_EVIDENCE_UNAVAILABLE/);checks++;
    const value=JSON.parse(fs.readFileSync(statePath,'utf8'));
    for(const key of ['lastSuccessAt','lastMarketDate','lastAlerts','lastNotificationAt','lastNotificationEventCount','lastNotificationEventKeys','lastNotifiedActionableLevels','lastEvidenceState'] as const){assert.deepEqual(value[key],initial[key],key);checks++;}
    assert.equal(value.lastError,'ALERT_MARKET_EVIDENCE_UNAVAILABLE');checks++;
    assert.notEqual(value.lastAttemptAt,initial.lastAttemptAt);checks++;
    assert.deepEqual([scanCalls,gateCalls,evaluateCalls,fetchCalls],[before[0]+1,...before.slice(1)]);checks++;
    const status=await getAlertAutomationStatus();
    assert.equal(status.pendingNotificationEventCount,0);checks++;
  }
  // An accepted valid date with no actionable signal remains a successful evaluation.
  current=[candidate('ACCEPTED','2025-01-02'),candidate('ACCEPTED','2025-01-03'),candidate('REJECTED','9999-01-01')];
  gateEntries=[rejected('ENTRY_TIMING_WAIT')];
  const success=await runDailyOpportunityCheck();
  assert.equal(success.lastMarketDate,'2025-01-03');checks++;
  assert.equal(success.lastError,null);checks++;
  assert.deepEqual(success.lastAlerts,[]);checks++;
  assert.deepEqual(success.lastNotifiedActionableLevels,{});checks++;
  assert.deepEqual([gateCalls,evaluateCalls,fetchCalls],[1,1,1]);checks++;
  // Partial scans must not manufacture a new opportunity episode on recovery.
  for(const [label,candidates,entries,alerts] of [
    ['missing',[candidate('ACCEPTED','2025-01-03','OTHER')],[],[]],
    ['rejected',[candidate('REJECTED','2025-01-03'),candidate('ACCEPTED','2025-01-03','OTHER')],[rejected('DATA_REJECTED')],[]],
    ['invalid date',[candidate('ACCEPTED','2025-02-31'),candidate('ACCEPTED','2025-01-03','OTHER')],[rejected('ENTRY_TIMING_WAIT')],[]],
    ['consensus unavailable',[candidate('ACCEPTED','2025-01-03')],[rejected('CONSENSUS_UNAVAILABLE')],[]],
    ['cash evidence unavailable',[candidate('ACCEPTED','2025-01-03')],[rejected('CASH_COMPARISON_UNAVAILABLE')],[]],
    ['outside shortlist',[candidate('ACCEPTED','2025-01-03')],[rejected('OUTSIDE_DYNAMIC_MARKET_SHORTLIST')],[]],
  ] as const){
    fs.writeFileSync(statePath,JSON.stringify(initial));
    current=[...candidates];gateEntries=[...entries];currentAlerts=[...alerts];
    const missing=await runDailyOpportunityCheck();
    assert.deepEqual(missing.lastNotifiedActionableLevels,{TEST:'GOOD_ENTRY'},label);checks++;
    current=[candidate('ACCEPTED','2025-01-03')];gateEntries=[];currentAlerts=[action];
    const before=telegramCalls;
    const recovery=await runDailyOpportunityCheck();
    assert.equal(telegramCalls,before,label);checks++;
    assert.deepEqual(recovery.lastNotifiedActionableLevels,{TEST:'GOOD_ENTRY'});checks++;
  }
  for(const reason of ['ENTRY_TIMING_WAIT','DOES_NOT_BEAT_CASH','CONSENSUS_WATCH','CONSENSUS_AVOID','STRUCTURAL_DOWNTREND','VALID_ENTRY']){
    fs.writeFileSync(statePath,JSON.stringify(initial));
    current=[candidate('ACCEPTED','2025-01-03')];
    gateEntries=reason==='VALID_ENTRY'?[]:[rejected(reason)];currentAlerts=reason==='VALID_ENTRY'?[{...action,level:'VALID_ENTRY'}]:[];
    const resolved=await runDailyOpportunityCheck();
    assert.deepEqual(resolved.lastNotifiedActionableLevels,{},reason);checks++;
    currentAlerts=[action];gateEntries=[];const before=telegramCalls;
    const renewed=await runDailyOpportunityCheck();
    assert.equal(telegramCalls,before+1,reason);checks++;
    assert.deepEqual(renewed.lastNotifiedActionableLevels,{TEST:'GOOD_ENTRY'});checks++;
  }
  console.log(`Alert market evidence: ${checks} checks PASS; no external calls`);
} finally {
  AssetUniverseScanner.scan=scanOriginal;PortfolioCandidateGate.apply=gateOriginal;CurrentOpportunityAlertEngine.evaluate=evaluateOriginal;globalThis.fetch=fetchOriginal;
  for(const key of envKeys)if(originalEnv[key]===undefined)delete process.env[key];else process.env[key]=originalEnv[key];
  process.chdir(originalCwd);fs.rmSync(dir,{recursive:true,force:true});
}
