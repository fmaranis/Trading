import React from 'react';
import evidence from './coreDrawdownNav73.json';

const sourceSha='8a7b116568165a57bb91e0aaa365ef6880a5a61ebf74a34a6a6dff3543663507';
const signed=(value:string|null)=>value===null?'N/D':(Number(value)>0?'+':'')+value.replace('.',',')+' %';
const date=(v:string)=>v.split('-').reverse().join('/');
const rows=evidence.rows;
const greaterRebound=rows.filter(r=>Number(r.reboundFromGlobalTrough['20'].ESG)>Number(r.reboundFromGlobalTrough['20'].Global)).length;
const behindAt20=rows.filter(r=>Number(r.fromGlobalPeakToTroughPlus20.ESG)<Number(r.fromGlobalPeakToTroughPlus20.Global)).length;

export function CoreDrawdownEpisodeEvidence(){
 return <details className="mt-3 rounded-lg border border-slate-700 p-3 text-xs text-slate-300" aria-label="Caídas y rebotes históricos de Global y ESG NAV73">
  <summary className="cursor-pointer font-bold">¿Qué perdieron y cuánto rebotaron? · Trayectoria de Global y ESG</summary>
  <p className="mt-2 text-amber-200">Cobertura diaria archivada: {evidence.dailyCoverage} clases core; cero nuevos VL diarios. Cuatro ventanas fijas de investigación histórica, independientes del CSV y de las fechas seleccionadas arriba.</p>
  <p className="mt-2">En {greaterRebound} de 4 ventanas ESG rebotó más durante las 20 etiquetas de VL siguientes al mínimo de Global, pero en {behindAt20} de 4 siguió por detrás desde el pico de Global. Un rebote mayor no compensa automáticamente una caída más profunda.</p>
  <p className="mt-2">Ejemplo: en el primer semestre de 2025 Global cerró con −3,46 %, pero llegó a caer −20,30 % dentro del periodo. El cierre no describe toda la pérdida sufrida entretanto.</p>
  <div className="mt-3 grid gap-2 lg:grid-cols-2">
   {rows.map(r=>{
    const measures=[
     ['Retorno al cierre',r.periodReturn],
     ['Máxima caída individual',r.maxDD],
     ['Pérdida pico → mínimo Global',r.sameLoss],
     ['Rebote +5 VL comunes',r.reboundFromGlobalTrough['5']],
     ['Rebote +20 VL comunes',r.reboundFromGlobalTrough['20']],
     ['Rebote +60 VL comunes',r.reboundFromGlobalTrough['60']],
     ['Saldo desde pico Global tras +20 VL',r.fromGlobalPeakToTroughPlus20],
    ] as const;
    return <article key={r.period} className="min-w-0 rounded-lg border border-slate-700 p-2" aria-label={'Episodio histórico '+r.period}>
     <h4 className="font-bold text-white">{r.period} · {r.labels} etiquetas comunes</h4>
     <p className="mt-1 text-slate-400">{date(r.first)} a {date(r.last)} · Pico Global: {date(r.globalPeak)} · Mínimo Global: {date(r.globalTrough)}</p>
     <div className="mt-2 overflow-x-auto"><table className="w-full text-left" aria-label={'Caída y recuperación '+r.period}>
      <thead><tr><th scope="col" className="p-1">Métrica</th><th scope="col" className="p-1 text-right">Global</th><th scope="col" className="p-1 text-right">ESG</th></tr></thead>
      <tbody>{measures.map(([label,values])=><tr key={label} className="border-t border-slate-700"><th scope="row" className="p-1 text-left font-normal">{label}</th><td className="p-1 text-right tabular-nums whitespace-nowrap">{signed(values.Global)}</td><td className="p-1 text-right tabular-nums whitespace-nowrap">{signed(values.ESG)}</td></tr>)}</tbody>
     </table></div>
    </article>
   })}
  </div>
  <p className="mt-2 text-slate-300">Global: IE00B03HD191 · ESG desarrollado: IE00B5456744 (EUR Acc). La máxima caída individual puede tener fechas distintas; las pérdidas y rebotes a 5/20/60 etiquetas comparan los dos fondos en las mismas fechas desde el pico y mínimo retrospectivos de Global. N/D significa que faltan etiquetas dentro de la ventana, no cero rentabilidad.</p>
  <p className="mt-2 text-amber-200">Son fechas de VL y mínimos que hoy conocemos, no horarios de publicación, señales de entrada o plazos de contratación. No representa las otras seis clases sin diario, ni incorpora costes, traspasos, fiscalidad o validación causal. Muestra ya consumida; no es una recomendación ni cambia decisiones.</p>
  <p className="mt-2"><a className="underline" href="https://github.com/fmaranis/Trading/blob/46de680e472f943263c586f98199565a7245d24d/docs/CORE_DRAWDOWN_HIDDEN_BY_ACCOUNTING_NAV73.md" target="_blank" rel="noreferrer">Metodología NAV73 y límites</a> · Recibo <code title={sourceSha}>{sourceSha.slice(0,12)}…</code></p>
 </details>;
}
