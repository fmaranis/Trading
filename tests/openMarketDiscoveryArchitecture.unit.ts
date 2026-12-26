import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function source(file: string): string { return fs.readFileSync(path.resolve(process.cwd(), file), 'utf8'); }

const domain = source('src/investment/decision/openMarketDiscoveryV1.ts');
const core = source('src/investment/decision/coreEligibilityV2.ts');
const routes = source('server/assetDiscoveryRoutes.ts');
const live = source('scripts/openMarketDiscoveryV1Live.ts');
const replay = source('src/investment/decision/dynamicHistoricalReplayCore.ts');
const scanner = source('src/investment/decision/assetUniverseScanner.ts');
const gate = source('src/investment/decision/portfolioCandidateGate.ts');
const validationUi = source('src/components/ResearchValidationCenter.tsx');

assert.match(domain, /OPEN_MARKET_DISCOVERY_V1_QUERIES/);
assert.match(domain, /historicalPointInTimeSafe: false/);
assert.match(domain, /Survivorship bias is not fully removed/);
assert.match(domain, /Historical replay may use only a frozen catalogue/);
assert.match(routes, /\/open-universe/);
assert.match(routes, /YAHOO_LIVE_QUERY_SWEEP/);
assert.match(routes, /OPEN_SWEEP_CACHE_MS/);
assert.match(live, /mergeOpenMarketAssets\(EUR_PORTFOLIO_DISCOVERY_UNIVERSE, discovery\.assets\)/);
assert.match(live, /AssetUniverseScanner\.scan/);
assert.match(live, /PortfolioCandidateGate\.apply/);
assert.match(live, /auditCoreEligibilityV2/);
assert.match(live, /retrospectiveYahooSearchAllowed: false/);
assert.match(core, /SHADOW_AUDIT_NOT_PRODUCTION_GATE/);
assert.match(core, /minimumHistoryBars: 756/);
assert.match(core, /minimumMedianDailyTurnoverEur: 250_000/);
assert.match(scanner, /sourceType: 'REAL'/);
assert.match(gate, /PortfolioCandidateGate/);
// The consumed discovery validation has an archived, read-only entry, not a live result card.
const validationRoutes = source('server/researchValidationRoutes.ts');
assert.match(validationRoutes, /archivedJob\(\s*'open-market-discovery-v1-validation',[\s\S]{0,600}'OPEN_MARKET_DISCOVERY_V1_LIVE_RESULT'\s*\)/);
assert.match(validationRoutes, /return \{ id, name, description, marker, visibility: 'ARCHIVED', historyLabel, steps: \[\] \}/);
assert.match(validationRoutes, /JOBS\.filter\(job => job\.visibility === 'ARCHIVED'\)\.map/);
assert.match(validationRoutes, /job\.visibility === 'ARCHIVED'\) \{ res\.status\(409\)\.json\(\{ error: 'VALIDATION_ARCHIVED_READ_ONLY'/);
assert.match(validationUi, /setHistory\(Array\.isArray\(payload\.history\) \? payload\.history : \[\]\)/);
assert.match(validationUi, /history\.map\(item =>/);
assert.match(validationUi, /\{item\.label\}/);
assert.match(validationUi, /Histórico de investigación/);
assert.doesNotMatch(validationUi, /Se muestra únicamente la validación Forward Risk vigente/);

// Critical anti-lookahead boundary: the historical replay engine must never call
// current Yahoo discovery to reconstruct a past universe.
assert.doesNotMatch(replay, /asset-discovery/);
assert.doesNotMatch(replay, /open-universe/);
assert.match(replay, /bars\.length < input\.minimumBars/);

console.log('openMarketDiscoveryArchitecture.unit: PASS');
