const UTILITY_SOURCES = {
  waterOfwat: {label:'Ofwat — your water bill', url:'https://www.ofwat.gov.uk/households/your-water-bill/', key:'OFWAT-WATER-BILL', checked:'2026-10-03'},
  waterHelp: {label:'Ofwat — problems paying your bill', url:'https://www.ofwat.gov.uk/households/your-water-bill/problems-paying-your-bill/', key:'OFWAT-WATER-DEBT', checked:'2026-10-03'},
  waterSupport: {label:'Ofwat — customer assistance', url:'https://www.ofwat.gov.uk/households/customer-assistance/', key:'OFWAT-WATER-SUPPORT', checked:'2026-10-03'},
  watersure: {label:'GOV.UK — WaterSure reform', url:'https://www.gov.uk/government/news/reduced-bills-for-around-300000-households-in-watersure-reform', key:'GOV-WATERSURE-2026', checked:'2026-10-03'},
  energyHelp: {label:'Ofgem — help with energy bills', url:'https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/get-help-your-home-or-business-energy-bills', key:'OFGEM-ENERGY-DEBT', checked:'2026-10-03'},
  psr: {label:'Ofgem — Priority Services Register', url:'https://www.ofgem.gov.uk/your-energy-supply/how-manage-your-energy-supply/join-your-suppliers-priority-services-register', key:'OFGEM-PSR', checked:'2026-10-03'},
  govBills: {label:'GOV.UK — help with bills and essential costs', url:'https://www.gov.uk/cost-of-living/bills-housing-health', key:'GOV-BILLS-2026', checked:'2026-10-03'}
};

function utilityAssessment(input){
  const type = input.utilityType;
  const nation = input.nation || 'england';
  const arrears = Number(input.arrears || 0);
  const struggling = input.paymentDifficulty === 'yes';
  const meter = input.meterType || 'unknown';
  const vulnerable = input.vulnerability === 'yes';
  const children = Number(input.children || 0);
  const medicalWaterUse = input.medicalWaterUse === 'yes';
  const actions = [];
  const evidence = ['Your latest bill and the page showing the balance or amount due','Any recent payment-plan, arrears or enforcement letters','A short record of what you can realistically afford each month'];
  const warnings = ['Do not ignore the supplier: early contact is usually safer than waiting for debt recovery or enforcement.','Do not promise an amount you cannot maintain. Ask for an affordable arrangement and keep the confirmation.'];
  let title = type === 'water' ? 'Your water bill: identify the help route first' : 'Your energy bill: identify the support route first';
  let summary = '';
  let sources = [UTILITY_SOURCES.govBills];

  if(type === 'water'){
    sources = [UTILITY_SOURCES.waterHelp, UTILITY_SOURCES.waterSupport, UTILITY_SOURCES.watersure];
    actions.push('Contact the water company promptly and ask what affordability, social-tariff and repayment options apply to your account.');
    if(arrears > 0) actions.push('Ask for a full balance breakdown and an affordable repayment arrangement before the debt is passed further through recovery.');
    if(meter === 'metered' && (children >= 3 || medicalWaterUse) && (nation === 'england' || nation === 'wales')){
      actions.push('Check WaterSure eligibility. It is a metered-bill support route for eligible lower-income households with high essential water use; eligibility and implementation differ by nation.');
    }
    if(vulnerable) actions.push('Tell the water company about any vulnerability or communication/access needs and ask what extra support is available.');
    if(nation === 'scotland') actions.push('Water charging and support arrangements are different in Scotland; use the relevant Scottish Water/local support route rather than applying an England/Wales rule.');
    if(nation === 'northern-ireland') actions.push('Water arrangements are different in Northern Ireland; do not apply England/Wales household water rules to this case.');
    summary = arrears > 0 || struggling
      ? 'The safest first move is to establish the exact balance, the reason for it and the support or repayment route available from the water company. Household water customers in England and Wales cannot be disconnected for non-payment, but unpaid bills can still progress through recovery.'
      : 'The bill should be checked for the charging basis, meter status and any support scheme that could reduce or manage the cost.';
    evidence.push('Whether the property is metered, unmetered or assessed');
    if(medicalWaterUse) evidence.push('Evidence of the qualifying medical or essential-water-use circumstances, if the supplier asks for it');
    if(children >= 3) evidence.push('Household information relevant to the WaterSure eligibility check');
  } else {
    sources = [UTILITY_SOURCES.energyHelp, UTILITY_SOURCES.psr, UTILITY_SOURCES.govBills];
    actions.push('Contact the energy supplier and ask for an affordable payment plan or a review of existing payments and debt repayments.');
    if(arrears > 0) actions.push('Ask whether the supplier has a hardship fund, grant or debt-support scheme and keep a written record of the outcome.');
    if(vulnerable) actions.push('Check the supplier and network operator Priority Services Register and ask for the support relevant to your circumstances.');
    if(input.prepayment === 'yes' && arrears > 0) actions.push('If you use a prepayment meter, ask the supplier to review the debt-repayment amount so it remains affordable.');
    if(input.supplierProblem === 'yes') actions.push('If you cannot resolve the problem with the supplier, use the supplier complaints process and consider independent consumer advice.');
    summary = arrears > 0 || struggling
      ? 'Energy suppliers can offer payment-plan reviews, payment breaks or reductions and access to hardship support. The exact route depends on the supplier and your circumstances.'
      : 'Start by checking the bill, tariff, meter readings and any support you may be eligible for before assuming the amount is correct.';
    evidence.push('Recent meter readings and whether the bill is based on an actual or estimated reading');
    evidence.push('Whether the account is credit, direct debit or prepayment');
  }

  return {type, title, summary, actions, evidence, warnings, sources, safeBoundary:'This is decision support, not a guarantee of eligibility or a substitute for the supplier, regulator or independent debt advice.'};
}

if(typeof module !== 'undefined') module.exports={utilityAssessment,UTILITY_SOURCES};

if(typeof document !== 'undefined'){
  const $=s=>document.querySelector(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const form=$('#utilityForm');
  const result=$('#utilityResult');
  form?.addEventListener('submit',e=>{
    e.preventDefault();
    const data=new FormData(form);
    const input=Object.fromEntries(data.entries());
    input.children=Number(input.children||0);
    const r=utilityAssessment(input);
    renderUtilityResult(input,r);
  });
  function renderUtilityResult(input,r,scroll=true){
    $('#utilityTitle').textContent=r.title;
    $('#utilitySummary').textContent=r.summary;
    $('#utilityActions').innerHTML=r.actions.map(x=>'<li>'+esc(x)+'</li>').join('');
    $('#utilityEvidence').innerHTML=r.evidence.map(x=>'<li>'+esc(x)+'</li>').join('');
    $('#utilityWarnings').innerHTML=r.warnings.map(x=>'<li>'+esc(x)+'</li>').join('');
    $('#utilitySources').innerHTML=r.sources.map(s=>'<a class="source-item" target="_blank" rel="noopener noreferrer" href="'+s.url+'"><span>'+esc(s.label)+'</span><small>'+s.key+' · checked '+s.checked+'</small></a>').join('');
    localStorage.setItem('noticeRescuePendingUtility',JSON.stringify({...input,assessment:r}));
    $('#utilitySavePanel')?.classList.remove('hidden');
    const save=$('#saveUtilityBtn');
    if(save){save.classList.remove('hidden');save.textContent='Save this bill privately →';}
    result.classList.remove('hidden');
    if(scroll)result.scrollIntoView({behavior:'smooth',block:'start'});
  }
  const pendingText=localStorage.getItem('noticeRescuePendingUtility');
  if(new URLSearchParams(location.search).get('resume')==='utility'&&pendingText){
    try{
      const pending=JSON.parse(pendingText);
      if(pending&&['water','energy'].includes(pending.utilityType)){
        renderUtilityResult(pending,utilityAssessment(pending),false);
      }
    }catch(_){}
  }
  });
}

async function saveUtilityCase(){
  const pending=JSON.parse(localStorage.getItem('noticeRescuePendingUtility')||'null');
  const status=document.querySelector('#utilitySaveStatus');
  const file=document.querySelector('#utilityBillFile')?.files?.[0];
  if(!pending||!file){if(status)status.textContent='Choose the utility bill PDF first.';return;}
  if((file.type&&file.type!=='application/pdf')&&!/\\.pdf$/i.test(file.name)){if(status)status.textContent='Please use a PDF bill.';return;}
  if(file.size>12*1024*1024){if(status)status.textContent='Please use a PDF under 12MB.';return;}
  const client=window.supabase?.createClient('https://gdxavpuhaevplwanutfo.supabase.co','sb_publishable_P_5JOkz_7eA9WV9-UY_Gow_JzX4WftM');
  if(!client){if(status)status.textContent='Account service is unavailable.';return;}
  const {data:{session}}=await client.auth.getSession();
  if(!session){
    localStorage.setItem('noticeRescueUtilityNeedsAuth','1');
    const email=prompt('Enter your email address to receive a secure sign-in link:');
    if(!email)return;
    if(status)status.textContent='Sending your secure sign-in link…';
    const {error}=await client.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:location.origin+'/utility.html?resume=utility',shouldCreateUser:true}});
    if(error){if(status)status.textContent=error.message;return;}
    if(status)status.textContent='Link sent. Open the newest email in this browser, then return here.';
    return;
  }
  const save=document.querySelector('#saveUtilityBtn'); if(save)save.disabled=true;
  if(status)status.textContent='Creating your private case…';
  const {data:createData,error:createError}=await client.functions.invoke('create-case',{body:{
    notice:pending.utilityType==='water'?'utility-water':'utility-energy',
    noticeDate:null,noticeDeadline:null,today:new Date().toISOString().slice(0,10),
    reason:null,filedDate:null,assessment:pending.assessment,
    utilityType:pending.utilityType,nation:pending.nation
  }});
  if(createError||!createData?.case_id){if(status)status.textContent='We could not save the case yet. Please try again.';if(save)save.disabled=false;return;}
  const caseId=createData.case_id;
  const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  const path=session.user.id+'/'+caseId+'/'+Date.now()+'-'+safe;
  const {error:up}=await client.storage.from('case-documents').upload(path,file,{contentType:'application/pdf',upsert:false});
  if(up){if(status)status.textContent='The case was created, but the bill upload failed. You can retry from My cases.';if(save)save.disabled=false;return;}
  const {error:doc}=await client.from('case_documents').insert({case_id:caseId,owner_id:session.user.id,storage_path:path,filename:file.name,mime_type:'application/pdf',file_size:file.size,document_role:'utility-bill',extraction_status:'pending'});
  if(doc){await client.storage.from('case-documents').remove([path]);if(status)status.textContent='The case was created, but the bill record could not be saved.';if(save)save.disabled=false;return;}
  if(status)status.textContent='Checking the bill PDF…';
  const extraction=await client.functions.invoke('extract-utility-bill',{body:{case_id:caseId}});
  if(extraction.error||extraction.data?.status!=='complete'){if(status)status.textContent=(extraction.data?.reason||'We stopped because the bill could not be safely read.')+' No payment has been taken.';if(save)save.disabled=false;return;}
  location.href='/case.html?case_id='+encodeURIComponent(caseId);
}
if(typeof document!=='undefined'){
  document.querySelector('#saveUtilityBtn')?.addEventListener('click',saveUtilityCase);
  const pending=localStorage.getItem('noticeRescuePendingUtility');
  if(new URLSearchParams(location.search).get('resume')==='utility'&&pending){
    document.querySelector('#utilitySavePanel')?.classList.remove('hidden');
  }
}
