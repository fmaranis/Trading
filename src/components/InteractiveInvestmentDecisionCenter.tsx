import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, CircleDollarSign, RefreshCw, ShieldCheck, WalletCards } from 'lucide-react';
import {
  AssetUniverseScanResult,
  AssetUniverseScanner,
  CASH_BENCHMARK_UPDATED_EVENT,
  CashBenchmarkService,
  EUR_PORTFOLIO_DISCOVERY_UNIVERSE,
  InvestmentDecisionEngine,
  InvestmentDecisionResult,
  InvestorRiskProfile,
  InvestmentHorizonYears,
  PortfolioCandidateGate,
  PortfolioPositionHealthService,
  USER_PORTFOLIO_UPDATED_EVENT,
  UserPortfolioService,
  type PortfolioCandidateGateResult,
  type PortfolioPositionHealthResult
} from '../investment/decision';
import { AlphaVantageCrossValidationResult, AlphaVantageCrossValidationService, AlphaVantageStatus } from '../investment/data/marketData/alphaVantageCrossValidation';
import { EodhdCrossValidationResult, EodhdCrossValidationService, EodhdStatus } from '../investment/data/marketData/eodhdCrossValidation';
import { RecommendationEvidencePanel } from './RecommendationEvidencePanel';
import { MarketUtilityDashboard } from './MarketUtilityDashboard';
import { DecisionGuardrailsPanel } from './DecisionGuardrailsPanel';
import { InvestmentResearchLab } from './InvestmentResearchLab';

function isoDate(d: Date): string { return d.toISOString().slice(0, 10); }
/**
 * The live decision path only needs 252 bars for scanner risk, 180 for the
 * allocator and 120 for the regime volatility baseline. Three calendar years
 * normally provide well above 500 daily observations while avoiding seven
 * years of payload/parse work for every live instrument.
 */
function liveDecisionHistoryStart(): string { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - 3); return isoDate(d); }
function pct(v: number): string { return `${(v * 100).toFixed(1)}%`; }
function confidenceClass(level: string): string {
  return level === 'HIGH' ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
    : level === 'MEDIUM' ? 'text-amber-300 border-amber-500/30 bg-amber-500/10'
      : 'text-rose-300 border-rose-500/30 bg-rose-500/10';
}
function portfolioDeployableCapital(): number {
  const p = UserPortfolioService.load();
  return Math.max(0, (p.stagedCapitalPlan?.availableEur ?? 0) + p.cashEur);
}
function methodFor(profile: InvestorRiskProfile): InvestmentDecisionResult['recommendedMethod'] {
  return profile === 'LOW' ? 'INVERSE_VOLATILITY' : profile === 'MEDIUM' ? 'RISK_PARITY_ERC' : 'RELATIVE_MOMENTUM';
}
function cashRole(result: InvestmentDecisionResult, eligibleCount: number | null, hasAcceptedMarketData: boolean): { label: string; reason: string; className: string } {
  if (!hasAcceptedMarketData) {
    return {
      label: 'MERCADO SIN DATOS VERIFICABLES',
      reason: 'No existen suficientes cotizaciones de mercado aceptadas para valorar alternativas. Se bloquean las compras por falta de datos; esto NO demuestra que mantener efectivo sea económicamente mejor.',
      className: 'border-rose-500/35 bg-rose-500/10 text-rose-100'
    };
  }
  if (result.cashWeight >= 0.999999) {
    return {
      label: 'CASH PRIORITARIO',
      reason: 'Los filtros actuales no autorizan invertir la liquidez disponible. El 100% corresponde al capital para nuevas operaciones, no a toda tu cartera. La comparación con la cuenta remunerada se basa en momentum pasado, no en una rentabilidad futura garantizada.',
      className: 'border-sky-500/35 bg-sky-500/10 text-sky-100'
    };
  }
  if (result.marketRegime === 'BEAR_HIGH_VOL' || result.marketRegime === 'BEAR_LOW_VOL' || result.marketRegime === 'SIDEWAYS_HIGH_VOL') {
    return {
      label: 'REFUGIO DEFENSIVO',
      reason: `El régimen ${result.marketRegime} eleva deliberadamente el peso de efectivo. El cash compite con los activos, cobra la TAE configurada y reduce exposición mientras el entorno sea adverso.`,
      className: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-100'
    };
  }
  if (eligibleCount === 0) {
    return {
      label: 'REFUGIO POR FALTA DE OPORTUNIDAD',
      reason: 'Ningún candidato supera simultáneamente la cuenta remunerada y el consenso mínimo. No invertir el capital disponible es, por tanto, la alternativa económica preferida hoy.',
      className: 'border-amber-500/35 bg-amber-500/10 text-amber-100'
    };
  }
  if (result.cashWeight >= 0.12) {
    return {
      label: 'RESERVA ESTRATÉGICA',
      reason: 'El perfil de riesgo y el régimen mantienen una reserva deliberada en efectivo aunque existan oportunidades. Esa reserva sigue remunerada y disponible para futuras entradas.',
      className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
    };
  }
  return {
    label: 'BUFFER OPERATIVO',
    reason: 'El motor mantiene una fracción pequeña de efectivo por disciplina de cartera. No se interpreta como dinero ocioso: sigue remunerado y conserva opcionalidad para nuevas entradas.',
    className: 'border-slate-700 bg-slate-900 text-slate-200'
  };
}
function cashOnlyDecision(scan: AssetUniverseScanResult, capitalEur: number, riskProfile: InvestorRiskProfile, horizonYears: InvestmentHorizonYears): InvestmentDecisionResult {
  const hasAcceptedMarketData = scan.candidates.some(candidate => candidate.status === 'ACCEPTED');
  const asOfDate = scan.candidates.filter(c => c.status === 'ACCEPTED' && c.asOfDate).map(c => c.asOfDate!).sort().at(-1) ?? isoDate(new Date());
  return {
    generatedAt: new Date().toISOString(), asOfDate, dataAgeDays: 0, currency: 'EUR', capitalEur, riskProfile, horizonYears,
    marketRegime: 'UNKNOWN', regimeTrendPct: null, regimeVolatilityPct: null,
    confidence: hasAcceptedMarketData ? 'MEDIUM' : 'LOW', confidenceScore: hasAcceptedMarketData ? 70 : 0,
    recommendedMethod: methodFor(riskProfile), cashWeight: 1, cashAmountEur: capitalEur, assets: [],
    portfolioDatasetFingerprint: `CASH_ONLY:${asOfDate}`, evidence: 'REAL_ONLY',
    warnings: hasAcceptedMarketData
      ? ['Ningún candidato supera los filtros actuales para dinero nuevo. No se fuerza una inversión.']
      : ['NO_ACCEPTED_REAL_MARKET_DATA: no es posible distinguir oportunidades de ausencia de datos. Ninguna orden se autoriza.'],
    summary: !hasAcceptedMarketData
      ? 'Mercado sin cotizaciones aceptadas y verificables. No se pueden justificar compras ni concluir que mantener efectivo sea mejor.'
      : capitalEur > 0
        ? `Ningún candidato supera los gates actuales; mantener ${capitalEur.toFixed(2)} € de liquidez disponible hasta una nueva decisión con datos verificables.`
        : 'No hay liquidez nueva disponible y ningún candidato supera los gates actuales; no se genera ninguna orden.',
    methodology: ['Descubrimiento REAL y fail-closed ante falta de datos.', 'Filtro previo: superar efectivo + consenso BUY.', 'La ausencia de elegibles no prueba rentabilidad futura del cash.']
  };
}
function decisionWithZeroDeployableCapital(scan: AssetUniverseScanResult, riskProfile: InvestorRiskProfile, horizonYears: InvestmentHorizonYears): InvestmentDecisionResult {
  // InvestmentDecisionEngine requires a strictly positive request only to scale
  // monetary outputs. Its market regime and portfolio weights are capital-scale
  // invariant. Use 1 EUR internally, then explicitly zero every monetary output
  // so the product never invents deployable cash when the real balance is zero.
  const analytical = InvestmentDecisionEngine.decide(scan.dataset, { capitalEur: 1, riskProfile, horizonYears });
  return {
    ...analytical,
    capitalEur: 0,
    cashAmountEur: 0,
    assets: analytical.assets.map(asset => ({ ...asset, amountEur: 0 })),
    warnings: [...analytical.warnings, 'NO_DEPLOYABLE_CAPITAL_ANALYTICAL_WEIGHTS_ONLY'],
    summary: 'No hay liquidez nueva disponible. Se conserva el análisis REAL de régimen y pesos relativos, pero no se genera ninguna orden ni se crea dinero ficticio.'
  };
}

type Workspace = 'HOME' | 'PORTFOLIO' | 'RESEARCH' | 'REPLAY';

export const InteractiveInvestmentDecisionCenter: React.FC<{ workspace?: Workspace; onWorkspaceChange?: (workspace: Workspace) => void }> = ({ workspace: controlledWorkspace, onWorkspaceChange }) => {
  const [localWorkspace, setLocalWorkspace] = useState<Workspace>('PORTFOLIO');
  const workspace = controlledWorkspace ?? localWorkspace;
  const isDecisionWorkspace = workspace === 'HOME' || workspace === 'PORTFOLIO';
  const setWorkspace = onWorkspaceChange ?? setLocalWorkspace;
  const [researchSymbol, setResearchSymbol] = useState<string | null>(null);
  const [capital, setCapital] = useState(() => portfolioDeployableCapital());
  const [riskProfile, setRiskProfile] = useState<InvestorRiskProfile>('MEDIUM');
  const [horizon, setHorizon] = useState<InvestmentHorizonYears>(3);
  const [rawScan, setRawScan] = useState<AssetUniverseScanResult | null>(null);
  const [scanReceipt, setScan] = useState<{ scan: AssetUniverseScanResult; rawScan: AssetUniverseScanResult; cashRevision: number; cashBenchmarkAnnualPct: number } | null>(null);
  const [storedCandidateGate, setCandidateGate] = useState<PortfolioCandidateGateResult | null>(null);
  const [positionHealthReceipt, setPositionHealth] = useState<{ result: PortfolioPositionHealthResult; scan: AssetUniverseScanResult; portfolioRevision: number; cashRevision: number; cashBenchmarkAnnualPct: number; portfolioFingerprint: string } | null>(null);
  const [positionHealthLoading, setPositionHealthLoading] = useState(false);
  const [portfolioRevision, setPortfolioRevision] = useState(0);
  const [cashRevision, setCashRevision] = useState(0);
  const [decisionReceipt, setResult] = useState<{ result: InvestmentDecisionResult; scan: AssetUniverseScanResult; capital: number; riskProfile: InvestorRiskProfile; horizon: InvestmentHorizonYears; cashRevision: number; cashBenchmarkAnnualPct: number } | null>(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const marketRefreshInFlight = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [lastMarketRefresh, setLastMarketRefresh] = useState<string | null>(null);
  const [localRevision, setLocalRevision] = useState(0);
  const [eodhdStatus, setEodhdStatus] = useState<EodhdStatus | null>(null);
  const [eodhdValidation, setEodhdValidation] = useState<EodhdCrossValidationResult | null>(null);
  const [eodhdLoading, setEodhdLoading] = useState(false);
  const [eodhdError, setEodhdError] = useState<string | null>(null);
  const [alphaStatus, setAlphaStatus] = useState<AlphaVantageStatus | null>(null);
  const [alphaValidation, setAlphaValidation] = useState<AlphaVantageCrossValidationResult | null>(null);
  const [alphaLoading, setAlphaLoading] = useState(false);
  const [alphaError, setAlphaError] = useState<string | null>(null);
  const cashBenchmarkAnnualPct = CashBenchmarkService.load();
  // Gate and decision are separate calculations: neither may retain authority
  // after its current market, deployable cash, risk, horizon or TAE changes.
  const scan = scanReceipt?.rawScan === rawScan
    && scanReceipt.cashRevision === cashRevision
    && scanReceipt.cashBenchmarkAnnualPct === cashBenchmarkAnnualPct
    ? scanReceipt.scan : null;
  const candidateGate = scan && storedCandidateGate?.scan === scan ? storedCandidateGate : null;
  const result = decisionReceipt?.scan === scan
    && decisionReceipt.capital === capital
    && decisionReceipt.riskProfile === riskProfile
    && decisionReceipt.horizon === horizon
    && decisionReceipt.cashRevision === cashRevision
    && decisionReceipt.cashBenchmarkAnnualPct === cashBenchmarkAnnualPct
    ? decisionReceipt.result : null;
  // Bind the receipt before the next effect runs; an earlier health result
  // must not render a plan or register a purchase for a newer account revision.
  const positionHealth = positionHealthReceipt?.scan === scan
    && positionHealthReceipt.portfolioRevision === portfolioRevision
    && positionHealthReceipt.cashRevision === cashRevision
    && positionHealthReceipt.cashBenchmarkAnnualPct === cashBenchmarkAnnualPct
    && positionHealthReceipt.portfolioFingerprint === JSON.stringify(UserPortfolioService.load())
    ? positionHealthReceipt.result : null;

  const inspectAsset = (symbolOrIsin: string) => {
    const clean = symbolOrIsin.trim().toUpperCase();
    if (!clean) return;
    setResearchSymbol(clean);
    setWorkspace('RESEARCH');
    window.setTimeout(() => document.getElementById('single-asset-research')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };

  const shortlistPayload = (scanResult: AssetUniverseScanResult) => scanResult.selected
    .filter(c => c.asset.instrumentType !== 'MUTUAL_FUND')
    .map(c => ({ ticker: c.asset.ticker, asOfDate: c.asOfDate, lastClose: c.lastClose }));

  const runAlphaReserveValidation = async (scanResult: AssetUniverseScanResult) => {
    const payload = shortlistPayload(scanResult);
    if (!payload.length) return;
    setAlphaLoading(true); setAlphaError(null); setAlphaValidation(null);
    try {
      const status = await AlphaVantageCrossValidationService.getStatus();
      setAlphaStatus(status);
      if (!status.configured) return;
      setAlphaValidation(await AlphaVantageCrossValidationService.crossValidate(payload));
    } catch (e: any) { setAlphaError(e?.message || String(e)); }
    finally { setAlphaLoading(false); }
  };

  const runSecondaryValidation = async () => {
    if (!scan) return;
    const payload = shortlistPayload(scan);
    if (!payload.length) return;
    setEodhdLoading(true); setEodhdError(null); setAlphaValidation(null); setAlphaError(null);
    try {
      const status = await EodhdCrossValidationService.getStatus();
      setEodhdStatus(status);
      if (!status.configured) { void runAlphaReserveValidation(scan); return; }
      const validation = await EodhdCrossValidationService.crossValidate(payload);
      setEodhdValidation(validation);
      if (validation.summaryState !== 'AVAILABLE' || validation.divergent > 0) void runAlphaReserveValidation(scan);
      else { try { setAlphaStatus(await AlphaVantageCrossValidationService.getStatus()); } catch {} }
    } catch (e: any) { setEodhdError(e?.message || String(e)); void runAlphaReserveValidation(scan); }
    finally { setEodhdLoading(false); }
  };

  const refreshMarket = async (forceRefresh: boolean) => {
    // Fail closed: an unsuccessful or in-flight refresh must never leave an old
    // BUY/SELL plan visible as though it had been confirmed with current data.
    // The old scan can remain in persisted research exports but cannot fund
    // an actionable order until the fresh canonical chain completes again.
    if (marketRefreshInFlight.current) return;
    marketRefreshInFlight.current = true;
    setMarketLoading(true); setError(null);
    setRawScan(null);
    setScan(null);
    setCandidateGate(null);
    setResult(null);
    setPositionHealth(null);
    setEodhdValidation(null);
    setAlphaValidation(null);
    try {
      const scanResult = await AssetUniverseScanner.scan(
        EUR_PORTFOLIO_DISCOVERY_UNIVERSE,
        liveDecisionHistoryStart(),
        isoDate(new Date()),
        { forceRefresh, concurrency: 3, maxSelected: 12, minimumBars: 252, maxDataAgeDays: 7 }
      );
      setRawScan(scanResult);
      setLastMarketRefresh(new Date().toLocaleString('es-ES'));
    } catch (e: any) { setError(e?.message || String(e)); }
    finally {
      marketRefreshInFlight.current = false;
      setMarketLoading(false);
    }
  };

  useEffect(() => {
    const start = () => { void refreshMarket(false); };
    const idle = (window as any).requestIdleCallback as ((cb: () => void, options?: { timeout: number }) => number) | undefined;
    if (idle) { const id = idle(start, { timeout: 1200 }); return () => (window as any).cancelIdleCallback?.(id); }
    const id = window.setTimeout(start, 180);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!rawScan) return;
    const cashBenchmarkAnnualPct = CashBenchmarkService.load();
    const gate = PortfolioCandidateGate.apply(rawScan, cashBenchmarkAnnualPct, 12);
    setCandidateGate(gate); setScan({ scan: gate.scan, rawScan, cashRevision, cashBenchmarkAnnualPct });
  }, [rawScan, cashRevision]);

  useEffect(() => {
    const syncPortfolio = () => {
      setCapital(prev => { const next = portfolioDeployableCapital(); return Math.abs(prev - next) > 0.01 ? next : prev; });
      setPortfolioRevision(v => v + 1);
    };
    const syncCash = () => setCashRevision(v => v + 1);
    window.addEventListener('focus', syncPortfolio);
    window.addEventListener(USER_PORTFOLIO_UPDATED_EVENT, syncPortfolio as EventListener);
    window.addEventListener(CASH_BENCHMARK_UPDATED_EVENT, syncCash as EventListener);
    return () => {
      window.removeEventListener('focus', syncPortfolio);
      window.removeEventListener(USER_PORTFOLIO_UPDATED_EVENT, syncPortfolio as EventListener);
      window.removeEventListener(CASH_BENCHMARK_UPDATED_EVENT, syncCash as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!scan) { setPositionHealth(null); return; }
    let active = true;
    setPositionHealth(null);
    setPositionHealthLoading(true);
    const portfolio = UserPortfolioService.load();
    const cashBenchmarkAnnualPct = CashBenchmarkService.load();
    const portfolioFingerprint = JSON.stringify(portfolio);
    PortfolioPositionHealthService.evaluate(portfolio, scan, cashBenchmarkAnnualPct)
      .then(result => { if (active) setPositionHealth({ result, scan, portfolioRevision, cashRevision, cashBenchmarkAnnualPct, portfolioFingerprint }); })
      .catch(() => { if (active) setPositionHealth(null); })
      .finally(() => { if (active) setPositionHealthLoading(false); });
    return () => { active = false; };
  }, [scan, portfolioRevision, cashRevision]);

  useEffect(() => {
    if (!scan) return;
    try {
      const next = scan.selected.length > 0
        ? capital > 0
          ? InvestmentDecisionEngine.decide(scan.dataset, { capitalEur: capital, riskProfile, horizonYears: horizon })
          : decisionWithZeroDeployableCapital(scan, riskProfile, horizon)
        : cashOnlyDecision(scan, capital, riskProfile, horizon);
      setResult({ result: next, scan, capital, riskProfile, horizon, cashRevision, cashBenchmarkAnnualPct: CashBenchmarkService.load() }); setLocalRevision(v => v + 1); setError(null);
    } catch (e: any) { setResult(null); setError(e?.message || String(e)); }
  }, [scan, capital, riskProfile, horizon, cashRevision]);

  const cashDecision = result ? cashRole(result, candidateGate?.eligibleCount ?? null, (rawScan?.accepted ?? 0) > 0) : null;
  const oneYearCashInterestEur = result ? result.cashAmountEur * cashBenchmarkAnnualPct / 100 : 0;

  return <div className="space-y-5">


    {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"><b>No puedo calcular el mercado actual. No se presentan órdenes operativas.</b> {error}</div>}
    {marketLoading && !scan && <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">Actualizando automáticamente el mercado REAL ampliado…</div>}

    <div hidden={!isDecisionWorkspace} className="space-y-5">
      <section className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/35 via-slate-900 to-slate-950 p-4 sm:p-6">
        <div className="max-w-3xl"><div className="flex items-center gap-2"><WalletCards className="h-5 w-5 text-emerald-300"/><h1 className="text-xl sm:text-2xl font-bold text-white">{workspace === 'HOME' ? 'Qué hacer hoy' : 'Mi cartera real'}</h1></div><p className="mt-2 text-sm text-slate-300">La pantalla responde primero si hay que mover dinero hoy. Después puedes abrir las razones, controles y metodología.</p></div>
        <div className="mt-3"><div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3"><span className="text-[10px] uppercase text-emerald-300">Liquidez para nuevas operaciones</span><div className="mt-1 text-xl font-mono font-bold">{capital.toFixed(2)} €</div><div className="mt-1 text-[9px] text-slate-500">Saldo real; nunca se fuerza un mínimo técnico.</div></div></div>
        <details className="mt-3 rounded-xl border border-slate-700 bg-slate-950/50 p-3">
          <summary className="touch-target cursor-pointer text-sm font-semibold text-slate-300">Configuración de inversión · {riskProfile === 'LOW' ? 'Bajo' : riskProfile === 'HIGH' ? 'Alto' : 'Medio'} · {horizon} años · {cashBenchmarkAnnualPct.toFixed(1)}% TAE</summary>
          <p className="mt-2 text-[10px] text-slate-400">Riesgo y horizonte se aplican al plan de esta sesión; al volver a abrir la app se restablecen los valores iniciales. Los avisos privados evalúan salud de posiciones y no son ese plan de ejecución.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3"><label className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3"><span className="text-[10px] uppercase text-sky-300">Cuenta operativa remunerada</span><div className="mt-1 flex items-center gap-2"><input type="number" min="0" max="50" step="0.1" value={cashBenchmarkAnnualPct} onChange={e => CashBenchmarkService.set(Number(e.target.value))} className="w-24 rounded-lg border border-sky-500/30 bg-slate-950 px-2 py-1.5 text-right font-mono text-sm font-bold text-white"/><span className="text-xs font-bold text-sky-200">% TAE</span></div><span className="mt-1 block text-[9px] text-slate-500">Editable. Se usa como hurdle y remunera el cash no invertido.</span></label><label className="rounded-xl border border-slate-700 bg-slate-950/70 p-3"><span className="text-[10px] uppercase text-slate-400">Riesgo</span><select value={riskProfile} onChange={e=>setRiskProfile(e.target.value as InvestorRiskProfile)} className="mt-1 w-full bg-transparent text-sm font-semibold outline-none"><option className="bg-slate-900" value="LOW">Bajo</option><option className="bg-slate-900" value="MEDIUM">Medio</option><option className="bg-slate-900" value="HIGH">Alto</option></select></label><label className="rounded-xl border border-slate-700 bg-slate-950/70 p-3"><span className="text-[10px] uppercase text-slate-400">Horizonte</span><select value={horizon} onChange={e=>setHorizon(Number(e.target.value) as InvestmentHorizonYears)} className="mt-1 w-full bg-transparent text-sm font-semibold outline-none"><option className="bg-slate-900" value={1}>1 año</option><option className="bg-slate-900" value={3}>3 años</option><option className="bg-slate-900" value={5}>5 años</option></select></label></div>
        </details>
        <button onClick={()=>void refreshMarket(true)} disabled={marketLoading} className="touch-target mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${marketLoading?'animate-spin':''}`}/>{marketLoading?'Actualizando mercado…':'Actualizar mercado y recomendación'}</button>
        <div className="mt-2 flex flex-wrap gap-2 text-[9px] text-slate-500"><span>Mercado: {lastMarketRefresh ?? 'pendiente'} · recalculo #{localRevision}</span>{candidateGate && <><span>· descubrimiento {rawScan?.accepted ?? 0} válidos</span><span>· superan cash+consenso {candidateGate.eligibleCount}</span><span>· asignador {candidateGate.selectedCount}</span></>}{positionHealthLoading && <span>· cerrando salud de posiciones…</span>}</div>
      </section>

      {rawScan && !result && !marketLoading && !error && <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-sm text-cyan-100"><b>Recalculando la decisión…</b><div className="mt-1 text-[11px] text-slate-400">Se actualizará el plan con los parámetros actuales; la recomendación anterior no está disponible.</div></div>}
      {scan && result && positionHealthLoading && <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-sm text-cyan-100"><b>Finalizando la decisión…</b><div className="mt-1 text-[11px] text-slate-400">La oportunidad y el sizing ya están calculados, pero la pantalla no mostrará órdenes hasta reconciliar la salud de las posiciones actuales.</div></div>}

      {scan && result && !positionHealthLoading && positionHealth == null && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100"><b>Decisión operativa bloqueada.</b><div className="mt-1 text-[11px] text-slate-300">No se ha podido cerrar la evaluación de salud de la cartera. Se conservan los datos de mercado, pero no se muestran compras, ventas ni rotaciones como decisión final.</div></div>}

      {scan && result && !positionHealthLoading && positionHealth != null && <MarketUtilityDashboard scan={scan} candidateGate={candidateGate} decision={result} eodhdValidation={eodhdValidation} positionHealth={positionHealth} onInspectAsset={inspectAsset} view={controlledWorkspace ? (workspace === 'PORTFOLIO' ? 'PORTFOLIO' : 'HOME') : undefined}/>}

      {result && cashDecision && <details className={`rounded-2xl border p-4 ${cashDecision.className}`}>
        <summary className="touch-target flex cursor-pointer list-none items-center justify-between gap-3"><div className="flex items-center gap-2"><CircleDollarSign className="h-5 w-5"/><div><div className="font-bold">Papel del cash · {cashDecision.label}</div><div className="mt-0.5 text-[10px] opacity-70">Explicación secundaria de la misma decisión; no sustituye la orden principal.</div></div></div><span className="rounded-full border border-current/20 px-3 py-1 text-[9px] font-black">{pct(result.cashWeight)}</span></summary>
        <div className="mt-3"><p className="text-xs opacity-80">{cashDecision.reason}</p><div className="mt-3 grid gap-2 grid-cols-2 lg:grid-cols-4 text-xs"><div className="rounded-xl bg-slate-950/45 p-3"><div className="text-[9px] uppercase opacity-60">Objetivo cash</div><div className="mt-1 font-mono text-lg font-bold">{result.cashAmountEur.toFixed(2)} €</div></div><div className="rounded-xl bg-slate-950/45 p-3"><div className="text-[9px] uppercase opacity-60">Peso teórico</div><div className="mt-1 font-mono text-lg font-bold">{pct(result.cashWeight)}</div></div><div className="rounded-xl bg-slate-950/45 p-3"><div className="text-[9px] uppercase opacity-60">Remuneración</div><div className="mt-1 font-mono text-lg font-bold">{cashBenchmarkAnnualPct.toFixed(2)}% TAE</div></div><div className="rounded-xl bg-slate-950/45 p-3"><div className="text-[9px] uppercase opacity-60">Interés 1 año*</div><div className="mt-1 font-mono text-lg font-bold">+{oneYearCashInterestEur.toFixed(2)} €</div></div></div><div className="mt-2 text-[9px] opacity-65">* Equivalencia estática sobre el cash teórico si permaneciera inmóvil durante un año; no es una previsión de la cartera real.</div></div>
      </details>}

      {scan && result && <details className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <summary className="touch-target flex cursor-pointer items-center font-bold text-slate-200">Datos y controles técnicos de la decisión</summary>
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400"><span className={`rounded-lg border px-3 py-2 font-bold ${confidenceClass(result.confidence)}`}>Calidad de datos {result.confidence} · {result.confidenceScore}/100</span><span>Mide frescura, profundidad, cobertura común y régimen. No es probabilidad de beneficio ni convicción de una compra.</span></div>
          {result.dataQualityDiagnostics && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-[10px]">
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="uppercase text-slate-500">Retraso mercado</div><div className="mt-1 font-mono font-bold text-white">{result.dataQualityDiagnostics.marketSessionAge} sesiones</div></div>
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="uppercase text-slate-500">Histórico mínimo</div><div className="mt-1 font-mono font-bold text-white">{result.dataQualityDiagnostics.minimumAssetBars} barras</div></div>
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="uppercase text-slate-500">Cobertura común</div><div className="mt-1 font-mono font-bold text-white">{result.dataQualityDiagnostics.commonCoveragePct.toFixed(1)}%</div></div>
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3"><div className="uppercase text-slate-500">Régimen</div><div className="mt-1 font-bold text-white">{result.dataQualityDiagnostics.regimeClassified ? 'Clasificado' : 'No clasificable'}</div></div>
          </div>}
          <section className="grid gap-3 md:grid-cols-4"><div className="rounded-xl border border-slate-800 bg-slate-950 p-4"><div className="text-[10px] uppercase text-slate-500">Datos hasta</div><div className="mt-1 font-mono font-bold">{result.asOfDate}</div></div><div className="rounded-xl border border-slate-800 bg-slate-950 p-4"><BarChart3 className="h-4 w-4 text-indigo-400"/><div className="mt-2 text-[10px] uppercase text-slate-500">Régimen</div><div className="font-bold text-sm">{result.marketRegime}</div></div><div className="rounded-xl border border-slate-800 bg-slate-950 p-4"><ShieldCheck className="h-4 w-4 text-emerald-400"/><div className="mt-2 text-[10px] uppercase text-slate-500">Método tras gates</div><div className="font-bold text-sm">{result.recommendedMethod}</div></div><div className="rounded-xl border border-slate-800 bg-slate-950 p-4"><div className="text-[10px] uppercase text-slate-500">Efectivo objetivo teórico</div><div className="mt-1 font-mono font-bold">{pct(result.cashWeight)}</div></div></section>
          <DecisionGuardrailsPanel scan={scan} capitalEur={capital} riskProfile={riskProfile} horizonYears={horizon}/>
        </div>
      </details>}
    </div>

    <div hidden={isDecisionWorkspace} className="space-y-5">
      {scan && result ? <InvestmentResearchLab scan={scan} decision={result} requestedSymbol={researchSymbol} view={workspace === 'REPLAY' ? 'REPLAY' : 'OPPORTUNITIES'}/> : <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">El radar se habilitará cuando termine la actualización inicial. El estudio individual utiliza datos REAL del proveedor y no modifica tu cartera.</div>}
      {workspace === 'RESEARCH' && scan && <details className="rounded-2xl border border-slate-800 bg-slate-900 p-5"><summary className="touch-target flex cursor-pointer items-center font-bold">Ranking técnico completo y métricas auxiliares</summary><div className="mt-4"><RecommendationEvidencePanel scan={scan}/></div></details>}
      {workspace === 'RESEARCH' && scan && <details className="rounded-2xl border border-slate-800 bg-slate-900 p-5"><summary className="touch-target flex cursor-pointer items-center font-bold">Cobertura y proveedores</summary><div className="mt-2 text-xs text-slate-400">{scan.candidates.filter(c => c.status === 'ACCEPTED' && c.asset.currency === 'EUR').length} EUR válidos · {scan.candidates.filter(c => c.status === 'ACCEPTED' && c.asset.currency === 'USD').length} USD solo investigación · {scan.selected.length} pasan al selector productivo (EUR). El buscador individual sigue sin estar limitado por este conjunto.</div><button onClick={() => void runSecondaryValidation()} disabled={eodhdLoading || alphaLoading} className="touch-target mt-3 rounded-lg border border-sky-500/25 bg-sky-500/5 px-3 py-2 text-xs font-bold text-sky-100 disabled:opacity-50">{eodhdLoading||alphaLoading?'Validando proveedores…':'Validar EODHD / Alpha Vantage'}</button><div className="mt-3 grid gap-2 md:grid-cols-3 text-xs"><div className="rounded-lg bg-slate-950 p-3"><b className="text-emerald-300">Yahoo</b><div className="mt-1 text-slate-500">acciones / ETFs · principal</div></div><div className="rounded-lg bg-slate-950 p-3"><b className="text-cyan-300">EODHD</b><div className="mt-1 text-slate-500">{eodhdValidation?.summaryState??(eodhdStatus?.configured?'listo':'sin validar')}</div></div><div className="rounded-lg bg-slate-950 p-3"><b className="text-slate-300">Alpha Vantage</b><div className="mt-1 text-slate-500">{alphaValidation?.summaryState??(alphaStatus?.configured?'listo':'sin validar')}</div></div></div>{(eodhdError || alphaError) && <div className="mt-3 text-xs text-amber-300">{[eodhdError, alphaError].filter(Boolean).join(' · ')}</div>}</details>}
    </div>
  </div>;
};
