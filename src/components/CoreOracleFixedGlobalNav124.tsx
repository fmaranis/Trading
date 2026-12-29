import React from 'react';
import {fixedGlobalBenchmarkNav124} from '../investment/research/coreOracleFixedGlobalNav124';
type Props={result:Parameters<typeof fixedGlobalBenchmarkNav124>[0]};
const euro=(x:string)=>{
 const neg=x.startsWith('-'),[whole,decimal]=x.replace(/^-/,'').split('.');
 return (neg?'−':'')+BigInt(whole).toLocaleString('es-ES')+','+decimal+' €';
};
const delta=(x:string)=>(BigInt(x.replace('.',''))>0n?'+':'')+euro(x);
export function CoreOracleFixedGlobalNav124({result}:Props){
 const b=fixedGlobalBenchmarkNav124(result);
 return <section aria-label="Benchmark global fijo retrospectivo" className="mt-3 rounded-lg border border-sky-700/60 bg-slate-950/60 p-3 text-xs text-slate-300">
   <h5 className="font-semibold text-slate-200">Referencia fija: mantener Global · {b.isin}</h5>
   <p className="mt-1">Mismo capital y ventana de VL comunes ({b.start} a {b.end}). Identidad elegida de antemano, distinta del mejor fondo conocido ex post. Comparación retrospectiva con VL declarados, sin fiscalidad ni prueba de ejecución.</p>
   {b.status==='AVAILABLE_DECLARED_VL'?<>
    <div className="mt-2 text-lg font-bold text-white">{euro(b.finalEur)}</div>
    <p>Rentabilidad del Global: {Number(b.returnPct).toLocaleString('es-ES',{maximumFractionDigits:2})} %</p>
    <div className="mt-2 grid gap-2 sm:grid-cols-3">
      {([{title:'Máximo capital retrospectivo',amount:b.maximumDeltaEur},{title:'Ruta elegida por esfuerzo',amount:b.effortDeltaEur},{title:'Mejor fondo ex post',amount:b.bestExPostDeltaEur}]).map(row=><div key={row.title} className="rounded border border-slate-700 p-2"><p>{row.title}</p><p className="mt-1 font-semibold text-slate-100">{delta(row.amount)} frente a Global</p></div>)}
    </div>
    <p className="mt-2 text-slate-400">Diferencias sobre capital final mostrado a céntimos; no sobre puntuación de esfuerzo. El esfuerzo no es dinero descontado del patrimonio.</p>
   </>:<p role="status" className="mt-2 text-amber-200">{b.status==='MISSING_GLOBAL_CSV'?'N/D: no se ha importado el CSV exacto de IE00B03HD191. No se sustituye por ESG ni por otro fondo.':'N/D: cobertura o capital del Global inconsistentes.'}</p>}
 </section>;
}
