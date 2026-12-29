import React from 'react';
import {getIssuerCalendar2027,issuerCalendarIsins,ISSUER_CALENDAR_REVISION,ISSUER_CALENDAR_SOURCE,plannedCalendarSpan} from '../investment/research/coreIssuerCalendar2027';

export function CoreIssuerCalendar2027({isins,hold,delay,calendarDays=false}:{isins:readonly string[];hold:string;delay:string;calendarDays?:boolean}){
 const selection=isins.length?isins:issuerCalendarIsins;
 const calendar=getIssuerCalendar2027(selection);
 if(!calendar)return null;
 const span=(raw:string)=>/^\d+$/.test(raw)?plannedCalendarSpan(calendar.dates,Number(raw)):null;
 const fmt=(n:number)=>n.toLocaleString('es-ES');
 const row=(name:string,raw:string)=>{
  const s=span(raw);return <tr><th scope="row" className="p-1 text-left font-medium">{name}</th><td className="p-1">{/^\d+$/.test(raw)?raw:'N/D'}</td><td className="p-1">{s?`${fmt(s.min)} / ${fmt(s.median)} / ${fmt(s.max)}`:'N/D'}</td></tr>;
 };
 return <details className="mt-3 rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-xs text-slate-300">
   <summary className="cursor-pointer font-semibold text-slate-200">Calendario orientativo de la gestora · 2027</summary>
   <p className="mt-2">Del 4/1 al 31/12/2027: <strong>{calendar.common} de {calendar.weekdays}</strong> días laborables potencialmente comunes ({calendar.excluded} excluidos por festivo de al menos un fondo).</p>
   <p className="mt-1">{isins.length?`Selección de ${selection.length} ISIN de los CSV cargados.`:'Sin CSV: referencia de los ocho fondos del catálogo.'} {calendar.tMinusOne.length} requieren instrucción previa T-1 según la gestora.</p>
   <div className="mt-2 overflow-x-auto"><table className="w-full text-left" aria-label="Equivalencia orientativa de intervalos a días naturales">
     <thead><tr>{['Escenario','Intervalos','Días naturales mín / med / máx'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead>
     <tbody>{!calendarDays&&<>{row('Permanencia mínima',hold)}{row('Tiempo en tránsito',delay)}</>}{[1,3,5,8].map(n=><React.Fragment key={n}>{row('Referencia',String(n))}</React.Fragment>)}</tbody>
   </table></div>
   {calendarDays&&<p className="mt-2">El escenario seleccionado usa días naturales mínimos; esta tabla sólo conserva referencias de intervalos de VL publicados por la gestora.</p>}
   <p className="mt-2 text-amber-200">Son etiquetas potenciales según el calendario publicado, no VL efectivamente disponibles ni fechas de solicitud o liquidación. No acredita MyInvestor ni un plazo contractual de traspaso. No modifica los cálculos anteriores.</p>
   <p className="mt-1">Fuente: <a className="underline text-violet-300" href={ISSUER_CALENDAR_SOURCE} target="_blank" rel="noreferrer">Vanguard</a>, revisión {ISSUER_CALENDAR_REVISION}. Sujeto a cambios.</p>
 </details>;
}
