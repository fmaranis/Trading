import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {inspectStaticCoreAllocationNav137,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
import {CoreOracleStaticAllocationNav137} from '../src/components/CoreOracleStaticAllocationNav137';
const ids=['IE00B03HD191','IE0032126645','IE00B5456744'];
const dates=Array.from({length:800},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10));
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const input=(values:number[][],starts=values.map(()=>0),useIds=ids)=>({format:ORACLE_RESEARCH_FORMAT,series:values.map((vs,k)=>({isin:useIds[k],currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:vs.flatMap((nav,i)=>i<starts[k]?[]:[{date:dates[i],nav:String(nav)}])}))});
for(let n=2;n<75;n++){
 const values=ids.map((_,k)=>Array.from({length:n},(_,i)=>100+(i*(k+3)*11+n)%91-(i%7)*4));
 const r=inspectStaticCoreAllocationNav137(input(values),dates[n-1]),a=r.original;
 if(a.status!=='AVAILABLE')throw Error('missing');
 eq(r.admitToMotor,false);eq(r.assumptions.rebalancing,false);eq(r.assumptions.subsequentTransfers,0);eq(r.extension,null);eq(a.rows.length,4);
 function markPath(m:number[]){let peak=1,dd=0;for(const z of m){peak=Math.max(peak,z);dd=Math.min(dd,100*(z/peak-1))}return [100*(m.at(-1)!-1),dd]}
 const g=values[0].map(x=>x/values[0][0]),[kr,kd]=markPath(g);
 const near=(a:string,b:number)=>{assert.ok(Math.abs(Number(a)-b)<1e-7,a+' != '+b);checks++};
 near(a.keep.returnPct,kr);near(a.keep.maxDrawdownPct,kd);
 for(const row of a.rows){
  const k=ids.indexOf(row.isin),w=row.initialOtherPct/100,v=values[k].map(x=>x/values[k][0]);
  const [ret,dd]=markPath(g.map((z,j)=>(1-w)*z+w*v[j]));
  near(row.returnPct,ret);near(row.excessVsKeepPp,ret-kr);near(row.maxDrawdownPct,dd);near(row.drawdownAvoidedPp,dd-kd);
  near(row.finalOtherPct,100*w*v.at(-1)!/(1+ret/100));
  if(dd-kd>1e-9)near(row.returnLostPerDrawdownPp!,(kr-ret)/(dd-kd));
  else if(Math.abs(dd-kd)>1e-9)eq(row.returnLostPerDrawdownPp,null);
 }
}
const fixed=inspectStaticCoreAllocationNav137(input([[100,50,100],[100,100,200]]),dates[2]).original;
if(fixed.status!=='AVAILABLE')throw Error('expected available');
eq(fixed.keep.maxDrawdownPct,'-50.00000000');
eq(fixed.rows.map(x=>[x.initialOtherPct,x.returnPct,x.maxDrawdownPct,x.finalOtherPct,x.returnLostPerDrawdownPp]),[[25,'25.00000000','-37.50000000','40.00000000','-2.00000000'],[50,'50.00000000','-25.00000000','66.66666667','-2.00000000']]);
const flat=inspectStaticCoreAllocationNav137(input([[100,100],[100,100]]),dates[1]).original;
if(flat.status!=='AVAILABLE')throw Error('expected available');
eq(flat.rows.map(x=>[x.returnPct,x.maxDrawdownPct,x.returnLostPerDrawdownPp,x.tradeoff]),[['0.00000000','0.00000000',null,'NO_DD_IMPROVEMENT'],['0.00000000','0.00000000',null,'NO_DD_IMPROVEMENT']]);
const long=ids.map((_,k)=>dates.map((_,i)=>100+(i*(k+1))%67));
const r=inspectStaticCoreAllocationNav137(input(long,[0,0,400]),dates.at(-1)!);
eq(r.extension?.earlierLabels,400);eq(r.extension?.excluded.map(x=>x.isin),[ids[2]]);eq(r.extension?.matched.labels,400);eq(r.extension?.extended.labels,800);
eq(r.extension?.extended,inspectStaticCoreAllocationNav137(input(long.slice(0,2)),dates.at(-1)!).original);
eq(inspectStaticCoreAllocationNav137(input(long,[0,0,364]),dates.at(-1)!).extension,null);
eq(inspectStaticCoreAllocationNav137(input(long,[400,0,0]),dates.at(-1)!).extension,null);
eq(inspectStaticCoreAllocationNav137(input(long.slice(1),[0,0],ids.slice(1)),dates.at(-1)!).original.status,'MISSING_GLOBAL_CSV');
const s=renderToStaticMarkup(<CoreOracleStaticAllocationNav137 data={r}/>);eq(s.includes('NO ADMITIR al motor'),true);eq(s.includes('Sin traspasos'),false);eq(s.includes('Cero traspasos posteriores'),true);
const capacityDates=Array.from({length:10000},(_,i)=>new Date(Date.UTC(1990,0,i+1)).toISOString().slice(0,10));
const capacity={format:ORACLE_RESEARCH_FORMAT,series:ids.map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:capacityDates.map((date,i)=>({date,nav:String(90+(i*(k+3))%25)}))}))};
const tm=performance.now(),cap=inspectStaticCoreAllocationNav137(capacity,capacityDates.at(-1)!);
eq(cap.original.labels,10000);eq(cap.original.status,'AVAILABLE');if(cap.original.status==='AVAILABLE')eq(cap.original.rows.length,4);
console.log('10k x3 static ms',Math.round(performance.now()-tm));
console.log('NAV137',checks,'independent mark path, exact static arithmetic, cohort and UI checks PASS');
