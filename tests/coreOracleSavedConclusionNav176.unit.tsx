import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CoreOracleResearchPanel} from '../src/components/CoreOracleResearchPanel';
import {CoreOracleSavedConclusionNav176} from '../src/components/CoreOracleSavedConclusionNav176';
const html=renderToStaticMarkup(<CoreOracleSavedConclusionNav176/>);
const initial=renderToStaticMarkup(<CoreOracleResearchPanel/>);
let checks=0;
for(const phrase of ['No incorporar la rotación defensiva al motor por ahora','Consulta sin importar archivos','No corresponden a tu cartera','1.689','+142,22 %','−20,30 %','+121,65 %','−19,13 %','+140,06 %','+141,68 %','−10,96/−15,19 pp','4 de 6','+1,88 pp','−2,77 pp','ninguna de las 14','3.121','0,07 pp','4 casos de prueba','10 mínimos','No hay una muestra independiente','NAV152']){
 assert.ok(html.includes(phrase),phrase);checks++;
}
assert.ok(initial.includes('Conclusiones guardadas del estudio defensivo'));checks++;
assert.ok(initial.includes('Importar CSV de indexados core'));checks++;
assert.ok(!initial.includes('Resultado de histórico completo NAV130'));checks++;
assert.equal((initial.match(/Conclusiones guardadas del estudio defensivo/g)||[]).length,1);checks++;
// Source documents must retain the exact rounded aggregate evidence.
for(const [file,values] of [
 ['CORE_ROTATION_ADMISSION_NAV134.md',['+142.22 %','+121.65 %','+140.06 %','−20.30 %','−19.13 %','−10.96 pp','−15.19 pp']],
 ['CORE_ROTATION_PARTIAL_NAV136.md',['+141,6774%','−20,3041%','14 cruces','3121']],
 ['CORE_ORACLE_HOLDING_SENSITIVITY_NAV133.md',['+1.8791','-2.7702','4/6']],
 ['CORE_STATIC_ALLOCATION_NAV137.md',['Ninguno de los 14','+0,0332 pp','+0,0641 pp']],
 ['CORE_ROTATION_SAMPLE_INVENTORY_NAV152.md',['No hay una muestra admisible demostrada','0/8 con hora de primera observación']]
] as const){
 const doc=readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
 for(const v of values){assert.ok(doc.includes(v),file+':'+v);checks++;}
}
console.log('NAV176',checks,'saved conclusion / original aggregated evidence / initial UI PASS');
