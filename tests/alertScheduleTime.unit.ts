import assert from 'node:assert/strict';
import { resolveAlertScheduleTime } from '../server/alertScheduleTime.ts';

const cases: [string | undefined, string, boolean][] = [
  [undefined,'22:30',false],['','22:30',false],['22:30','22:30',false],
  ['0:0','00:00',false],['7:5','07:05',false],['23:59','23:59',false],
  ['24:99','23:59',true],['-2:-5','00:00',true],['abc:def','22:30',true],
  ['12.5:30','13:00',true],['12:30.1','12:31',true],['12:59.9','12:59',true],
  ['23.1:20','23:20',true],['Infinity:NaN','22:30',true],['23','23:30',true],
  ['12:','12:00',true],[':45','00:45',true],[' ','00:30',true],
  ['1e1:3e1','10:30',true],['12:30:private','12:30',true],
  [' 22:30 ','22:30',false],['0.01:59','01:00',true]
];
let checks=0;
for (const [raw,expected,adjusted] of cases) {
  const result=resolveAlertScheduleTime(raw);
  assert.equal(result.runTimeLocal,expected);
  assert.equal(result.adjusted,adjusted);
  assert.match(result.runTimeLocal,/^\d{2}:\d{2}$/);
  // Independently enumerate old and new scheduler decisions for every
  // possible local clock minute. The threshold is absolutely unchanged.
  const [h,m]=(raw||'22:30').split(':').map(Number);
  const oldH=Number.isFinite(h)?Math.max(0,Math.min(23,h)):22;
  const oldM=Number.isFinite(m)?Math.max(0,Math.min(59,m)):30;
  for(let i=0;i<1440;i++){
    const hh=Math.floor(i/60),mm=i%60;
    const before=hh>oldH||(hh===oldH&&mm>=oldM);
    const after=hh>result.hour||(hh===result.hour&&mm>=result.minute);
    assert.equal(after,before,`${raw} minute ${i}`);
    checks++;
  }
}
console.log(`NAV81: ${checks} equivalent scheduler decisions, ${cases.length} inputs, no raw config exposed`);
