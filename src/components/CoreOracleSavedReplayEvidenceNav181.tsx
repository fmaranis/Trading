import React from 'react';
import {CoreStudyComparisonNav249} from './CoreStudyComparisonNav249';

/** Published simulated-account replay aggregates NAV139/141; no imported/current portfolio. */
export function CoreOracleSavedReplayEvidenceNav181(){
 const comparators=[
  ['Solo Global · benchmark','11.534,51 €','+15,35 %','−16,90 %'],
  ['Solo ESG · valoración implícita','10.765,30 €','+7,65 %','−20,38 %'],
  ['Mantener posiciones iniciales','10.554,17 €','+5,54 %','N/D'],
  ['Motor Custodia','10.509,33 €','+5,09 %','−18,89 %'],
 ];
 return <section aria-label="Contraste económico del replay archivado 2021–2022" className="mt-3 rounded-xl border border-cyan-500/30 bg-slate-950/60 p-3 text-xs text-slate-300">
   <h4 className="text-sm font-bold text-white">¿Qué ocurrió con el motor en la prueba anterior?</h4>
   <p className="mt-1">Replay archivado el 24/12/2026, del 01/01/2021 al 30/12/2022, capital inicial hipotético 10.000 € y primera ejecución 04/01/2021. No es tu cartera real, ni el histórico de ocho fondos de arriba, ni una prueba nueva.</p>
   <div className="mt-2 grid gap-2 sm:grid-cols-2">
    <div className="rounded-lg border border-slate-700 p-2"><p className="text-slate-400">Motor respecto a mantener Global</p><p className="text-base font-bold text-amber-200">−1.025,18 €</p></div>
    <div className="rounded-lg border border-slate-700 p-2"><p className="text-slate-400">Motor respecto a mantener las posiciones iniciales</p><p className="text-base font-bold text-amber-200">−44,84 €</p></div>
   </div>
   <p className="mt-2">La diferencia entre mantener la selección inicial y Global ya era grande; la diferencia adicional entre el motor y mantener las posiciones iniciales es mucho menor. Es una comparación descriptiva, no una atribución causal de cada decisión.</p>
   <details className="mt-2"><summary className="cursor-pointer font-semibold text-slate-100">Ver comparadores y decisiones observadas</summary>
    <div role="region" aria-label="Cuatro comparadores del replay archivado" tabIndex={0} className="mt-2 overflow-x-auto"><table className="w-full text-left"><thead><tr>{['Comparador','Valor final','Retorno','Caída máxima'].map(h=><th key={h} className="whitespace-nowrap p-2">{h}</th>)}</tr></thead><tbody>
    {comparators.map(([name,capital,ret,dd])=><tr key={name} className="border-t border-slate-700"><th scope="row" className="min-w-32 p-2">{name}</th><td className="whitespace-nowrap p-2">{capital}</td><td className="whitespace-nowrap p-2">{ret}</td><td className="whitespace-nowrap p-2">{dd}</td></tr>)}</tbody></table></div>
    <p className="mt-2">La curva de solo ESG se reconstruye únicamente de las marcas y unidades archivadas: no es un VL verificable del proveedor ni una contratación real. Global IE00B03HD191 es el comparador reportado.</p>
    <ul className="mt-2 list-disc space-y-2 pl-4">
     <li>Reducción de emergentes el 04/07/2022: evitó 23,47 € de pérdida neta adicional hasta la salida del 02/11/2022, antes del interés del efectivo. No acredita qué habría pasado hasta fin de año.</li>
     <li>El 02/12/2022 se añadieron 779,27 € al ESG global con timing WAIT; al final valían 725,15 € (−54,12 €). No se puede atribuir esa compra a una venta concreta.</li>
     <li>No hay cotizaciones de los emergentes en la trayectoria después de su salida. No sumar estas dos cifras como una atribución causal completa ni inferir su rebote.</li>
    </ul>
    <p className="mt-2 text-slate-400">Fuentes: NAV139 y NAV141, mismo archivo completo archivado. No se repite la prueba ni se tocan el motor, la cartera o las órdenes. No hay validación fuera de muestra.</p>
   </details>
   <CoreStudyComparisonNav249/>
 </section>;
}
