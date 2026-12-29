import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CoreCausalReadinessNav91} from '../src/components/CoreCausalReadinessNav91';
import inventory from '../scripts/research/core_causal_readiness_nav91.json';
let n=0;
function check(v:unknown,msg:string){assert.ok(v,msg);n++}
const raw=readFileSync('scripts/research/core_causal_readiness_nav91.json');
check(createHash('sha256').update(raw).digest('hex')==='832fa5927f865547271101315a22f9fbffbc68e7f2c2f3db8635d454f8377180','unchanged receipt');
const html=renderToStaticMarkup(<CoreCausalReadinessNav91/>);
check((html.match(/<article /g)||[]).length===8,'8 cards');
check((html.match(/>N\/D</g)||[]).length===80,'80 unknown values');
check((html.match(/<strong>0\/8<\/strong>/g)||[]).length===10,'ten zero-evidence gates');
check(html.includes('muestra histórica ya se ha utilizado'),'consumed');
check(html.includes('0 observaciones prospectivas'),'zero prospective');
check(html.includes('no demuestra indisponibilidad'),'absence distinct');
for(const f of inventory.funds){
  const card=html.match(new RegExp('<article[^>]+aria-label="'+f.isin+'"[\\s\\S]*?<\\/article>'))?.[0]??'';
  check(card.includes(f.isin),'exact class '+f.isin);
  check((card.match(/>N\/D</g)||[]).length===10,'all unknown '+f.isin);
  check(card.includes(f.issuerInstruction==='T_MINUS_1'?'T−1':'Gestora: T,'),'issuer timing '+f.isin);
  check(card.includes('T+2 documental, no efectiva'),'settlement '+f.isin);
  check(f.brokerPublicSource?card.includes(f.brokerPublicSource):card.includes('No localizado en revisión limitada'),'public evidence '+f.isin);
}
check(html.includes('Verificador offline NAV122 preparado')&&html.includes('no hay captura real activada'),'offline only');
check(!inventory.activation&&!inventory.decisionAuthority&&!inventory.brokerLiveAccountAccess,'readiness only');
check(!/<button|<input|<form/.test(html),'no action controls');
check(html.includes('https://myinvestor.es/ayuda/preguntas-frecuentes/inversion/'),'broker source');
check(readFileSync('src/components/CoreOracleResearchPanel.tsx','utf8').includes('<CoreCausalReadinessNav91/>'),'parent integration');
console.log('PASS NAV121 '+n+' checks, 8 exact class cards / 80 missing fields');
