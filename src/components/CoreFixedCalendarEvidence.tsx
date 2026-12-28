import React,{useState} from 'react';
import snapshot from './coreFixedCalendarNav78.json';
type Scope='pair'|'all8';
const delays=[1,3,5,8] as const;
type Delay=typeof delays[number];
const groups:Record<string,number[]> = snapshot.groups;
export function getFixedCalendarRows(origin:string,destination:string,scope:Scope,delay:Delay){
 return [0,1].flatMap(extra=>{
  const v=groups[[scope,extra,delay,origin,destination].join(':')];
  if(!v)return [];
  const [comparable,early,equal,late,nonCommon,min,median,max,saleNotCommon,saleCensored,directionalCensored,fixedCensored]=v;
  return [{extra,comparable,early,equal,late,nonCommon,min,median,max,saleNotCommon,saleCensored,directionalCensored,fixedCensored}];
 });
}
const num=(n:number)=>n.toLocaleString('es-ES');
export function CoreFixedCalendarEvidence({origin,destination}:{origin:string;destination:string}){
 const [scope,setScope]=useState<Scope>('pair'),[delay,setDelay]=useState<Delay>(3);
 const rows=getFixedCalendarRows(origin,destination,scope,delay);
 return <section className="mt-4 border-t border-slate-700 pt-3" aria-label="Comparación de la demora fija con el calendario">
  <h4 className="font-semibold text-slate-200">¿La demora fija de la simulación adelanta o retrasa la entrada?</h4>
  <p className="mt-2">Contraste de fechas previstas en 2027, para los mismos origen y destino de arriba y los escenarios A/B. Un intervalo fijo no equivale a un día natural. No se modifica la demora de la simulación.</p>
  <div className="mt-3 grid gap-2 sm:grid-cols-2">
   <label>Calendario común<select aria-label="Calendario común del contraste fijo" value={scope} onChange={e=>setScope(e.target.value as Scope)} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-white"><option value="pair">Solo los dos fondos</option><option value="all8">Los ocho fondos del catálogo</option></select></label>
   <label>Demora fija (intervalos comunes)<select aria-label="Demora fija del contraste" value={delay} onChange={e=>setDelay(Number(e.target.value) as Delay)} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 p-2 text-white">{delays.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
  </div>
  {rows.length===2?<div className="mt-2 grid gap-2 sm:grid-cols-2">{rows.map(r=><article key={r.extra} aria-label={r.extra?'Contraste fijo B':'Contraste fijo A'} className="rounded border border-slate-700 p-2">
   <h5 className="font-semibold">{r.extra?'B: +1':'A: +0'} · {r.comparable} de 260 comparables</h5>
   <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
    <dt>Entrada fija antes</dt><dd data-field="early">{r.early} / {r.comparable}</dd>
    <dt>La misma fecha</dt><dd data-field="equal">{r.equal} / {r.comparable}</dd>
    <dt>Entrada fija después</dt><dd data-field="late">{r.late} / {r.comparable}</dd>
    <dt>Diferencia mín / med / máx (días)</dt><dd data-field="range">{[r.min,r.median,r.max].map(num).join(' / ')}</dd>
    <dt>Entrada direccional no común</dt><dd data-field="nonCommon">{r.nonCommon}</dd>
    <dt>Salida no común</dt><dd data-field="saleNotCommon">{r.saleNotCommon}</dd>
    <dt>Salida sin fecha</dt><dd data-field="saleCensored">{r.saleCensored}</dd>
    <dt>Entrada direccional sin fecha</dt><dd data-field="directionalCensored">{r.directionalCensored}</dd>
    <dt>Entrada fija sin fecha</dt><dd data-field="fixedCensored">{r.fixedCensored}</dd>
   </dl>
  </article>)}</div>:<p className="mt-2 text-amber-200">N/D: selecciona dos ISIN distintos.</p>}
  <p className="mt-2 text-amber-200">Diferencia = fecha fija menos fecha direccional; negativo significa antes y positivo después. Solo fechas, sin VL, rentabilidad, fiscalidad ni plazos operativos acreditados. Los casos sin fecha quedan fuera del denominador comparable; las entradas direccionales no comunes se cuentan, pero no se valoran.</p>
  <p className="mt-2"><a className="underline" href="https://github.com/fmaranis/Trading/blob/0e01e3257701ca4e2d17de3248c2ec5fdd163b63/docs/CORE_FIXED_INTERVAL_CALENDAR_MISMATCH_NAV78.md" target="_blank" rel="noreferrer">Metodología NAV78 y límites</a> · Recibo <code title={snapshot.sourceSha256}>{snapshot.sourceSha256.slice(0,12)}…</code></p>
 </section>;
}
