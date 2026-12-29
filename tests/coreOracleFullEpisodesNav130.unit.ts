import assert from 'node:assert/strict';
import {inspectFullCoreGlobalEpisodesNav130,runCoreOracleResearch,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
const dates=Array.from({length:10000},(_,i)=>new Date(Date.UTC(1990,0,i+1)).toISOString().slice(0,10));
const ids=['IE00B03HD191','IE00B5456744','IE0032126645'];
const sample=(n:number,seed=0)=>({format:ORACLE_RESEARCH_FORMAT,series:ids.map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:dates.slice(0,n).map((date,i)=>({date,nav:String(90+(i*(k+3)+seed)%25)}))}))});
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
for(let seed=0;seed<48;seed++){
 const n=2+seed*3,data=sample(n,seed),r=inspectFullCoreGlobalEpisodesNav130(data,dates.at(-1)!);
 eq(r.commonLabels,n);eq(r.start,dates[0]);eq(r.end,dates[n-1]);eq(r.excludedUnionLabels,0);
 eq(r.episodes,runCoreOracleResearch(data,{start:dates[0],end:dates[n-1],asOf:dates.at(-1)!,capitalEur:'1000',scenario:{minimumHold:2,delay:1,maxSwitches:0,costBps:0}}).globalEpisodesNav128);
}
const data=sample(10000);const t=performance.now(),full=inspectFullCoreGlobalEpisodesNav130(data,dates.at(-1)!);eq(full.commonLabels,10000);eq(full.scope,'DESCRIPTIVE_FULL_COMMON_LABELS_ONLY');console.log('10k x3 sample ms',Math.round(performance.now()-t));
assert.throws(()=>runCoreOracleResearch(data,{start:dates[0],end:dates.at(-1)!,asOf:dates.at(-1)!,capitalEur:'1000',scenario:{minimumHold:2,delay:1,maxSwitches:0,costBps:0}}),/520/);checks++;
const gap=sample(30);gap.series[1].observations.splice(4,1);eq(inspectFullCoreGlobalEpisodesNav130(gap,dates.at(-1)!).commonLabels,29);eq(inspectFullCoreGlobalEpisodesNav130(gap,dates.at(-1)!).excludedUnionLabels,1);
eq(inspectFullCoreGlobalEpisodesNav130({...gap,series:gap.series.slice(1)},dates.at(-1)!).episodes.status,'MISSING_GLOBAL_CSV');
assert.throws(()=>inspectFullCoreGlobalEpisodesNav130(gap,dates[20]),/futuro/);checks++;
const disjoint=sample(4);disjoint.series[1].observations=dates.slice(10,14).map(date=>({date,nav:'100'}));assert.throws(()=>inspectFullCoreGlobalEpisodesNav130(disjoint,dates.at(-1)!),/dos fechas/);checks++;
console.log('NAV130',checks,'checks PASS; 48 old-window parity, full budget, invalid and missing coverage');
