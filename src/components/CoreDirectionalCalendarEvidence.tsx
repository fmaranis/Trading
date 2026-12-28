import React,{useState} from 'react';
import {oracleCatalogue} from '../investment/research/coreOracleResearch';
import snapshot from './coreDirectionalCalendarNav76.json';
import {CoreFixedCalendarEvidence} from './CoreFixedCalendarEvidence';
const ids=[...new Set(snapshot.rows.map(r=>r.origin))].sort();
const label=(isin:string)=>oracleCatalogue.find(f=>f.isin===isin)?.name??isin;
const date=(v:string)=>v.split('-').reverse().join('/');
const range=(ns:number[])=>ns.map(n=>n.toLocaleString('es-ES')).join(' / ');
export function getDirectionalCalendarRows(origin:string,destination:string){
 return snapshot.rows.filter(r=>r.origin===origin&&r.destination===destination).sort((a,b)=>a.extraWeekday-b.extraWeekday);
}
export function CoreDirectionalCalendarEvidence(){
 const [origin,setOrigin]=useState('IE00B03HD191'),[destination,setDestination]=useState('IE00B5456744');
 const rows=getDirectionalCalendarRows(origin,destination);
 return <details className="mt-3 rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-xs text-slate-300" aria-label="Calendario direccional de traspasos hipotéticos">
  <summary className="cursor-pointer font-semibold text-slate-200">¿Cuánto tiempo podría quedar fuera del mercado? · Origen y destino (2027)</summary>
  <p className="mt-2 text-amber-200">Calendario orientativo de los ocho ISIN del catálogo, 260 lunes–viernes por dirección. Independiente de los CSV y del periodo de simulación. No son plazos del bróker ni fechas de ejecución reales.</p>
  <div className="mt-3 grid gap-2 sm:grid-cols-2">
   <label className="min-w-0">Fondo de origen<select aria-label="Fondo de origen del escenario de calendario" value={origin} onChange={e=>setOrigin(e.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-white">{ids.map(isin=><option key={isin} value={isin}>{label(isin)} · {isin}</option>)}</select></label>
   <label className="min-w-0">Fondo de destino<select aria-label="Fondo de destino del escenario de calendario" value={destination} onChange={e=>setDestination(e.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-white">{ids.map(isin=><option key={isin} value={isin}>{label(isin)} · {isin}</option>)}</select></label>
  </div>
  <p className="mt-2"><button type="button" className="rounded border border-slate-700 px-3 py-1 text-slate-200" onClick={()=>{setOrigin(destination);setDestination(origin);}}>Invertir dirección</button></p>
  <p className="mt-2">A: dos lunes–viernes de disponibilidad de fondos tras el VL de salida, sin demora adicional antes de solicitar destino. B: añade un lunes–viernes. Se usan cierres y T/T−1 previstos por la gestora; no se conocen festivos bancarios, aceptación ni corte efectivo.</p>
  {rows.length===2?<><div className="mt-2 overflow-x-auto"><table className="w-full text-left" aria-label="Días naturales del escenario direccional"><thead><tr>{['Escenario','Completos / censurados','Fuera del mercado mín / med / máx','Solicitud a entrada mín / med / máx'].map(h=><th key={h} scope="col" className="p-1">{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.extraWeekday} className="border-t border-slate-700"><th scope="row" className="p-1 text-left">{r.extraWeekday?'B: +1':'A: +0'}</th><td className="p-1">{r.completed} / {r.censored}</td><td className="p-1 whitespace-nowrap">{range(r.outCalendar)}</td><td className="p-1 whitespace-nowrap">{range(r.requestCalendar)}</td></tr>)}</tbody></table></div>
  <p className="mt-2">Ejemplos de mayor intervalo entre valoraciones, no órdenes:</p><ul className="mt-1 space-y-1">{rows.map(r=><li key={r.extraWeekday}>{r.extraWeekday?'B':'A'} · solicitud {date(r.example.req)}, salida {date(r.example.sale)}, entrada {date(r.example.entry)}: {r.example.outCalendar} días naturales entre VL.</li>)}</ul></>:<p className="mt-2 text-amber-200">N/D: selecciona dos ISIN distintos.</p>}
  <p className="mt-2 text-amber-200">Los casos censurados llegan al límite del calendario sin una fecha de entrada y no se usan en las medianas. No se calcula rentabilidad, fiscalidad ni señales; no modifica el camino óptimo ni decisiones.</p>
  <p className="mt-2"><a className="underline" href="https://github.com/fmaranis/Trading/blob/fdf0258adfa7350367497ab405a87b1e0e20cf94/docs/CORE_DIRECTIONAL_TRANSFER_CALENDAR_NAV76.md" target="_blank" rel="noreferrer">Metodología NAV76 y límites</a> · Recibo <code title={snapshot.sourceSha256}>{snapshot.sourceSha256.slice(0,12)}…</code></p>
  <CoreFixedCalendarEvidence origin={origin} destination={destination}/>
 </details>;
}
