import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CoreDrawdownEpisodeEvidence} from '../src/components/CoreDrawdownEpisodeEvidence';
import evidence from '../src/components/coreDrawdownNav73.json';
const raw=readFileSync(new URL('../src/components/coreDrawdownNav73.json',import.meta.url));
assert.equal(createHash('sha256').update(raw).digest('hex'),'8a7b116568165a57bb91e0aaa365ef6880a5a61ebf74a34a6a6dff3543663507');
assert.equal(evidence.scope,'HISTORICAL_DESCRIPTIVE_TWO_OF_EIGHT_NO_NEW_DAILY');assert.equal(evidence.dailyCoverage,'2/8');assert.equal(evidence.checks,12530);
const expected=[
 ['2020','2019-12-31','2020-12-31',260,'2020-02-19','2020-03-23',['6.25','8.08','-33.76','-33.75','-33.76','-33.75','14.05','13.86','19.77','19.37','33.28','33.18','-20.66','-20.92']],
 ['2022','2021-12-31','2022-12-30',257,'2022-01-04','2022-06-20',['-12.85','-17.88','-16.90','-20.21','-16.90','-20.07','4.55','4.98','6.49','7.09','13.69','13.68','-11.51','-14.41']],
 ['2024','2023-12-29','2024-12-31',260,'2024-07-16','2024-08-05',['26.50','25.85','-9.06','-9.74','-9.06','-9.74','3.58','3.59','8.70','8.91','13.15','13.15','-1.14','-1.70']],
 ['H1 2025','2024-12-31','2025-06-30',128,'2025-02-19','2025-04-21',['-3.46','-4.30','-20.30','-21.45','-20.30','-21.45','7.14','7.39','15.89','16.54',null,null,'-7.64','-8.46']]
];
assert.deepEqual(evidence.rows.map(r=>[r.period,r.first,r.last,r.labels,r.globalPeak,r.globalTrough,[r.periodReturn,r.maxDD,r.sameLoss,r.reboundFromGlobalTrough['5'],r.reboundFromGlobalTrough['20'],r.reboundFromGlobalTrough['60'],r.fromGlobalPeakToTroughPlus20].flatMap(p=>[p.Global,p.ESG])]),expected);
const html=renderToStaticMarkup(React.createElement(CoreDrawdownEpisodeEvidence));assert.equal((html.match(/<article /g)??[]).length,4);assert.equal((html.match(/<tr/g)??[]).length,32);assert.equal((html.match(/<td[^>]*>N\/D<\/td>/g)??[]).length,2);
for(const phrase of ['2/8','cero nuevos VL diarios','3 de 4 ventanas','4 de 4 siguió','IE00B03HD191','IE00B5456744','N/D significa','no es una recomendación','ni cambia decisiones','Metodología NAV73'])assert.ok(html.includes(phrase),phrase);
assert.ok(!html.includes('<input')&&!html.includes('<button'));
console.log('PASS NAV74: 56 exact values including two N/D, fixed dates and archive identity, read-only rendering');
