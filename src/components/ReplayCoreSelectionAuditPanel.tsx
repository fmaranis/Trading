import React, { useState } from 'react';
import { readReplayCoreSelectionReport, type ReplayCoreSelectionBinding } from '../investment/decision/replayCoreSelectionAudit';

const labels: Record<string,string> = {
  BEST_HEALTHY_CORE: 'Mejor core sano disponible',
  HEALTHY_INCUMBENT_INERTIA: 'Se conserva el core sano actual',
  INCUMBENT_EVIDENCE_INSUFFICIENT: 'Datos insuficientes del core actual',
  DEGRADED_INCUMBENT_HOLD: 'Mantener sin nueva aportación al core',
  REPLACE_UNHEALTHY_INCUMBENT: 'Sustitución del core deteriorado',
  BROKEN_INCUMBENT_TO_CASH: 'Core deteriorado: efectivo',
  NO_HEALTHY_CORE: 'Ningún core sano disponible'
};
const number = (v: number | null) => v == null ? 'N/D' : v.toFixed(2);

export function ReplayCoreSelectionAuditPanel({ report, binding }: { report: unknown; binding: ReplayCoreSelectionBinding }) {
  const validated=readReplayCoreSelectionReport(report,binding);
  const [chosen,setChosen]=useState('');
  const entry=validated?.entries.find(row=>row.decisionDate===chosen) ?? validated?.entries[0];
  return <section aria-label="Auditoría del selector de core" className="rounded-xl border border-cyan-500/20 bg-slate-950/60 p-3">
    <b className="text-xs text-white">Por qué se eligió el core</b>
    {!validated || !entry ? <p className="mt-1 text-[10px] text-slate-400">N/D: esta prueba no conserva una auditoría completa y vinculada de la selección real. No se reconstruye el ranking a partir de señales antiguas.</p> :
      <details className="mt-2">
        <summary className="cursor-pointer text-[10px] text-cyan-200">Ver ranking de {validated.decisionCount} revisiones · sólo diagnóstico histórico</summary>
        <label className="mt-2 block text-[10px] text-slate-300">Fecha de decisión <select aria-label="Fecha de selección del core" value={entry.decisionDate} onChange={e=>setChosen(e.target.value)} className="ml-2 rounded border border-slate-700 bg-slate-900 p-1 text-white">{validated.entries.map(row=><option key={row.decisionDate} value={row.decisionDate}>{row.decisionDate}</option>)}</select></label>
        <div className="mt-2 text-[10px] text-slate-300">Datos hasta {entry.decisionAsOfDate} · seleccionado: {entry.selectedTicker ?? 'Ninguno'} · anterior: {entry.incumbentAssetId ?? 'Ninguno'} ({entry.incumbentState}). {labels[entry.reason] ?? entry.reason}. No equivale a una orden.</div>
        <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[560px] text-[10px]"><thead><tr className="text-left text-slate-400"><th>Activo</th><th>Score bruto</th><th>Consenso</th><th>Score compuesto</th><th>Exceso vs efectivo</th><th>Evidencia / salud</th></tr></thead><tbody>
          {entry.candidates.map(c=><tr key={c.assetId} className={c.assetId===entry.selectedAssetId?'text-emerald-300':'text-slate-300'}><td className="py-1">{c.ticker}{c.assetId===entry.selectedAssetId?' ✓':''}</td><td>{number(c.rawScore)}</td><td>{number(c.consensusScore)}</td><td>{number(c.compositeScore)}</td><td>{number(c.excessVsCashPctPoints)} pp · {c.cashPasses?'sí':'no'}</td><td>{c.evidenceSufficient?'Suficiente':'Insuficiente'} · {c.healthy?'sano':'no sano'}</td></tr>)}
        </tbody></table></div>
        {entry.candidates.length===0&&<p className="mt-1 text-[10px] text-slate-400">No hubo candidatos aceptados por el selector.</p>}
      </details>}
  </section>;
}
