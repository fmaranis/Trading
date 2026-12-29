import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {effortBandsNav123,type EffortBandPointNav123} from '../src/investment/research/coreOracleEffortBandsNav123';
import {CoreOracleEffortBandsNav123} from '../src/components/CoreOracleEffortBandsNav123';
import {runCoreOracleResearch,ORACLE_RESEARCH_FORMAT,ORACLE_MAX_EFFORT_EUR} from '../src/investment/research/coreOracleResearch';
let n=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);n++};
const make=(values:number[],switches=values.map((_,i)=>i)):EffortBandPointNav123[]=>values.map((v,i)=>({budget:i,switches:switches[i],finalEur:(v/100).toFixed(2),cashCalendarDays:switches[i]*2}));
const max=ORACLE_MAX_EFFORT_EUR;
function oracle(points:EffortBandPointNav123[],e:number){return [...points].sort((a,b)=>(Math.round(Number(b.finalEur)*100)-e*100*b.switches)-(Math.round(Number(a.finalEur)*100)-e*100*a.switches)||a.switches-b.switches||a.budget-b.budget)[0].budget;}
function brute(points:EffortBandPointNav123[]){
 const bands=effortBandsNav123(points);let i=0;
 for(let e=0;e<=max;e++){while(e>bands[i].maxEffortEur)i++;eq(bands[i].budget,oracle(points,e));}
 eq(bands[0].minEffortEur,0);eq(bands.at(-1)!.maxEffortEur,max);return bands;
}
let b=brute(make([1000000,1000100]));eq(b.map(x=>[x.minEffortEur,x.maxEffortEur,x.budget]),[[0,0,1],[1,max,0]]);
b=brute(make([1000000,1000001]));eq(b.map(x=>[x.minEffortEur,x.maxEffortEur,x.budget]),[[0,0,1],[1,max,0]]);
b=brute(make([1000000,1010000,1040000]));eq(b.map(x=>[x.minEffortEur,x.maxEffortEur,x.budget]),[[0,199,2],[200,max,0]]);
b=brute(make([1000000,1000000,1000000], [0,0,0]));eq(b.length,1);eq(b[0].budget,0);
b=brute(make([1000000,2000000]));eq(b.map(x=>[x.minEffortEur,x.maxEffortEur,x.budget]),[[0,9999,1],[10000,max,0]]);
b=brute(make([1000000,2000001]));eq(b.length,1);eq(b[0].budget,1);
b=brute(make([1000001,1000000]));eq(b[0].budget,0);
let seed=1234567;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed};
for(let i=0;i<36;i++){const len=1+rand()%21;const vals=[1000000];for(let j=1;j<len;j++)vals.push(vals[j-1]+rand()%250000);brute(make(vals,vals.map((_,j)=>rand()%(j+1))));}
const data={format:ORACLE_RESEARCH_FORMAT,series:['IE0031786696','IE0032126645','IE00B03HD191'].map((isin,j)=>({isin,currency:'EUR' as const,sourceLabel:'synthetic',sourceSha256:String(j+1).repeat(64),observations:[100,100+j*10,120-j*10,110+j*20,145-j*10,150+j*5].map((v,i)=>({date:'2025-01-0'+(i+2),nav:String(v)}))}))};
const req={start:'2025-01-02',end:'2025-01-07',asOf:'2025-01-07',capitalEur:'10000',scenario:{minimumHold:1,delay:0,maxSwitches:4,costBps:10}};
for(const unit of [undefined,'CALENDAR_DAYS'] as const){
 const baseline=runCoreOracleResearch(data,{...req,scenario:{...req.scenario,timingUnit:unit}});const bands=brute(baseline.frontier);
 for(const band of bands)for(const e of new Set([band.minEffortEur,band.maxEffortEur,Math.floor((band.minEffortEur+band.maxEffortEur)/2)])){
  const r=runCoreOracleResearch(data,{...req,scenario:{...req.scenario,timingUnit:unit},effortEurPerSwitch:e});eq(r.frontier,baseline.frontier);eq(r.effortTradeoff.budget,band.budget);eq(r.effortTradeoff.switches,band.switches);
  const html=renderToStaticMarkup(<CoreOracleEffortBandsNav123 frontier={r.frontier} effort={e} budget={r.effortTradeoff.budget}/>);eq(html.includes('Umbrales de esfuerzo por cambio'),true);eq((html.match(/· seleccionado/g)||[]).length,1);
 }
}
for(const points of [[],[{budget:1,switches:0,finalEur:'1.00',cashCalendarDays:0}],[{budget:0,switches:1,finalEur:'1.00',cashCalendarDays:0}],[{budget:0,switches:0,finalEur:'1.0',cashCalendarDays:0}],[{budget:0,switches:0,finalEur:'NaN',cashCalendarDays:0}]]){assert.throws(()=>effortBandsNav123(points),/inválida/);n++}
const html=renderToStaticMarkup(<CoreOracleEffortBandsNav123 frontier={make([1000000,1010000,1040000])} effort={200} budget={2}/>);eq(html.includes('N/D'),true);
console.log('NAV123',n,'checks PASS; exhaustive integer effort levels, skipped nonadjacent budgets, exact ties, actual worker route parity and SSR');
