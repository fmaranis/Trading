import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CorePriorLabelEvidence, priorLabelStudy as s } from '../src/components/CorePriorLabelEvidence';
assert.equal(s.n,2930);assert.equal(s.global+s.esg,s.n);assert.equal(s.rows.length,5);const counts=s.rows.flatMap(r=>r.slice(1) as number[]);assert.equal(counts.length,15);assert.equal(Math.max(...counts)-s.esg,9);assert.equal(s.majority.n,2836);assert.equal(s.majority.hits,1414);
const html=renderToStaticMarkup(React.createElement(CorePriorLabelEvidence));for(const label of ['2/8','51,23','50,92','49,86','9 aciertos','no es una validación independiente','No mide capital','informe fijo','Retardo 3','NAV58'])assert.ok(html.includes(label),label);for(const n of counts)assert.ok(html.includes((100*n/s.n).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})));assert.equal((html.match(/<tr/g)??[]).length,6);assert.ok(!html.includes('<button'));console.log('PASS: aggregate evidence, 15 cells, 10 limitations, fixed read-only view');
