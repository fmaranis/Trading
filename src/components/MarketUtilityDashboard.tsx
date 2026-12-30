import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { EodhdCrossValidationResult } from '../investment/data/marketData/eodhdCrossValidation';
import {
  applyTaxAwareExecutionOverlay,
  assessPriceVolumeEvidence,
  buildH2CapitalMobilityReadout,
  buildH2CurrentScanIdentity,
  AssetUniverseScanResult,
  type PortfolioCandidateGateResult,
  buildPortfolioExecutionPlan,
  CashBenchmarkService,
  evaluatePortfolioDecision,
  getMyInvestorAvailability,
  InvestmentDecisionResult,
  MYINVESTOR_AVAILABILITY_UPDATED_EVENT,
  SPANISH_TAX_SETTINGS_UPDATED_EVENT,
  SpanishTaxSettingsService,
  TaxLotLedgerService,
  UserPortfolioService,
  type UserHolding,
  type PortfolioExecutionPlan,
  type PortfolioPositionHealthResult
} from '../investment/decision';
import { applyCurrentCashFundingReview } from '../investment/decision/executionFundingReview';
import { portfolioForLiveValuation } from '../investment/decision/liveFundValuation';
import { downloadJsonFile } from '../jsonDownload';
import { CurrentOpportunityAlertsPanel } from './CurrentOpportunityAlertsPanel';
import { UserPortfolioPanel } from './UserPortfolioPanel';
import { PortfolioExecutionPlanPanel } from './PortfolioExecutionPlanPanel';
import { RealPurchaseRegistrationPanel } from './RealPurchaseRegistrationPanel';
import { StrategyConsensusPanel } from './StrategyConsensusPanel';
import { PilotOperationsPanel } from './PilotOperationsPanel';

interface Props {
  scan: AssetUniverseScanResult;
  candidateGate: PortfolioCandidateGateResult | null;
  decision: InvestmentDecisionResult;
  eodhdValidation: EodhdCrossValidationResult | null;
  positionHealth: PortfolioPositionHealthResult | null;
  onInspectAsset?: (symbolOrIsin: string) => void;
  view?: 'HOME' | 'PORTFOLIO';
}

export function applyBrokerAvailabilityOverlay(plan: PortfolioExecutionPlan, scan: AssetUniverseScanResult): PortfolioExecutionPlan {
  let blocked = 0;
  const lines = plan.lines.map(line => {
    if (!['BUY_ETF', 'SUBSCRIBE_FUND', 'TRANSFER_FUND'].includes(line.action)) return line;
    const candidate = scan.candidates.find(row =>
      (!!line.targetAssetId && row.asset.assetId === line.targetAssetId)
      || (!!line.targetTicker && row.asset.ticker.toUpperCase() === line.targetTicker.toUpperCase())
      || (!!line.targetIsin && row.asset.isin?.toUpperCase() === line.targetIsin.toUpperCase())
    );
    if (!candidate || getMyInvestorAvailability(candidate.asset).status !== 'USER_CONFIRMED_UNAVAILABLE') return line;
    blocked += 1;
    return {
      ...line,
      action: 'REVIEW' as const,
      instruction: `No ejecutar ${line.targetTicker ?? line.targetName ?? 'esta compra'}: el instrumento está marcado por ti como no disponible en MyInvestor.`,
      rationale: `${line.rationale} [BROKER_USER_CONFIRMED_UNAVAILABLE] La señal de inversión se conserva como evidencia, pero no existe una orden ejecutable mientras mantengas esta marca.`
    };
  });
  if (blocked === 0) return plan;
  return { ...plan, lines, warnings: [...plan.warnings, `BROKER_USER_CONFIRMED_UNAVAILABLE:${blocked}`] };
}

export const MarketUtilityDashboard: React.FC<Props> = ({ scan, candidateGate, decision, positionHealth, onInspectAsset, view }) => {
  const [taxRevision, setTaxRevision] = useState(0);
  const [brokerRevision, setBrokerRevision] = useState(0);
  // Explicit local-only research opt-in; never stored or sent to the backend.
  const [h2ResearchEnabled, setH2ResearchEnabled] = useState(false);
  const cashBenchmarkAnnualPct = CashBenchmarkService.load();
  // A portfolio save in the parent triggers a fresh positionHealth object before
  // this dashboard becomes actionable again. Memoizing the load prevents an
  // unrelated child render from rebuilding Date.now()-based execution-line IDs.
  const portfolio = useMemo(() => UserPortfolioService.load(), [positionHealth, decision.asOfDate]);

  useEffect(() => {
    const refreshTax = () => setTaxRevision(value => value + 1);
    const refreshBroker = () => setBrokerRevision(value => value + 1);
    window.addEventListener(SPANISH_TAX_SETTINGS_UPDATED_EVENT, refreshTax as EventListener);
    window.addEventListener(MYINVESTOR_AVAILABILITY_UPDATED_EVENT, refreshBroker as EventListener);
    return () => {
      window.removeEventListener(SPANISH_TAX_SETTINGS_UPDATED_EVENT, refreshTax as EventListener);
      window.removeEventListener(MYINVESTOR_AVAILABILITY_UPDATED_EVENT, refreshBroker as EventListener);
    };
  }, []);

  const valuationPortfolio = useMemo(() => portfolioForLiveValuation(portfolio, positionHealth), [portfolio, positionHealth]);
  const portfolioDecision = useMemo(() => evaluatePortfolioDecision({
    portfolio: valuationPortfolio,
    scan,
    decision,
    positionHealth: positionHealth?.byKey,
    cashBenchmarkAnnualPct,
    researchReachTrace: h2ResearchEnabled
  }), [valuationPortfolio, scan, decision, positionHealth, cashBenchmarkAnnualPct, h2ResearchEnabled]);

  const h2Readout = useMemo(() => {
    if (!h2ResearchEnabled || !portfolioDecision.researchReachTrace) return null;
    // Read only existing private FIFO coverage; do not expose lots, costs or
    // tax amounts in the research readout. Mutual funds remain UNKNOWN.
    const fiscalCoverageByAssetId: Record<string, 'FIFO_TRACKED' | 'UNKNOWN'> = {};
    const holdingsByTicker = new Map<string, UserHolding>(
      portfolio.holdings.map((row): [string, UserHolding] => [row.ticker.toUpperCase(), row])
    );
    for (const pair of portfolioDecision.researchReachTrace.capitalMobilityShadow?.potentialPairs ?? []) {
      const incumbent = scan.candidates.find(row => row.asset.assetId === pair.incumbentAssetId);
      const ticker = incumbent?.asset.ticker.toUpperCase();
      const holding = ticker ? holdingsByTicker.get(ticker) : undefined;
      fiscalCoverageByAssetId[pair.incumbentAssetId] = holding && ticker
        && TaxLotLedgerService.fifoCostBasis(ticker, holding.shares, holding.shares).precision === 'FIFO_TRACKED'
        ? 'FIFO_TRACKED' : 'UNKNOWN';
    }
    return buildH2CapitalMobilityReadout({
      informationDate: decision.asOfDate,
      portfolioDecision,
      fiscalCoverageByAssetId,
      scanIdentity: buildH2CurrentScanIdentity(scan)
    });
  }, [h2ResearchEnabled, portfolioDecision, portfolio, scan, decision.asOfDate, taxRevision]);

  // Read-only OHLCV context for the SAME gate/decision. No second scanner,
  // no selector, no threshold change and no authority to create orders.
  const priceVolumeResearch = useMemo(() => {
    if (!h2ResearchEnabled) return null;
    const gateByAssetId = new Map<string, PortfolioCandidateGateResult['entries'][number]>(
      (candidateGate?.entries ?? []).map(row => [row.assetId, row] as const)
    );
    const seriesByAssetId = new Map<string, AssetUniverseScanResult['acceptedDataset']['assets'][number]>(
      scan.acceptedDataset.assets.map(row => [row.assetId, row] as const)
    );
    const rows = scan.candidates.filter(candidate => candidate.status === 'ACCEPTED').map(candidate => {
      const series = seriesByAssetId.get(candidate.asset.assetId);
      const evidence = assessPriceVolumeEvidence({
        bars: candidate.response?.bars ?? series?.bars ?? null,
        informationDate: candidate.asOfDate ?? decision.asOfDate.slice(0, 10),
        provenance: candidate.response?.provenance?.sourceType ?? series?.provenance?.sourceType ?? null,
        instrumentType: candidate.asset.instrumentType
      });
      const gate = gateByAssetId.get(candidate.asset.assetId);
      return {
        assetId: candidate.asset.assetId,
        ticker: candidate.asset.ticker,
        quoteCurrency: candidate.asset.currency,
        gateStatus: gate?.status ?? 'UNKNOWN',
        gateReason: gate?.reason ?? 'UNKNOWN',
        ...evidence
      };
    });
    const highVolumeBreakouts = rows.filter(row => row.highVolumeBreakout === true);
    const highVolumeBreakdowns = rows.filter(row => row.highVolumeBreakdown === true);
    const gateRejectionByReason = new Map<string, number>();
    for (const entry of candidateGate?.entries ?? []) {
      if (entry.status === 'REJECTED') {
        gateRejectionByReason.set(entry.reason, (gateRejectionByReason.get(entry.reason) ?? 0) + 1);
      }
    }
    return {
      version: 'PRICE_VOLUME_RESEARCH_READOUT_V1' as const,
      informationDate: decision.asOfDate,
      observedCount: rows.length,
      realVolumeAvailableCount: rows.filter(row => row.state === 'REAL_EOD_AVAILABLE').length,
      unavailableCount: rows.filter(row => row.state !== 'REAL_EOD_AVAILABLE').length,
      unconfirmedCloseCount: rows.filter(row => row.state === 'UNCONFIRMED_DAILY_CLOSE').length,
      priceBreakoutCount: rows.filter(row => row.priceBreakout20 === true).length,
      highVolumeBreakoutCount: highVolumeBreakouts.length,
      highVolumeBreakdownCount: highVolumeBreakdowns.length,
      highVolumeBreakoutsPassedGate: highVolumeBreakouts.filter(row => row.gateStatus === 'ELIGIBLE').length,
      gateEligibleCount: candidateGate?.eligibleCount ?? null,
      gateRejectionByReason: [...gateRejectionByReason.entries()]
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason)),
      topBreakouts: [...highVolumeBreakouts]
        .sort((a, b) => (b.relativeVolume50 ?? 0) - (a.relativeVolume50 ?? 0))
        .slice(0, 8),
      rows
    };
  }, [h2ResearchEnabled, scan, candidateGate, decision.asOfDate]);

  const executionPlan = useMemo(() => {
    const raw = buildPortfolioExecutionPlan({
      portfolio: valuationPortfolio,
      scan,
      decisionAsOf: decision.asOfDate,
      portfolioDecision,
      cashBenchmarkAnnualPct
    });
    const healthEntries = Object.entries(positionHealth?.byKey ?? {}) as Array<[string, PortfolioPositionHealthResult['positions'][number]]>;
    const currentValueByKey = Object.fromEntries(healthEntries.map(([key, health]) => [key, health.currentValueEur ?? null]));
    const taxAware = applyTaxAwareExecutionOverlay({
      plan: raw,
      portfolio: valuationPortfolio,
      portfolioDecision,
      scan,
      horizonYears: decision.horizonYears,
      taxSettings: SpanishTaxSettingsService.load(),
      currentValueByKey
    });
    return applyCurrentCashFundingReview(applyBrokerAvailabilityOverlay(taxAware, scan), valuationPortfolio, portfolioDecision);
  }, [valuationPortfolio, scan, decision.asOfDate, decision.horizonYears, portfolioDecision, cashBenchmarkAnnualPct, positionHealth, taxRevision, brokerRevision]);

  return <section className="space-y-4">
    {/* One canonical portfolio decision plus one canonical executable plan. */}
    <div hidden={view === 'PORTFOLIO'}>
    <CurrentOpportunityAlertsPanel scan={scan} candidateGate={candidateGate} decision={decision} portfolioDecision={portfolioDecision} executionPlan={executionPlan} onInspectAsset={onInspectAsset} />

    {/* Registration is derived from the exact executable plan shown above. */}
    <RealPurchaseRegistrationPanel scan={scan} executionPlan={executionPlan} />
    </div>

    {/* Actual portfolio state reuses the same canonical decision; edits stay drafts until saved. */}
    <div hidden={view === 'HOME'}>
    <UserPortfolioPanel scan={scan} portfolioDecision={portfolioDecision} positionHealth={positionHealth} onInspectAsset={onInspectAsset} />

    {/* Historical/pilot bookkeeping is secondary and cannot create a headline recommendation. */}
    <details className="rounded-2xl border border-violet-500/15 bg-slate-900/50 p-4">
      <summary className="touch-target flex cursor-pointer list-none items-center justify-between gap-3">
        <div><div className="font-bold text-white">Seguimiento operativo e historial</div><div className="mt-1 text-[10px] text-slate-500">Archiva la misma decisión/plan, disponibilidad MyInvestor y operaciones registradas. No genera una segunda decisión.</div></div>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500"/>
      </summary>
      <div className="mt-4"><PilotOperationsPanel scan={scan} decision={decision} portfolioDecision={portfolioDecision} executionPlan={executionPlan} positionHealth={positionHealth} onInspectAsset={onInspectAsset} /></div>
    </details>
    </div>

    <details hidden={view === 'PORTFOLIO'} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <summary className="touch-target flex cursor-pointer list-none items-center justify-between gap-3">
        <div><div className="font-bold text-white">Controles y detalle de ejecución</div><div className="mt-1 text-[10px] text-slate-500">Consenso, fiscalidad, broker y plan operativo del mismo resultado. Los ajustes de ejecución pueden aplazar una orden, pero no crean otra estrategia.</div></div>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500"/>
      </summary>
      <div className="mt-4 space-y-4">
        <div className="rounded-lg border border-slate-700 p-3 text-xs text-slate-300">
          <div className="font-semibold text-slate-100">H2 · movilidad del capital (investigación)</div>
          <p className="mt-1 text-slate-400">Diagnóstico opcional de la misma decisión. No propone ventas, no abre resultados futuros y no guarda datos automáticamente.</p>
          <button type="button" className="mt-2 rounded-md border border-slate-600 px-3 py-2 text-slate-100"
            onClick={() => setH2ResearchEnabled(value => !value)}>
            {h2ResearchEnabled ? 'Desactivar diagnóstico H2' : 'Activar diagnóstico H2 (solo local)'}
          </button>
          {h2Readout && <div className="mt-2 space-y-1">
            <p>Fecha de información: {h2Readout.informationDate}. Pares: {h2Readout.pairCount}; fuente REAL en ambos extremos: {h2Readout.realProvenancePairs}; cobertura FIFO conocida: {h2Readout.fifoCoveredPairs}.</p>
            <p>Resultado económico neto: N/D. Las diferencias de momentum no son rentabilidad prevista.</p>
            <p>H1 · financiación: capital desplegable {h2Readout.newMoneyAllocationAudit.baseDeployableToAssetsEur.toFixed(2)} €; propuestas {h2Readout.newMoneyAllocationAudit.proposedContributionsEur == null ? 'N/D por rotaciones' : `${h2Readout.newMoneyAllocationAudit.proposedContributionsEur.toFixed(2)} €`}; sin asignar {h2Readout.newMoneyAllocationAudit.unassignedDeployableEur == null ? 'N/D' : `${h2Readout.newMoneyAllocationAudit.unassignedDeployableEur.toFixed(2)} €`}. El remanente no equivale a una oportunidad perdida ni a dinero nuevo.</p>
            {priceVolumeResearch && <div className="mt-3 border-t border-slate-700 pt-2">
              <p className="font-bold text-cyan-200">Rupturas precio-volumen · investigación causal</p>
              <p>Activos evaluados: {priceVolumeResearch.observedCount}; OHLCV REAL completo: {priceVolumeResearch.realVolumeAvailableCount}; sin señal diaria verificable: {priceVolumeResearch.unavailableCount} (cierre diario aún no confirmado: {priceVolumeResearch.unconfirmedCloseCount}); rupturas alcistas por precio: {priceVolumeResearch.priceBreakoutCount}; confirmadas con volumen ≥2,5×: {priceVolumeResearch.highVolumeBreakoutCount}; de estas, autorizadas por el gate actual: {priceVolumeResearch.highVolumeBreakoutsPassedGate}; rupturas bajistas con volumen ≥2,5×: {priceVolumeResearch.highVolumeBreakdownCount}.</p>
              <p>Veto real de entrada: {priceVolumeResearch.gateEligibleCount ?? 'N/D'} elegibles después de los filtros actuales. Motivos principales: {priceVolumeResearch.gateRejectionByReason.slice(0, 5).map(row => `${row.reason} (${row.count})`).join(' · ') || 'N/D'}.</p>
              <p className="text-slate-400">El veto se lee de la única decisión canónica; no se vuelve a calcular el gate ni se cambia ninguna regla.</p>
              <p className="text-slate-400">Referencia: máximos/mínimos de 20 sesiones anteriores, volumen de la última barra diaria respecto a las 50 anteriores y contracción de las 5 sesiones previas frente a las 5 precedentes. Para no confundir un volumen intradía con cierre diario, las barras fechadas hoy no se consideran completas hasta el siguiente día UTC. Datos de cierre sujetos a confirmación del proveedor. No identifica compras institucionales, no predice rentabilidad y no modifica las órdenes.</p>
              {priceVolumeResearch.topBreakouts.length > 0 && <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-[11px]">
                <thead><tr className="border-b border-slate-700 text-slate-400"><th className="py-1 pr-2">Ticker</th><th className="py-1 pr-2">Volumen/50d</th><th className="py-1 pr-2">Contracción 5/5</th><th className="py-1">Veto actual del motor</th></tr></thead>
                <tbody>{priceVolumeResearch.topBreakouts.map(row => <tr key={row.assetId} className="border-b border-slate-800">
                  <td className="py-1 pr-2 font-mono">{row.ticker} ({row.quoteCurrency})</td>
                  <td className="py-1 pr-2">{row.relativeVolume50?.toFixed(2) ?? 'N/D'}×</td>
                  <td className="py-1 pr-2">{row.preBreakoutVolumeContraction5v5?.toFixed(2) ?? 'N/D'}×</td>
                  <td className="py-1">{row.gateStatus}: {row.gateReason}</td>
                </tr>)}</tbody>
              </table></div>}
              {priceVolumeResearch.topBreakouts.length === 0 && <p className="text-slate-400">Ninguna ruptura alcista con volumen elevado registrada en este escaneo; ausencia de evento no equivale a señal de venta ni a rentabilidad futura negativa.</p>}
            </div>}
            {(h2Readout.scanIdentity?.usdResearchCandidates.length ?? 0) > 0 && <div className="mt-2 border-t border-slate-700 pt-2">
              <p className="font-bold text-cyan-200">Mercado USD · investigación integrada</p>
              <p className="text-slate-400">Candidatos americanos evaluados en EUR mediante FX REAL causal. No compiten por órdenes productivas hasta verificar cambio de divisa, bróker y fiscalidad.</p>
              <div className="mt-1 overflow-x-auto"><table className="w-full min-w-[580px] text-left text-[11px]">
                <thead><tr className="border-b border-slate-700 text-slate-400"><th className="py-1 pr-2">Ticker</th><th className="py-1 pr-2">Estado</th><th className="py-1 pr-2">Score</th><th className="py-1 pr-2">Momentum 120d</th><th className="py-1 pr-2">FX hasta</th><th className="py-1">Motivo</th></tr></thead>
                <tbody>{h2Readout.scanIdentity?.usdResearchCandidates.map(row => <tr key={row.assetId} className="border-b border-slate-800"><td className="py-1 pr-2 font-mono">{row.ticker}</td><td className="py-1 pr-2">{row.status}</td><td className="py-1 pr-2">{row.scannerScore?.toFixed(2) ?? 'N/D'}</td><td className="py-1 pr-2">{row.momentum120Pct?.toFixed(1) ?? 'N/D'}%</td><td className="py-1 pr-2">{row.fxObservationDate ?? 'N/D'}</td><td className="py-1">{row.rejectedReason ?? 'RESEARCH_ONLY_NO_USD_ORDER'}</td></tr>)}</tbody>
              </table></div>
            </div>}

            <p>Identidad del escaneo: {h2Readout.scanIdentity?.candidateSetFingerprint ?? 'N/D'}; candidatos: {h2Readout.scanIdentity?.scannedCount ?? 'N/D'}. El instante de exportación se añade al descargar, no es la fecha de mercado.</p>
            <p>Entradas nuevas permitidas: {h2Readout.newPositionDecisionLimit}. Despliegue inicial ampliado: {h2Readout.bootstrapDeploymentActive ? 'sí' : 'no'}.</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-[11px]">
                <thead><tr className="border-b border-slate-700 text-slate-400">
                  <th className="py-1 pr-2">Oportunidad</th>
                  <th className="py-1 pr-2">Ranking</th>
                  <th className="py-1 pr-2">Prioridad</th>
                  <th className="py-1 pr-2">Timing</th>
                  <th className="py-1 pr-2">Vol. anual</th>
                  <th className="py-1 pr-2">Propuesta</th>
                  <th className="py-1">Motivo</th>
                </tr></thead>
                <tbody>{h2Readout.opportunityAllocationAudit.map(row => <tr key={row.assetId} className="border-b border-slate-800">
                  <td className="py-1 pr-2">{row.ticker}</td>
                  <td className="py-1 pr-2">{row.rankingScore.toFixed(2)}</td>
                  <td className="py-1 pr-2">{row.allocationPriority.toFixed(2)}</td>
                  <td className="py-1 pr-2">{row.timingState}</td>
                  <td className="py-1 pr-2">{row.annualizedVolatilityPct == null ? 'N/D' : `${row.annualizedVolatilityPct.toFixed(1)}%`}</td>
                  <td className="py-1 pr-2">{row.plannedAmountEur.toFixed(2)} €</td>
                  <td className="py-1">{row.fundingReason}{row.targetGapEur != null && row.minimumMeaningfulGapEur != null ? ` · gap ${row.targetGapEur.toFixed(2)} € / mínimo ${row.minimumMeaningfulGapEur.toFixed(2)} €` : ''}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <p className="text-slate-500">Ranking y prioridad son medidas actuales, no rentabilidad futura. Un gap N/D significa que la evaluación quedó bloqueada antes de calcularlo.</p>
            <button type="button" className="mt-1 rounded-md border border-slate-600 px-3 py-2 text-slate-100"
              onClick={() => downloadJsonFile(`h2-research-${h2Readout.informationDate.slice(0, 10)}.json`, {
                ...h2Readout,
                priceVolumeEvidence: priceVolumeResearch,
                exportedAtUtc: new Date().toISOString(),
                captureSemantics: 'LIVE_EXPORT_CURRENT_SCANNER_NOT_HISTORICAL_RECONSTRUCTION'
              })}>
              Descargar evidencia H2 en este dispositivo
            </button>
            <p className="text-slate-500">El JSON puede incluir identificadores y valores de posiciones. No se envía a GitHub ni a otros usuarios mediante este botón.</p>
          </div>}
        </div>
        <StrategyConsensusPanel scan={scan} />
        <PortfolioExecutionPlanPanel scan={scan} executionPlan={executionPlan} onInspectAsset={onInspectAsset} />
      </div>
    </details>
  </section>;
};
