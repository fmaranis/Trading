import React from 'react';
import evidence from './coreAccountingNav70.json';

const signed=(x:number,unit:string)=> (x>0?'+':'')+x.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+unit;
const labels:Record<string,string>={CORE_REFERENCE:'Referencia global',POSITIVE_WHILE_CORE_NEGATIVE:'Subió',LESS_LOSS:'Cayó menos',MORE_LOSS:'Cayó más'};
export function CoreAccountingEvidence(){
 const counts=(status:string)=>evidence.rows.filter(r=>r.status===status).length;
 return <details className="mt-3 rounded-lg border border-slate-700 p-3 text-xs text-slate-300" aria-label="Contraste contable de ocho clases core NAV70">
  <summary className="cursor-pointer font-bold">¿Qué fondos perdieron menos? · Ocho clases core en 2024 y primer semestre 2025</summary>
  <p className="mt-2 text-amber-200">Cobertura diaria archivada: {evidence.dailyCoverage} clases. Cero nuevos VL diarios. Los 24 puntos contables no rellenan los diarios ausentes ni alimentan el simulador; son un contraste fijo, independiente de los CSV y fechas elegidos.</p>
  <p className="mt-2">Entre 31/12/2024 y 30/06/2025, el global bajó: {counts('POSITIVE_WHILE_CORE_NEGATIVE')} clases subieron, {counts('LESS_LOSS')} cayeron menos y {counts('MORE_LOSS')} cayeron más. En 2024 todas subieron. No conocemos el momento de salida, reentrada o rebote desde el mínimo con estos tres cierres.</p>
  <div className="mt-2 overflow-x-auto"><table className="w-full text-left" aria-label="Variación contable por clase EUR Acc"><thead><tr>{['Clase EUR Acc / ISIN','2024 (31/12/2023–31/12/2024)','H1 2025 (31/12/2024–30/06/2025)','H1 frente a global','Resultado H1','Diario archivado'].map(h=><th key={h} scope="col" className="p-1">{h}</th>)}</tr></thead><tbody>{evidence.rows.map(r=><tr key={r.isin} className="border-t border-slate-700"><th scope="row" className="p-1">{r.label}<br/><a href={'https://fund-docs.vanguard.com/VISSemiannualreportCH.pdf#page='+r.page} target="_blank" rel="noreferrer" className="underline">{r.isin} · pág. PDF {r.page}</a></th><td className="p-1 whitespace-nowrap">{signed(r.annual,'%')}</td><td className="p-1 whitespace-nowrap">{signed(r.half,'%')}</td><td className="p-1 whitespace-nowrap">{signed(r.relative,'pp')}</td><td className="p-1">{labels[r.status]}</td><td className="p-1">{r.dailyArchive?'Sí':'No'}</td></tr>)}</tbody></table></div>
  <p className="mt-2">Fuente: informe semestral Vanguard Investment Series plc, 30/06/2025, VL contable redondeado a dos decimales. Seis coincidencias al céntimo con los diarios de Global y ESG desarrollado: cuatro fechas exactas y dos cierres contables 31/12/2023 frente a última etiqueta VL 29/12/2023. No son precios de contratación ni acreditan la disponibilidad histórica del bróker. Muestra descriptiva ya consumida, no recomendación ni estrategia futura.</p>
  <p className="mt-2"><a className="underline" href="https://github.com/fmaranis/Trading/blob/a35c4a133e895aa1947fcf1da1adfe98e1f40732/docs/CORE_ACCOUNTING_NAV_CHECKPOINTS_NAV70.md" target="_blank" rel="noreferrer">Metodología NAV70 y limitaciones</a> · Recibo <code title={evidence.resultSha256}>{evidence.resultSha256.slice(0,12)}…</code></p>
 </details>;
}
