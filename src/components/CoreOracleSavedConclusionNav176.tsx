import React from 'react';

/** Published aggregates from NAV134/136/137/152, not a result of the current import. */
export function CoreOracleSavedConclusionNav176(){
 const rows=[
  ['Mantener Global','+142,22 %','−20,30 %','0'],
  ['Salir y volver a Global','+121,65 %','−19,13 %','N/D'],
  ['Rotación temporal (100 %)','+140,06 %','−20,30 %','2'],
  ['Rotación temporal (25 %)','+141,68 %','−20,30 %','2'],
 ];
 return <section aria-label="Conclusiones guardadas del estudio defensivo" className="mt-3 rounded-xl border border-amber-500/40 bg-slate-950/60 p-3 text-xs text-slate-300">
   <h4 className="text-sm font-bold text-white">Estudio guardado: ¿compensa cambiar para amortiguar?</h4>
   <p className="mt-2 font-bold text-amber-200">No incorporar la rotación defensiva al motor por ahora.</p>
   <p className="mt-1">Resultados históricos del 09/06/2020 al 24/12/2026: 8 fondos, 1.689 fechas de VL comunes. Consulta sin importar archivos. No corresponden a tu cartera ni a una nueva simulación.</p>
   <div role="region" aria-label="Comparación histórica guardada" tabIndex={0} className="mt-3 overflow-x-auto"><table className="w-full text-left">
    <thead><tr>{['Hipótesis','Retorno acumulado','Caída máxima','Traspasos'].map(h=><th key={h} className="whitespace-nowrap p-2">{h}</th>)}</tr></thead>
    <tbody>{rows.map(([name,ret,dd,charges])=><tr key={name} className="border-t border-slate-700"><th scope="row" className="min-w-28 p-2">{name}</th><td className="whitespace-nowrap p-2">{ret}</td><td className="whitespace-nowrap p-2">{dd}</td><td className="p-2">{charges}</td></tr>)}</tbody>
   </table></div>
   <p className="mt-2">Cruce de −5 %, salida una fecha después, permanencia 20 VL, 3 VL en efectivo y 10 pb hipotéticos por cada tramo; sin fiscalidad ni remuneración del efectivo. Con 5/8 VL y mayores costes, la rotación completa pierde todavía más retorno frente a mantener (−10,96/−15,19 pp).</p>
   <details className="mt-2"><summary className="cursor-pointer font-semibold text-slate-100">Permanencia, diversificación y evidencia que falta</summary>
   <ul className="mt-2 list-disc space-y-2 pl-4">
    <li>En 6 cruces comparables, US500 superó a Global en 4 de 6 a 60 VL (mediana +1,88 pp; peor −2,77 pp). No demuestra una permanencia óptima ni una ventaja de ida y vuelta.</li>
    <li>En la muestra original, ninguna de las 14 mezclas iniciales 75/25 y 50/50 redujo la caída sin sacrificar retorno. El histórico ampliado (18/11/2014–24/12/2026, 7 fondos y 3.121 VL) dio dos pequeñas mejoras de caída con US500, inferiores a 0,07 pp, no repetidas en la muestra reciente.</li>
    <li>La política temporal se abstuvo en todo el histórico ampliado. En la muestra original sólo hay 4 casos de prueba tras suficientes episodios previos, de 10 mínimos de investigación.</li>
    <li>No hay una muestra independiente demostrada; faltan disponibilidad histórica y tiempos reales de publicación, traspaso y fiscalidad. No es una recomendación ni una garantía.</li>
   </ul>
   <p className="mt-2 text-slate-400">Fuentes de los agregados: NAV133, NAV134, NAV136, NAV137 y NAV152. Estudios archivados en el repositorio; no se incluyen los VL privados.</p>
   </details>
 </section>;
}
