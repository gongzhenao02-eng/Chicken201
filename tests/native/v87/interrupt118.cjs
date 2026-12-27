// Run on a served Web build, with one page and one WebGL context.
// TABLET_URL=http://127.0.0.1:8198/native/ node tests/native/v87/interrupt118.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const url=new URL(process.env.TABLET_URL||'http://127.0.0.1:8198/native/');
url.searchParams.set('modules','raw');
url.searchParams.set('lang','en');
const library={
 version:2,owner:'guest',scene:'library',x:23,y:87,last:'door:library-east-1ujcrvu',
 avatar:'01-qinghe',lang:'en',sky:0,zoom:1,view:4,quiet:false,music:false,marker:'',
 progress:[],saved:[],seen:[],plans:[],stamps:[]
};
const destinations=['residence-15a-102','residence-15b-102','gallery-15f'];
const academic='academic-building';
const model=/\/ab\/academic\.glb(?:\?|$)/;
const point='const id=L.target(location.search,data.targets,data.aliases);';
// Expose a fresh value snapshot. No references to live scene objects,
// setters, movement functions, or private navigation shortcuts.
const probe=`
  Object.defineProperty(window,'interrupt118',{get(){
    const stride=camera?.cast?.stride;
    return Object.freeze({
      ready:!!camera&&!loading&&!paused&&!camera.streaming&&!arrival.open,
      scene:s.scene,x:s.x,y:s.y,near,sitting,seat:s.seatTarget?.id||'',
      pose:stride?.playing,resting:stride?.resting,tablet:tablet.openNow,
      wantAB,abReady:!!s.ab?.ready,music:music.state()
    });
  }});
`;

async function run(browser){
 // Continue to test the same seat after its move upstairs. Keep the original
 // journal fixture available when exercising the legacy interior switch.
 if(url.searchParams.get('interiors')!=='legacy'){
   const {library119}=await import('../../../dku-online/src/native87/lib119.mjs');
   const scale=JSON.parse(fs.readFileSync(path.join(__dirname,'../../../dku-online/native/pack/campus.json'))).meterScale;
   const n=library119.floors.findIndex(f=>f.anchors?.['seat:library-2']);
   assert(n>=0);const p=library119.floors[n].anchors['seat:library-2'];
   library.x=p[0]*scale;library.y=p[1]*scale;
   library.progress=['floor119/library/'+(n+1)];
 }
 const page=await browser.newPage({viewport:{width:1050,height:748},locale:'en-US',
   serviceWorkers:'block',reducedMotion:'reduce'});
 page.setDefaultTimeout(35000);
 const errors=[],gate=Promise.withResolvers();
 let requests=0,step='opening';
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,220));});
 await page.route('**/main.mjs*',async route=>{
   const response=await route.fetch(),source=await response.text();
   if(!source.includes(point)){
     errors.push('Missing observation point in main.mjs');
     return route.abort();
   }
   await route.fulfill({response,body:source.replace(point,probe+point)});
 });
 await page.route(model,async route=>{
   requests++;
   await gate.promise;
   if(!page.isClosed())await route.continue().catch(e=>{if(!page.isClosed())errors.push(e.message);});
 });
 await page.addInitScript(journal=>{
   if(window!==window.top)return;
   localStorage.setItem('wj.lang','en');
   localStorage.setItem('dku.native.v2.guest',JSON.stringify(journal));
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({
     track:'auto',mode:'neutral',quality:'dynamic',resolution:'auto',
     mute:false,music:.22,ui:0,steps:0,ambience:0
   }));
   // Inject just one media-policy failure. Restore the native decoder
   // before the retry. All subsequent play calls use real audio assets.
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
     if(/\/score118\/pages\.mp3(?:\?|$)/.test(this.src)){
       HTMLMediaElement.prototype.play=play;
       return Promise.reject(new DOMException('Simulated first-play denial','NotAllowedError'));
     }
     return play.call(this);
   };
 },library);
 const sample=()=>page.evaluate(()=>window.interrupt118);
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
 const position=({scene,x,y,last})=>[scene,x,y,last];
 const capture=async name=>{
   if(!process.env.SHOT118)return;
   fs.mkdirSync(process.env.SHOT118,{recursive:true});
   await page.screenshot({path:path.join(process.env.SHOT118,'interrupt-'+name+'.png')});
 };
 const world=page.locator('#world'),away=page.locator('#tablet.raised .put-away');
 const panel=page.locator('dialog[open] [data-score118]');
 const toggle=panel.locator('#toggle');
 const button=scene=>panel.locator('[data-visit="'+scene+'"]');
 const waiting=page.locator('dialog[open].ab-wait .ab-arriving');
 const open=async()=>{
   await world.focus();await page.keyboard.press('Shift+B');await panel.waitFor();
   if(!await panel.locator('details').evaluate(d=>d.open))await panel.locator('summary').click();
 };
 const readyAtSeat=()=>page.waitForFunction(()=>{
   const v=window.interrupt118;
   return v?.ready&&!v.tablet&&v.scene==='library'&&v.near==='seat:library-2'&&!v.sitting;
 },null,{timeout:125000});
 // Return via the normal guest-import preview rather than a test teleport
 // or a page reload. Keep the same renderer and controllers across trips.
 const importSeat=async()=>{
   await world.focus();await page.keyboard.press('Escape');
   await page.locator('#tablet.raised .os-dock [data-launch="settings"]').click();
   const label={name:'Import guest copy',exact:true};
   await page.locator('dialog[open][data-page="settings"]').getByRole('button',label).click();
   const preview=page.locator('dialog[open][data-page="import"]');
   await preview.locator('input[type=file]').setInputFiles({
     name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))
   });
   await preview.getByRole('button',label).click();
   await readyAtSeat();
   assert.deepEqual(position(await saved()),position(library));
 };
 try{
   await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000});
   const welcome=page.locator('.welcome112 [data-lang=en]');
   await welcome.or(away).first().waitFor({timeout:120000});
   if(await welcome.isVisible())await welcome.click();
   await away.click();await readyAtSeat();
   step='blocked playback';
   await open();await toggle.click();
   await page.waitForFunction(()=>window.interrupt118.music.blocked);
   assert.equal((await saved()).music,true);
   assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   await capture('blocked');
   await toggle.click();
   await page.waitForFunction(()=>{
     const m=window.interrupt118.music;
     return m.key==='pages'&&m.requested&&!m.blocked&&!m.error&&!m.muted&&m.playing&&m.seconds>.2;
   });
   assert.equal(await toggle.getAttribute('aria-pressed'),'true');
   assert.equal((await saved()).music,true);
   await toggle.click();
   await page.waitForFunction(()=>!window.interrupt118.music.playing);
   assert.equal((await saved()).music,false);
   await away.click();await readyAtSeat();
   console.log('PASS one denied play, one trusted retry, native decoding, saved pause');

   for(const [index,scene] of destinations.entries()){
     step='seated departure to '+scene;
     if(index)await importSeat();
     await world.focus();await page.keyboard.press('q');
     await page.locator('dialog[open] [data-semantic="seat"]').click();
     await page.waitForFunction(()=>{
       const v=window.interrupt118;
       return v.sitting&&v.seat==='seat:library-2'&&v.resting&&v.pose==='seated';
     });
     if(!index)await capture('seated');
     await open();await button(scene).click();
     // No movement keys after arriving. They would mask a stuck sit pose.
     await page.waitForFunction(scene=>{
       const v=window.interrupt118;
       return v.ready&&!v.tablet&&v.scene===scene&&!v.sitting&&!v.seat&&v.resting===false&&
         !!v.pose&&!['door','sitDown','seated','standUp'].includes(v.pose);
     },scene,{timeout:60000});
     const v=await sample();
     assert.equal((await saved()).scene,scene);
     await capture(scene);
     console.log('PASS seated departure',scene,v.pose);
   }

   step='cold AB cancellation';
   const origin=position(await saved());
   await open();
   assert.equal((await sample()).abReady,false);assert.equal(requests,0);
   await Promise.all([page.waitForRequest(model),button(academic).click()]);
   await waiting.waitFor();assert((await sample()).wantAB);
   await capture('ab-loading');
   await page.keyboard.press('Escape');
   await waiting.waitFor({state:'detached'});await panel.waitFor();
   assert.equal((await sample()).wantAB,false);
   assert.deepEqual(position(await saved()),origin);

   // Reuse the same delayed load. Leaving through the tablet must cancel
   // the second request too, without aborting the shared model download.
   step='close tablet during AB load';
   await button(academic).click();await waiting.waitFor();
   assert((await sample()).wantAB);
   await away.click();
   await page.waitForFunction(()=>!window.interrupt118.tablet&&!window.interrupt118.wantAB);
   gate.resolve();
   await page.waitForFunction(()=>window.interrupt118.abReady,null,{timeout:125000});
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   const after=await sample();
   assert.equal(after.scene,origin[0]);assert.equal(after.wantAB,false);
   assert.deepEqual(position(await saved()),origin);
   console.log('PASS Esc and tablet close cancel AB without a late teleport or save');

   step='enter AB after cancellation';
   await open();await button(academic).click();
   await page.waitForFunction(scene=>{
     const v=window.interrupt118;
     return v.ready&&v.scene===scene&&!v.tablet&&!v.wantAB&&document.body.classList.contains('ab-inside-game');
   },academic,{timeout:65000});
   assert.equal((await saved()).scene,academic);
   assert.equal(requests,1);assert.deepEqual(errors,[]);
   await capture('ab-inside');
   console.log('PASS successful AB re-entry with one model request');
 }catch(error){
   console.error('FAILED',step,'AB requests',requests,await sample().catch(()=>null));
   console.error('dialogs',await page.locator('dialog[open]').evaluateAll(ds=>ds.map(d=>d.dataset.page||d.id)).catch(()=>[]));
   await capture('failure').catch(()=>{});throw error;
 }finally{
   gate.resolve();await page.close();
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
   args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{await run(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
