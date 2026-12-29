import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {runCoreOracleResearch,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleGlobalEpisodesNav128} from '../src/components/CoreOracleGlobalEpisodesNav128';
const global='IE00B03HD191',other='IE00B5456744',third='IE0032126645';
const dates=Array.from({length:160},(_,i)=>new Date(Date.UTC(2025,0,1+i*2)).toISOString().slice(0,10));
const input=(series:{isin:string;nav:number[]}[])=>({format:ORACLE_RESEARCH_FORMAT,series:series.map((s,k)=>({isin:s.isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:s.nav.map((nav,i)=>({date:dates[i],nav:String(nav)}))}))});
const req=(n:number)=>({start:dates[0],end:dates[n-1],asOf:dates.at(-1)!,capitalEur:'1000',scenario:{minimumHold:2,delay:1,maxSwitches:0,costBps:0}});
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
function verify(g:number[],a:number[],b:number[]){
 const names=[global,other,third],values=[g,a,b],d=runCoreOracleResearch(input(names.map((isin,k)=>({isin,nav:values[k]}))),req(g.length)).globalEpisodesNav128;
 // Independent enumeration: each strictly-underwater label belongs to
 // the last running maximum; maximal contiguous runs define episodes.
 const groups=new Map<number,number[]>();
 for(let i=1;i<g.length;i++){
  const h=Math.max(...g.slice(0,i+1));if(g[i]===h)continue;
  const p=g.slice(0,i).lastIndexOf(h);groups.set(p,[...(groups.get(p)??[]),i]);
 }
 const all=[...groups].map(([p,indices])=>({p,t:indices.reduce((i,j)=>g[j]<g[i]?j:i),end:indices.at(-1)!+1}));
 const qualified=all.map((e,k)=>({...e,next:all[k+1]?.p??null})).filter(e=>g[e.t]*100<=g[e.p]*95);
 if(!qualified.length){eq(d.status,'NO_QUALIFYING_EPISODE');if(d.status==='NO_QUALIFYING_EPISODE')eq(d.allEpisodes,all.length);return;}
 eq(d.status,'AVAILABLE');if(d.status!=='AVAILABLE')throw Error('missing');
 eq(d.allEpisodes,all.length);eq(d.qualifying,qualified.length);eq(d.open,qualified.filter(x=>x.end===g.length).length);
 const offsets=[5,20,60];
 const status=(e:typeof qualified[number],h:number)=>e.t+h>=g.length?'OUTSIDE_WINDOW':e.next!==null&&e.t+h>e.next?'NEXT_EPISODE_OVERLAP':'OBSERVED';
 const compare=(i:number,j:number,p:number,q:number)=>values[i][q]*values[j][p]-values[j][q]*values[i][p];
 const best=(p:number,q:number)=>names.filter((_,k)=>names.every((_,j)=>compare(k,j,p,q)>=0)).sort();
 for(const [i,e] of qualified.entries()){
  const x=d.episodes[i];eq(x.peak,dates[e.p]);eq(x.trough,dates[e.t]);eq(x.recovery,e.end===g.length?null:dates[e.end]);eq(x.nextPeak,e.next===null?null:dates[e.next]);eq(x.bestDuring,best(e.p,e.t));assert.ok(Math.abs(Number(x.globalDrawdownPct)-100*(g[e.t]/g[e.p]-1))<1e-7);checks++;
  for(const [j,h] of offsets.entries()){const st=status(e,h);eq(x.horizons[j].status,st);eq(x.horizons[j].date,st==='OUTSIDE_WINDOW'?null:dates[e.t+h]);eq(x.horizons[j].best,st==='OBSERVED'?best(e.t,e.t+h):null);}
 }
 for(const [j,h] of offsets.entries()){const c=d.coverage[j];eq(c.observed+c.outsideWindow+c.overlap,qualified.length);eq(c.observed,qualified.filter(e=>status(e,h)==='OBSERVED').length);}
 for(const r of d.rows){const k=names.indexOf(r.isin);eq(r.higherThanGlobal,qualified.filter(e=>compare(k,0,e.p,e.t)>0).length);eq(r.positive,qualified.filter(e=>values[k][e.t]>values[k][e.p]).length);eq(r.bestDuring,qualified.filter(e=>best(e.p,e.t).includes(r.isin)).length);
  for(const [j,h] of offsets.entries()){const ok=qualified.filter(e=>status(e,h)==='OBSERVED');eq(r.horizons[j].denominator,ok.length);eq(r.horizons[j].best,ok.filter(e=>best(e.t,e.t+h).includes(r.isin)).length);eq(r.horizons[j].higherThanGlobal,ok.filter(e=>compare(k,0,e.t,e.t+h)>0).length);}
 }
}
const g=[100,100,95,95,96,98,100,101,100,101,101,80,85,90,100,101,...Array.from({length:70},(_,i)=>102+i),171,154,160,163,164,162];
const a=g.map((_,i)=>100+(i*7)%29),b=g.map((_,i)=>100+(i*11)%41);
verify(g,a,b);verify(g,g,g);for(const n of [4,6,7,10,16,30,80,90])verify(g.slice(0,n),a.slice(0,n),b.slice(0,n));
for(let mask=0;mask<243;mask++){let m=mask;let prices=[100];for(let i=0;i<5;i++){prices.push([95,100,105][m%3]);m=Math.floor(m/3)}verify(prices,prices.map((x,i)=>x+i),prices.map((x,i)=>x-i));}
const missing=runCoreOracleResearch(input([{isin:other,nav:a},{isin:third,nav:b}]),req(a.length)).globalEpisodesNav128;eq(missing.status,'MISSING_GLOBAL_CSV');eq(renderToStaticMarkup(<CoreOracleGlobalEpisodesNav128 data={missing}/>).includes('N/D: falta'),true);
const real=runCoreOracleResearch(input([{isin:global,nav:g},{isin:other,nav:a},{isin:third,nav:b}]),req(g.length)).globalEpisodesNav128;eq(real.status,'AVAILABLE');const html=renderToStaticMarkup(<CoreOracleGlobalEpisodesNav128 data={real}/>);eq(html.includes('Cobertura de rebotes NAV128'),true);eq(html.includes('no señales ni recomendación'),true);
console.log('NAV128',checks,'independent episode, exact cross-product counts, censoring, tie and UI checks PASS');
