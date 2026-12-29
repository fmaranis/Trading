import React from 'react';
import type {inspectStaticCoreAllocationNav137} from '../investment/research/coreOracleResearch';
type Data=ReturnType<typeof inspectStaticCoreAllocationNav137>;
const fmt=(x:string|null)=>x===null?'N/D':Number(x).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:4});
export function CoreOracleStaticAllocationNav137({data}:{data:Data}){
 const [cohort,setCohort]=React.useState<'original'|'matched'|'extended'>('original');
 const a=cohort==='original'?data.original:data.extension?.[cohort];
 const active=a?.status==='AVAILABLE'?a:null;
 return <section aria-label="Asignación estática NAV137" className="mt-2 min-w-0 rounded border border-emerald-700/60 p-3 text-xs text-slate-300">
 <h5 className="font-bold text-white">¿Amortigua una diversificación inicial sin cambiar de fondo?</h5>
 <p className="mt-1">75/25 y 50/50 de Global y cada otro indexado, desde la primera fecha VL común. No se rebalancea; las proporciones finales varían. Cero traspasos posteriores. Precios históricos, compra inicial y valoración final sin costes ni fiscalidad; disponibilidad y horarios del bróker no verificados.</p>
 <label className="mt-2 block">Muestra <select aria-label="Muestra estática NAV137" value={cohort} onChange={e=>setCohort(e.target.value as typeof cohort)} className="bg-slate-900 rounded p-1"><option value="original">Todas las clases</option>{data.extension&&<><option value="matched">Reducida, mismas fechas</option><option value="extended">Histórico largo</option></>}</select></label>
 {data.extension&&cohort!=='original'&&<p className="mt-2">Retirada sólo por cobertura: {data.extension.excluded.map(x=>x.name).join(' · ')}. Recuperadas {data.extension.earlierLabels} etiquetas anteriores en el periodo largo.</p>}
 {active?<><p className="mt-2">{active.start} → {active.end} · {active.labels} VL / {active.funds} fondos. Mantener Global: {fmt(active.keep.returnPct)}% / caída máxima {fmt(active.keep.maxDrawdownPct)}%.</p>
 <div role="region" aria-label="Carteras estáticas NAV137" tabIndex={0} className="mt-2 overflow-x-auto"><table className="min-w-full text-left"><thead><tr>{['Segundo fondo','% inicial','Retorno %','Vs Global pp','Caída máxima %','Caída evitada pp','Retorno perdido / pp evitado','% final segundo fondo'].map(h=><th key={h} className="p-2 whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{active.rows.map(r=><tr key={r.isin+'-'+r.initialOtherPct} data-static-allocation={r.isin+'-'+r.initialOtherPct} className="border-t border-slate-700"><th scope="row" className="min-w-36 p-2">{r.name}</th>{[r.initialOtherPct,fmt(r.returnPct),fmt(r.excessVsKeepPp),fmt(r.maxDrawdownPct),fmt(r.drawdownAvoidedPp),fmt(r.returnLostPerDrawdownPp),fmt(r.finalOtherPct)].map((x,i)=><td key={i} className="p-2 whitespace-nowrap">{x}</td>)}</tr>)}</tbody></table></div>
 <p className="mt-2">N/D cuando no se evita caída máxima. Un ratio negativo implica más retorno y menor caída en esta muestra. {active.rows.filter(r=>r.tradeoff==='LOWER_DD_NO_LOWER_RETURN').length} de {active.rows.length} escenarios mejoran la caída sin sacrificar retorno acumulado aquí; no se elige un ganador ni se extrapola al futuro.</p>
 </>:<p className="mt-2">N/D: falta Global o muestra comparable.</p>}
 <p className="mt-2 font-semibold text-amber-200">NO ADMITIR al motor: comparación descriptiva, sin validación independiente ni evidencia operativa real. No se modifica la cartera.</p>
 </section>;
}
