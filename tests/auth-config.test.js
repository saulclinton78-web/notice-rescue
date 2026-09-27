const assert=require('assert');
const BASE='https://gdxavpuhaevplwanutfo.supabase.co';
const KEY='sb_publishable_P_5JOkz_7eA9WV9-UY_Gow_JzX4WftM';
(async()=>{
  const r=await fetch(BASE+'/auth/v1/settings',{headers:{apikey:KEY}});
  assert.strictEqual(r.status,200,'Supabase Auth settings endpoint unavailable: '+r.status);
  const data=await r.json();
  const site=String(data.site_url||data.siteUrl||'');
  const allow=String(data.uri_allow_list||data.uriAllowList||'');
  const combined=site+'\n'+allow;
  console.log('AUTH_CONFIG_SITE='+site);
  console.log('AUTH_CONFIG_ALLOWLIST='+allow);
  assert(combined.includes('https://notice-rescue.vercel.app'),'Production Vercel redirect is not present in Supabase Auth configuration');
  console.log('Notice Rescue auth configuration check passed. Site/redirect config is publicly reporting the Vercel production origin.');
})().catch(err=>{console.error(err);process.exit(1);});
