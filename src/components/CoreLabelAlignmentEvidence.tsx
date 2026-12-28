import React from 'react';
import evidence from '../investment/research/coreLabelAlignmentEvidenceNav89.json';
export const labelAlignmentStudy=evidence;
const fmt=(n:number,digits=2)=>n.toLocaleString('es-ES',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const jp='IE0007286036',global='IE00B03HD191';
export function CoreLabelAlignmentEvidence(){
 const s=labelAlignmentStudy;
 const funds=Object.entries(s.funds) as [keyof typeof s.funds,string][];
 const calendar=Object.values(s.calendar);
 return <details className="mt-3 min-w-0 rounded-lg border border-slate-700 p-3 text-xs" aria-label="Horizontes y alineación de etiquetas NAV89">
  <summary className="cursor-pointer font-bold text-violet-200">¿Y si esperamos 5 o 20 VL? · NAV89</summary>
  <p className="mt-2 text-amber-200 font-semibold">Japón gana menos ventanas al alargar el horizonte. Global casi nunca es el ganador extremo, pero su retorno medio supera al de Japón en las tres escalas. No se acredita una regla de inversión.</p>
  <p className="mt-2">Ocho clases, 2022–24/12/2026, diez semestres. Ventanas fijas sin solapamiento, desde la primera etiqueta común de cada semestre; sin cruzarlos. Muestra ya consumida, no validación fuera de muestra.</p>
  <div className="mt-2 overflow-x-auto" role="region" aria-label="Comparación de horizontes NAV89" tabIndex={0}><table className="w-full text-left"><thead><tr>{['VL / ventanas','Japón ganador','Global ganador','Japón − Global (pb/ventana)','Rango medio (pb/etiqueta)'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>
  {s.horizons.map(h=><tr key={h.labels} className="border-t border-slate-700"><th scope="row" className="p-1">{h.labels} / {h.n}<span className="block font-normal text-slate-400">{h.calendarDays[0]}–{h.calendarDays[2]} días naturales</span></th><td className="p-1">{h.wins[jp]} · {fmt(h.wins[jp]*100/h.n)} %</td><td className="p-1">{h.wins[global]}</td><td className="p-1">{fmt(h.meanBpPerInterval[jp]-h.meanBpPerInterval[global],3)}</td><td className="p-1">{fmt(h.meanSpreadBpPerCommonLabel,3)}</td></tr>)}
  </tbody></table></div>
  <p className="mt-2">El rango es la diferencia media entre mejor y peor fondo dividida por el número de etiquetas de la ventana. No es rentabilidad capturable, ni rendimiento compuesto. Las tres escalas no son muestras independientes; no se incluyen costes, traspasos ni fiscalidad.</p>
  <details className="mt-2"><summary className="cursor-pointer">Ganadores de los ocho fondos por horizonte</summary><div className="overflow-x-auto mt-2"><table className="w-full text-left" aria-label="Ganadores por horizonte de los ocho fondos"><thead><tr><th>Fondo</th>{s.horizons.map(h=><th key={h.labels} className="p-1">{h.labels} VL ({h.n})</th>)}</tr></thead><tbody>{funds.map(([id,name])=><tr key={id} className="border-t border-slate-700"><th scope="row" className="p-1">{name}</th>{s.horizons.map(h=><td key={h.labels} className="p-1">{h.wins[id]}</td>)}</tr>)}</tbody></table></div></details>
  <p className="mt-3 font-semibold">¿Se está comparando el mismo momento?</p>
  <p className="mt-1">En {fmt(calendar.reduce((a,b)=>a+b.n,0),0)} pares fondo-intervalo comunes, {calendar.reduce((a,b)=>a+b.interveningLabels,0)} etiquetas propias intermedias. Las fechas coinciden, pero no conocemos horas de valoración o de publicación ni qué VL podía conocer el inversor antes de contratar.</p>
  <div role="region" aria-label="Correlación por etiqueta NAV89" tabIndex={0} className="mt-2 overflow-x-auto"><table className="w-full text-left"><thead><tr>{['Japón vs','Anterior (-1)','Misma (0)','Siguiente (+1)'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{s.correlations.map(r=><tr key={r.pair} className="border-t border-slate-700"><th scope="row" className="p-1">{r.right}</th>{(['-1','0','1'] as const).map(l=><td key={l} className="p-1">{fmt(r.lags[l],4)}</td>)}</tr>)}</tbody></table></div>
  <p className="mt-2">Correlaciones Pearson con {fmt(s.correlations[0].anchors,0)} anclas idénticas. −1 compara Japón de la etiqueta t con el otro fondo de la etiqueta anterior; +1 usa la siguiente sólo como diagnóstico retrospectivo. No es una señal disponible ni una razón para desplazar precios. No se atribuye el resultado al huso horario sin evidencia de la hora real. Los tres pares mostrados corresponden a Japón; el estudio completo incluye 28 pares fijos.</p>
  <p className="mt-2">Informe histórico fijo, independiente de los CSV y fechas de la simulación. <a className="underline" href="https://github.com/fmaranis/Trading/blob/f1efa1655360f59ff326c95975300708b096c514/docs/CORE_LABEL_ALIGNMENT_NAV89.md" target="_blank" rel="noreferrer">Metodología NAV89 y 17.146 verificaciones independientes</a>.</p>
 </details>;
}
