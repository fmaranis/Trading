import { PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R2_PROTOCOL as R2 } from './phase6ForwardRiskContextStageAR2Protocol';

/** Technical successor; same V8 signal and gates, no economic policy. */
export const PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_PROTOCOL = {
  ...R2,
  version: 'PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_V1',
  status: 'FUTURE_FORWARD_R3_FROZEN_NOT_OPENED',
  frozenOn: '2026-12-02',
  predecessor: {
    version: R2.version,
    disposition: 'INVALID_FOR_PROMOTION_SEAL_DRIFT_AND_COLLECTOR_DEFECTS',
    openedAt: '2026-09-20T19:22:33.001Z',
    observationsPreserved: 0,
    outcomesOpened: false,
    durableBlob: '3446da76a37a9d85626dc3795fb6a21091b43dd2',
    historicalSealHead: '611e6cf72786b8ec30a3f9d1e07dd1e32d7cfe6f'
  },
  sample: {
    ...R2.sample,
    rationale: 'Technical replacement after R2 seal drift and defects; fresh dates only, same 192 calendar-day inclusive duration and no outcome-based retuning.',
    predictionStartDate: '2026-12-07',
    predictionEndDate: '2027-06-16',
    historicalOrPreFreezeBackfillAllowed: false,
    replacementAfterOpeningAllowed: false
  },
  observationContinuity: {
    ...R2.observationContinuity,
    firstInformationDate: '2026-12-07',
    successorSessionMaterialization: 'REAL_SUCCESSOR_DATE_ONLY_NO_SUCCESSOR_PRICES_IN_SIGNAL_ENGINE',
    note: 'EUNL completed daily calendar anchors the real successor date. Score-only V5/V7 receive only the exact information-date prefix. V4 confirmation and outcome audits are not evaluated. Candidate gate is independently cut at informationDate. Information date is end of calendar day before the next European session.'
  },
  dataContract: {
    ...R2.dataContract,
    sessionCompleteness: 'ALL_TEN_FROZEN_ASSETS_REAL_EXACT_DATE_AND_BOTH_CONTEXT_SCORES',
    macroProviderFailure: 'FAIL_CLOSED_EXCEPT_DOCUMENTED_ALFRED_HISTORICAL_UNAVAILABLE_WINDOWS_NO_FALLBACK',
    catchUpEvidence: 'POST_FREEZE_RECONSTRUCTION_NOT_CONTEMPORANEOUS_TIMESTAMP_PROOF'
  },
  interpretation: {
    ...R2.interpretation,
    r2IsFreshForSignalValidationOnly: false,
    r2CannotPromote: true,
    r3IsFreshForSignalValidationOnly: true
  }
} as const;
