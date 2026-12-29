import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {inspectFullCoreGlobalEpisodesNav130,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOraclePartialRotationNav136} from '../src/components/CoreOraclePartialRotationNav136';
const dates=Array.from({length:400},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
const ids=['IE00B03HD191','IE00B5456744'];
const input=(n:number,missing=false)=>({format:ORACLE_RESEARCH_FORMAT,series:(missing?['IE0032126645',ids[1]]:ids).map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:dates.slice(0,n).map((date,i)=>({date,nav:String(k===0?(i%50===1?94:100):100+i)}))}))});
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
for(const n of [2,3,7,26,29,53,80,170,400]){
 const r=inspectFullCoreGlobalEpisodesNav130(input(n),dates[n-1]),a=r.rotationAdmissionNav134,b=r.partialRotationNav136.original;
 if(a.status!=='AVAILABLE'||b.status!=='AVAILABLE')throw Error('missing');
 eq(r.partialRotationNav136.admitToMotor,false);eq(b.signals,a.signals);
 for(let i=0;i<3;i++){
  const prev=a.scenarios[i],cur=b.scenarios[i];
  eq(cur.windows,prev.windows);eq(cur.complete,prev.complete);
  for(const [old,rows] of [[prev.policy,cur.policy] as const,...prev.fixed.map((x,j)=>[x,cur.fixed[j].rows] as const)]){
   eq(rows.map(x=>x.percent),[25,50,100]);
   for(const k of ['returnPct','excessVsKeepPp','maxDrawdownPct','plannedRotations','charges','cashIntervals','completedRotations','openAtEnd'] as const)eq(rows[2][k],old[k]);
   for(const row of rows){
    assert.ok(Math.abs(Number(row.globalEndPct)+Number(row.cashEndPct)+Number(row.destinationEndPct)-100)<1e-6);
    eq(row.returnLostPerDrawdownPp===null,Number(row.drawdownAvoidedPp)<=0);eq(row.startedRotations>=row.completedRotations,true);
    if(row.startedRotations===0){eq(row.returnPct,a.keep.returnPct);eq(row.feesPerInitial100,'0.00000000');eq(row.globalEndPct,'100.00000000')}
   }
  }
 }
 if(n===80){
  // Two starts; first and second complete. Constant Global except
  // first observable dips; 25% of current (not initial) wealth at each.
  const row=b.scenarios[0].fixed.find(x=>x.isin===ids[1])!.rows[0];
  const fee=.999;const first=.75+.25*fee*fee*125/105;
  const second=.75+.25*fee*fee*175/155;
  assert.ok(Math.abs(Number(row.returnPct)-100*(first*second-1))<1e-6);
  checks++;
 }
 eq(renderToStaticMarkup(<CoreOraclePartialRotationNav136 data={r.partialRotationNav136}/>).includes('NO ADMITIR al motor'),true);
}
eq(inspectFullCoreGlobalEpisodesNav130(input(80,true),dates[79]).partialRotationNav136.original.status,'MISSING_GLOBAL_CSV');
console.log('NAV136',checks,'checks incl 100% exact parity, partial recombination, censored marks, stress and UI PASS');
