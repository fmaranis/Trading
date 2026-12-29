import React from 'react';
import type {runCoreOracleResearch} from '../investment/research/coreOracleResearch';
type Evidence=NonNullable<ReturnType<typeof runCoreOracleResearch>['calendarTransferEvidence']>;
export function CoreOracleCalendarGapNav120({evidence}:{evidence:Evidence}){
 const paths=[{name:'Máximo capital final',...evidence.maximum},{name:'Máxima puntuación por esfuerzo',...evidence.effort}];
 return <details open className="mt-3 rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-xs text-slate-300" aria-label="Contraste de VL de destino no comunes">
  <summary className="cursor-pointer font-semibold text-slate-200">¿Cuánto alarga el calendario común el traspaso simulado?</summary>
  <p className="mt-2 text-amber-200">Rutas retrospectivas ya elegidas. Desde la salida y el mínimo de demora, se busca el primer VL declarado del destino aunque otros fondos no tengan VL ese día. No se recalculan capital, exposición ni decisiones. Una etiqueta no acredita cuándo se publicó, ni aceptación, disponibilidad de dinero o liquidación del bróker.</p>
  {paths.map(path=><section key={path.name} className="mt-3" aria-label={'Contraste '+path.name}>
   <h4 className="font-semibold text-white">{path.name}</h4>
   <p>{path.summary.transfers?<>Traspasos: {path.summary.transfers}; {path.summary.earlier} con etiqueta anterior del destino; {path.summary.unavailable} N/D. Tiempo en tránsito del modelo: {path.summary.commonCashDays} días naturales. {path.summary.transfers>path.summary.unavailable&&<>En los comparables: {path.summary.extraCommonDays} días de diferencia por usar el calendario común ({path.summary.comparableCommonCashDays} frente a {path.summary.comparableDestinationLabelDays}).</>}</>:'Sin traspasos en esta ruta; no hay fechas que contrastar.'}</p>
   {path.rows.length>0&&<div className="mt-2 grid gap-2 sm:hidden" aria-label={path.name+' fechas en móvil'}>{path.rows.map(row=><dl key={row.exitLabel+row.destinationIsin} className="rounded border border-slate-700 p-2">
    <div className="mb-1 break-words"><dt className="text-slate-400">Origen → destino</dt><dd>{row.sourceIsin} → {row.destinationIsin}</dd></div>
    <div className="grid grid-cols-2 gap-1">{[['Salida VL',row.exitLabel],['Fecha mínima',row.minimumEntryDate],['Primer VL del destino',row.destinationFirstLabel??'N/D'],['VL común usado',row.commonEntryLabel]].map(([label,date])=><div key={label}><dt className="text-slate-400">{label}</dt><dd>{date}</dd></div>)}</div>
    <div className="mt-1"><dt className="text-slate-400">Diferencia entre etiquetas</dt><dd className="font-semibold">{row.extraCommonDays===null?'N/D: etiqueta destino no acreditada':row.extraCommonDays+' días'}</dd></div>
   </dl>)}</div>}
   {path.rows.length>0&&<div className="mt-2 hidden overflow-x-auto sm:block"><table className="w-full text-left" aria-label={path.name+' fechas de traspaso'}><thead><tr>{['Origen → destino','Salida VL','Fecha mínima','Primer VL del destino','VL común usado','Días de más (etiquetas)'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{path.rows.map(row=><tr key={row.exitLabel+row.destinationIsin} className="border-t border-slate-700">
    <td className="p-1">{row.sourceIsin} → {row.destinationIsin}</td><td className="p-1 whitespace-nowrap">{row.exitLabel}</td><td className="p-1 whitespace-nowrap">{row.minimumEntryDate}</td><td className="p-1 whitespace-nowrap">{row.destinationFirstLabel??'N/D'}</td><td className="p-1 whitespace-nowrap">{row.commonEntryLabel}</td><td className="p-1">{row.extraCommonDays===null?'N/D: etiqueta destino no acreditada':row.extraCommonDays}</td>
   </tr>)}</tbody></table></div>}
  </section>)}
 </details>;
}
