import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CoreAccountingEvidence} from '../src/components/CoreAccountingEvidence';
import {oracleCatalogue} from '../src/investment/research/coreOracleResearch';
import evidence from '../src/components/coreAccountingNav70.json';
assert.equal(evidence.resultSha256,'f670fc291936aca369d26c72629e0fb995168be87d1d768e4f3cd59e86467632');
assert.equal(evidence.dailyCoverage,'2/8');assert.equal(evidence.newDailyNAVs,0);
assert.deepEqual(evidence.reconciliation,{matchedCents:6,exactDates:4,priorLabel:2});
assert.deepEqual(evidence.rows.map(r=>r.isin).sort(),oracleCatalogue.map(r=>r.isin).sort());
const expected=[
 ['IE00B03HD191',201,26.51,-3.47,0,'CORE_REFERENCE',true],
 ['IE0031786696',26,14.79,1.55,5.01,'POSITIVE_WHILE_CORE_NEGATIVE',false],
 ['IE0032126645',229,32.69,-6.54,-3.08,'MORE_LOSS',false],
 ['IE0007987708',135,8.84,8.81,12.28,'POSITIVE_WHILE_CORE_NEGATIVE',false],
 ['IE0008248803',143,9.99,13.24,16.70,'POSITIVE_WHILE_CORE_NEGATIVE',false],
 ['IE0007286036',209,15.36,-1.49,1.97,'LESS_LOSS',false],
 ['IE00B5456744',77,25.85,-4.30,-.83,'MORE_LOSS',true],
 ['IE00BKV0W243',126,19.27,-1.73,1.73,'LESS_LOSS',false]
];
assert.deepEqual(evidence.rows.map(r=>[r.isin,r.page,r.annual,r.half,r.relative,r.status,r.dailyArchive]),expected);
const html=renderToStaticMarkup(React.createElement(CoreAccountingEvidence));
for(const r of evidence.rows){assert.ok(html.includes(r.isin));assert.ok(html.includes('pdf#page='+r.page));for(const v of [r.annual,r.half,r.relative])assert.ok(html.includes(v.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})));}
for(const phrase of ['2/8','Cero nuevos VL diarios','24 puntos contables','3 clases subieron','2 cayeron menos','2 cayeron más','31/12/2023','29/12/2023','No son precios de contratación','no recomendación','NAV70'])assert.ok(html.includes(phrase),phrase);
assert.equal((html.match(/<tr/g)??[]).length,9);assert.ok(!html.includes('<button')&&!html.includes('<input'));
console.log('PASS NAV71: 8 exact catalogue classes, 24 rounded returns, 8 source pages, separate daily coverage and six reconciliation points');
