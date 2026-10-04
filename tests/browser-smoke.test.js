const assert=require('assert');
const { chromium }=require('playwright');

const BASE=(process.env.LIVE_SITE_URL||'https://notice-rescue.vercel.app').replace(/\/$/,'');
const BUILD='interface-2026-10-03';

(async()=>{
  const browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.on('pageerror',err=>errors.push('pageerror: '+err.message));
  page.on('console',msg=>{
    if(msg.type()==='error') errors.push('console: '+msg.text());
  });

  // Wait for the deployed build marker so the test does not race Vercel's deployment.
  let loaded=false;
  for(let attempt=0;attempt<12;attempt++){
    try{
      await page.goto(BASE+'/',{waitUntil:'domcontentloaded',timeout:15000});
      if((await page.locator('meta[name="notice-rescue-build"]').getAttribute('content'))===BUILD){
        loaded=true;
        break;
      }
    }catch(_){}
    await page.waitForTimeout(5000);
  }
  assert(loaded,'Expected QA build marker was not observed on the live site');
  assert.strictEqual(errors.length,0,'Browser errors during initial load:\n'+errors.join('\n'));

  const heroText=await page.locator('h1').first().innerText();
  assert(heroText.includes('Your notice is complicated.'),'2026 hero copy is missing');
  await page.getByRole('link',{name:/Start with the details/i}).click();
  await page.locator('#noticeDate').fill('2026-09-01');
  await page.locator('#noticeDeadline').fill('2026-10-01');
  await page.locator('#reason').selectOption('hospital');
  await page.locator('#checkBtn').click();
  await page.locator('#results').waitFor({state:'visible',timeout:5000});
  assert(await page.locator('#resultTitle').innerText());
  assert.notStrictEqual(await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),true,'supported SA route should show paid review');
  assert((await page.locator('#paidBoundary').innerText()).toLowerCase().includes('paid route'));

  // Reset must clear the result view and return the checker to the start.
  await page.locator('#resetBtn').click();
  assert.strictEqual(await page.locator('#results').evaluate(el=>el.classList.contains('hidden')),true,'reset should hide results');

  // MTD routes may be checked, but must not expose the paid automation route until separately verified.
  await page.locator('.option[data-notice="mtd-late-submission"]').click();
  await page.locator('#noticeDate').fill('2026-09-01');
  await page.locator('#noticeDeadline').fill('2026-10-01');
  await page.locator('#checkBtn').click();
  await page.locator('#results').waitFor({state:'visible',timeout:5000});
  assert.strictEqual(await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),true,'MTD submission should hide paid route');
  assert((await page.locator('#resultTitle').innerText()).length>5);

  // Run the stale-result regression when the deployed build contains the feature marker.
  const liveFeatures=await page.locator('meta[name="notice-rescue-features"]').getAttribute('content').catch(()=>null);
  if((liveFeatures||'').split(',').includes('result-invalidation-v1')){
    await page.locator('#noticeDeadline').fill('2026-10-02');
    assert.strictEqual(await page.locator('#results').evaluate(el=>el.classList.contains('hidden')),true,'changing a checked field should invalidate stale results');
    await page.locator('#noticeDeadline').fill('2026-10-01');
    await page.locator('#checkBtn').click();
    await page.locator('#results').waitFor({state:'visible',timeout:5000});
  }else{
    console.log('SKIP deployed-build-gated stale-result browser check: feature marker not present on current live deployment');
  }

  // Mismatch dates must stop the paid route.
  await page.locator('.option[data-notice="sa-late-filing"]').click();
  await page.locator('#noticeDate').fill('2026-09-01');
  await page.locator('#noticeDeadline').fill('2026-10-05');
  await page.locator('#checkBtn').click();
  assert.strictEqual(await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),true,'deadline mismatch should hide paid route');

  // Unsupported class must stop the paid route.
  await page.locator('#noticeDeadline').fill('2026-10-05');
  await page.locator('#checkBtn').click();
  assert.strictEqual(await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),true,'deadline mismatch should hide paid route');

  // Unsupported class must stop the paid route.
  await page.locator('.option[data-notice="other"]').click();
  await page.locator('#noticeDate').fill('2026-09-01');
  await page.locator('#noticeDeadline').fill('');
  await page.locator('#checkBtn').click();
  assert.strictEqual(await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),true,'unsupported notice should hide paid route');
  assert((await page.locator('#resultTitle').innerText()).toLowerCase().includes('outside'));

  // Sign-in modal should open without sending an email.
  await page.getByRole('button',{name:'Sign in'}).click();
  await page.locator('#authModal').waitFor({state:'visible',timeout:3000});
  await page.getByRole('button',{name:/Send me a secure sign-in link/i}).click();
  assert((await page.locator('#authStatus').innerText()).toLowerCase().includes('enter your email'));
  await page.getByRole('button',{name:'Close'}).click();

  // Check the narrow/mobile layout and that the primary CTA remains visible.
  await page.setViewportSize({width:390,height:844});
  await page.goto(BASE+'/',{waitUntil:'domcontentloaded',timeout:15000});
  assert(await page.locator('.hero-cta').isVisible(),'primary mobile CTA should remain visible');
  assert(await page.locator('h1').first().isVisible(),'mobile hero heading should be visible');

  // Utility route must render as a complete free experience before any account/payment step.\n  await page.goto(BASE+'/utility.html',{waitUntil:'domcontentloaded',timeout:15000});\n  assert.strictEqual(await page.locator('meta[name="notice-rescue-build"]').getAttribute('content'),'case-cockpit-2026-10-04');\n  assert(await page.locator('#utilityForm').isVisible(),'utility form should be visible');\n  await page.locator('#utilityForm select[name="utilityType"]').selectOption('water');\n  await page.locator('#utilityForm select[name="nation"]').selectOption('england');\n  await page.locator('#utilityForm select[name="paymentDifficulty"]').selectOption('yes');\n  await page.locator('#utilityForm input[name="arrears"]').fill('420');\n  await page.locator('#utilityForm select[name="meterType"]').selectOption('metered');\n  await page.locator('#utilityForm select[name="children"]').selectOption('3');\n  await page.locator('#utilityForm select[name="medicalWaterUse"]').selectOption('no');\n  await page.locator('#utilityForm button[type="submit"]').click();\n  await page.locator('#utilityResult').waitFor({state:'visible',timeout:5000});\n  assert((await page.locator('#utilitySummary').innerText()).length>20,'utility route summary should be populated');\n  assert((await page.locator('#utilityActions li').count())>=2,'utility route should expose practical actions');\n  assert((await page.locator('#utilitySources a').count())>=2,'utility route should expose official sources');\n  assert(await page.locator('#utilitySavePanel').isVisible(),'save panel should appear after the free route map');
  assert(await page.locator('#saveUtilityBtn').isVisible(),'utility save action should be available after the free route map');\n\n  // Private case page must not expose case data to anonymous users.
  await page.goto(BASE+'/case.html',{waitUntil:'domcontentloaded',timeout:15000});
  await page.waitForTimeout(2200);
  const privatePath=(new URL(page.url())).pathname;
  assert(privatePath==='/' || privatePath==='/case.html','anonymous case access should resolve to a controlled route');
  if(privatePath==='/case.html'){
    const noticeText=(await page.locator('body').innerText()).toLowerCase();
    assert(noticeText.includes('sign in'),'anonymous case page should show sign-in requirement');
  }

  assert.strictEqual(await page.locator('meta[name="notice-rescue-build"]').getAttribute('content'),BUILD);

  await browser.close();
  assert.strictEqual(errors.length,0,'Browser errors detected:\n'+errors.join('\n'));
  console.log('Notice Rescue browser smoke checks passed:',BASE);
})().catch(async err=>{
  try{await browser.close();}catch(_){}
  console.error(err);
  process.exit(1);
});
