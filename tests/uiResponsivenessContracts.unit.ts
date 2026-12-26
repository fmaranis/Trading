import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`✓ ${name}`);
}

const singleAsset = readFileSync('src/components/SingleAssetResearchPanel.tsx', 'utf8');
const researchLab = readFileSync('src/components/InvestmentResearchLab.tsx', 'utf8');
const decisionCenter = readFileSync('src/components/InteractiveInvestmentDecisionCenter.tsx', 'utf8');
const marketDashboard = readFileSync('src/components/MarketUtilityDashboard.tsx', 'utf8');
const currentOpportunity = readFileSync('src/components/CurrentOpportunityAlertsPanel.tsx', 'utf8');
const historicalReplayPanel = readFileSync('src/components/HistoricalDecisionReplayPanel.tsx', 'utf8');
const historicalProgressive = readFileSync('src/components/HistoricalReplayProgressivePanel.tsx', 'utf8');
const historicalAuditJsonControls = readFileSync('src/components/HistoricalAuditJsonControls.tsx', 'utf8');
const historicalAuditWorker = readFileSync('src/workers/historicalReplayAudit.worker.ts', 'utf8');
const server = readFileSync('server.ts', 'utf8');
const userPortfolio = readFileSync('src/components/UserPortfolioPanel.tsx', 'utf8');
const portfolioEvolution = readFileSync('src/components/PortfolioEvolutionChart.tsx', 'utf8');

test('961 ticker/ISIN draft is isolated from the heavy chart state', () => {
  assert.match(singleAsset, /const \[draftSymbol, setDraftSymbol\] = useState\(currentSymbol\)/);
  assert.match(singleAsset, /setDraftSymbol\(e\.target\.value\.toUpperCase\(\)\)/);
});

test('962 research screen does not auto-run NVDA when opened without an explicit asset', () => {
  assert.doesNotMatch(singleAsset, /analyzeSymbol\(['"]NVDA['"]\)/);
});

test('963 individual research only auto-runs when requestedSymbol is explicit', () => {
  assert.match(singleAsset, /const clean = requestedSymbol\?\.trim\(\)\.toUpperCase\(\);/);
  assert.match(singleAsset, /if \(clean\) void analyzeSymbol\(clean\)/);
});

test('964 external holdout scan is user-triggered rather than a mount effect', () => {
  assert.match(researchLab, /const loadExternalScan = async \(\) =>/);
  assert.match(researchLab, /Cargar validación externa/);
  assert.doesNotMatch(researchLab, /useEffect\(\(\) => \{[\s\r\n]*[^}]*AssetUniverseScanner\.scan\(EUR_VALIDATION_HOLDOUT_UNIVERSE/);
});

test('965 live decision scan uses the bounded three-year window', () => {
  assert.match(decisionCenter, /function liveDecisionHistoryStart\(\)/);
  assert.match(decisionCenter, /setUTCFullYear\(d\.getUTCFullYear\(\) - 3\)/);
  assert.match(decisionCenter, /EUR_PORTFOLIO_DISCOVERY_UNIVERSE,[\s\S]{0,120}liveDecisionHistoryStart\(\)/);
  assert.doesNotMatch(decisionCenter, /sevenYearsAgo/);
});

test('966 long-history robustness remains separate from the live-window change and uses one historical UI', () => {
  assert.match(researchLab, /HistoricalReplayProgressivePanel/);
  assert.doesNotMatch(researchLab, /<HistoricalDecisionReplayPanel/);
  assert.doesNotMatch(decisionCenter, /HistoricalDecisionReplayEngine|DynamicHistoricalReplayEngine/);
});

test('967 mobile research keeps a real manual text input without datalist interception', () => {
  assert.match(singleAsset, /id="research-symbol-input"/);
  assert.match(singleAsset, /type="text"/);
  assert.match(singleAsset, /inputMode="text"/);
  assert.doesNotMatch(singleAsset, /<datalist|list="research-symbol-suggestions"/);
});

test('968 catalog suggestions are unified in the same interactive search box', () => {
  assert.match(singleAsset, /filteredSuggestions/);
  assert.match(singleAsset, /selectSymbol/);
  assert.match(singleAsset, /filteredSuggestions\.map\(item =>/);
  assert.match(singleAsset, /buscador y listado/);
});

test('969 research uses one search/analyzer surface instead of parallel catalog and radar search boxes', () => {
  assert.equal((researchLab.match(/<SingleAssetResearchPanel/g) ?? []).length, 1);
  assert.doesNotMatch(researchLab, /Explorar catálogo ampliado/);
  assert.doesNotMatch(researchLab, /Filtrar ticker, nombre o categoría/);
  assert.match(researchLab, /Buscador único/);
  assert.match(researchLab, /No se crean buscadores paralelos para la misma tarea/);
});

test('970 ranking candidates route back into the same analyzer instead of opening another module', () => {
  assert.match(researchLab, /const openAsset = \(symbol: string\) =>/);
  assert.match(researchLab, /setSelectedSymbol\(symbol\.toUpperCase\(\)\)/);
  assert.match(researchLab, /onClick=\{\(\) => openAsset\(c\.asset\.ticker\)\}/);
  assert.match(researchLab, /Ranking y oportunidades del mismo estudio/);
});

test('971 portfolio surface starts from one action-first decision', () => {
  assert.match(currentOpportunity, /Decisión ejecutable de hoy/);
  assert.match(currentOpportunity, /<h2[^>]*>\{headline\}<\/h2>/);
  assert.match(currentOpportunity, /HOY: INVERTIR/);
  assert.match(currentOpportunity, /HOY: NO MOVER DINERO/);
  assert.match(currentOpportunity, /const pendingLines = executionPlan\.lines\.filter\(line => line\.status === 'PENDING'\)/);
  assert.match(currentOpportunity, /const buyLines = pendingLines\.filter/);
  assert.match(currentOpportunity, /const executableSales = portfolioDecision\.existingPositions[\s\S]*?positionLine\(sellLines, position\)/);
  assert.match(currentOpportunity, /const sellLines = pendingLines\.filter/);
  assert.match(currentOpportunity, /const transferLines = pendingLines\.filter/);
  assert.match(currentOpportunity, /HOY: TRASPASAR/);
  assert.doesNotMatch(currentOpportunity, /Dónde pondría dinero hoy/);
});

test('972 unfunded opportunities are secondary rather than competing recommendations', () => {
  assert.match(currentOpportunity, /unfundedAlerts\.length > 0 && <details/);
  assert.match(currentOpportunity, /Otras oportunidades válidas que no reciben capital/);
  assert.match(currentOpportunity, /const fundedAssetIds = new Set\(portfolioDecision\.contributions\.map/);
  assert.match(currentOpportunity, /alerts\.filter\(alert => !fundedAssetIds\.has\(alert\.assetId\)\)/);
  assert.match(currentOpportunity, /la decisión final no le asigna capital/);
});

test('973 duplicate execution plan is demoted inside explanation details', () => {
  assert.match(marketDashboard, /<CurrentOpportunityAlertsPanel[\s\S]*<details[\s\S]*PortfolioExecutionPlanPanel/);
  assert.match(marketDashboard, /Los ajustes de ejecución pueden aplazar una orden, pero no crean otra estrategia/);
  assert.match(marketDashboard, /<PortfolioExecutionPlanPanel scan=\{scan\} executionPlan=\{executionPlan\}/);
});

test('974 data confidence is labelled as data quality and never presented as profit probability', () => {
  assert.doesNotMatch(decisionCenter, />Evidencia \{result\.confidence\}/);
  assert.match(decisionCenter, /Calidad de datos \{result\.confidence\}/);
  assert.match(decisionCenter, /No es probabilidad de beneficio ni convicción de una compra/);
  assert.match(decisionCenter, /<MarketUtilityDashboard[\s\S]*Datos y controles técnicos de la decisión/);
});

test('975 the recommendation itself opens the same integrated asset research surface', () => {
  assert.match(currentOpportunity, /onClick=\{\(\) => onInspectAsset\?\.\(inspectKey\)\}/);
  assert.match(currentOpportunity, /Abrir ficha, gráfica y señales/);
  assert.match(currentOpportunity, /instrumentType === 'MUTUAL_FUND' \? \(isin \?\? contribution\.ticker\) : contribution\.ticker/);
  assert.match(decisionCenter, /setResearchSymbol\(clean\)/);
  assert.match(decisionCenter, /setWorkspace\('RESEARCH'\)/);
});

test('976 buy cards explain target, already-held value and remaining amount instead of recursive cash allocation', () => {
  assert.match(currentOpportunity, /Orden ejecutable<\/div>[\s\S]{0,150}\(line\.amountEur \?\? 0\)\.toFixed\(2\)/);
  assert.match(currentOpportunity, /Objetivo teórico del motor \{contribution\.amountEur\.toFixed\(2\)\}/);
  assert.match(currentOpportunity, /contribution\.targetAssetValueEur != null && <span>Objetivo estratégico total: \{contribution\.targetAssetValueEur\.toFixed\(2\)\}/);
  assert.match(currentOpportunity, /contribution\.currentAssetValueEur != null && <span>Ya en cartera: \{contribution\.currentAssetValueEur\.toFixed\(2\)\}/);
  assert.match(currentOpportunity, /contribution\.executableTargetAssetValueEur != null && <span>Objetivo autorizado hoy por el motor: \{contribution\.executableTargetAssetValueEur\.toFixed\(2\)\}/);
});

test('977 historical validation accepts any past date and can follow decisions every session', () => {
  assert.match(historicalReplayPanel, /type="date"/);
  assert.match(historicalReplayPanel, /value="DAILY"/);
  assert.match(historicalReplayPanel, /Cada sesión · prueba más exigente/);
  assert.match(historicalReplayPanel, /Probar desde esa fecha/);
});

test('978 long historical data is loaded only on explicit replay and uses the production discovery universe', () => {
  assert.match(historicalReplayPanel, /AssetUniverseScanner\.scan\(/);
  assert.match(historicalReplayPanel, /EUR_PORTFOLIO_DISCOVERY_UNIVERSE/);
  assert.match(historicalReplayPanel, /warmupDate\(startDate\)/);
  assert.match(historicalReplayPanel, /SpanishTaxSettingsService\.load\(\)/);
  assert.match(historicalReplayPanel, /Esta prueba histórica larga solo se descarga cuando tú la ejecutas expresamente/);
});

test('979 definitive replay visibly integrates equity, operations, fees, taxes and transfers', () => {
  assert.match(historicalReplayPanel, /Evolución del dinero siguiendo las recomendaciones/);
  assert.match(historicalReplayPanel, /Operaciones y costes del camino/);
  assert.match(historicalReplayPanel, /totalEstimatedTaxEur/);
  assert.match(historicalReplayPanel, /totalTransferredEur/);
  assert.match(historicalReplayPanel, /cashBenchmarkEur/);
});

test('980 real portfolio evolution is integrated inside Mi cartera real rather than a new workspace', () => {
  assert.match(userPortfolio, /<PortfolioEvolutionChart/);
  assert.match(portfolioEvolution, /Evolución reconstruida de la cartera/);
  assert.match(portfolioEvolution, /last && evidenceReconciled &&/);
  assert.match(portfolioEvolution, /PortfolioExecutionHistoryService\.load\(\)/);
  assert.match(portfolioEvolution, /HISTÓRICO NO CONCILIADO · rentabilidad N\/D/);
  assert.match(portfolioEvolution, /inferredContributionsEur < 0\.005/);
  assert.match(portfolioEvolution, /Math\.abs\(cashReconciliationGapEur\) <= 1/);
  assert.match(portfolioEvolution, /Math\.abs\(investedReconciliationGapEur\) <= 1/);
  assert.equal((decisionCenter.match(/type Workspace = 'HOME' \| 'PORTFOLIO' \| 'RESEARCH' \| 'REPLAY'/g) ?? []).length, 1);
  assert.match(decisionCenter, /const isDecisionWorkspace = workspace === 'HOME' \|\| workspace === 'PORTFOLIO'/);
});

test('981 unified progressive historical audit exposes selectable assets, initial-signal hold comparison, position excursions and tax netting', () => {
  assert.match(researchLab, /<HistoricalReplayProgressivePanel/);
  assert.doesNotMatch(researchLab, /<HistoricalDecisionReplayPanel/);
  assert.match(historicalProgressive, /Replay histórico auditado · manual o automático/);
  assert.match(historicalProgressive, /Duración total \(meses\)/);
  assert.match(historicalProgressive, /Tramo de cálculo \(días\)/);
  assert.match(historicalProgressive, /type="number" min="1" max="365"/);
  assert.match(historicalProgressive, /Manual · revisar cada tramo/);
  assert.match(historicalProgressive, /Automático · encadenar/);
  assert.match(historicalProgressive, /Iniciar \/ continuar automático/);
  assert.match(historicalProgressive, /Pausar automático/);
  assert.match(historicalProgressive, /historical_progressive_audit_v3/);
  assert.match(historicalProgressive, /function buildPath/);
  assert.match(historicalProgressive, /result\.equityPath/);
  assert.match(historicalProgressive, /Mostrar todas/);
  assert.match(historicalProgressive, /selectedAssetId/);
  assert.match(historicalProgressive, /ASSET_COLORS/);
  assert.match(historicalProgressive, /function buildExactInitialHold/);
  assert.match(historicalProgressive, /operation\.signalDate === firstSignalDate/);
  assert.match(historicalProgressive, /Resumen final del periodo · Motor vs mantener cartera inicial/);
  assert.match(historicalProgressive, /Diferencia total vs mantener cartera inicial/);
  assert.match(historicalProgressive, /no equivale por sí sola a “alpha por mover”/);
  assert.doesNotMatch(historicalProgressive, /Valor aportado por mover la cartera/);
  assert.match(historicalProgressive, /function buildPositionSummaries/);
  assert.match(historicalProgressive, /Máx\. ganancia/);
  assert.match(historicalProgressive, /Máx\. caída/);
  assert.match(historicalProgressive, /Resultado neto/);
  assert.match(historicalProgressive, /estimatedTaxEur/);
  assert.match(historicalProgressive, /taxDeferredTransferEur/);
  assert.match(historicalProgressive, /Decisiones y señales cronológicas/);
  assert.match(historicalProgressive, /Operaciones realmente ejecutadas/);
  assert.match(historicalProgressive, /INCONSISTENCIA DE AUDITORÍA/);
  assert.match(historicalProgressive, /new Worker\(new URL\('\.\.\/workers\/historicalReplayAudit\.worker\.ts'/);
  assert.match(historicalAuditWorker, /DynamicHistoricalReplayEngine\.run/);
  assert.match(historicalAuditWorker, /truncateDataset/);
  assert.doesNotMatch(decisionCenter, /HistoricalReplayProgressivePanel/);
});

test('982 historical audit can be exported and re-imported as a complete versioned JSON session', () => {
  assert.match(researchLab, /HistoricalAuditJsonControls/);
  assert.match(researchLab, /historicalReplayMountKey/);
  assert.match(historicalAuditJsonControls, /TRADING_HISTORICAL_REPLAY_AUDIT/);
  assert.match(historicalAuditJsonControls, /Exportar prueba JSON/);
  assert.match(historicalAuditJsonControls, /Importar prueba JSON/);
  assert.match(historicalAuditJsonControls, /checkpoints/);
  assert.match(historicalAuditJsonControls, /executions/);
  assert.match(historicalAuditJsonControls, /path/);
  assert.match(historicalAuditJsonControls, /signals/);
  assert.match(historicalAuditJsonControls, /summary/);
  assert.match(historicalAuditJsonControls, /positions/);
  assert.match(historicalAuditJsonControls, /window\.confirm/);
  assert.match(historicalAuditJsonControls, /Preparar \/ reanudar/);
});

test('983 historical audit can be saved into project files for later GitHub synchronization and direct review', () => {
  assert.match(historicalAuditJsonControls, /Guardar \+ publicar para ChatGPT/);
  assert.match(historicalAuditJsonControls, /onClick=\{\(\) => void saveToProject\(\)\}/);
  assert.match(historicalAuditJsonControls, /\/api\/validation\/historical-audit\/save/);
  assert.match(historicalAuditJsonControls, /latest-chatgpt\.json y latest-chatgpt-full\.json/);
  assert.match(historicalAuditJsonControls, /body\.latestPath/);
  assert.match(server, /path\.resolve\(root, 'latest\.json'\)/);
  assert.match(server, /validation-runs\/latest-chatgpt-full\.json/);
  assert.match(server, /app\.post\('\/api\/validation\/historical-audit\/save'/);
  assert.match(server, /validation-runs/);
  assert.match(server, /latest\.json/);
  assert.match(server, /archive/);
  assert.match(server, /MAX_HISTORICAL_AUDIT_BYTES/);
  assert.match(server, /writeFile\(latestPath/);
  assert.match(server, /writeFile\(archivePath/);
});

console.log(`UI responsiveness contracts: ${passed}/23 invariants passed.`);
