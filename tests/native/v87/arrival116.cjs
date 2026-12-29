// Real packaged boot. If the compact file is missing, recover from all original
// masks. If a single room is different, recover only the affected scene.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--mute-audio']});
 const base=process.argv[2]+'/native/';
 try{
  for(const mode of ['normal','damaged','unavailable']){
   const p=await browser.newPage({serviceWorkers:'block'}),requests=[],errors=[];
   p.on('request',r=>requests.push(new URL(r.url()).pathname));
   p.on('pageerror',e=>errors.push(e.message));
   if(mode!=='normal')await p.route('**/arrival116.bin',async r=>{
    if(mode==='unavailable')return r.abort();
    const res=await r.fetch(),body=Buffer.from(await res.body());body[8]^=1;
    await r.fulfill({status:200,body,contentType:'application/octet-stream'});
   });
   await p.goto(base+'?lang=en&album=1');
   await p.waitForFunction(()=>document.querySelector('dialog[open] article')?.innerText.length>20);
   const count=requests.filter(r=>r.endsWith('.stand')).length;
   assert.equal(count,mode==='normal'?0:mode==='damaged'?1:25);
   assert.equal(requests.filter(r=>r.endsWith('/arrival116.bin')).length,1);
   assert.equal(requests.filter(r=>r.endsWith('cast.json')||r.endsWith('npc-defaults.json')||r.endsWith('lens116.mjs')).length,0);
   assert.deepEqual(errors,[]);
   console.log('PASS',mode,'one compact request, individual masks loaded:',count,'album skips 3D and NPC requests.');
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
