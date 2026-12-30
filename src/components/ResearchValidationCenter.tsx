import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Clock3, Download, Play, RefreshCw, TerminalSquare } from 'lucide-react';
import { parseKronosCheckpointDownload, parseKronosCheckpointStatusResponse } from './kronosCheckpointTransfer';

type Status = 'IDLE' | 'RUNNING' | 'PASSED' | 'FAILED';
interface ValidationJob {
  id: string;
  name: string;
  description: string;
  status: Status;
  startedAt: string | null;
  finishedAt: string | null;
  currentStep: string | null;
  exitCode: number | null;
  output: string;
  result: any;
  error: string | null;
  readyToRun?: boolean;
  blockedReason?: string | null;
  execution?: 'LOCAL_APP_BACKEND' | 'REMOTE_TIMESFM_RUNNER';
  runnerReachable?: boolean | null;
  runnerError?: string | null;
}
interface KronosCheckpointStatus {
  available: boolean;
  completedAnchors?: number;
  partialAnchors?: number;
  completedPaths?: number;
  expectedMaximumPaths?: number;
  progressPctOfMaximum?: number;
  savedAt?: string;
  durablePaths?: number;
  locallySavedPaths?: number;
  durableConfirmed?: boolean;
  persistence?: 'GITHUB_REPLAY_RESULTS';
  note?: string;
}
interface ValidationHistoryItem { id: string; label: string; }
interface ProviderStatus { provider: string; configured: boolean; role?: string; primaryProvider?: string; }
interface ValidationPrerequisites { githubReplaySyncConfigured: boolean; eodhdConfigured?: boolean; secEdgarUserAgentConfigured?: boolean; timesFmRemoteRunnerConfigured?: boolean; timesFmHfTokenConfigured?: boolean; }
interface Phase4RecoveryStatus {
  jobId: string;
  evidenceAvailable: boolean;
  recoveryAllowed: boolean;
  tokenConfigured: boolean;
  status: Status;
  startedAt: string | null;
  finishedAt: string | null;
  currentStep?: string | null;
  output: string;
  error: string | null;
}
interface Phase4R3Status {
  jobId: string;
  r2EvidenceAvailable: boolean;
  r2ReproductionVerdict: string | null;
  evidenceAvailable: boolean;
  verdict: string | null;
  readyToRun: boolean;
  tokenConfigured: boolean;
  status: Status;
  startedAt: string | null;
  finishedAt: string | null;
  currentStep: string | null;
  output: string;
  error: string | null;
}

const BASE = '/api/alerts/research-validation';
const PHASE4_JOB_ID = 'phase4-reentry-cash-custody-v1';

function badge(status: Status): string {
  return status === 'RUNNING' ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
    : status === 'PASSED' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
      : status === 'FAILED' ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
        : 'border-slate-700 bg-slate-900 text-slate-400';
}

function providerClass(configured: boolean | null): string {
  return configured === true ? 'text-emerald-200' : configured === false ? 'text-amber-200' : 'text-slate-400';
}

function nextWindowLabel(month: unknown): string {
  const value = String(month ?? '');
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return 'Próxima ventana según protocolo: día 9 · 22:30–24:00 Madrid';
  return `Próxima ventana: 09/${match[2]}/${match[1]} · 22:30–24:00 Madrid`;
}

function futureForwardMeaning(result: any): { title: string; detail: string; tone: string } {
  if (result.observationRecordedThisRun === true) {
    return {
      title: 'NUEVA OBSERVACIÓN REGISTRADA',
      detail: 'El checkpoint válido de este mes se ha añadido al estado prospectivo durable. No ejecutes otro checkpoint del mismo mes.',
      tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
    };
  }
  if (result.observationStatus === 'ALREADY_RECORDED' || result.status === 'PROSPECTIVE_STATE_VERIFIED_NO_REWRITE') {
    return {
      title: 'ESTADO VERIFICADO · SIN REESCRIBIR',
      detail: 'La observación del mes ya existía. La app sólo comprobó continuidad e integridad; no creó otra observación ni modificó la muestra.',
      tone: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-100'
    };
  }
  if (result.checkpointWindow?.status === 'BEFORE_WINDOW') {
    return {
      title: 'TODAVÍA NO TOCA CHECKPOINT',
      detail: 'La ventana prospectiva del mes aún no está abierta. No se ha consumido ninguna observación.',
      tone: 'border-amber-500/30 bg-amber-500/10 text-amber-100'
    };
  }
  if (result.checkpointWindow?.status === 'AFTER_WINDOW') {
    return {
      title: 'VENTANA DEL MES CERRADA',
      detail: 'La ventana válida ya terminó. El protocolo no permite backfill ni una segunda observación mensual.',
      tone: 'border-amber-500/30 bg-amber-500/10 text-amber-100'
    };
  }
  return {
    title: String(result.status ?? 'RESULTADO DISPONIBLE'),
    detail: 'La evidencia completa queda disponible abajo, pero la interpretación operativa se muestra aquí.',
    tone: 'border-slate-700 bg-slate-950 text-slate-200'
  };
}

function resultSummary(result: any): React.ReactNode {
  if (!result) return null;
  if (result.version === 'CORE_OUTPERFORMANCE_PROFITABILITY_PIT_V1' || result.version === 'CORE_OUTPERFORMANCE_PROFITABILITY_PIT_R2') {
    const status = String(result.status ?? 'RESULTADO');
    const metrics = result.metrics ?? {};
    const passed = status === 'PASS_ACTIONABLE_TRANSLATION_GROSS_ONLY';
    const blocked = status === 'BLOCKED_DATA_ACCESS' || status === 'INCONCLUSIVE_COVERAGE';
    const tone = passed
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : blocked
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-100';
    const metric = (value: unknown, digits = 2) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="text-sm font-black">{status}</div>
        <div className="mt-1 text-[11px] opacity-80">Operating Profitability · traducción stock-level PIT causal · versión {String(result.version).endsWith('_R2') ? 'R2 Fama/French' : 'V1'} · producción LEGACY.</div>
      </div>
      {!blocked && <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Candidate CAGR</div><b className="text-xs text-white">{metric(metrics.candidateCagrPct)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">SPY CAGR</div><b className="text-xs text-white">{metric(metrics.spyCagrPct)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">URTH CAGR</div><b className="text-xs text-white">{metric(metrics.urthCagrPct)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Exceso vs SPY</div><b className="text-xs text-white">{metric(metrics.excessVsSpyPctPoints)} pp</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Exceso vs URTH</div><b className="text-xs text-white">{metric(metrics.excessVsUrthPctPoints)} pp</b></div>
      </div>}
      <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-[10px] text-cyan-100">TimesFM no modifica esta prueba. Sólo si la traducción PIT pasa se abrirá un brazo shadow complementario, congelado aparte.</div>
    </div>;
  }
  if (result.study === 'PEAD_ANALYST_SURPRISE_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const evaluation = result.evaluation ?? {};
    const metrics = evaluation.metrics ?? {};
    const coverage = evaluation.coverage ?? {};
    const permutation = metrics.permutation ?? {};
    const passed = status === 'PASS_SIGNAL_DIAGNOSTIC_CANDIDATE_FOR_FRESH_CONFIRMATION';
    const inconclusive = status === 'INCONCLUSIVE_SIGNAL_DATA_COVERAGE';
    const tone = passed
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : inconclusive
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-100';
    const metric = (value: unknown, digits = 3) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="text-sm font-black">{status}</div>
        <div className="mt-1 text-[11px] opacity-80">PEAD Analyst Surprise · señal causal a 60 sesiones vs SPY · sin sizing ni política económica · producción LEGACY.</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Cobertura</div><b className="text-xs text-white">{String(coverage.usableOutcomes ?? 'N/D')}/{String(coverage.sourceEvents ?? 'N/D')}</b><div className="mt-1 text-[9px] text-slate-600">{metric(coverage.coveragePct,1)}%</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Spearman</div><b className="text-xs text-white">{metric(metrics.spearmanRho)}</b><div className="mt-1 text-[9px] text-slate-600">p={metric(permutation.spearmanP,4)}</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Q5 − Q1</div><b className="text-xs text-white">{metric(Number(metrics.q5MinusQ1MeanExcessReturn60) * 100,2)} pp</b><div className="mt-1 text-[9px] text-slate-600">p={metric(permutation.extremeSpreadP,4)}</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Q5 exceso medio</div><b className="text-xs text-white">{metric(Number(metrics.q5MeanExcessReturn60) * 100,2)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Q5 hit-rate</div><b className="text-xs text-white">{metric(metrics.q5ExcessHitRatePct,1)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Horizonte</div><b className="text-xs text-white">60 sesiones</b><div className="mt-1 text-[9px] text-slate-600">NEXT_OPEN causal</div></div>
      </div>
      <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-[10px] text-cyan-100">{passed ? 'PASS sólo autoriza una confirmación fresh; no abre política económica.' : 'Un FAIL científico cierra esta hipótesis en esta muestra; no se retunea.'}</div>
    </div>;
  }
  if (result.study === 'KRONOS_STAGE_A_SMOKE_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const smoke = result.smoke ?? {};
    const checks = result.checks ?? {};
    const passed = status === 'PASS_STAGE_A_TECHNICAL_SMOKE';
    const metric = (value: unknown, digits = 2) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${passed ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-rose-500/30 bg-rose-500/10 text-rose-100'}`}>
        <div className="text-sm font-black">{status}</div>
        <div className="mt-1 text-[11px] opacity-80">Kronos-small · Stage A técnico · OHLCV sintético · sin precios ni outcomes reales · producción LEGACY.</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">P(retorno +)</div><b className="text-xs text-white">{metric(Number(smoke.pReturnPositive) * 100,1)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">P(pendiente +)</div><b className="text-xs text-white">{metric(Number(smoke.pSlopePositive) * 100,1)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Trayectorias</div><b className="text-xs text-white">{String(smoke.samplePaths ?? 'N/D')}</b><div className="mt-1 text-[9px] text-slate-600">individuales, no promedio</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Repetibilidad</div><b className="text-xs text-white">{checks.sameSeedRepeatable === true ? 'PASS' : 'FAIL'}</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Diversidad paths</div><b className="text-xs text-white">{checks.differentSeedsProducePathDiversity === true ? 'PASS' : 'FAIL'}</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Pesos/source</div><b className="text-xs text-white">{checks.modelWeightSha256Matches && checks.tokenizerWeightSha256Matches && checks.sourcePinnedAndVerified ? 'PASS' : 'FAIL'}</b></div>
      </div>
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] text-amber-100">El cutoff temporal de pretraining de Kronos no está documentado. Los backtests históricos serán descriptivos; promoción sólo con evidencia prospectiva posterior al freeze.</div>
    </div>;
  }
  if (result.study === 'TIMESFM_STAGE_A_SMOKE_V1') {
    const passed = String(result.status ?? '').startsWith('PASS_');
    const checks = result.checks ?? {};
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${passed ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-amber-500/30 bg-amber-500/10 text-amber-100'}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{String(result.status ?? 'RESULTADO')}</div><div className="mt-1 text-[11px] opacity-80">Stage A técnico únicamente · sin precios ni outcomes · producción LEGACY.</div></div></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Modelo</div><b className="text-xs text-white">TimesFM {String(result.model?.packageVersion ?? 'N/D')}</b><div className="mt-1 text-[9px] text-slate-600">{String(result.runtime?.device ?? 'N/D')} · checkpoint pinneado</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Causalidad</div><b className="text-xs text-white">{checks.causalPrefixExcludesForbiddenFuture === true ? 'PASS' : 'FAIL'}</b><div className="mt-1 text-[9px] text-slate-600">Future tail excluido de informationDate</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Cuantiles</div><b className="text-xs text-white">{checks.quantilesMonotonic === true ? 'PASS' : 'FAIL'}</b><div className="mt-1 text-[9px] text-slate-600">P10–P90 · salida multivariante</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Repetibilidad</div><b className="text-xs text-white">{checks.repeatabilityWithinTolerance === true ? 'PASS' : 'FAIL'}</b><div className="mt-1 text-[9px] text-slate-600">Tol. {String(result.evidence?.tolerance ?? 'N/D')}</div></div>
      </div>
    </div>;
  }
  if (result.study === 'TIMESFM_STAGE_B_PREDICTIVE_BENCHMARK_V1') {
    const summary = result.primarySummary ?? {};
    const checks = summary.gateChecks ?? {};
    const status = String(result.status ?? 'RESULTADO');
    const passed = status === 'PASS_DIAGNOSTIC_START_PROSPECTIVE_CONFIRMATION';
    const inconclusive = status.startsWith('INCONCLUSIVE_');
    const tone = passed
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : inconclusive
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-100';
    const metric = (value: unknown, digits = 2) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    const gate = (value: unknown) => value === true ? 'PASS' : 'FAIL';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{status}</div><div className="mt-1 text-[11px] opacity-80">{passed ? 'La señal histórica supera el gate congelado; sólo autoriza confirmación prospectiva.' : 'Diagnóstico de señal únicamente; no se retunea ni modifica producción.'}</div></div></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Cobertura</div><b className="text-xs text-white">{metric(summary.coveragePct)}%</b><div className="mt-1 text-[9px] text-slate-600">{gate(checks.coverage)} · mínimo 85%</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Rank IC 20/60</div><b className="text-xs text-white">{metric(summary.meanRankIc20_60, 3)}</b><div className="mt-1 text-[9px] text-slate-600">{gate(checks.meanRankIc)} · mínimo 0.05</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Lift vs LEGACY</div><b className="text-xs text-white">{metric(summary.rankIcLiftVsLegacy20_60, 3)}</b><div className="mt-1 text-[9px] text-slate-600">{gate(checks.rankIcLiftVsLegacy)} · mínimo +0.02</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Dirección vs core</div><b className="text-xs text-white">{metric(summary.pooledRelativeDirectionalAccuracyPct20_60)}%</b><div className="mt-1 text-[9px] text-slate-600">{gate(checks.relativeDirectionalAccuracy)} · mínimo 52%</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">P10–P90</div><b className="text-xs text-white">{metric(summary.quantile80CoveragePct20_60)}%</b><div className="mt-1 text-[9px] text-slate-600">{gate(checks.quantile80Coverage)} · rango 60–95%</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">IC temporal +</div><b className="text-xs text-white">{Number.isFinite(Number(summary.positiveTemporalIcAssets)) ? `${summary.positiveTemporalIcAssets}/8` : 'N/D'}</b><div className="mt-1 text-[9px] text-slate-600">{gate(checks.positiveTemporalIcAssets)} · mínimo 5/8</div></div>
      </div>
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-[10px] text-slate-400">
        Core de referencia: <b className="text-slate-200">EUNL.DE</b> · horizontes primarios 20/60 sesiones · producción <b className="text-slate-200">LEGACY</b>.
      </div>
    </div>;
  }
  if (result.study === 'TIMESFM_MULTIVARIATE_CONTEXT_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const cmp = result.comparison ?? {};
    const targets = cmp.targetsOnly ?? {};
    const cov = cmp.withCausalCovariates ?? {};
    const lift = cmp.covariateRankIcLiftVsTargetsOnly20_60;
    const positive = status === 'POSTHOC_COVARIATES_ADD_SIGNAL';
    const panelOnly = status === 'POSTHOC_PANEL_SIGNAL_NO_COVARIATE_LIFT';
    const tone = positive
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : panelOnly
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-100';
    const metric = (value: unknown, digits = 3) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="text-sm font-black">{status}</div>
        <div className="mt-1 text-[11px] opacity-80">Diagnóstico de señal: 9 targets simultáneos vs 9 targets + 23 covariables causales. Sin trading ni autoridad de producción.</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Panel · Rank IC</div><b className="text-xs text-white">{metric(targets.meanRankIc20_60)}</b><div className="mt-1 text-[9px] text-slate-600">20/60 sesiones</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Contexto · Rank IC</div><b className="text-xs text-white">{metric(cov.meanRankIc20_60)}</b><div className="mt-1 text-[9px] text-slate-600">20/60 sesiones</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Lift covariables</div><b className="text-xs text-white">{metric(lift)}</b><div className="mt-1 text-[9px] text-slate-600">vs panel-only</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Dirección panel</div><b className="text-xs text-white">{metric(targets.pooledDirectionalAccuracyPct20_60,2)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Dirección contexto</div><b className="text-xs text-white">{metric(cov.pooledDirectionalAccuracyPct20_60,2)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">IC temporal +</div><b className="text-xs text-white">{String(cov.positiveTemporalIcTargets ?? 'N/D')}/8</b></div>
      </div>
      <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-[10px] text-cyan-100">La muestra histórica está consumida. Los dos brazos quedan congelados para observación fresh; este resultado sólo decide si la hipótesis merece seguir viva.</div>
    </div>;
  }
  if (result.study === 'TIMESFM_PANEL_STICKY_OOS_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const aggregate = result.aggregate ?? {};
    const selection = result.selection ?? {};
    const passed = status === 'PASS_OOS_ECONOMIC_SCREEN_CONTINUE_PROSPECTIVE';
    const tone = passed
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : status.startsWith('INCONCLUSIVE_')
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-100';
    const metric = (value: unknown, digits = 2) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="text-sm font-black">{status}</div>
        <div className="mt-1 text-[11px] opacity-80">Holdout OOS 2025-10→2026-06 · señal panel 60 sesiones · top-1 entrada / top-3 retención · producción LEGACY.</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Bate EUNL</div><b className="text-xs text-white">{String(aggregate.stickyBeatsCoreScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Bate LEGACY</div><b className="text-xs text-white">{String(aggregate.stickyBeatsLegacyScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Bate top-1</div><b className="text-xs text-white">{String(aggregate.stickyBeatsNaiveScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Extra vs EUNL</div><b className="text-xs text-white">{metric(aggregate.medianStickyExcessReturnPctPointsVsCore)} pp</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Cambios Sticky</div><b className="text-xs text-white">{String(selection.stickyChanges ?? 'N/D')}</b><div className="mt-1 text-[9px] text-slate-600">top-1 ingenuo: {String(selection.naiveChanges ?? 'N/D')}</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Δ DD vs EUNL</div><b className="text-xs text-white">{metric(aggregate.maxStickyDrawdownDeteriorationVsCorePctPoints)} pp</b></div>
      </div>
      <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-[10px] text-cyan-100">Un PASS sólo mantiene viva la política para confirmación prospectiva. No autoriza cambiar LEGACY.</div>
    </div>;
  }
  if (result.study === 'TIMESFM_PANEL_STICKY_OOS_V1_POSTMORTEM') {
    const aggregate = result.aggregate ?? {};
    const metric = (value: unknown, digits = 3) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-100">
        <div className="text-sm font-black">{String(result.status ?? 'RESULTADO')}</div>
        <div className="mt-1 text-[11px] opacity-80">Diagnóstico sobre holdout ya consumido. Separa calidad de señal de política económica; no permite retuning ni promoción.</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Rank IC 60 OOS</div><b className="text-xs text-white">{metric(aggregate.meanRankIc60)}</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Dirección 60</div><b className="text-xs text-white">{metric(aggregate.meanDirectionalAccuracyPct60,2)}%</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">IC +</div><b className="text-xs text-white">{String(aggregate.positiveRankIcAnchors ?? 'N/D')}/{String(aggregate.anchors ?? 'N/D')}</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Top-1 exacto</div><b className="text-xs text-white">{String(aggregate.top1ExactHits ?? 'N/D')}/{String(aggregate.anchors ?? 'N/D')}</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Top-1 en top-3 real</div><b className="text-xs text-white">{String(aggregate.top1InActualTop3 ?? 'N/D')}/{String(aggregate.anchors ?? 'N/D')}</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Selección · exceso 60</div><b className="text-xs text-white">{metric(aggregate.meanSelectedActualRelativeReturn60Pct,2)} pp</b></div>
      </div>
    </div>;
  }
  if (result.study === 'TIMESFM_DIRECT_SELECTOR_HISTORICAL_DIAGNOSTIC_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const aggregate = result.aggregate ?? {};
    const selection = result.selection ?? {};
    const counts = selection.selectionCounts && typeof selection.selectionCounts === 'object'
      ? Object.entries(selection.selectionCounts as Record<string, unknown>)
          .sort((a,b) => Number(b[1]) - Number(a[1]))
          .map(([ticker,count]) => `${ticker} ${String(count)}×`)
          .join(' · ')
      : 'N/D';
    const beatsBoth = status === 'POSTHOC_TIMESFM_DIRECT_BEATS_BOTH';
    const tone = beatsBoth
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : status === 'POSTHOC_TIMESFM_DIRECT_BEATS_NEITHER'
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-100'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-100';
    const metric = (value: unknown, digits = 2) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="text-sm font-black">{status}</div>
        <div className="mt-1 text-[11px] opacity-80">Aquí TimesFM sí elige el activo. La app sólo ejecuta la cartera shadow con NEXT_OPEN, costes e impuestos.</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Extra vs LEGACY</div><b className="text-xs text-white">{metric(aggregate.medianTimesFmExcessFinalEurVsLegacy)} €</b><div className="mt-1 text-[9px] text-slate-600">{metric(aggregate.medianTimesFmExcessReturnPctPointsVsLegacy)} pp</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Extra vs core</div><b className="text-xs text-white">{metric(aggregate.medianTimesFmExcessFinalEurVsCore)} €</b><div className="mt-1 text-[9px] text-slate-600">{metric(aggregate.medianTimesFmExcessReturnPctPointsVsCore)} pp</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Bate LEGACY</div><b className="text-xs text-white">{String(aggregate.timesFmBeatsLegacyScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Bate core</div><b className="text-xs text-white">{String(aggregate.timesFmBeatsCoreScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Decisión distinta</div><b className="text-xs text-white">{String(aggregate.tradeSignatureChangedVsLegacyScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Cambios de ganador</div><b className="text-xs text-white">{String(selection.winnerChanges ?? 'N/D')}</b><div className="mt-1 text-[9px] text-slate-600">sobre 31 fechas</div></div>
      </div>
      <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 text-[10px] text-cyan-100"><b>Elecciones TimesFM:</b> {counts}</div>
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] text-amber-100">Histórico consumido: sirve para entender si TimesFM puede elegir mejor; la validación real sigue siendo el shadow prospectivo congelado.</div>
    </div>;
  }
  if (result.study === 'TIMESFM_ALLOCATION_BRIDGE_POSTHOC_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const aggregate = result.aggregate ?? {};
    const positive = status === 'POSTHOC_POSITIVE_ECONOMIC_REACH';
    const negative = status === 'POSTHOC_NEGATIVE_ECONOMIC_REACH';
    const noReach = status === 'POSTHOC_NO_REACH';
    const tone = positive
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : negative
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-100'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-100';
    const metric = (value: unknown, digits = 2) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{status}</div><div className="mt-1 text-[11px] opacity-80">{positive ? 'El bridge dio reach económico histórico positivo en la muestra consumida.' : negative ? 'El bridge dio reach pero empeoró dinero históricamente.' : noReach ? 'Ni siquiera con autoridad de cola TimesFM llegó a cambiar la ejecución.' : 'El bridge cambió ejecución con resultado histórico mixto.'}</div></div></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Mediana extra vs LEGACY</div><b className="text-xs text-white">{metric(aggregate.medianExcessFinalEur)} €</b><div className="mt-1 text-[9px] text-slate-600">{metric(aggregate.medianExcessReturnPctPoints)} pp</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Positivos</div><b className="text-xs text-white">{String(aggregate.positiveScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Negativos</div><b className="text-xs text-white">{String(aggregate.negativeScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Reach</div><b className="text-xs text-white">{String(aggregate.scenariosWithEconomicReach ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Bridge bate core</div><b className="text-xs text-white">{String(aggregate.candidateBeatsStructuralCoreScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">LEGACY bate core</div><b className="text-xs text-white">{String(aggregate.baselineBeatsStructuralCoreScenarios ?? 'N/D')}/15</b></div>
      </div>
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] text-amber-100">POST-HOC sobre muestra consumida: mide reach arquitectónico, no valida ni promociona la política.</div>
    </div>;
  }
  if (result.study === 'TIMESFM_RELATIVE_RANK_ECONOMIC_DIAGNOSTIC_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const aggregate = result.aggregate ?? {};
    const positive = status === 'POSITIVE_HISTORICAL_ECONOMIC_DIAGNOSTIC';
    const negative = status === 'NEGATIVE_HISTORICAL_ECONOMIC_DIAGNOSTIC';
    const noReach = status === 'NO_ECONOMIC_REACH';
    const tone = positive
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : negative
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-100'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-100';
    const metric = (value: unknown, digits = 2) => Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{status}</div><div className="mt-1 text-[11px] opacity-80">{positive ? 'TimesFM mejoró históricamente el resultado económico agregado frente a LEGACY en la muestra consumida.' : negative ? 'TimesFM empeoró históricamente el resultado económico agregado frente a LEGACY.' : noReach ? 'La señal no llegó a cambiar la ejecución económica.' : 'Resultado económico histórico mixto; sin promoción.'}</div></div></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Mediana extra vs LEGACY</div><b className="text-xs text-white">{metric(aggregate.medianExcessFinalEur)} €</b><div className="mt-1 text-[9px] text-slate-600">{metric(aggregate.medianExcessReturnPctPoints)} pp retorno</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Escenarios positivos</div><b className="text-xs text-white">{String(aggregate.positiveScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Escenarios negativos</div><b className="text-xs text-white">{String(aggregate.negativeScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Reach económico</div><b className="text-xs text-white">{String(aggregate.scenariosWithEconomicReach ?? 'N/D')}/15</b><div className="mt-1 text-[9px] text-slate-600">órdenes/final distintos</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">TimesFM bate core</div><b className="text-xs text-white">{String(aggregate.candidateBeatsStructuralCoreScenarios ?? 'N/D')}/15</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">LEGACY bate core</div><b className="text-xs text-white">{String(aggregate.baselineBeatsStructuralCoreScenarios ?? 'N/D')}/15</b></div>
      </div>
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] text-amber-100">
        Diagnóstico histórico consumido: sirve para medir dinero y reach, pero no promociona producción. Confirmación prospectiva sigue obligatoria.
      </div>
    </div>;
  }
  if (result.study === 'TIMESFM_STAGE_B_PROSPECTIVE_CONFIRMATION_V1') {
    const status = String(result.status ?? 'RESULTADO');
    const collected = status === 'PROSPECTIVE_ANCHOR_COLLECTED';
    const missed = status === 'MISSED_WEEK_NO_RETROACTIVE_FORECAST';
    const tone = collected
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : missed
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-100'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-100';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{status}</div><div className="mt-1 text-[11px] opacity-80">{collected ? 'Forecast semanal persistido antes de outcomes.' : missed ? 'Semana perdida: no se permite backfill retrospectivo.' : 'Collector prospectivo sin acceso a outcomes.'}</div></div></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Information date</div><b className="text-xs text-white">{String(result.informationDate ?? 'N/D')}</b></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Anchors guardados</div><b className="text-xs text-white">{String(result.anchorCount ?? 0)}</b><div className="mt-1 text-[9px] text-slate-600">Objetivo mínimo: 26 maduros</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Outcomes</div><b className="text-xs text-white">{result.outcomesOpened === false ? 'CERRADOS' : 'REVISAR'}</b><div className="mt-1 text-[9px] text-slate-600">Producción LEGACY</div></div>
      </div>
    </div>;
  }
  if (result.study === 'SECTOR_52W_HIGH_LEADERSHIP_V1') {
    const diagnostic = result.diagnostic20 ?? {};
    const replication = result.replication20 ?? null;
    const tone = String(result.status ?? '').startsWith('PASS_')
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
      : String(result.status ?? '').startsWith('FAIL_')
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-100'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-100';
    const metric = (value: unknown) => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : 'N/D';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${tone}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{String(result.status ?? 'RESULTADO')}</div><div className="mt-1 text-[11px] opacity-80">Gate económico con stress 20 pb/lado. Producción permanece LEGACY.</div><div className="mt-1 font-mono text-[9px] opacity-60">{String(result.implementationRevision ?? 'REVISION_NO_REPORTADA')}</div></div></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Candidata</div><b className="text-xs text-white">{metric(diagnostic.candidate?.cagrPct)}% CAGR</b><div className="mt-1 text-[9px] text-slate-600">2013–2018 · 20 pb/lado</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">SPY</div><b className="text-xs text-white">{metric(diagnostic.spy?.cagrPct)}%</b><div className="mt-1 text-[9px] text-slate-600">Hurdle parent USA</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">URTH</div><b className="text-xs text-white">{metric(diagnostic.urth?.cagrPct)}%</b><div className="mt-1 text-[9px] text-slate-600">Hurdle global</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Basket 9</div><b className="text-xs text-white">{metric(diagnostic.equal9?.cagrPct)}%</b><div className="mt-1 text-[9px] text-slate-600">Control mismo universo</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Replicación</div><b className="text-xs text-white">{replication ? `${metric(replication.candidate?.cagrPct)}%` : 'NO ABIERTA'}</b><div className="mt-1 text-[9px] text-slate-600">{replication ? '2019–2025' : 'Sólo se abre si pasa diagnóstico'}</div></div>
      </div>
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-[10px] text-slate-400">
        Gate diagnóstico 20 pb: <b className={diagnostic.gatePassed ? 'text-emerald-200' : 'text-rose-200'}>{diagnostic.gatePassed ? 'PASS' : 'FAIL'}</b>
        {' · '}80% anual conjunto: {result.userFrequencyTarget == null ? 'N/D' : result.userFrequencyTarget.met ? 'CUMPLIDO' : 'NO CUMPLIDO'}
      </div>
    </div>;
  }
  if (result.version === 'FUNDAMENTAL_QUALITY_VALUATION_BROAD_PIT_V1') {
    const data = result.dataQuality ?? {};
    const cheap = result.groups?.cheapReasonable ?? {};
    const expensive = result.groups?.expensive ?? {};
    const interaction = result.interaction ?? {};
    const positive = String(result.verdict ?? '').includes('SUPPORTS_QUALITY_X_VALUATION');
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${positive ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-amber-500/30 bg-amber-500/10 text-amber-100'}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{String(result.verdict ?? 'RESULTADO')}</div><div className="mt-1 text-[11px] opacity-80">Diagnóstico histórico amplio. No autoriza promoción; producción permanece LEGACY.</div></div></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Cobertura causal</div><b className="text-xs text-white">{Number(data.qualityEvaluable ?? 0)} Quality evaluables</b><div className="mt-1 text-[9px] text-slate-600">{Number(data.historicalMembers ?? 0)} miembros PIT · {Number(data.highQualityWithValuation ?? 0)} high Quality con valoración</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Quality barata/razonable</div><b className="text-xs text-white">{Number(cheap.count ?? 0)} acciones</b><div className="mt-1 text-[9px] text-slate-600">Exceso medio: SPY {Number(cheap.meanExcessVsSpyPctPoints ?? 0).toFixed(2)} pp · URTH {Number(cheap.meanExcessVsUrthPctPoints ?? 0).toFixed(2)} pp</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Quality cara</div><b className="text-xs text-white">{Number(expensive.count ?? 0)} acciones</b><div className="mt-1 text-[9px] text-slate-600">Exceso medio: SPY {Number(expensive.meanExcessVsSpyPctPoints ?? 0).toFixed(2)} pp · URTH {Number(expensive.meanExcessVsUrthPctPoints ?? 0).toFixed(2)} pp</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Interacción</div><b className="text-xs text-white">{Number(interaction.meanReturnDeltaCheapMinusExpensivePctPoints ?? 0).toFixed(2)} pp</b><div className="mt-1 text-[9px] text-slate-600">Cheap/reasonable menos expensive en retorno medio.</div></div>
      </div>
    </div>;
  }
  if (result.version === 'QUALITY_ALLOCATION_DYNAMIC_FUTURE_FORWARD_V1') {
    const phase = result.phaseSummary ?? {};
    const persistence = result.persistence ?? {};
    const window = result.checkpointWindow ?? {};
    const meaning = futureForwardMeaning(result);
    const observations = Number(phase.observations ?? result.observationCount ?? 0);
    const resolved20 = Number(phase.resolved20SessionOutcomes ?? 0);
    const resolved60 = Number(phase.resolved60SessionOutcomes ?? 0);
    const implementationCount = Number(result.implementation?.frozenSourceCount ?? result.frozenSourceCount ?? 25);
    const integrityLabel = Number.isFinite(implementationCount) && implementationCount > 0 ? `${implementationCount}/${implementationCount}` : '25/25';
    return <div className="mt-4 space-y-3">
      <div className={`rounded-xl border p-4 ${meaning.tone}`}>
        <div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0"/><div><div className="text-sm font-black">{meaning.title}</div><div className="mt-1 text-[11px] opacity-80">{meaning.detail}</div></div></div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Protocolo</div><b className="text-xs text-white">COLLECTING · {observations}/12</b><div className="mt-1 text-[9px] text-slate-600">Producción continúa LEGACY</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Esta ejecución</div><b className="text-xs text-white">{result.observationRecordedThisRun === true ? 'CREÓ OBSERVACIÓN' : 'NO CREÓ OBSERVACIÓN'}</b><div className="mt-1 text-[9px] text-slate-600">{String(result.observationStatus ?? result.status ?? 'N/D')}</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Outcomes maduros</div><b className="text-xs text-white">20s: {resolved20} · 60s: {resolved60}</b><div className="mt-1 text-[9px] text-slate-600">Pendientes hasta que transcurran sesiones futuras</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Integridad</div><b className="text-xs text-emerald-200">{integrityLabel} congelados</b><div className="mt-1 text-[9px] text-slate-600">Fingerprint + hash chain</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="text-[9px] uppercase text-slate-500">Persistencia</div><b className="text-xs text-white">{persistence.mode === 'GITHUB_REPLAY_RESULTS' ? 'GitHub durable' : String(persistence.mode ?? 'N/D')}</b><div className="mt-1 text-[9px] text-slate-600">{String(persistence.branch ?? 'replay-results')} · sin backfill</div></div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 text-[10px] text-violet-100"><Clock3 className="mt-0.5 h-4 w-4 shrink-0"/><div><b>{nextWindowLabel(result.expectedObservationMonth)}</b><div className="mt-1 text-violet-100/70">Ventana actual: {String(window.status ?? 'N/D')}. Pulsar fuera de ventana puede verificar el estado, pero no añade una observación válida.</div></div></div>
    </div>;
  }
  return <div className="mt-3 rounded-lg bg-slate-950 p-3 text-[10px] text-slate-400">Resultado disponible. La evidencia técnica completa puede descargarse aparte.</div>;
}

function blockedMessage(reason: string | null | undefined): string | null {
  if (reason === 'RESEARCH_VALIDATION_LOCAL_ONLY') return 'Esta validación se ejecuta en el backend local, no en la web publicada. Aquí puedes consultar la evidencia existente.';
  if (reason === 'FRED_API_KEY_REQUIRED') return 'Falta FRED_API_KEY en el backend local. La validación no arrancará sin esa fuente.';
  if (reason === 'QUALITY_FF_DURABLE_GITHUB_TOKEN_REQUIRED' || reason === 'DURABLE_GITHUB_TOKEN_REQUIRED') {
    return 'Falta GITHUB_REPLAY_SYNC_TOKEN en el backend. El job no arrancará hasta que la persistencia durable esté disponible.';
  }
  if (reason === 'EODHD_API_KEY_REQUIRED') return 'Falta EODHD_API_KEY. La validación PIT amplia necesita la membresía histórica del S&P 500 y no arrancará sin ella.';
  if (reason === 'SEC_EDGAR_USER_AGENT_REQUIRED') return 'Falta SEC_EDGAR_USER_AGENT. Crea un secret server-side con un identificador y email real, por ejemplo: Custodia Trading Research tu_correo@dominio.com. No uses VITE_ ni pegues el correo en el código.';
  if (reason === 'SEC_EDGAR_USER_AGENT_INVALID') return 'SEC_EDGAR_USER_AGENT existe pero no incluye un email de contacto válido. Usa formato: Custodia Trading Research tu_correo@dominio.com.';
  if (reason === 'TIMESFM_REMOTE_RUNNER_REQUIRED') return 'Falta el Space gratuito Hugging Face ZeroGPU de TimesFM. AI Studio ya no descarga ni ejecuta el modelo.';
  if (reason === 'TIMESFM_MULTIVARIATE_RUNNER_ENDPOINT_REQUIRED') return 'El Space TimesFM todavía no expone multivariate_context_predict. Este job queda bloqueado antes de guards, Yahoo o inferencia.';
  if (reason === 'TIMESFM_MULTIVARIATE_RUNNER_VERSION_REQUIRED') return 'El Space TimesFM todavía no tiene la versión exacta requerida: API v3, lotes de 8 y 45 s por llamada. El job queda bloqueado antes de Yahoo o inferencia.';
  if (reason === 'TIMESFM_HF_TOKEN_REQUIRED') return 'Falta HF_TOKEN en el backend. TimesFM debe llamar a ZeroGPU autenticado para usar la cuota de tu cuenta y no la cuota anónima.';
  if (reason === 'TIMESFM_HF_TOKEN_QUOTA_PERMISSION_REQUIRED') return 'HF_TOKEN existe, pero no puede consultar la cuota ZeroGPU. El token necesita permiso Billing > Read billing usage and payment method status.';
  if (reason === 'TIMESFM_ZERO_GPU_QUOTA_INSUFFICIENT') return 'La cuota ZeroGPU autenticada restante no alcanza el mínimo reservado para los 4 lotes. El job queda bloqueado hasta recuperar cuota.';
  if (reason === 'TIMESFM_REMOTE_RUNNER_UNREACHABLE') return 'No se ha podido verificar el Space TimesFM. Este job queda bloqueado antes de guards, Yahoo o inferencia.';
  return reason || null;
}

function evidenceFilePart(value: string): string {
  return value.replace(/[:.]/g, '-').replace(/[^0-9A-Za-zTZ_-]/g, '_').slice(0, 120) || 'result';
}

function downloadJobEvidence(job: ValidationJob): void {
  if (job.result == null) throw new Error('VALIDATION_RESULT_NOT_AVAILABLE');
  const stamp = evidenceFilePart(job.finishedAt || new Date().toISOString());
  const filename = `${evidenceFilePart(job.id)}-${stamp}.json`;
  const payload = {
    jobId: job.id,
    jobName: job.name,
    status: job.status,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt,
    exitCode: job.exitCode,
    error: job.error,
    result: job.result
  };
  const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const ResearchValidationCenter: React.FC = () => {
  const [jobs, setJobs] = useState<ValidationJob[]>([]);
  const [history, setHistory] = useState<ValidationHistoryItem[]>([]);
  const [phase4Recovery, setPhase4Recovery] = useState<Phase4RecoveryStatus | null>(null);
  const [phase4R3, setPhase4R3] = useState<Phase4R3Status | null>(null);
  const [prerequisites, setPrerequisites] = useState<ValidationPrerequisites | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kronosCheckpoint, setKronosCheckpoint] = useState<KronosCheckpointStatus | null>(null);
  const [checkpointBusy, setCheckpointBusy] = useState(false);
  const [checkpointChecking, setCheckpointChecking] = useState(false);
  const [checkpointChecked, setCheckpointChecked] = useState(false);
  const [checkpointMessage, setCheckpointMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [launchingJobId, setLaunchingJobId] = useState<string | null>(null);
  const [eodhd, setEodhd] = useState<ProviderStatus | null>(null);
  const [alpha, setAlpha] = useState<ProviderStatus | null>(null);

  const inspectKronosCheckpoint = async () => {
    setCheckpointChecking(true);
    setCheckpointChecked(false);
    setCheckpointMessage('Consultando el checkpoint del backend… No se ejecutará ningún cálculo ni se modificará ningún archivo.');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(`${BASE}/kronos-stage-b/checkpoint/status`, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      const raw = await response.text();
      const data = parseKronosCheckpointStatusResponse(raw, response.headers.get('content-type') ?? '', response.status);
      setKronosCheckpoint(data);
      setCheckpointChecked(true);
      setCheckpointMessage(data.available
        ? data.durableConfirmed
          ? `GitHub replay-results confirmado: ${data.durablePaths ?? 0} trayectorias respaldadas. ${(data.locallySavedPaths ?? 0) > (data.durablePaths ?? 0) ? 'Hay cálculos locales todavía pendientes de sincronizar.' : 'Se puede recuperar el progreso tras reconstruir AI Studio.'}`
          : 'El checkpoint existe localmente, pero NO está confirmado en GitHub. Guarda una copia y no reconstruyas el entorno.'
        : 'No existe checkpoint local ni remoto en replay-results. La próxima ejecución empezará desde cero, con persistencia externa obligatoria.');
    } catch (error: any) {
      setKronosCheckpoint(null);
      const message = error?.name === 'AbortError'
        ? 'La consulta superó 12 segundos sin responder. El backend puede estar bloqueado o inaccesible; no se sabe si el checkpoint sigue guardado.'
        : error instanceof TypeError
          ? 'No se pudo conectar con el backend de validación. Comprueba la sesión de AI Studio; esto no demuestra pérdida del checkpoint.'
          : error?.message || String(error);
      setCheckpointMessage(`No se pudo revisar el progreso: ${message}`);
    } finally {
      window.clearTimeout(timeout);
      setCheckpointChecking(false);
    }
  };

  const downloadKronosCheckpoint = async () => {
    if (checkpointBusy || !kronosCheckpoint?.available) return;
    setCheckpointBusy(true);
    setCheckpointMessage(null);
    try {
      // Fetch through the same-origin app API; direct download navigation in
      // AI Studio embedded previews can be intercepted by its cookie gate.
      const response = await fetch(`${BASE}/kronos-stage-b/checkpoint/download`, {
        credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
      });
      const raw = await response.text();
      if (!response.ok) {
        try {
          const error = JSON.parse(raw);
          throw new Error(error?.error || `HTTP_${response.status}`);
        } catch (error: any) {
          if (error instanceof SyntaxError) {
            // Detect HTML auth gates even on non-200 responses.
            parseKronosCheckpointDownload(raw, response.headers.get('content-type') ?? '');
            throw new Error(`No se pudo descargar el checkpoint (HTTP ${response.status}).`);
          }
          throw error;
        }
      }
      const validJson = parseKronosCheckpointDownload(raw, response.headers.get('content-type') ?? '');
      const blob = new Blob([validJson], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      try {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'kronos-stage-b-checkpoint.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setCheckpointMessage('Descarga solicitada: copia JSON verificada como checkpoint Kronos Stage B. Conserve el archivo en un lugar seguro.');
    } catch (error: any) {
      setCheckpointMessage(`Descarga fallida: ${error?.message || String(error)}`);
    } finally {
      setCheckpointBusy(false);
    }
  };

  const restoreKronosCheckpoint = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setCheckpointBusy(true);
    try {
      const response = await fetch(`${BASE}/kronos-stage-b/checkpoint/restore`, {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: await file.arrayBuffer()
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || `HTTP_${response.status}`);
      setKronosCheckpoint(data.checkpoint as KronosCheckpointStatus);
      setCheckpointMessage('Checkpoint restaurado. La próxima ejecución reanudará lo guardado.');
    } catch (error: any) { setCheckpointMessage(error?.message || String(error)); }
    finally { setCheckpointBusy(false); }
  };

  const refresh = async () => {
    try {
      const [jobsResponse, recoveryResponse, r3Response, eodhdResponse, alphaResponse] = await Promise.all([
        fetch(`${BASE}/jobs`),
        fetch(`${BASE}/phase4-recovery`),
        fetch(`${BASE}/phase4-r3`),
        fetch('/api/eodhd/status'),
        fetch('/api/alpha-vantage/status')
      ]);
      const payload = await jobsResponse.json();
      if (!jobsResponse.ok) throw new Error(payload?.error || `HTTP_${jobsResponse.status}`);
      setJobs(Array.isArray(payload.jobs) ? payload.jobs : []);
      setHistory(Array.isArray(payload.history) ? payload.history : []);
      setPrerequisites(payload?.prerequisites ?? null);
      if (recoveryResponse.ok) setPhase4Recovery(await recoveryResponse.json());
      if (r3Response.ok) setPhase4R3(await r3Response.json());
      if (eodhdResponse.ok) setEodhd(await eodhdResponse.json());
      if (alphaResponse.ok) setAlpha(await alphaResponse.json());
      setError(null);
    } catch (e: any) { setError(e?.message || String(e)); }
  };

  useEffect(() => { void refresh(); void inspectKronosCheckpoint(); }, []);
  useEffect(() => {
    if (!jobs.some(job => job.status === 'RUNNING') && phase4Recovery?.status !== 'RUNNING' && phase4R3?.status !== 'RUNNING') return;
    const timer = window.setInterval(() => void refresh(), 2000);
    return () => window.clearInterval(timer);
  }, [jobs, phase4Recovery?.status, phase4R3?.status]);

  const run = async (id: string) => {
    setLoading(true); setLaunchingJobId(id); setError(null);
    try {
      const response = await fetch(`${BASE}/jobs/${encodeURIComponent(id)}/run`, { method: 'POST' });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 409 && payload?.error === 'VALIDATION_ALREADY_RUNNING') { await refresh(); return; }
        if (response.status === 409 && payload?.error === 'VALIDATION_ARCHIVED_READ_ONLY') {
          await refresh();
          setError(null);
          return;
        }
        throw new Error(payload?.detail || payload?.error || `HTTP_${response.status}`);
      }
      if (payload?.job) {
        setJobs(current => current.map(job => job.id === id ? { ...job, ...payload.job } : job));
      }
      void refresh();
    } catch (e: any) { setError(e?.message || String(e)); }
    finally { setLaunchingJobId(null); setLoading(false); }
  };

  const recoverPhase4Evidence = async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch(`${BASE}/phase4-recovery/run`, { method: 'POST' });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 409 && (payload?.error === 'PHASE4_EVIDENCE_RECOVERY_ALREADY_RUNNING' || payload?.error === 'PHASE4_DURABLE_EVIDENCE_ALREADY_AVAILABLE')) {
          await refresh();
          return;
        }
        throw new Error(payload?.detail || payload?.error || `HTTP_${response.status}`);
      }
      await refresh();
    } catch (e: any) { setError(e?.message || String(e)); }
    finally { setLoading(false); }
  };

  const runPhase4R3 = async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch(`${BASE}/phase4-r3/run`, { method: 'POST' });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 409 && (payload?.error === 'PHASE4_R3_ALREADY_RUNNING' || payload?.error === 'PHASE4_R3_DURABLE_EVIDENCE_ALREADY_AVAILABLE')) {
          await refresh();
          return;
        }
        throw new Error(payload?.detail || payload?.error || `HTTP_${response.status}`);
      }
      await refresh();
    } catch (e: any) { setError(e?.message || String(e)); }
    finally { setLoading(false); }
  };

  return <section className="mt-5 scroll-mt-20 rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-4 sm:p-5" id="research-validation-center">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-2"><TerminalSquare className="h-5 w-5 text-cyan-200"/></div>
        <div><h2 className="font-bold text-white">Validación de investigación</h2><p className="mt-1 max-w-3xl text-[11px] text-slate-400">La pantalla resume qué ocurrió y qué debes hacer después. Los guards y replays normales usan el backend de la app; TimesFM se delega a su runner separado. Sin IA ni GitHub Actions para los cálculos largos.</p></div>
      </div>
      <button type="button" onClick={() => void refresh()} className="touch-target w-full rounded-xl border border-slate-700 px-3 py-2 text-[11px] font-bold text-slate-300 hover:bg-slate-900 sm:w-auto"><RefreshCw className="mr-1 inline h-3.5 w-3.5"/>Actualizar estado</button>
    </div>

    <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-6 text-[10px]">
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><div className="uppercase text-slate-500">Yahoo Finance</div><b className="mt-1 block text-emerald-200">PRINCIPAL · ACTIVO</b><div className="mt-1 text-slate-600">Histórico REAL y discovery current/live.</div></div>
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><div className="uppercase text-slate-500">EODHD</div><b className={`mt-1 block ${providerClass(eodhd?.configured ?? null)}`}>{eodhd == null ? 'COMPROBANDO…' : eodhd.configured ? 'CONFIGURADO' : 'SIN API KEY'}</b><div className="mt-1 text-slate-600">Contraste secundario y fondos.</div></div>
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><div className="uppercase text-slate-500">SEC EDGAR PIT</div><b className={`mt-1 block ${providerClass(prerequisites?.secEdgarUserAgentConfigured ?? null)}`}>{prerequisites == null ? 'COMPROBANDO…' : prerequisites.secEdgarUserAgentConfigured ? 'USER-AGENT LISTO' : 'FALTA USER-AGENT'}</b><div className="mt-1 text-slate-600">Fundamentales causales por fecha de filing.</div></div>
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><div className="uppercase text-slate-500">Alpha Vantage</div><b className={`mt-1 block ${providerClass(alpha?.configured ?? null)}`}>{alpha == null ? 'COMPROBANDO…' : alpha.configured ? 'CONFIGURADO' : 'SIN API KEY'}</b><div className="mt-1 text-slate-600">Contraste secundario; no bloquea Yahoo.</div></div>
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><div className="uppercase text-slate-500">Persistencia research</div><b className={`mt-1 block ${providerClass(prerequisites?.githubReplaySyncConfigured ?? null)}`}>{prerequisites == null ? 'COMPROBANDO…' : prerequisites.githubReplaySyncConfigured ? 'GITHUB LISTO' : 'FALTA TOKEN'}</b><div className="mt-1 text-slate-600">Future-forward y evidencia de validación se anclan en replay-results.</div></div>
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3"><div className="uppercase text-slate-500">TimesFM runner</div><b className={`mt-1 block ${providerClass(prerequisites?.timesFmRemoteRunnerConfigured ?? null)}`}>{prerequisites == null ? 'COMPROBANDO…' : prerequisites.timesFmRemoteRunnerConfigured ? 'REMOTO · LISTO' : 'NO CONFIGURADO'}</b><div className="mt-1 text-slate-600">Checkpoint e inferencia en Hugging Face ZeroGPU gratuito; sin billing.</div></div>
    </div>

    {error && <div className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-[11px] text-rose-100">{error}</div>}
    <div className="mt-4 space-y-3">
      {jobs.map(job => {
        const blocked = blockedMessage(job.blockedReason);
        return <div key={job.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Activity className="h-4 w-4 text-violet-300"/><b className="text-sm text-white">{job.name}</b><span className={`rounded-full border px-2 py-0.5 text-[8px] font-black ${badge(job.status)}`}>{job.status}</span></div><p className="mt-1 text-[10px] text-slate-500">{job.description}</p>{(launchingJobId === job.id || job.currentStep) && <div className="mt-2 text-[10px] text-cyan-200">Ejecutando: {launchingJobId === job.id ? 'Solicitando ejecución al backend…' : job.currentStep}</div>}{blocked && <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2 text-[10px] text-amber-200">{blocked}</div>}{job.id === 'timesfm-stage-a-smoke-v1' && job.runnerReachable === false && <div className="mt-2 rounded-lg border border-rose-500/25 bg-rose-500/5 p-2 text-[10px] text-rose-200">Runner TimesFM no accesible: {job.runnerError || 'sin respuesta'}</div>}</div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {job.result != null && <button type="button" onClick={() => downloadJobEvidence(job)} className="touch-target flex w-full items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-[11px] font-black text-cyan-100 sm:w-auto"><Download className="mr-1 h-3.5 w-3.5"/>Evidencia JSON</button>}
              <button type="button" disabled={loading || job.status === 'RUNNING' || job.readyToRun === false} onClick={() => void run(job.id)} className="touch-target w-full rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-[11px] font-black text-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"><Play className="mr-1 inline h-3.5 w-3.5"/>{launchingJobId === job.id ? 'Arrancando…' : job.status === 'RUNNING' ? 'En ejecución' : job.readyToRun === false ? 'Bloqueado por preflight' : job.id === 'fundamental-quality-valuation-broad-pit-v1' ? 'Ejecutar validación PIT' : job.id === 'sector-52w-high-leadership-v1' ? 'Ejecutar diagnóstico 52W · rev. técnica 3' : job.id === 'timesfm-stage-a-smoke-v1' ? 'Ejecutar smoke TimesFM 3.0' : job.id === 'timesfm-stage-b-predictive-benchmark-v1' ? 'Ejecutar benchmark TimesFM Stage B' : job.id === 'timesfm-stage-b-prospective-confirmation-v1' ? 'Registrar forecast semanal TimesFM' : job.id === 'timesfm-relative-rank-economic-diagnostic-v1' ? 'Ejecutar diagnóstico económico TimesFM' : job.id === 'timesfm-allocation-bridge-posthoc-v1' ? 'Ejecutar bridge económico TimesFM' : job.id === 'timesfm-direct-selector-historical-diagnostic-v1' ? 'Comparar TimesFM directo vs app vs core' : job.id === 'timesfm-multivariate-context-v1' ? 'Ejecutar TimesFM multivariante V1' : job.id === 'timesfm-panel-sticky-oos-v1' ? 'Ejecutar TimesFM Panel Sticky OOS' : job.id === 'timesfm-panel-sticky-oos-v1-postmortem' ? 'Analizar señal OOS TimesFM' : job.id === 'pead-analyst-surprise-v1' ? 'Ejecutar señal PEAD 60 sesiones' : job.id === 'kronos-stage-a-smoke-v1' ? 'Ejecutar smoke Kronos' : job.id === 'pead-yahoo-calendar-source-audit-r3' ? 'Ejecutar audit Yahoo REAL PEAD R3' : job.id === 'core-outperformance-profitability-pit-v1' ? 'Ejecutar Operating Profitability PIT' : job.id === 'core-outperformance-profitability-pit-r2' ? 'Ejecutar Operating Profitability PIT R2' : job.id === 'static-ucits-factor-market-data-preflight-v1' ? 'Comprobar datos REAL de 4 ETFs' : job.id === 'static-ucits-factor-issuer-annual-reconciliation-v1' ? 'Contrastar gestoras y BCE' : job.id === 'static-ucits-factor-economic-diagnostic-r1' ? 'Comparar patrimonio neto vs EUNL' : 'Comprobar / ejecutar checkpoint'}</button>
            </div>
          </div>
          {job.id === 'kronos-stage-b-diagnostic-v1' && <div className="mt-3 rounded-lg border border-cyan-500/20 bg-slate-950/40 p-3 text-[10px] text-slate-300">
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-cyan-200">Checkpoint Kronos · guardado por minibatch</b>
              <button type="button" disabled={checkpointChecking || checkpointBusy} onClick={() => void inspectKronosCheckpoint()} aria-busy={checkpointChecking} className="rounded border border-slate-600 px-2 py-1 font-bold disabled:opacity-50">{checkpointChecking ? 'Consultando…' : 'Revisar progreso'}</button>
              {kronosCheckpoint?.available && <button type="button" disabled={checkpointBusy} onClick={() => void downloadKronosCheckpoint()} className="rounded border border-cyan-600 px-2 py-1 font-bold text-cyan-200 disabled:opacity-40"><Download className="mr-1 inline h-3 w-3"/>Guardar copia JSON</button>}
              {!kronosCheckpoint?.available && job.status !== 'RUNNING' && <label className={`rounded border border-slate-600 px-2 py-1 font-bold ${checkpointBusy ? 'opacity-40' : 'cursor-pointer'}`}>Restaurar copia JSON<input type="file" accept=".json,application/json" disabled={checkpointBusy} className="hidden" onChange={event => void restoreKronosCheckpoint(event)}/></label>}
            </div>
            <div className="mt-2" role="status" aria-live="polite" aria-atomic="true">
              {checkpointChecking && <p className="font-bold text-cyan-200">Consultando el backend… (máximo 12 segundos)</p>}
              {checkpointChecked && kronosCheckpoint?.available && <div className="space-y-1">
                <p className="font-bold text-emerald-200">{`${kronosCheckpoint.completedAnchors ?? 0}/31 trimestres completos · ${kronosCheckpoint.completedPaths ?? 0} de hasta ${kronosCheckpoint.expectedMaximumPaths ?? 5580} trayectorias calculadas (${kronosCheckpoint.progressPctOfMaximum ?? 0} %)`}</p>
                <p className="font-bold text-cyan-200">{`Respaldo GitHub replay-results: ${kronosCheckpoint.durablePaths ?? 0} trayectorias · sólo locales: ${Math.max(0,(kronosCheckpoint.locallySavedPaths ?? 0)-(kronosCheckpoint.durablePaths ?? 0))}`}</p>
              </div>}
              {!checkpointChecked && !checkpointChecking && !checkpointMessage && <p className="text-slate-400">Pulsa «Revisar progreso» para comprobar si sigue existiendo el checkpoint. No inicia ningún cálculo.</p>}
              {checkpointMessage && <p className={`mt-1 rounded-md border px-2 py-2 font-bold ${checkpointMessage.startsWith('No se pudo') ? 'border-rose-500/40 bg-rose-500/10 text-rose-200' : 'border-amber-500/30 bg-amber-500/10 text-amber-200'}`}>{checkpointMessage}</p>}
            </div>
            <p className="mt-1 text-slate-500">La copia descargada permite restaurar lo calculado si el entorno pierde su carpeta .runtime. Restaurar nunca sobreescribe otro checkpoint existente.</p>
          </div>}
          {resultSummary(job.result)}
          {(job.output || job.error) && <details className="mt-3"><summary className="touch-target flex cursor-pointer items-center text-[10px] font-bold text-slate-500">Salida técnica</summary><pre className="mobile-scroll-x mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-black/40 p-3 text-[10px] text-slate-400">{job.error ? `${job.error}\n\n` : ''}{job.output}</pre></details>}
        </div>;
      })}
      {!jobs.length && !error && <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-[10px] text-slate-500">No hay una validación de investigación pendiente. Las fases cerradas permanecen en el histórico.</div>}
    </div>

    {history.length > 0 && <details className="mt-4 border-t border-slate-800 pt-3">
      <summary className="touch-target flex cursor-pointer items-center text-[10px] font-bold text-slate-500">Histórico de investigación · {history.length} controles archivados</summary>
      <div className="mt-2 space-y-1.5 text-[9px] leading-relaxed text-slate-600">
        {history.map(item => <div key={item.id} className="flex flex-wrap items-center gap-2">
          <span>{item.label}</span>
          {item.id === PHASE4_JOB_ID && phase4Recovery?.evidenceAvailable && <a href={`${BASE}/phase4-recovery/result.json`} className="rounded border border-cyan-500/20 px-2 py-0.5 font-bold text-cyan-200"><Download className="mr-1 inline h-3 w-3"/>R2 reconstruida</a>}
          {item.id === PHASE4_JOB_ID && !phase4Recovery?.evidenceAvailable && <button type="button" disabled={loading || phase4Recovery?.status === 'RUNNING' || phase4Recovery?.recoveryAllowed === false} onClick={() => void recoverPhase4Evidence()} className="rounded border border-amber-500/25 px-2 py-0.5 font-bold text-amber-200 disabled:opacity-40"><RefreshCw className={`mr-1 inline h-3 w-3 ${phase4Recovery?.status === 'RUNNING' ? 'animate-spin' : ''}`}/>{phase4Recovery?.status === 'RUNNING' ? 'Recuperando evidencia…' : 'Recuperar evidencia perdida'}</button>}
          {item.id === PHASE4_JOB_ID && phase4Recovery?.status === 'FAILED' && <span className="text-rose-300">{phase4Recovery.error || 'Falló la recuperación'}</span>}

          {item.id === PHASE4_JOB_ID && phase4R3?.evidenceAvailable && <a href={`${BASE}/phase4-r3/result.json`} className="rounded border border-emerald-500/25 px-2 py-0.5 font-bold text-emerald-200"><Download className="mr-1 inline h-3 w-3"/>R3 · {phase4R3.verdict ?? 'resultado'}</a>}
          {item.id === PHASE4_JOB_ID && !phase4R3?.evidenceAvailable && phase4Recovery?.evidenceAvailable && <button type="button" disabled={loading || phase4R3?.status === 'RUNNING' || phase4R3?.readyToRun !== true} onClick={() => void runPhase4R3()} className="rounded border border-violet-500/25 px-2 py-0.5 font-bold text-violet-200 disabled:opacity-40"><Play className="mr-1 inline h-3 w-3"/>{phase4R3?.status === 'RUNNING' ? `R3 · ${phase4R3.currentStep ?? 'ejecutando'}` : 'Continuar Fase 4 · R3'}</button>}
          {item.id === PHASE4_JOB_ID && phase4R3?.status === 'FAILED' && <span className="text-rose-300">R3: {phase4R3.error || 'falló el preflight/runner'}</span>}
        </div>)}
      </div>
      {phase4Recovery?.output && <details className="mt-2"><summary className="cursor-pointer text-[9px] font-bold text-slate-500">Salida recuperación Fase 4</summary><pre className="mobile-scroll-x mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-black/40 p-3 text-[9px] text-slate-500">{phase4Recovery.output}</pre></details>}
      {phase4R3?.output && <details className="mt-2"><summary className="cursor-pointer text-[9px] font-bold text-slate-500">Salida Fase 4 · R3</summary><pre className="mobile-scroll-x mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-black/40 p-3 text-[9px] text-slate-500">{phase4R3.output}</pre></details>}
    </details>}
  </section>;
};
