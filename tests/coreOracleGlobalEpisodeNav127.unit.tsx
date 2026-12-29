import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {runCoreOracleResearch,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleGlobalEpisodeNav127} from '../src/components/CoreOracleGlobalEpisodeNav127';
const global='IE00B03HD191',other='IE00B5456744',third='IE0032126645';
const dates=Array.from({length:75},(_,i)=>new Date(Date.UTC(2025,0,1+i*2)).toISOString().slice(0,10));
const base=[100,120,120,100,60,60];
const g=[...base,...Array.from({length:69},(_,i)=>61+i)];
const a=[100,100,100,100,80,80,...Array.from({length:69},(_,i)=>81+i)];
const b=[100,100,100,50,20,20,...Array.from({length:69},(_,i)=>25+i*2)];
const input=(series:{isin:string;nav:number[]}[],n=75)=>({format:ORACLE_RESEARCH_FORMAT,series:series.map((s,k)=>({isin:s.isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:s.nav.slice(0,n).map((nav,i)=>({date:dates[i],nav:String(nav)}))}))});
const req=(n:number,capitalEur='1000')=>({start:dates[0],end:dates[n-1],asOf:dates.at(-1)!,capitalEur,scenario:{minimumHold:2,delay:0,maxSwitches:0,costBps:0}});
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
for(const n of [5,6,9,10,24,25,64,65,75])for(const cap of ['0.01','1000','10000000000.12']){
 const r=runCoreOracleResearch(input([{isin:global,nav:g},{isin:other,nav:a},{isin:third,nav:b}],n),req(n,cap));
 const ep=r.globalEpisodeNav127;eq(ep.status,'AVAILABLE');if(ep.status!=='AVAILABLE')throw Error('missing');
 eq(ep.peak,dates[2]);eq(ep.trough,dates[4]);eq(ep.bestDuringDecline,[other]);eq(ep.rows.length,3);
 const series=new Map([[global,g],[other,a],[third,b]]);
 for(const row of ep.rows){
  const v=series.get(row.isin)!;const ret=(end:number,start:number)=>100*(v[end]/v[start]-1);
  const approx=(x:string,y:number)=>{assert.ok(Math.abs(Number(x)-y)<1e-7,x+' != '+y);checks++};
  approx(row.episodeReturnPct,ret(4,2));approx(row.differenceVsGlobalPp,ret(4,2)+50);
  let min=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)min=Math.min(min,ret(j,i));approx(row.ownMaxDrawdownPct,min);
  for(const [k,h] of [5,20,60].entries()){
   eq(ep.horizons[k].date,dates[4+h]&&4+h<n?dates[4+h]:null);
   if(4+h>=n){eq(row.rebounds[k],null);eq(ep.bestRebounds[k],null);}else{
    approx(row.rebounds[k]!.fromTroughPct,ret(4+h,4));approx(row.rebounds[k]!.fromPeakPct,ret(4+h,2));
    const max=Math.max(...[g,a,b].map(x=>x[4+h]/x[4]));eq(ep.bestRebounds[k],[...series.keys()].filter(k=>series.get(k)![4+h]/series.get(k)![4]===max).sort());
   }
  }
 }
 const html=renderToStaticMarkup(<CoreOracleGlobalEpisodeNav127 episode={ep}/>);eq(html.includes('Rebote = variación desde el valle'),true);
 eq(html.includes('no recomendación ni señal'),true);
}
const missing=runCoreOracleResearch(input([{isin:other,nav:a},{isin:third,nav:b}]),req(75)).globalEpisodeNav127;eq(missing.status,'MISSING_GLOBAL_CSV');eq(renderToStaticMarkup(<CoreOracleGlobalEpisodeNav127 episode={missing}/>).includes('N/D: falta'),true);
const flat=runCoreOracleResearch(input([{isin:global,nav:dates.map(()=>1)},{isin:third,nav:b}]),req(75)).globalEpisodeNav127;eq(flat.status,'NO_GLOBAL_DRAWDOWN');
const tied=runCoreOracleResearch(input([{isin:global,nav:g},{isin:other,nav:g},{isin:third,nav:g}]),req(75)).globalEpisodeNav127;
if(tied.status!=='AVAILABLE')throw Error();eq(tied.bestDuringDecline,[global,third,other].sort());eq(tied.bestRebounds[0],[global,third,other].sort());
const full=runCoreOracleResearch(input([{isin:global,nav:g},{isin:other,nav:a},{isin:third,nav:b}]),req(75)).globalEpisodeNav127;
if(full.status!=='AVAILABLE')throw Error();eq(full.bestRebounds[0],[third]);assert.ok(Number(full.rows.find(r=>r.isin===third)!.rebounds[0]!.fromPeakPct)<0);checks++;
console.log('NAV127',checks,'independent return, drawdown, tie, horizon and UI checks PASS');
