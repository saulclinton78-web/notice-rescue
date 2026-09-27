const assert=require('assert');

const BASE='https://gdxavpuhaevplwanutfo.supabase.co/rest/v1/rule_catalog';
const KEY='sb_publishable_P_5JOkz_7eA9WV9-UY_Gow_JzX4WftM';

(async()=>{
  const url=BASE+'?status=eq.active&select=rule_key,version,status,source_key,source_url,checked_at,content&order=rule_key';
  const r=await fetch(url,{headers:{apikey:KEY,Authorization:'Bearer '+KEY}});
  assert.strictEqual(r.status,200,'rule catalog endpoint unavailable: '+r.status);
  const rows=await r.json();
  assert(Array.isArray(rows) && rows.length>=4,'active rule catalog unexpectedly small');
  const required=['TAX-PENALTY-APPEAL','SELF-ASSESSMENT-LATE-FILING','MTD-INCOME-TAX-2026-27-QUARTERLY','MTD-INCOME-TAX-2026-27-LATE-PAYMENT'];
  for(const key of required){
    const row=rows.find(x=>x.rule_key===key);
    assert(row,'missing active rule '+key);
    assert.strictEqual(row.status,'active',key+' is not active');
    assert(String(row.source_url||'').startsWith('https://www.gov.uk/'),key+' source is not an official GOV.UK URL');
    assert(row.checked_at,'missing checked_at for '+key);
    const age=Date.now()-Date.parse(row.checked_at+'T00:00:00Z');
    assert(age>=0 && age<14*86400000,key+' rule review is older than 14 days');
  }
  const appeal=rows.find(x=>x.rule_key==='TAX-PENALTY-APPEAL');
  assert.strictEqual(appeal.version,1);
  assert.strictEqual(appeal.content?.appeal_days,30);
  console.log('Notice Rescue live rule corpus checks passed:',rows.length,'active rules.');
})().catch(err=>{console.error(err);process.exit(1);});
