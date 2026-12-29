// End-to-end test, using the real dialog, interaction and journal.
// Optional RELOAD_AFTER_THREE=1 reloads from local storage after the Library interview.
// TABLET_URL=http://127.0.0.1:8198/native/ node tests/native/v87/world120.cjs
const { chromium }=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio'];
// Give V8 less slack for discarded documents on memory-limited test hosts.
if(process.env.LEAN_CHROME)args.push('--js-flags=--optimize-for-size --max-old-space-size=384');
const b=await chromium.launch({executablePath:process.env.CHROME,args});
const page=await b.newPage({viewport:{width:960,height:670},serviceWorkers:'block',locale:'zh-CN',reducedMotion:'reduce'});
const err=[];
await page.addInitScript((story)=>{
 sessionStorage.setItem('dku.stream115','1');
 if(!localStorage.getItem('dku.native.v2.guest'))localStorage.setItem('dku.native.v2.guest',JSON.stringify({version:2,owner:'guest',...(story?{scene:'library',x:23,y:87,last:'door:library-east-1ujcrvu'}:{scene:'campus',x:1269.5,y:1188.73,last:''}),avatar:'01-qinghe',lang:'zh',sky:0,zoom:1,view:4,quiet:false,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]}));
 localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral',resolution:'auto'}));
},!!process.env.STORY_ONLY);
page.on('pageerror',e=>{console.error(e.stack?.slice(0,400));err.push(e.message)});
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){console.error(m.text().slice(0,400));err.push(m.text())}});
page.setDefaultTimeout(90000);
const key=async k=>{await page.evaluate(()=>document.querySelector('#world').focus());await page.keyboard.press(k)};
const journal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
const shot=async name=>{
 console.log('shot',name);if(!process.env.SHOT119)return;
 fs.mkdirSync(process.env.SHOT119,{recursive:true});
 await page.screenshot({path:require('path').join(process.env.SHOT119,'live-'+name+'.jpg'),quality:91,timeout:110000});
};
try{
 const entry=async()=>{
 const welcome=page.locator('.welcome112 [data-lang=zh]'),away=page.locator('#tablet.raised .put-away');
 await welcome.or(away).first().waitFor({timeout:100000});if(await welcome.isVisible())await welcome.click();await away.click();
 await page.waitForTimeout(500);await page.locator("#campusEntry").waitFor({state:"hidden",timeout:115000});
 };
 await page.goto((process.env.TABLET_URL||'http://127.0.0.1:8198/native/')+(process.env.RAW119?'?modules=raw':''),{waitUntil:'domcontentloaded',timeout:120000});await entry();console.log('entry');

 const ride=mode=>page.locator('[data-ride="'+mode+'"]');
 const clue=id=>page.locator('[data-mystery="'+id+'"]');
 const close=async()=>{await page.keyboard.press('Escape');await page.waitForTimeout(350)};
 await page.waitForTimeout(600);
 if(!process.env.STORY_ONLY){
 await key('Shift+f');await ride('bike').waitFor();await shot('rides');await ride('bike').click();
 await ride('bike').waitFor({state:'hidden',timeout:60000});await page.waitForTimeout(900);await shot('bike');
 const from=await journal();
 await page.keyboard.down('w');
 // Slow software renderers can take longer than a fixed wall-clock timeout
 // to present even one frame. Hold W for actual animation frames.
 await page.evaluate(()=>new Promise(resolve=>{
   let i=0;function tick(){if(++i===5)resolve();else requestAnimationFrame(tick);}
   requestAnimationFrame(tick);
 }));await page.keyboard.press('Space');await page.keyboard.up('w');
 await page.waitForTimeout(800);await key('Shift+f');assert.equal(await ride('bike').getAttribute('aria-pressed'),'true');
 await ride('scooter').click();await page.waitForTimeout(700);await shot('scooter');
 const to=await journal();
 console.log('bike',from?.x,from?.y,to.x,to.y);
 assert(!from||from.x!==to.x||from.y!==to.y);
 await key('f');await key('k');await page.locator('[data-encounter=enter]').click();await page.locator('[data-encounter=wave]').waitFor();await shot('players');
 await close();await key('v');await key('m');
 await page.locator('[data-gate=south-gate]').waitFor({state:'attached'});await page.locator('.map-legend').scrollIntoViewIfNeeded();await shot('map');await close();if(await page.locator('#tablet.raised .put-away').isVisible())await page.locator('#tablet.raised .put-away').click();
 console.log('world');
 }
 await key('j');await clue('begin').waitFor();await shot('mystery');await clue('begin').click();
 for(const [i,answer] of ['06','201','13','203','120','>>>>'].entries()){
   await clue('jump').click();await page.locator('#caseCall120').waitFor({timeout:90000});
   if(i===0||i===1){await page.evaluate(()=>new Promise(resolve=>{let n=0;function paint(){if(++n>11)resolve();else requestAnimationFrame(paint)}paint()}));await shot('witness'+i);}
   await page.locator('#caseCall120').click();await clue('inspect').click();
   if(i===0||i===5)await shot('evidence'+i);
   for(const ch of answer)await clue(ch==='>'?'right':'pick'+ch).click();
   await clue('verify').click();if(i===0)await shot('interview');await clue('reply'+(i%2)).click();
   console.log('evidence',i+1,(await journal()).scene);
   if(i===2&&process.env.RELOAD_AFTER_THREE){
     const checkpoint=async()=> (await journal()).progress.find(p=>p.startsWith('mystery120/'));
     const saved=await checkpoint();
     assert.match(saved,/^mystery120\/1\/1\/010\//);
     await page.reload({waitUntil:'domcontentloaded',timeout:120000});
     await entry();await key('j');
     await clue('jump').waitFor();
     assert.equal(await checkpoint(),saved);
     await shot('resume');console.log('PASS restored Library checkpoint and CCTE lead');
   }
   const next=clue('jump');
   if(i<5&&!(await next.isVisible())){
     console.log('actions',await page.locator('[data-mystery]').evaluateAll(bs=>bs.map(x=>x.dataset.mystery)));
     if(await clue('next').isVisible())await clue('next').click();
   }
 }
 await shot('six');
 for(const [pair,index] of [['03',1],['12',2],['45',0]]){
   for(const char of pair)await clue('pick'+char).click();
   await clue('claim'+index).click();await clue('verify').click();
 }
 await clue('ending2').click();await shot('final');
 console.log('ending', (await journal()).progress.filter(x=>x.includes('120')));
 assert.deepEqual(err,[]);console.log('PASS',process.env.STORY_ONLY?'six chapters':'world, movement and all six chapters');
}catch(e){
 console.error(e.stack);console.log(await page.locator('body').innerText().then(t=>t.slice(-460)).catch(()=>''));await shot('error').catch(()=>{});throw e;
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
