// Exercise actual browser decoding, gestures, pause and persistence on the
// assembled Web client or on an unpacked, fully offline Portable copy.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict');
const portable=process.argv[2];
const route=process.env.WALK118==='1';
const url=portable?pathToFileURL(path.resolve(portable,'index.html')):new URL(process.env.TABLET_URL||'http://127.0.0.1:8198/native/');
const k=require('../../../dku-online/native/pack/campus.json').meterScale;
const lang=process.env.LANG118||'en';
url.searchParams.set('lang',lang);
async function run(browser){
 const page=await browser.newPage({viewport:{width:1050,height:748},serviceWorkers:'block',offline:!!portable});
 const errors=[],urls=[],miss=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,120));});
 page.on('request',r=>{if(/score118\/.+\.mp3/.test(r.url()))urls.push(r.url().split('/').pop());});
 page.on('requestfailed',r=>{if(/score118\//.test(r.url()))miss.push(r.url().split('/').pop());});
 page.setDefaultTimeout(105000);
 const j={version:2,owner:'guest',scene:'residence-15a-102',x:0,y:-3.45*k,last:'door:undergraduate-student-residence-courtyard-i-east-1biof3v',
   avatar:'01-qinghe',lang,sky:0,zoom:1,view:4,quiet:false,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
 await page.addInitScript(j=>{
  localStorage.setItem('wj.lang',j.lang);
  localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:false,ambience:0,ui:0,steps:0,quality:'dynamic',mode:'neutral',resolution:'auto'}));
  localStorage.setItem('dku.native.v2.guest',JSON.stringify(j));
  const native=window.Audio;
  window.preview118=[];
  window.Audio=new Proxy(native,{construct(target,args){
    const audio=new target(...args);
    window.preview118.push(audio);return audio;
  }});
 },j);
 const active=()=>page.evaluate(()=>window.preview118.filter(x=>!x.paused&&x.src).map(x=>[x.src.split('/').pop(),x.currentTime,x.volume,x.duration]));
 const waitFor=file=>page.waitForFunction(file=>{
   const a=window.preview118.filter(x=>!x.paused&&x.src);
   return file?a.length===1&&a[0].src.endsWith(file)&&a[0].currentTime>.05&&a[0].volume>.01&&!a[0].error:a.length===0;
 },file,{timeout:26000});
 const capture=async name=>{
   if(!process.env.SHOT118)return;
   fs.mkdirSync(process.env.SHOT118,{recursive:true});
   await page.screenshot({path:path.join(process.env.SHOT118,name+'.png')});
 };
 try{
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const en=page.locator('.welcome112 [data-lang='+lang+']');
  await page.locator('.welcome112 [data-lang='+lang+'],#tablet.raised .put-away').first().waitFor();
  if(await en.isVisible())await en.click();
  if(process.env.LAUNCH118==='1'){
   const icons=page.locator('#tablet.raised .launcher .shortcut');
   const home=page.locator('#tablet.raised .launcher [data-launch="music"]');
   await home.waitFor();assert.equal(await icons.count(),15);
   for(const [width,height] of [[1050,748],[390,844],[360,740],[844,390],[1050,748]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(550);
    await home.scrollIntoViewIfNeeded();
    const hit=await home.evaluate(b=>{
      const r=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    await capture('launcher-'+width+'-'+lang);
    assert(hit,'Unreachable Music at '+width);
    const overlap=await icons.evaluateAll(icons=>{
      const boxes=icons.map(i=>i.getBoundingClientRect());
      return boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5));
    });
    assert(!overlap,'Music launcher overlap at '+width);
   }
   await home.click();
   await page.locator('[data-score118]').waitFor();
   assert.equal(urls.length,0);
   console.log('PASS 15 launcher icons / phone, landscape, desktop / open without autoplay');
  }
  await page.locator('#tablet.raised .put-away').click();
  await page.locator('#r101-hud:not([hidden])').waitFor();
  assert.equal(urls.length,0);
  assert.deepEqual(await active(),[]);
  await page.locator('#world').focus();await page.keyboard.press('b');await waitFor('pages.mp3');
  console.log('PASS opt-in only and automatic indoor music',await active());
  const panel=page.locator('[data-score118]');
  if(route){
   const stops=[
    ['visitor-center','day'],['academic-building','day'],['innovation-building','day'],['library','pages'],
    ['community-center-w','pages'],['community-center-e','pages'],['conference-center','pages'],
    ['sports-complex','laps'],['water-pavilion','lake'],['residence-15a-102','pages'],
    ['residence-15b-102','lake'],['gallery-15f','stars']
   ];
   let idx=0;
   for(const [scene,cue] of stops){
    await page.locator('#world').focus();
    await page.keyboard.press('Shift+B');await panel.waitFor();
    if(!await panel.locator('details').evaluate(d=>d.open))await panel.locator('summary').click();
    assert.equal(await panel.locator('[data-visit]').count(),stops.length);
    await page.waitForTimeout(180);
    const b=panel.locator('[data-visit="'+scene+'"]');
    if(idx===0||idx===6)await capture('walk-'+idx+'-'+lang);
    if(idx===6){
     await page.setViewportSize({width:390,height:844});
     await panel.locator('summary').evaluate(t=>t.scrollIntoView({block:'start'}));
     await page.waitForTimeout(550);await capture('walk-phone-'+lang);
     assert(await panel.evaluate(host=>{
      const c=host.shadowRoot.querySelector('.case');
      const r=host.getBoundingClientRect();
      return r.left>=-1&&r.right<=innerWidth+1&&c.scrollWidth<=c.clientWidth+1;
     }));
    }
    if(idx===8)await page.setViewportSize({width:1050,height:748});
    await b.click();
    await page.waitForFunction(scene=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).scene===scene,scene,{timeout:65000});
    await panel.waitFor({state:'hidden'});await waitFor(cue+'.mp3');
    const journal=await page.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
    assert(!journal.progress.some(p=>/^(gallery94|stella|secrets109|ninth|field111)\//.test(p)));
    assert.deepEqual(journal.stamps,[]);
    console.log('PASS location',++idx,scene,cue);
   }
   await page.keyboard.press('b');await waitFor('');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).music),false);
   assert.deepEqual(errors,[]);
   console.log('PASS 12 locations, five automatic cues, save integrity, mobile and desktop',portable?'file':'HTTP');
   return;
  }
  await page.keyboard.press('Shift+B');
  await panel.waitFor();
   page.setDefaultTimeout(19500);
  const select=panel.locator('#cue'),play=panel.locator('#toggle');
  assert.equal(await select.inputValue(),'auto');
  assert.equal(await play.getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(680);await capture('player-'+lang);
  await panel.locator('#volume').evaluate(node=>{node.value='0';node.dispatchEvent(new Event('input'));});
  await waitFor('');
  await panel.locator('#volume').evaluate(node=>{node.value='28';node.dispatchEvent(new Event('input'));});
  await waitFor('pages.mp3');
  await play.click();await waitFor('');
  await play.click();await waitFor('pages.mp3');
  await panel.locator('#next').click();await waitFor('lake.mp3');
  await panel.locator('#prev').click();await waitFor('pages.mp3');
  for(const key of ['day','lake','laps','stars','classic','carefree','auto']){
    const file=({classic:'dream-culture.wav',carefree:'carefree.wav',auto:'pages.mp3'})[key]||key+'.mp3';
    await select.selectOption(key);await waitFor(file);
    console.log('PASS decode',key,(await active())[0].map(v=>typeof v==='number'?Math.round(v*100)/100:v));
    if(key==='stars'){
      await capture('player-stars-'+lang);
      await panel.locator('.timeline input').evaluate(node=>{node.value=43;node.dispatchEvent(new Event('input'));node.dispatchEvent(new Event('change'));});
      await page.waitForFunction(()=>window.preview118.some(a=>a.src.endsWith('stars.mp3')&&a.currentTime>=42.5),null,{timeout:7400});
    }
  }
  await select.selectOption('album');await waitFor('day.mp3');
  await page.evaluate(()=>{const a=window.preview118.find(a=>a.src.endsWith('day.mp3')&&!a.paused);a.currentTime=a.duration-2.4;});
  await waitFor('pages.mp3');
  await panel.locator('#prev').click();await waitFor('day.mp3');
  assert.equal(await select.inputValue(),'album');
  await panel.locator('[data-track="stars"]').click();await waitFor('stars.mp3');
  assert.equal(await select.inputValue(),'stars');
  await select.selectOption('auto');await waitFor('pages.mp3');
  console.log('PASS real album handover, previous, explicit song and back to follow');
  assert.equal(await page.evaluate(()=>window.preview118.filter(a=>/score118|dream-culture|carefree/.test(a.src)).length),2);
  await page.setViewportSize({width:390,height:844});
  await panel.evaluate(el=>el.scrollIntoView({block:'start'}));await page.waitForTimeout(500);await capture('player-phone-'+lang);
  assert(await panel.evaluate(host=>{
    const view=host.getBoundingClientRect();
    const c=host.shadowRoot.querySelector('.case');
    return view.left>=-1&&view.right<=innerWidth+1&&c.scrollWidth<=c.clientWidth+1;
  }));
  await play.click();await waitFor('');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).music),false);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dku.pond21.prefs')).track),'auto');
  assert.deepEqual(errors,[]);
  console.log('PASS original pair & five new tracks, 2 decks, seek, phone layout, persistence',portable?'file':'HTTP',urls.length);
 }catch(e){
  console.error('media',await page.evaluate(()=>window.preview118?.map(a=>[a.src.split('/').pop(),a.paused,a.error?.message,a.volume,a.currentTime])).catch(()=>[]),'failed',miss,'requested',urls);
  console.error('panels',await page.locator('dialog[open]').evaluateAll(ds=>ds.map(d=>d.dataset.page)).catch(()=>[]));
  await capture('error-'+lang).catch(()=>{});throw e;
 }finally{await page.close();}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
