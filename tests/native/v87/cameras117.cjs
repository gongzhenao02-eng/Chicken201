// A real WebGL walk-through with fixed weather, view, time, stage and pose.
// Reference and candidate are separate complete Web builds. The HTTP fixture
// intercepts modules only in this browser context, never in shipped code.
// TABLET_URL=http://127.0.0.1:8104/native/ node .../cameras117.cjs <output> [reference]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const output=path.resolve(process.argv[2]),reference=process.argv[3]&&path.resolve(process.argv[3]);
if(reference)assert.notEqual(output,reference);
fs.mkdirSync(output,{recursive:true});
const url=new URL(process.env.TABLET_URL||'http://127.0.0.1:8104/native/');
url.searchParams.set('modules','raw');url.searchParams.set('lang','en');
// World positions in metres. Each major sector is also viewed obliquely.
const sites=[
 ['south',166.111,240.56,0],['tower',177,160,0],['water',-57.4,54,1.571],
 ['academic-west',-123,22,-1.571],['academic-east',-49,-12.49,1.571],
 ['pavilion',-146,53,1.1],['library',124,64,0],['ib',-149.5,161,0],
 ['conference',-224,-15,1.571],['visitors',-14,158,0],['club',165,4,0],
 ['sports',281.514,4,0],['residence',18,-121,-1.571],['west-creek',-319,65,0],
 ['north',133,-236,3.142],['locker',148,-237,3.142],
 ['east',386,66,1.571],['west',-363,6,-.48]
];
const settings=[
 ['neutral','clear','spring',0],['night','clear','summer',.43],
 ['gold','cloudy','autumn',-.56],['mist','drizzle','winter',1.38],
 ['noon','clear','summer',-1.48],['neutral','downpour','autumn',3.14]
];
const allShots=sites.flatMap(([id,x,z,yaw],site)=>settings.map(([mode,weather,season,turn],i)=>
 ({name:id+'-'+i,x,z,yaw:yaw+turn,mode,weather,season,site})));
const subset=process.env.VIEWS?.split(',');
const shots=subset?allShots.filter(shot=>subset.includes(shot.name)):allShots;
if(subset)assert.equal(shots.length,subset.length);
const count=Number(process.env.SHOTS||shots.length);
assert(Number.isInteger(count)&&count>0&&count<=shots.length);
const probe=`
  // Keep all authored geometry, lights and original shaders. Pause simulation
  // before it advances for the first time to eliminate network/animation drift.
  let reflections=0;
  window.audit117=async pose=>{
    if(!pose){
      if(!await regions.start())throw Error('region preloading failed');
      await sunlight.start();
      return regions.diagnostics().remaining;
    }
    const [u,v,ox,oz]=s.data.anchor;
    const k=s.data.meterScale;
    s.x=u+(pose.x-ox)*k;s.y=v+(pose.z-oz)*k;
    orbit.yaw=orbit.goal=pose.yaw;orbit.pitch=orbit.tilt=0;
    s.loopJump=true;j.quiet=true;j.view=4;j.zoom=1;frozen=false;
    Object.assign(s.prefs,{mode:pose.mode,season:pose.season,weather:pose.weather});
    // Prime actors without drawing, then wait for the same roster to
    // be available on both sides. A decode finishing one frame earlier
    // otherwise creates an apparent addition or loss of a whole person.
    let actors=null;
    if(guides){
      guides.update(cam,0,{...s.npcContext,show:true});
      const until=performance.now()+90000;
      for(;;){
        const {loaded,entries,queued}=guides.diagnostics();
        if(!queued&&loaded===entries){actors={loaded,entries};break;}
        if(performance.now()>=until)throw Error('actor preparation timeout '+pose.name);
        await new Promise(ok=>setTimeout(ok,30));
      }
    }
    const start=performance.now(),priorMirrors=reflections;
    if(draw(0,false,false,s.x,s.y)===false)throw Error('page not ready');
    const {calls,triangles}=r.info.render;
    const read=canvas.toDataURL('image/png');
    return {image:read.split(',')[1],calls,triangles,ms:+(performance.now()-start).toFixed(1),
     actors,camera:cam.matrixWorld.toArray(),projection:cam.projectionMatrix.toArray(),mirrors:reflections-priorMirrors,gl:gl.getError(),
     w:canvas.width,h:canvas.height,aa:gl.getContextAttributes().antialias,
     geometries:r.info.memory.geometries,textures:r.info.memory.textures,
     heap:performance.memory?.usedJSHeapSize||null};
  };
`;
async function compare({base,image}){
 async function decode(data){
  const res=await fetch('data:image/png;base64,'+data);
  const bitmap=await createImageBitmap(await res.blob());
  const ctx=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d');
  ctx.drawImage(bitmap,0,0);bitmap.close();
  return ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
 }
 const [a,b]=await Promise.all([decode(base),decode(image)]);
 if(a.length!==b.length)throw Error('resolution mismatch');
 let sum=0,changed=0,large=0,max=0,cluster=0;
 const bins=new Uint16Array(Math.ceil(a.length/256));
 for(let i=0;i<a.length;i+=4){
  let delta=0;
  for(let j=0;j<3;j++){const d=Math.abs(a[i+j]-b[i+j]);delta=Math.max(delta,d);sum+=d;}
  if(delta)changed++;
  if(delta>12){large++;cluster=Math.max(cluster,++bins[i>>8]);}
  max=Math.max(max,delta);
 }
 return {mae:sum/(a.length*.75),changed,large,cluster,max,pixels:a.length/4};
}
async function run(browser){
 const page=await browser.newPage({viewport:{width:720,height:480},serviceWorkers:'block',locale:'en-US'});
 const errors=[];
 page.setDefaultTimeout(160000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){console.error(m.text().slice(0,250));errors.push(m.text().slice(0,250));}});
 await page.addInitScript(()=>{
  localStorage.setItem('wj.lang','en');
  localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'dynamic',mode:'neutral',resolution:'auto'}));
  Date.now=()=>Date.UTC(2026,11,26,5);
  let state=74882;
  Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 });
 for(const which of ['main','view'])await page.route('**/native/'+which+'.mjs*',async route=>{
  const response=await route.fetch(),text=await response.text();
  let body;
  if(which==='main'){
   body=text.replace(/function frame\(now\s*\)\s*\{/,'$& if(camera)return;')
    .replace('loading=false;refreshEvents();\n  warmWalkMask','window.stage117=true;loading=false;refreshEvents();\n  warmWalkMask');
   assert(body.includes('if(camera)return;')&&body.includes('window.stage117=true;'));
  }else{
   body=text.replace('return {draw,zoom,regions,',probe+'\n  return {draw,zoom,regions,')
    .replace('r.setRenderTarget(offscreen47);r.render(world,mirror47);','r.setRenderTarget(offscreen47);reflections++;r.render(world,mirror47);')
    .replace('r.setRenderTarget(offscreen47);spatial117.draw','r.setRenderTarget(offscreen47);reflections++;spatial117.draw');
   assert(body.includes('window.audit117')&&body.includes('reflections++;'));
  }
  await route.fulfill({response,body});
 });
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 if(await page.locator('.welcome112 [data-lang=en]').count())await page.locator('.welcome112 [data-lang=en]').click();
 await page.locator('.put-away').first().click();
 await page.waitForFunction(()=>window.stage117&&window.audit117);
 assert.equal(await page.evaluate(()=>window.audit117(null)),0);
 console.log('Ready',new Date().toISOString());
 const results=[],bad=[],walk=[];
 const minutes=Number(process.env.SOAK_MINUTES||0);
 assert(Number.isFinite(minutes)&&minutes>=0);
 const start=performance.now();
 const record=(shot,frame)=>{
  const {name}=shot,{textures,geometries,heap,calls,triangles,gl,ms}=frame;
  walk.push({name,elapsed:Math.round(performance.now()-start),textures,geometries,heap,calls,triangles,gl,ms});
  fs.writeFileSync(path.join(output,'walk.json'),JSON.stringify(walk));
 };
 for(let i=0;i<count;i++){
  const shot=shots[i],name=shot.name;
  const {image,...frame}=await page.evaluate(pose=>window.audit117(pose),shot);
  assert(frame.aa&&frame.triangles>0&&frame.gl===0&&image);
  fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(image,'base64'));
  record(shot,frame);
  const row={...shot,...frame};
  if(reference){
   const deadline=Date.now()+180000;
   while(!fs.existsSync(path.join(reference,name+'.json'))&&Date.now()<deadline)await new Promise(ok=>setTimeout(ok,500));
   const prev=JSON.parse(fs.readFileSync(path.join(reference,name+'.json')));
   // JSON serializes negative zero as zero. Numeric equality preserves
   // exact camera matching across the disk round trip.
   const sameCamera=frame.camera.length===prev.camera.length&&frame.camera.every((v,i)=>v===prev.camera[i]);
   if(!sameCamera)bad.push(name+' camera');
   if(!prev.projection||!frame.projection.every((v,i)=>v===prev.projection[i]))bad.push(name+' lens');
   if(JSON.stringify(row.actors)!==JSON.stringify(prev.actors))bad.push(name+' actors');
   for(const k of ['aa','w','h','season','weather','mode','mirrors'])if(row[k]!==prev[k])bad.push(name+' '+k);
   const base=fs.readFileSync(path.join(reference,name+'.png'),'base64');
   row.diff=await page.evaluate(compare,{base,image});row.original=prev.triangles;
   // Flag spatially coherent high-contrast loss, not just averages.
   if(row.diff.mae>.025||row.diff.large>Math.max(6,row.diff.pixels*.0001)||row.diff.cluster>3)bad.push(name);
  }
  fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify(row));results.push(row);
  console.log(i+1,name,frame.ms,frame.triangles,frame.mirrors,JSON.stringify(row.diff||{}));
 }
 fs.writeFileSync(path.join(output,'results.json'),JSON.stringify({results,errors,bad},null,1));
 while(performance.now()-start<minutes*60000){
  const shot=shots[walk.length%count];
  const {image,...frame}=await page.evaluate(pose=>window.audit117(pose),shot);
  assert(frame.aa&&frame.triangles>0&&frame.gl===0&&image);
  record(shot,frame);
  console.log('Loop',walk.length,shot.name,walk.at(-1).elapsed,frame.geometries,frame.textures,frame.heap);
 }
 const end=performance.now()-start;
 fs.writeFileSync(path.join(output,'soak.json'),JSON.stringify({requestedMinutes:minutes,elapsedMs:end,frames:walk.length,errors,walk},null,1));
 assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
 console.log('PASS',results.length,'fixed views',reference?'compared':'recorded');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio','--enable-precise-memory-info']});
 try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
