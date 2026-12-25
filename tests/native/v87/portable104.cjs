// Drive only the ordinary controls of the extracted file edition. Use a
// clean guest journal at the south gate, without injecting game functions.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({offline:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:860,height:510}}),p=await ctx.newPage();
  const errors=[],sent=[];p.setDefaultTimeout(120000);
  p.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message.slice(0,148))});
  p.on('request',r=>{if(r.url().includes('/api/npc/'))sent.push(r.url())});
  const data=JSON.parse(fs.readFileSync('dku-online/native/pack/campus.json'));
  const guide=JSON.parse(fs.readFileSync('dku-online/native/pack/npc-defaults.json')).npcs.find(n=>n.id==='guide-south-gate');
  const [u,v,x,z]=data.anchor,[a,,b]=guide.movement.home;
  await p.addInitScript(point=>{
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'}));
   if(location.pathname.endsWith('/native/index.html')){
    const journal={version:2,owner:'guest',scene:'campus',...point,last:'',avatar:'01-qinghe',lang:'zh',sky:0,zoom:1,view:4,quiet:true,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
    localStorage.setItem('dku.native.v2.guest',JSON.stringify(journal));
   }
  },{x:u+(a-x)*data.meterScale,y:v+(b-z)*data.meterScale+1.5});
  await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href);
  await p.locator('button[data-lang]').first().click();
  const goto=async id=>p.locator('dialog [data-dest='+id+']').click();
  await goto('settings');
  assert.equal(await p.locator('[data-resolution]').count(),5);
  await p.locator('[data-resolution="720"]').click();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.pond21.prefs')).resolution),'720');
  await p.locator('[data-resolution=auto]').click();
  console.log('PASS five resolution choices, 720p persisted, restored auto');
  await goto('today');
  await p.locator('dialog .campus-grid button').filter({hasText:'校园 NPC'}).first().click();
  const sel=p.locator('#director-building');
  await sel.waitFor();assert.equal(await sel.locator('option').count(),26);
  await sel.selectOption('guide-library');
  assert.equal(await p.locator('[data-guide-route]').getAttribute('data-guide-route'),'guide-library');
  await sel.selectOption('guide-south-gate');
  assert.equal(await p.locator('.director-timetable li').count(),5);
  await p.locator('.director-time input').fill('08:05');
  await p.locator('.director-time button').click();
  await p.waitForFunction(()=>document.querySelector('.director-timetable small')?.textContent.includes('08:05'));
  console.log('PASS timetable, 26 NPCs, 5 stops, changing guides and advancing time');
  await p.locator('[data-guide-route="guide-south-gate"]').click();
  await p.waitForFunction(()=>!document.querySelector('dialog[open]')&&document.querySelector('#head')?.textContent.includes('小梅'));
  console.log('PASS guide route uses campus and reaches Mei');
  await p.locator('#world').focus();await p.keyboard.press('KeyQ');
  await p.locator('.npc-chat-switch').click();
  assert(await p.locator('.npc-mode').isDisabled());
  const input=p.locator('.npc-compose input');await input.fill('小梅，你今天有什么安排？');
  await input.press('Enter');
  await p.waitForFunction(()=>document.querySelector('.npc-compose input')?.value===''&&document.querySelector('.npc-chat p')?.textContent.length>5);
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.querySelector('#npcDialogueHud').hidden);
  assert.deepEqual(sent,[]);assert.deepEqual(errors,[]);
  const life=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.npc.life.v1.guest')));
  assert(life.minutes>=485);assert(life.people['guide-south-gate'].visits>0);
  console.log('PASS Q, offline chat, interaction memory, Escape, zero NPC API requests');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,640));process.exitCode=1});
