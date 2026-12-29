import React,{useState} from 'react';
import {readRotationCounterfactualRows,rotationProxyHorizons,type ProxyStatus} from '../investment/decision/replayRotationCounterfactualPresentation';
import type {RotationEvidence} from '../investment/decision/replayRotationExecutionReport';
import type {ReplayCoreSelectionBinding} from '../investment/decision/replayCoreSelectionAudit';
const labels:Record<ProxyStatus,string>={OBSERVED_PROXY:'Proxy histórica disponible',NO_VALID_TRACE:'No se conserva una traza vinculada',NO_LINKED_GROUP:'Sin grupo vinculado a esta venta',SHARED_DESTINATION:'Destino compartido: sin reparto acreditado',INCOMPLETE_EXECUTION:'Rotación incompleta o no comprobada',UNSUPPORTED_FISCAL_SCOPE:'Traspaso con diferimiento: comparación no aplicable',MISSING_COMPARABLE_QUOTES:'Cotizaciones comparables insuficientes',INVALID_COSTS:'Costes no compatibles',NO_VALID_ANNOTATION:'Anotación histórica ausente o incompatible'};
const f=(n:number|null)=>n===null?'N/D':n.toLocaleString('es-ES',{maximumFractionDigits:2,minimumFractionDigits:2});
const money=(n:number)=>f(n)+' €';
export function ReplayRotationCounterfactualPanel({report,binding,evidence}:{report:unknown;binding:ReplayCoreSelectionBinding;evidence:RotationEvidence}){
 const result=readRotationCounterfactualRows(report,binding,evidence),[choice,setChoice]=useState('');
 const selected=result.rows.find(s=>s.id===choice)??result.rows[0];
 const available=result.rows.filter(s=>s.proxy).length;
 return <section aria-label="Comparación retrospectiva de rotaciones" className="mt-2 rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-xs">
  <b className="text-white">Después de vender: mantener frente a cambiar</b>
  <p className="mt-1 text-slate-400">Sólo salidas competitivas completas. Comparación histórica normalizada, no rentabilidad realizada ni recomendación. Sin atribuir efectivo a la compra.</p>
  {!result.traceValid&&<p className="text-slate-300">N/D: no se conserva una traza validada.</p>}
  {result.traceValid&&<p className="text-slate-300">{result.rows.length} salidas competitivas · {available} comparaciones disponibles · {result.rows.length-available} N/D.</p>}
  {selected&&<details className="mt-2"><summary className="cursor-pointer text-cyan-200">Comparar una salida</summary>
   <label className="mt-2 block text-slate-300">Salida <select aria-label="Salida para comparar" className="block w-full min-w-0 max-w-full rounded border border-slate-700 bg-slate-950 p-1 text-white" value={selected.id} onChange={e=>setChoice(e.target.value)}>{result.rows.map(s=><option key={s.id} value={s.id}>{s.signalDate} · {s.incumbent}</option>)}</select></label>
   <p className="mt-1 break-words text-slate-200">{selected.incumbent}{selected.challenger?' → '+selected.challenger:''} · Ejecución: {selected.executionDate??'N/D'}</p>
   {!selected.proxy?<p role="status" className="mt-1 text-amber-200">N/D: {labels[selected.status]}.</p>:<>
    <p className="mt-1 text-slate-300">Nominal {money(selected.proxy.saleGrossEur)} · comisión venta {money(selected.proxy.saleFeeEur)} · impuesto estimado {money(selected.proxy.saleTaxEur)} · comisión íntegra compra {money(selected.buyFeeEur!)}.</p>
    <p className="text-slate-400">Procedencia declarada: {selected.proxy.evidence}. Mismas fechas de cierre; cotizaciones y retornos guardados, no recalculados al importar. Sin deslizamiento, coste de salida ni fiscalidad posterior.</p>
    {selected.proxy.coreTicker&&<p className="text-slate-400 break-words">Core de referencia declarado: {selected.proxy.coreTicker}.</p>}
    <div className="mt-2 grid gap-2 sm:grid-cols-2">{rotationProxyHorizons.map(h=>{const x=selected.proxy!.horizons[h];return <div key={h} data-proxy-horizon={h} className="rounded border border-slate-700 p-2 text-slate-200">
     <b>{h==='END'?'Último cierre común':h.slice(1)+' sesiones comunes'} · {x.date??'N/D'}</b>
     <p>Mantener: {f(x.incumbentPct)}{x.incumbentPct!==null?' %':''}</p><p>Cambiar: {f(x.challengerPct)}{x.challengerPct!==null?' %':''}</p>
     <p className="font-semibold">Cambiar − mantener: {f(x.challengerVsIncumbentPp)}{x.challengerVsIncumbentPp!==null?' pp':''}</p>
     <p>Core: {f(x.corePct)}{x.corePct!==null?' %':''} · diferencia: {f(x.coreVsIncumbentPp)}{x.coreVsIncumbentPp!==null?' pp':''}</p>
    </div>})}</div>
   </>}
  </details>}
  {result.traceValid&&!selected&&<p className="mt-1 text-slate-400">No se registraron salidas competitivas completas en esta prueba.</p>}
 </section>;
}
