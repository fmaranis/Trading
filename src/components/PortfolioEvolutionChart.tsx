import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle } from 'lucide-react';
import { CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts';
import type { AssetUniverseScanResult, FundPosition, UserHolding } from '../investment/decision';
import {
  PortfolioCashFlowHistoryService,
  PortfolioExecutionHistoryService,
  TaxLotLedgerService,
  USER_REAL_FUND_POSITIONS
} from '../investment/decision';
import { FundMarketDataService, fundQuoteHasVerifiedEur } from '../investment/data/marketData/fundMarketData';
import { HistoricalMarketDataService } from '../investment/data/marketData/historicalMarketDataService';

type InstrumentType = 'FUND' | 'LISTED';
interface InstrumentDescriptor { key: string; type: InstrumentType; code: string; label: string; startDate: string; }
interface PriceSeries { descriptor: InstrumentDescriptor; prices: Map<string, number>; dates: string[]; }
interface EvolutionEvent { id: string; date: string; key: string; unitsDelta: number; externalContributionEur: number; cashDeltaEur: number; label: string; }
interface EvolutionPoint {
  date: string;
  valueEur: number;
  contributedEur: number;
  cashEur: number;
  investedEur: number;
  eventValueEur: number | null;
  eventLabels: string[];
}
interface EvolutionResult { points: EvolutionPoint[]; warnings: string[]; inferredEvents: number; inferredContributionsEur: number; reusedScanSeries: number; }

interface Props {
  scan: AssetUniverseScanResult;
  funds: FundPosition[];
  holdings: UserHolding[];
  cashEur: number;
  pendingCapitalEur: number;
  currentInvestedEur: number | null;
  revision?: number;
}

function isoDate(value: string): string { return value.slice(0, 10); }
function today(): string { return new Date().toISOString().slice(0, 10); }
function keyFund(isin: string): string { return `FUND:${isin.trim().toUpperCase()}`; }
function keyListed(ticker: string): string { return `LISTED:${ticker.trim().toUpperCase()}`; }
function priceOnOrAfter(series: PriceSeries, date: string): number | null { for (const d of series.dates) if (d >= date) return series.prices.get(d) ?? null; return null; }
function priceOnOrBefore(series: PriceSeries, date: string): number | null { for (let i = series.dates.length - 1; i >= 0; i--) if (series.dates[i] <= date) return series.prices.get(series.dates[i]) ?? null; return null; }
function seriesFromScan(descriptor: InstrumentDescriptor, scan: AssetUniverseScanResult): PriceSeries | null {
  const code = descriptor.code.toUpperCase();
  const candidate = scan.candidates.find(row => row.asset.ticker.toUpperCase() === code || row.asset.isin?.toUpperCase() === code);
  if (!candidate) return null;
  const asset = scan.acceptedDataset.assets.find(row => row.assetId === candidate.asset.assetId);
  if (!asset) return null;
  // The accepted dataset unconditionally labels its currency EUR. A fund's
  // legacy scanner response does not preserve the provider currency evidence.
  // Do not issue an additional provider request merely to repair that gap.
  if (descriptor.type === 'FUND' || candidate.status !== 'ACCEPTED'
      || candidate.response?.provenance.sourceType !== 'REAL'
      || candidate.response.metadata.providerId !== 'yahoo_finance'
      || candidate.response.metadata.currency?.trim().toUpperCase() !== 'EUR'
      || candidate.response.metadata.symbol?.trim().toUpperCase() !== code
      || asset.provenance.sourceType !== 'REAL') {
    throw new Error('Serie del escáner sin evidencia suficiente de divisa EUR para el histórico.');
  }
  const rows = asset.bars.filter(bar => isoDate(bar.timestamp) >= descriptor.startDate && Number.isFinite(bar.close) && bar.close > 0);
  if (!rows.length) return null;
  const prices = new Map(rows.map(bar => [isoDate(bar.timestamp), bar.close]));
  return { descriptor, prices, dates: [...prices.keys()].sort() };
}

async function loadSeries(descriptor: InstrumentDescriptor, scan: AssetUniverseScanResult): Promise<{ series: PriceSeries; reused: boolean }> {
  const existing = seriesFromScan(descriptor, scan);
  if (existing) return { series: existing, reused: true };
  if (descriptor.type === 'FUND') {
    const response = await FundMarketDataService.history(descriptor.code, descriptor.startDate, today());
    if (response.isin.trim().toUpperCase() !== descriptor.code.trim().toUpperCase()
        || !fundQuoteHasVerifiedEur(response)) {
      throw new Error('VL sin evidencia suficiente de identidad y divisa EUR para el histórico.');
    }
    const prices = new Map(response.points.filter(point => Number.isFinite(point.nav) && point.nav > 0).map(point => [point.date, point.nav]));
    if (!prices.size) throw new Error('Serie sin VL válido.');
    return { series: { descriptor, prices, dates: [...prices.keys()].sort() }, reused: false };
  }
  const response = await HistoricalMarketDataService.getHistoricalBars({ symbol: descriptor.code, startDate: descriptor.startDate, endDate: today(), timeframe: '1d', adjusted: true }, { forceRefresh: false, maxRetries: 1 });
  if (response.provenance.sourceType !== 'REAL'
      || response.metadata.providerId !== 'yahoo_finance'
      || response.metadata.currency?.trim().toUpperCase() !== 'EUR'
      || response.metadata.symbol.trim().toUpperCase() !== descriptor.code.trim().toUpperCase()) {
    throw new Error('Precio sin evidencia suficiente de identidad y divisa EUR para el histórico.');
  }
  const prices = new Map(response.bars.filter(bar => Number.isFinite(bar.close) && bar.close > 0).map(bar => [isoDate(bar.timestamp), bar.close]));
  if (!prices.size) throw new Error('Serie sin precio válido.');
  return { series: { descriptor, prices, dates: [...prices.keys()].sort() }, reused: false };
}

export async function reconstructPortfolioEvolution(funds: FundPosition[], holdings: UserHolding[], scan: AssetUniverseScanResult): Promise<EvolutionResult> {
  const history = PortfolioExecutionHistoryService.load();
  const descriptors = new Map<string, InstrumentDescriptor>();
  const warnings: string[] = [];
  const addDescriptor = (descriptor: InstrumentDescriptor) => { const previous = descriptors.get(descriptor.key); if (!previous || descriptor.startDate < previous.startDate) descriptors.set(descriptor.key, descriptor); };

  for (const fund of USER_REAL_FUND_POSITIONS) if (fund.isin) addDescriptor({ key: keyFund(fund.isin), type: 'FUND', code: fund.isin, label: fund.name, startDate: fund.acquisitionDate });
  for (const fund of funds) if (fund.isin) addDescriptor({ key: keyFund(fund.isin), type: 'FUND', code: fund.isin, label: fund.name, startDate: fund.acquisitionDate });
  for (const holding of holdings) {
    const lots = TaxLotLedgerService.lots(holding.ticker);
    const startDate = lots.map(lot => lot.acquisitionDate).sort()[0] ?? today();
    addDescriptor({ key: keyListed(holding.ticker), type: 'LISTED', code: holding.ticker.toUpperCase(), label: holding.ticker.toUpperCase(), startDate });
    if (!lots.length && !history.some(row => row.action === 'BUY_ETF' && row.targetTicker?.toUpperCase() === holding.ticker.toUpperCase())) warnings.push(`${holding.ticker}: no hay fecha/lote de compra; su historia anterior a hoy no puede reconstruirse exactamente.`);
  }
  for (const row of history) {
    const date = isoDate(row.appliedAt);
    if (row.targetIsin && ['SUBSCRIBE_FUND', 'TRANSFER_FUND'].includes(row.action)) addDescriptor({ key: keyFund(row.targetIsin), type: 'FUND', code: row.targetIsin.toUpperCase(), label: row.targetName ?? row.targetIsin, startDate: date });
    if (row.sourceIsin && ['REDEEM_FUND', 'TRANSFER_FUND'].includes(row.action)) addDescriptor({ key: keyFund(row.sourceIsin), type: 'FUND', code: row.sourceIsin.toUpperCase(), label: row.sourceLabel ?? row.sourceIsin, startDate: date });
    if (row.targetTicker && ['BUY_ETF', 'SELL_ETF'].includes(row.action)) addDescriptor({ key: keyListed(row.targetTicker), type: 'LISTED', code: row.targetTicker.toUpperCase(), label: row.targetName ?? row.targetTicker, startDate: date });
  }

  const loaded = await Promise.all([...descriptors.values()].map(async descriptor => {
    try { return await loadSeries(descriptor, scan); }
    catch (e: any) { warnings.push(`${descriptor.code}: ${e?.message || String(e)}`); return null; }
  }));
  const validLoaded = loaded.filter(Boolean) as Array<{ series: PriceSeries; reused: boolean }>;
  const seriesByKey = new Map(validLoaded.map(row => [row.series.descriptor.key, row.series]));
  const reusedScanSeries = validLoaded.filter(row => row.reused).length;
  if (!seriesByKey.size) return { points: [], warnings: warnings.length ? warnings : ['No hay series REAL suficientes para reconstruir la cartera.'], inferredEvents: 0, inferredContributionsEur: 0, reusedScanSeries };

  const events: EvolutionEvent[] = [];
  let inferredEvents = 0;
  const historyFundTargets = new Set(history.filter(row => ['SUBSCRIBE_FUND', 'TRANSFER_FUND'].includes(row.action) && row.targetIsin).map(row => row.targetIsin!.toUpperCase()));
  const historyListedTargets = new Set(history.filter(row => row.action === 'BUY_ETF' && row.targetTicker).map(row => row.targetTicker!.toUpperCase()));

  for (const fund of USER_REAL_FUND_POSITIONS) {
    const series = seriesByKey.get(keyFund(fund.isin));
    if (!series) continue;
    const price = priceOnOrAfter(series, fund.acquisitionDate);
    const units = fund.units && fund.units > 0 ? fund.units : price && fund.investedEur > 0 ? fund.investedEur / price : 0;
    if (!(units > 0)) { warnings.push(`${fund.isin}: no se pudieron reconstruir las participaciones iniciales.`); continue; }
    events.push({ id: `baseline_${fund.id}`, date: fund.acquisitionDate, key: keyFund(fund.isin), unitsDelta: units, externalContributionEur: 0, cashDeltaEur: -fund.investedEur, label: `Compra inicial ${fund.name}: -${fund.investedEur.toFixed(2)} € de la cuenta` });
  }
  for (const fund of funds) {
    if (!fund.isin || USER_REAL_FUND_POSITIONS.some(base => base.isin.toUpperCase() === fund.isin.toUpperCase()) || historyFundTargets.has(fund.isin.toUpperCase())) continue;
    const series = seriesByKey.get(keyFund(fund.isin));
    if (!series) continue;
    const price = priceOnOrAfter(series, fund.acquisitionDate);
    const units = fund.units && fund.units > 0 ? fund.units : price && fund.investedEur > 0 ? fund.investedEur / price : 0;
    if (!(units > 0)) { warnings.push(`${fund.isin}: posición manual sin unidades reconstruibles.`); continue; }
    if (fund.units == null) inferredEvents++;
    // A manually registered holding is a purchase, not proof of an external contribution.
    // Finance it from dated cash flows if present; any missing financing is inferred and flagged below.
    events.push({ id: `manual_${fund.id}`, date: fund.acquisitionDate, key: keyFund(fund.isin), unitsDelta: units, externalContributionEur: 0, cashDeltaEur: -fund.investedEur, label: `Posición registrada ${fund.name}: ${fund.investedEur.toFixed(2)} €` });
  }
  for (const holding of holdings) {
    if (historyListedTargets.has(holding.ticker.toUpperCase())) continue;
    const lots = TaxLotLedgerService.lots(holding.ticker);
    for (const [index, lot] of lots.entries()) events.push({ id: `lot_${holding.ticker}_${index}_${lot.acquisitionDate}`, date: lot.acquisitionDate, key: keyListed(holding.ticker), unitsDelta: lot.shares, externalContributionEur: 0, cashDeltaEur: -lot.acquisitionCostEur, label: `Compra ${holding.ticker}: ${lot.shares} títulos · ${lot.acquisitionCostEur.toFixed(2)} €` });
  }
  for (const row of history) {
    const date = isoDate(row.appliedAt), amount = Math.max(0, row.amountEur ?? 0), fee = Math.max(0, row.feeEur);
    if (row.action === 'BUY_ETF' && row.targetTicker && (row.shares ?? 0) > 0) {
      events.push({ id: row.id, date, key: keyListed(row.targetTicker), unitsDelta: Number(row.shares), externalContributionEur: 0, cashDeltaEur: -(amount + fee), label: `Compra ${row.targetTicker}: -${(amount + fee).toFixed(2)} € de la cuenta` });
    } else if (row.action === 'SELL_ETF' && row.targetTicker && (row.shares ?? 0) > 0) {
      events.push({ id: row.id, date, key: keyListed(row.targetTicker), unitsDelta: -Number(row.shares), externalContributionEur: 0, cashDeltaEur: Math.max(0, amount - fee), label: `Venta ${row.targetTicker}: +${Math.max(0, amount - fee).toFixed(2)} € a la cuenta` });
    } else if (row.action === 'SUBSCRIBE_FUND' && row.targetIsin) {
      const series = seriesByKey.get(keyFund(row.targetIsin));
      const price = series ? priceOnOrBefore(series, date) ?? priceOnOrAfter(series, date) : null;
      const units = row.shares != null && row.shares > 0 ? row.shares : price && amount > 0 ? amount / price : 0;
      if (row.shares == null) inferredEvents++;
      if (units > 0) events.push({ id: row.id, date, key: keyFund(row.targetIsin), unitsDelta: units, externalContributionEur: 0, cashDeltaEur: -amount, label: `Suscripción ${row.targetName ?? row.targetIsin}: -${amount.toFixed(2)} € de la cuenta${row.shares == null ? ' · unidades inferidas' : ''}` });
    } else if (row.action === 'REDEEM_FUND' && row.sourceIsin) {
      const series = seriesByKey.get(keyFund(row.sourceIsin));
      const price = series ? priceOnOrBefore(series, date) ?? priceOnOrAfter(series, date) : null;
      const units = price && amount > 0 ? amount / price : 0;
      inferredEvents++;
      if (units > 0) events.push({ id: row.id, date, key: keyFund(row.sourceIsin), unitsDelta: -units, externalContributionEur: 0, cashDeltaEur: amount, label: `Reembolso ${row.sourceLabel ?? row.sourceIsin}: +${amount.toFixed(2)} € a la cuenta · unidades inferidas` });
    } else if (row.action === 'TRANSFER_FUND' && row.sourceIsin && row.targetIsin) {
      const sourceSeries = seriesByKey.get(keyFund(row.sourceIsin)), targetSeries = seriesByKey.get(keyFund(row.targetIsin));
      const sourcePrice = sourceSeries ? priceOnOrBefore(sourceSeries, date) ?? priceOnOrAfter(sourceSeries, date) : null;
      const targetPrice = targetSeries ? priceOnOrBefore(targetSeries, date) ?? priceOnOrAfter(targetSeries, date) : null;
      const sourceUnits = sourcePrice && amount > 0 ? amount / sourcePrice : 0;
      const targetUnits = row.shares != null && row.shares > 0 ? row.shares : targetPrice && amount > 0 ? amount / targetPrice : 0;
      inferredEvents++;
      if (sourceUnits > 0) events.push({ id: `${row.id}_out`, date, key: keyFund(row.sourceIsin), unitsDelta: -sourceUnits, externalContributionEur: 0, cashDeltaEur: 0, label: `Traspaso sale ${row.sourceLabel ?? row.sourceIsin}: ${amount.toFixed(2)} €` });
      if (targetUnits > 0) events.push({ id: `${row.id}_in`, date, key: keyFund(row.targetIsin), unitsDelta: targetUnits, externalContributionEur: 0, cashDeltaEur: 0, label: `Traspaso entra ${row.targetName ?? row.targetIsin}: ${amount.toFixed(2)} €` });
    }
  }

  events.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

  // Historical graph is read-only. A component must never invent an initial deposit.
  const cashFlows = PortfolioCashFlowHistoryService.load();
  const cashFlowsByDate = new Map<string, typeof cashFlows>();
  for (const flow of cashFlows) cashFlowsByDate.set(flow.date, [...(cashFlowsByDate.get(flow.date) ?? []), flow]);

  const firstEventDate = [...events.map(event => event.date), ...cashFlows.map(flow => flow.date)].sort()[0];
  if (!firstEventDate) return { points: [], warnings, inferredEvents, inferredContributionsEur: 0, reusedScanSeries };
  const endDate = today();
  const allDates = [...new Set([
    ...[...seriesByKey.values()].flatMap(series => series.dates).filter(date => date >= firstEventDate && date <= endDate),
    ...events.map(event => event.date).filter(date => date >= firstEventDate && date <= endDate),
    ...cashFlows.map(flow => flow.date).filter(date => date >= firstEventDate && date <= endDate),
    endDate
  ])].sort();

  const units = new Map<string, number>(), lastPrice = new Map<string, number>(), eventsByDate = new Map<string, EvolutionEvent[]>();
  for (const event of events) eventsByDate.set(event.date, [...(eventsByDate.get(event.date) ?? []), event]);
  // Investment comparison TAE is not evidence of actual bank payments.
  let cashEur = 0, contributedEur = 0;
  let inferredContributionsEur = 0;
  const points: EvolutionPoint[] = [];

  for (const date of allDates) {
    for (const [key, series] of seriesByKey) { const price = series.prices.get(date); if (price != null && price > 0) lastPrice.set(key, price); }
    const labels: string[] = [];

    for (const flow of cashFlowsByDate.get(date) ?? []) {
      // Net contributions can be negative after withdrawing realised gains.
      // Clamping either ledger would silently erase part of a real withdrawal.
      cashEur += flow.amountEur;
      contributedEur += flow.amountEur;
      labels.push(flow.label);
    }
    // A dated withdrawal before known financing cannot be treated as an
    // overdraft or ignored. Same-day sales may restore the balance, but their
    // relative intraday order is not proven by a date-only cash-flow record.
    if (cashEur < -0.005) warnings.push(`${date}: retirada sin financiación acreditada en la secuencia registrada; revisar movimientos y orden de la fecha.`);

    const dayEvents = eventsByDate.get(date) ?? [];
    for (const event of dayEvents) {
      const requiredCash = Math.max(0, -event.cashDeltaEur - cashEur);
      const external = Math.max(event.externalContributionEur, requiredCash);
      if (external > 0) {
        contributedEur += external;
        inferredContributionsEur += external;
        cashEur += external;
        labels.push(`Aportación inferida para ejecutar operación: +${external.toFixed(2)} €`);
      }
      cashEur += event.cashDeltaEur;
      const previousUnits = units.get(event.key) ?? 0;
      const nextUnits = previousUnits + event.unitsDelta;
      // A long-only history cannot justify proceeds from more units than it
      // contains. Preserve the existing nonnegative diagnostic valuation, but
      // prevent reconciliation even if the ending account totals happen to fit.
      const roundoff = 8 * Number.EPSILON * Math.max(1, Math.abs(previousUnits), Math.abs(event.unitsDelta));
      if (nextUnits < -roundoff) {
        warnings.push(`${date} · ${event.key}: salida con unidades superiores al saldo reconstruido; revisar compras, lotes y orden de la fecha.`);
      }
      units.set(event.key, Math.max(0, nextUnits));
      labels.push(event.label);
    }

    let investedEur = 0;
    for (const [key, quantity] of units) {
      const price = lastPrice.get(key);
      if (quantity > 0 && price == null) {
        const warning = `${key}: faltan precios históricos para una posición abierta.`;
        if (!warnings.includes(warning)) warnings.push(warning);
      }
      investedEur += quantity * (price ?? 0);
    }
    const valueEur = investedEur + cashEur;
    points.push({
      date,
      valueEur,
      contributedEur,
      cashEur,
      investedEur,
      eventValueEur: labels.length ? valueEur : null,
      eventLabels: labels
    });
  }
  return { points, warnings, inferredEvents, inferredContributionsEur, reusedScanSeries };
}

function EvolutionTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return <div className="max-w-[350px] rounded-lg border border-slate-700 bg-slate-950 p-3 text-[10px] shadow-xl"><div className="font-mono text-slate-400">{label}</div><div className="mt-1 font-bold text-white">Valor reconstruido {Number(row?.valueEur ?? 0).toFixed(2)} €</div><div className="text-slate-400">Invertido {Number(row?.investedEur ?? 0).toFixed(2)} € · liquidez {Number(row?.cashEur ?? 0).toFixed(2)} €</div><div className="text-slate-500">Aportación externa neta {Number(row?.contributedEur ?? 0).toFixed(2)} €</div>{row?.eventLabels?.length > 0 && <div className="mt-2 border-t border-slate-800 pt-2 text-cyan-200">{row.eventLabels.map((labelText: string) => <div key={labelText}>• {labelText}</div>)}</div>}</div>;
}

export const PortfolioEvolutionChart: React.FC<Props> = ({ scan, funds, holdings, cashEur, pendingCapitalEur, currentInvestedEur, revision = 0 }) => {
  const [snapshot, setResult] = useState<{ value: EvolutionResult; funds: FundPosition[]; holdings: UserHolding[]; scan: AssetUniverseScanResult; revision: number } | null>(null), [loading, setLoading] = useState(false), [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(null); setResult(null);
    reconstructPortfolioEvolution(funds, holdings, scan).then(value => { if (active) setResult({ value, funds, holdings, scan, revision }); }).catch((e: any) => { if (active) setError(e?.message || String(e)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [funds, holdings, scan, revision]);

  const result = snapshot?.funds === funds && snapshot.holdings === holdings && snapshot.scan === scan && snapshot.revision === revision ? snapshot.value : null;
  const last = result?.points.at(-1) ?? null;
  const registeredLiquidityEur = Math.max(0, cashEur) + Math.max(0, pendingCapitalEur);
  const cashReconciliationGapEur = last ? last.cashEur - registeredLiquidityEur : null;
  const investedReconciliationGapEur = last && currentInvestedEur != null ? last.investedEur - currentInvestedEur : null;
  const inferredContributionsEur = result?.inferredContributionsEur ?? 0;
  // Never publish reconstructed capital, profit or returns as real when recorded
  // liquidity disagrees or the history had to invent financing for past buys.
  const evidenceReconciled = last != null && cashReconciliationGapEur != null && investedReconciliationGapEur != null
    && Math.abs(cashReconciliationGapEur) <= 1
    && Math.abs(investedReconciliationGapEur) <= 1
    && inferredContributionsEur < 0.005
    && result?.inferredEvents === 0
    && result.warnings.length === 0;
  const gain = evidenceReconciled && last ? last.valueEur - last.contributedEur : null;
  const gainPct = evidenceReconciled && last && gain != null && last.contributedEur > 0 ? gain / last.contributedEur * 100 : null;
  const warnings = useMemo(() => result?.warnings ?? [], [result]);

  return <div className="mt-4 rounded-xl border border-cyan-500/20 bg-slate-950/55 p-4">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-300"/><b className="text-sm text-white">Evolución reconstruida de la cartera</b></div><div className="mt-1 text-[10px] text-slate-500">Reconstruye compras y flujos de efectivo fechados, sin crear aportaciones ni intereses bancarios supuestos. Solo muestra rentabilidad cuando el resultado concilia con el patrimonio actual.</div></div>{loading && <span className="text-[10px] text-cyan-300">Actualizando histórico…</span>}</div>
    {error && <div className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[10px] text-rose-200">{error}</div>}
    {(last && !evidenceReconciled || result && !last) && <div role="alert" className="mt-3 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100">
      <b>HISTÓRICO NO CONCILIADO · rentabilidad N/D</b>
      {last && result.warnings.length === 0 ? <p className="mt-2">Liquidez reconstruida: {last.cashEur.toFixed(2)} €; liquidez actual registrada: {registeredLiquidityEur.toFixed(2)} €; diferencia: {cashReconciliationGapEur?.toFixed(2) ?? 'N/D'} €. Inversión reconstruida: {last.investedEur.toFixed(2)} €; valor actual: {currentInvestedEur?.toFixed(2) ?? 'N/D'} €.</p> : <p className="mt-2">Hay incidencias en los movimientos, unidades o precios históricos. Consulta «Precisión de la reconstrucción» para ver qué falta comprobar. No se muestra un importe histórico incompleto.</p>}
      {result.warnings.length === 0 && inferredContributionsEur >= 0.005 && <p className="mt-2">La reconstrucción necesitó {inferredContributionsEur.toFixed(2)} € de financiación inferida para compras anteriores. No es una aportación externa acreditada.</p>}
      <p className="mt-2">El patrimonio actual se muestra arriba en Mi cartera real. No se publican aquí capital histórico, beneficio ni rentabilidad reconstruidos hasta conciliar fechas, movimientos y posiciones. No se modifica ninguna posición ni movimiento guardado.</p>
    </div>}
    {last && evidenceReconciled && <>
      <div className="mt-3 grid gap-2 sm:grid-cols-4 text-xs"><div className="rounded-lg bg-slate-900 p-3"><div className="text-[9px] uppercase text-slate-500">Valor reconstruido</div><b className="font-mono">{last.valueEur.toFixed(2)} €</b></div><div className="rounded-lg bg-slate-900 p-3"><div className="text-[9px] uppercase text-slate-500">Aportación externa neta</div><b className="font-mono">{last.contributedEur.toFixed(2)} €</b></div><div className="rounded-lg bg-slate-900 p-3"><div className="text-[9px] uppercase text-slate-500">Resultado reconstruido</div><b className={`font-mono ${gain != null && gain >= 0 ? 'text-emerald-200' : 'text-rose-200'}`}>{gain == null ? 'N/D' : `${gain >= 0 ? '+' : ''}${gain.toFixed(2)} €`}</b><div className={`mt-1 font-mono text-[10px] ${gainPct != null && gainPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{gainPct == null ? 'Rentabilidad N/D' : `${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(2)}% sobre aportación neta`}</div></div><div className="rounded-lg bg-slate-900 p-3"><div className="text-[9px] uppercase text-slate-500">Liquidez reconstruida</div><b className="font-mono text-sky-200">{last.cashEur.toFixed(2)} €</b><div className="mt-1 text-[9px] text-slate-500">Efectivo y capital pendiente; sin intereses supuestos.</div></div></div>
      <div className="mt-3 h-[300px] w-full"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={result!.points} margin={{ top: 10, right: 10, left: 5, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" stroke="#1e293b"/><XAxis dataKey="date" minTickGap={38} tick={{ fontSize: 9, fill: '#94a3b8' }}/><YAxis width={70} tick={{ fontSize: 9, fill: '#94a3b8' }} tickFormatter={value => `${Number(value).toFixed(0)}€`}/><Tooltip content={<EvolutionTooltip/>}/><Legend wrapperStyle={{ fontSize: 10 }}/><Line type="monotone" dataKey="valueEur" name="Valor histórico reconciliado" stroke="#22d3ee" strokeWidth={2} dot={false}/><Line type="stepAfter" dataKey="contributedEur" name="Aportación externa neta" stroke="#94a3b8" strokeDasharray="5 4" dot={false}/><Line type="stepAfter" dataKey="cashEur" name="Liquidez reconstruida" stroke="#38bdf8" strokeWidth={2.5} dot={false}/><Scatter dataKey="eventValueEur" name="Movimiento real" fill="#22c55e"/></ComposedChart></ResponsiveContainer></div>
      <div className="mt-1 text-[9px] text-slate-600">Series reutilizadas del scan actual: {result!.reusedScanSeries}. La historia termina hoy; no contiene proyecciones futuras, intereses supuestos ni aportaciones implícitas.</div>
    </>}
    {!loading && result && result.points.length === 0 && <div className="mt-3 text-xs text-slate-500">Todavía no hay historia suficiente para dibujar la evolución.</div>}
    {(warnings.length > 0 || (result?.inferredEvents ?? 0) > 0) && <details className="mt-3 rounded-lg border border-amber-500/15 bg-amber-500/5 p-3"><summary className="flex cursor-pointer list-none items-center gap-2 text-[10px] font-bold text-amber-100"><AlertTriangle className="h-3.5 w-3.5"/>Precisión de la reconstrucción</summary><div className="mt-2 space-y-1 text-[9px] text-slate-400">{(result?.inferredEvents ?? 0) > 0 && <div>• {result!.inferredEvents} operación(es) sin unidades exactas se han convertido a unidades usando el NAV/precio de esa fecha.</div>}{warnings.map(warning => <div key={warning}>• {warning}</div>)}<div>• Las compras manuales se cargan contra los flujos fechados existentes; cualquier falta de efectivo exige financiación inferida, que bloquea la presentación de rentabilidad hasta poder conciliarla.</div><div>• La TAE es una referencia de decisiones y no se acredita como interés efectivo en este histórico.</div></div></details>}
  </div>;
};