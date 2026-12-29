import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {inspectFullCoreGlobalEpisodesNav130,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleRotationAdmissionNav134} from '../src/components/CoreOracleRotationAdmissionNav134';
const ids=['IE00B03HD191','IE00B5456744','IE0032126645'];
const dates=Array.from({length:400},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const near=(a:string,b:number)=>{assert.ok(Math.abs(Number(a)-b)<1e-7,a+' != '+b);checks++};
const input=(vals:number[][])=>({format:ORACLE_RESEARCH_FORMAT,series:vals.map((a,k)=>({isin:ids[k],currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:a.map((nav,i)=>({date:dates[i],nav:String(nav)}))}))});
function run(vals:number[][]){return inspectFullCoreGlobalEpisodesNav130(input(vals),dates.at(-1)!).rotationAdmissionNav134;}
const g=Array.from({length:300},(_,i)=>i%40===1?95:100),a=Array.from({length:300},(_,i)=>100+i*2),b=Array.from({length:300},()=>100);
const full=run([g,a,b]);if(full.status!=='AVAILABLE')throw Error('missing');
eq(full.signals,8);eq(full.gate.admitToMotor,false);eq(full.decision,'NOT_ADMITTED_RESEARCH_ONLY');eq(full.keep.maxDrawdownPct,'-5.00000000');
let partial=false,trade=false;
for(const n of [2,3,4,5,20,24,28,40,81,120,145,185,225,270,300]){
 const d=run([g.slice(0,n),a.slice(0,n),b.slice(0,n)]);if(d.status!=='AVAILABLE')continue;
 for(const x of d.decisions){
  const final=full.decisions.find(y=>y.signal===x.signal)!;
  eq(x.training,final.training);eq(x.selectedIsin,final.selectedIsin);
  if(x.complete)eq(x,final);
  else partial=true;
  if(x.selectedIsin!==null)trade=true;
 }
 for(const s of d.scenarios)for(const r of s.fixed){if(r.openAtEnd){partial=true;assert.ok(r.charges>=1);checks++;}}
 eq(d.gate.admitToMotor,false);
}
eq(partial,true);eq(trade,true);
const flat=[100,95,100,...Array.from({length:45},()=>100)];
const f=run([flat,flat.map(()=>100),flat.map(()=>100)]);if(f.status!=='AVAILABLE')throw Error('missing flat');
eq(f.decisions[0].selectedIsin,null);eq(f.scenarios[0].policy,f.keep);
for(const s of f.scenarios){
 const row=s.fixed.find(x=>x.isin===ids[1])!;near(row.returnPct,100*((1-s.costBps/10000)**2-1));eq(row.cashIntervals,2*s.delay);eq(row.charges,2);eq(row.completedRotations,1);
}
const empty=run([[100,100],[100,101],[100,100]]);eq(empty.status,'NO_CROSSINGS');
eq(inspectFullCoreGlobalEpisodesNav130({...input([g,a,b]),series:input([g,a,b]).series.slice(1)},dates.at(-1)!).rotationAdmissionNav134.status,'MISSING_GLOBAL_CSV');
eq(renderToStaticMarkup(<CoreOracleRotationAdmissionNav134 data={full}/>).includes('NO ADMITIR'),true);
console.log('NAV134',checks,'causal prefix invariance, cash/fee roundtrip, open end, no admission and UI PASS');
