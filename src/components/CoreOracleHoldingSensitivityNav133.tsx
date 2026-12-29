import React,{useState} from 'react';
import {CORE_ORACLE_FIXED_GLOBAL_ISIN} from '../investment/research/coreOracleFixedGlobalNav124';
import type {inspectFullCoreGlobalEpisodesNav130} from '../investment/research/coreOracleResearch';

type Data=ReturnType<typeof inspectFullCoreGlobalEpisodesNav130>['holdingSensitivityNav133'];
const fmt=(x:string)=>Number(x).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:4});
export function CoreOracleHoldingSensitivityNav133({data}:{data:Data}){
 const [hold,setHold]=useState(20);
 const [paired,setPaired]=useState(true);
 const selected=data.status==='AVAILABLE'?data.scenarios.find(s=>s.hold===hold)??data.scenarios[0]:null;
 return <section aria-label="Sensibilidad de permanencia NAV133" className="mt-3 min-w-0 rounded border border-emerald-700/60 p-3 text-xs text-slate-300">
  <h5 className="font-semibold text-white">¿Cuánto tiempo permanecer en el fondo de destino?</h5>
  <p className="mt-1">Mismo primer cruce observable −5 %, salida una etiqueta después, 3 intervalos VL comunes en efectivo y coste total hipotético 10 pb. Permanencias fijas de 5, 10, 20, 40 y 60 intervalos, sin elegir el ganador a posteriori. Para cada horizonte se compara con mantener Global entre las mismas fechas de salida y fin.</p>
  <p className="mt-1 text-amber-200">No es una recomendación ni un plazo operativo verificado. Cambiar la duración también cambia qué cruces completan el recorrido o se omiten por solape. La muestra común permite comparar duraciones sobre los mismos cruces (no los mismos fines).</p>
  {data.status==='MISSING_GLOBAL_CSV'?<p>N/D: falta Global exacto.</p>:data.status==='NO_CROSSINGS'?<p>N/D: no hubo cruces del umbral.</p>:selected&&<>
   <div role="region" aria-label="Cobertura de permanencias NAV133" tabIndex={0} className="mt-2 overflow-x-auto"><table className="min-w-full text-left"><thead><tr>{['Permanencia VL','Completos','Solape omitido','Fin de datos','Muestra común'].map(h=><th key={h} className="whitespace-nowrap p-2">{h}</th>)}</tr></thead><tbody>{data.scenarios.map(s=><tr data-hold={s.hold} key={s.hold} className="border-t border-slate-700"><th scope="row" className="p-2">{s.hold}</th><td className="p-2">{s.observed}/{data.signals}</td><td className="p-2">{s.overlap}</td><td className="p-2">{s.outsideWindow}</td><td className="p-2">{data.commonSignals.length}</td></tr>)}</tbody></table></div>
   <label className="mt-2 block">Permanencia hipotética<select aria-label="Permanencia NAV133" value={selected.hold} className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2" onChange={e=>setHold(Number(e.target.value))}>{data.scenarios.map(s=><option key={s.hold} value={s.hold}>{s.hold} intervalos</option>)}</select></label>
   <label className="mt-2 flex items-center gap-2"><input type="checkbox" aria-label="Mismos cruces NAV133" checked={paired} onChange={e=>setPaired(e.target.checked)}/> Comparar sólo los mismos cruces completos en las cinco permanencias</label>
   <p className="mt-2">Muestra: {paired?data.commonSignals.length:selected.observed} de {data.signals} cruces{paired?' · intersección exacta de las cinco duraciones':' · todos los completos de esta duración'}.</p>
   <div role="region" aria-label="Comparación de permanencia NAV133" tabIndex={0} className="mt-2 overflow-x-auto"><table className="min-w-full text-left"><thead><tr>{['Destino fijo','Superó mantener Global','Mediana pp','Peor pp','Mejor pp'].map(h=><th key={h} className="whitespace-nowrap p-2">{h}</th>)}</tr></thead><tbody>{(paired?selected.commonRows:selected.rows).map(r=><tr data-holding-isin={r.isin} key={r.isin} className="border-t border-slate-700"><th scope="row" className="min-w-36 p-2">{r.isin===CORE_ORACLE_FIXED_GLOBAL_ISIN?'Salir y volver al Global':r.name}<span className="block font-normal text-slate-400">{r.isin}</span></th><td className="p-2">{r.relativeToKeep.count?r.higherThanKeep+'/'+r.relativeToKeep.count:'N/D'}</td>{[r.relativeToKeep.medianPp,r.relativeToKeep.worstPp,r.relativeToKeep.bestPp].map((x,i)=><td key={i} className="p-2 whitespace-nowrap">{x===null?'N/D':fmt(x)}</td>)}</tr>)}</tbody></table></div>
   <details className="mt-2"><summary className="cursor-pointer">Fechas de los cruces incluidos</summary><p className="mt-1 break-words">{(paired?data.commonSignals:selected.observedSignals).join(' · ')||'N/D: ningún cruce completo en esta muestra'}</p></details>
  </>}
 </section>;
}
