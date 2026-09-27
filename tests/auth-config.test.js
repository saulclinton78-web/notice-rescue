const assert=require('assert');

const BASE='https://gdxavpuhaevplwanutfo.supabase.co';
const KEY='sb_publishable_P_5JOkz_7eA9WV9-UY_Gow_JzX4WftM';

(async()=>{
  const r=await fetch(BASE+'/auth/v1/settings',{headers:{apikey:KEY}});
  assert.strictEqual(r.status,200,'Supabase Auth settings endpoint unavailable: '+r.status);
  const data=await r.json();
  assert(data && typeof data==='object','Supabase Auth settings response is not JSON');
  console.log('Notice Rescue Auth endpoint reachable. Redirect allowlisting requires Dashboard-level verification.');
})().catch(err=>{console.error(err);process.exit(1);});
