import React, { useState } from 'react';
import { previewFundFiscalEvidence, type FundFiscalEvidenceInput } from '../investment/decision/fundFiscalEvidence';
import type { FundPosition } from '../investment/decision/fundPortfolio';

/** No callbacks by design: the transcribed evidence stays in this mounted
 * editor's memory. It is not saved, sent, or used to clear the review block. */
export const FundFiscalEvidencePreview: React.FC<{ fund: FundPosition }> = ({ fund }) => {
  const [draft,setDraft]=useState<FundFiscalEvidenceInput>({statementIsin:'',statementDate:'',statementBroker:'',rows:'',confirmed:false});
  const [attempted,setAttempted]=useState(false);
  const update=(patch:Partial<FundFiscalEvidenceInput>)=>{
    setDraft(current=>({...current,...patch,confirmed:patch.confirmed===true}));
    setAttempted(false);
  };
  if(!fund.fiscalBasisReviewRequired)return null;
  const result=attempted?previewFundFiscalEvidence(fund,draft,new Date().toISOString().slice(0,10)):null;
  const cls='mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-xs';
  return <details className="mt-2 rounded-lg border border-amber-500/25 bg-slate-950/60 p-2">
    <summary className="cursor-pointer text-[11px] font-semibold text-amber-200">Comprobar lotes fiscales del justificante</summary>
    <p className="mt-2 text-[10px] text-slate-400">Transcribe solo las filas pendientes de este fondo: fecha de adquisición fiscal original, participaciones y coste fiscal total de cada lote en EUR. Usa una referencia corta distinta por fila, no números de cuenta. No uses el importe de mercado del traspaso.</p>
    <p className="mt-1 text-[10px] text-slate-500">Comprobación local de sumas. No se guarda ni envía el texto, no ejecuta movimientos y no desbloquea las decisiones. Al cambiar de posición se descarta.</p>
    <div className="mt-2 grid gap-2 sm:grid-cols-3">
      <label className="text-[10px] text-slate-400">ISIN del justificante<input className={cls} autoComplete="off" spellCheck={false} value={draft.statementIsin} maxLength={12} onChange={e=>update({statementIsin:e.target.value.toUpperCase()})}/></label>
      <label className="text-[10px] text-slate-400">Fecha del justificante<input type="date" className={cls} autoComplete="off" value={draft.statementDate} onChange={e=>update({statementDate:e.target.value})}/></label>
      <label className="text-[10px] text-slate-400">Broker del justificante<input className={cls} autoComplete="off" spellCheck={false} value={draft.statementBroker} maxLength={80} onChange={e=>update({statementBroker:e.target.value})}/></label>
    </div>
    <label className="mt-2 block text-[10px] text-slate-400">Lotes: referencia;fecha ISO;participaciones;coste fiscal EUR<textarea className={cls+' font-mono'} autoComplete="off" spellCheck={false} rows={4} maxLength={32000} value={draft.rows} onChange={e=>update({rows:e.target.value})} placeholder={'fila1;2022-01-03;10,125;1000,00\nfila2;2023-02-01;5,250;550,00'}/></label>
    <label className="mt-2 flex items-start gap-2 text-[10px] text-slate-400"><input type="checkbox" checked={draft.confirmed} onChange={e=>update({confirmed:e.target.checked})}/><span>He transcrito los lotes fiscales pendientes del justificante de esta posición, no de otras cuentas.</span></label>
    <div className="mt-2 flex flex-wrap gap-2">
      <button type="button" className="rounded border border-cyan-500/40 px-2 py-1 text-[10px] text-cyan-200" onClick={()=>setAttempted(true)}>Comprobar cantidades</button>
      <button type="button" className="rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-400" onClick={()=>{setDraft({statementIsin:'',statementDate:'',statementBroker:'',rows:'',confirmed:false});setAttempted(false);}}>Borrar datos transcritos</button>
    </div>
    {result&&<div role="status" className={'mt-2 rounded border p-2 text-[10px] '+(result.status==='MATCHED_NOT_VERIFIED'?'border-cyan-500/30 text-cyan-100':'border-amber-500/30 text-amber-200')}>
      {result.message}
      {'reportedUnits' in result&&<div>Participaciones transcritas: {result.reportedUnits} · Registro: {result.registeredUnits}</div>}
      {result.status==='MATCHED_NOT_VERIFIED'&&<div className="mt-1">Coste fiscal total transcrito: <b>{result.reportedFiscalCostEur} €</b> · {result.lotCount} lotes · fechas fiscales {result.earliestFiscalDate} a {result.latestFiscalDate} · justificante de {result.statementDate}. Pendiente de conciliación fiscal definitiva.</div>}
    </div>}
  </details>;
};
