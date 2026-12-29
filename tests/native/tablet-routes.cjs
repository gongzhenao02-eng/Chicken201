// IPAD-01 through IPAD-05. Use real same-origin documents and the built
// tablet, replacing only the 3D world with a tiny deterministic panel.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=new URL('../',process.env.TABLET_URL||'http://127.0.0.1:4173/native/');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,locale:'en-US',reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('wj.lang','en'));
  await page.route('**/native/index.html*',route=>route.fulfill({contentType:'text/html',body:`
   <!doctype html><html lang="en"><body><dialog></dialog><script type="module">
   import {TabletOS} from './tablet/os.mjs';
   import {AppRegistry} from './tablet/registry.mjs';
   const dialog=document.querySelector('dialog');
   window.apps=AppRegistry;
   window.tablet=TabletOS({dialog,live:()=>false,pause(){},close(){tablet.hide()},
     openPanel(id){dialog.dataset.page=id;dialog.textContent=id;dialog.show()},
     target(id){window.target=id},canBack:()=>false});
   tablet.deepLink(new URLSearchParams(location.search));
   </script>`}));
  const active=page.frameLocator('.os-content iframe:not([inert])');
  const app=async id=>page.locator('.os-window:not([hidden])[data-app="'+id+'"]').waitFor();
  const back=()=>page.locator('.os-previous').click();
  const home=()=>page.locator('.home-indicator').click();
  const launch=async id=>{await page.locator('.launcher [data-launch="'+id+'"]').click();await app(id)};
  const go=async (path,id)=>{
   await page.goto(new URL(path,base).href);
   await app(id);
   assert.equal(new URL(page.url()).searchParams.get('app'),id);
  };
  await go('social.html?tab=posts','explore');
  assert.deepEqual(await page.evaluate(()=>[apps.length,apps.flatMap(a=>a.tabs).length,Math.max(...apps.map(a=>a.tabs.length))]),[16,27,3]);
  assert.deepEqual(await page.locator('.os-tabs button').allTextContents(),['Feed','Boards','Night forum']);
  await active.locator('[data-action=create-post]').click();
  await active.locator('#postForm [name=title]').fill('One feed');
  await active.locator('#postForm [name=body]').fill('Across bookmarks');
  await active.locator('#postForm').evaluate(form=>form.requestSubmit());
  await active.getByText('One feed',{exact:true}).first().waitFor();
  for(const path of ['social.html?tab=space','campus-space.html','social.html#posts']){
    await go(path,'explore');
    await active.getByText('One feed',{exact:true}).first().waitFor();
  }
  await go('social.html#space/atlas','projects');
  await active.locator('#prChat input').waitFor();
  await go('rooms.html?room=rally','messages');
  await active.locator('[data-action=thread][data-id=court][aria-current=true]').waitFor();
  assert.equal(await page.locator('.os-tabs button').count(),0);
  await active.locator('[data-action=dm-filter][data-id=Projects]').click();
  await active.locator('[data-action=thread][data-id="project:mapping:general"]').click();
  await app('projects');
  await back();await app('messages');
  console.log('PASS old bookmarks, persistent feed and single project conversation');
  await home();await launch('explore');
  await page.locator('.os-tabs button').nth(1).click();
  await active.locator('[data-board=study]').click();
  await active.locator('[data-topic=STUDY]').waitFor();
  await back();
  await active.locator('[data-board=projects]').click();
  await app('projects');await back();await app('explore');
  await home();await launch('services');
  await active.locator('a[href="#directory"]').click();
  await page.locator('dialog[data-page=resources]').waitFor();
  await back();
  await page.locator('.os-tabs button').nth(1).click();
  await active.locator('.rm-save').waitFor();
  assert.equal(await active.locator('.h-nav a').count(),0);
  await active.locator('a.rm-guide[href^="#atlas"]').click();
  await app('map');
  await active.locator('#at-b').waitFor();
  await active.locator('[data-zoom="1"]').click();
  const zoom=await active.locator('[data-zoom="0"]').textContent();
  await active.locator('a[href="#trails"]').first().click();
  await active.locator('.h-tool[href="#atlas"]').waitFor();
  await back();
  assert.equal(await active.locator('[data-zoom="0"]').textContent(),zoom);
  await back();await app('services');await active.locator('.rm-save').waitFor();
  await home();await launch('calendar');
  await active.locator('[data-action=cal-meetup]').click();
  await app('events');await active.locator('#page').waitFor();
  await back();await app('calendar');
  await home();await launch('journal');
  await page.locator('.os-tabs button').nth(1).click();
  await active.locator('.h-tool[href="#inbox"]').click();
  await active.locator('.h-tool[href="#notices"]').waitFor();
  await back();await app('journal');
  assert.deepEqual(errors,[]);
  console.log('PASS tablet handoffs, contextual Back, zoom, room and meeting routes');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
