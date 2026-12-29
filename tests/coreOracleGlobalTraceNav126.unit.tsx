import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {runCoreOracleResearch,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {buildCoreOracleChart} from '../src/investment/research/coreOracleChart';
import {CoreOraclePathChart} from '../src/components/CoreOraclePathChart';
const global='IE00B03HD191',other='IE00B5456744',third='IE0032126645';
const dates=['2025-01-03','2025-01-06','2025-01-10','2025-01-13','2025-01-14','2025-01-20','2025-01-22'];
const input={format:ORACLE_RESEARCH_FORMAT,series:[{isin:global,nav:[100,105,95,90,84,82,80]},{isin:other,nav:[100,90,120,100,150,80,220]},{isin:third,nav:[100,80,130,110,160,50,180]}].map((s,k)=>({isin:s.isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:s.nav.map((nav,i)=>({date:dates[i],nav:String(nav)}))}))};
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
for(const timingUnit of ['COMMON_INTERVALS','CALENDAR_DAYS'] as const)for(const capitalEur of ['0.01','1000','10000000000.12'])for(const costBps of [0,77,1000])for(const effortEurPerSwitch of [0,10000]){
 const req={start:dates[0],end:dates.at(-1)!,asOf:'2025-02-01',capitalEur,scenario:{minimumHold:1,delay:1,maxSwitches:3,costBps,timingUnit},effortEurPerSwitch};
 const r=runCoreOracleResearch(input,req),before=JSON.stringify(r),full=buildCoreOracleChart(r)!,focused=buildCoreOracleChart(r,320,310,'focused')!;
 const [w,f='']=capitalEur.split('.'),initial=BigInt(w+f.padEnd(2,'0'));
 const round=(nav:number)=>{const n=(2n*initial*BigInt(nav)+100n)/200n;const s=n.toString().padStart(3,'0');return s.slice(0,-2)+'.'+s.slice(-2);};
 const expected=input.series[0].observations.map((x,k)=>({date:x.date,capitalEur:round(Number(x.nav))}));
 // Independent cents ratio on original declared NAVs.
 eq(r.fixedGlobalTraceNav126?.rows,expected);
 eq(full.globalStatus,'AVAILABLE_DECLARED_VL');eq(full.points.map(x=>x.key),['ideal','capital','effort','hold','global']);eq(focused.points.map(x=>x.key),['capital','effort','global']);
 eq(full.readouts.find(x=>x.key==='global')?.exactValues,expected.map(x=>x.capitalEur));eq(focused.readouts,full.readouts);eq(JSON.stringify(r),before);
 eq(full.bands.map(b=>b.cash.length),focused.bands.map(b=>b.cash.length));
 const missing=runCoreOracleResearch({...input,series:input.series.filter(x=>x.isin!==global)},req),m=buildCoreOracleChart(missing,320,310,'focused')!;
 eq(m.globalStatus,'MISSING_GLOBAL_CSV');eq(m.points.map(x=>x.key),['capital','effort','hold']);eq(m.readouts.some(x=>x.key==='global'),false);
 for(const mutate of [(a:typeof r)=>{a.fixedGlobalTraceNav126!.isin=other},a=>{a.fixedGlobalTraceNav126!.rows.pop()},a=>{a.fixedGlobalTraceNav126!.rows[2].date='2025-01-11'},a=>{a.fixedGlobalTraceNav126!.rows[0].capitalEur='1.01'},a=>{a.fixedGlobalTraceNav126!.rows.at(-1)!.capitalEur='1.00'},a=>{a.fixedGlobalTraceNav126!.rows[1].capitalEur='not money'},a=>{a.fixedGlobalTraceNav126=null}]){
   const bad=structuredClone(r);mutate(bad);const c=buildCoreOracleChart(bad)!;eq(c.globalStatus,'INCONSISTENT_GLOBAL');eq(c.points.some(x=>x.key==='global'),false);
 }
 const html=renderToStaticMarkup(<CoreOraclePathChart result={r}/>);eq(html.includes('Capital exacto mostrado por fecha VL común'),true);eq(html.includes('Mantener Global fijo'),true);
 eq(renderToStaticMarkup(<CoreOraclePathChart result={missing}/>).includes('Global fijo N/D'),true);
}
console.log('NAV126',checks,'checks PASS; exact Global balances, same label path, focused/full scales, missing and corrupt evidence, exact table');
