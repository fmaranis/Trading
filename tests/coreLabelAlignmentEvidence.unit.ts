import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {labelAlignmentStudy as s,CoreLabelAlignmentEvidence} from '../src/components/CoreLabelAlignmentEvidence';
import {CoreWinnerEightEvidence,eightWinnerStudy} from '../src/components/CoreWinnerEightEvidence';
assert.equal(Object.keys(s.funds).length,8);
assert.deepEqual(s.horizons.map(h=>h.labels),[1,5,20]);
assert.deepEqual(s.horizons.map(h=>h.n),[1274,252,60]);
for(const h of s.horizons){
 assert.equal(Object.values(h.wins).reduce((a,b)=>a+b,0)+h.ties,h.n);assert.equal(h.ties,0);
 assert.ok(h.meanBpPerInterval.IE0007286036<h.meanBpPerInterval.IE00B03HD191);
}
for(const r of eightWinnerStudy.rows.filter(r=>r.id.startsWith('fixed_'))){if('isin' in r&&r.isin)assert.equal(s.horizons[0].wins[r.isin as keyof typeof s.funds],r.hits)}
assert.equal(Object.values(s.calendar).reduce((a,b)=>a+b.n,0),10192);
assert.equal(Object.values(s.calendar).reduce((a,b)=>a+b.interveningLabels,0),0);
for(const c of s.correlations){assert.equal(c.anchors,1254);assert.deepEqual(Object.keys(c.lags).sort(),['-1','0','1']);assert.ok(Object.values(c.lags).every(x=>Math.abs(x)<=1));}
const html=renderToStaticMarkup(React.createElement(CoreLabelAlignmentEvidence));
for(const x of ['No se acredita una regla de inversión','no conocemos horas','anclas idénticas','no son muestras independientes','independiente de los CSV'])assert.ok(html.includes(x),x);
assert.ok(renderToStaticMarkup(React.createElement(CoreWinnerEightEvidence)).includes('Horizontes y alineación de etiquetas NAV89'));
console.log('NAV90 horizons aggregate and SSR contract PASS');
