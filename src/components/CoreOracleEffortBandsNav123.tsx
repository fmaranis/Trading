import React,{useMemo} from 'react';
import {effortBandsNav123,type EffortBandPointNav123} from '../investment/research/coreOracleEffortBandsNav123';
import {ORACLE_MAX_EFFORT_EUR} from '../investment/research/coreOracleResearch';
const fmt=(n:string|number)=>Number.isFinite(Number(n))?Number(n).toLocaleString('es-ES',{maximumFractionDigits:2}):String(n);
export function CoreOracleEffortBandsNav123({frontier,effort,budget}:{frontier:readonly EffortBandPointNav123[];effort:number;budget:number}){
 const bands=useMemo(()=>{try{return effortBandsNav123(frontier)}catch{return null}},[frontier]);
 const chosen=bands?.find(b=>effort>=b.minEffortEur&&effort<=b.maxEffortEur);
 if(!bands||!chosen||chosen.budget!==budget)return <p className="mt-2 text-amber-200">N/D: no se pudo contrastar el umbral de esfuerzo con la selección existente.</p>;
 return <section aria-label="Umbrales de esfuerzo por cambio" className="mt-3 rounded-lg border border-slate-700 bg-slate-950/60 p-3">
   <h5 className="font-semibold text-slate-200">¿Cuánto tendría que costarte cambiar para que no compense?</h5>
   <p className="mt-1">Intervalos exactos de esfuerzo equivalente en euros enteros por cambio (0–{fmt(ORACLE_MAX_EFFORT_EUR)} €). Cada intervalo elige la mejor puntuación de las rutas retrospectivas ya calculadas. En igualdad se prefieren menos cambios y, después, menor presupuesto. No es una comisión ni una regla de inversión futura.</p>
   <p className="mt-2 text-violet-300">Con {fmt(effort)} €/cambio, la ruta elegida se mantiene desde {fmt(chosen.minEffortEur)} hasta {fmt(chosen.maxEffortEur)} €/cambio, ambos inclusive.</p>
   <div className="mt-2 grid gap-2 sm:grid-cols-2" aria-label="Intervalos de esfuerzo y rutas retrospectivas">
     {bands.map(b=><div key={b.minEffortEur} data-effort-band={b.minEffortEur+'-'+b.maxEffortEur} data-effort-budget={b.budget} className={'min-w-0 rounded border p-2 '+(b===chosen?'border-violet-400 bg-violet-950/40':'border-slate-700')}>
       <div className="font-semibold text-white">{fmt(b.minEffortEur)}–{fmt(b.maxEffortEur)} €/cambio {b===chosen?'· seleccionado':''}</div>
       <div>{b.switches} cambios · presupuesto {b.budget} · capital final {fmt(b.finalEur)} €</div>
       <div>{b.cashCalendarDays} días naturales en tránsito hipotético</div>
     </div>)}
   </div>
   {bands.length===1?<p className="mt-2">La misma ruta domina todo el rango estudiado. No implica que domine fuera del periodo.</p>:null}
 </section>;
}
