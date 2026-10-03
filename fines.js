const GOVERNMENT_FINES = [
  {
    id:'hmrc-self-assessment',
    authority:'HMRC',
    name:'Self Assessment penalties',
    audience:'Sole traders, partners and individuals with Self Assessment obligations',
    trigger:'Late filing or late payment',
    summary:'Late Self Assessment returns can trigger fixed, daily and tax-geared penalties. Late payment can also trigger penalties and interest.',
    help:['Explain the penalty and key dates','Check the notice against the official rules','Map evidence for a reasonable-excuse appeal where relevant'],
    route:'If you disagree, HMRC provides an appeal route where you have a reasonable excuse.',
    source:'https://www.gov.uk/self-assessment-tax-returns/penalties',
    checked:'3 October 2026',
    paid:false
  },
  {
    id:'hmrc-vat',
    authority:'HMRC',
    name:'VAT penalties',
    audience:'VAT-registered businesses',
    trigger:'Late VAT return or late VAT payment',
    summary:'For accounting periods starting on or after 1 January 2023, late VAT returns use penalty points and late payment has separate time-based penalties.',
    help:['Explain the penalty-point system','Check payment timing and the next threshold','Prepare a list of records to gather before contacting HMRC'],
    route:'HMRC provides separate routes for challenging late-submission points/penalties and late-payment penalties.',
    source:'https://www.gov.uk/submit-vat-return/late-returns-and-payment',
    checked:'3 October 2026',
    paid:false
  },
  {
    id:'hmrc-paye',
    authority:'HMRC',
    name:'PAYE late filing or payment penalties',
    audience:'Employers running PAYE',
    trigger:'Late PAYE reporting or payment',
    summary:'HMRC can issue late payment or filing penalties. A PAYE penalty notice gives you 30 days to pay or appeal.',
    help:['Explain what the PAYE penalty notice means','Put the notice date and response deadline in one place','Prepare the facts and records needed for an appeal or payment'],
    route:'The official PAYE penalty service states that you have 30 days from the notice date to pay or appeal.',
    source:'https://www.gov.uk/pay-paye-penalty/overview',
    checked:'3 October 2026',
    paid:false
  },
  {
    id:'hmrc-corporation-tax',
    authority:'HMRC',
    name:'Corporation Tax penalties',
    audience:'Limited companies and organisations liable for Corporation Tax',
    trigger:'Late filing, inaccurate returns or other Corporation Tax failures',
    summary:'Corporation Tax penalties can arise from late filing, inaccuracies, failure to notify and other requirements. The amount depends on the failure and circumstances.',
    help:['Explain which penalty route you appear to be looking at','Map the relevant filing, payment or disclosure dates','Prepare an evidence checklist before an appeal or correction'],
    route:'HMRC says companies can appeal a Corporation Tax penalty they disagree with.',
    source:'https://www.gov.uk/guidance/corporation-tax-penalties',
    checked:'3 October 2026',
    paid:false
  },
  {
    id:'companies-house-accounts',
    authority:'Companies House',
    name:'Late accounts filing penalties',
    audience:'UK registered companies and LLPs',
    trigger:'Accounts delivered after the Companies House deadline',
    summary:'Late filing penalties apply automatically when accounts are received late. The amount depends on how late they arrive and the company type.',
    help:['Explain the penalty band','Check the filing timeline against the official guidance','Build the facts and evidence for an exceptional-circumstances appeal'],
    route:'Companies House says an appeal can succeed only where exceptional circumstances justify the registrar exercising limited discretion.',
    source:'https://www.gov.uk/government/publications/late-filing-penalties-from-companies-house/late-filing-penalties',
    checked:'3 October 2026',
    paid:false
  },
  {
    id:'companies-house-confirmation',
    authority:'Companies House',
    name:'Confirmation statement penalties',
    audience:'UK registered companies',
    trigger:'Confirmation statement not filed on time',
    summary:'Every company must file a confirmation statement at least once a year. Companies House may issue a financial penalty and may take steps towards strike-off if it is not filed.',
    help:['Explain the filing obligation','Point you to the official filing route','Keep the notice and next action together in a case record'],
    route:'Use the official Companies House guidance for the current filing and penalty position.',
    source:'https://www.gov.uk/guidance/filing-your-companys-confirmation-statement',
    checked:'3 October 2026',
    paid:false
  }
];

function governmentFineMatch(input){
  const kind=(input.kind||'').trim();
  const size=(input.size||'').trim();
  const notices=(input.notice||'').trim();
  const matches=GOVERNMENT_FINES.filter(item=>{
    if(kind==='sole-trader' && item.id.startsWith('companies-house')) return false;
    if(kind==='limited-company' && item.id==='hmrc-self-assessment') return false;
    if(kind==='employer' && item.id==='hmrc-self-assessment') return false;
    if(notices && notices!=='not-sure'){
      if(notices==='tax' && !item.id.startsWith('hmrc-')) return false;
      if(notices==='company' && !item.id.startsWith('companies-house')) return false;
      if(notices==='vat' && item.id!=='hmrc-vat') return false;
      if(notices==='paye' && item.id!=='hmrc-paye') return false;
    }
    return true;
  });
  return matches.slice(0,6);
}

if(typeof document!=='undefined'){
  const finderForm=document.querySelector('#governmentFinder');
  const finderResults=document.querySelector('#governmentFinderResults');
  const finderCards=document.querySelector('#governmentFinderCards');
  const finderNote=document.querySelector('#governmentFinderNote');
  function renderFinder(){
    const data=new FormData(finderForm);
    const matches=governmentFineMatch({kind:data.get('businessType'),size:data.get('businessSize'),notice:data.get('noticeArea')});
    finderCards.innerHTML=matches.map(item=>`<article class="fine-card">
      <div class="fine-card-top"><span class="authority-chip">${item.authority}</span><span class="source-date">Checked ${item.checked}</span></div>
      <h3>${item.name}</h3>
      <p class="fine-audience">${item.audience}</p>
      <p>${item.summary}</p>
      <div class="fine-help"><strong>How Rescue Notice can help</strong><ul>${item.help.map(x=>`<li>${x}</li>`).join('')}</ul></div>
      <p class="fine-route"><strong>Official route:</strong> ${item.route}</p>
      <div class="fine-card-actions"><a class="secondary" href="${item.source}" target="_blank" rel="noopener noreferrer">Open official guidance ↗</a><button class="link-button fine-focus" type="button" data-target="${item.id}">Use this as my starting point</button></div>
    </article>`).join('');
    finderNote.textContent=`${matches.length} official penalty route${matches.length===1?'':'s'} matched from the details you gave us. These are guidance matches, not a finding that you owe a penalty.`;
    finderResults.classList.remove('hidden');
    finderResults.scrollIntoView({behavior:'smooth',block:'start'});
    finderCards.querySelectorAll('.fine-focus').forEach(btn=>btn.addEventListener('click',()=>{
      const item=GOVERNMENT_FINES.find(x=>x.id===btn.dataset.target);
      if(item){
        const note=document.querySelector('#scopeNotice');
        if(note) note.innerHTML='<span class="notice-mark">✓</span><div><strong>Starting point selected.</strong><br>'+item.authority+' · '+item.name+'. The HMRC notice checker below is still limited to its supported notice classes; for other government penalties, use the official guidance and consider a professional review where needed.</div>';
        document.querySelector('#checker')?.scrollIntoView({behavior:'smooth',block:'start'});
      }
    }));
  }
  finderForm?.addEventListener('submit',e=>{e.preventDefault();renderFinder();});
}
if(typeof module!=='undefined') module.exports={GOVERNMENT_FINES,governmentFineMatch};
