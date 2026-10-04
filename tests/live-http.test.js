const assert=require('assert');

const BASE=(process.env.LIVE_SITE_URL||'https://notice-rescue.vercel.app').replace(/\/$/,'');
const EXPECTED_HOME_BUILD='interface-2026-10-03';
const EXPECTED_CASE_BUILD='government-fines-hub-2026-10-03';

async function get(path){
  const r=await fetch(BASE+path,{redirect:'follow'});
  return {response:r,body:await r.text()};
}

(async()=>{
  for(const path of ['/','/case.html']){
    const {response,body}=await get(path);
    assert.strictEqual(response.status,200,`${path} returned ${response.status}`);
    assert(body.includes('notice-rescue-build'),`${path} is missing the QA build marker`);
    const expected=path==='/'?EXPECTED_HOME_BUILD:EXPECTED_CASE_BUILD;
    assert(body.includes(expected),`${path} is not serving the expected QA build`);
  }

  const home=(await get('/')).body;
  const kase=(await get('/case.html')).body;
  assert(home.includes('Rescue Notice'),'homepage title/content missing');
  assert(home.includes('Find my government fine'),'homepage CTA missing');
  assert(home.includes('supabase-js@2.117.2'),'homepage SDK version mismatch');
  assert(kase.includes('Your cases'),'case page content missing');
  assert(kase.includes('supabase-js@2.117.2'),'case page SDK version mismatch');

  console.log('Notice Rescue live HTTP checks passed:',BASE);
})().catch(err=>{console.error(err);process.exit(1);});
