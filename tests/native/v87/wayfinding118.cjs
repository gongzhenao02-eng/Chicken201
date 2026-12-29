// TABLET_URL=http://127.0.0.1:8198/native/ SHOT118=/tmp/guide node tests/native/v87/wayfinding118.cjs
// A single touch viewport, one page, no app hooks. Start an empty local
// guest journal inside A to avoid loading the outside campus in SwiftShader.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const k=require('../../../dku-online/native/pack/campus.json').meterScale;
const site=process.env.TABLET_URL||'http://127.0.0.1:8198/native/';
const journal='dku.native.v2.guest';
const initial={
 version:2,owner:'guest',scene:'residence-15a-102',x:0,y:-3.45*k,
 last:'door:undergraduate-student-residence-courtyard-i-east-1biof3v',
 avatar:'01-qinghe',sky:0,zoom:1,view:4,quiet:true,music:false,marker:'',
 progress:[],saved:[],seen:[],plans:[],stamps:[]
};
async function main(browser){
 const {plans,targetAt}=await import('../../../dku-online/src/native87/plans102.mjs');
 const page=await browser.newPage({
   viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,
   serviceWorkers:'block',reducedMotion:'reduce'
 });
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('page error',e.message);});
 page.on('console',m=>{
   if(m.type()==='error'&&!m.text().includes('404')){
     errors.push(m.text().slice(0,360));console.error(errors.at(-1));
   }
 });
 page.setDefaultTimeout(105000);
 await page.addInitScript(({journal,initial})=>{
   const lang=new URL(location.href).searchParams.get('lang');
   localStorage.setItem('wj.lang',lang);
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'mobile',mode:'neutral',resolution:'auto'}));
   localStorage.setItem(journal,JSON.stringify({...initial,lang}));
 },{journal,initial});
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),journal);
 let phase='start';
 const capture=async name=>{
   if(!process.env.SHOT118)return;
   fs.mkdirSync(process.env.SHOT118,{recursive:true});
   await page.screenshot({path:path.join(process.env.SHOT118,name+'.png')});
 };
 const inside=async locator=>{
   const m=await locator.evaluate(el=>{
     const r=el.getBoundingClientRect();
     return [r.left,r.right,innerWidth,el.scrollWidth,el.clientWidth];
   });
   const [left,right,w,scroll,client]=m;
   assert(left>=-1&&right<=w+1&&client>0&&scroll<=client+2,phase+' overflow '+m.join(','));
 };
 const clearOfControls=async hud=>{
   await inside(hud);
   const collisions=await hud.evaluate(root=>{
     const r=root.getBoundingClientRect(),overlaps=[];
     for(const el of document.querySelectorAll('#sceneMeta,#fieldbook [data-action=me],#compass,#lens,#campusRail')){
       const b=el.getBoundingClientRect();
       if(b.width&&b.height&&r.right>b.left&&r.left<b.right&&r.top<b.bottom&&r.bottom>b.top)
         overlaps.push(el.id||el.dataset.action);
     }
     return overlaps;
   });
   assert.deepEqual(collisions,[],phase+' HUD covers controls '+collisions.join(','));
 };
 async function load(lang,ab=false){
   const url=new URL(site);url.searchParams.set('lang',lang);
   if(ab){url.searchParams.set('ab','visit');url.searchParams.set('at','display');}
   phase=lang+(ab?'-AB':'-A');
   await page.goto(url.href,{waitUntil:'domcontentloaded'});
   const welcome='.welcome112 [data-lang='+lang+']';
   const ready=ab?'.ab-tools:not([hidden]) .ab-place':'#tablet.raised .put-away';
   await page.locator(welcome+':visible,'+ready+':visible').first().waitFor();
   if(await page.locator(welcome).isVisible())await page.locator(welcome).tap();
   if(!ab)await page.locator(ready).tap();
   await page.locator(ab?ready:'#r101-hud:not([hidden])').waitFor();
   await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&document.querySelector('#world')?.width>100);
 }
 async function halls(lang){
   await load(lang);
   const hud=page.locator('#r101-hud'),panel=page.locator('#r101 .diagram');
   const menu=hud.locator('[data-dorm=menu]');
   for(const id of ['A','B']){
     phase=lang+'-hall-'+id;
     if(id==='B'){
       await menu.tap();await page.locator('#r101 [data-hall=B]').tap();
       await page.waitForFunction(()=>/\/\s*B\b/.test(document.querySelector('#r101-hud [data-dorm=menu]')?.textContent));
     }
     const info=hud.locator('.info:not([hidden])');await info.waitFor();
     const text=await info.textContent(),start=await saved();
     assert.equal(start.scene,'residence-15'+id.toLowerCase()+'-102');
     const zh=lang==='zh';
     if(id==='A')assert.match(text,zh?/联动任务/:/Quest/);
     else assert.match(text,zh?/搪瓷杯/:/Enamel mug/);
     await clearOfControls(hud);await capture(phase+'-hud');
     await menu.tap();await panel.waitFor();await inside(panel);
     const selected=panel.locator('[data-map102][aria-pressed=true]');
     assert.equal(await selected.getAttribute('data-map102'),id==='A'?'talk':'left');
     const map=panel.locator('canvas');
     await map.scrollIntoViewIfNeeded();await inside(map);
     const key=id==='A'?'left':'right',p=plans[id];
     const [l,b,r,t]=p.bounds,[x,z]=p.zones[key];
     const unit=Math.min(660/(r-l),490/(t-b)),rect=await map.boundingBox();
     // Tap the actual numbered pin at CSS size, not its list equivalent.
     await map.tap({position:{
       x:rect.width*(.5+(x-(l+r)/2)*unit/740),
       y:rect.height*(.5-(z-(b+t)/2)*unit/570)
     }});
     assert.equal(await selected.getAttribute('data-map102'),key);
     const preview=await saved();assert.equal(start.x,preview.x);assert.equal(start.y,preview.y);
     const go=panel.locator('[data-go118='+key+']');
     await go.scrollIntoViewIfNeeded();await inside(go);await capture(phase+'-map');
     await go.tap();
     const action=hud.locator('[data-dorm=point]:not([hidden])');await action.waitFor();
     const after=await saved();assert.equal(after.scene,start.scene);assert.deepEqual(after.progress,start.progress);
     const u=after.x/k,v=-after.y/k;
     assert.equal(targetAt(id,u,v,Math.atan2(u-x,z-v)),key);
     assert.equal(await page.locator('dialog[open]').count(),0);
     const name=await action.textContent();
     assert.match(name,id==='A'?(zh?/退件台/:/Returns/):(zh?/铜闸/:/Brass valves/));
     await clearOfControls(hud);await capture(phase+'-arrival');
     console.log('PASS',phase,text,'→',name,'preview, arrival, interaction ready');
   }
 }
 async function academic(lang){
   await load(lang,true);
   const zh=lang==='zh',menu=page.locator('.ab-place'),guide=page.locator('.ab-guide');
   const option=guide.locator('.ab-options button').first(),tabs=guide.locator('.ab-tabs button');
   const exhibit=guide.locator('[data-exhibit]');
   for(const [n,id,x,y,title] of [
     [0,'canal-studies',-11.88,22.95,zh?'水乡小品':'Canal studies'],
     [1,'crosscurrents',17.21,-7.85,zh?'桥影组画':'Crosscurrents']
   ]){
     phase=lang+'-AB-'+(n+1);
     await menu.tap();await guide.waitFor();
     if(!n){
       await tabs.nth(2).tap();assert.equal(await exhibit.count(),0);
       assert.equal(await guide.locator('.ab-row').count(),19);
       await capture(lang+'-AB-3-map');
     }
     await tabs.nth(n).tap();await exhibit.waitFor();
     assert.equal(await exhibit.getAttribute('data-exhibit'),id);
     assert.ok((await exhibit.textContent()).includes(title));
     assert.equal(await guide.locator('.ab-row').count(),n?30:26);
     if(await option.getAttribute('aria-pressed')!=='true')await option.tap();
     await exhibit.scrollIntoViewIfNeeded();await inside(guide);await inside(exhibit);
     await capture(phase+'-map');
     await exhibit.tap();await guide.waitFor({state:'hidden'});
     await page.waitForFunction(({journal,x,y})=>{
       const v=JSON.parse(localStorage.getItem(journal));
       return v?.scene==='academic-building'&&Math.hypot(v.x-x,v.y-y)<.05;
     },{journal,x:512*(n+1)+x*k,y:512-y*k});
     await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
     await capture(phase+'-arrival');
     console.log('PASS',phase,title,'exhibition arrival, original tour numbering');
   }
 }
 try{
   for(const lang of (process.env.LANG118?[process.env.LANG118]:['zh','en'])){
     await page.setViewportSize(lang==='zh'?{width:390,height:844}:{width:360,height:800});
     if(process.env.ONLY118!=='ab')await halls(lang);
     if(process.env.ONLY118!=='halls')await academic(lang);
   }
   assert.deepEqual(errors,[]);console.log('PASS touch layouts without rendering or script errors');
 }catch(error){
   console.error('Failed phase',phase,await page.locator('dialog[open]').evaluateAll(ds=>ds.map(el=>el.dataset.page)).catch(()=>[]));
   await capture('error-'+phase).catch(()=>{});throw error;
 }finally{await page.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
   args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{await main(browser);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
