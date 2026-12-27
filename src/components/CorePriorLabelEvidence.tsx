import React from 'react';
// Aggregate historical results only; source: docs/CORE_ORACLE_PRIOR_LABEL_RANK_NAV58.md.
const N=2930;
export const priorLabelStudy={n:N,global:1438,esg:1492,majority:{hits:1414,n:2836},rows:[
 ['Retorno anterior (1 VL)',1439,1448,1473],['Momentum 5 VL',1463,1501,1475],['Momentum 20 VL',1491,1498,1491],['Momentum 60 VL',1462,1441,1454],['Menor volatilidad 20 VL',1472,1461,1458],
] as const};
const pct=(hits:number,n=N)=>(100*hits/n).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' %';
export function CorePriorLabelEvidence(){
 const s=priorLabelStudy;
 return <details className="mt-3 rounded-lg border border-slate-700 p-3 text-xs text-slate-300" aria-label="Estudio histórico de patrones previos NAV58">
  <summary className="cursor-pointer font-bold">¿Se puede anticipar el siguiente ganador? · Estudio histórico</summary>
  <p className="mt-2 text-amber-200">No se acredita un patrón útil para anticipar el siguiente intervalo. Muestra histórica ya utilizada; no es una validación independiente ni una señal de entrada o salida.</p>
  <p className="mt-2">2015–junio 2026 · 23 semestres · {s.n.toLocaleString('es-ES')} intervalos VL comunes · cobertura 2/8 fondos core (IE00B03HD191 e IE00B5456744). Fechas reales de publicación y disponibilidad histórica del bróker no acreditadas.</p>
  <p className="mt-2">Comparadores estáticos: Global {pct(s.global)} ({s.global} aciertos); ESG {pct(s.esg)} ({s.esg} aciertos). Mayoría fijada con semestres anteriores: {pct(s.majority.hits,s.majority.n)} ({s.majority.hits}/{s.majority.n}); primer semestre sin puntuación.</p>
  <div className="mt-2 overflow-x-auto"><table className="w-full text-left" aria-label="Aciertos históricos por retardo de VL"><thead><tr>{['Indicador','Retardo 1','Retardo 2','Retardo 3'].map(h=><th className="p-1" key={h}>{h}</th>)}</tr></thead><tbody>{s.rows.map(([label,...counts])=><tr key={label} className="border-t border-slate-700"><th scope="row" className="p-1">{label}</th>{counts.map((h,i)=><td key={i} className="p-1">{pct(h)}</td>)}</tr>)}</tbody></table></div>
  <p className="mt-2">El máximo descriptivo ({pct(1501)}) añade 9 aciertos al comparador ESG. No seleccionar un indicador por su resultado retrospectivo. El retardo se mide en etiquetas VL anteriores, no en horas o plazos reales. No mide capital, costes, traspasos ni fiscalidad. Este informe fijo no cambia con los CSV o fechas introducidos arriba.</p>
  <p className="mt-2"><a className="underline" href="https://github.com/fmaranis/Trading/blob/d33f5c8e1e3e1e47c1073b7344a92ad69f340296/docs/CORE_ORACLE_PRIOR_LABEL_RANK_NAV58.md" target="_blank" rel="noreferrer">Metodología y límites del estudio NAV58</a></p>
 </details>;
}
