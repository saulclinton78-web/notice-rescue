const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const index=read('index.html');
const caseHtml=read('case.html');
const app=read('app.js');
const caseJs=read('case.js');

const ids=html=>new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]));
const homeIds=ids(index);
const caseIds=ids(caseHtml);

const homeRefs=[...new Set([...app.matchAll(/#([A-Za-z][\w-]*)/g)].map(m=>m[1]))]
  .filter(id=>!['faeaea','caseDetail'].includes(id));
for(const id of homeRefs)assert(homeIds.has(id),`homepage JS references missing #${id}`);

const caseRefs=[...new Set([...caseJs.matchAll(/#([A-Za-z][\w-]*)/g)].map(m=>m[1]))]
  .filter(id=>!['caseDetail','retryPaymentBtn','casePaymentStatus'].includes(id));
for(const id of caseRefs)assert(caseIds.has(id),`case JS references missing #${id}`);

for(const frontend of [app,caseJs]){
  assert(!frontend.includes('sessionStorage'),'legacy sessionStorage flow remains');
  assert(!frontend.includes('SUPABASE_SERVICE_ROLE_KEY'),'service role key leaked to frontend');
  assert(!frontend.includes('STRIPE_SECRET_KEY'),'Stripe secret leaked to frontend');
  assert(!frontend.includes('STRIPE_WEBHOOK_SECRET'),'Stripe webhook secret leaked to frontend');
  assert(!frontend.includes(".from('cases').insert"),'client can bypass trusted case creation');
  assert(!frontend.includes(".from('payments').insert"),'client can write payment records');
}

assert(index.includes('supabase-js@2.117.2'),'homepage Supabase SDK is not pinned');
assert(caseHtml.includes('supabase-js@2.117.2'),'case-page Supabase SDK is not pinned');
assert(app.includes("functions.invoke('create-case'"),'homepage is not using trusted case creation');
assert(caseJs.includes("functions.invoke('create-case'"),'case page is not using trusted case creation');
assert(index.includes('id="paidOffer"'),'paid offer boundary is missing');
assert(app.includes("STATE.notice==='sa-late-filing' && r.kind!=='unsupported' && r.deadlineMatch!==false"),'supported paid-flow gate is missing');
assert(caseJs.includes("generate-review-pack"),'case page is not loading the paid review pack');
assert(caseJs.includes("approve-review-pack"),'case page is missing explicit approval flow');
assert(app.includes("Checking the PDF before payment"),'homepage is not checking the notice before payment');
assert(caseJs.includes("Checking the PDF before payment"),'case page is not checking the notice before payment');
assert(index.includes("Last rules review: 27 September 2026"),'rules review date is stale');
assert(index.includes('Decision support — not tax or legal advice.'),'required product boundary is missing');
assert(index.includes('Last rules review:'),'rules review date is not visible');

console.log('Notice Rescue site smoke tests passed.');
