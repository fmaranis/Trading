import assert from 'node:assert/strict';
import {getIssuerCalendar2027,issuerCalendarIsins,plannedCalendarSpan,ISSUER_CALENDAR_REVISION} from '../src/investment/research/coreIssuerCalendar2027';
import {oracleCatalogue} from '../src/investment/research/coreOracleResearch';
assert.equal(ISSUER_CALENDAR_REVISION,'2026-12-17');
assert.deepEqual([...issuerCalendarIsins].sort(),oracleCatalogue.map(x=>x.isin).sort());
const full=getIssuerCalendar2027(issuerCalendarIsins)!;
assert.equal(full.weekdays,260);assert.equal(full.common,219);assert.equal(full.excluded,41);
assert.equal(full.tMinusOne.length,4);assert.equal(full.first61,'2027-04-14');assert.equal(full.latestStart61,'2027-09-24');
const two=getIssuerCalendar2027(['IE00B03HD191','IE00B5456744'])!;
assert.equal(two.common,243);assert.equal(two.excluded,17);assert.equal(two.tMinusOne.length,1);assert.equal(two.first61,'2027-04-02');
for(const [i,expected] of [[1,[1,1,6]],[3,[3,5,12]],[5,[7,8,14]],[8,[10,13,20]],[20,[29,33,40]],[40,[58,65,74]],[60,[92,98,106]]] as const){
 const s=plannedCalendarSpan(full.dates,i)!;assert.deepEqual([s.min,s.median,s.max],expected);assert.equal(s.count,full.common-i);
}
for(const [i,expected] of [[1,[1,1,6]],[3,[3,5,8]],[5,[7,7,12]],[8,[10,12,15]],[20,[28,29,34]],[40,[56,59,63]],[60,[85,89,92]]] as const){
 const s=plannedCalendarSpan(two.dates,i)!;assert.deepEqual([s.min,s.median,s.max],expected);
}
assert.deepEqual(plannedCalendarSpan(full.dates,0),{min:0,median:0,max:0,count:219});
for(const n of [-1,1.3,219,260,Infinity,NaN])assert.equal(plannedCalendarSpan(full.dates,n),null);
for(const s of [[],['invalid'],['__proto__'],['IE00B03HD191','IE00B03HD191']])assert.equal(getIssuerCalendar2027(s),null);
const single={IE0032126645:244,IE0008248803:253,IE0007987708:254,IE00B03HD191:249,IE00B5456744:243,IE0031786696:248,IE00BKV0W243:249,IE0007286036:241};
for(const [k,v] of Object.entries(single)){const c=getIssuerCalendar2027([k])!;assert.equal(c.common,v);assert.equal(c.weekdays-c.excluded,v);}
console.log('NAV53 issuer calendar diagnostic PASS');
