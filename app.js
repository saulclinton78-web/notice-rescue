const SUPABASE_URL = 'https://gdxavpuhaevplwanutfo.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_P_5JOkz_7eA9WV9-UY_Gow_JzX4WftM';
const PRODUCTION_APP_URL = 'https://notice-rescue.vercel.app';
let supabaseClient = null;
try {
  if (typeof window !== 'undefined' && window.supabase?.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }
} catch (error) {
  // A broken/blocked auth SDK must not take down the free browser tools.
  console.warn('Rescue Notice account service could not initialise:', error);
}
const STATE = { notice: 'sa-late-filing' };
const SOURCES = {
  appeal: {key:'GOV-TAX-PENALTY-001', label:'HMRC — disagree with a penalty', url:'https://www.gov.uk/tax-appeals/penalty', checked:'2026-09-27'},
  excuse: {key:'GOV-TAX-EXCUSE-001', label:'HMRC — reasonable excuses', url:'https://www.gov.uk/tax-appeals/reasonable-excuses', checked:'2026-09-27'},
  sa: {key:'GOV-SA-PENALTIES-001', label:'HMRC — Self Assessment penalties', url:'https://www.gov.uk/self-assessment-tax-returns/penalties', checked:'2026-09-27'},
  mtd: {key:'GOV-MTD-IT-PENALTIES-001', label:'HMRC — Making Tax Digital Income Tax penalties', url:'https://www.gov.uk/guidance/penalties-for-making-tax-digital-for-income-tax', checked:'2026-09-27'}
};
const REASON_CLASS = {hospital:'potential-reason', death:'potential-reason', system:'potential-reason', post:'potential-reason', disability:'potential-reason', agent:'potential-reason', ignorance:'potential-reason', money:'not-reason', mistake:'not-reason', other:'uncertain'};
const $ = s => document.querySelector(s); const $$ = s => [...document.querySelectorAll(s)]; const pad = n => String(n).padStart(2,'0');
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; const parseDate = value => { if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null; const d = new Date(`${value}T00:00:00`); return Number.isNaN(d.getTime()) || iso(d) !== value ? null : d; };
const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; }; const diffDays = (a,b) => Math.round((a-b)/86400000);
const fmt = d => new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}).format(d);
function deadlineFor(notice, noticeDate) {
  if (!noticeDate) return null;
  // Deterministic 30-day reference calculation is currently limited to the
  // supported Self Assessment/direct-tax penalty path. MTD cases require the
  // appeal-by date stated on the customer's notice until the specific notice
  // classes are separately verified and regression-tested.
  if (notice === 'sa-late-filing') return addDays(noticeDate,30);
  return null;
}
function classifyReason(reason) { return REASON_CLASS[reason] || 'uncertain'; }
function selfAssessmentPenaltyContext(filedDate) { if (!filedDate) return {headline:'Initial £100 penalty', detail:'Later charges can apply if the return remains outstanding. HMRC lists daily £10 penalties after 3 months, then further percentage/minimum charges at 6 and 12 months.'}; return {headline:'Late filing schedule', detail:'HMRC’s standard schedule is £100 initially; after 3 months up to £10/day (maximum £900); after 6 months a further 5% of tax due or £300 minimum; after 12 months another 5% or £300 minimum.'}; }
function calculateResult(input) {
  const noticeDate = parseDate(input.noticeDate);
  const noticeDeadline = parseDate(input.noticeDeadline);
  const today = parseDate(input.today || todayISO());
  const referenceDate = deadlineFor(input.notice, noticeDate);
  const deadline = noticeDeadline || referenceDate;
  const reasonClass = classifyReason(input.reason);
  const deadlineMatch = noticeDeadline && referenceDate ? iso(noticeDeadline) === iso(referenceDate) : null;
  if (input.notice === 'other') return {kind:'unsupported', title:'This notice is outside the cases we support', summary:'We would rather stop here than force your notice into the wrong route. Start with the appeal instructions printed on the notice and consider a qualified tax professional for the next step.', deadline:null, referenceDate:null, deadlineMatch:null, path:'Professional route', pathNote:'This notice is outside our supported scope.', penalty:'—', evidence:['The full HMRC notice','Any earlier HMRC correspondence','Your filing/payment records'], avoid:['Do not invent a reasonable excuse','Do not rely on a generic template without checking the notice'], sources:[SOURCES.appeal]};
  const remaining = deadline && today ? diffDays(deadline,today) : null; const urgency = remaining == null ? 'unknown' : remaining < 0 ? 'late-window' : remaining <= 7 ? 'urgent' : 'live-window';
  let path = 'Review the notice'; let pathNote = 'The facts entered are not enough to determine a challenge path.'; const evidence = ['The HMRC notice itself and any pages explaining how to appeal','Proof of when you became aware of the issue','Your filing/payment confirmation or submission receipt']; const avoid = ['Do not invent events or evidence','Do not assume HMRC will cancel the penalty'];
  let title = input.notice === 'sa-late-filing'
    ? (urgency==='urgent' ? 'Act now: the usual 30-day window is close' : urgency==='late-window' ? 'The usual 30-day window has passed' : 'Your notice is inside the usual review window')
    : (noticeDeadline ? 'Check the deadline printed on your notice' : 'Enter the appeal-by date from your notice');
  let summary = input.notice === 'sa-late-filing'
    ? 'For this Self Assessment route, the usual starting point is 30 days from the penalty date. We still treat the date printed on your notice as the customer-facing deadline.'
    : 'For this MTD route, use the appeal-by date shown on the actual notice. We have not filled in a generic deadline because the exact notice class needs its own rule check.'; let penalty = '—'; let sources = [SOURCES.appeal, SOURCES.excuse];
  if (input.notice === 'sa-late-filing') {
    const ctx = selfAssessmentPenaltyContext(input.filedDate); penalty = ctx.headline; path = reasonClass === 'potential-reason' ? 'Check the reasonable-excuse route' : reasonClass === 'not-reason' ? 'That reason needs a different route' : 'Get the facts together first'; pathNote = reasonClass === 'potential-reason' ? 'This sort of circumstance can matter, but the evidence and the timing are what make the explanation credible.' : reasonClass === 'not-reason' ? 'HMRC does not treat that reason as a reasonable excuse on its own, so do not build your response around it.' : 'We do not have enough information to choose a safe route yet.';
    if (reasonClass === 'potential-reason') evidence.push('Contemporaneous evidence of the event: hospital/discharge records, correspondence, system incident evidence, or other documents showing what prevented compliance'); if (input.reason === 'agent') evidence.push('What you were told by the person or firm who was meant to file, plus your instructions/engagement evidence'); if (input.reason === 'ignorance') evidence.push('What information you received about the obligation and when you first became aware of it'); if (input.reason === 'money') evidence.push('Your payment history and current position — but note this is not itself a reasonable excuse under HMRC guidance'); sources.push(SOURCES.sa);
  } else if (input.notice === 'mtd-late-submission') { penalty = '£200 after the applicable points threshold'; path = 'Check how the penalty points apply'; pathNote = 'For 2026–27, HMRC says there are no penalty points for late quarterly updates. The exact notice still needs checking before you decide what to challenge.'; evidence.push('Your MTD penalty-point history or HMRC account record','The relevant quarterly-update or tax-return deadline'); sources = [SOURCES.mtd, SOURCES.appeal];
  } else if (input.notice === 'mtd-late-payment') { penalty = 'Time-based late-payment penalty'; path = 'Check the payment dates and appeal route'; pathNote = 'There are specific first-year rules around when late-payment penalties begin. Your notice and payment dates need to be checked together.'; evidence.push('Tax amount due and payment date','Any payment-plan or bank evidence','The MTD tax year and whether this is your first year under the new rules'); sources = [SOURCES.mtd, SOURCES.appeal]; }
  return {kind:urgency,title,summary,deadline,referenceDate,deadlineMatch,path,pathNote,penalty,evidence,avoid,sources,remaining,noticeDeadline};
}
if (typeof document !== 'undefined') {
  function setDefaultDates() { $('#noticeDate').value = ''; $('#noticeDeadline').value = ''; }
  function renderClock() {
    const noticeDate = parseDate($('#noticeDate').value);
    const printedDeadline = parseDate($('#noticeDeadline').value);
    const referenceDeadline = deadlineFor(STATE.notice, noticeDate);
    const deadline = printedDeadline || referenceDeadline;
    if (!deadline) {
      $('#deadlineText').textContent = 'Enter the appeal-by date printed on your notice.';
      $('#clockChip').textContent='—';
      $('#clockChip').className='clock-chip';
      return;
    }
    const delta = diffDays(deadline,new Date(`${todayISO()}T00:00:00`));
    const sourceLabel = printedDeadline ? 'notice date' : 'reference calculation';
    $('#deadlineText').textContent = `${fmt(deadline)} · ${delta >= 0 ? `${delta} day${delta===1?'':'s'} remaining` : `${Math.abs(delta)} day${Math.abs(delta)===1?'':'s'} past`} · ${sourceLabel}`;
    $('#clockChip').textContent = delta < 0 ? 'PAST' : delta <= 7 ? 'URGENT' : 'LIVE';
    $('#clockChip').className = `clock-chip ${delta<0?'bad':delta<=7?'warn':'good'}`;
  }
  function invalidateResults(){
    const results=$('#results');
    if(results && !results.classList.contains('hidden')){
      results.classList.add('hidden');
      $('#progress').textContent='Step 1 of 4';
      $('#paidStatus').textContent='';
      $('#paidOffer')?.classList.add('hidden');
      location.hash='checker';
    }
  }
  $$('.option').forEach(btn => btn.addEventListener('click', () => { $$('.option').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); STATE.notice=btn.dataset.notice; invalidateResults(); renderClock(); }));
  $('#noticeDate').addEventListener('change', ()=>{invalidateResults();renderClock();});
  $('#noticeDeadline').addEventListener('change', invalidateResults);
  $('#reason').addEventListener('change', invalidateResults);
  $('#filedDate').addEventListener('change', invalidateResults);
  $('#checkBtn').addEventListener('click', () => { const input = {notice:STATE.notice, noticeDate:$('#noticeDate').value, noticeDeadline:$('#noticeDeadline').value, today:todayISO(), reason:$('#reason').value, filedDate:$('#filedDate').value}; const r = calculateResult(input); $('#statusPill').textContent = r.kind==='unsupported' ? 'WE STOPPED HERE' : r.kind==='late-window' ? 'DEADLINE NEEDS ATTENTION' : 'WE CHECKED THE BASICS'; $('#statusPill').className = `status-pill ${r.kind==='unsupported'||r.kind==='late-window'?'danger':''}`; $('#resultTitle').textContent=r.title; $('#resultSummary').textContent=r.summary; $('#resultDeadline').textContent=r.deadline?fmt(r.deadline):'Not calculated'; $('#deadlineStatus').textContent = r.deadline ? (r.deadlineMatch === false ? 'The dates do not line up. Follow the notice and use a human review route rather than guessing.' : r.noticeDeadline ? (r.remaining<0 ? 'The date on the notice has passed. Check the notice instructions and late-appeal route.' : (r.remaining + ' days remain against the date you entered.')) : (r.remaining<0 ? 'The reference date has passed and the notice deadline was not entered.' : (r.remaining + ' days remain on the reference calculation.'))) : 'We stopped because this notice is outside our supported cases.'; $('#resultPath').textContent=r.path; $('#pathNote').textContent=r.pathNote; $('#penaltyContext').textContent=r.penalty; $('#evidenceList').innerHTML=r.evidence.map(x=>`<li>${x}</li>`).join(''); $('#avoidList').innerHTML=r.avoid.map(x=>`<li>${x}</li>`).join(''); $('#sourceList').innerHTML=r.sources.map(s=>`<a class="source-item" href="${s.url}" target="_blank" rel="noopener noreferrer"><span>${s.label}</span><small>${s.key||'HMRC source'} · checked ${s.checked||'—'}</small></a>`).join(''); const paidOffer=$('#paidOffer');
  const paidBoundary=$('#paidBoundary');
  const paidReasons=new Set(['hospital','death','system','post','disability','agent','ignorance']);
  const paidAllowed=STATE.notice==='sa-late-filing' && r.kind!=='unsupported' && r.deadlineMatch!==false && !!input.noticeDate && !!input.noticeDeadline && paidReasons.has(input.reason);
  if(paidOffer) paidOffer.classList.toggle('hidden',!paidAllowed);
  if(paidBoundary) paidBoundary.textContent=paidAllowed ? 'Your case stays within the current supported paid route.' : 'The free check is available here, but the paid review currently supports Self Assessment late-filing notices only. We will not take payment for a route we cannot safely complete.';
  $('#results').classList.remove('hidden'); $('#progress').textContent='Step 4 of 4'; location.hash='results'; document.getElementById('results').scrollIntoView({behavior:'smooth',block:'start'}); });
  $('#resetBtn').addEventListener('click',()=>{ invalidateResults(); document.getElementById('checker').scrollIntoView({behavior:'smooth'}); }); $('#printBtn').addEventListener('click',()=>window.print());
  async function getSession() { if (!supabaseClient) return null; const {data} = await supabaseClient.auth.getSession(); return data.session; }
  async function openAuth(prefill=true) {
    $('#authModal').classList.remove('hidden');
    if(prefill){
      const savedEmail=localStorage.getItem('noticeRescueAuthEmail');
      if(savedEmail && !$('#authEmail').value) $('#authEmail').value=savedEmail;
    }
    $('#authEmail').focus();
  }
  $('#accountBtn').addEventListener('click', async ()=>{ const s=await getSession(); if(s){ location.href='/case.html'; } else { localStorage.setItem('noticeRescueAuthIntent','case'); openAuth(); } }); $('#authClose').addEventListener('click', ()=>$('#authModal').classList.add('hidden')); $('#authModal').addEventListener('click', e=>{ if(e.target.id==='authModal') $('#authModal').classList.add('hidden'); });
  let authCooldownTimer=null;
  function startAuthCooldown(seconds){
    clearInterval(authCooldownTimer);
    const until=Date.now()+seconds*1000;
    localStorage.setItem('noticeRescueAuthCooldownUntil',String(until));
    const tick=()=>{
      const left=Math.max(0,Math.ceil((until-Date.now())/1000));
      if(left===0){
        clearInterval(authCooldownTimer);
        localStorage.removeItem('noticeRescueAuthCooldownUntil');
        $('#authSend').disabled=false;
        return;
      }
      $('#authSend').disabled=true;
      const mins=Math.floor(left/60), secs=left%60;
      $('#authStatus').textContent=`Email sending is cooling down. Try again in ${mins ? mins+'m ' : ''}${secs}s.`;
    };
    tick();
    authCooldownTimer=setInterval(tick,1000);
  }
  function restoreAuthCooldown(){
    const until=Number(localStorage.getItem('noticeRescueAuthCooldownUntil')||0);
    if(until>Date.now()) startAuthCooldown(Math.ceil((until-Date.now())/1000));
    else localStorage.removeItem('noticeRescueAuthCooldownUntil');
  }
  $('#authSend').addEventListener('click', async ()=>{
    const email=$('#authEmail').value.trim();
    if(!email){ $('#authStatus').textContent='Enter your email address.'; return; }
    if(!supabaseClient){ $('#authStatus').textContent='Account service is temporarily unavailable.'; return; }
    const cooldownUntil=Number(localStorage.getItem('noticeRescueAuthCooldownUntil')||0);
    if(cooldownUntil>Date.now()){ restoreAuthCooldown(); return; }
    const lastSent=Number(localStorage.getItem('noticeRescueAuthLastSent')||0);
    if(Date.now()-lastSent<60000){
      startAuthCooldown(Math.ceil((60000-(Date.now()-lastSent))/1000));
      return;
    }
    localStorage.setItem('noticeRescueAuthEmail',email);
    $('#authSend').disabled=true;
    $('#authStatus').textContent='Sending a fresh secure sign-in link…';
    const {error}=await supabaseClient.auth.signInWithOtp({
      email,
      options:{emailRedirectTo:PRODUCTION_APP_URL+'/', shouldCreateUser:true}
    });
    localStorage.setItem('noticeRescueAuthLastSent',String(Date.now()));
    if(error){
      if(error.status===429 || error.code==='over_email_send_rate_limit'){
        startAuthCooldown(3600);
        $('#authStatus').textContent='Supabase email sending is temporarily rate-limited. Do not keep retrying; wait for the limit to reset or use an already-issued sign-in link.';
      } else {
        $('#authStatus').textContent=error.message;
        $('#authSend').disabled=false;
      }
    } else {
      $('#authStatus').textContent='Fresh link sent. Use the newest email only, and open the link once in the same browser.';
      startAuthCooldown(60);
    }
  });
  async function saveCaseAndContinue() {
 const cta=$('#paidCta');
 if(cta?.dataset.busy==='1') return;
 if(cta) { cta.dataset.busy='1'; cta.disabled=true; }
 try {
 const session=await getSession();
 if(!session){
   const input={notice:STATE.notice,noticeDate:$('#noticeDate').value,noticeDeadline:$('#noticeDeadline').value,today:todayISO(),reason:$('#reason').value,filedDate:$('#filedDate').value};
   const assessment=calculateResult(input);
   localStorage.setItem('noticeRescuePendingCase',JSON.stringify({...input,assessment}));
   localStorage.setItem('noticeRescueAuthIntent','resume-review');
   await openAuth();
   $('#authStatus').textContent='After you sign in, you will return to your private case page to upload the notice.';
   return;
 }
 const paidStatus=$('#paidStatus'); const file=$('#noticeFile')?.files?.[0];
 if(!file){ paidStatus.textContent='Please upload the HMRC notice first.'; $('#noticeFile').focus(); return; }
 if((file.type&&file.type!=='application/pdf') && !/\.pdf$/i.test(file.name)){ paidStatus.textContent='At this stage we accept PDF notices only.'; return; }
 if(file.size>12*1024*1024){ paidStatus.textContent='That file is too large. Please use a file under 12MB.'; return; }
 const input={notice:STATE.notice,noticeDate:$('#noticeDate').value,noticeDeadline:$('#noticeDeadline').value,today:todayISO(),reason:$('#reason').value,filedDate:$('#filedDate').value};
 const result=calculateResult(input);
 paidStatus.textContent='Creating your private case…';
 const {data:createData,error:createError}=await supabaseClient.functions.invoke('create-case',{
   body:{notice:STATE.notice,noticeDate:input.noticeDate,noticeDeadline:input.noticeDeadline,today:input.today,reason:input.reason,filedDate:input.filedDate,assessment:result}
 });
 if(createError || !createData?.case_id){ paidStatus.textContent='We could not create the case yet. Please try again.'; return; }
 const caseId=createData.case_id;
 const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
 const path=`${session.user.id}/${caseId}/${Date.now()}-${safeName}`;
 const {error:uploadError}=await supabaseClient.storage.from('case-documents').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
 if(uploadError){ paidStatus.textContent='The private case is saved, but the notice could not be uploaded. You can retry from the case page.'; return; }
 const {error:docError}=await supabaseClient.from('case_documents').insert({case_id:caseId,owner_id:session.user.id,storage_path:path,filename:file.name,mime_type:file.type||null,file_size:file.size,document_role:'notice',extraction_status:'pending'});
 if(docError){ await supabaseClient.storage.from('case-documents').remove([path]); paidStatus.textContent='The private case is saved, but we could not finish the notice record. You can retry from the case page.'; return; }
 paidStatus.textContent='Checking the PDF before payment…';
 const extraction=await supabaseClient.functions.invoke('extract-notice',{body:{case_id:caseId}});
 if(extraction.error || extraction.data?.status!=='complete'){
   const message=extraction.data?.reason || (extraction.error?.message || 'We stopped before payment because the notice could not be safely read.');
   paidStatus.textContent=message+' No payment has been taken. Your private case is saved.';
   return;
 }
 paidStatus.textContent='Opening secure checkout…';
 const {data:{session:activeSession}}=await supabaseClient.auth.getSession();
 const fnUrl=`${SUPABASE_URL}/functions/v1/create-checkout-session`;
 const checkout=await fetch(fnUrl,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${activeSession.access_token}`,'apikey':SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({case_id:caseId})});
 const checkoutData=await checkout.json().catch(()=>({}));
 if((!checkout.ok && checkoutData?.error!=='checkout_already_created') || !checkoutData.checkout_url){
   paidStatus.textContent=checkoutData?.error==='payment_provider_not_configured'?'Secure checkout is not configured yet. Your private case is saved; we will finish payment setup before taking payment.':checkoutData?.error==='payment_processing'?'A previous payment is still being processed. Do not pay again yet.':'We could not open secure checkout yet.';
   return;
 }
 window.location.href=checkoutData.checkout_url;
 } catch(e) {
   $('#paidStatus').textContent='Something went wrong while opening the private case. Please try again.';
 } finally {
   if(cta) { cta.dataset.busy=''; cta.disabled=false; }
 }
}
  async function refreshAuthUi(showMessage=false){
    if(!supabaseClient) return null;
    const {data,error}=await supabaseClient.auth.getSession();
    const session=data?.session||null;
    $('#accountBtn').textContent=session?'My case':'Sign in';
    if(session){
      $('#authModal').classList.add('hidden');
    }
    if(session && showMessage){
      $('#authBanner').classList.remove('hidden');
      $('#authBannerTitle').textContent='You are signed in.';
      $('#authBannerText').textContent='Your private Rescue Notice case area is ready.';
    } else if(!session && showMessage){
      $('#authBanner').classList.remove('hidden');
      $('#authBannerTitle').textContent='Sign-in did not complete.';
      $('#authBannerText').textContent=error?.message || 'The link may have expired or the redirect settings may need checking.';
      $('#authBanner').style.background='#faeaea';
      $('#authBanner').style.color='#6f1d1d';
    }
    return session;
  }
  $('#authBannerClose').addEventListener('click', ()=>$('#authBanner').classList.add('hidden'));
  $('#paidCta').addEventListener('click', saveCaseAndContinue);
  $('#paymentClose').addEventListener('click', ()=>$('#paymentModal').classList.add('hidden'));
  $('#paymentModal').addEventListener('click', e=>{ if(e.target.id==='paymentModal') $('#paymentModal').classList.add('hidden'); });
  async function verifyPaymentReturn(){
    const params=new URLSearchParams(location.search);
    if(!params.get('payment') || !params.get('case_id') || !supabaseClient) return;
    const paymentState=params.get('payment');
    if(paymentState==='cancelled'){
      $('#paymentModal').classList.remove('hidden');
      $('#paymentTitle').textContent='Checkout cancelled';
      $('#paymentStatus').textContent='No payment was taken. Your private case is still saved, so you can return to the case area and try again when you are ready.';
      return;
    }
    if(paymentState!=='success') return;
    $('#paymentModal').classList.remove('hidden');
    const session=await getSession();
    if(!session){ $('#paymentStatus').textContent='Sign in to verify the payment against your private case.'; return; }
    const caseId=params.get('case_id');
    for(let attempt=0;attempt<6;attempt++){
      const {data:payment,error}=await supabaseClient.from('payments').select('status,paid_at,amount_pence').eq('case_id',caseId).order('created_at',{ascending:false}).limit(1).maybeSingle();
      if(error){ $('#paymentStatus').textContent='We could not verify the payment record yet. Do not pay again; try again shortly.'; return; }
      if(payment?.status==='paid'){
        $('#paymentTitle').textContent='Review payment verified';
        $('#paymentStatus').textContent='Your £39 payment is recorded. Your private case is now in the review queue.';
        return;
      }
      if(attempt<5){
        $('#paymentTitle').textContent='Payment still verifying';
        $('#paymentStatus').textContent='We have your return from checkout. Waiting for the payment confirmation; do not pay again.';
        await new Promise(resolve=>setTimeout(resolve,2000));
      }
    }
    $('#paymentTitle').textContent='Payment still verifying';
    $('#paymentStatus').textContent='The payment record has not confirmed yet. Do not pay again; refresh this page shortly or open your case to check again.';
  }
  supabaseClient?.auth.onAuthStateChange((event, session)=>{
    $('#accountBtn').textContent=session?'My case':'Sign in';
    if(session){
      $('#authModal').classList.add('hidden');
      $('#authStatus').textContent='';
      const intent=localStorage.getItem('noticeRescueAuthIntent');
      if(intent==='resume-review'){
        location.href='/case.html?resume=review';
        return;
      }
      if(intent==='case'){
        location.href='/case.html';
        return;
      }
      verifyPaymentReturn();
    } else if(event==='SIGNED_OUT'){
      $('#accountBtn').textContent='Sign in';
    }
  });
  setDefaultDates();
  restoreAuthCooldown();
  renderClock();
  const authUrl = window.location.hash + window.location.search;
  const authError = new URLSearchParams(window.location.search).get('error_description') || new URLSearchParams(window.location.hash.substring(1)).get('error_description');
  const redirectedFromAuth = /access_token=|refresh_token=|code=|error=|error_description=/.test(authUrl);
  refreshAuthUi(redirectedFromAuth);
  if(authError){
    openAuth(false);
    $('#authStatus').textContent='The previous sign-in link was rejected or has already been used. Send a fresh link below.';
  }
  verifyPaymentReturn();
}
if (typeof module !== 'undefined') module.exports = {deadlineFor,calculateResult,parseDate,addDays,diffDays};
const GOVERNMENT_FINE_ROUTES=[
{id:'sa',authority:'HMRC',name:'Self Assessment penalties',audience:'Sole traders and others with Self Assessment obligations',about:'Late filing or late payment can trigger penalties and interest.',help:['Explain the penalty and key dates','Map evidence for a reasonable-excuse route','Keep the official appeal guidance beside the case'],url:'https://www.gov.uk/self-assessment-tax-returns/penalties'},
{id:'vat',authority:'HMRC',name:'VAT penalties',audience:'VAT-registered businesses',about:'Late VAT returns use penalty points under the current regime, while late payment has separate time-based penalties.',help:['Explain penalty points','Check payment timing','Prepare the records to discuss with HMRC'],url:'https://www.gov.uk/submit-vat-return/late-returns-and-payment'},
{id:'paye',authority:'HMRC',name:'PAYE late filing or payment penalties',audience:'Employers running PAYE',about:'HMRC can issue late filing or payment penalties; the official service gives 30 days from the notice date to pay or appeal.',help:['Explain the notice','Put the response deadline in one place','Prepare the facts for payment or appeal'],url:'https://www.gov.uk/pay-paye-penalty/overview'},
{id:'ct',authority:'HMRC',name:'Corporation Tax penalties',audience:'Limited companies and organisations',about:'Penalties can arise from late filing, inaccuracies, failure to notify and other Corporation Tax requirements.',help:['Identify the relevant penalty family','Map filing, payment and disclosure dates','Prepare evidence before an appeal or correction'],url:'https://www.gov.uk/guidance/corporation-tax-penalties'},
{id:'ch-accounts',authority:'Companies House',name:'Late accounts filing penalties',audience:'UK registered companies and LLPs',about:'Late filing penalties apply automatically when accounts are received late; the amount depends on how late they arrive and the company type.',help:['Explain the penalty band','Check the filing timeline','Prepare facts for an exceptional-circumstances appeal'],url:'https://www.gov.uk/government/publications/late-filing-penalties-from-companies-house/late-filing-penalties'},
{id:'ch-confirmation',authority:'Companies House',name:'Confirmation statement penalties',audience:'UK registered companies',about:'Companies must file a confirmation statement at least once a year; Companies House may issue a financial penalty for failing to do so.',help:['Explain the filing obligation','Point to the official filing route','Keep the notice and next action together'],url:'https://www.gov.uk/guidance/filing-your-companys-confirmation-statement'}
];
function renderGovernmentFineFinder(){
 const form=document.querySelector('#governmentFinder'); if(!form) return;
 const results=document.querySelector('#governmentFinderResults'),cards=document.querySelector('#governmentFinderCards'),note=document.querySelector('#governmentFinderNote');
 form.addEventListener('submit',e=>{
  e.preventDefault(); const type=form.businessType.value, area=form.noticeArea.value;
  let items=GOVERNMENT_FINE_ROUTES.filter(x=>{
   if(type==='sole-trader'&&x.id.startsWith('ch-')) return false;
   if(type==='limited-company'&&x.id==='sa') return false;
   if(area==='vat'&&x.id!=='vat') return false;
   if(area==='paye'&&x.id!=='paye') return false;
   if(area==='company'&&!x.id.startsWith('ch-')) return false;
   if(area==='tax'&&!x.id.startsWith('hmrc')&&x.id!=='sa'&&x.id!=='ct') return false;
   return true;
  });
  cards.innerHTML=items.map(x=>'<article class="fine-card"><div class="fine-card-top"><span class="authority-chip">'+x.authority+'</span><span class="source-date">Official source</span></div><h3>'+x.name+'</h3><p class="fine-audience">'+x.audience+'</p><p>'+x.about+'</p><div class="fine-help"><strong>How Rescue Notice can help</strong><ul>'+x.help.map(h=>'<li>'+h+'</li>').join('')+'</ul></div><div class="fine-card-actions"><a class="secondary" href="'+x.url+'" target="_blank" rel="noopener noreferrer">Open official guidance ↗</a></div></article>').join('');
  note.textContent=items.length+' official penalty route'+(items.length===1?'':'s')+' matched from your details. A match is a starting point, not a finding that you owe a penalty.';
  results.classList.remove('hidden'); results.scrollIntoView({behavior:'smooth',block:'start'});
 });
}
if(typeof document!=='undefined') renderGovernmentFineFinder();

/* Motion system: progressive enhancement only. It never owns navigation or form state. */
if(typeof document!=='undefined'){
  (() => {
    const root=document.documentElement;
    const progress=document.createElement('div');
    progress.className='motion-progress';
    progress.setAttribute('aria-hidden','true');
    document.body.prepend(progress);

    let ticking=false;
    const paintScroll=()=>{
      ticking=false;
      const max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
      progress.style.transform='scaleX('+Math.min(1,Math.max(0,window.scrollY/max))+')';
    };
    window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(paintScroll)}},{passive:true});
    window.addEventListener('resize',paintScroll,{passive:true});
    paintScroll();

    const revealables=[...document.querySelectorAll('.principles-grid>div,.government-finder .panel,.checker .panel,.how-grid>div,.quiet-cta-inner,.trust-statement,.utility-entry .quiet-cta-inner,.case-page-head,.case-list .case-card,.resume-panel,.review-pack,.case-sources,.case-events')];
    revealables.forEach((el,i)=>{
      if(el.classList.contains('motion-reveal')) return;
      el.classList.add('motion-reveal');
      el.style.setProperty('--reveal-delay',Math.min(i%4,3)*70+'ms');
    });
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}});
      },{rootMargin:'0px 0px -10% 0px',threshold:.08});
      revealables.forEach(el=>observer.observe(el));
    }else{
      revealables.forEach(el=>el.classList.add('is-visible'));
    }

    // Desktop-only pointer parallax. It is deliberately tiny: depth, not distraction.
    const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
    if(finePointer.matches){
      let px=50,py=20,raf=0;
      window.addEventListener('pointermove',e=>{
        px=(e.clientX/window.innerWidth)*100; py=(e.clientY/window.innerHeight)*100;
        root.style.setProperty('--pointer-x',px+'%');
        root.style.setProperty('--pointer-y',py+'%');
        if(raf)return;
        raf=requestAnimationFrame(()=>{
          raf=0;
          const scene=document.querySelector('.workspace-preview');
          if(scene){
            const dx=(e.clientX/window.innerWidth-.5)*2;
            const dy=(e.clientY/window.innerHeight-.5)*2;
            scene.style.transform='rotateY('+(-5-dx*2.5)+'deg) rotateX('+(2-dy*1.6)+'deg) translate3d(0,'+(-dy*4)+'px,0)';
          }
        });
      },{passive:true});
      document.addEventListener('mouseleave',()=>{
        root.style.setProperty('--pointer-x','50%');root.style.setProperty('--pointer-y','20%');
      });
    }

    // Magnetic treatment is opt-in by class; preserve native keyboard semantics.
    document.addEventListener('pointermove',e=>{
      const target=e.target.closest?.('.hero-cta,.quiet-cta .primary');
      if(!target || !finePointer.matches) return;
      const r=target.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
      target.style.transform='translate3d('+Math.max(-7,Math.min(7,x*.08))+'px,'+Math.max(-5,Math.min(5,y*.10))+'px,0)';
    },{passive:true});
    document.addEventListener('pointerout',e=>{
      const target=e.target.closest?.('.hero-cta,.quiet-cta .primary');
      if(target && !target.contains(e.relatedTarget)) target.style.transform='';
    },{passive:true});
  })();
}
