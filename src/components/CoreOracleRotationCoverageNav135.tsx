import React from 'react';
import {CORE_ORACLE_FIXED_GLOBAL_ISIN} from '../investment/research/coreOracleFixedGlobalNav124';
import type {inspectFullCoreGlobalEpisodesNav130} from '../investment/research/coreOracleResearch';
type Full=ReturnType<typeof inspectFullCoreGlobalEpisodesNav130>;
type Data=Full['rotationCoverageNav135'];
const fmt=(x:string)=>Number(x).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:4});
export function CoreOracleRotationCoverageNav135({data,base,start,end,labels,funds}:{data:Data;base:Full['rotationAdmissionNav134'];start:string;end:string;labels:number;funds:number}){
 return <section aria-label="Robustez por cobertura histórica NAV135" className="mt-3 min-w-0 rounded border border-amber-600/70 p-3 text-xs text-slate-300">
  <h5 className="font-bold text-white">¿Cambia la conclusión con más años de datos?</h5>
  <p className="mt-1">Se retira sólo la clase o clases con inicio más reciente, según cobertura y nunca por rentabilidad. Deben quedar al menos Global y otro indexado y recuperarse al menos 365 etiquetas comunes anteriores. Comparamos el mismo universo reducido en las fechas exactas originales y en todo su histórico.</p>
  {data.status!=='AVAILABLE'?<p>N/D: no hay ampliación de cobertura suficiente conservando Global.</p>:<>
   <p className="mt-2">Retirado por cobertura: {data.excluded.map(x=>x.name+' ('+x.first+')').join(' · ')}. Recuperadas {data.earlierLabels} etiquetas anteriores. No se comparan rentabilidades acumuladas de ventanas diferentes entre sí, sólo cada política frente a su propio mantener.</p>
   <div role="region" aria-label="Cohortes de comparación NAV135" tabIndex={0} className="mt-2 overflow-x-auto"><table className="min-w-full text-left"><thead><tr>{['Muestra','Periodo','VL / fondos','Cruces / prueba','Mantener %','Política %','Vs mantener pp','Caída mantener %','Caída política %','Rotaciones cerradas'].map(x=><th key={x} className="whitespace-nowrap p-2">{x}</th>)}</tr></thead><tbody>
    {[{key:'all',name:'Todas las clases',start,end,labels,funds,analysis:base},{key:'matched',name:'Reducida, mismas fechas',start:data.matched.start,end:data.matched.end,labels:data.matched.labels,funds:data.retained.length,analysis:data.matched.analysis},{key:'extended',name:'Reducida, histórico largo',start:data.extended.start,end:data.extended.end,labels:data.extended.labels,funds:data.retained.length,analysis:data.extended.analysis}].map(r=>{
      const a=r.analysis;const s=a.status==='AVAILABLE'?a.scenarios[0]:null;
      return <tr data-coverage-cohort={r.key} key={r.key} className="border-t border-slate-700"><th scope="row" className="min-w-32 p-2">{r.name}</th>{[r.start+' → '+r.end,r.labels+' / '+r.funds,a.status==='AVAILABLE'?a.signals+' / '+a.testCases:'N/D',a.status==='AVAILABLE'?fmt(a.keep.returnPct):'N/D',s?fmt(s.policy.returnPct):'N/D',s?fmt(s.policy.excessVsKeepPp):'N/D',a.status==='AVAILABLE'?fmt(a.keep.maxDrawdownPct):'N/D',s?fmt(s.policy.maxDrawdownPct):'N/D',s?s.policy.completedRotations:'N/D'].map((x,i)=><td key={i} className="p-2 whitespace-nowrap">{x}</td>)}</tr>
    })}
   </tbody></table></div>
   {data.extended.analysis.status==='AVAILABLE'&&<p className="mt-2">Histórico largo: la política temporal {Number(data.extended.analysis.scenarios[0].policy.excessVsKeepPp)>0?'supera':Number(data.extended.analysis.scenarios[0].policy.excessVsKeepPp)<0?'queda por debajo de':'iguala'} mantener en rentabilidad acumulada dentro de esta muestra. {data.extended.analysis.testCases} casos de prueba tras entrenamiento, {data.extended.analysis.scenarios[0].policy.completedRotations} rotaciones cerradas.</p>}
   {data.extended.analysis.status==='AVAILABLE'&&<details className="mt-2"><summary className="cursor-pointer">Destinos fijos en el histórico largo (contrafactual, base)</summary><div role="region" aria-label="Destinos fijos histórico largo NAV135" tabIndex={0} className="overflow-x-auto"><table className="min-w-full text-left"><thead><tr>{['Destino','Rentabilidad %','Vs mantener pp','Caída máxima %'].map(x=><th key={x} className="whitespace-nowrap p-2">{x}</th>)}</tr></thead><tbody>{data.extended.analysis.scenarios[0].fixed.map(r=><tr data-long-isin={r.isin} key={r.isin} className="border-t border-slate-700"><th scope="row" className="min-w-36 p-2">{r.isin===CORE_ORACLE_FIXED_GLOBAL_ISIN?'Salir y volver a Global':r.name}</th>{[fmt(r.returnPct),fmt(r.excessVsKeepPp),fmt(r.maxDrawdownPct)].map((x,i)=><td key={i} className="p-2">{x}</td>)}</tr>)}</tbody></table></div></details>}
   <p className="mt-2 font-semibold text-amber-200">NO ADMITIR todavía. Ampliar una muestra retrospectiva no es validación independiente ni prueba de disponibilidad histórica de estas clases. No se cambia el motor.</p>
  </>}
 </section>;
}
