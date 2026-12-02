import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_PROTOCOL as STAGE_A } from '../src/investment/decision/phase6ForwardRiskContextStageAR3Protocol';

export const PHASE6_STAGE_A_R3_PROSPECTIVE_VERSION = 'PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_PROSPECTIVE_V1' as const;
export const PHASE6_STAGE_A_R3_STATE_SCHEMA_VERSION = 1 as const;

export type Phase6StageAR3SampleState = 'NOT_OPENED' | 'OPENED_COLLECTING' | 'COLLECTION_CLOSED';
export type Phase6StageAR3ContextStatus = 'AVAILABLE' | 'UNAVAILABLE';
export type Phase6StageAR3GateStatus = 'ELIGIBLE' | 'REJECTED';

export interface Phase6StageAR3SignalObservation {
  id: string;
  informationDate: string;
  executionDate: string;
  signalInputSha256: string;
  candidateInputSha256: string;
  macroCoverageGaps: string[];
  assetId: string;
  ticker: string;
  gateStatus: Phase6StageAR3GateStatus;
  gateReason: string;
  contextStatus: Phase6StageAR3ContextStatus;
  v5VulnerabilityScorePct: number | null;
  v7OptionsScorePct: number | null;
  contextScorePct: number | null;
  highRiskContext: boolean;
  source: 'V5' | 'V7' | 'BOTH' | 'NONE';
  marketDataSourceType: 'REAL' | 'UNAVAILABLE';
  collectedAt: string;
  previousObservationHashSha256: string | null;
  observationHashSha256: string;
}

export interface Phase6StageAR3ProspectiveState {
  version: typeof PHASE6_STAGE_A_R3_PROSPECTIVE_VERSION;
  schemaVersion: typeof PHASE6_STAGE_A_R3_STATE_SCHEMA_VERSION;
  methodologyFingerprintSha256: string;
  sampleState: Phase6StageAR3SampleState;
  predictionStartDate: string;
  predictionEndDate: string;
  openedAt: string | null;
  createdAt: string;
  updatedAt: string;
  lastInformationDate: string | null;
  observationCount: number;
  observations: Phase6StageAR3SignalObservation[];
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, child]) => [key, canonicalize(child)]));
  }
  return value;
}

export function sha256Canonical(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(canonicalize(value))).digest('hex');
}

export const PHASE6_STAGE_A_R3_METHODOLOGY_FINGERPRINT_SHA256 = sha256Canonical({
  version: PHASE6_STAGE_A_R3_PROSPECTIVE_VERSION,
  stateSchemaVersion: PHASE6_STAGE_A_R3_STATE_SCHEMA_VERSION,
  stageA: STAGE_A,
  sealedManifestSha256: createHash('sha256').update(readFileSync('validation-runs/preregistration/phase6-forward-risk-context-stage-a-r3-seal.json')).digest('hex'),
  collectorSemantics: {
    marketAccessOnlyAfterDurableOpenMarker: true,
    deterministicPostFreezeCatchUp: true,
    processOldestMissingSessionFirst: true,
    candidatePrefixEndsAtInformationDate: true,
    outcomesExcludedFromSignalCollector: true,
    successorDateOnly: true,
    completeRealSessionRequired: true,
    observationsImmutableAfterDurableCommit: true,
    durableAuthority: 'GITHUB_REPLAY_RESULTS'
  }
});

function observationPayload(input: Omit<Phase6StageAR3SignalObservation, 'previousObservationHashSha256' | 'observationHashSha256'>, previous: string | null) {
  return { ...input, previousObservationHashSha256: previous };
}

export function createEmptyPhase6StageAR3State(nowIso: string): Phase6StageAR3ProspectiveState {
  return {
    version: PHASE6_STAGE_A_R3_PROSPECTIVE_VERSION,
    schemaVersion: PHASE6_STAGE_A_R3_STATE_SCHEMA_VERSION,
    methodologyFingerprintSha256: PHASE6_STAGE_A_R3_METHODOLOGY_FINGERPRINT_SHA256,
    sampleState: 'NOT_OPENED',
    predictionStartDate: STAGE_A.sample.predictionStartDate,
    predictionEndDate: STAGE_A.sample.predictionEndDate,
    openedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    lastInformationDate: null,
    observationCount: 0,
    observations: []
  };
}

export function markPhase6StageAR3Opened(state: Phase6StageAR3ProspectiveState, nowIso: string): Phase6StageAR3ProspectiveState {
  verifyPhase6StageAR3State(state);
  if (state.sampleState !== 'NOT_OPENED') return state;
  if (nowIso.slice(0,10) < STAGE_A.sample.predictionStartDate) throw new Error('PHASE6_STAGE_A_R3_OPEN_BEFORE_WINDOW');
  return {
    ...state,
    sampleState: 'OPENED_COLLECTING',
    openedAt: nowIso,
    updatedAt: nowIso
  };
}

export function appendPhase6StageAR3Observations(
  state: Phase6StageAR3ProspectiveState,
  rows: Array<Omit<Phase6StageAR3SignalObservation, 'previousObservationHashSha256' | 'observationHashSha256'>>,
  nowIso: string
): Phase6StageAR3ProspectiveState {
  verifyPhase6StageAR3State(state);
  if (state.sampleState !== 'OPENED_COLLECTING') throw new Error('PHASE6_STAGE_A_R3_STATE_NOT_OPEN_FOR_COLLECTION');
  if (rows.length !== STAGE_A.sample.assets.length || new Set(rows.map(row => row.informationDate)).size !== 1) throw new Error('PHASE6_STAGE_A_R3_APPEND_REQUIRES_ONE_COMPLETE_SESSION');
  if (state.lastInformationDate && rows[0].informationDate <= state.lastInformationDate) throw new Error('PHASE6_STAGE_A_R3_APPEND_NOT_CHRONOLOGICAL');
  const existing = new Set(state.observations.map(row => row.id));
  const sorted = [...rows].sort((a, b) => a.informationDate.localeCompare(b.informationDate) || a.assetId.localeCompare(b.assetId));
  const appended = [...state.observations];
  let previous = appended.at(-1)?.observationHashSha256 ?? null;
  for (const row of sorted) {
    if (existing.has(row.id)) throw new Error(`PHASE6_STAGE_A_R3_DUPLICATE_OBSERVATION:${row.id}`);
    if (row.informationDate < STAGE_A.sample.predictionStartDate || row.informationDate > STAGE_A.sample.predictionEndDate) {
      throw new Error(`PHASE6_STAGE_A_R3_OBSERVATION_OUTSIDE_FROZEN_WINDOW:${row.id}`);
    }
    const payload = observationPayload(row, previous);
    const observationHashSha256 = sha256Canonical(payload);
    appended.push({ ...payload, observationHashSha256 });
    previous = observationHashSha256;
    existing.add(row.id);
  }
  const next: Phase6StageAR3ProspectiveState = {
    ...state,
    updatedAt: nowIso,
    lastInformationDate: appended.at(-1)?.informationDate ?? state.lastInformationDate,
    observationCount: appended.length,
    observations: appended
  };
  verifyPhase6StageAR3State(next);
  return next;
}

export function verifyPhase6StageAR3State(state: Phase6StageAR3ProspectiveState): void {
  if (state.version !== PHASE6_STAGE_A_R3_PROSPECTIVE_VERSION) throw new Error('PHASE6_STAGE_A_R3_STATE_VERSION_MISMATCH');
  if (state.schemaVersion !== PHASE6_STAGE_A_R3_STATE_SCHEMA_VERSION) throw new Error('PHASE6_STAGE_A_R3_STATE_SCHEMA_MISMATCH');
  if (state.methodologyFingerprintSha256 !== PHASE6_STAGE_A_R3_METHODOLOGY_FINGERPRINT_SHA256) throw new Error('PHASE6_STAGE_A_R3_STATE_METHODOLOGY_FINGERPRINT_MISMATCH');
  if (state.predictionStartDate !== STAGE_A.sample.predictionStartDate || state.predictionEndDate !== STAGE_A.sample.predictionEndDate) throw new Error('PHASE6_STAGE_A_R3_STATE_WINDOW_MISMATCH');
  if (state.observationCount !== state.observations.length) throw new Error('PHASE6_STAGE_A_R3_STATE_COUNT_MISMATCH');
  if (!['NOT_OPENED','OPENED_COLLECTING','COLLECTION_CLOSED'].includes(state.sampleState)) throw new Error('PHASE6_STAGE_A_R3_INVALID_SAMPLE_STATE');
  if (state.openedAt && state.openedAt.slice(0,10) < STAGE_A.sample.predictionStartDate) throw new Error('PHASE6_STAGE_A_R3_OPEN_BEFORE_WINDOW');
  if (state.sampleState === 'NOT_OPENED' && (state.openedAt != null || state.observations.length > 0)) throw new Error('PHASE6_STAGE_A_R3_UNOPENED_STATE_HAS_EVIDENCE');
  if (state.sampleState !== 'NOT_OPENED' && !state.openedAt) throw new Error('PHASE6_STAGE_A_R3_OPEN_STATE_MISSING_OPENED_AT');
  let previous: string | null = null;
  const ids = new Set<string>();
  let priorKey = '';
  const perDate = new Map<string, Set<string>>();
  const contextByDate = new Map<string, string>();
  const frozen = new Map<string, string>(STAGE_A.sample.assets.map(row => [row.assetId, row.ticker]));
  for (const row of state.observations) {
    if (row.informationDate < STAGE_A.sample.predictionStartDate || row.informationDate > STAGE_A.sample.predictionEndDate || row.id !== row.informationDate + ':' + row.assetId || frozen.get(row.assetId) !== row.ticker) throw new Error('PHASE6_STAGE_A_R3_INVALID_OBSERVATION_IDENTITY:' + row.id);
    if (row.marketDataSourceType !== 'REAL' || row.contextStatus !== 'AVAILABLE' || row.contextScorePct == null || row.v5VulnerabilityScorePct == null || row.v7OptionsScorePct == null || ![row.contextScorePct,row.v5VulnerabilityScorePct,row.v7OptionsScorePct].every(value => Number.isFinite(value) && value >= 0 && value <= 100) || row.contextScorePct !== Math.max(row.v5VulnerabilityScorePct,row.v7OptionsScorePct) || row.highRiskContext !== (row.contextScorePct >= STAGE_A.signal.highRiskThresholdPct)) throw new Error('PHASE6_STAGE_A_R3_INVALID_CONTEXT_OR_PROVENANCE:' + row.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.executionDate) || row.executionDate <= row.informationDate || !/^[0-9a-f]{64}$/.test(row.signalInputSha256) || !/^[0-9a-f]{64}$/.test(row.candidateInputSha256) || !Array.isArray(row.macroCoverageGaps) || !row.collectedAt || row.collectedAt.slice(0,10) <= row.executionDate) throw new Error('PHASE6_STAGE_A_R3_INVALID_CAUSAL_EVIDENCE:' + row.id);
    const v5High = row.v5VulnerabilityScorePct >= STAGE_A.signal.highRiskThresholdPct;
    const v7High = row.v7OptionsScorePct >= STAGE_A.signal.highRiskThresholdPct;
    const expectedSource = v5High && v7High ? 'BOTH' : v5High ? 'V5' : v7High ? 'V7' : 'NONE';
    if (row.source !== expectedSource) throw new Error('PHASE6_STAGE_A_R3_INVALID_CONTEXT_SOURCE:' + row.id);
    const contextKey = sha256Canonical({executionDate: row.executionDate, signalInputSha256: row.signalInputSha256, macroCoverageGaps: row.macroCoverageGaps, v5: row.v5VulnerabilityScorePct, v7: row.v7OptionsScorePct});
    if (contextByDate.has(row.informationDate) && contextByDate.get(row.informationDate) !== contextKey) throw new Error('PHASE6_STAGE_A_R3_INCONSISTENT_SESSION_CONTEXT:' + row.id);
    contextByDate.set(row.informationDate, contextKey);
    const group = perDate.get(row.informationDate) ?? new Set<string>();
    group.add(row.assetId);
    perDate.set(row.informationDate, group);
    if (ids.has(row.id)) throw new Error(`PHASE6_STAGE_A_R3_STATE_DUPLICATE_ID:${row.id}`);
    ids.add(row.id);
    const key = `${row.informationDate}|${row.assetId}`;
    if (priorKey && key.localeCompare(priorKey) < 0) throw new Error('PHASE6_STAGE_A_R3_STATE_OBSERVATIONS_NOT_SORTED');
    priorKey = key;
    if (row.previousObservationHashSha256 !== previous) throw new Error(`PHASE6_STAGE_A_R3_STATE_HASH_CHAIN_PREVIOUS_MISMATCH:${row.id}`);
    const { observationHashSha256, ...payload } = row;
    const expected = sha256Canonical(payload);
    if (observationHashSha256 !== expected) throw new Error(`PHASE6_STAGE_A_R3_STATE_HASH_MISMATCH:${row.id}`);
    previous = observationHashSha256;
    if (row.gateStatus !== 'ELIGIBLE' && row.gateStatus !== 'REJECTED') throw new Error('PHASE6_STAGE_A_R3_INVALID_GATE:' + row.id);
  }
  for (const [date, group] of perDate) if (group.size !== frozen.size) throw new Error('PHASE6_STAGE_A_R3_PARTIAL_SESSION:' + date);
  const expectedLastDate = state.observations.at(-1)?.informationDate ?? null;
  if (state.lastInformationDate !== expectedLastDate) throw new Error('PHASE6_STAGE_A_R3_STATE_LAST_DATE_MISMATCH');
}
