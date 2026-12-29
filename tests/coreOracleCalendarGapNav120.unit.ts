import assert from 'node:assert/strict';import {oracleCatalogue,ORACLE_RESEARCH_FORMAT,runCoreOracleResearch,type OracleRequest} from '../src/investment/research/coreOracleResearch';
import {calendarTransferGapNav120,summarizeCalendarTransferGapsNav120} from '../src/investment/research/coreOracleCalendarGapNav120';
const ids=oracleCatalogue.slice(0,3).map(x=>x.isin).sort(),dates=['2025-01-03','2025-01-06','2025-01-10','2025-01-13','2025-01-14','2025-01-20','2025-01-22'];
const values=[[100,150,50,48,40,35,30],[100,95,85,110,180,200,220],[100,105,95,90,84,82,80]];
const make=(extras:Array<{k:number;date:string;nav:string}>=[])=>({format:ORACLE_RESEARCH_FORMAT,series:values.map((p,k)=>({isin:ids[k],currency:'EUR',sourceLabel:'synthetic only',sourceSha256:String(k).repeat(64),observations:[...p.map((nav,i)=>({date:dates[i],nav:String(nav)})),...extras.filter(x=>x.k===k).map(({date,nav})=>({date,nav}))].sort((a,b)=>a.date.localeCompare(b.date))}))});
const req:OracleRequest={start:dates[0],end:dates.at(-1)!,asOf:dates.at(-1)!,capitalEur:'10000',scenario:{minimumHold:3,delay:1,maxSwitches:2,costBps:0,timingUnit:'CALENDAR_DAYS'}};
let n=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);n++};
const base=runCoreOracleResearch(make(),req);
const source=make([{k:1,date:'2025-01-07',nav:'1234'},{k:2,date:'2025-01-08',nav:'42'}]);
const before=JSON.stringify(source);const withGap=runCoreOracleResearch(source,req);eq(JSON.stringify(source),before);
eq(withGap.calendarTransferEvidence?.scope,'DECLARED_DESTINATION_LABELS_NOT_EXECUTION');
const gap=withGap.calendarTransferEvidence!.maximum.rows[0];
eq(gap,{sourceIsin:ids[0],destinationIsin:ids[1],exitLabel:'2025-01-06',minimumEntryDate:'2025-01-07',commonEntryLabel:'2025-01-10',destinationFirstLabel:'2025-01-07',commonCashDays:4,destinationLabelDays:1,extraCommonDays:3,status:'EARLIER_DESTINATION_LABEL'});
eq(withGap.calendarTransferEvidence!.maximum.summary,{transfers:1,earlier:1,unavailable:0,commonCashDays:4,comparableCommonCashDays:4,comparableDestinationLabelDays:1,extraCommonDays:3});
eq(withGap.calendarTransferEvidence!.effort,withGap.calendarTransferEvidence!.maximum);
eq(base.calendarTransferEvidence!.maximum.rows[0].status,'SAME_LABEL');eq(base.calendarTransferEvidence!.maximum.rows[0].extraCommonDays,0);
for(const key of ['constrained','constrainedTrace','effortTrace','effortTradeoff','frontier','comparisons','patterns'] as const)eq(withGap[key],base[key]);
eq(withGap.ideal.finalEur,base.ideal.finalEur);
const otherGap=runCoreOracleResearch(make([{k:0,date:'2025-01-07',nav:'1234'},{k:2,date:'2025-01-08',nav:'42'}]),req);
eq(otherGap.calendarTransferEvidence!.maximum.rows[0].destinationFirstLabel,'2025-01-10');
const costly=runCoreOracleResearch(source,{...req,capitalEur:'1000',effortEurPerSwitch:10000});
eq(costly.calendarTransferEvidence!.maximum.rows,[gap]);eq(costly.calendarTransferEvidence!.effort.rows,[]);eq(costly.calendarTransferEvidence!.effort.summary.transfers,0);
const ordinary=runCoreOracleResearch(source,{...req,scenario:{...req.scenario,timingUnit:'COMMON_INTERVALS'}});
eq(Object.hasOwn(ordinary,'calendarTransferEvidence'),false);
const unavailable=calendarTransferGapNav120(ids[0],ids[1],dates[1],dates[2],1,['2025-01-07']);
eq(unavailable.status,'DESTINATION_LABEL_NOT_VERIFIED');eq(unavailable.extraCommonDays,null);
eq(summarizeCalendarTransferGapsNav120([unavailable,gap]),{transfers:2,earlier:1,unavailable:1,commonCashDays:8,comparableCommonCashDays:4,comparableDestinationLabelDays:1,extraCommonDays:3});
for(const delay of [0,1,2,3,4]){
 const labels=['2025-01-03','2025-01-06','2025-01-07','2025-01-09','2025-01-10'];
 const res=calendarTransferGapNav120(ids[0],ids[1],dates[1],dates[2],delay,labels);
 const exp=labels.find(x=>Date.parse(x)-Date.parse(dates[1])>=86400000*delay)!;
 eq(res.destinationFirstLabel,exp);eq(res.extraCommonDays,(Date.parse(dates[2])-Date.parse(exp))/86400000);
}
for(const bad of [-1,0.5,NaN,5]){assert.throws(()=>calendarTransferGapNav120(ids[0],ids[1],dates[1],dates[2],bad,dates));n++;}
let seed=120;
for(let sample=0;sample<60;sample++){
 const m=make();
 for(const series of m.series)for(const d of series.observations){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d.nav=String(70+((seed>>>16)%120));}
 const extra=[{date:'2025-01-07',nav:'99'},{date:'2025-01-08',nav:'101'}].slice(0,sample%3);
 m.series[sample%3].observations.push(...extra);m.series[sample%3].observations.sort((a,b)=>a.date.localeCompare(b.date));
 for(const delay of [0,1,3,5]){
  const r=runCoreOracleResearch(m,{...req,scenario:{...req.scenario,minimumHold:1,delay},effortEurPerSwitch:50});
  for(const [path,route] of [[r.calendarTransferEvidence!.maximum,r.constrainedTrace],[r.calendarTransferEvidence!.effort,r.effortTrace]] as const){
   eq(path.summary.commonCashDays,route.rows.filter(x=>x.fundIsin===null).reduce((s,x)=>s+x.calendarDays,0));eq(path.summary.transfers,route.rows.filter(x=>x.transferTo!==null).length);
   let last=route.initialIsin;
   for(const e of path.rows){
    eq(e.sourceIsin,last);last=e.destinationIsin;
    const dest=m.series.find(x=>x.isin===e.destinationIsin)!;
    const first=dest.observations.find(x=>Date.parse(x.date)>=Date.parse(e.exitLabel)+delay*86400000)!.date;
    eq(e.destinationFirstLabel,first);eq(e.extraCommonDays,(Date.parse(e.commonEntryLabel)-Date.parse(first))/86400000);
    eq(e.commonCashDays,e.destinationLabelDays!+e.extraCommonDays!);
   }
  }
  eq(r.tradeAuthorized,false);eq(r.causalPrediction,false);
 }
}
console.log('NAV120',n,'checks PASS; actual destination-label gaps on fixed routes; no repricing or decisions');
