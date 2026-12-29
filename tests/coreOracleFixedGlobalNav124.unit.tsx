import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {fixedGlobalBenchmarkNav124,CORE_ORACLE_FIXED_GLOBAL_ISIN} from '../src/investment/research/coreOracleFixedGlobalNav124';
import {CoreOracleFixedGlobalNav124} from '../src/components/CoreOracleFixedGlobalNav124';
import {runCoreOracleResearch,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
let n=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);n++};
const dates=['2025-01-03','2025-01-06','2025-01-07','2025-01-10','2025-01-13','2025-01-14'];
const series=(isin:string,vals:number[],j:number)=>({isin,currency:'EUR' as const,sourceLabel:'synthetic',sourceSha256:String(j+1).repeat(64),observations:vals.map((v,i)=>({date:dates[i],nav:String(v)}))});
const global=series(CORE_ORACLE_FIXED_GLOBAL_ISIN,[100,101,103,103,104,105],0),other=series('IE0032126645',[100,120,115,130,135,150],1),esg=series('IE00B5456744',[100,90,110,115,117,120],2);
const req={start:dates[0],end:dates.at(-1)!,asOf:dates.at(-1)!,capitalEur:'10000',scenario:{minimumHold:1,delay:0,maxSwitches:3,costBps:5}};
for(const unit of [undefined,'CALENDAR_DAYS'] as const)for(const effortEurPerSwitch of [0,20,500,10000]){
 const r=runCoreOracleResearch({format:ORACLE_RESEARCH_FORMAT,series:[global,other,esg]},{...req,scenario:{...req.scenario,timingUnit:unit},effortEurPerSwitch});
 const before=JSON.stringify(r),b=fixedGlobalBenchmarkNav124(r);
 eq(b.status,'AVAILABLE_DECLARED_VL');if(b.status!=='AVAILABLE_DECLARED_VL')throw Error('missing');
 eq(b.finalEur,'10500.00');eq(b.returnPct,'5.00000000');eq(b.bestExPostDeltaEur,'4500.00');
 eq(b.maximumDeltaEur,(Math.round(Number(r.constrained.finalEur)*100-1050000)/100).toFixed(2));
 eq(b.effortDeltaEur,(Math.round(Number(r.effortTradeoff.finalEur)*100-1050000)/100).toFixed(2));
 eq(b.start,dates[0]);eq(b.end,dates.at(-1));eq(b.commonLabels,6);
 eq(JSON.stringify(r),before);
 const html=renderToStaticMarkup(<CoreOracleFixedGlobalNav124 result={r}/>);eq(html.includes('mantener Global · IE00B03HD191'),true);eq(html.includes('distinta del mejor fondo conocido ex post'),true);eq(html.includes('sin fiscalidad'),true);eq((html.match(/frente a Global/g)||[]).length,3);
}
const missing=runCoreOracleResearch({format:ORACLE_RESEARCH_FORMAT,series:[other,esg]},req);eq(fixedGlobalBenchmarkNav124(missing).status,'MISSING_GLOBAL_CSV');
const missingHtml=renderToStaticMarkup(<CoreOracleFixedGlobalNav124 result={missing}/>);eq(missingHtml.includes('N/D: no se ha importado'),true);eq(missingHtml.includes('No se sustituye por ESG'),true);eq(missingHtml.includes('frente a Global'),false);
const exact=runCoreOracleResearch({format:ORACLE_RESEARCH_FORMAT,series:[global,other]},req);
for(const mutate of [(r:typeof exact)=>r.coverage.included=r.coverage.included.filter(x=>x.isin!==CORE_ORACLE_FIXED_GLOBAL_ISIN),r=>r.comparisons.holds.push(r.comparisons.holds.find(h=>h.isin===CORE_ORACLE_FIXED_GLOBAL_ISIN)!),r=>r.comparisons.bestHoldEur='1.00',r=>r.effortTradeoff.finalEur='NaN',r=>r.comparisons.holds.find(h=>h.isin===CORE_ORACLE_FIXED_GLOBAL_ISIN)!.returnPct='unknown']){
 const copy=structuredClone(exact);mutate(copy);eq(fixedGlobalBenchmarkNav124(copy).status,'INCONSISTENT_GLOBAL');
}
const fake=structuredClone(exact);fake.effortTradeoff.finalEur='10499.99';const delta=fixedGlobalBenchmarkNav124(fake);eq(delta.status,'AVAILABLE_DECLARED_VL');if(delta.status==='AVAILABLE_DECLARED_VL')eq(delta.effortDeltaEur,'-0.01');
const huge=structuredClone(exact);huge.constrained.finalEur='123456789012345678901234.56';const result=fixedGlobalBenchmarkNav124(huge);eq(result.status,'AVAILABLE_DECLARED_VL');if(result.status==='AVAILABLE_DECLARED_VL')eq(result.maximumDeltaEur,'123456789012345678890734.56');
console.log('NAV124',n,'checks PASS; fixed Global literal, missing ESG alternative, exact signed cents, immutable worker result, SSR');
