/** Research-only collection integrity. No trading signal or economic policy. */
export function anchorQueryEnd(today: string, lastInformationDate: string): string {
  const end = new Date(lastInformationDate + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate() + 14);
  const extended = end.toISOString().slice(0, 10);
  return today < extended ? today : extended;
}

export interface SessionCandidateEvidence {
  assetId: string;
  accepted: boolean;
  real: boolean;
  asOfDate: string | null;
  gatePresent: boolean;
}

export function assertCompleteResearchSession(
  informationDate: string,
  expectedAssetIds: readonly string[],
  contextAvailable: boolean,
  evidence: readonly SessionCandidateEvidence[]
): void {
  if (!contextAvailable) throw new Error('RESEARCH_CONTEXT_UNAVAILABLE:' + informationDate);
  if (new Set(expectedAssetIds).size !== expectedAssetIds.length ||
      evidence.length !== expectedAssetIds.length ||
      new Set(evidence.map(row => row.assetId)).size !== evidence.length) {
    throw new Error('RESEARCH_SESSION_COVERAGE_INVALID:' + informationDate);
  }
  for (const id of expectedAssetIds) {
    const row = evidence.find(candidate => candidate.assetId === id);
    if (!row || !row.accepted || !row.real || row.asOfDate !== informationDate || !row.gatePresent) {
      throw new Error('RESEARCH_SESSION_INCOMPLETE:' + informationDate + ':' + id);
    }
  }
}
