// Run after a Web build with TABLET_URL=http://127.0.0.1:8104/native/?lang=en
// under Playwright Chromium. The test starts beside Mei in a new guest
// save. OUTPUT must be an existing directory. Each stage logs the median,
// p95 and maximum interval between RAF callbacks that saw WebGL draws.
// The small warm-up target is included only in 'cold'. These measurements
// include browser scheduling and do not represent direct GPU timings.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const root=path.resolve('dku-online/native');
const url=process.env.TABLET_URL||'http://127.0.0.1:8104/native/?lang=en';
async function exercise(browser){
 const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1050,height:700},locale:'en-US'});
 const errors=[];
 const t0=Date.now();
 const phase=label=>console.log('NPC UI',label,Date.now()-t0,'ms');
 page.on('pageerror',e=>{errors.push(e.message);console.error('Page error',e.message);});
 page.setDefaultTimeout(120000);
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
 await page.addInitScript(()=>{
  if (window.top!==window)return;
  let presented=0,i=0,calls=0,tri=0,last=performance.now(),largest=0,shaders=0;
  const proto=WebGL2RenderingContext.prototype;
  for(const n of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced','compileShader']){
   const orig=proto[n];
   proto[n]=function(...args){
    if(this.canvas.id==='world'){
     if(n==='compileShader')shaders++;
     else {const size=(n.includes('Elements')?args[1]:args[2])*(n.endsWith('Instanced')?args.at(-1):1);
     calls++;tri+=size;largest=Math.max(largest,size);}
    }
    return orig.apply(this,args);
   };
  }
  window.stream=[];
  const frame=()=>{
   const now=performance.now(),gap=+(now-last).toFixed(1);
   if(calls>0){
    const c=document.querySelector('#world');
    const data={time:Math.round(now),dt:gap,interval:presented?+(now-presented).toFixed(1):gap,calls,tri:Math.round(tri/3),largest:Math.floor(largest/3),shaders,w:c.width,h:c.height};
    if(i<7||gap>240)console.log('GPU',JSON.stringify(data));
    presented=now;window.stream.push(data);i++;calls=tri=largest=shaders=0;
   }
   last=now;requestAnimationFrame(frame);
  };requestAnimationFrame(frame);
  new PerformanceObserver(entries=>{for(const e of entries.getEntries())if(e.duration>200)console.log('TASK',e.startTime|0,e.duration|0)}).observe({entryTypes:['longtask']});
 });
 page.on('console',m=>{if(m.type()==='error'&&/shader error|invalid_operation|compile error|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text().slice(0,750));
   if(m.type()==='error'||/^(GPU|TASK)/.test(m.text()))console.log(m.text().slice(0,750))});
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
 const label=path.join(process.env.OUTPUT||process.cwd(),process.env.TAG||'game');
 const compass=()=>page.locator('#compass span').evaluate(e=>parseFloat(e.style.transform.slice(7)));
 const begin=()=>page.evaluate(()=>window.stream.length=0);
 const measure=async name=>{
   const state=await page.evaluate(()=>({n:stream.length,duration:performance.now(),width:world.width,height:world.height,sw:document.documentElement.hasAttribute('data-software118'),frames:window.stream.splice(0)}));
   assert(state.n>0,name+' produced no world draws');
   const summary=key=>{const v=state.frames.map(f=>f[key]).sort((a,b)=>a-b);return [.5,.95,1].map(p=>v[Math.ceil(p*v.length)-1])};
   console.log('WALK',name,state.sw,state.width,state.height,state.n,JSON.stringify({interval:summary('interval'),dt:summary('dt'),tri:summary('tri'),calls:summary('calls')}));
   require('fs').writeFileSync(label+'-'+name+'.json',JSON.stringify(state));
 };
 await page.waitForTimeout(4600);
 await measure('cold');
 await page.waitForTimeout(3600);await measure('still');
 await page.screenshot({path:label+'.png',timeout:45000});
 await page.keyboard.down('w');await page.waitForTimeout(350);await begin();
 await page.waitForTimeout(5400);await page.keyboard.up('w');
 await measure('walk');
 await page.mouse.move(345,373);const initial=await compass();
 await page.mouse.down({button:'left'});
 await begin();
 for(let i=0;i<32;i++){await page.mouse.move(345+15*(i+1),373+i);await page.waitForTimeout(36);}
 await page.mouse.up({button:'left'});
 await page.waitForTimeout(370);
 const end=await compass();
 console.log('Compass',initial,'->',end);
 assert(Math.abs(end-initial)>.4,'camera did not turn');
 await measure('turn');
 await page.screenshot({path:label+'-b.png',timeout:30000});
 await page.keyboard.press('Home');
 await page.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('#compass span').style.transform.slice(7)))<.05);
 console.log('PASS left drag changed heading and Home reset');
 assert.deepEqual(errors,[]);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{await exercise(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
