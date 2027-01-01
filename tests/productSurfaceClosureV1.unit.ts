import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

let passed = 0;
function read(path: string): string { return readFileSync(path, 'utf8'); }
function check(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

const indexHtml = read('index.html');
const legacyHtml = read('legacy.html');
const decisionMain = read('src/decisionMain.tsx');
const interactive = read('src/components/InteractiveInvestmentDecisionCenter.tsx');
const guardrails = read('src/components/DecisionGuardrailsPanel.tsx');
const validationRoutes = read('server/researchValidationRoutes.ts');
const validationCenter = read('src/components/ResearchValidationCenter.tsx');
const replayJsonControls = read('src/components/HistoricalAuditJsonControls.tsx');
const replayWorker = read('src/workers/historicalReplayAudit.worker.ts');
const jsonDownload = read('src/jsonDownload.ts');
const marketDashboard = read('src/components/MarketUtilityDashboard.tsx');
const alerts = read('src/components/CurrentOpportunityAlertsPanel.tsx');
const registration = read('src/components/RealPurchaseRegistrationPanel.tsx');
const execution = read('src/components/PortfolioExecutionPlanPanel.tsx');
const futureForwardProtocol = read('scripts/qualityAllocationDynamicFutureForwardV1Protocol.ts');
const accountRoutes = read('server/accountRoutes.ts');
const accountApi = read('src/auth/accountApi.ts');
const adminUsersPanel = read('src/components/AdminUsersPanel.tsx');
const secureAppGate = read('src/auth/SecureAppGate.tsx');
const authSecurity = read('server/authSecurity.ts');
const portfolioManagementAlerts = read('server/portfolioManagementAlerts.ts');
const telegramNotifier = read('server/telegramNotifier.ts');
const portfolioEvolution = read('src/components/PortfolioEvolutionChart.tsx');
const priceVolumeEvidenceSource = read('src/investment/decision/priceVolumeEvidence.ts');
const serverEntrypoint = read('server.ts');
const buildIdentityScript = read('scripts/writeBuildIdentity.mjs');
const packageManifest = read('package.json');
const marketUtilityDashboard = read('src/components/MarketUtilityDashboard.tsx');
const userPortfolioPanel = read('src/components/UserPortfolioPanel.tsx');

check('1001 root product starts at the canonical decision entrypoint', () => {
  assert.match(indexHtml, /src\/decisionMain\.tsx/);
  assert.doesNotMatch(indexHtml, /src\/main\.tsx/);
});
check('1002 legacy route cannot boot the old App product surface', () => {
  assert.doesNotMatch(legacyHtml, /src\/main\.tsx/);
  assert.match(legacyHtml, /window\.location\.replace\('\/'\)/);
});
check('1003 canonical shell mounts one decision center and research validation', () => {
  assert.match(decisionMain, /InteractiveInvestmentDecisionCenter/);
  assert.match(decisionMain, /ResearchValidationCenter/);
  assert.doesNotMatch(decisionMain, /GrowthTradingBot|LiveSimulationEngine|ALL_AVAILABLE_ASSETS/);
});
check('1004 canonical shell no longer links users into Legacy', () => assert.doesNotMatch(decisionMain, /legacy\.html/));
check('1005 validation results expose a native HTTP JSON attachment', () => {
  assert.match(validationRoutes, /\/jobs\/:id\/result\.json/);
  assert.match(validationRoutes, /Content-Disposition/);
  assert.match(validationRoutes, /attachment; filename=/);
});
check('1006 future-forward token is preflighted before the job is launched', () => {
  // Validate the real POST handler rather than a stale synchronous helper call.
  const handlerStart = validationRoutes.indexOf("researchValidationRouter.post('/jobs/:id/run'");
  assert.ok(handlerStart >= 0, 'job launch POST handler must exist');
  const prereq = validationRoutes.indexOf('const missing = await asyncPrerequisiteError(job);', handlerStart);
  const failure = validationRoutes.indexOf('res.status(412).json(', handlerStart);
  const run = validationRoutes.indexOf('void runJob(job);', handlerStart);
  assert.ok(prereq >= handlerStart && failure > prereq && run > failure,
    'async prerequisite check must block execution with HTTP 412 before runJob');
  const guarded = validationRoutes.slice(prereq, run);
  assert.match(guarded, /if \(missing\) \{/);
  assert.match(guarded, /return;/);
  assert.match(validationRoutes, /QUALITY_FF_DURABLE_GITHUB_TOKEN_REQUIRED/);
});
check('1007 future-forward UI explains verification/no-rewrite without requiring JSON interpretation', () => {
  assert.match(validationCenter, /ESTADO VERIFICADO · SIN REESCRIBIR/);
  assert.match(validationCenter, /NO CREÓ OBSERVACIÓN/);
  assert.match(validationCenter, /expectedObservationMonth/);
  assert.match(validationCenter, /Evidencia JSON/);
});
check('1008 validation evidence downloads parsed JSON, not an auth-gate HTML page', () => {
  // In embedded AI Studio previews, direct navigation to result.json may return
  // an authentication HTML page saved under a .json filename. Keep the
  // intentionally local JSON evidence downloader; do not confuse it with the
  // separate Kronos checkpoint download that also uses Blob.
  const start = validationCenter.indexOf('function downloadJobEvidence(job: ValidationJob)');
  const end = validationCenter.indexOf('export const ResearchValidationCenter', start);
  assert.ok(start >= 0 && end > start, 'local evidence downloader must exist');
  const downloader = validationCenter.slice(start, end);
  assert.match(downloader, /job\.result == null/);
  assert.match(downloader, /JSON\.stringify\(payload, null, 2\)/);
  assert.match(downloader, /new Blob\(/);
  assert.match(downloader, /application\/json/);
  assert.match(downloader, /URL\.createObjectURL\(blob\)/);
  assert.match(downloader, /link\.download = filename/);
  assert.match(validationCenter, /onClick=\{\(\) => downloadJobEvidence\(job\)\}/);
  assert.doesNotMatch(validationCenter, /href=\{\x60\$\{BASE\}\/jobs\/\$\{[^}]+\}\/result\.json\x60\}/);
});
check('1009 replay export uses the dedicated browser-storage JSON helper', () => {
  assert.match(replayJsonControls, /downloadJsonFile/);
  assert.doesNotMatch(replayJsonControls, /URL\.revokeObjectURL/);
});
check('1010 browser-storage JSON helper does not revoke the Blob URL synchronously', () => {
  const click = jsonDownload.indexOf('anchor.click()');
  const timeout = jsonDownload.indexOf('window.setTimeout');
  const revoke = jsonDownload.lastIndexOf('URL.revokeObjectURL(url)');
  assert.ok(click >= 0 && timeout > click && revoke > timeout);
});
check('1011 replay export keeps transient mobile user activation until downloadJsonFile', () => {
  const start = replayJsonControls.indexOf('const exportSession = () =>');
  const download = replayJsonControls.indexOf('downloadJsonFile(', start);
  assert.ok(start >= 0 && download > start);
  const beforeDownload = replayJsonControls.slice(start, download);
  assert.doesNotMatch(beforeDownload, /\bawait\s+|requestAnimationFrame\s*\(/);
});
check('1012 actionable decision is rendered before cash and secondary technical detail', () => {
  const headline = interactive.indexOf('<MarketUtilityDashboard');
  const cash = interactive.indexOf('Papel del cash');
  assert.ok(headline >= 0 && cash > headline);
});
check('1013 actionable dashboard waits for portfolio health to finish', () => {
  assert.match(interactive, /!positionHealthLoading && positionHealth != null && <MarketUtilityDashboard/);
  assert.match(interactive, /Decisión operativa bloqueada/);
});
check('1014 real deployable capital can remain exactly zero', () => {
  assert.match(interactive, /return Math\.max\(0,/);
  assert.doesNotMatch(interactive, /return Math\.max\(1, \(p\.stagedCapitalPlan/);
  assert.match(interactive, /NO_DEPLOYABLE_CAPITAL_ANALYTICAL_WEIGHTS_ONLY/);
});
check('1015 guardrails do not launch a parallel client historical replay', () => {
  assert.doesNotMatch(guardrails, /CausalUniverseBacktestEngine|MixedInstrumentCausalReplayEngine|calculateHistorical|initialCapital:/);
  assert.match(guardrails, /La investigación histórica se hace en el replay integrado/);
});
check('1016 dashboard calculates the portfolio decision exactly once for actionable children', () => {
  assert.match(marketDashboard, /const portfolioDecision = useMemo\(\(\) => evaluatePortfolioDecision/);
  assert.match(marketDashboard, /<CurrentOpportunityAlertsPanel[\s\S]*portfolioDecision=\{portfolioDecision\}/);
  assert.doesNotMatch(alerts, /evaluatePortfolioDecision\(/);
  assert.doesNotMatch(registration, /evaluatePortfolioDecision\(/);
  assert.doesNotMatch(execution, /evaluatePortfolioDecision\(/);
});
check('1017 canonical portfolio snapshot is memoized to keep plan identity stable', () => {
  assert.match(marketDashboard, /const portfolio = useMemo\(\(\) => UserPortfolioService\.load\(\)/);
  assert.match(marketDashboard, /Date\.now\(\)-based execution-line IDs/);
});
check('1018 dashboard creates one tax-aware executable plan from the canonical decision', () => {
  assert.match(marketDashboard, /buildPortfolioExecutionPlan\(/);
  assert.match(marketDashboard, /applyTaxAwareExecutionOverlay\(/);
  assert.match(marketDashboard, /executionPlan=\{executionPlan\}/);
  assert.doesNotMatch(registration, /buildPortfolioExecutionPlan\(/);
  assert.doesNotMatch(execution, /buildPortfolioExecutionPlan\(/);
});
check('1019 headline uses executable BUY SELL TRANSFER lines rather than theoretical actions', () => {
  assert.match(alerts, /executionPlan\.lines\.filter/);
  assert.match(alerts, /line\.action === 'BUY_ETF'/);
  assert.match(alerts, /line\.action === 'SELL_ETF'/);
  assert.match(alerts, /line\.action === 'TRANSFER_FUND'/);
  assert.match(alerts, /Asignación motor \{theoreticalBuyAmount\.toFixed\(2\)\} € · compras \{executableBuyAmount\.toFixed\(2\)\} € · traspasos \{executableTransferAmount\.toFixed\(2\)\} €/);
  assert.match(alerts, /const executableTransferAmount = transferLines\.reduce\(/);
  assert.match(alerts, /const executableBuyAmount = buyLines\.reduce\(/);
});
check('1020 theoretical movement suppressed by costs or tax is labeled REVIEW, not executable', () => {
  assert.match(alerts, /line\.action === 'REVIEW'/);
  assert.match(alerts, /no son orden ejecutable hoy/);
  assert.match(execution, /SIN ORDEN EJECUTABLE · HAY PUNTOS A REVISAR/);
});
check('1021 headline cannot call a parallel rotation or portfolio engine', () => {
  assert.doesNotMatch(alerts, /\bPortfolioRotationReviewEngine\s*[.(]/);
  assert.doesNotMatch(alerts, /\bPortfolioDecisionEngine\s*[.(]/);
  assert.doesNotMatch(alerts, /\bevaluatePortfolioDecision\s*\(/);
  assert.match(alerts, /portfolioDecision: PortfolioDecisionResult/);
  assert.match(alerts, /executionPlan: PortfolioExecutionPlan/);
});
check('1022 registration accepts only executable purchases from the same plan', () => {
  assert.match(registration, /executionPlan\.lines\.filter/);
  assert.match(registration, /BUY_ETF/);
  assert.match(registration, /SUBSCRIBE_FUND/);
  assert.doesNotMatch(registration, /PortfolioCandidateGate|InvestmentDecisionEngine/);
});
check('1023 execution detail cannot rebuild the candidate gate or decision', () => {
  assert.doesNotMatch(execution, /PortfolioCandidateGate|evaluatePortfolioDecision|StrategyConsensusEngine/);
  assert.match(execution, /executionPlan: PortfolioExecutionPlan/);
});
check('1024 headline explains the complete canonical decision path', () => {
  for (const token of ['AssetUniverseScanner', 'Top64 dinámico', 'PortfolioCandidateGate', 'InvestmentDecisionEngine', 'evaluatePortfolioDecision', 'CORE_GATE_V1', 'CORE_ARCHITECTURE_V1']) {
    assert.ok(alerts.includes(token), `missing decision path token ${token}`);
  }
  assert.match(alerts, /Política productiva:/);
  assert.match(alerts, />LEGACY</);
});
check('1025 future-forward frozen manifest still includes runner and durable state store', () => {
  assert.match(futureForwardProtocol, /scripts\/qualityAllocationDynamicFutureForwardV1CheckpointLive\.ts/);
  assert.match(futureForwardProtocol, /scripts\/qualityAllocationDynamicFutureForwardV1StateStore\.ts/);
});
check('1026 mobile interaction baseline is explicitly present in the canonical stylesheet', () => {
  const css = read('src/index.css');
  assert.match(css, /touch-action:\s*manipulation/);
  assert.match(css, /\.touch-target/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});
check('1027 ResearchValidationCenter exposes one-click quick closure without replay or checkpoint', () => {
  const start = validationRoutes.indexOf("id: 'product-surface-closure-v1'");
  const end = validationRoutes.indexOf("id: 'quality-allocation-dynamic-future-forward-v1'", start);
  assert.ok(start >= 0 && end > start);
  const block = validationRoutes.slice(start, end);
  const stepsStart = block.indexOf('steps: [');
  assert.ok(stepsStart >= 0);
  const stepsBlock = block.slice(stepsStart);
  for (const token of ['tests/productSurfaceClosureV1.unit.ts', 'tests/privateUserSecurity.unit.ts', 'tests/productDecisionSurface.unit.ts', 'tests/portfolioExecutionPlan.unit.ts', 'tests/userPortfolio.unit.ts', 'tests/portfolioPositionHealth.unit.ts', 'tests/brokerAvailability.unit.ts', 'tests/taxAwareExecutionOverlay.unit.ts']) {
    assert.ok(stepsBlock.includes(token), `missing quick closure step ${token}`);
  }
  assert.match(stepsBlock, /args: \['run', 'lint'\]/);
  assert.doesNotMatch(stepsBlock, /Checkpoint prospectivo|qualityAllocationDynamicFutureForwardV1CheckpointLive|replay-results/);
});
check('1028 historical replay worker hydrates transferred DYNAMIC identities before running the existing replay', () => {
  assert.match(replayWorker, /hydrateDynamicPortfolioDiscoveryCatalog\(rest\.catalog\)/);
  assert.match(replayWorker, /sourceDataset = dataset; configuration = rest/);
});
check('1029 Trading admin mutations are server-authorized and auditable without exposing private portfolios', () => {
  assert.match(authSecurity, /token\.isAdmin === true/);
  assert.match(accountRoutes, /accountRouter\.get\('\/admin\/audit-log'/);
  assert.match(accountRoutes, /ADMIN_AUDIT_COLLECTION = 'admin_audit_log'/);
  assert.match(accountRoutes, /writeAdminAudit\(admin, 'USER_CREATED'/);
  assert.match(accountRoutes, /writeAdminAudit\(admin, 'USER_UPDATED'/);
  assert.match(accountRoutes, /writeAdminAudit\(admin, 'USER_DELETED'/);
  assert.doesNotMatch(accountRoutes, /admin\/users\/:uid\/state/);
});
check('1030 Trading account creation rolls back an incomplete managed-user bootstrap', () => {
  assert.match(accountRoutes, /ADMIN_USER_CREATE_ROLLBACK_FAILED/);
  assert.match(accountRoutes, /recursiveDelete\(db\.doc\(`users\/\$\{createdUid\}`\)\)/);
  assert.match(accountRoutes, /auth\.deleteUser\(createdUid\)/);
});
check('1031 existing Trading admin surface keeps confirmations and generated links inside the app', () => {
  assert.match(accountRoutes, /emailVerified: user\.emailVerified/);
  assert.match(accountApi, /loadAdminAudit/);
  assert.match(adminUsersPanel, /Actividad administrativa reciente/);
  assert.match(adminUsersPanel, /Promise\.allSettled/);
  assert.match(adminUsersPanel, /auditError/);
  assert.match(adminUsersPanel, /pendingAction/);
  assert.match(adminUsersPanel, /Confirmar acción/);
  assert.match(adminUsersPanel, /generatedLink/);
  assert.doesNotMatch(adminUsersPanel, /window\.confirm\s*\(/);
});
check('1032 Trading user runtime remains independent from the Cubetos reference application', () => {
  for (const runtimeSource of [accountRoutes, accountApi, adminUsersPanel, authSecurity]) {
    assert.doesNotMatch(runtimeSource, /Cubetos-y-balsas-sincronizado|calculator_cubetos|technical_report_pdf|reportCredits/);
  }
});
check('1033 managed-user access revocation cannot silently no-op and propagates to an already-open session', () => {
  assert.match(accountRoutes, /ADMIN_ACCESS_REQUIRES_DEMOTION_FIRST/);
  assert.match(accountRoutes, /resolveManagedUserPatch/);
  assert.match(accountRoutes, /ADMIN_USER_PROFILE_SYNC_FAILED/);
  assert.match(accountRoutes, /accountRouter\.get\('\/session-status'/);
  assert.match(accountApi, /loadAccountSessionStatus/);
  assert.match(adminUsersPanel, /!self && !row\.isAdmin/);
  assert.match(adminUsersPanel, /Un ADMIN siempre tiene acceso/);
  assert.match(secureAppGate, /ACCESS_REVALIDATION_MS/);
  assert.match(secureAppGate, /loadAccountSessionStatus\(user\)/);
  assert.match(secureAppGate, /document\.addEventListener\('visibilitychange'/);
  assert.match(secureAppGate, /cloudSyncStopRef/);
  assert.match(secureAppGate, /stopCloudSync\(\);[\s\S]*clearPrivateLocalState\(\)/);
});
check('1034 backend portfolio alerts cannot create a parallel rotation recommendation', () => {
  assert.match(portfolioManagementAlerts, /PortfolioPositionHealthService/);
  assert.match(portfolioManagementAlerts, /PortfolioPositionHealthService\.evaluate\(input\.portfolio, gatedScan, input\.cashBenchmarkAnnualPct, \{/);
  assert.match(portfolioManagementAlerts, /executionHistory: input\.executionHistory/);
  assert.match(portfolioManagementAlerts, /taxLotsByTicker: input\.taxLots/);
  assert.doesNotMatch(portfolioManagementAlerts, /classifyPositionHealth\(|function pathContext\(/);
  assert.match(portfolioManagementAlerts, /action === 'ADD' \|\| action === 'WATCH' \|\| action === 'REDUCE' \|\| action === 'EXIT'/);
  assert.doesNotMatch(portfolioManagementAlerts, /PortfolioRotationReviewEngine|ROTATE_NOW|rotationEvent/);
  assert.doesNotMatch(telegramNotifier, /rotationEvent|• ROTAR/);
});

check('1035 unverified historical financing cannot appear as real portfolio performance', () => {
  // Manual portfolio entries are not proof of new cash arriving on their purchase date.
  assert.match(portfolioEvolution, /externalContributionEur: 0, cashDeltaEur: -fund\.investedEur/);
  // Any balance top-up fabricated from incomplete historical flow records is audited.
  assert.match(portfolioEvolution, /inferredContributionsEur \+= external/);
  // The live stored liquidity and the reconstructed cash MUST reconcile before charts,
  // historical capital or performance are displayed.
  assert.match(portfolioEvolution, /last\.cashEur - registeredLiquidityEur/);
  assert.match(portfolioEvolution, /Math\.abs\(cashReconciliationGapEur\) <= 1/);
  assert.match(portfolioEvolution, /inferredContributionsEur < 0\.005/);
  assert.match(portfolioEvolution, /result\?\.inferredEvents === 0/);
  assert.match(portfolioEvolution, /last && !evidenceReconciled/);
  assert.match(portfolioEvolution, /HISTÓRICO NO CONCILIADO · rentabilidad N\/D/);
  assert.match(portfolioEvolution, /last && evidenceReconciled/);
  // Current fund market value and current liquidity must both match the reconstructed endpoint.
  assert.match(portfolioEvolution, /last\.investedEur - currentInvestedEur/);
  assert.match(portfolioEvolution, /Math\.abs\(investedReconciliationGapEur\) <= 1/);
  assert.match(userPortfolioPanel, /currentInvestedEur=\{missingValuations === 0 && provisionalFundValuations === 0 \? investedEur : null\}/);
  // Cost basis for existing funds must not be confused with cash awaiting investment.
  assert.match(userPortfolioPanel, /fundRecordedCostEur = funds\.reduce/);
  assert.match(userPortfolioPanel, /fundUnrealizedDifferenceEur/);
  // A passive chart must never persist a baseline or credit an unverified benchmark yield.
  assert.doesNotMatch(portfolioEvolution, /PortfolioCashFlowHistoryService\.ensureBaseline/);
  assert.doesNotMatch(portfolioEvolution, /creditedInterestEur|pendingInterestEur|cashAnnualPct|cashInterestEur/);
  assert.match(portfolioEvolution, /externalContributionEur: 0, cashDeltaEur: -lot\.acquisitionCostEur/);
});

check('1036 volume evidence stays inside opt-in audit of one production decision', () => {
  assert.match(priceVolumeEvidenceSource, /authority: 'RESEARCH_ONLY'/);
  assert.match(priceVolumeEvidenceSource, /institutionalBuyerIdentified: false/);
  assert.match(priceVolumeEvidenceSource, /if \(input\.provenance !== 'REAL'\)/);
  assert.match(priceVolumeEvidenceSource, /bar\.timestamp\.slice\(0, 10\) <= input\.informationDate/);
  assert.match(marketUtilityDashboard, /if \(!h2ResearchEnabled\) return null/);
  assert.match(marketUtilityDashboard, /assessPriceVolumeEvidence\(/);
  assert.match(marketUtilityDashboard, /priceVolumeEvidence: priceVolumeResearch/);
  assert.match(marketUtilityDashboard, /const portfolioDecision = useMemo/);
  assert.match(marketUtilityDashboard, /const executionPlan = useMemo/);
  assert.match(interactive, /candidateGate=\{candidateGate\}/);
  assert.doesNotMatch(priceVolumeEvidenceSource, /PortfolioCandidateGate|InvestmentDecisionEngine|PortfolioDecisionEngine|buildPortfolioExecutionPlan|applyPortfolioExecutionLine/);
});

check('1037 actionable zero-order explanation reuses product gate without a parallel recommendation', () => {
  assert.match(interactive, /setCandidateGate\(gate\); setScan\(\{ scan: gate\.scan, rawScan, cashRevision, cashBenchmarkAnnualPct \}\)/);
  assert.match(interactive, /scanReceipt\?\.rawScan === rawScan/);
  assert.match(interactive, /scanReceipt\.cashRevision === cashRevision/);
  assert.match(interactive, /scanReceipt\.cashBenchmarkAnnualPct === cashBenchmarkAnnualPct/);
  assert.match(interactive, /storedCandidateGate\?\.scan === scan/);
  for (const binding of ['decisionReceipt?.scan === scan','decisionReceipt.capital === capital','decisionReceipt.riskProfile === riskProfile','decisionReceipt.horizon === horizon','decisionReceipt.cashRevision === cashRevision','decisionReceipt.cashBenchmarkAnnualPct === cashBenchmarkAnnualPct']) assert.ok(interactive.includes(binding),binding);
  assert.match(interactive, /setResult\(\{ result: next, scan, capital, riskProfile, horizon, cashRevision, cashBenchmarkAnnualPct: CashBenchmarkService\.load\(\) \}\)/);
  assert.match(interactive, /candidateGate=\{candidateGate\}/);
  assert.match(marketDashboard, /<CurrentOpportunityAlertsPanel scan=\{scan\} candidateGate=\{candidateGate\}/);
  assert.match(alerts, /candidateGate: PortfolioCandidateGateResult \| null/);
  assert.match(alerts, /candidateGate\.scan !== scan/);
  assert.match(alerts, /gateExplanation\.reasons\.slice\(0, 4\)/);
  assert.match(alerts, /Por qué hoy no se invierte el capital disponible/);
  assert.match(alerts, /aproximación basada en momentum histórico de 120 sesiones/);
  assert.match(alerts, /OUTSIDE_DYNAMIC_MARKET_SHORTLIST/);
  assert.doesNotMatch(alerts, /PortfolioCandidateGate\.apply\(/);
});

check('1038 a failed/in-flight refresh clears stale actionable orders before new market data arrives', () => {
  const start = interactive.indexOf('const refreshMarket = async');
  const end = interactive.indexOf('\n  useEffect(() => {', start);
  assert.ok(start > 0 && end > start);
  const refresh = interactive.slice(start, end);
  const startScan = refresh.indexOf('AssetUniverseScanner.scan(');
  for (const clear of ['setRawScan(null)', 'setScan(null)', 'setCandidateGate(null)', 'setResult(null)', 'setPositionHealth(null)']) {
    const at = refresh.indexOf(clear);
    assert.ok(at >= 0 && at < startScan, 'missing pre-refresh fail-closed '+clear);
  }
  assert.match(refresh, /marketRefreshInFlight\.current = true/);
  assert.match(refresh, /marketRefreshInFlight\.current = false/);
  assert.match(interactive, /No se presentan órdenes operativas/);
  assert.match(interactive, /scan && result && !positionHealthLoading && positionHealth != null && <MarketUtilityDashboard/);
});

check('1039 both manual portfolio registration paths require explicit broker confirmation', () => {
  assert.match(registration, /if \(!confirmedAtBroker\[line\.id\]\)/);
  assert.match(registration, /disabled=\{unavailable \|\| !confirmedAtBroker\[line\.id\]\}/);
  assert.match(registration, /MyInvestor ya ha ejecutado esta operación/);
  assert.match(registration, /activeConfirmations\.current\.get\(line\.id\) !== confirmation/);
  assert.match(registration, /currentPlan\.current !== confirmation\.plan/);
  assert.match(registration, /const draft = confirmation\.draft/);
  const registerCode = registration.slice(registration.indexOf('const register ='));
  const consumeIndex = registerCode.indexOf('activeConfirmations.current.delete(line.id)');
  assert.ok(consumeIndex >= 0 && consumeIndex < registerCode.indexOf('PortfolioStateExecutionService.execute(actualLine)'));

  assert.match(registration, /setConfirmedAtBroker\(previous => \(\{ \.\.\.previous, \[line\.id\]: false \}\)\)/);
  assert.match(execution, /if \(brokerConfirmedLineId !== line\.id\)/);
  assert.match(execution, /disabled=\{brokerConfirmedLineId !== line\.id\}/);
  assert.match(execution, /He comprobado que MyInvestor ya ha ejecutado esta operación/);
  assert.match(execution, /activeConfirmation\.current !== confirmation/);
  assert.match(execution, /currentPlan\.current !== confirmation\.plan/);
  assert.match(execution, /const draft = confirmation\.draft/);
  const applyCode=execution.slice(execution.indexOf('const applyLine ='));
  const settlementConsume=applyCode.indexOf('clearConfirmation();',applyCode.indexOf('const actualLine:'));
  assert.ok(settlementConsume >= 0 && settlementConsume < applyCode.indexOf('PortfolioStateExecutionService.execute(actualLine)'));

});

check('1040 lack of accepted REAL quotes cannot masquerade as no investment opportunity', () => {
  assert.match(interactive, /label: 'MERCADO SIN DATOS VERIFICABLES'/);
  assert.match(interactive, /NO_ACCEPTED_REAL_MARKET_DATA/);
  assert.match(interactive, /hasAcceptedMarketData = scan\.candidates\.some\(candidate => candidate\.status === 'ACCEPTED'\)/);
  assert.match(interactive, /cashRole\(result, candidateGate\?\.eligibleCount \?\? null, \(rawScan\?\.accepted \?\? 0\) > 0\)/);
  assert.match(interactive, /100% corresponde al capital para nuevas operaciones, no a toda tu cartera/);
});

check('1041 detailed execution records actual settlements and buys use the single actual-purchase form', () => {
  assert.match(execution, /\['SELL_ETF', 'REDEEM_FUND', 'TRANSFER_FUND'\]\.includes\(line\.action\)/);
  assert.match(execution, /const actualLine: PortfolioExecutionPlan\['lines'\]\[number\]/);
  assert.match(execution, /amountEur: Number\(draft\.amount\)/);
  assert.match(execution, /shares: line\.action === 'SELL_ETF' \? Number\(draft\.shares\)/);
  assert.match(execution, /estimatedFeeEur: line\.action === 'SELL_ETF' \? Number\(draft\.fee\)/);
  assert.match(execution, /PortfolioStateExecutionService\.execute\(actualLine\)/);
  assert.match(execution, /const clearConfirmation = \(\) => \{\s*activeConfirmation\.current = null;\s*setBrokerConfirmation\(null\);/);
  assert.match(execution, /href="#register-real-purchase"/);
  assert.match(execution, /onChange=\{event => editSettlement\(line,/);
  assert.match(execution, /La estimación fiscal del plan puede cambiar con la ejecución real/);
});

check('1042 production build identifies exact source SHA or explicitly reports it as unverified', () => {
  assert.match(packageManifest, /node scripts\/writeBuildIdentity\.mjs/);
  assert.match(buildIdentityScript, /GITHUB_SHA/);
  assert.match(buildIdentityScript, /git\(\['rev-parse', '--verify', 'HEAD'\]\)/);
  assert.match(buildIdentityScript, /git\(\['status', '--porcelain', '--untracked-files=no'\]\)/);
  assert.match(buildIdentityScript, /commitSha: null, provenance: 'UNVERIFIED_BUILD_SOURCE'/);
  assert.match(serverEntrypoint, /app\.get\('\/api\/health', async/);
  assert.match(serverEntrypoint, /buildCommitSha, buildProvenance/);
  assert.match(serverEntrypoint, /process\.env\.NODE_ENV === 'production'/);
});

check('1043 replay worker declares its diagnostic version before execution and preserves report in both export carriers', () => {
  const panel = read('src/components/HistoricalReplayProgressivePanel.tsx');
  assert.match(replayWorker, /researchPriceVolumeVersion: REPLAY_WAIT_PRICE_VOLUME_VERSION/);
  assert.match(panel, /response.researchPriceVolumeVersion !== REPLAY_WAIT_PRICE_VOLUME_VERSION/);
  assert.match(panel, /result.researchPriceVolumeOutcomes\?\.version !== REPLAY_WAIT_PRICE_VOLUME_VERSION/);
  assert.match(replayWorker, /auditCarrier.auditExtensions = \{[\s\S]*?researchPriceVolumeOutcomes/);
  assert.match(replayJsonControls, /auditExtensions\?\.researchPriceVolumeOutcomes/);
  assert.match(replayJsonControls, /researchPriceVolumeOutcomes \? \{ researchPriceVolumeOutcomes \}/);
});

check('1044 retired legacy UI cannot be reintroduced as source entry', () => {
  const retired = [
    'src/App.tsx',
    'src/components/AlertsManager.tsx',
    'src/components/ArchitectureViewer.tsx',
    'src/components/EducationalHub.tsx',
    'src/components/LegalTaxDisclaimerModal.tsx',
    'src/components/MarketTracker.tsx',
    'src/components/MyInvestorModal.tsx',
    'src/components/Navbar.tsx',
    'src/components/PaperTradingModal.tsx',
    'src/components/RiskAnalysisCenter.tsx'
  ];
  // Some hosted GitHub syncs overwrite added/modified paths but retain deleted
  // files. An exact inert module is a temporary synchronization tombstone, not
  // an accepted copy of the retired UI. Reject any other source, even unused.
  const tombstone = '// CUSTODIA_RETIRED_SYNC_TOMBSTONE: intentionally inert; do not restore legacy UI.\nexport {};';
  for (const file of retired) {
    if (!existsSync(file)) continue;
    assert.equal(read(file).replace(/\r\n/g, '\n').trim(), tombstone,
      `${file}: stale legacy code remains; synchronize the inert tombstone from GitHub main`);
  }
  const compatibilityEntry = read('src/main.tsx').replace(/^\s*\/\/.*$/gm, '').trim();
  assert.equal(compatibilityEntry, "import './decisionMain';");
  assert.match(decisionMain, /<SecureAppGate>/);
  assert.match(read('src/portfolioMain.tsx'), /<SecureAppGate>/);
  assert.match(read('portfolio.html'), /src\/portfolioMain\.tsx/);
  assert.match(legacyHtml, /window\.location\.replace\('\/'\)/);
});

console.log(`Product surface closure V1: ${passed}/44 invariants passed.`);
