import React,{useState} from 'react';
import {ReplayRotationCounterfactualPanel} from './ReplayRotationCounterfactualPanel';
import {readReplayRotationExecutionReport,type RotationEvidence} from '../investment/decision/replayRotationExecutionReport';
import type {ReplayCoreSelectionBinding} from '../investment/decision/replayCoreSelectionAudit';
import type {RotationAuditFill} from '../investment/decision/replayRotationExecutionAudit';

const preflight={NO_COMMON_BATCH:'Sin sesión común',NOT_REACHED:'Comprobación no alcanzada',BLOCKED:'Bloqueada',PASSED:'Comprobación superada'};
const outcome={NO_EXECUTION:'Sin ejecución',ALL_EXECUTED:'Todos ejecutados',PARTIAL_EXECUTION:'Ejecución parcial'};
const label={NO_SIGNAL:'Sin señal emitida',NOT_EXECUTED:'Sin ejecutar',EXECUTED:'Ejecutada'};
const eur=(n:number|null)=>n==null?'':n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});
export function ReplayRotationExecutionAuditPanel({report,binding,evidence}:{report:unknown;binding:ReplayCoreSelectionBinding;evidence:RotationEvidence}){
 const valid=readReplayRotationExecutionReport(report,binding,evidence);
 const [chosen,setChosen]=useState('');
 const rows=valid?.entries.filter(x=>x.groups.length>0)??[];
 const selected=rows.find(x=>x.decisionDate===chosen)??rows[0];
 const groups=rows.flatMap(x=>x.groups);
 const ticker=(m:RotationAuditFill)=>evidence.signals.find(s=>s.id===m.signalId&&s.assetId===m.assetId&&'ticker' in s) as {ticker?:string}|undefined;
 const member=(m:RotationAuditFill)=> <li key={m.assetId} className="break-words">{ticker(m)?.ticker??m.assetId} · {label[m.status]}{m.notionalEur==null?'':' · '+eur(m.notionalEur)}{m.executionDate?' · '+m.executionDate:''}</li>;
 return <section aria-label="Auditoría de rotaciones ejecutadas" className="rounded-xl border border-cyan-500/20 bg-slate-950/60 p-3 text-xs">
  <b className="text-white">Rotaciones: plan y ejecución</b>
  {!valid?<p className="mt-1 text-slate-400">N/D: esta prueba no conserva una traza completa y vinculada. No se deducen las rotaciones de ventas coincidentes ni del texto.</p>
   :<><p className="mt-1 text-slate-300">Revisiones: {valid.decisionCount} · Previstas: {groups.length} · Completas: {groups.filter(g=>g.execution==='ALL_EXECUTED').length} · Parciales: {groups.filter(g=>g.execution==='PARTIAL_EXECUTION').length} · Sin ejecutar: {groups.filter(g=>g.execution==='NO_EXECUTION').length}.</p>
     {selected?<details className="mt-2"><summary className="cursor-pointer text-cyan-200">Detalle por fecha</summary>
      <label className="mt-2 block text-slate-300">Fecha de decisión <select aria-label="Fecha de rotación" value={selected.decisionDate} onChange={e=>setChosen(e.target.value)} className="rounded border border-slate-700 bg-slate-900 p-1 text-white">{rows.map(r=><option key={r.decisionDate} value={r.decisionDate}>{r.decisionDate}</option>)}</select></label>
      <p className="mt-1 text-slate-400">Datos hasta {selected.decisionAsOfDate} · sesión común: {selected.commonExecutionDate??'N/D'}</p>
      {selected.groups.map(g=><div key={g.destinationAssetId} className="mt-2 rounded border border-slate-700 p-2 text-slate-200">
       <p className="font-semibold">{g.mode==='SHARED_DESTINATION'?'Destino compartido':'Un origen'} · {preflight[g.preflight]} · {outcome[g.execution]}</p>
       <p className="mt-1 font-semibold">Orígenes previstos</p><ul>{g.sources.map(member)}</ul>
       <p className="mt-1 font-semibold">Destino previsto</p><ul>{member(g.destination)}</ul>
      </div>)}
      <p className="mt-2 text-slate-400">Nominales simulados, no asignación de efectivo a cada origen ni liquidación real del broker.</p>
     </details>:<p className="mt-1 text-slate-400">Traza completa: no hubo rotaciones previstas en estas revisiones.</p>}</>}
  <ReplayRotationCounterfactualPanel report={report} binding={binding} evidence={evidence}/>
 </section>;
}
