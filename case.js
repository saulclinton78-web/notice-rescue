async function approveReviewPack(caseId){
  const draftEl=$('#reviewDraft');
  const button=$('#approveReviewBtn');
  const status=$('#reviewApprovalStatus');
  const draft=(draftEl?.value||'').trim();
  if(draft.length<40){
    if(status)status.textContent='The draft needs a little more detail before it can be approved.';
    return;
  }
  if(button)button.disabled=true;
  if(status)status.textContent='Saving your approval…';
  const result=await sb.functions.invoke('approve-review-pack',{body:{case_id:caseId,draft}});
  if(result.error || result.data?.status!=='approved'){
    if(status)status.textContent='We could not record the approval yet. Nothing has been sent to HMRC.';
    if(button)button.disabled=false;
    return;
  }
  if(status)status.textContent='Approved and saved. Nothing has been sent to HMRC.';
  await loadCaseDetail(await session(),caseId);
}

const SUPABASE_URL='https://gdxavpuhaevplwanutfo.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_P_5JOkz_7eA9WV9-UY_Gow_JzX4WftM';
const sb=(typeof window!=='undefined'&&window.supabase)?window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY):null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const fmtDate=v=>v?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}).format(new Date(v+'T00:00:00')):'—';

async function session(){ if(!sb)return null; const {data}=await sb.auth.getSession(); return data?.session||null; }

function showNotice(text,type='info'){
  const el=$('#caseNotice'); el.textContent=text; el.className='case-notice '+type; if(text)el.classList.remove('hidden');
}

async function loadCases(s){
  const list=$('#casesList');
  const {data,error}=await sb.from('cases').select('id,status,notice_class,notice_title,issue_date,deadline_date,amount_pence,currency,created_at,updated_at').order('created_at',{ascending:false});
  if(error){ list.innerHTML='<div class="case-empty"><h2>We could not load your cases.</h2><p>Please refresh and try again.</p></div>'; return; }
  if(!data?.length){ list.innerHTML='<div class="case-empty"><p class="eyebrow-small">Nothing saved yet</p><h2>Your first case starts with the letter.</h2><p>Use the free checker to understand the notice, then save it here when you are ready.</p><a class="quiet-link" href="/">Start with my notice →</a></div>'; return; }

  const caseIds=data.map(c=>c.id);
  const {data:payments}=await sb.from('payments').select('case_id,status,paid_at,created_at').in('case_id',caseIds).order('created_at',{ascending:false});
  const paymentMap={};
  (payments||[]).forEach(p=>{ if(!paymentMap[p.case_id]) paymentMap[p.case_id]=p; });

  list.innerHTML='<div class="case-list-head"><p class="eyebrow-small">Your saved work</p><span>'+data.length+' case'+(data.length===1?'':'s')+'</span></div>'+data.map(c=>{
    const payment=paymentMap[c.id];
    const status=c.status==='review'?'In review':c.status==='ready'?'Ready to review':c.status==='delivered'?'Delivered':c.status==='closed'?'Closed':c.status==='classified'?(payment?.status==='paid'?'Payment received':'Waiting for payment'):c.status==='escalated'?'Human review':'In progress';
    const tone=c.status==='review'||payment?.status==='paid'?'green':c.status==='escalated'?'amber':'neutral';
    return `<article class="case-card">
      <div class="case-card-top"><div><span class="case-ref">NR-${c.id.slice(0,8).toUpperCase()}</span><h2>${esc(c.notice_title||'HMRC notice')}</h2></div><span class="case-status ${tone}">${status}</span></div>
      <div class="case-meta"><span><b>Notice date</b>${fmtDate(c.issue_date)}</span><span><b>Deadline</b>${fmtDate(c.deadline_date)}</span><span><b>Opened</b>${new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}).format(new Date(c.created_at))}</span></div>
      <div class="case-card-foot"><span>${payment?.status==='paid'?'Payment received. Your case is in the review queue.':c.status==='escalated'?'The case is outside the safe automated route.':'The case is saved privately to your account.'}</span><a href="?case_id=${encodeURIComponent(c.id)}" data-case-id="${c.id}" class="case-link">View case →</a></div>
    </article>`;
  }).join('');
}

async function openCheckoutForCase(caseId,statusEl){
  const s=await session();
  if(!s){ if(statusEl)statusEl.textContent='Your sign-in session is no longer active. Please sign in again.'; return; }
  if(statusEl)statusEl.textContent='Opening secure checkout…';
  const resp=await fetch(SUPABASE_URL+'/functions/v1/create-checkout-session',{
    method:'POST',
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+s.access_token,'apikey':SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({case_id:caseId})
  });
  const body=await resp.json().catch(()=>({}));
  if((!resp.ok && body?.error!=='checkout_already_created') || !body.checkout_url){
    if(statusEl){
      statusEl.textContent=body.error==='case_already_paid' ? 'This case is already marked paid.' : body.error==='payment_provider_not_configured' ? 'Payment is not connected yet. No money has been taken.' : body.error==='notice_document_required' ? 'Upload the HMRC notice before opening secure checkout.' : body.error==='paid_route_unavailable' ? 'The paid review is currently limited to safe Self Assessment cases. No payment has been taken.' : body.error==='case_dates_required' ? 'Enter the notice date and appeal-by date before opening secure checkout.' : body.error==='payment_processing' ? 'A previous payment is still being processed. Do not pay again yet.' : 'We could not open secure checkout yet. Please try again.';
    }
    return;
  }
  localStorage.removeItem('noticeRescuePendingCase');
  localStorage.removeItem('noticeRescueAuthIntent');
  location.href=body.checkout_url;
}

async function startPaidReview(){
  const button=$('#startReviewBtn');
  if(button?.dataset.busy==='1') return;
  if(button) { button.dataset.busy='1'; button.disabled=true; }
  try {
  const s=await session(); if(!s){showNotice('Your sign-in session is no longer active. Please sign in again.','error');return;}
  const file=$('#caseFile')?.files?.[0]; const status=$('#reviewStatus');
  if(!file){status.textContent='Choose the HMRC notice first.';return;}
  if((file.type&&file.type!=='application/pdf') && !/\.pdf$/i.test(file.name)){status.textContent='At this stage we accept PDF notices only.';return;}
  if(file.size>12*1024*1024){status.textContent='That file is too large. Please use a file under 12MB.';return;}
  const pending=JSON.parse(localStorage.getItem('noticeRescuePendingCase')||'null');
  if(!pending){status.textContent='The free check details are no longer available. Start a new check and come back here.';return;}
  status.textContent='Creating your private case…';
  const {data:createData,error:createError}=await sb.functions.invoke('create-case',{
    body:{
      notice:pending.notice,
      noticeDate:pending.noticeDate||null,
      noticeDeadline:pending.noticeDeadline||null,
      today:pending.today||null,
      reason:pending.reason||null,
      filedDate:pending.filedDate||null,
      assessment:pending.assessment||null
    }
  });
  if(createError || !createData?.case_id){status.textContent='We could not create the case yet. Please try again.';return;}
  const caseId=createData.case_id;
  const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  const path=`${s.user.id}/${caseId}/${Date.now()}-${safeName}`;
  const {error:ue}=await sb.storage.from('case-documents').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(ue){status.textContent='The private case is saved, but the notice could not be uploaded. You can retry from the case page.';return;}
  const {error:de}=await sb.from('case_documents').insert({case_id:caseId,owner_id:s.user.id,storage_path:path,filename:file.name,mime_type:file.type||null,file_size:file.size,document_role:'notice',extraction_status:'pending'});
  if(de){await sb.storage.from('case-documents').remove([path]);status.textContent='The private case is saved, but we could not finish the notice record. You can retry from the case page.';return;}
  status.textContent='Checking the PDF before payment…';
  const extraction=await sb.functions.invoke('extract-notice',{body:{case_id:caseId}});
  if(extraction.error || extraction.data?.status!=='complete'){
    const message=extraction.data?.reason || (extraction.error?.message || 'We stopped before payment because the notice could not be safely read.');
    status.textContent=message+' No payment has been taken. Your private case is saved.';
    return;
  }
  await openCheckoutForCase(caseId,status);
  await loadCases(s);
  } catch(e) {
    status.textContent='Something went wrong while creating the case. Please try again.';
  } finally {
    if(button) { button.dataset.busy=''; button.disabled=false; }
  }
}


async function replaceNoticeForCase(caseId){
  const statusEl=$('#noticeRecoveryStatus');
  const button=$('#replaceNoticeBtn');
  const input=$('#recoveryFile');
  const s=await session();
  if(!s){ if(statusEl)statusEl.textContent='Your sign-in session is no longer active. Please sign in again.'; return; }
  const file=input?.files?.[0];
  if(!file){ if(statusEl)statusEl.textContent='Choose the HMRC notice first.'; return; }
  if((file.type&&file.type!=='application/pdf') && !/\.pdf$/i.test(file.name)){
    if(statusEl)statusEl.textContent='At this stage we accept PDF notices only.';
    return;
  }
  if(file.size>12*1024*1024){ if(statusEl)statusEl.textContent='That file is too large. Please use a file under 12MB.'; return; }

  if(button){button.disabled=true;button.dataset.busy='1';}
  try{
    if(statusEl)statusEl.textContent='Uploading the notice…';
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    const path=`${s.user.id}/${caseId}/${Date.now()}-${safeName}`;
    const {error:ue}=await sb.storage.from('case-documents').upload(path,file,{contentType:'application/pdf',upsert:false});
    if(ue){if(statusEl)statusEl.textContent='The notice could not be uploaded securely. Try the file again.';return;}

    const {error:de}=await sb.from('case_documents').insert({
      case_id:caseId,
      owner_id:s.user.id,
      storage_path:path,
      filename:file.name,
      mime_type:'application/pdf',
      file_size:file.size,
      document_role:'notice',
      extraction_status:'pending'
    });
    if(de){
      await sb.storage.from('case-documents').remove([path]);
      if(statusEl)statusEl.textContent='The notice uploaded, but the case record could not be updated.';
      return;
    }

    if(statusEl)statusEl.textContent='Checking the PDF…';
    const extraction=await sb.functions.invoke('extract-notice',{body:{case_id:caseId}});
    if(extraction.error || extraction.data?.status!=='complete'){
      if(statusEl)statusEl.textContent=(extraction.data?.reason||'We stopped because the notice could not be safely read.')+' No payment was taken.';
      return;
    }

    const {data:caseRow}=await sb.from('cases').select('status').eq('id',caseId).maybeSingle();
    if(['classified','intake'].includes(caseRow?.status)){
      await openCheckoutForCase(caseId,statusEl);
    }else{
      if(statusEl)statusEl.textContent='Notice checked. The case can now continue to review.';
      await loadCaseDetail(s,caseId);
    }
  }catch(_){
    if(statusEl)statusEl.textContent='Something went wrong while replacing the notice. Please try again.';
  }finally{
    if(button){button.disabled=false;button.dataset.busy='';}
  }
}


async function approveUtilityReview(caseId){
  const draftEl=$('#utilityReviewDraft');
  const button=$('#approveUtilityReviewBtn');
  const status=$('#utilityReviewApprovalStatus');
  const draft=(draftEl?.value||'').trim();
  if(draft.length<40){if(status)status.textContent='The draft needs a little more detail before it can be approved.';return;}
  if(button)button.disabled=true;
  if(status)status.textContent='Saving your approval…';
  const result=await sb.functions.invoke('approve-utility-review',{body:{case_id:caseId,draft}});
  if(result.error||result.data?.status!=='approved'){
    if(status)status.textContent='We could not record the approval yet. Nothing has been sent to your supplier.';
    if(button)button.disabled=false;
    return;
  }
  if(status)status.textContent='Approved and saved. Nothing has been sent to your supplier automatically.';
  await loadCaseDetail(await session(),caseId);
}

async function loadUtilityCaseDetail(s, caseRow, docs, events, host){
  const utilityDoc=docs?.find(d=>d.document_role==='utility-bill');
  const meta=utilityDoc?.metadata&&typeof utilityDoc.metadata==='object'?utilityDoc.metadata:{};
  const extractionStatus=utilityDoc?.extraction_status||'pending';
  const assessment=caseRow.assessment&&typeof caseRow.assessment==='object'?caseRow.assessment:{};
  const isWater=caseRow.notice_class==='utility-water';
  const paidResult=await sb.from('payments').select('status,paid_at').eq('case_id',caseRow.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
  const paid=paidResult.data?.status==='paid';
  let reviewPack=null;
  let approvalRow=null;
  if(paid){
    const existing=await sb.from('case_outputs').select('status,content,approval_status,approved_at')
      .eq('case_id',caseRow.id).eq('output_type','utility-review')
      .order('version',{ascending:false}).limit(1).maybeSingle();
    if(existing.data?.content){
      reviewPack=existing.data.content;
      approvalRow=existing.data;
    }else{
      const generated=await sb.functions.invoke('generate-utility-review',{body:{case_id:caseRow.id}});
      reviewPack=generated.data?.output?.content||null;
      const approval=await sb.from('case_outputs').select('approval_status,approved_at')
        .eq('case_id',caseRow.id).eq('output_type','utility-review')
        .order('version',{ascending:false}).limit(1).maybeSingle();
      approvalRow=approval.data||null;
    }
  }
  const approved=approvalRow?.approval_status==='approved';
  const actions=Array.isArray(assessment.actions)?assessment.actions:[];
  const evidence=Array.isArray(assessment.evidence)?assessment.evidence:[];
  const warnings=Array.isArray(assessment.warnings)?assessment.warnings:[];
  const sources=Array.isArray(assessment.sources)?assessment.sources:[];
  const eventLabel={case_created:'Case opened',document_uploaded:'Bill received',document_extracted:'Bill checked',review_pack_ready:'Review ready',review_pack_approved:'Review approved'};
  const eventHtml=(events||[]).map(ev=>'<li><strong>'+esc(eventLabel[ev.event_type]||ev.event_type.replace(/_/g,' '))+'</strong><span>'+new Date(ev.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+'</span></li>').join('');
  const sourceHtml=sources.map(x=>'<a class="quiet-link" target="_blank" rel="noopener noreferrer" href="'+esc(x.url||'#')+'">'+esc(x.label||x.source_key||'Official source')+' →</a>').join('');
  const actionHtml=actions.map(x=>'<li>'+esc(x)+'</li>').join('');
  const evidenceHtml=evidence.map(x=>'<li>'+esc(x)+'</li>').join('');
  const warningHtml=warnings.map(x=>'<li>'+esc(x)+'</li>').join('');
  const reviewHtml=reviewPack?.status==='ready'
    ? '<section class="review-pack"><div class="review-pack-head"><div><span class="eyebrow-small">Paid utility review</span><h3>'+esc(reviewPack.title||'Utility Bill Review')+'</h3><p>'+esc(reviewPack.summary||'')+'</p></div><span class="case-status '+(approved?'green':'amber')+'">'+(approved?'APPROVED':'READY TO REVIEW')+'</span></div><div class="review-pack-grid"><div><span class="eyebrow-small">Bill snapshot</span><strong>'+esc(reviewPack.bill_snapshot?.amount_candidate||'Not safely extracted')+'</strong><p class="tiny">Provider: '+esc(reviewPack.bill_snapshot?.provider_candidate||'Not safely identified')+'</p><p class="tiny">Nation: '+esc(reviewPack.bill_snapshot?.nation||'Not supplied')+'</p></div><div><span class="eyebrow-small">Actions</span><ul>'+((reviewPack.actions||[]).map(x=>'<li>'+esc(x)+'</li>').join('')||'<li>No additional actions recorded.</li>')+'</ul></div><div><span class="eyebrow-small">Warnings</span><ul>'+((reviewPack.warnings||[]).map(x=>'<li>'+esc(x)+'</li>').join('')||'<li>None recorded.</li>')+'</ul></div></div><div class="draft-block"><span class="eyebrow-small">Supplier message draft</span>'+(approved?'<p class="tiny"><strong>Approved.</strong> This version is saved privately. Nothing is sent automatically.</p><pre>'+esc(reviewPack.draft||'')+'</pre>':'<textarea id="utilityReviewDraft" rows="14">'+esc(reviewPack.draft||'')+'</textarea><button class="primary full" id="approveUtilityReviewBtn" type="button">Approve this supplier message <span>→</span></button><p class="tiny" id="utilityReviewApprovalStatus"><strong>Approval required.</strong> Nothing is sent automatically.</p>')+'</div></section>'
    : paid ? '<section class="notice-recovery"><div><span class="eyebrow-small">Paid review</span><h4>Review is being prepared</h4><p class="tiny">We have the paid case and bill. Refresh shortly if the review pack has not appeared yet.</p></div></section>' : '';
  const detail=[
    '<section id="caseDetail" class="resume-panel">',
    '<div>',
    '<p class="eyebrow-small">Utility case · '+(isWater?'Water':'Energy')+'</p>',
    '<h2>'+esc(caseRow.notice_title||'Utility bill support review')+'</h2>',
    '<p>'+esc(assessment.summary||'Your private utility route map is saved here.')+'</p>',
    '<div class="case-timeline"><span class="case-step done"><b>Route mapped</b></span><span class="case-step '+(utilityDoc?'done':'active')+'"><b>Bill '+(utilityDoc?'checked':'needed')+'</b></span><span class="case-step '+(paid?'done':'')+'"><b>Paid review</b></span><span class="case-step '+(approved?'done':'')+'"><b>Approved</b></span></div>',
    '<div class="next-action"><span class="eyebrow-small">Next expected step</span><strong>'+esc(paid?(approved?'Take the approved supplier message and keep the confirmation.':'Check the draft, edit it if needed, then approve it before sending.'):utilityDoc?'Open the secure £39 review when you want the detailed bill review.':'The bill still needs to pass the private document check.')+'</strong></div>',
    '<div class="extracted-fields"><span class="eyebrow-small">Bill check</span><div><span><b>Provider</b>'+esc(meta.provider_candidate||'Not safely identified')+'</span><span><b>Amount</b>'+esc(meta.amount_candidate||'Not safely extracted')+'</span><span><b>File</b>'+esc(utilityDoc?.filename||'—')+'</span><span><b>Status</b>'+esc(extractionStatus)+'</span></div><p class="tiny">Extracted fields are a first-pass check, not a substitute for the original bill.</p></div>',
    '<div class="dossier-grid"><div><span class="eyebrow-small">What to do next</span><ul>'+actionHtml+'</ul></div><div><span class="eyebrow-small">Evidence to gather</span><ul>'+evidenceHtml+'</ul></div><div><span class="eyebrow-small">Keep in mind</span><ul>'+warningHtml+'</ul></div></div>',
    sourceHtml?'<div class="case-sources"><span class="eyebrow-small">Official source trail</span><div>'+sourceHtml+'</div></div>':'',
    reviewHtml,
    eventHtml?'<div class="case-events"><span class="eyebrow-small">Case history</span><ol>'+eventHtml+'</ol></div>':'',
    '</div>',
    '<div class="resume-action"><p class="eyebrow-small">Utility review</p><h3>£39</h3><p class="tiny">'+(paid?'Payment recorded. Do not pay again.':'No payment has been taken yet. The route map is free.')+'</p>',
    (!paid&&utilityDoc&&extractionStatus==='complete')?'<button class="secondary full" id="utilityPayBtn" type="button">Start the £39 utility review <span>→</span></button>':'',
    '<a class="secondary full" href="/case.html">Back to all cases</a><p class="tiny" id="utilityPaymentStatus"></p></div>',
    '</section>'
  ].join('');
  host.insertAdjacentHTML('beforebegin',detail);
  $('#utilityPayBtn')?.addEventListener('click',()=>openCheckoutForCase(caseRow.id,$('#utilityPaymentStatus')));
  $('#approveUtilityReviewBtn')?.addEventListener('click',()=>approveUtilityReview(caseRow.id));
}


async function loadCaseDetail(s, caseId){
  if(!caseId) return;
  const host=$('#casesList');
  const existing=$('#caseDetail');
  if(existing) existing.remove();
  const {data:caseRow,error}=await sb.from('cases')
    .select('id,status,notice_class,notice_title,issue_date,deadline_date,deadline_basis,amount_pence,currency,assessment,user_facts,created_at,updated_at')
    .eq('id',caseId).maybeSingle();
  if(error || !caseRow){
    host.insertAdjacentHTML('beforebegin','<section id="caseDetail" class="resume-panel"><div><p class="eyebrow-small">Case</p><h2>We could not open that case.</h2><p>The case may not exist or may no longer be available to this account.</p></div></section>');
    return;
  }
  const {data:docs}=await sb.from('case_documents').select('filename,storage_path,document_role,extraction_status,metadata,created_at').eq('case_id',caseId).order('created_at',{ascending:false});
  const {data:events}=await sb.from('case_events').select('event_type,event_data,created_at').eq('case_id',caseId).order('created_at',{ascending:true});
  if(['utility-water','utility-energy'].includes(caseRow.notice_class)){
    await loadUtilityCaseDetail(s,caseRow,docs||[],events||[],host);
    return;
  }
  let documentLink='';
  const noticeDoc=docs?.find(d=>d.document_role==='notice');
  if(noticeDoc){
    const signed=await sb.storage.from('case-documents').createSignedUrl(noticeDoc.storage_path,300);
    if(!signed.error && signed.data?.signedUrl){
      documentLink='<a class="quiet-link" target="_blank" rel="noopener" href="'+signed.data.signedUrl+'">Open uploaded notice →</a>';
    }
  }
  const extractionStatus=noticeDoc?.extraction_status||'pending';
  const extractionMeta=noticeDoc?.metadata&&typeof noticeDoc.metadata==='object'?noticeDoc.metadata:{};
  const extractionMessage=
    extractionMeta?.reason || (
      extractionStatus==='complete' ? 'Text extracted for the first-pass case check.' :
      extractionStatus==='blocked' ? 'The document needs manual review rather than guessed extraction.' :
      extractionStatus==='failed' ? 'Automatic extraction failed; the case can continue with manual review.' :
      extractionStatus==='processing' ? 'The document is being checked now.' :
      'Notice received; the document check is waiting to start.'
    );
  const extractedDate=extractionMeta.notice_dates?.issue_date?.value || (extractionMeta.field_provenance?.dates||[])[0]?.value || (extractionMeta.dates||[])[0] || '—';
  const extractedAppealBy=extractionMeta.notice_dates?.appeal_by_date?.value || '—';
  const extractedAmount=(extractionMeta.field_provenance?.amounts||[])[0]?.value || (extractionMeta.amounts||[])[0] || '—';
  const extractedReference=(extractionMeta.field_provenance?.references||[])[0]?.value || (extractionMeta.references||[])[0] || '—';
  const extractedTaxYear=(extractionMeta.field_provenance?.tax_years||[])[0]?.value || (extractionMeta.tax_years||[])[0] || '—';
  const extractedFieldsHtml=extractionStatus==='complete'
    ? '<div class="extracted-fields"><span class="eyebrow-small">Extracted from the notice</span><div><span><b>Notice date</b>'+esc(extractedDate)+'</span><span><b>Appeal by</b>'+esc(extractedAppealBy)+'</span><span><b>Amount</b>'+esc(extractedAmount)+'</span><span><b>Reference</b>'+esc(extractedReference)+'</span><span><b>Tax year</b>'+esc(extractedTaxYear)+'</span></div><p class="tiny">These are extraction results, not a substitute for checking the original page.</p></div>'
    : '';
  let statusLabel=caseRow.status==='review'?'In review':caseRow.status==='ready'?'Ready to review':caseRow.status==='delivered'?'Delivered':caseRow.status==='closed'?'Closed':caseRow.status==='escalated'?'Human review':caseRow.status==='classified'?'Waiting for payment':'In progress';
  let nextAction='Continue with the case review.';
  const amount=caseRow.amount_pence?new Intl.NumberFormat('en-GB',{style:'currency',currency:caseRow.currency||'GBP'}).format(caseRow.amount_pence/100):'£39';
  const created=new Date(caseRow.created_at);
  let reviewPack=null;
  let reviewApproved=false;
  if(['review','ready','delivered','closed'].includes(caseRow.status)){
    const generated=await sb.functions.invoke('generate-review-pack',{body:{case_id:caseId}});
    reviewPack=generated.data?.output?.content||null;
    const {data:approvalRow}=await sb.from('case_outputs').select('approval_status,approved_at').eq('case_id',caseId).eq('output_type','notice-review').order('version',{ascending:false}).limit(1).maybeSingle();
    reviewApproved=approvalRow?.approval_status==='approved';
    if(reviewPack?.status==='ready'){
      caseRow.status='ready';
      statusLabel='Ready to review';
    }
  }
  nextAction=
    caseRow.status==='classified' ? 'Finish the notice intake and payment step.' :
    caseRow.status==='review' ? 'The review is being prepared. Check back for the case pack.' :
    caseRow.status==='ready' && reviewApproved ? 'Send the approved response through the route stated on the HMRC notice and keep the confirmation.' :
    caseRow.status==='ready' ? 'Check, edit and approve the draft before sending anything.' :
    caseRow.status==='escalated' ? 'Take the notice, chronology and evidence to a qualified tax professional.' :
    caseRow.status==='delivered' ? 'Keep the confirmation and wait for the next response from HMRC.' :
    caseRow.status==='closed' ? 'No further action is recorded for this case.' :
    'Continue with the case review.';
  const assessment=caseRow.assessment&&typeof caseRow.assessment==='object'?caseRow.assessment:{};
  const evidence=Array.isArray(assessment.evidence)?assessment.evidence:[];
  const avoid=Array.isArray(assessment.avoid)?assessment.avoid:[];
  const sources=Array.isArray(assessment.sources)?assessment.sources:[];
  const eventLabel={
    case_created:'Case opened',
    notice_uploaded:'Notice received',
    document_extracted:'Notice text extracted',
    document_extraction_blocked:'Manual document review required',
    checkout_created:'Secure checkout opened',
    payment_confirmed:'Payment confirmed',
    review_pack_ready:'Review pack ready',
    review_pack_blocked:'Review pack stopped',
    review_pack_approved:'Review pack approved'
  };
  const eventHtml=(events||[]).map(ev=>{
    const when=new Date(ev.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
    return '<li><strong>'+esc(eventLabel[ev.event_type]||ev.event_type.replace(/_/g,' '))+'</strong><span>'+when+'</span></li>';
  }).join('');
  const evidenceHtml=evidence.map(x=>'<li>'+esc(x)+'</li>').join('');
  const avoidHtml=avoid.map(x=>'<li>'+esc(x)+'</li>').join('');
  const sourceHtml=sources.map(src=>'<a class="quiet-link" target="_blank" rel="noopener noreferrer" href="'+esc(src.url||'#')+'">'+esc(src.label||src.source_key||'Source')+' →</a>').join('');
  const workflow=['classified','review','ready','delivered','closed'];
  const workflowHtml=workflow.map(stage=>{
    const active=stage===caseRow.status;
    const done=workflow.indexOf(stage)<workflow.indexOf(caseRow.status);
    const label=stage==='classified'?'Saved':stage==='review'?'In review':stage==='ready'?'Ready':stage==='delivered'?'Delivered':'Closed';
    return '<span class="case-step '+(active?'active ':'')+(done?'done':'')+'"><b>'+label+'</b></span>';
  }).join('');

  const claimLedger=Array.isArray(reviewPack?.claim_ledger)?reviewPack.claim_ledger:[];
  const claimLedgerHtml=claimLedger.length
    ? '<div class="claim-ledger"><span class="eyebrow-small">Claim ledger</span><div>'+claimLedger.map(item=>'<div><span><b>'+esc(item.claim||'Claim')+'</b><small>'+esc(item.evidence||'')+'</small></span><em>'+esc(item.source_key||'No source')+(item.page?' · p.'+item.page:'')+(item.rule_version?' · v'+item.rule_version:'')+'</em></div>').join('')+'</div></div>'
    : '';
  const reviewPackHtml=reviewPack
    ? reviewPack.status==='ready'
       ? '<section class="review-pack"><div class="review-pack-head"><div><span class="eyebrow-small">Paid review output</span><h3>'+esc(reviewPack.title||'Notice Review pack')+'</h3><p>'+esc(reviewPack.summary||'')+'</p></div><span class="case-status green">'+(reviewApproved?'APPROVED':'READY TO REVIEW')+'</span></div><div class="review-pack-grid"><div><span class="eyebrow-small">Verified deadline</span><strong>'+esc(fmtDate(reviewPack.deadline?.notice))+'</strong><p class="tiny">Reference check: '+esc(fmtDate(reviewPack.deadline?.reference))+'</p><p class="tiny">Rule '+esc(reviewPack.deadline?.rule?.key||'—')+' · v'+esc(reviewPack.deadline?.rule?.version??'—')+' · checked '+esc(reviewPack.deadline?.rule?.checked||'—')+'</p></div><div><span class="eyebrow-small">Evidence</span><ul>'+((reviewPack.evidence||[]).map(x=>'<li>'+esc(x)+'</li>').join('')||'<li>No additional evidence recorded.</li>')+'</ul></div><div><span class="eyebrow-small">Warnings</span><ul>'+((reviewPack.warnings||[]).map(x=>'<li>'+esc(x)+'</li>').join('')||'<li>None recorded.</li>')+'</ul></div></div><div class="draft-block"><span class="eyebrow-small">Draft response wording</span>'+ (reviewApproved ? '<p class="tiny"><strong>Approved.</strong> This version is saved in your case. Nothing is sent to HMRC automatically.</p><pre>'+esc(reviewPack.draft||'')+'</pre>' : '<textarea id="reviewDraft" rows="14">'+esc(reviewPack.draft||'')+'</textarea><button class="primary full" id="approveReviewBtn" type="button">Approve this draft <span>→</span></button><p class="tiny" id="reviewApprovalStatus"><strong>Approval required.</strong> Nothing is sent to HMRC automatically.</p>') +'</div></section>'
      : '<section class="review-pack blocked"><div class="review-pack-head"><div><span class="eyebrow-small">Paid review</span><h3>'+esc(reviewPack.title||'Review stopped')+'</h3><p>'+esc(reviewPack.summary||'')+'</p></div><span class="case-status amber">MANUAL REVIEW</span></div><div class="draft-block"><p>'+esc(reviewPack.next_action||'The case needs human review before a response is drafted.')+'</p></div></section>'
    : '';
  const detailHtml=[
    '<section id="caseDetail" class="resume-panel">',
    '<div>',
    '<p class="eyebrow-small">Case NR-'+caseRow.id.slice(0,8).toUpperCase()+'</p>',
    '<h2>'+esc(caseRow.notice_title||'HMRC notice')+'</h2>',
    '<p>Current status: <strong>'+statusLabel+'</strong>. Opened '+created.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+'.</p>',
    '<div class="case-timeline">'+workflowHtml+'</div>',
    '<div class="next-action"><span class="eyebrow-small">Next expected step</span><strong>'+esc(nextAction)+'</strong></div>',
    '<p class="tiny">Notice date: '+fmtDate(caseRow.issue_date)+' · Deadline: '+fmtDate(caseRow.deadline_date)+' · Basis: '+esc(caseRow.deadline_basis||'—')+'</p>',
    documentLink ? '<p>'+documentLink+'</p>' : '<p class="tiny">No notice document is currently available.</p>',
    '<p class="tiny"><strong>Document check:</strong> '+esc(extractionMessage)+'</p>',
    (!['escalated','closed','delivered'].includes(caseRow.status) && extractionStatus!=='complete')
      ? '<section class="notice-recovery"><div><span class="eyebrow-small">Need to try the document again?</span><h4>Replace the HMRC notice</h4><p class="tiny">Upload a clearer PDF and we will run the document check again. We will not take payment until the notice passes the safe document check.</p></div><div class="resume-action"><label for="recoveryFile">HMRC notice PDF</label><input id="recoveryFile" type="file" accept=".pdf" /><button class="secondary full" id="replaceNoticeBtn" type="button">Check this notice again <span>→</span></button><p class="tiny" id="noticeRecoveryStatus"></p></div></section>'
      : '',
    extractedFieldsHtml,
    reviewPackHtml,
    claimLedgerHtml,
    '<div class="dossier-grid">',
    '<div><span class="eyebrow-small">What the free check found</span><p>'+esc(assessment.summary||'The free check is saved. Your paid review will work from the notice and the facts you supplied.')+'</p><p class="tiny">'+esc(assessment.pathNote||'')+'</p></div>',
    '<div><span class="eyebrow-small">Evidence to gather</span><ul>'+ (evidenceHtml||'<li>No extra evidence list is recorded yet.</li>') +'</ul></div>',
    '<div><span class="eyebrow-small">What to avoid</span><ul>'+ (avoidHtml||'<li>Do not invent facts or evidence.</li>') +'</ul></div>',
    '</div>',
    sourceHtml ? '<div class="case-sources"><span class="eyebrow-small">Source trail</span><div>'+sourceHtml+'</div></div>' : '',
    eventHtml ? '<div class="case-events"><span class="eyebrow-small">Case history</span><ol>'+eventHtml+'</ol></div>' : '',
    '</div>',
    '<div class="resume-action">',
    '<p class="eyebrow-small">Payment</p>',
    '<h3>'+amount+'</h3>',
    '<p class="tiny" id="casePaymentStatus">'+(['review','ready','delivered','closed'].includes(caseRow.status)?'Payment recorded. Do not pay again.':'Payment has not been confirmed for this case. You can open a fresh secure checkout; any older pending checkout is closed first.')+'</p>',
    ['review','ready','delivered','closed','escalated'].includes(caseRow.status) ? '' : '<button class="secondary full" id="retryPaymentBtn" type="button">Try payment again <span>→</span></button>',
    '<a class="secondary full" href="/case.html">Back to all cases</a>',
    '</div>',
    '</section>'
  ].join('');
  host.insertAdjacentHTML('beforebegin',detailHtml);
  if(reviewPack?.status==='ready' && !reviewApproved){
    $('#approveReviewBtn')?.addEventListener('click',()=>approveReviewPack(caseId));
  }
  if(!['escalated','closed','delivered'].includes(caseRow.status) && extractionStatus!=='complete'){
    $('#replaceNoticeBtn')?.addEventListener('click',()=>replaceNoticeForCase(caseId));
  }
  if(!['review','ready','delivered','closed','escalated'].includes(caseRow.status)){
    $('#retryPaymentBtn')?.addEventListener('click',()=>openCheckoutForCase(caseId,$('#casePaymentStatus')));
  }
}

async function boot(){
  if(!sb){showNotice('Account service is temporarily unavailable.','error');return;}
  const s=await session();
  if(!s){showNotice('You need to sign in to view your private cases.','error');setTimeout(()=>location.href='/',1200);return;}
  $('#signOutBtn').addEventListener('click',async()=>{await sb.auth.signOut();location.href='/';});
  const pending=JSON.parse(localStorage.getItem('noticeRescuePendingCase')||'null');
  const intent=localStorage.getItem('noticeRescueAuthIntent');
  if((intent==='resume-review'||new URLSearchParams(location.search).get('resume')==='review')&&pending){
    $('#resumePanel').classList.remove('hidden');
  }
  $('#startReviewBtn').addEventListener('click',startPaidReview);
  const params=new URLSearchParams(location.search);
  if(params.get('case_id')) await loadCaseDetail(s,params.get('case_id'));
  if(params.get('payment')==='success'&&params.get('case_id')){
    let confirmed=false;
    for(let attempt=0;attempt<6;attempt++){
      const {data:p,error:pe}=await sb.from('payments').select('status,paid_at,amount_pence').eq('case_id',params.get('case_id')).order('created_at',{ascending:false}).limit(1).maybeSingle();
      if(pe){showNotice('We could not verify the payment record yet. Do not pay again; refresh shortly.','error');break;}
      if(p?.status==='paid'){
        showNotice('Payment received. Your case is now in the review queue.','success');
        confirmed=true;
        await loadCaseDetail(s,params.get('case_id'));
        break;
      }
      if(attempt<5) await new Promise(resolve=>setTimeout(resolve,2000));
    }
    if(!confirmed && !$('#caseNotice').textContent) showNotice('We have your return from checkout. The payment record has not confirmed yet; do not pay again.','info');
  } else if(params.get('payment')==='cancelled'&&params.get('case_id')){
    showNotice('Checkout was cancelled. No payment was taken, and your private case remains saved.','info');
  }
  await loadCases(s);
}
boot();