import type { ReplayDynamicCoreSelectionAuditEntry } from './replayRotationPolicyExperiment';

export const REPLAY_CORE_SELECTION_AUDIT_VERSION = 'ACTUAL_CORE_SELECTION_V1' as const;
export interface ReplayCoreSelectionBinding {
  startDate: string; endDate: string; frequency: string; initialCapitalEur: number; decisionCount: number;
}
export interface ReplayCoreSelectionReport extends ReplayCoreSelectionBinding {
  version: typeof REPLAY_CORE_SELECTION_AUDIT_VERSION;
  authority: 'REPLAY_DIAGNOSTIC_ONLY';
  entries: ReplayDynamicCoreSelectionAuditEntry[];
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const date = (v: unknown): v is string => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const optionalNum = (v: unknown) => v === null || num(v);
const optionalText = (v: unknown) => v === null || text(v);
const boolean = (v: unknown) => typeof v === 'boolean';
const reasons = new Set(['HEALTHY_INCUMBENT_INERTIA','INCUMBENT_EVIDENCE_INSUFFICIENT','DEGRADED_INCUMBENT_HOLD','BEST_HEALTHY_CORE','REPLACE_UNHEALTHY_INCUMBENT','BROKEN_INCUMBENT_TO_CASH','NO_HEALTHY_CORE']);
const states = new Set(['NONE','HEALTHY','DEGRADED','BROKEN','UNKNOWN']);

export function readReplayCoreSelectionReport(raw: unknown, binding: ReplayCoreSelectionBinding): ReplayCoreSelectionReport | null {
  if (!record(raw) || raw.version !== REPLAY_CORE_SELECTION_AUDIT_VERSION || raw.authority !== 'REPLAY_DIAGNOSTIC_ONLY') return null;
  if (!date(binding.startDate) || !date(binding.endDate) || binding.startDate > binding.endDate ||
    !['DAILY','WEEKLY','MONTHLY','QUARTERLY'].includes(binding.frequency) || !num(binding.initialCapitalEur) || binding.initialCapitalEur <= 0 ||
    !Number.isSafeInteger(binding.decisionCount) || binding.decisionCount < 1 ||
    raw.startDate !== binding.startDate || raw.endDate !== binding.endDate ||
    raw.frequency !== binding.frequency || raw.initialCapitalEur !== binding.initialCapitalEur ||
    raw.decisionCount !== binding.decisionCount || !Array.isArray(raw.entries) || raw.entries.length !== binding.decisionCount) return null;
  let previous = '';
  for (const entry of raw.entries) {
    if (!record(entry) || !date(entry.decisionDate) || entry.decisionDate < binding.startDate || entry.decisionDate >= binding.endDate || entry.decisionDate <= previous ||
      !date(entry.decisionAsOfDate) || entry.decisionAsOfDate > entry.decisionDate ||
      !optionalText(entry.selectedAssetId) || !optionalText(entry.selectedTicker) || !optionalText(entry.incumbentAssetId) ||
      !(entry.incumbentHealthy === null || boolean(entry.incumbentHealthy)) ||
      !states.has(String(entry.incumbentState)) || !reasons.has(String(entry.reason)) || !Array.isArray(entry.candidates)) return null;
    previous=entry.decisionDate;
    const ids=new Set<string>();
    for (const c of entry.candidates) {
      if (!record(c) || !text(c.assetId) || !text(c.ticker) || ids.has(c.assetId) ||
        !['compositeScore','rawScore','consensusScore','favorableVotes','excessVsCashPctPoints'].every(k=>optionalNum(c[k])) ||
        !['structuralDowntrend','cashPasses','evidenceSufficient','healthy'].every(k=>boolean(c[k])) ||
        !num(c.currentlyHeldEur) || c.currentlyHeldEur<0) return null;
      ids.add(c.assetId);
    }
    if (entry.selectedAssetId === null ? entry.selectedTicker !== null
      : !entry.candidates.some(c=>c.assetId===entry.selectedAssetId && c.ticker===entry.selectedTicker)) return null;
  }
  return raw as unknown as ReplayCoreSelectionReport;
}

/** Never reconstruct a missing trace from signals, a benchmark, or another session. */
export function buildReplayCoreSelectionReport(entries: ReplayDynamicCoreSelectionAuditEntry[] | undefined, binding: ReplayCoreSelectionBinding): ReplayCoreSelectionReport | null {
  if (!entries) return null;
  return readReplayCoreSelectionReport({ ...binding, version: REPLAY_CORE_SELECTION_AUDIT_VERSION, authority: 'REPLAY_DIAGNOSTIC_ONLY', entries }, binding);
}
