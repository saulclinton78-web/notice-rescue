const assert = require('assert');
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
function deadlineFor(notice,d){if(!d)return null;if(['sa-late-filing','mtd-late-submission','mtd-late-payment'].includes(notice))return addDays(d,30);return null}
const base=new Date('2026-09-01T00:00:00');
assert.equal(deadlineFor('sa-late-filing',base).toISOString().slice(0,10),'2026-10-01');
assert.equal(deadlineFor('mtd-late-submission',base).toISOString().slice(0,10),'2026-10-01');
assert.equal(deadlineFor('mtd-late-payment',base).toISOString().slice(0,10),'2026-10-01');
assert.equal(deadlineFor('other',base),null);
console.log('Rules tests passed.');
