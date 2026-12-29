/** Exact maximum drawdown of an already selected retrospective path.
 * Ratios use the original positive rational balances; no cents rounding,
 * new optimisation, interpolation, or inference about intra-label prices. */
type Balance={n:bigint;d:bigint};
export type OracleDrawdownPoint={date:string;phase:'VL'|'EXIT_FEE';balance:Balance};
type Marker={date:string;phase:OracleDrawdownPoint['phase']};
const cmp=(a:Balance,b:Balance)=>{const x=a.n*b.d-b.n*a.d;return x>0n?1:x<0n?-1:0};
const ratio=(a:Balance,b:Balance)=>({n:a.n*b.d,d:a.d*b.n});
const marker=(p:OracleDrawdownPoint):Marker=>({date:p.date,phase:p.phase});
const days=(a:string,b:string)=>(Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000;
function lossPct(r:Balance){
 const scale=100000000n,loss=r.d-r.n;
 const units=(2n*loss*100n*scale+r.d)/(2n*r.d);
 const s=units.toString().padStart(9,'0');
 return (units?'-':'')+s.slice(0,-8)+'.'+s.slice(-8);
}
export function exactOracleDrawdownNav125(points:readonly OracleDrawdownPoint[]){
 if(points.length<2||points[0].phase!=='VL'||points.at(-1)!.phase!=='VL')throw Error('NAV125_TRAYECTORIA');
 for(const [i,p] of points.entries()){
  const time=Date.parse(p.date+'T00:00:00Z');
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==p.date||p.balance.n<=0n||p.balance.d<=0n||!['VL','EXIT_FEE'].includes(p.phase))throw Error('NAV125_PUNTO');
  if(i){const prev=points[i-1];if(p.date<prev.date|| (p.date===prev.date&&(prev.phase!=='VL'||p.phase!=='EXIT_FEE'))||(p.phase==='EXIT_FEE'&&(p.date!==prev.date||cmp(p.balance,prev.balance)>=0)))throw Error('NAV125_ORDEN');}
 }
 let peak=0,worstPeak=0,trough=0,worst:Balance={n:1n,d:1n};
 for(let i=1;i<points.length;i++){
  // Latest equal high before a drawdown; first trough in ties.
  if(cmp(points[i].balance,points[peak].balance)>=0){peak=i;continue;}
  const relative=ratio(points[i].balance,points[peak].balance);
  if(cmp(relative,worst)<0){worst=relative;worstPeak=peak;trough=i;}
 }
 const maxDrawdownPct=lossPct(worst);
 if(trough===0)return {maxDrawdownPct,peak:null,trough:null,recovered:null,daysToTrough:null,daysToRecovery:null,status:'NO_DRAWDOWN' as const};
 const recovery=points.findIndex((p,i)=>i>trough&&cmp(p.balance,points[worstPeak].balance)>=0);
 return {maxDrawdownPct,peak:marker(points[worstPeak]),trough:marker(points[trough]),recovered:recovery<0?null:marker(points[recovery]),
   daysToTrough:days(points[worstPeak].date,points[trough].date),
   daysToRecovery:recovery<0?null:days(points[worstPeak].date,points[recovery].date),
   status:recovery<0?'UNRECOVERED_AT_END' as const:'RECOVERED' as const};
}
