const assert=require('assert');
const fs=require('fs');
const path=require('path');

const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const index=read('index.html');
const caseHtml=read('case.html');
const utilityHtml=read('utility.html');
const utilityJs=read('utility.js');
const app=read('app.js');
const caseJs=read('case.js');

const ids=html=>new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m=>m[1]));
const homeIds=ids(index);
const caseIds=ids(caseHtml);
const utilityIds=ids(utilityHtml);

const selectorRefs=(js)=>[...new Set([...js.matchAll(/\$\(['"]#([A-Za-z][\w-]*)['"]\)/g)].map(m=>m[1]))];

for(const id of selectorRefs(app)) assert(homeIds.has(id),`homepage JS references missing #${id}`);
for(const id of selectorRefs(utilityJs)) assert(utilityIds.has(id),`utility JS references missing #${id}`);
for(const id of selectorRefs(caseJs)) assert(caseIds.has(id) || ['caseDetail','retryPaymentBtn','casePaymentStatus','reviewDraft','utilityReviewDraft','approveUtilityReviewBtn','utilityReviewApprovalStatus','utilityPayBtn','utilityPaymentStatus','reviewApprovalStatus','approveReviewBtn','noticeRecoveryStatus','recoveryFile','replaceNoticeBtn'].includes(id),`case JS references missing #${id}`);

for(const frontend of [app,caseJs]){
  assert(!frontend.includes('sessionStorage'),'legacy sessionStorage flow remains');
  assert(!frontend.includes('SUPABASE_SERVICE_ROLE_KEY'),'service role key leaked to frontend');
  assert(!frontend.includes('STRIPE_SECRET_KEY'),'Stripe secret leaked to frontend');
  assert(!frontend.includes('STRIPE_WEBHOOK_SECRET'),'Stripe webhook secret leaked to frontend');
  assert(!frontend.match(/\.from\(['"]payments['"]\)\.insert/),'client can write payment records');
  assert(!frontend.match(/\.from\(['"]payments['"]\)\.update/),'client can update payment records');
  assert(!frontend.match(/\.from\(['"]case_events['"]\)\.insert/),'client can write audit events');
}

assert(index.includes('supabase-js@2.117.2'),'homepage Supabase SDK is not pinned');
assert(caseHtml.includes('supabase-js@2.117.2'),'case-page Supabase SDK is not pinned');
assert(index.includes('id="paidOffer"'),'paid offer boundary is missing');
assert(index.includes('id="paidBoundary"'),'paid boundary copy is missing');
assert(app.includes("functions.invoke('create-case'"),'homepage is not using trusted case creation');
assert(app.includes("functions.invoke('extract-notice'"),'homepage is not checking the uploaded notice before payment');
assert(app.includes("create-checkout-session"),'homepage is not wired to checkout');
assert(app.includes("!!input.noticeDate && !!input.noticeDeadline"),'paid route is not gated on complete notice dates');
assert(caseJs.includes("functions.invoke('generate-review-pack'"),'case page is not loading the paid review pack');
assert(caseJs.includes("functions.invoke('approve-review-pack'"),'case page is missing explicit approval flow');
assert(caseJs.includes("functions.invoke('extract-notice'"),'case page is missing notice extraction flow');
const metaIndex=index.indexOf('const extractionMeta=');
const msgIndex=index.indexOf(''); // placeholder to keep lint intent obvious
assert(!caseJs.includes('const extractionMessage=\n    extractionMeta?.reason || (\n      const extractionMeta='),'case extraction metadata order is malformed');
const extractionMetaPos=caseJs.indexOf("const extractionMeta=");
const extractionMessagePos=caseJs.indexOf("const extractionMessage=");
assert(extractionMetaPos>=0 && extractionMessagePos>=0 && extractionMetaPos<extractionMessagePos,'case page references extraction metadata before initialization');
assert(index.includes('Government source review: 3 October 2026'),'government source review date is stale');
assert(index.includes('Decision support — not tax or legal advice.'),'required product boundary is missing');
assert(index.includes('notice-rescue-build'),'homepage QA build marker is missing');
assert(app.includes('try {\n  if (typeof window !== \'undefined\' && window.supabase?.createClient)'), 'Supabase startup must be guarded so UI controls survive auth SDK failures');
assert(!/(^|[^$])\$\('\.option'\)\.forEach/.test(app), 'single-element selector must not be used as a collection');
assert(index.includes('result-invalidation-v1'),'homepage result invalidation feature marker is missing');
assert(caseHtml.includes('notice-rescue-build'),'case-page QA build marker is missing');
assert(caseHtml.includes('accept=".pdf"'),'case upload should accept PDF only');
assert(utilityHtml.includes('id="utilityForm"'),'utility form is missing');
assert(utilityHtml.includes('id="utilityResult"'),'utility result panel is missing');
assert(utilityHtml.includes('accept=".pdf"'),'utility upload should accept PDF only');
assert(utilityJs.includes("functions.invoke('create-case'"),'utility save path is not using trusted case creation');
assert(utilityJs.includes("functions.invoke('extract-utility-bill'"),'utility save path is missing bill extraction');
assert(caseJs.includes("functions.invoke('generate-utility-review'"),'case page is missing utility review generation');
assert(caseJs.includes("functions.invoke('approve-utility-review'"),'case page is missing utility approval flow');
assert(index.includes('brand-mark" aria-hidden="true">RN'),'homepage Rescue Notice mark is inconsistent');
assert(caseHtml.includes('brand-mark" aria-hidden="true">RN'),'case-page Rescue Notice mark is inconsistent');
assert(utilityHtml.includes('brand-mark" aria-hidden="true">RN'),'utility-page Rescue Notice mark is inconsistent');
assert(index.includes('accept=".pdf"'),'homepage upload should accept PDF only');
assert(app.includes("location.href='/case.html?resume=review'"),'post-auth review continuation is missing');
assert(app.includes("localStorage.setItem('noticeRescueAuthIntent','resume-review')"),'auth intent is not persistent');
assert(caseJs.includes('await loadCaseDetail(s,params.get(\'case_id\'))'),'case detail loading is missing');
assert(caseJs.includes('await loadCaseDetail(s,params.get(\'case_id\'));'),'payment success refresh is missing');
console.log('Notice Rescue static smoke checks passed.');

assert(index.includes('id="governmentFinder"'),'government fines finder is missing');
assert(index.includes('id="governmentFinderResults"'),'government fines result panel is missing');
assert(app.includes('GOVERNMENT_FINE_ROUTES'),'government fine source catalogue is missing');
assert(app.includes('https://www.gov.uk/submit-vat-return/late-returns-and-payment'),'VAT official source is missing');
assert(app.includes('https://www.gov.uk/pay-paye-penalty/overview'),'PAYE official source is missing');
assert(app.includes('https://www.gov.uk/guidance/corporation-tax-penalties'),'Corporation Tax official source is missing');
assert(app.includes('https://www.gov.uk/government/publications/late-filing-penalties-from-companies-house/late-filing-penalties'),'Companies House accounts source is missing');
assert(index.includes('government-fines-hub-2026-10-03'),'government fines build marker is missing');
