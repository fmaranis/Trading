import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { FundFiscalEvidencePreview } from './FundFiscalEvidencePreview';
import { fundValuationKey, normalizeFundIsin, validFundIsin, fundPresentationQuality, fundQualityLabel, type FundPresentationQuality } from './fundPositionPresentation';
import { FundAliasIdentityError, FundMarketDataService, fundAliasIdentityEstablished, fundQuoteHasVerifiedEur, knownFundAliasConflict, type FundMarketDataResult } from '../investment/data/marketData/fundMarketData';
import { assessFundTaxReview, type FundPosition, valueFundFromNav } from '../investment/decision';

interface Props {
  fund: FundPosition;
  onChange: (patch: Partial<FundPosition>) => void;
  onRemove: () => void;
  onMarketValue: (value: number | null, valuationKey: string, quality: FundPresentationQuality) => void;
}

function oneYearAgo(): string {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

export const FundMarketDataCard: React.FC<Props> = ({ fund, onChange, onRemove, onMarketValue }) => {
  const isin = normalizeFundIsin(fund.isin);
  const valuationKey = fundValuationKey(fund);
  const request = useRef(0);
  const [quote, setQuote] = useState<{ isin: string; market: FundMarketDataResult | null; loading: boolean; error: string | null } | null>(null);
  // Bind the visible result during render, not only after effects run.
  const active = quote?.isin === isin ? quote : null;
  const market = active?.market ?? null;
  const loading = active?.loading ?? validFundIsin(isin);
  const error = active?.error ?? (!validFundIsin(isin) && isin ? 'ISIN no válido' : null);

  const load = useCallback(async () => {
    const token = ++request.current;
    if (!validFundIsin(isin)) {
      setQuote({ isin, market: null, loading: false, error: isin ? 'ISIN no válido' : null }); return;
    }
    setQuote({ isin, market: null, loading: true, error: null });
    try {
      const result = await FundMarketDataService.history(isin, oneYearAgo());
      if (token !== request.current) return;
      if (normalizeFundIsin(result.isin ?? '') !== isin) throw new Error('ISIN de la cotización no coincide');
      if (result.provider === 'yahoo_finance_fund_alias' && knownFundAliasConflict(isin, result.symbol)) throw new FundAliasIdentityError();
      setQuote({ isin, market: result, loading: false, error: fundQuoteHasVerifiedEur(result) ? null : 'Divisa del VL distinta de EUR o no confirmada por el proveedor' });
    } catch (e: any) {
      if (token !== request.current) return;
      setQuote({ isin, market: null, loading: false, error: e?.message || 'No se pudieron cargar los datos del fondo' });
    }
  }, [isin]);

  useEffect(() => {
    void load();
    return () => { ++request.current; };
  }, [load]);

  const verifiedMarket = market && fundQuoteHasVerifiedEur(market) ? market : null;
  const valuation = useMemo(() => valueFundFromNav(fund, verifiedMarket?.points ?? [], verifiedMarket?.latestNav), [fund, verifiedMarket]);
  const rawNav = market && !verifiedMarket && typeof market.latestNav === 'number' && Number.isFinite(market.latestNav) && market.latestNav > 0 ? market.latestNav : null;
  const rawCurrency = market?.provider === 'yahoo_finance_fund_alias' && market.currencyEvidence === 'PROVIDER_METADATA' && /^[A-Z]{3}$/.test(market.currency) ? market.currency : 'divisa no confirmada';
  const aliasUnverified = market?.provider === 'yahoo_finance_fund_alias' && !fundAliasIdentityEstablished(market);
  const quality = fundPresentationQuality(valuation.currentValueEur, Boolean(verifiedMarket && fundAliasIdentityEstablished(verifiedMarket)), valuation.precision);
  const provisional = valuation.currentValueEur != null && quality !== 'REGISTERED_UNITS';
  useEffect(() => { onMarketValue(valuation.currentValueEur, valuationKey, quality); }, [valuation.currentValueEur, valuationKey, quality, onMarketValue]);
  const tax = assessFundTaxReview({ ...fund, currentValueEur: valuation.currentValueEur ?? fund.currentValueEur ?? null });
  const providerLabel = market?.provider === 'yahoo_finance_fund_alias'
    ? (aliasUnverified ? 'Yahoo Finance · alias de búsqueda sin ISIN acreditado' : 'Yahoo Finance · identidad del alias acreditada')
    : market?.provider === 'eodhd' ? 'EODHD' : 'proveedor pendiente';

  return <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-3">
    <div className="grid gap-2 lg:grid-cols-[1.4fr_0.75fr_0.75fr_0.75fr_36px]">
      <div><input value={fund.name} onChange={e=>onChange({name:e.target.value})} className="w-full rounded border border-slate-700 bg-slate-900 p-1 text-xs font-semibold"/><input value={fund.isin} onChange={e=>onChange({isin:e.target.value.toUpperCase()})} placeholder="ISIN" className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-1 font-mono text-[10px]"/></div>
      <label className="text-[9px] text-slate-500">{fund.fiscalBasisReviewRequired ? 'Importe entrada registrado €' : 'Aportado €'}<input type="number" min="0" value={fund.investedEur} onChange={e=>onChange({investedEur:Math.max(0,Number(e.target.value)||0)})} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-1 text-right text-xs"/></label>
      <label className="text-[9px] text-slate-500">{fund.fiscalBasisReviewRequired ? 'Fecha registro (no fiscal)' : 'Fecha entrada'}<input type="date" value={fund.acquisitionDate} onChange={e=>onChange({acquisitionDate:e.target.value})} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-1 text-xs"/></label>
      <label className="text-[9px] text-slate-500">Participaciones <span className="text-slate-700">(opcional)</span><input type="number" min="0" step="0.000001" placeholder="para valor exacto" value={fund.units ?? ''} onChange={e=>onChange({units:e.target.value===''?null:Math.max(0,Number(e.target.value)||0)})} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-1 text-right text-xs"/></label>
      <button onClick={onRemove} className="rounded border border-slate-700 text-slate-500 hover:text-rose-300"><Trash2 className="mx-auto h-3.5 w-3.5"/></button>
    </div>

    <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px]">
      <select value={fund.category} onChange={e=>onChange({category:e.target.value as FundPosition['category']})} className="rounded border border-slate-700 bg-slate-900 p-1"><option value="GLOBAL_EQUITY">Global</option><option value="EMERGING_EQUITY">Emergentes</option><option value="OTHER">Otro</option></select>
      <label className="flex items-center gap-1 text-slate-400"><input type="checkbox" checked={fund.transferable} onChange={e=>onChange({transferable:e.target.checked})}/>Traspasable</label>
      <span className="text-slate-500">Broker: {fund.broker ?? 'N/D'}</span>
    </div>

    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5 text-xs">
      <div className="rounded-lg bg-slate-950 p-2"><div className="text-[9px] text-slate-500">Último VL disponible</div><b>{valuation.latestNav == null ? rawNav == null ? 'N/D' : `${rawNav.toFixed(4)} · ${rawCurrency} (sin valorar en EUR)` : `${valuation.latestNav.toFixed(4)} €`}</b><div className="text-[9px] text-slate-600">{market?.latestDate ?? '—'}</div></div>
      <div className="rounded-lg bg-slate-950 p-2"><div className="text-[9px] text-slate-500">VL entrada usado</div><b>{valuation.entryNav == null ? 'N/D' : `${valuation.entryNav.toFixed(4)} €`}</b></div>
      <div className="rounded-lg bg-slate-950 p-2"><div className="text-[9px] text-slate-500">Valor posición</div><b>{valuation.currentValueEur == null ? 'N/D' : `${provisional ? '≈ ' : ''}${valuation.currentValueEur.toFixed(2)} €`}</b><div className="text-[9px] text-slate-600">{fundQualityLabel(quality)}</div></div>
      <div className="rounded-lg bg-slate-950 p-2"><div className="text-[9px] text-slate-500">{fund.fiscalBasisReviewRequired ? 'Variación desde registro (no fiscal)' : 'Resultado desde entrada'}</div><b className={(valuation.gainEur ?? 0) >= 0 ? 'text-emerald-300' : 'text-amber-300'}>{valuation.gainEur == null ? 'N/D' : `${provisional ? '≈ ' : ''}${valuation.gainEur >= 0 ? '+' : ''}${valuation.gainEur.toFixed(2)} €`}</b><div className="text-[9px] text-slate-600">{valuation.gainPct == null ? '—' : `${provisional ? '≈ ' : ''}${valuation.gainPct >= 0 ? '+' : ''}${valuation.gainPct.toFixed(2)}%`}</div></div>
      <div className="rounded-lg bg-slate-950 p-2"><div className="text-[9px] text-slate-500">Fiscalidad salida</div><b className="text-cyan-300">{fund.transferable ? 'TRASPASO primero' : 'Revisar'}</b><div className="text-[9px] text-slate-600">{tax.transferDefersTax ? 'diferimiento si el traspaso es elegible' : 'sin diferimiento confirmado'}</div></div>
    </div>

    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 p-2 text-[10px] text-slate-500">
      <div>{loading ? 'Actualizando VL REAL…' : error ? `Mercado: ${error}` : market && valuation.currentValueEur != null ? `${providerLabel} · ${market.symbol} · ${provisional ? 'valoración provisional' : 'valoración REAL disponible para la cartera'}` : 'Sin valoración REAL confirmada'}</div>
      <button onClick={()=>void load()} disabled={loading} className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 hover:text-slate-300"><RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}/>Actualizar</button>
    </div>
    {fund.fiscalBasisReviewRequired && <div className="mt-2 text-[10px] text-amber-200">Base fiscal pendiente de reconciliar con justificante del broker. El importe y la fecha registrados no sustituyen los lotes fiscales. {fund.units == null ? 'Introduce las participaciones reales; no se infieren del coste y fecha tras un traspaso.' : 'Las participaciones permiten valorar el fondo, no calcular por sí solas su base fiscal.'}</div>}
    {fund.fiscalBasisReviewRequired && <FundFiscalEvidencePreview key={JSON.stringify([fund.id,fund.isin,fund.broker,fund.units,fund.acquisitionDate,fund.investedEur])} fund={fund}/> }
    {valuation.precision === 'ESTIMATED_FROM_ENTRY_NAV' && <div className="mt-2 text-[10px] text-amber-200">La posición se estima suponiendo que el importe aportado se convirtió al VL del primer día disponible desde la fecha indicada. Introduce las participaciones reales de MyInvestor para obtener el valor exacto.</div>}
  </div>;
};
