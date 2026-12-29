/** Read-only chart projection of already computed, rounded retrospective
 * balances. No interpolation of NAVs, provider access or trading logic. */
import {fixedGlobalBenchmarkNav124,CORE_ORACLE_FIXED_GLOBAL_ISIN} from './coreOracleFixedGlobalNav124';
import type { runCoreOracleResearch } from './coreOracleResearch';
type Result=ReturnType<typeof runCoreOracleResearch>;
const ms=(s:string)=>Date.parse(s+'T00:00:00Z');
const number=(s:string)=>{const n=Number(s);return Number.isFinite(n)&&n>=0?n:null;};
export const CORE_ORACLE_CHART_SERIES=[
 {key:'ideal',label:'Ideal siempre invertido',color:'#94a3b8',dash:'6 4'},
 {key:'capital',label:'Máximo capital restringido',color:'#38bdf8',dash:''},
 {key:'effort',label:'Máxima puntuación por esfuerzo',color:'#fbbf24',dash:'3 3'},
 {key:'hold',label:'Mejor fondo mantenido ex post',color:'#86efac',dash:'9 4'},
 {key:'global',label:'Mantener Global fijo · '+CORE_ORACLE_FIXED_GLOBAL_ISIN,color:'#e879f9',dash:'2 4'},
] as const;
type ChartReadout={key:(typeof CORE_ORACLE_CHART_SERIES)[number]["key"];label:string;color:string;dash:string;values:number[];exactValues:string[]};
export type CoreOracleChartMode = "focused" | "all";
export function buildCoreOracleChart(result:Result,width=760,height=310,mode:CoreOracleChartMode="all"){
 const a=result.constrainedTrace.rows,b=result.effortTrace.rows,i=result.ideal.days;
 if(!a.length||a.length!==b.length||a.length!==i.length)return null;
 const start=number(a[0].openingEur),dates=[a[0].from,...a.map(x=>x.to)],times=dates.map(ms);
 if(start===null||times.some((x,k)=>!Number.isFinite(x)||(k>0&&x<=times[k-1]))||a.some((x,k)=>x.from!==dates[k]||x.to!==b[k].to||x.from!==b[k].from||x.to!==i[k].to||x.from!==i[k].from))return null;
 const series={ideal:[start,...i.map(x=>number(x.capitalEur))],capital:[start,...a.map(x=>number(x.closingEur))],effort:[start,...b.map(x=>number(x.closingEur))],hold:[start,...a.map(x=>number(x.bestHoldEur))]};
 const all=Object.values(series).flat();
 if(all.some(v=>v===null))return null;
 const benchmark=fixedGlobalBenchmarkNav124(result),trace=result.fixedGlobalTraceNav126;
 const exactMoney=(value:unknown):value is string=>typeof value==='string'&&/^\d{1,1000}\.\d{2}$/.test(value);
 const validGlobal=benchmark.status==='AVAILABLE_DECLARED_VL'&&trace?.isin===CORE_ORACLE_FIXED_GLOBAL_ISIN&&
   Array.isArray(trace.rows)&&trace.rows.length===dates.length&&
   trace.rows.every((row,k)=>row&&row.date===dates[k]&&exactMoney(row.capitalEur)&&number(row.capitalEur)!==null)&&
   trace.rows[0].capitalEur===a[0].openingEur&&trace.rows.at(-1)!.capitalEur===benchmark.finalEur;
 const globalStatus=validGlobal?'AVAILABLE_DECLARED_VL':benchmark.status==='MISSING_GLOBAL_CSV'&&trace===null?'MISSING_GLOBAL_CSV':'INCONSISTENT_GLOBAL';
 const exactValues={ideal:[a[0].openingEur,...i.map(x=>x.capitalEur)],capital:[a[0].openingEur,...a.map(x=>x.closingEur)],effort:[a[0].openingEur,...b.map(x=>x.closingEur)],hold:[a[0].openingEur,...a.map(x=>x.bestHoldEur)],global:validGlobal?trace!.rows.map(x=>x.capitalEur):null};
 const readouts=CORE_ORACLE_CHART_SERIES.flatMap<ChartReadout>(s=>s.key==='global'?
   (validGlobal?[{...s,values:trace!.rows.map(row=>number(row.capitalEur)!),exactValues:exactValues.global!}]:[]):
   [{...s,values:series[s.key] as number[],exactValues:exactValues[s.key]}]);
 // When Global is available, make that ex-ante identity the focused
 // benchmark. Keep the retrospectively selected fund in full scale/readouts.
 const plotted=readouts.filter(s=>mode==="all"||s.key==='capital'||s.key==='effort'||s.key===(validGlobal?'global':'hold'));
 const values=plotted.flatMap(s=>s.values),low=Math.min(...values),high=Math.max(...values);
 // Scaling before subtraction avoids overflow when rounded values span huge
 // magnitudes. Chart is not the exact arithmetic source; tables remain so.
 const norm=Math.max(1,high),lo=low/norm,hi=high/norm,spread=hi-lo;
 const margin=spread===0?0.02:spread*.06,min=Math.max(0,lo-margin),max=hi+margin;
 const left=width<500?88:104,right=18,top=16,bottom=70,x=(k:number)=>left+(times[k]-times[0])/(times.at(-1)!-times[0])*(width-left-right),y=(v:number)=>top+(max-v/norm)/(max-min)*(height-top-bottom);
 const points=plotted.map(s=>({...s,path:s.values.map((v,k)=>(k?'L':'M')+x(k).toFixed(3)+' '+y(v).toFixed(3)).join(' ')}));
 const bands=[{key:'capital',rows:a},{key:'effort',rows:b}].map(s=>({key:s.key,cash:s.rows.flatMap((r,k)=>r.fundIsin===null?[{from:r.from,to:r.to,x:x(k),width:x(k+1)-x(k)}]:[]),fees:s.rows.flatMap((r,k)=>Number(r.feeEur)>0?[{date:r.from,x:x(k),feeEur:r.feeEur}]:[])}));
 const ticks=Array.from({length:5},(_,k)=>{const n=min+(max-min)*k/4;return {value:n*norm,y:top+(1-k/4)*(height-top-bottom)}});
 if(ticks.some(t=>!Number.isFinite(t.value))||points.some(p=>/NaN|Infinity/.test(p.path)))return null;
 const labels=[...new Set([0,Math.floor((dates.length-1)/2),dates.length-1])].map(k=>({date:dates[k],x:x(k),index:k}));
 return {width,height,left,right,top,bottom,dates,points,readouts,bands,ticks,labels,x,globalStatus};
}
