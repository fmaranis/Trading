import React from 'react';
import evidence from './coreEconomicGapNav64.json';
const pct=(x:number)=>x.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' %';
const n=(x:number)=>x.toLocaleString('es-ES');
export function CoreEconomicGapEvidence(){
 const g=evidence.rows.find(x=>x.id==='global')!,e=evidence.rows.find(x=>x.id==='ESG')!,m=evidence.rows.find(x=>x.id==='momentum5_lag2')!,o=evidence.rows.find(x=>x.id==='oracle')!;
 return <details className="mt-3 rounded-lg border border-slate-700 p-3 text-xs text-slate-300" aria-label="Rentabilidad frente a aciertos y cambios NAV64">
  <summary className="cursor-pointer font-bold">¿Compensa acertar y cambiar más? · Capital histórico y coste hipotético</summary>
  <p className="mt-2 text-amber-200">No es una estrategia ejecutable ni una recomendación. Muestra ya consumida; no acredita una señal futura. Sin demoras reales, fiscalidad ni hora de publicación del VL.</p>
  <p className="mt-2">{n(evidence.n)} intervalos VL comunes ({evidence.first} a {evidence.last}) · cobertura {evidence.coverage} clases core: IE00B03HD191 e IE00B5456744. Operabilidad histórica del bróker no acreditada.</p>
  <p className="mt-2">ESG acierta más que Global ({pct(e.accuracy)} frente a {pct(g.accuracy)}), pero obtiene menos rentabilidad compuesta de etiquetas ({pct(e.gross)} frente a {pct(g.gross)}). Momentum 5 VL con retardo 2 alcanza {pct(m.accuracy)} de aciertos, {pct(m.gross)} bruto y {n(m.switches)} cambios.</p>
  <p className="mt-2">Con una fricción hipotética de 10 pb (0,10 %) por cambio, no una tarifa del bróker, las doce reglas quedan por debajo de mantener Global. Incluso el oráculo diario imposible, con {n(o.switches)} cambios, baja de {pct(o.gross)} bruto a {pct(o.cost)}. No elegir una regla retrospectivamente.</p>
  <div className="mt-2 overflow-x-auto"><table className="w-full text-left" aria-label="Rentabilidad histórica hipotética por método"><thead><tr>{['Regla descriptiva','Aciertos','Rentabilidad bruta de VL','Cambios','Sensibilidad 10 pb'].map(h=><th className="p-1" key={h}>{h}</th>)}</tr></thead><tbody>{evidence.rows.map(r=><tr key={r.id} className="border-t border-slate-700"><th scope="row" className="p-1">{r.label}</th><td className="p-1">{pct(r.accuracy)}</td><td className="p-1">{pct(r.gross)}</td><td className="p-1">{n(r.switches)}</td><td className="p-1">{pct(r.cost)}</td></tr>)}</tbody></table></div>
  <p className="mt-2">El 5 % de intervalos de mayor ventaja relativa positiva de ESG concentra {pct(evidence.gapTop5)} de la ventaja logarítmica del oráculo sobre Global; el 10 %, {pct(evidence.gapTop10)}. No es un patrón anticipable. Informe fijo, independiente de los CSV y fechas introducidos arriba.</p>
  <p className="mt-2"><a className="underline" href="https://github.com/fmaranis/Trading/blob/1055410fc2c4cd3a9794da5bf794637686d6760f/docs/CORE_ORACLE_ECONOMIC_GAP_NAV64.md" target="_blank" rel="noreferrer">Metodología NAV64 y limitaciones</a> · Recibo <code title={evidence.resultSha256}>{evidence.resultSha256.slice(0,12)}…</code></p>
 </details>;
}
