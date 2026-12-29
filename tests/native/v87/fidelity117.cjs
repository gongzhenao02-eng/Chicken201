// Build the client, serve dku-online, set TABLET_URL and run under Playwright.
// Only this test reads pixels. Use the V117 tree, also shared by the restored main.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const root=path.resolve('dku-online/native');
const ref=process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93';
const court=process.env.COURT==='1';
const angles=court?[Math.PI/2,.85]:[0,.58,1.75,3.14,4.76,-.41];
const base=execFileSync('git',['show',ref+':dku-online/src/native87/occlusion86.mjs']);
const url=new URL(process.env.TABLET_URL||'http://127.0.0.1:8104/native/?lang=en');
url.searchParams.set('modules','raw');
async function compare(browser){
 const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1050,height:700}});
 page.setDefaultTimeout(300000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{
   if(m.text().startsWith('FRAME ')) console.log(m.text());
   if(/shader error|invalid_operation|compile error/i.test(m.text()))errors.push(m.text());
 });
 await page.route('**/native/original117.mjs',route=>route.fulfill({contentType:'text/javascript',body:base}));
 await page.route('**/native/view.mjs*',async route=>{
   const response=await route.fetch();
   const text=await response.text();
   const code="import {campusOcclusion as reference} from './original117.mjs';\n"+text
    .replace('const occlude=campusOcclusion(',`
      const ref=reference(model,flowers.courtBatches,flowers.active86,true);
      const pairs=window.pairs=[],angles=${JSON.stringify(angles)};
      let mirrorPasses=0;
      function sample(){
        const pixels=new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return {pixels,tri:r.info.render.triangles,calls:r.info.render.calls};
      }
      const occlude=campusOcclusion(`)
    .replace('const submitMirror=()=>r.render(world,mirror47);','const submitMirror=()=>{r.render(world,mirror47);mirrorPasses++;};')
    .replace('s.closeup?0:orbit.yaw','s.closeup?0:orbit.yaw+(angles[pairs.length]||0)')
    .replace('      trimLandmarks(frustum);',`
      if(third&&pairs.length<angles.length){
        // Use the same camera, streamed region set, moment, light, sky and water.
        for(const o of sites.static121)o.geometry.setDrawRange(0,Infinity);
        trimBoxes(furniture,null);
        ref.apply(cam,frustum);
        try{r.render(world,cam);before=sample();}finally{ref.restore();}
      }
      trimLandmarks(frustum);`)
    .replace('    reflect47(cam,daylight,time);','    let before;reflect47(cam,daylight,time);')
    .replace('    perf94?.submitted(displayX,displayY,yaw);',`
      if(before){
        const after=sample();
        let changed=0,peak=0,unexplained=0;
        const a=before.pixels,b=after.pixels;
        for(let i=0;i<a.length;i++)if(a[i]!==b[i]){changed++;peak=Math.max(peak,Math.abs(a[i]-b[i]));}
        if(changed){
          // Repeated software rasterization may vary on shared edges.
          // Check differences against each path's repeated samples.
          const samples=[[],[]];
          for(const variant of [1,0,0,1]){
            const c=variant?occlude:ref;
            if(!variant){
              for(const o of sites.static121)o.geometry.setDrawRange(0,Infinity);
              trimBoxes(furniture,null);
            }else{trimLandmarks(frustum);trimBoxes(furniture,frustum);}
            c.apply(cam,frustum);
            try{if(variant)spatial117.draw(cam,frustum,submitMain);else r.render(world,cam);samples[variant].push(sample().pixels);}finally{c.restore();}
          }
          const [[a1,a2],[b1,b2]]=samples;
          for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
            if(Math.max(a[i],a1[i],a2[i])<Math.min(b[i],b1[i],b2[i])||
               Math.max(b[i],b1[i],b2[i])<Math.min(a[i],a1[i],a2[i]))unexplained++;
          }
        }
        const row={yaw,w:canvas.width,h:canvas.height,aa:gl.getContextAttributes().antialias,
          mirrors:mirrorPasses,tri:[before.tri,after.tri],calls:[before.calls,after.calls],
          changed,peak,unexplained,gl:gl.getError()};
        pairs.push(row);console.log('FRAME '+JSON.stringify(row));
        window.finished=pairs.length===angles.length;
      }
      perf94?.submitted(displayX,displayY,yaw);`);
   assert(code.includes('let before;')&&code.includes('ref.apply(cam,frustum)')&&code.includes('orbit.yaw+(angles['));
   await route.fulfill({response,body:code});
 });
 const data=require(path.join(root,'pack/campus.json'));
 const {blank,mainKey}=await import(pathToFileURL(path.join(root,'save.mjs')).href);
 const j=blank({data}),[u,v,x,z]=data.anchor;
 const mei=require(path.join(root,'pack/npc-defaults.json')).npcs.find(n=>n.id==='guide-south-gate');
 j.x=u+(mei.movement.home[0]-x)*data.meterScale;
 j.y=v+(mei.movement.home[2]+1-z)*data.meterScale;
 if(court){
   j.x=u+(-57.4-x)*data.meterScale;
   j.y=v+(54-z)*data.meterScale;
 }
 j.lang='en';j.view=4;
 await page.addInitScript(({mainKey,j})=>{
   localStorage.setItem('wj.lang','en');localStorage.setItem(mainKey,JSON.stringify(j));
 },{mainKey,j});
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 if(await page.locator('.welcome112 [data-lang=en]').count())await page.locator('.welcome112 [data-lang=en]').click();
 await page.locator('.put-away').click();
 await page.waitForFunction(()=>window.finished,null,{timeout:360000});
 const rows=await page.evaluate(()=>window.pairs);
 assert.deepEqual(errors,[]);
 assert(new Set(rows.map(r=>r.yaw)).size===angles.length);
 if(court)assert(rows.at(-1).mirrors>0);
 for(const r of rows){assert.equal(r.gl,0);assert(r.aa&&r.tri[1]>0&&r.tri[1]<=r.tri[0]);assert.equal(r.unexplained,0);}
 const total=(k,i)=>rows.reduce((v,r)=>v+r[k][i],0);
 assert(total('tri',1)<total('tri',0));
 console.log(court?'PASS water court pairs':'PASS south gate pairs',rows.length,'triangles',total('tri',0),total('tri',1),'calls',total('calls',0),total('calls',1));
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{await compare(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
