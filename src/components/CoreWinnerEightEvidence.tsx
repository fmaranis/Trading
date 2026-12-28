import React from 'react';
import {CoreLabelAlignmentEvidence} from './CoreLabelAlignmentEvidence';
import evidence from '../investment/research/coreWinnerEightEvidenceNav87.json';

// Fixed aggregate evidence, not a simulator result or decision input.
export const eightWinnerStudy = evidence;
const fmt=(x:number|string,digits=2)=>Number(x).toLocaleString('es-ES',{minimumFractionDigits:digits,maximumFractionDigits:digits});
export function CoreWinnerEightEvidence(){
 const s=eightWinnerStudy;
 const japan=s.rows.find(r=>r.id==='fixed_0')!,global=s.rows.find(r=>r.id==='fixed_5')!;
 const dynamic=s.rows.filter(r=>r.id.includes('_lag'));
 const hit=dynamic.reduce((a,b)=>a.hits>=b.hits?a:b);
 const excess=dynamic.reduce((a,b)=>Number(a.excessBp)>=Number(b.excessBp)?a:b);
 const metric=(title:string,value:string,description:string)=><div className="min-w-0 rounded-lg border border-slate-700 bg-slate-950/60 p-3"><h5 className="font-bold text-slate-300">{title}</h5><p className="mt-1 text-lg font-semibold text-white">{value}</p><p className="mt-1 text-slate-300">{description}</p></div>;
 return <details className="mt-3 min-w-0 rounded-lg border border-violet-500/30 p-3 text-xs text-slate-300" aria-label="Patrones históricos de ocho indexados NAV87">
  <summary className="cursor-pointer font-bold text-violet-200">¿Acertar el ganador compensa? · 8 indexados · NAV87</summary>
  <p className="mt-2 text-amber-200 font-semibold">No hay una regla operativa acreditada. Ganar más intervalos no implica ganar más dinero.</p>
  <p className="mt-2">{s.first} a {s.last} · {fmt(s.intervals,0)} intervalos comunes evaluados · {s.blocks} semestres · {fmt(s.commonLabels,0)} fechas VL comunes de {fmt(s.sourceRows,0)} observaciones reales. Se excluyeron {s.crossBlockExcluded} cruces de semestre; {s.ties} empates. Muestra ya consumida.</p>
  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
   {metric('Acierto de Japón fijo',fmt(japan.hitPct)+' %',japan.hits+'/'+s.intervals+' intervalos. Exceso medio frente a Global: '+fmt(japan.excessBp,3)+' pb. Global sólo gana '+global.hits+' intervalo.')}
   {metric('Mayor acierto variable observado',fmt(hit.hitPct)+' %',hit.label+' · '+hit.labelChanges+' cambios de etiqueta; no son órdenes.')}
   {metric('Mayor exceso bruto variable observado','+'+fmt(excess.excessBp,3)+' pb',excess.label+' · '+excess.labelChanges+' cambios de etiqueta · '+excess.positiveBlocks+'/'+s.blocks+' semestres positivos. No elegir una regla por este máximo retrospectivo.')}
  </div>
  <p className="mt-2">1 pb = 0,01 puntos porcentuales. El exceso es el promedio aritmético por intervalo frente a Global, no rentabilidad compuesta de una cartera. El hueco al ganador de Global es {fmt(global.oracleGapBp,3)} pb; el de ese indicador variable es {fmt(excess.oracleGapBp,3)} pb. No se descuentan costes, fiscalidad, demoras ni esfuerzo.</p>
  <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparación de los ocho fondos">
   <table className="w-full text-left"><thead><tr>{['Fondo / ISIN','Ganador (%)','Exceso vs Global (pb)','Exceso cuando Global cae (pb)'].map(h=><th className="p-1" key={h}>{h}</th>)}</tr></thead><tbody>
    {s.rows.filter(r=>r.id.startsWith('fixed_')).map(r=><tr key={r.id} className="border-t border-slate-700"><th scope="row" className="p-1">{r.label}<span className="block font-normal text-slate-400">{'isin' in r?r.isin:''}</span></th><td className="p-1">{r.hits} · {fmt(r.hitPct)} %</td><td className="p-1">{fmt(r.excessBp,3)}</td><td className="p-1">{fmt(r.negativeGlobalExcessBp,3)}</td></tr>)}
   </tbody></table>
  </div>
  <p className="mt-2">En {japan.negativeGlobalN} intervalos con Global negativo: el exceso relativo no garantiza que el fondo haya subido ni que proteja en cada caída.</p>
  <details className="mt-3"><summary className="cursor-pointer font-bold">Los 15 indicadores variables y la mayoría previa</summary>
   <p className="mt-2">Retardos 1/3/5 etiquetas VL: {s.lagCalendarDays['1'].join('–')}, {s.lagCalendarDays['3'].join('–')} y {s.lagCalendarDays['5'].join('–')} días naturales observados. No conocemos las horas de publicación ni la operabilidad histórica de cada clase; incluso cinco etiquetas no prueban información disponible al decidir. Mayoría previa: entrenamiento expansivo con embargo de 20 etiquetas.</p>
   <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Indicadores por acierto margen y cambios">
    <table className="w-full text-left"><thead><tr>{['Indicador','Acierto','Acierto equilibrado','Exceso (pb)','Hueco (pb)','Cambios etiqueta','Semestres positivos'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>
     {s.rows.filter(r=>!r.id.startsWith('fixed_')).map(r=><tr key={r.id} className="border-t border-slate-700"><th scope="row" className="p-1">{r.label}</th><td className="p-1">{fmt(r.hitPct)} %</td><td className="p-1">{fmt(r.balancedPct)} %</td><td className="p-1">{fmt(r.excessBp,3)}</td><td className="p-1">{fmt(r.oracleGapBp,3)}</td><td className="p-1">{r.labelChanges}</td><td className="p-1">{r.positiveBlocks}/{s.blocks}</td></tr>)}
    </tbody></table>
   </div>
  </details>
  <CoreLabelAlignmentEvidence/>
  <p className="mt-2">Informe histórico fijo, independiente de las fechas y CSV que introduzcas en la simulación. No modifica LEGACY, cartera, órdenes ni reglas. <a className="underline" href="https://github.com/fmaranis/Trading/blob/fbf48f125c81ece4409e5a8371f60301300c5996/docs/CORE_WINNER_EIGHT_LABELS_NAV87.md" target="_blank" rel="noreferrer">Metodología NAV87 y las 37.331 comprobaciones independientes</a>.</p>
 </details>;
}
