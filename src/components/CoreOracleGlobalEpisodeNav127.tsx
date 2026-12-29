import React from 'react';
import type {runCoreOracleResearch} from '../investment/research/coreOracleResearch';
type Episode=ReturnType<typeof runCoreOracleResearch>['globalEpisodeNav127'];
const fmt=(x:string)=>Number(x).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:4});
export function CoreOracleGlobalEpisodeNav127({episode}:{episode:Episode}){
 return <section aria-label="Fondos durante la caída del Global y su rebote" className="mt-3 min-w-0 rounded-lg border border-sky-700/60 bg-slate-950/60 p-3 text-xs text-slate-300">
   <h5 className="font-semibold text-slate-200">Qué fondos resistieron y cuáles rebotaron</h5>
   {episode.status!=='AVAILABLE'?<p className="mt-2 text-amber-200">N/D: {episode.status==='MISSING_GLOBAL_CSV'?'falta el CSV exacto del Global fijo.':'el Global fijo no tiene una caída observada en esta ventana.'}</p>:<>
    <p className="mt-2">Mayor caída del Global fijo: <strong>{episode.peak} → {episode.trough}</strong>. Todos los fondos se comparan entre esas mismas fechas VL, no entre sus propios máximos y mínimos.</p>
    <p className="mt-2 text-sky-200">Mayor retorno durante la caída (o menor pérdida): {episode.bestDuringDecline.join(', ')}.</p>
    <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparación histórica por fondo">
      <table className="min-w-full text-left"><thead><tr>{['Fondo / ISIN','Retorno caída (%)','vs Global (pp)','DD propia (%)',...episode.horizons.map(h=>'+ '+h.intervals+' VL'+(h.date?' · '+h.date:' · N/D'))].map(h=><th key={h} className="p-2 whitespace-nowrap">{h}</th>)}</tr></thead>
      <tbody>{episode.rows.map(r=><tr key={r.isin} data-episode-isin={r.isin} className="border-t border-slate-700">
       <th scope="row" className="p-2 min-w-36"><span className="block font-medium">{r.name}</span><span className="text-slate-400">{r.isin}</span></th>
       <td className={'p-2 whitespace-nowrap '+(episode.bestDuringDecline.includes(r.isin)?'text-sky-200 font-semibold':'')}>{fmt(r.episodeReturnPct)}</td>
       <td className="p-2 whitespace-nowrap">{fmt(r.differenceVsGlobalPp)}</td><td className="p-2 whitespace-nowrap">{fmt(r.ownMaxDrawdownPct)}</td>
       {r.rebounds.map((b,k)=><td key={k} className="p-2 whitespace-nowrap">{b?<><span className={'block '+(episode.bestRebounds[k]?.includes(r.isin)?'text-sky-200 font-semibold':'')}>Rebote {fmt(b.fromTroughPct)} %</span><span className="block text-slate-400">Desde pico {fmt(b.fromPeakPct)} %</span></>:'N/D'}</td>)}
      </tr>)}</tbody></table>
    </div>
    <p className="mt-2">Rebote = variación desde el valle del Global; desde pico = variación acumulada desde el pico del Global. DD propia = caída máxima de cada fondo en toda la ventana. Azul: empate exacto o mayor retorno; N/D si faltan VL comunes posteriores.</p>
    <p className="mt-1 text-slate-400">Sólo CSV declarados y fechas observadas comunes; sin rellenar huecos, sin inferir publicación ni ejecución. Resultado retrospectivo, no recomendación ni señal.</p>
   </>}
 </section>;
}
