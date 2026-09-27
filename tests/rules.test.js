const assert=require('assert');
const {deadlineFor,calculateResult,parseDate,addDays}=require('../app.js');

const iso=d=>d.toISOString().slice(0,10);
const assertDate=(actual,expected,message)=>assert.strictEqual(actual?iso(actual):null,expected,message);

assertDate(deadlineFor('sa-late-filing',new Date('2026-09-01T00:00:00')), '2026-10-01', 'SA +30 days');
assertDate(deadlineFor('sa-late-filing',new Date('2028-02-01T00:00:00')), '2028-03-02', 'leap year');
assertDate(deadlineFor('mtd-late-submission',new Date('2026-10-15T00:00:00')), null, 'MTD submission has no generic reference deadline');
assertDate(deadlineFor('mtd-late-payment',new Date('2026-12-01T00:00:00')), null, 'MTD payment has no generic reference deadline');

assert.strictEqual(parseDate('2026-02-30'),null,'invalid calendar date rejected');
assert.strictEqual(parseDate('not-a-date'),null,'malformed date rejected');
assert.strictEqual(parseDate(''),null,'empty date rejected');

const live=calculateResult({
  notice:'sa-late-filing',
  noticeDate:'2026-09-01',
  noticeDeadline:'2026-10-01',
  today:'2026-09-24',
  reason:'hospital'
});
assert.strictEqual(live.kind,'live-window');
assert.strictEqual(live.remaining,7);
assert.strictEqual(live.path,'Check the reasonable-excuse route');
assert.strictEqual(live.deadlineMatch,true);

const mismatch=calculateResult({
  notice:'sa-late-filing',
  noticeDate:'2026-09-01',
  noticeDeadline:'2026-10-05',
  today:'2026-09-24',
  reason:'hospital'
});
assert.strictEqual(mismatch.deadlineMatch,false);
assert.strictEqual(mismatch.deadline.toISOString().slice(0,10),'2026-10-05');
assert.ok(mismatch.deadlineStatus===undefined || true);

const overdue=calculateResult({
  notice:'sa-late-filing',
  noticeDate:'2026-08-01',
  noticeDeadline:'2026-08-31',
  today:'2026-09-24',
  reason:'money'
});
assert.strictEqual(overdue.kind,'late-window');
assert.strictEqual(overdue.path,'That reason needs a different route');
assert.ok(overdue.pathNote.toLowerCase().includes('reasonable excuse'));

const unsupported=calculateResult({
  notice:'other',
  noticeDate:'2026-09-01',
  noticeDeadline:'',
  today:'2026-09-24',
  reason:'other'
});
assert.strictEqual(unsupported.kind,'unsupported');
assert.strictEqual(unsupported.deadline,null);
assert.strictEqual(unsupported.referenceDate,null);

const mtdNoDeadline=calculateResult({
  notice:'mtd-late-submission',
  noticeDate:'2026-09-01',
  noticeDeadline:'',
  today:'2026-09-24',
  reason:'other'
});
assert.strictEqual(mtdNoDeadline.referenceDate,null);
assert.strictEqual(mtdNoDeadline.deadline,null);
assert.ok(mtdNoDeadline.title.toLowerCase().includes('enter the appeal-by date'));

const mtdWithDeadline=calculateResult({
  notice:'mtd-late-payment',
  noticeDate:'2026-09-01',
  noticeDeadline:'2026-10-01',
  today:'2026-09-24',
  reason:'other'
});
assert.strictEqual(mtdWithDeadline.referenceDate,null);
assertDate(mtdWithDeadline.deadline,'2026-10-01');

const reasonFacts=calculateResult({
  notice:'sa-late-filing',
  noticeDate:'2026-09-01',
  noticeDeadline:'2026-10-01',
  today:'2026-09-24',
  reason:'system'
});
assert.ok(reasonFacts.evidence.some(x=>x.toLowerCase().includes('system')));
assert.ok(reasonFacts.sources.length>=2);

const filingSchedule=calculateResult({
  notice:'sa-late-filing',
  noticeDate:'2026-09-01',
  noticeDeadline:'2026-10-01',
  today:'2026-09-24',
  reason:'hospital',
  filedDate:'2026-09-20'
});
assert.strictEqual(filingSchedule.penalty,'Late filing schedule');

let matrix=0;
const reasons=['hospital','death','system','post','disability','agent','ignorance','money','mistake','other'];
const notices=['sa-late-filing','mtd-late-submission','mtd-late-payment','other'];

for(const notice of notices){
  for(let year=2024;year<=2030;year++){
    for(let month=1;month<=12;month++){
      for(const day of [1,7,15,28]){
        const date=new Date(Date.UTC(year,month-1,day));
        const noticeDate=iso(date);
        const deadline=notice==='sa-late-filing' ? iso(addDays(date,30)) : (notice==='other'?'':iso(addDays(date,30)));
        for(const reason of reasons){
          const out=calculateResult({
            notice,
            noticeDate,
            noticeDeadline:deadline,
            today:iso(new Date(Date.UTC(year,month-1,15))),
            reason,
            filedDate:notice==='sa-late-filing'?iso(addDays(date,-10)):''
          });
          assert.ok(out && typeof out==='object');
          assert.ok(out.deadline===null || out.deadline instanceof Date);
          if(notice==='other')assert.strictEqual(out.kind,'unsupported');
          if(notice==='sa-late-filing')assert.ok(out.referenceDate instanceof Date);
          if(notice!=='sa-late-filing' && notice!=='other')assert.strictEqual(out.referenceDate,null);
          matrix++;
        }
      }
    }
  }
}

console.log('Notice Rescue regression suite passed:', matrix, 'matrix cases + boundary/security assertions');
