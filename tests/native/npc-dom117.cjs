// UI-only probe. Runs the real NPC modules without initialising a 3D renderer.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME});
 try{
 const page=await b.newPage({viewport:{width:390,height:844},locale:'en-US'});
 const errors=[],posts=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(r.method()==='POST'||r.url().includes('Kai'))posts.push(r.url());});
 page.setDefaultTimeout(10000);
 await page.route('**/native/fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel="stylesheet" href="./style.css"><main id="npcDialogueHud" hidden></main><dialog><article></article></dialog>'}));
 await page.goto(new URL('fixture',process.env.TABLET_URL||'http://127.0.0.1:8104/native/').href);
 await page.evaluate(async()=>{
  const json=f=>fetch(f).then(r=>r.json());
  const [{Motion},{createWorldDirector},{worldNpcUi},{router},{studioMasks,privatePortal},{terrain},data,roster,cast]=await Promise.all([
   import('./motion.mjs'),import('./npc-director/world-runtime.mjs'),import('./npc-director/world-ui.mjs'),import('./route.mjs'),import('./npc-director/src/studio-routes.mjs'),import('./site.mjs'),
   json('./pack/campus.json'),json('./pack/npc-defaults.json'),json('./npc-director/assets/cast.json')
  ]);
  const masks=await studioMasks(data.scenes,n=>fetch('./pack/'+n),await fetch('./pack/arrival116.bin').then(r=>r.arrayBuffer()));
  const motion=new Motion(data,masks);
  const blob=await fetch('./pack/landmarks.bin');
  const raw=await new Response(blob.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const extras=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,new DataView(raw).getUint32(12,true)))).scenes[0].extras;
  const site=terrain(motion,extras);
  motion.terrain=site;motion.grids.campus=site.bits;
  const director=createWorldDirector({motion,defaults:roster.npcs,cast,storage:localStorage});
  director.setPlanner(router(data,site.graph,privatePortal).guides);
  const validate=director.validateNpc;
  window.reviews=0;
  director.validateNpc=(...args)=>{window.reviews++;return validate(...args);};
  const language=()=>window.uiLang||'en';
  const ui=window.ui=worldNpcUi({director,hud:document.querySelector('main'),language,title:k=>k,voice:()=>{},toast:()=>{}});
  window.addEventListener('keydown',e=>{if(ui.key(e))e.preventDefault()});
  ui.open('guide-south-gate');
 });
 await page.context().setOffline(true);
 const hud=page.locator('main');
 await hud.getByText('Photo walk',{exact:true}).click();
 await hud.getByText('Rainy days?',{exact:true}).click();
 await hud.locator('p').filter({hasText:'puddle'}).waitFor();
 await hud.getByText('Back',{exact:true}).click();
 await hud.locator('.npc-chat-switch').click();
 await hud.getByText('Best angle?',{exact:true}).click();
 await hud.locator('.npc-log p').filter({hasText:'arrow'}).waitFor();
 const input=hud.locator('.npc-compose input');
 for(const [q,answer] of [['What can I photograph?','gateposts'],['Call me Kai','Kai'],['I prefer quiet places','quiet corner'],['Do you remember what I like?','quiet study']]){
  await input.fill(q);await input.press('Enter');
  await hud.locator('.npc-log p').filter({hasText:answer}).waitFor();
 }
 assert.equal(await hud.locator('.npc-history .npc-prompt').count(),4);
 await input.fill('Unsent message');
 await hud.locator('.npc-chat-switch').click();await hud.locator('.npc-chat-switch').click();
 assert.equal(await input.inputValue(),'Unsent message');
 assert(await hud.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().bottom<=innerHeight));
 await input.press('Escape');await hud.waitFor({state:'hidden'});
 console.log('PASS standalone DOM test of offline conversation, memory, mobile draft');
 await page.evaluate(()=>{ui.settings(document.querySelector('article'));document.querySelector('dialog').showModal();});
 const select=page.locator('#director-building'),board=page.locator('.director-timetable');
 assert.equal(await select.locator('option').count(),26);
 await select.selectOption('guide-south-gate');
 await board.getByText('Next stop',{exact:true}).click();
 assert.match(await board.locator('li[aria-current]').innerText(),/Reading in the Library/);
 await board.getByText('Memory',{exact:true}).click();
 assert.match(await board.locator('.guide-memory').innerText(),/Kai/);
 await board.getByRole('button',{name:'Forget Nickname'}).click();
 assert.doesNotMatch(await board.locator('.guide-memory').innerText(),/\nKai\n/);
 await board.getByText('Edit & import',{exact:true}).click();
 assert.equal(await page.evaluate(()=>window.reviews),0,'Do not validate routes before opening the inspector');
 await board.locator('summary').first().click();
 await board.locator('.guide-coordinates').filter({hasText:'campus min'}).waitFor();
 assert.equal(await page.evaluate(()=>window.reviews),1);
 const load=page.locator('#director-import'),status=page.locator('.director-import-status');
 await load.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{')});
 await status.filter({hasText:'syntax'}).waitFor();
 assert.equal(await select.inputValue(),'guide-south-gate');
 await load.setInputFiles('shared/campus/npc/characters.json');
 await status.filter({hasText:'imported'}).waitFor();
 assert(await page.locator('dialog[open]').evaluate(el=>el.scrollWidth<=el.clientWidth));
 console.log('PASS isolated timetable, departure navigation, selective deletion, lazy route estimates and import');
 await page.evaluate(()=>{
  document.querySelector('dialog').close();document.querySelector('article').replaceChildren();
  window.uiLang='zh';ui.open('guide-south-gate');
 });
 await hud.locator('.npc-chat-switch').click();
 await input.fill('我喜欢安静的地方');await input.press('Enter');
 await input.fill('还记得我吗');await input.press('Enter');
 await hud.locator('.npc-log p').filter({hasText:'安静的自习角落'}).waitFor();
 await input.press('Escape');
 await page.evaluate(()=>{ui.settings(document.querySelector('article'));document.querySelector('dialog').showModal();});
 await board.getByText('编辑与导入',{exact:true}).click();
 const editor=new URL(await board.locator('a').getAttribute('href'),page.url());
 assert.equal(editor.searchParams.get('guide'),'guide-south-gate');
 assert.equal(editor.searchParams.get('lang'),'zh');
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
 console.log('PASS local Chinese recall, language and selected guide transfer to Studio');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
