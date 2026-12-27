// CHROME=/path/to/chromium node tests/native/v87/roomcanvas106.cjs 0bc8075
// Render the original 2D room maps using real canvases. All module bytes are
// served by Playwright from the working tree and the specified local Git ref.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const ref=process.argv[2]||'0bc8075';
assert.match(ref,/^[0-9a-f]{7,40}$/);
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const page=await b.newPage();
  await page.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1);
   if(!name)return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'});
   let body;
   if(name==='old.mjs')body=execFileSync('git',['show',ref+':dku-online/src/native87/rooms101.mjs']);
   else if(['rooms101.mjs','atriums102.mjs','wings102.mjs','names110.mjs','roomLight118.mjs'].includes(name))body=readFileSync('dku-online/src/native87/'+name);
   else if(['three.module.js','three.core.min.js'].includes(name))body=readFileSync('dku-online/vendor/'+name);
   else return r.abort();
   return r.fulfill({contentType:'application/javascript',body});
  });
  await page.goto('http://localhost/');
  const stats=await page.evaluate(async()=>{
   const T=await import('three'),old=await import('/old.mjs'),now=await import('/rooms101.mjs');
   const world=new T.Scene(),state={prefs:{quality:'high'}},journal={lang:'zh'};
   let canvases=0,pixels=0;
   function maps(module,a){
    const room=module.rooms101(world,state,journal);room.update(a);
    const list=[...new Set(world.children[0].children.map(m=>m.material?.map?.image).filter(Boolean))];
    room.dispose();return list;
   }
   for(const lang of ['en','zh'])for(const a of 'ABCDEGH'){
    journal.lang=lang;
    const l=maps(old,a),r=maps(now,a);
    if(l.length!==r.length||!l.length)throw Error(a+' map count');
    for(let i=0;i<l.length;i++){
     const read=c=>new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
     const v=read(l[i]),w=read(r[i]);
     if(v.length!==w.length)throw Error(a+' size');
     for(let j=0;j<v.length;j++)if(v[j]!==w[j])throw Error(a+' texture '+i+' differs at pixel '+j);
     canvases++;pixels+=v.length;
     l[i].width=r[i].width=0;
    }
   }
   // Includes actual canvas paint commands. No GPU scene draw or decode.
   const times=[[],[]];
   for(let n=0;n<8;n++)for(const i of n%2?[0,1]:[1,0]){
    const room=[old,now][i].rooms101(world,state,journal);
    for(const a of 'ABCDEGH'){
     room.update(a);
     const begin=performance.now();room.update('');room.update(a);
     if(n>=2)times[i].push(performance.now()-begin);
    }
    room.dispose();
   }
   return {canvases,pixels,ram:navigator.deviceMemory,medianMs:times.map(ns=>+ns.sort((x,y)=>x-y)[Math.floor(ns.length/2)].toFixed(3))};
  });
  console.log('PASS Chromium, identical room maps vs '+ref+':',stats.canvases,'canvases,',stats.pixels,'RGBA pixels across 7 rooms and 2 languages.');
  console.log('Browser CPU median out and immediate re-entry, 42 samples each, excludes scene render/GPU:',stats.medianMs,'ms; reported device memory',stats.ram,'GiB.');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack?.slice(0,500));process.exitCode=1;});
