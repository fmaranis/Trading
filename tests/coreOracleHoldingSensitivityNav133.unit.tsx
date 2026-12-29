import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {inspectFullCoreGlobalEpisodesNav130,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleHoldingSensitivityNav133} from '../src/components/CoreOracleHoldingSensitivityNav133';
const ids=['IE00B03HD191','IE00B5456744','IE0032126645'];
const dates=Array.from({length:260},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const near=(a:string|null,b:number)=>{assert.ok(a!==null&&Math.abs(Number(a)-b)<1e-7,a+' != '+b);checks++};
const input=(vals:number[][])=>({format:ORACLE_RESEARCH_FORMAT,series:vals.map((a,k)=>({isin:ids[k],currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:a.map((nav,i)=>({date:dates[i],nav:String(nav)}))}))});
let differs=false,empty=false,overlap=false;
function verify(vals:number[][]){
 const g=vals[0],r=inspectFullCoreGlobalEpisodesNav130(input(vals),dates.at(-1)!);const d=r.holdingSensitivityNav133;
 const byPeak=new Map<number,number>();
 for(let i=1;i<g.length;i++){
  const m=Math.max(...g.slice(0,i+1)),p=g.slice(0,i).lastIndexOf(m);
  if(g[i]===m||g[i]*100>m*95||byPeak.has(p))continue;
  byPeak.set(p,i);
 }
 const triggers=[...byPeak.values()];
 if(!triggers.length){eq(d.status,'NO_CROSSINGS');return;}
 if(d.status!=='AVAILABLE')throw Error('wrong status');
 eq(d.signals,triggers.length);eq(d.holdIntervals,[5,10,20,40,60]);eq(d.delay,3);eq(d.observationLag,1);eq(d.costBps,10);
 const cases=d.holdIntervals.map(hold=>{
  const accepted:Array<{t:number;sale:number;entry:number;end:number}>=[];let skips=0;
  for(const t of triggers){
   if(accepted.some(e=>t<=e.end)){skips++;continue;}
   accepted.push({t,sale:t+1,entry:t+4,end:t+4+hold});
  }
  return {hold,skips,observed:accepted.filter(e=>e.end<g.length),outside:accepted.filter(e=>e.end>=g.length).length};
 });
 const common=triggers.filter(t=>cases.every(c=>c.observed.some(e=>e.t===t)));eq(d.commonSignals,common.map(t=>dates[t]));
 if(!common.length)empty=true;
 for(const [j,c] of cases.entries()){
  const s=d.scenarios[j];eq(s.hold,c.hold);eq([s.observed,s.overlap,s.outsideWindow],[c.observed.length,c.skips,c.outside]);
  eq(s.observedSignals,c.observed.map(e=>dates[e.t]));if(c.observed.length!==common.length)differs=true;if(c.skips)overlap=true;
  for(const [rows,events] of [[s.rows,c.observed],[s.commonRows,c.observed.filter(e=>common.includes(e.t))]] as const){
   for(const row of rows){
    const k=ids.indexOf(row.isin),n=events.length,nums=events.map(e=>100*(.999*vals[k][e.end]/vals[k][e.entry]-g[e.end]/g[e.sale])).sort((a,b)=>a-b);
    eq(row.relativeToKeep.count,n);
    eq(row.higherThanKeep,events.filter(e=>999n*BigInt(vals[k][e.end])*BigInt(g[e.sale])>1000n*BigInt(g[e.end])*BigInt(vals[k][e.entry])).length);
    if(!n)eq([row.relativeToKeep.medianPp,row.relativeToKeep.worstPp,row.relativeToKeep.bestPp],[null,null,null]);else{near(row.relativeToKeep.medianPp,n%2?nums[n>>1]:(nums[(n>>1)-1]+nums[n>>1])/2);near(row.relativeToKeep.worstPp,nums[0]);near(row.relativeToKeep.bestPp,nums.at(-1)!);}
   }
  }
  if(s.hold===20&&r.laggedCrossingNav132.status==='AVAILABLE'){
   const prior=r.laggedCrossingNav132.scenarios.find(x=>x.delay===3)!;
   eq(s.rows,prior.rows);eq([s.observed,s.overlap,s.outsideWindow],[prior.observed,prior.overlap,prior.outsideWindow]);
  }
 }
 const html=renderToStaticMarkup(<CoreOracleHoldingSensitivityNav133 data={d}/>);eq(html.includes('mismos cruces completos'),true);
 if(!common.length)eq(html.includes('N/D'),true);
}
const g=[100,95,90,100,95,101,93,91,...Array.from({length:40},()=>99),101,95,80,...Array.from({length:50},()=>90),105,99,...Array.from({length:65},()=>95)];
const a=g.map((_,i)=>80+i%31),b=g.map((_,i)=>120-i%33);
for(const n of [2,3,7,9,20,31,48,70,100,130,g.length])verify([g.slice(0,n),a.slice(0,n),b.slice(0,n)]);
for(let j=0;j<90;j++){const v=Array.from({length:100},(_,i)=>100+(i*(j+3)%37)-i%11);verify([v,v.map((x,i)=>x+i%5),v.map((x,i)=>x-i%7)]);}
verify([g,g,g]);eq([differs,empty,overlap],[true,true,true]);
eq(inspectFullCoreGlobalEpisodesNav130({...input([g,a,b]),series:input([g,a,b]).series.slice(1)},dates.at(-1)!).holdingSensitivityNav133.status,'MISSING_GLOBAL_CSV');
console.log('NAV133',checks,'independent first crossings, holding horizons, exact common signal intersection, baseline equivalence, empty cases and UI PASS');
