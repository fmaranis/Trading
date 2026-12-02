import assert from 'node:assert/strict';
import { anchorQueryEnd, assertCompleteResearchSession } from '../scripts/forwardRiskCollectionIntegrity';

assert.equal(anchorQueryEnd('2027-03-30', '2027-03-31'), '2027-03-30');
assert.equal(anchorQueryEnd('2027-04-01', '2027-03-31'), '2027-04-01');
assert.equal(anchorQueryEnd('2027-05-01', '2027-03-31'), '2027-04-14');
const date = '2027-03-31';
const row = { assetId: 'A', accepted: true, real: true, asOfDate: date, gatePresent: true };
const ok = [row, { ...row, assetId: 'B' }];
const check = (rows = ok, available = true) => assertCompleteResearchSession(date, ['A', 'B'], available, rows);
assert.doesNotThrow(() => check());
assert.throws(() => check(ok, false), /CONTEXT_UNAVAILABLE/);
assert.throws(() => check([row]), /COVERAGE_INVALID/);
assert.throws(() => check([row, row]), /COVERAGE_INVALID/);
for (const patch of [{accepted:false}, {real:false}, {asOfDate:'2027-03-30'}, {asOfDate:'2027-04-01'}, {gatePresent:false}]) {
  assert.throws(() => check([row, {...ok[1], ...patch}]), /SESSION_INCOMPLETE/);
}
console.log('forwardRiskCollectionIntegrity.unit: PASS');
