import React from 'react';

// Read the motor's exact versioned origin markers. This is presentation only:
// do not infer authorization, selected assets, or amounts from marker text.
export function coreAllocationOrigins(reason: unknown): string[] {
  if(typeof reason!=='string')return [];
  const labels:string[]=[];
  if(reason.includes('[DYNAMIC_CORE_SELECTOR_V1:STRUCTURAL_TRANSFER]'))labels.push('Sustitución estructural del core');
  if(reason.includes('[CORE_ARCHITECTURE_V1:RETURN_TO_CORE]'))labels.push('Retorno de capital al core');
  if(reason.includes('[CORE_ARCHITECTURE_V1:CORE_TOP_UP]'))labels.push('Asignación de efectivo residual al core');
  return labels;
}

export function CoreAllocationOrigin({reason,timing}: {reason:unknown;timing?:unknown}) {
  const origins=coreAllocationOrigins(reason);
  if(!origins.length)return null;
  const hasTiming=typeof timing==='string'&&['WAIT','ENTRY_READY','ENTRY_STRONG'].includes(timing);
  const weak=typeof reason==='string'&&reason.includes('aunque no supera el filtro de salud');
  return <div aria-label="Origen estructural de asignación" className="mt-1 rounded border border-cyan-500/30 bg-slate-950/40 p-2 text-[10px] text-cyan-100">
    <b>{origins.join(' · ')}</b>
    <div>Timing táctico registrado: {hasTiming?timing:'N/D'}. Es una indicación separada; la asignación procede de la arquitectura estructural del core, no de una nueva señal táctica por sí sola.</div>
    {weak&&<div className="mt-1 font-semibold text-amber-300">El motivo registra que el sustituto no supera el filtro de salud. La selección relativa no demuestra que sea una buena entrada.</div>}
  </div>;
}
