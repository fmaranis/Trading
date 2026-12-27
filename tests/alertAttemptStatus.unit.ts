import assert from 'node:assert/strict';
import { projectAlertAttempt } from '../server/alertAttemptStatus';
const old='2026-12-24T21:30:00.000Z',now='2026-12-27T21:30:00.000Z';
for(const [state,expected] of [
 [{},'NOT_CONFIRMED'],[{lastAttemptAt:now,lastSuccessAt:old,lastError:'secret'},'FAILED'],[{lastAttemptAt:now,lastSuccessAt:old,lastError:null},'NO_COMPLETION_RECORDED'],[{lastAttemptAt:now,lastSuccessAt:now,lastError:null},'SUCCEEDED'],[{lastAttemptAt:now,lastSuccessAt:'2026-12-27T21:30:01.000Z'},'SUCCEEDED'],[{lastAttemptAt:now,lastSuccessAt:'secret'},'NO_COMPLETION_RECORDED'],[{lastAttemptAt:'private info',lastSuccessAt:now,lastError:'secret'},'NOT_CONFIRMED'],[{lastAttemptAt:'2026-02-31T00:00:00.000Z'},'NOT_CONFIRMED'],[{lastAttemptAt:now,lastSuccessAt:now,lastError:'secret'},'FAILED']
] as const){const value=projectAlertAttempt(state);assert.equal(value.lastAttemptOutcome,expected);assert.doesNotMatch(JSON.stringify(value),/secret|private info/);}
assert.deepEqual(projectAlertAttempt({lastAttemptAt:now,lastRunLocalDate:'2026-12-27'}),{lastAttemptAt:now,lastRunLocalDate:'2026-12-27',lastAttemptOutcome:'NO_COMPLETION_RECORDED'});
assert.equal(projectAlertAttempt({lastRunLocalDate:'2026-02-31'}).lastRunLocalDate,null);
console.log('PASS 20 read-only scheduler timing/attempt checks');
