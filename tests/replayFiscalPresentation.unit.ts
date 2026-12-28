import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REPLAY_FISCAL_METHOD_NOTICE, replayWorkerFailurePresentation } from '../src/components/replayFiscalPresentation';
const cases = {
  REPLAY_EXECUTION_BATCH_DATE_MISMATCH: 'venta posterior',
  REPLAY_EXECUTION_DECISION_OVERLAP: 'efectivo',
  REPLAY_FISCAL_TRANSFER_ROTATION_CASH_CONFLICT: 'mismo efectivo',
  REPLAY_FISCAL_TRANSFER_UNCONSUMED_RESERVE: 'efectivo reservado',
  REPLAY_FISCAL_LOT_UNITS_NOT_COVERED: 'lotes fiscales',
  REPLAY_FISCAL_TRANSFER_INVALID_ALLOCATION: 'base fiscal',
  REPLAY_FISCAL_BUY_UNITS_MISMATCH: 'unidades compradas',
};
for(const [code, wording] of Object.entries(cases)) {
 const coreFiles = ['src/investment/decision/dynamicHistoricalReplayCore.ts','src/investment/decision/replayFiscalLots.ts'];
 assert.ok(coreFiles.some(path => readFileSync(path,'utf8').includes(code)),code);
 const failure = replayWorkerFailurePresentation(code,'2024-06-30','2024-05-31');
 assert.ok(failure.error.toLowerCase().includes(wording));assert.ok(failure.error.includes(code));
 assert.ok(failure.error.includes('2024-06-30')&&failure.error.includes('2024-05-31'));
 assert.match(failure.error,/no incluye el tramo fallido/);assert.match(failure.progress,/detenido/);
 const none = replayWorkerFailurePresentation(code);assert.match(none.error,/No hay un resultado válido/);assert.doesNotMatch(none.error,/undefined/);
}
for(const error of ['NETWORK_OFFLINE','constructor','__proto__']) assert.ok(replayWorkerFailurePresentation(error).error.includes(error));
for(const expected of ['mismo día','fecha fiscales de origen','entrada de mercado','No se ha comprobado','plazo real','no se recalculan'])assert.ok(REPLAY_FISCAL_METHOD_NOTICE.includes(expected),expected);
const component=readFileSync('src/components/HistoricalReplayProgressivePanel.tsx','utf8');const branch=component.slice(component.indexOf("else if (response.type === 'ERROR')"),component.indexOf('worker.onerror'));
assert.match(branch,/setMessage\(failure\.progress\)/);assert.match(branch,/setAutoRunning\(false\)/);assert.match(branch,/clearTimeout/);assert.doesNotMatch(branch,/persist\(|setCheckpoints\(|setSummary\(|finishWorkerResult\(/);assert.match(component,/role="alert"/);assert.match(component,/scenario\.simulationMode === 'CUSTODIA_ENGINE'.*REPLAY_FISCAL_METHOD_NOTICE/);
console.log('NAV94 fiscal diagnostic presentation PASS (7 real guards, unknowns, no prior result, previous checkpoint retained, no engine mutation)');

import {readReplayChronologyDiagnostic,replayChronologyError} from '../src/investment/decision/replayChronologyDiagnostic';
const batch='REPLAY_EXECUTION_BATCH_DATE_MISMATCH:2020-10-28:2020-10-30:2020-11-01';
const overlap='REPLAY_EXECUTION_DECISION_OVERLAP:2020-10-28:2020-11-01:2020-10-30';
const details=(code:string)=>replayWorkerFailurePresentation(code,'2020-11-04','2020-10-27');
assert.deepEqual(readReplayChronologyDiagnostic(batch),{code:'REPLAY_EXECUTION_BATCH_DATE_MISMATCH',decisionDate:'2020-10-28',batchDate:'2020-10-30',conflictDate:'2020-11-01'});
for(const phrase of ['Decisión: 2020-10-28','Fecha prevista del lote: 2020-10-30','En la serie histórica, al menos una valoración tiene fecha 2020-11-01','no incluye el tramo fallido'])assert.ok(details(batch).error.includes(phrase));
for(const phrase of ['Decisión anterior: 2020-10-28','Ejecución pendiente: 2020-11-01','Nueva revisión: 2020-10-30','No se ha simulado la ejecución'])assert.ok(details(overlap).error.includes(phrase));
assert.equal(replayChronologyError('REPLAY_EXECUTION_DECISION_OVERLAP','2020-10-28','2020-11-01','2020-10-30').message,overlap);
for(const message of [batch+':PRIVATE_PAYLOAD','REPLAY_EXECUTION_BATCH_DATE_MISMATCH:2020-02-30:2020-03-01:2020-03-02','REPLAY_EXECUTION_BATCH_DATE_MISMATCH:2020-10-30:2020-10-29:2020-11-01','REPLAY_EXECUTION_DECISION_OVERLAP:2020-10-28:2020-11-01:2020-11-02','REPLAY_EXECUTION_DECISION_OVERLAP:bad']){
 assert.equal(readReplayChronologyDiagnostic(message),null);assert.doesNotMatch(details(message).error,/PRIVATE_PAYLOAD|Decisión anterior:|Fecha prevista del lote:|2020-02-30|2020-11-02/);assert.match(details(message).error,/Cálculo|no pudo completarse/);
}
assert.equal(replayChronologyError('REPLAY_EXECUTION_DECISION_OVERLAP','2020-10-28','2020-11-01','2020-11-01').message,'REPLAY_EXECUTION_DECISION_OVERLAP');
console.log('NAV98 date-only chronology diagnostics PASS, invalid suffixes not echoed');
