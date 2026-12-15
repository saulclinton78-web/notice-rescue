const assert=require('assert');
const { chromium }=require('playwright');

const BASE=(process.env.LIVE_SITE_URL||'https://notice-rescue.vercel.app').replace(/\/$/,'');
const BUILD='motion-cockpit-2026-10-04';

(async()=>{
  const browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.on('pageerror',err=>errors.push('pageerror: '+err.message));
  page.on('console',msg=>{if(msg.type()==='error') errors.push('console: '+msg.text());});

  async function open(path,marker=BUILD){
    let loaded=false;
    for(let attempt=0;attempt<12;attempt++){
      try{
        await page.goto(BASE+path,{waitUntil:'domcontentloaded',timeout:15000});
        if((await page.locator('meta[name="notice-rescue-build"]').getAttribute('content'))===marker){loaded=true;break;}
      }catch(_){}
      await page.waitForTimeout(5000);
    }
    assert(loaded,'Expected build marker '+marker+' was not observed at '+path);
  }

  await open('/');
  assert.strictEqual(errors.length,0,'Browser errors during initial load:\n'+errors.join('\n'));
  assert((await page.locator('h1').first().innerText()).includes('A government notice can be worrying.'));
  assert.strictEqual(await page.locator('.motion-progress').count(),1,'scroll progress rail should render');
  assert.strictEqual(await page.locator('.motion-progress').getAttribute('aria-hidden'),'true','decorative progress rail should stay hidden from assistive technology');
  assert((await page.locator('meta[name="notice-rescue-features"]').getAttribute('content')).includes('motion-system-v1'));

  await page.locator('.hero-cta').click();
  await page.waitForFunction(()=>{
    const progress=document.querySelector('.motion-progress');
    return progress && progress.style.transform!=='scaleX(0)';
  });
  await page.locator('#governmentFinder').waitFor({state:'visible',timeout:3000});
  await page.locator('#governmentFinder button[type="submit"]').click();
  await page.locator('#governmentFinderResults').waitFor({state:'visible',timeout:5000});
  assert((await page.locator('#governmentFinderNote').innerText()).includes('official penalty route'),'notice finder should explain matched official routes');
  assert(await page.locator('#governmentFinderCards a[href^="https://www.gov.uk/"]').count()>0,'notice finder should show official guidance links');
  await page.locator('header nav a[href="#checker"]').click();
  await page.locator('#noticeDate').fill('2026-09-01');
  await page.locator('#noticeDeadline').fill('2026-10-01');
  await page.locator('#reason').selectOption('hospital');
  await page.locator('#checkBtn').click();
  await page.locator('#results').waitFor({state:'visible',timeout:5000});
  assert(await page.locator('#resultTitle').innerText());
  assert(!await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),'supported SA route should show paid review');
  assert((await page.locator('#paidBoundary').innerText()).toLowerCase().includes('paid route'));

  await page.locator('#resetBtn').click();
  assert(await page.locator('#results').evaluate(el=>el.classList.contains('hidden')),'reset should hide results');

  await page.locator('.option[data-notice="mtd-late-submission"]').click();
  await page.locator('#noticeDate').fill('2026-09-01');
  await page.locator('#noticeDeadline').fill('2026-10-01');
  await page.locator('#checkBtn').click();
  await page.locator('#results').waitFor({state:'visible',timeout:5000});
  assert(await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),'MTD submission should hide paid route');

  await page.locator('.option[data-notice="other"]').click();
  await page.locator('#noticeDate').fill('2026-09-01');
  await page.locator('#noticeDeadline').fill('');
  await page.locator('#checkBtn').click();
  assert(await page.locator('#paidOffer').evaluate(el=>el.classList.contains('hidden')),'unsupported notice should hide paid route');
  assert((await page.locator('#resultTitle').innerText()).toLowerCase().includes('outside'));

  await page.getByRole('button',{name:'Sign in'}).click();
  await page.locator('#authModal').waitFor({state:'visible',timeout:3000});
  await page.getByRole('button',{name:/Send me a secure sign-in link/i}).click();
  assert((await page.locator('#authStatus').innerText()).toLowerCase().includes('enter your email'));
  await page.getByRole('button',{name:'Close'}).click();

  await page.setViewportSize({width:390,height:844});
  await open('/');
  assert(await page.locator('.hero-cta').isVisible());
  assert(await page.locator('h1').first().isVisible());
  assert.strictEqual(await page.locator('.motion-progress').count(),1,'scroll progress rail should render on mobile');
  assert.strictEqual(await page.locator('.motion-progress').getAttribute('aria-hidden'),'true');

  await open('/utility.html','case-cockpit-2026-10-04');
  assert(await page.locator('#utilityForm').isVisible());
  await page.locator('#utilityForm select[name="utilityType"]').selectOption('water');
  await page.locator('#utilityForm select[name="nation"]').selectOption('england');
  await page.locator('#utilityForm select[name="paymentDifficulty"]').selectOption('yes');
  await page.locator('#utilityForm input[name="arrears"]').fill('420');
  await page.locator('#utilityForm select[name="meterType"]').selectOption('metered');
  await page.locator('#utilityForm select[name="children"]').selectOption('3');
  await page.locator('#utilityForm select[name="medicalWaterUse"]').selectOption('no');
  await page.locator('#utilityForm button[type="submit"]').click();
  await page.locator('#utilityResult').waitFor({state:'visible',timeout:5000});
  assert((await page.locator('#utilitySummary').innerText()).length>20);
  assert((await page.locator('#utilityActions li').count())>=2);
  assert((await page.locator('#utilitySources a').count())>=2);
  assert(await page.locator('#utilitySavePanel').isVisible(),'private utility case controls should appear after route assessment');
  assert(await page.locator('#saveUtilityBtn').isVisible());

  await open('/utility.html?resume=utility','case-cockpit-2026-10-04');
  assert(await page.locator('#utilityResult').isVisible(),'utility route map should be restored after sign-in');
  assert(await page.locator('#utilitySavePanel').isVisible(),'private utility case controls should be restored after sign-in');
  assert((await page.locator('#utilitySummary').innerText()).length>20);

  await page.goto(BASE+'/case.html',{waitUntil:'domcontentloaded',timeout:15000});
  await page.waitForTimeout(2200);
  const privatePath=(new URL(page.url())).pathname;
  assert(privatePath==='/' || privatePath==='/case.html','anonymous case access should resolve to a controlled route');
  if(privatePath==='/case.html'){
    const noticeText=(await page.locator('body').innerText()).toLowerCase();
    assert(noticeText.includes('sign in'));
  }

  assert.strictEqual(errors.length,0,'Browser errors detected:\n'+errors.join('\n'));
  await browser.close();
  console.log('Notice Rescue browser smoke checks passed:',BASE);
})().catch(async err=>{try{await browser.close();}catch(_){} console.error(err);process.exit(1);});
