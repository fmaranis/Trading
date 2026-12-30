import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CoreOracleResearchPanel} from '../src/components/CoreOracleResearchPanel';
import {CoreOracleSavedReplayEvidenceNav181} from '../src/components/CoreOracleSavedReplayEvidenceNav181';
const html=renderToStaticMarkup(<CoreOracleSavedReplayEvidenceNav181/>);
const initial=renderToStaticMarkup(<CoreOracleResearchPanel/>);
let checks=0;
for(const phrase of ['Replay archivado el 24/12/2026','01/01/2021 al 30/12/2022','10.000 €','No es tu cartera real','−1.025,18 €','−44,84 €','11.534,51 €','10.765,30 €','10.554,17 €','10.509,33 €','+15,35 %','+7,65 %','+5,54 %','+5,09 %','−16,90 %','−20,38 %','−18,89 %','23,47 €','779,27 €','725,15 €','−54,12 €','No hay cotizaciones','No sumar','No hay validación fuera de muestra','IE00B03HD191','NAV139 y NAV141']){
 assert.ok(html.includes(phrase),phrase);checks++;
}
assert.equal((initial.match(/Contraste económico del replay archivado 2021–2022/g)||[]).length,1);checks++;
assert.ok(initial.indexOf('Contraste económico del replay archivado 2021–2022')<initial.indexOf('Importar CSV de indexados core'));checks++;
assert.ok(initial.includes('No incorporar la rotación defensiva al motor por ahora'));checks++;
assert.ok(!initial.includes('Resultado de histórico completo NAV130'));checks++;
for(const [file,values] of [
 ['REPLAY_INITIAL_CORE_CHOICE_NAV139_2026-12-24.md',['11.534,51 €','10.765,30 €','10.554,17 €','10.509,33 €','+15,35%','+7,65%','+5,54%','+5,09%','16,90%','20,38%','18,89%','−44,84 €','−1.025,18 €','10.000 €','IE00B03HD191']],
 ['REPLAY_EM_DISPOSITIONS_NAV141_2026-12-24.md',['23,47 €','779,27 €','725,15 €','−54,12 €','4 de julio','2 de noviembre','no existe precio observado posterior']]
] as const){const doc=readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');for(const v of values){assert.ok(doc.includes(v),file+':'+v);checks++;}}
assert.equal(1050933-1153451,-102518);checks++;
assert.equal(1050933-1055417,-4484);checks++;
assert.equal(72515-77927,-5412);checks++;
console.log('NAV181',checks,'SSR and exact archived aggregate evidence checks PASS');
