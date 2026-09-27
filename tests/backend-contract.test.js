const assert=require('assert');

const BASE='https://gdxavpuhaevplwanutfo.supabase.co/functions/v1';
const APIKEY='sb_publishable_P_5JOkz_7eA9WV9-UY_Gow_JzX4WftM';
const ORIGIN='https://notice-rescue.vercel.app';

async function request(path,options={}){
  return fetch(BASE+path,{
    ...options,
    headers:{
      apikey:APIKEY,
      Origin:ORIGIN,
      ...(options.headers||{})
    }
  });
}

(async()=>{
  const protectedFns=[
    'create-case',
    'extract-notice',
    'generate-review-pack',
    'approve-review-pack',
    'create-checkout-session'
  ];

  for(const fn of protectedFns){
    const preflight=await request('/'+fn,{
      method:'OPTIONS',
      headers:{
        'Access-Control-Request-Method':'POST',
        'Access-Control-Request-Headers':'authorization,content-type'
      }
    });
    assert(preflight.status>=200 && preflight.status<300,`${fn} preflight failed: ${preflight.status}`);
    assert.strictEqual(preflight.headers.get('access-control-allow-origin'),ORIGIN,`${fn} CORS origin is wrong`);

    const unauth=await request('/'+fn,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:'{}'
    });
    assert([401,403].includes(unauth.status),`${fn} should reject unauthenticated calls, got ${unauth.status}`);
  }

  const webhook=await fetch(BASE+'/stripe-webhook',{
    method:'POST',
    headers:{'Content-Type':'application/json',Origin:ORIGIN},
    body:'{}'
  });
  assert.strictEqual(webhook.status,400,'webhook must reject unsigned requests');

  console.log('Notice Rescue backend contract checks passed:',protectedFns.length,'protected functions + webhook signature gate.');
})().catch(err=>{console.error(err);process.exit(1);});
