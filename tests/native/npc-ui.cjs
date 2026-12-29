// Run from the repository root with Playwright and the built Web campus on port 8104.
// This test uses a fresh browser context and checks chat with networking disabled.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const root=path.resolve('dku-online/native');
const url=process.env.TABLET_URL||'http://127.0.0.1:8104/native/';
async function exercise(browser){
 const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1050,height:700},locale:'en-US'});
 const errors=[],requests=[],masks=[];
 const t0=Date.now();
 const phase=label=>console.log('NPC UI',label,Date.now()-t0,'ms');
 page.on('pageerror',e=>{errors.push(e.message);console.error('Page error',e.message);});
 page.on('request',r=>{
  const p=new URL(r.url()).pathname;
  if(p.endsWith('.stand')||p.endsWith('/arrival116.bin'))masks.push(p);
 });
 page.setDefaultTimeout(30000);
 page.on('request',r=>{if(r.method()==='POST'||r.url().includes('Kai'))requests.push(r.url());});
 const data=require(path.join(root,'pack/campus.json'));
 const {blank,mainKey}=await import(pathToFileURL(path.join(root,'save.mjs')).href);
 const j=blank({data}),[u,v,x,z]=data.anchor;
 const roster=require(path.join(root,'pack/npc-defaults.json')).npcs;
 const mei=roster.find(n=>n.id==='guide-south-gate');
 j.x=u+(mei.movement.home[0]-x)*data.meterScale;
 j.y=v+(mei.movement.home[2]+1-z)*data.meterScale;
 j.lang='en';
 await page.addInitScript(({mainKey,j})=>{
  localStorage.setItem('wj.lang','en');localStorage.setItem(mainKey,JSON.stringify(j));
 },{mainKey,j});
 await page.goto(url,{waitUntil:'domcontentloaded'});
 if(await page.locator('.welcome112 [data-lang=en]').count())await page.locator('.welcome112 [data-lang=en]').click();
 await page.locator('.put-away').click();
 await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&document.querySelector('#world').width>320,null,{timeout:120000});
 // A software WebGL driver can finish canvas setup well before first arrival.
 // Wait for the playable prompt before pressing the interaction key.
 phase('canvas');
 await page.waitForFunction(()=>document.querySelector('#head')?.textContent.includes('Mei')&&
   !document.querySelector('dialog[open]'),null,{timeout:150000,polling:300})
   .catch(async e=>{throw Error(e.message+' '+errors.join(' | ')+' '+(await page.locator('body').innerText()).slice(0,300))});
 phase('guide');
 await page.keyboard.press('q');
 const hud=page.locator('#npcDialogueHud');
 await hud.locator('.npc-talk-choice').first().waitFor({timeout:90000})
   .catch(async e=>{throw Error(e.message+' '+errors.join(' | ')+' '+(await page.locator('body').innerText()).slice(0,350))});
 phase('in conversation');
 await page.context().setOffline(true);
 await hud.getByText('Photo walk',{exact:true}).click();
 await hud.getByText('Rainy days?',{exact:true}).click();
 await hud.locator('p').filter({hasText:'puddle'}).waitFor();
 await hud.getByText('Back',{exact:true}).click();
 phase('dialogue branch');
 await hud.locator('.npc-chat-switch').click();
 await hud.getByText('Best angle?',{exact:true}).click();
 await hud.locator('.npc-log p').filter({hasText:'arrow'}).waitFor();
 const input=hud.locator('.npc-compose input');
 await input.fill('What can I photograph?');await input.press('Enter');
 await hud.locator('.npc-log p').filter({hasText:'gateposts'}).waitFor();
 await input.fill('Call me Kai');await input.press('Enter');
 await hud.locator('.npc-log p').filter({hasText:'Kai'}).waitFor();
 await input.fill('I prefer quiet places');await input.press('Enter');
 await hud.locator('.npc-log p').filter({hasText:'quiet corner'}).waitFor();

 await input.fill('Do you remember what I like?');await input.press('Enter');
 await hud.locator('.npc-log p').filter({hasText:'quiet study'}).waitFor();
 assert.deepEqual(requests,[]);
 assert.equal(await hud.locator('.npc-history .npc-prompt').count(),4);
 await page.setViewportSize({width:390,height:844});
 await input.fill('Unsent message');
 await hud.locator('.npc-chat-switch').click();await hud.locator('.npc-chat-switch').click();
 assert.equal(await input.inputValue(),'Unsent message');
 assert(await hud.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().bottom<=innerHeight));
 phase('offline dialogue');
 await page.context().setOffline(false);
 await input.press('Escape');await hud.waitFor({state:'hidden'});
 // Return from the mobile conversation at the same viewport before resizing.
 // The first software-rendered frame after a pause can take several seconds.
 await page.locator('#os-wake').click({timeout:90000});
 await page.locator('#tablet.raised').waitFor();
 phase('tablet resumed');
 await page.setViewportSize({width:1050,height:700});
 await page.locator('[data-launch=guides]').click();
 const select=page.locator('#director-building'),board=page.locator('.director-timetable');
 assert.equal(await select.locator('option').count(),26);
 await select.selectOption(mei.id);
 await board.getByRole('button',{name:'Next guide'}).click();
 assert.notEqual(await select.inputValue(),mei.id);
 await board.getByRole('button',{name:'Previous guide'}).click();
 assert.equal(await select.inputValue(),mei.id);
 await board.getByText('Next stop',{exact:true}).click();
 assert.match(await board.locator('li[aria-current]').innerText(),/Reading in the Library/);
 assert.equal(await board.locator('.guide-nav time').innerText(),'10:00');
 await page.setViewportSize({width:375,height:820});
 await board.getByText('Memory',{exact:true}).click();
 assert.match(await board.locator('.guide-memory').innerText(),/Kai/);
 await board.getByRole('button',{name:'Forget Nickname'}).click();
 assert.doesNotMatch(await board.locator('.guide-memory').innerText(),/\nKai\n/);
 await board.getByText('Edit & import',{exact:true}).click();
 const load=page.locator('#director-import'),status=page.locator('.director-import-status');
 await load.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{')});
 await status.filter({hasText:'syntax'}).waitFor();
 assert.equal(await select.inputValue(),mei.id);
 await load.setInputFiles('shared/campus/npc/characters.json');
 await status.filter({hasText:'imported'}).waitFor();
 assert(await page.locator('dialog[open]').evaluate(el=>el.scrollWidth<=el.clientWidth));
 const studio=new URL(await board.locator('a').getAttribute('href'),page.url());
 assert.equal(studio.searchParams.get('guide'),mei.id);
 // Verify Studio also works with a fresh profile and no previous imports.
 await page.evaluate(()=>localStorage.removeItem('dku-npc-authoring-v1'));
 assert.equal(studio.searchParams.get('lang'),'en');
 masks.length=0;
 phase('timetable');
 await page.goto(studio.href);
 await page.waitForFunction(()=>document.querySelector('#modelStatus')?.dataset.label==='ready');
 assert.deepEqual(masks,['/native/pack/arrival116.bin']);
 assert.match(await page.locator('#name').innerText(),/Mei/);
 assert.equal(await page.locator('#guide-schedule time').count(),5);
 await page.locator('#search').fill('Mei');
 assert(await page.locator('#list .building').count()>1);
 await page.locator('#search').fill('');
 await page.locator('.npc-custom-choices button').first().click();
 await page.locator('#language').click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('wj.lang')),'zh');
 assert.match(await page.locator('#guide-schedule').innerText(),/每日行程/);
 await page.locator('#line').filter({hasText:mei.profile.greeting.zh}).waitFor();
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('.npc-picker button').last().click();
 const form=page.locator('.npc-author-dialog');
 assert.equal(await form.locator('input').first().inputValue(),'Mei');
 await form.getByText('检查路线',{exact:true}).click();
 assert.match(await form.locator('[data-n=status]').innerText(),/10:00/);
 await form.locator('[data-n=save]').click();
 await form.waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dku-npc-authoring-v1')).npcs[0].id),mei.id);
 assert.deepEqual(errors,[]);
 console.log('PASS local chat without networking, mobile chat, timetable, JSON import and bilingual Studio with one walk mask request');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{await exercise(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
