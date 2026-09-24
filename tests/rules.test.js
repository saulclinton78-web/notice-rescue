const assert=require('assert');
const {deadlineFor,calculateResult}=require('../app.js');

const cases=[
  ['SA +30 days', 'sa-late-filing','2026-09-01','2026-10-01'],
  ['SA leap boundary','sa-late-filing','2028-02-01','2028-03-02'],
  ['MTD submission requires notice date','mtd-late-submission','2026-10-15',null],
  ['MTD payment requires notice date','mtd-late-payment','2026-12-01',null],
  ['unsupported null','other','2026-09-01',null]
];
for(const [name,type,date,expected] of cases){
 const out=deadlineFor(type,new Date(date+'T00:00:00'));
 assert.strictEqual(out?out.toISOString().slice(0,10):null,expected,name);
}
const now='2026-09-24';
const urgent=calculateResult({notice:'sa-late-filing',noticeDate:'2026-09-20',today:now,reason:'hospital'});
assert.strictEqual(urgent.remaining,26);
assert.strictEqual(urgent.kind,'urgent');
assert.strictEqual(urgent.path,'Check reasonable-excuse route');
const past=calculateResult({notice:'sa-late-filing',noticeDate:'2026-08-01',today:now,reason:'money'});
assert.strictEqual(past.kind,'late-window');
assert.strictEqual(past.path,'Do not rely on that reason alone');
const unsupported=calculateResult({notice:'other',noticeDate:'2026-09-01',today:now,reason:'other'});
assert.strictEqual(unsupported.kind,'unsupported');
assert.strictEqual(unsupported.deadline,null);
const mismatch=calculateResult({notice:'sa-late-filing',noticeDate:'2026-09-01',noticeDeadline:'2026-10-05',today:now,reason:'hospital'});
assert.strictEqual(mismatch.deadlineMatch,false);
assert.strictEqual(mismatch.kind,'urgent');
const system=calculateResult({notice:'sa-late-filing',noticeDate:'2026-09-10',today:now,reason:'system'});
assert.ok(system.evidence.some(x=>x.toLowerCase().includes('system')));
const ignorance=calculateResult({notice:'sa-late-filing',noticeDate:'2026-09-10',today:now,reason:'ignorance'});
assert.ok(ignorance.evidence.some(x=>x.toLowerCase().includes('information')));
console.log('Notice Rescue regression suite passed:',cases.length+5,'cases');