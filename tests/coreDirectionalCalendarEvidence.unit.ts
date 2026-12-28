import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CoreDirectionalCalendarEvidence,getDirectionalCalendarRows} from '../src/components/CoreDirectionalCalendarEvidence';
import {oracleCatalogue} from '../src/investment/research/coreOracleResearch';
import snapshot from '../src/components/coreDirectionalCalendarNav76.json';
const raw=readFileSync(new URL('../src/components/coreDirectionalCalendarNav76.json',import.meta.url));
assert.equal(createHash('sha256').update(raw).digest('hex'),'1f283fc68875a5686aa813abd83680fa769902eeeb1b44a5455cac3aa7030adb');
assert.equal(snapshot.sourceSha256,'db78f6990914616758e569ba111a52953d08704cf95ecf5486d9040417dde340');
assert.equal(snapshot.year,2027);
assert.equal(snapshot.scope,'HYPOTHETICAL_DIRECTIONAL_CALENDAR_NOT_BROKER');
assert.equal(snapshot.rows.length,112);
assert.equal(oracleCatalogue.length,8);
let tests=0;
for(const a of oracleCatalogue)for(const b of oracleCatalogue){
 const rows=getDirectionalCalendarRows(a.isin,b.isin);
 if(a.isin===b.isin){assert.equal(rows.length,0);tests++;continue;}
 assert.deepEqual(rows.map(r=>r.extraWeekday),[0,1]);tests++;
 for(const r of rows){
  assert.equal(r.completed+r.censored,260);assert.equal(r.example.origin,a.isin);assert.equal(r.example.dest,b.isin);assert.equal(r.example.extraWeekday,r.extraWeekday);
  assert.equal((Date.parse(r.example.entry)-Date.parse(r.example.sale))/86400000,r.outCalendar[2]);assert.equal(r.example.outCalendar,r.outCalendar[2]);
  assert.ok(r.outCalendar[0]<=r.outCalendar[1]&&r.outCalendar[1]<=r.outCalendar[2]);assert.ok(r.requestCalendar[0]<=r.requestCalendar[1]&&r.requestCalendar[1]<=r.requestCalendar[2]);tests+=8;
 }
}
const global='IE00B03HD191',esg='IE00B5456744';
assert.deepEqual(getDirectionalCalendarRows(global,esg).map(r=>[r.completed,r.censored,r.outCalendar,r.requestCalendar]),[[254,6,[3,5,8],[3,5,8]],[254,6,[4,6,11],[4,6,11]]]);
assert.deepEqual(getDirectionalCalendarRows(esg,global).map(r=>[r.completed,r.censored,r.outCalendar,r.requestCalendar]),[[257,3,[2,2,6],[3,5,8]],[253,7,[3,5,7],[4,6,10]]]);
assert.deepEqual(getDirectionalCalendarRows('unknown',esg),[]);
const html=renderToStaticMarkup(React.createElement(CoreDirectionalCalendarEvidence));
for(const phrase of ['2027','260 lunes–viernes','No son plazos del bróker','254 / 6','3 / 5 / 8','4 / 6 / 11','no modifica el camino óptimo','Invertir dirección','no se usan en las medianas'])assert.ok(html.includes(phrase),phrase);
console.log('PASS NAV77: '+tests+' pair/group checks; 112 exact groups, source receipt, SSR and directional endpoints');
