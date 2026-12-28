import assert from 'node:assert/strict';
import {ORACLE_RESEARCH_FORMAT,oracleCatalogue,runCoreOracleResearch,ORACLE_LIMITS} from '../src/investment/research/coreOracleResearch';
const dates=Array.from({length:522},(_,i)=>new Date(Date.UTC(2024,0,1+i)).toISOString().slice(0,10));
let checks=0;const ck=(b:unknown)=>{assert.ok(b);checks++};
const dataset=(v:number[][])=>({format:ORACLE_RESEARCH_FORMAT,series:v.map((p,k)=>({isin:oracleCatalogue[k].isin,currency:'EUR',sourceLabel:'synthetic only',sourceSha256:String(k).repeat(64),observations:p.map((nav,i)=>({date:dates[i],nav:String(nav)}))}))});
const req=(n:number,budget:number,hold:number,delay:number,cost:number)=>({start:dates[0],end:dates[n],asOf:dates.at(-1)!,capitalEur:'10000',scenario:{minimumHold:hold,delay,maxSwitches:budget,costBps:cost}});
ck(ORACLE_LIMITS.maxSelectedIntervals===520);
const constant=dataset(Array.from({length:8},()=>Array(522).fill(100)));
const result=runCoreOracleResearch(constant,req(520,2,20,3,10));
ck(result.commonLabels===521&&result.ideal.switches===0&&result.constrained.switches===0&&result.constrained.finalEur==='10000.00');
assert.throws(()=>runCoreOracleResearch(constant,req(521,2,20,3,10)),/520 intervalos/);checks++;
assert.throws(()=>runCoreOracleResearch(constant,{...req(127,2,20,3,10),sensitivity:true}),/4 fondos/);checks++;
// Independent exhaustive enumeration with exact product fractions, no suffix
// ranking, no floating point comparisons, validates the optimized top-two
// destination exclusion and minimum-switch tie convention.
type R={n:bigint;d:bigint;k:number};const compare=(a:R,b:R)=>a.n*b.d>b.n*a.d||a.n*b.d===b.n*a.d&&a.k<b.k;
let seed=8501;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%41+80};
for(let trial=0;trial<42;trial++){
 const m=2+trial%7,N=6,v=Array.from({length:m},()=>Array.from({length:N+1},()=>trial%5===0?100:rng()));
 for(const [hold,delay,cost] of [[1,0,0],[1,1,10],[2,0,100],[2,2,10]]){
   const f=(t:number,k:number,left:number):R=>{
     let best={n:BigInt(v[k][N]),d:BigInt(v[k][t]),k:0};
     if(left)for(let u=t+hold;u+delay<N;u++)for(let j=0;j<m;j++)if(j!==k){
       const r=f(u+delay,j,left-1);
       const q={n:BigInt(v[k][u])*BigInt(10000-cost)*r.n,d:BigInt(v[k][t])*10000n*r.d,k:r.k+1};
       if(compare(q,best))best=q;
     }return best;
   };
   const actual=runCoreOracleResearch(dataset(v),req(N,2,hold,delay,cost));
   for(let b=0;b<=2;b++){
     const x=v.map((_,k)=>f(0,k,b)).reduce((a,c)=>compare(c,a)?c:a);
     const cents=(2n*1000000n*x.n+x.d)/(2n*x.d),str=cents.toString().padStart(3,'0');
     ck(actual.frontier[b].finalEur===str.slice(0,-2)+'.'+str.slice(-2));ck(actual.frontier[b].switches===x.k);
   }
 }
}
console.log('NAV85 exact exhaustive/capacity',checks,'assertions PASS; no network, orders or portfolio');
