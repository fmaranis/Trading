/** Published issuer calendar (17 Dec 2026), diagnostic only.
 * NAV52 dual-method PDF extraction; not a NAV series or broker contract.
 * It must not be used by the replay, decision engine, or trade execution. */
export const ISSUER_CALENDAR_SOURCE = 'https://fund-docs.vanguard.com/holiday-calendar-vanguard-investment-series-plc-irish-funds.pdf';
export const ISSUER_CALENDAR_REVISION = '2026-12-17';
const data: Record<string,{tMinusOne:boolean;closed:readonly string[]}> = {
  "IE0007286036":{tMinusOne:true,closed:["2027-01-01","2027-01-11","2027-02-11","2027-02-23","2027-03-22","2027-03-26","2027-03-29","2027-04-29","2027-05-03","2027-05-04","2027-05-05","2027-07-19","2027-08-11","2027-09-20","2027-09-23","2027-10-11","2027-11-03","2027-11-23","2027-12-27","2027-12-31"]},
  "IE0007987708":{tMinusOne:false,closed:["2027-01-01","2027-03-26","2027-03-29","2027-05-17","2027-12-24","2027-12-27","2027-12-31"]},
  "IE0008248803":{tMinusOne:false,closed:["2027-01-01","2027-03-26","2027-03-29","2027-05-17","2027-12-24","2027-12-27","2027-12-30","2027-12-31"]},
  "IE0031786696":{tMinusOne:true,closed:["2027-01-01","2027-02-05","2027-02-08","2027-02-09","2027-03-26","2027-03-29","2027-04-05","2027-05-13","2027-06-09","2027-09-15","2027-09-16","2027-12-27","2027-12-31"]},
  "IE0032126645":{tMinusOne:false,closed:["2027-01-01","2027-01-18","2027-02-15","2027-03-26","2027-05-28","2027-05-31","2027-06-18","2027-07-02","2027-07-05","2027-09-06","2027-10-11","2027-11-11","2027-11-25","2027-12-23","2027-12-24","2027-12-27","2027-12-31"]},
  "IE00B03HD191":{tMinusOne:false,closed:["2027-01-01","2027-01-18","2027-02-15","2027-03-26","2027-03-29","2027-05-31","2027-06-18","2027-07-05","2027-09-06","2027-11-25","2027-12-24","2027-12-27"]},
  "IE00B5456744":{tMinusOne:true,closed:["2027-01-01","2027-01-18","2027-02-15","2027-03-26","2027-03-29","2027-05-28","2027-05-31","2027-06-18","2027-07-02","2027-07-05","2027-09-06","2027-10-11","2027-11-11","2027-11-25","2027-12-23","2027-12-24","2027-12-27","2027-12-31"]},
  "IE00BKV0W243":{tMinusOne:true,closed:["2027-01-01","2027-02-05","2027-02-08","2027-02-09","2027-03-26","2027-03-29","2027-04-05","2027-06-09","2027-09-15","2027-09-16","2027-12-27","2027-12-31"]},
};
export const issuerCalendarIsins=Object.freeze(Object.keys(data));
const dayMs=86_400_000;
const start=Date.UTC(2027,0,4),end=Date.UTC(2027,11,31);
const weekdays=Array.from({length:Math.round((end-start)/dayMs)+1},(_,i)=>new Date(start+i*dayMs))
 .filter(d=>d.getUTCDay()>0&&d.getUTCDay()<6).map(d=>d.toISOString().slice(0,10));
export type PlannedSpan={min:number;median:number;max:number;count:number};
export function getIssuerCalendar2027(isins:readonly string[]){
 if(!isins.length||new Set(isins).size!==isins.length||isins.some(i=>!Object.prototype.hasOwnProperty.call(data,i)))return null;
 const blocked=new Set(isins.flatMap(i=>data[i].closed));
 const dates=weekdays.filter(d=>!blocked.has(d));return {
  dates,weekdays:weekdays.length,common:dates.length,excluded:weekdays.length-dates.length,
  tMinusOne:isins.filter(i=>data[i].tMinusOne),
  first61:dates[60]??null,latestStart61:dates.at(-61)??null,
 };
}
export function plannedCalendarSpan(dates:readonly string[],intervals:number):PlannedSpan|null{
 if(!Number.isInteger(intervals)||intervals<0||intervals>=dates.length)return null;
 const values=dates.slice(0,dates.length-intervals).map((d,i)=>Math.round((Date.parse(dates[i+intervals]+'T00:00:00Z')-Date.parse(d+'T00:00:00Z'))/dayMs)).sort((a,b)=>a-b);
 if(!values.length||values.some(v=>!Number.isFinite(v)||v<0))return null;
 const n=values.length,m=Math.floor(n/2);return {min:values[0],median:n%2?values[m]:(values[m-1]+values[m])/2,max:values[n-1],count:n};
}
