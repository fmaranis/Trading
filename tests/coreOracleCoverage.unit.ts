import assert from 'node:assert/strict';
import {ORACLE_RESEARCH_FORMAT,inspectCoreOracleCoverage,coreOracleCoverageWindow,runCoreOracleResearch} from '../src/investment/research/coreOracleResearch';
const A='IE00B03HD191',B='IE00B5456744';
const ds=['2025-01-02','2025-01-03','2025-01-06','2025-01-07','2025-01-08','2025-01-09','2025-01-10'];
const raw=(dates:string[][])=>({format:ORACLE_RESEARCH_FORMAT,series:[A,B].map((isin,k)=>({isin,currency:'EUR',sourceLabel:'synthetic only',sourceSha256:String(k).repeat(64),observations:dates[k].map((date,i)=>({date,nav:String(100+i+k)}))}))});
const asOf=ds.at(-1)!;let checks=0;
for(let bits=0;bits<128;bits++){
 const sets=[ds.filter((_,i)=>!(bits>>i&1)||i===0||i===6),ds.filter((_,i)=>(bits>>i&1)||i===0||i===6)];
 const d=raw(sets),e=inspectCoreOracleCoverage(d,asOf);
 const union=ds.filter(x=>sets.some(s=>s.includes(x))),common=ds.filter(x=>sets.every(s=>s.includes(x)));
 assert.deepEqual(e.commonLabels,common);assert.deepEqual(e.unionLabels,union);checks+=2;
 for(const a of ds)for(const b of ds.filter(x=>x>a)){
  const w=coreOracleCoverageWindow(e,a,b)!;const u=union.filter(x=>x>=a&&x<=b),c=common.filter(x=>x>=a&&x<=b);
  assert.equal(w.commonLabels,c.length);assert.equal(w.excludedUnionLabels,u.length-c.length);assert.equal(w.exactEndpoints,c.includes(a)&&c.includes(b));assert.equal(w.intervals,Math.max(0,c.length-1));checks+=4;
  for(const [k,f] of w.funds.entries()){const counted=sets[k].filter(x=>x>=a&&x<=b).length;assert.equal(f.labelsInWindow,counted);assert.equal(f.missingUnionLabels,u.length-counted);checks+=2;}
  if(w.exactEndpoints){const r=runCoreOracleResearch(d,{start:a,end:b,asOf,capitalEur:'100',scenario:{minimumHold:1,delay:0,maxSwitches:0,costBps:0}});assert.equal(r.commonLabels,w.commonLabels);assert.equal(r.excludedUnionLabels.length,w.excludedUnionLabels);assert.equal(r.intervals,w.intervals);checks+=3;}
 }
}
const d=raw([ds,ds]);const e=inspectCoreOracleCoverage(d,asOf);assert.equal(coreOracleCoverageWindow(e,'2025-01-02','2025-01-10')?.longestCalendarGap,3);checks++;
for(const bad of [{date:'2025-02-31',nav:'100'},{date:'2025-01-11',nav:'100'},{date:'2025-01-02',nav:'0'},{date:'2025-01-02',nav:'1e2'},{date:'2025-01-01',nav:'-10'}]){
 const mutated=structuredClone(d);mutated.series[0].observations[0]=bad;assert.throws(()=>inspectCoreOracleCoverage(mutated,asOf));checks++;
}
const dupe=structuredClone(d);dupe.series[0].observations[1].date=dupe.series[0].observations[0].date;assert.throws(()=>inspectCoreOracleCoverage(dupe,asOf));checks++;
const rev=structuredClone(d);rev.series.reverse();assert.deepEqual(inspectCoreOracleCoverage(rev,asOf),e);checks++;
assert.equal(coreOracleCoverageWindow(e,'2025-02-31','2026-01-01'),null);assert.equal(coreOracleCoverageWindow(e,asOf,ds[0]),null);checks+=2;
console.log('coreOracleCoverage NAV56: '+checks+' deterministic checks PASS; no financial operation.');
