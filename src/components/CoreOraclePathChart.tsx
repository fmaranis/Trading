import React,{useEffect,useMemo,useRef,useState} from 'react';
import {buildCoreOracleChart,type CoreOracleChartMode} from '../investment/research/coreOracleChart';
import type {runCoreOracleResearch} from '../investment/research/coreOracleResearch';
const euroExact=(value:string)=>{const [w,f]=value.split('.');return /^\d+$/.test(w)&&/^\d{2}$/.test(f??'')?BigInt(w).toLocaleString('es-ES')+','+f:value;};
const axis=(n:number)=>n.toLocaleString('es-ES',{notation:Math.abs(n)>=1e7?'compact':'standard',maximumFractionDigits:0});
export function CoreOraclePathChart({result}:{result:ReturnType<typeof runCoreOracleResearch>}){
 const [mode,setMode]=useState<CoreOracleChartMode>("focused");
 const [selected,setSelected]=useState(0);
 const [chartWidth,setChartWidth]=useState(760);
 const plotRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const element=plotRef.current;if(!element)return;
  const sync=()=>{const width=Math.floor(element.getBoundingClientRect().width);if(width>0)setChartWidth(Math.max(280,Math.min(760,width)));};
  sync();
  if(typeof ResizeObserver==="undefined")return;
  const observer=new ResizeObserver(sync);observer.observe(element);return ()=>observer.disconnect();
 },[result,mode]);
 const chart=useMemo(()=>buildCoreOracleChart(result,chartWidth,310,mode),[result,mode,chartWidth]);
 if(!chart)return <p className="text-xs text-slate-400" role="status">No se puede proyectar este rango de capital con precisión gráfica; consulta la tabla exacta.</p>;
 const cursor=Math.min(selected,chart.dates.length-1);
 const withGlobal=chart.globalStatus==="AVAILABLE_DECLARED_VL";
 return <section aria-label="Gráfico retrospectivo de capital" className="mt-4 rounded-lg border border-slate-700 bg-slate-950/60 p-3">
  <h4 className="font-bold text-sm text-slate-200">Evolución del capital y tiempo en tránsito</h4>
  <p className="text-xs text-slate-400 mt-1">Las líneas unen cierres VL comunes, espaciados por días naturales (sin inventar precios intermedios). El gráfico usa los importes redondeados de las tablas; no es una simulación ejecutable.</p>
  <label className="block text-xs text-slate-300 mt-3">Escala del gráfico<select aria-label="Escala del gráfico retrospectivo" value={mode} onChange={e=>setMode(e.target.value==="all"?"all":"focused")} className="mt-1 block w-full rounded border border-slate-700 bg-slate-950 p-2 text-white"><option value="focused">Detalle: tres recorridos</option><option value="all">Completa: {withGlobal?'cinco':'cuatro'} recorridos</option></select></label>
  <p className="text-xs text-slate-400 mt-1">{mode==="focused"?"Escala lineal de máximo, esfuerzo y "+(withGlobal?"Global fijo":"mejor fondo ex post")+". El resto de recorridos queda fuera de escala, pero sus importes siguen visibles debajo.":"Escala lineal común a todos los recorridos; el ideal puede comprimir las otras líneas."}</p>
  <div ref={plotRef} className="w-full max-w-[760px] mx-auto mt-2">
  <svg role="img" aria-label={mode==="focused"?"Comparación de tres recorridos retrospectivos sin el ideal":"Comparación completa de recorridos retrospectivos"} viewBox={`0 0 ${chart.width} ${chart.height}`} className="block w-full">
   <rect x={chart.left} y={chart.top} width={chart.width-chart.left-chart.right} height={chart.height-chart.top-chart.bottom} fill="#0f172a"/>
   {chart.ticks.map((t,k)=><g key={k}><line x1={chart.left} x2={chart.width-chart.right} y1={t.y} y2={t.y} stroke="#334155"/><text x={chart.left-8} y={t.y+4} fill="#cbd5e1" textAnchor="end" fontSize="12">{axis(t.value)} €</text></g>)}
   {chart.points.map(p=><path key={p.key} data-series={p.key} d={p.path} fill="none" stroke={p.color} strokeWidth="2.8" strokeDasharray={p.dash}/>)}
   <line x1={chart.x(cursor)} x2={chart.x(cursor)} y1={chart.top} y2={chart.height-chart.bottom} stroke="#e2e8f0" strokeDasharray="3 4"/>
   {chart.labels.map(t=><text key={t.date} x={t.x} y={chart.height-48} textAnchor={t.index===0?'start':t.index===chart.dates.length-1?'end':'middle'} fill="#cbd5e1" fontSize={chart.width<500?10:12}>{t.date}</text>)}
   {chart.bands.map((b,k)=><g key={b.key}><text x={chart.left-8} y={chart.height-30+k*17} textAnchor="end" fill="#cbd5e1" fontSize="11">{k?'Esfuerzo':'Capital'}</text><rect x={chart.left} y={chart.height-39+k*17} width={chart.width-chart.left-chart.right} height={12} fill="#334155"/>{b.cash.map((r,j)=><rect key={j} data-cash={b.key} x={r.x} y={chart.height-39+k*17} width={r.width} height="12" fill="#f97316"><title>{r.from+" → "+r.to+": efectivo"}</title></rect>)}{b.fees.map((r,j)=><line key={j} data-fee={b.key} x1={r.x} x2={r.x} y1={chart.height-40+k*17} y2={chart.height-26+k*17} stroke="#fef3c7" strokeWidth="2"><title>{r.date+": coste "+r.feeEur+" €"}</title></line>)}</g>)}
  </svg></div>
  <p className="text-xs text-slate-400">Naranja: efectivo sin remuneración. Marca clara: deducción por cambio. Las dos bandas corresponden a los recorridos restringidos.</p>
  <label className="block text-xs text-slate-300 mt-2">Inspeccionar fecha VL <strong>{chart.dates[cursor]}</strong><input aria-label="Fecha del gráfico retrospectivo" type="range" min="0" max={chart.dates.length-1} step="1" value={cursor} onChange={e=>setSelected(Number(e.target.value))} className="w-full block"/></label>
  <div className="grid grid-cols-2 gap-2 text-xs mt-1" aria-live="polite">{chart.readouts.map(p=><div key={p.key} className="rounded border border-slate-700 p-2"><span className="font-semibold" style={{color:p.color}}>{p.label}{!chart.points.some(point=>point.key===p.key)?" (fuera de escala)":""}</span><strong className="block text-white" data-chart-value={p.key}>{euroExact(p.exactValues[cursor])} €</strong></div>)}</div>
  {!withGlobal&&<p role="status" className="mt-2 text-xs text-amber-200">{chart.globalStatus==='MISSING_GLOBAL_CSV'?'Global fijo N/D: no se ha importado IE00B03HD191.':'Global fijo N/D: trayectoria o cobertura incoherente.'} Se conserva el comparador ex post sin sustituir el Global.</p>}
  <details className="mt-2 text-xs text-slate-300"><summary className="cursor-pointer">Tabla de capital por fecha VL común</summary><div className="mt-2 max-h-72 overflow-auto"><table aria-label="Capital exacto mostrado por fecha VL común" className="w-full text-left"><thead><tr><th className="p-1">Fecha VL</th>{chart.readouts.map(r=><th className="p-1" key={r.key}>{r.label} (€)</th>)}</tr></thead><tbody>{chart.dates.map((date,i)=><tr key={date} className="border-t border-slate-700"><th className="p-1">{date}</th>{chart.readouts.map(r=><td className="p-1" key={r.key}>{euroExact(r.exactValues[i])}</td>)}</tr>)}</tbody></table></div></details>
 </section>;
}
