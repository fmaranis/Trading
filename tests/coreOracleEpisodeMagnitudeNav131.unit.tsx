import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {inspectFullCoreGlobalEpisodesNav130,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleGlobalEpisodesNav128} from '../src/components/CoreOracleGlobalEpisodesNav128';
const ids=['IE00B03HD191','IE00B5456744','IE0032126645'];
const dates=Array.from({length:250},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
function verify(g:number[],a:number[],b:number[]){
 const vals=[g,a,b],dataset={format:ORACLE_RESEARCH_FORMAT,series:ids.map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:vals[k].map((nav,i)=>({date:dates[i],nav:String(nav)}))}))};
 const d=inspectFullCoreGlobalEpisodesNav130(dataset,dates.at(-1)!).episodes;
 const groups=new Map<number,number[]>();for(let i=1;i<g.length;i++){const m=Math.max(...g.slice(0,i+1));if(g[i]===m)continue;const p=g.slice(0,i).lastIndexOf(m);groups.set(p,[...(groups.get(p)??[]),i]);}
 const all=[...groups].map(([p,ix])=>({p,t:ix.reduce((i,j)=>g[j]<g[i]?j:i)})),eligible=all.map((e,k)=>({...e,next:all[k+1]?.p??null})).filter(e=>g[e.t]*100<=g[e.p]*95);
 if(!eligible.length){eq(d.status,'NO_QUALIFYING_EPISODE');return;}
 assert.equal(d.status,'AVAILABLE');if(d.status!=='AVAILABLE')throw Error('wrong status');
 const diff=(k:number,p:number,t:number)=>100*(vals[k][t]/vals[k][p]-g[t]/g[p]);
 const compare=(result:{count:number;medianPp:string|null;worstPp:string|null;bestPp:string|null},numbers:number[])=>{
  eq(result.count,numbers.length);if(!numbers.length){eq([result.medianPp,result.worstPp,result.bestPp],[null,null,null]);return;}
  const sorted=numbers.sort((a,b)=>a-b),mid=Math.floor(sorted.length/2),median=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  for(const [actual,expected] of [[result.medianPp,median],[result.worstPp,sorted[0]],[result.bestPp,sorted.at(-1)!]] as const){assert.ok(actual!==null&&Math.abs(Number(actual)-expected)<1e-7);checks++;}
 };
 for(const row of d.rows){const k=ids.indexOf(row.isin);
  compare(row.differenceDuringNav131,eligible.map(e=>diff(k,e.p,e.t)));
  for(const h of row.horizons){const subset=eligible.filter(e=>e.t+h.intervals<g.length&&(e.next===null||e.t+h.intervals<=e.next));compare(h.differenceNav131,subset.map(e=>diff(k,e.t,e.t+h.intervals)));eq(h.differenceNav131.count,h.denominator);}
 }
 const html=renderToStaticMarkup(<CoreOracleGlobalEpisodesNav128 data={d}/>);eq(html.includes('Magnitud de resistencia y rebote NAV131'),true);eq(html.includes('Mediana'),true);
}
const g=[100,100,95,95,96,98,100,101,100,101,101,80,85,90,100,101,...Array.from({length:70},(_,i)=>102+i),171,154,160,163,164,162];
const a=g.map((_,i)=>100+(i*7)%29),b=g.map((_,i)=>100+(i*11)%41);
verify(g,a,b);verify(g,g,g);for(const n of [4,6,7,10,16,30,80,90])verify(g.slice(0,n),a.slice(0,n),b.slice(0,n));
for(let mask=0;mask<243;mask++){let m=mask;let prices=[100];for(let i=0;i<5;i++){prices.push([95,100,105][m%3]);m=Math.floor(m/3)}verify(prices,prices.map((x,i)=>x+i),prices.map((x,i)=>x-i));}
console.log('NAV131',checks,'independent magnitude distribution, medians, censoring, equal weight, UI PASS');
