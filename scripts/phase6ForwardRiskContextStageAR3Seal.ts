import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_PROTOCOL as R3 } from '../src/investment/decision/phase6ForwardRiskContextStageAR3Protocol';
import { PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R2_PROTOCOL as R2 } from '../src/investment/decision/phase6ForwardRiskContextStageAR2Protocol';

export function verifyR3Seal(): void {
  const seal = JSON.parse(fs.readFileSync('validation-runs/preregistration/phase6-forward-risk-context-stage-a-r3-seal.json','utf8'));
  const check = (condition: unknown, label: string) => { if (!condition) throw new Error('PHASE6_STAGE_A_R3_SEAL_FAIL:' + label); };
  check(seal.version === 'PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R3_SEAL_V1' && seal.createdOn === R3.frozenOn && seal.createdOn < R3.sample.predictionStartDate, 'PRE_FREEZE');
  check(seal.sampleOpened === false && seal.marketOutcomesOpened === false && R3.productionDefault === 'LEGACY' && !R3.productionPromotionAllowed && !R3.economicPolicyDefined, 'RESEARCH_ONLY');
  check(seal.predictionStartDate === R3.sample.predictionStartDate && seal.predictionEndDate === R3.sample.predictionEndDate, 'WINDOW');
  for (const field of ['signal','predictiveOutcome','reachGate','predictiveGate'] as const) {
    check(JSON.stringify(R3[field]) === JSON.stringify(R2[field]) && JSON.stringify(seal[field]) === JSON.stringify(R3[field]), field);
  }
  check(JSON.stringify(R3.sample.assets) === JSON.stringify(R2.sample.assets) && JSON.stringify(seal.assets) === JSON.stringify(R3.sample.assets.map(row => row.assetId)), 'ASSETS');
  check(seal.r2DurableBlob === R3.predecessor.durableBlob && seal.r2HistoricalSealHead === R3.predecessor.historicalSealHead, 'R2_ARCHIVE');
  check(seal.evaluationContract?.allFrozenRowsMatureBeforeOutcomeAccess === true && seal.evaluationContract?.allFrozenRowsRequired === true && seal.evaluationContract?.exactNextOpenAnd63RealSessions === true && seal.evaluationContract?.economicPolicyAllowed === false, 'EVALUATION_CONTRACT');
  const required = ['src/investment/decision/phase6ForwardRiskContextStageAEvaluator.ts','scripts/phase6ForwardRiskContextStageAR2CollectorLive.ts','scripts/phase6ForwardRiskContextStageAR3StateStore.ts','scripts/phase6ForwardRiskContextStageAR3ProspectiveProtocol.ts','scripts/phase6ForwardRiskContextStageAR3Seal.ts','scripts/forwardRiskCollectionIntegrity.ts','src/investment/decision/forwardRiskVulnerabilityV5.ts','src/investment/decision/forwardRiskOptionsV7.ts','src/investment/decision/phase6ForwardRiskContextStageAR3Protocol.ts','src/investment/decision/portfolioCandidateGate.ts','src/investment/decision/assetUniverseScanner.ts','src/investment/decision/assetUniverse.ts','tests/forwardRiskScoreOnly.unit.ts'];
  for (const file of required) check(typeof seal.manifestGitBlobSha1?.[file] === 'string', 'MISSING_MANIFEST:' + file);
  for (const [file, sha] of Object.entries(seal.manifestGitBlobSha1)) {
    const bytes = fs.readFileSync(file);
    const actual = createHash('sha1').update(Buffer.from('blob ' + bytes.length + '\0')).update(bytes).digest('hex');
    check(actual === sha, 'SEALED_FILE_CHANGED:' + file);
  }
  const routes = fs.readFileSync('server/researchValidationRoutes.ts','utf8');
  const start = routes.indexOf("id: 'phase6-forward-risk-context-stage-a-r2-readiness'");
  const end = routes.indexOf("id: 'pead-earnings-source-audit-v1'", start);
  const job = routes.slice(start,end);
  check(job === seal.jobDefinition, 'JOB_DEFINITION_DRIFT');
  check(start >= 0 && end > start && job.includes("visibility: 'CURRENT'") && job.includes("requiresGithubReplayToken: true") && job.includes("requiresFredApiKey: true"), 'EXISTING_JOB_WIRING');
  const steps = ['tests/phase6ForwardRiskContextStageAR3Seal.unit.ts','tests/forwardRiskCollectionIntegrity.unit.ts','tests/forwardRiskScoreOnly.unit.ts','tests/phase6ForwardRiskContextStageAR3State.unit.ts','tests/coreArchitectureV1.unit.ts','tests/portfolioCandidateGate.unit.ts','tests/decisionArchitectureParity.unit.ts','tests/productSurfaceClosureV1.unit.ts',"'npm', args: ['run', 'lint']","'scripts/phase6ForwardRiskContextStageAR2CollectorLive.ts', '--r3'"];
  let previous = -1;
  for (const step of steps) { const i = job.indexOf(step); check(i > previous, 'JOB_STEP_ORDER:' + step); previous = i; }
  check(!job.includes('phase6ForwardRiskContextStageAEvaluator'), 'OUTCOME_EVALUATOR_WIRED');
  console.log('PHASE6_STAGE_A_R3_SEAL_PASS', Object.keys(seal.manifestGitBlobSha1).length);
}
