import React from 'react';
import type {runCoreOracleResearch} from '../investment/research/coreOracleResearch';
type Comparison=ReturnType<typeof runCoreOracleResearch>['drawdownComparisonNav125'];
type DD=Comparison['maximum'];
function mark(point:DD['peak']){return point?point.date+(point.phase==='EXIT_FEE'?' (coste salida)':''):'—';}
function pct(x:string){return Number(x).toLocaleString('es-ES',{maximumFractionDigits:4,minimumFractionDigits:2})+' %';}
export function CoreOracleDrawdownNav125({comparison}:{comparison:Comparison}){
 const rows=[{name:'Mantener Global fijo',dd:comparison.global},{name:'Máximo capital retrospectivo',dd:comparison.maximum},{name:'Ruta elegida por esfuerzo',dd:comparison.effort}];
 return <section aria-label="Comparar caídas máximas retrospectivas" className="mt-3 rounded-lg border border-sky-700/60 bg-slate-950/60 p-3 text-xs text-slate-300">
   <h5 className="font-semibold text-slate-200">Caída máxima y recuperación</h5>
   <p className="mt-1">Mismos VL comunes, balances exactos antes del redondeo y coste monetario en la fecha de salida. No hay observaciones intradiarias ni en los huecos; el esfuerzo personal no se descuenta del patrimonio.</p>
   <div className="mt-2 grid gap-2 sm:grid-cols-3">{rows.map(({name,dd})=><div key={name} className="min-w-0 rounded border border-slate-700 p-2" aria-label={'Caída de '+name}>
    <p>{name}</p>{dd?<><p className="mt-1 font-semibold text-slate-100">{pct(dd.maxDrawdownPct)}</p>
     {dd.status==='NO_DRAWDOWN'?<p>Sin caída observada.</p>:<dl className="mt-1 space-y-1">
      <div><dt>Pico</dt><dd>{mark(dd.peak)}</dd></div><div><dt>Valle</dt><dd>{mark(dd.trough)} · {dd.daysToTrough} días desde pico</dd></div>
      <div><dt>Recuperación</dt><dd>{dd.recovered?mark(dd.recovered)+' · '+dd.daysToRecovery+' días desde pico':'No recuperado al cierre'}</dd></div>
     </dl>}</>:<p className="mt-1 text-amber-200">N/D: falta CSV exacto del Global.</p>}
   </div>)}</div>
   <p className="mt-2 text-slate-400">Se muestra el primer valle de máxima pérdida y el último máximo igual previo; recuperación = primer balance posterior que alcanza ese pico. Días naturales entre etiquetas. No es una predicción ni una decisión operativa.</p>
 </section>;
}
