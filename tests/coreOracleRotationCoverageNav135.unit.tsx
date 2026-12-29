import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {inspectFullCoreGlobalEpisodesNav130,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleRotationCoverageNav135} from '../src/components/CoreOracleRotationCoverageNav135';
const ids=['IE00B03HD191','IE00B5456744','IE0032126645'];
const dates=Array.from({length:800},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const input=(starts:number[],flip=false)=>({format:ORACLE_RESEARCH_FORMAT,series:starts.map((start,k)=>({isin:ids[k],currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:dates.flatMap((date,i)=>i<start?[]:[{date,nav:String(k===0?(i%50===1?94:100):flip?1000-i:100+i+k)}])}))});
const r=inspectFullCoreGlobalEpisodesNav130(input([0,0,400]),dates.at(-1)!);const d=r.rotationCoverageNav135;
if(d.status!=='AVAILABLE')throw Error('wrong status');
eq(d.earlierLabels,400);eq(d.minimumEarlierLabels,365);eq(d.excluded.map(x=>x.isin),[ids[2]]);eq(d.retained.sort(),ids.slice(0,2).sort());
eq([d.matched.start,d.matched.end,d.matched.labels],[dates[400],dates.at(-1),400]);eq([d.extended.start,d.extended.end,d.extended.labels],[dates[0],dates.at(-1),800]);
const p=input([0,0,400]);const extended=inspectFullCoreGlobalEpisodesNav130({...p,series:p.series.slice(0,2)},dates.at(-1)!);
eq(d.extended.analysis,extended.rotationAdmissionNav134);
const matched=inspectFullCoreGlobalEpisodesNav130({...p,series:p.series.slice(0,2).map(s=>({...s,observations:s.observations.filter(o=>o.date>=dates[400])}))},dates.at(-1)!);
eq(d.matched.analysis,matched.rotationAdmissionNav134);
eq(d.admitToMotor,false);eq(d.independentHoldoutVerified,false);
const altered=inspectFullCoreGlobalEpisodesNav130(input([0,0,400],true),dates.at(-1)!).rotationCoverageNav135;
if(altered.status!=='AVAILABLE')throw Error('coverage must depend on dates');eq(altered.excluded,d.excluded);eq(altered.earlierLabels,400);
for(const starts of [[0,0,0],[0,0,364],[400,0,0],[0,400,400]]){
 const no=inspectFullCoreGlobalEpisodesNav130(input(starts),dates.at(-1)!).rotationCoverageNav135;eq(no.status,'NO_COVERAGE_EXTENSION');
}
const missing=inspectFullCoreGlobalEpisodesNav130({...p,series:p.series.slice(1)},dates.at(-1)!).rotationCoverageNav135;eq(missing.status,'MISSING_GLOBAL_CSV');
eq(renderToStaticMarkup(<CoreOracleRotationCoverageNav135 data={d} base={r.rotationAdmissionNav134} start={r.start} end={r.end} labels={r.commonLabels} funds={r.funds}/>).includes('NO ADMITIR todavía'),true);
console.log('NAV135',checks,'checks coverage-only decision, exact cohorts, parity with manual subset and UI PASS');
