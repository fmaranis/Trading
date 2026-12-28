import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CoreFixedCalendarEvidence,getFixedCalendarRows} from '../src/components/CoreFixedCalendarEvidence';
import {oracleCatalogue} from '../src/investment/research/coreOracleResearch';
import snapshot from '../src/components/coreFixedCalendarNav78.json';
assert.equal(createHash('sha256').update(readFileSync(new URL('../src/components/coreFixedCalendarNav78.json',import.meta.url))).digest('hex'),'3dee637c83ae6462ef8606055571dc33af4346b260e604701c3cc86123d977fe');
assert.equal(snapshot.sourceSha256,'b7c30f437747a4388911c36736453a9e2120c4ec7d17d8eca94e6a3d5971f81e');
assert.equal(Object.keys(snapshot.groups).length,896);
let n=0;
for(const a of oracleCatalogue)for(const b of oracleCatalogue)for(const scope of ['pair','all8'] as const)for(const delay of [1,3,5,8] as const){
 const rows=getFixedCalendarRows(a.isin,b.isin,scope,delay);
 assert.equal(rows.length,a.isin===b.isin?0:2);n++;
 for(const r of rows){
  assert.equal(r.early+r.equal+r.late,r.comparable);
  assert.equal(r.comparable+r.saleNotCommon+r.saleCensored+r.directionalCensored+r.fixedCensored,260);
  assert.ok(r.nonCommon>=0&&r.nonCommon<=r.comparable);
  assert.ok(r.min<=r.median&&r.median<=r.max);
  assert.equal(r.early>0,r.min<0);
  assert.equal(r.late>0,r.max>0);
  n+=6;
 }
}
const global='IE00B03HD191',esg='IE00B5456744';
assert.equal(getFixedCalendarRows(global,esg,'pair',3)[1].early,227);
assert.equal(getFixedCalendarRows(esg,global,'pair',3)[1].early,0);
assert.deepEqual(getFixedCalendarRows('unknown',esg,'pair',3),[]);
const html=renderToStaticMarkup(React.createElement(CoreFixedCalendarEvidence,{origin:global,destination:esg}));
for(const x of ['227 / 249','La misma fecha','Salida no común','sin VL','no equivale a un día natural'])assert.ok(html.includes(x),x);
console.log('PASS NAV79',n,'checks + known directions, receipt, SSR');
