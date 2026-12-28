// Instrument only the test browser. These are stills from the shipped WebGL
// renderer at fixed eye heights and world coordinates, never concept images.
// TABLET_URL=http://127.0.0.1:8196/native/ node rooms118.cjs <output> [subset]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=path.resolve(process.argv[2]);
const format=process.env.FORMAT118||'png';
assert(['png','webp'].includes(format));
fs.mkdirSync(out,{recursive:true});
const scenes=[];
function shot(name,scene,eye,to,fov=62,level=1,mode='neutral',grid=false){
 scenes.push({name,scene,eye,to,fov,level,mode,grid});
}
const ab=(id,eye,to,fov)=>shot('ab-'+id,'academic-building',eye,to,fov);
ab('atrium',[-7.65,1.60,2.4],[1,4.1,-6.90],64);
ab('flag',[-1.546,6.62,7.614],[.72,6.95,-6.4],60);
ab('album',[-11.88,1.8,-22.95],[-8.17,1.82,-22.14],42);
ab('lift',[17.21,6.62,7.85],[17.21,6.65,11.32],65);
ab('triptych',[17.233,1.6,7.993],[16.951,1.88,11.347],53);
ab('skylight',[-1.546,6.62,7.614],[.3,9.85,-6.90],68);
ab('floor',[-11.52,1.62,.87],[-1.2,1.1,-5.7],66);
function hall(id,scene,x,z,yaw=0,pitch=0,fov=66){
 shot(id,scene,[x,1.62,z],[x-20*Math.sin(yaw),1.62+pitch,z-20*Math.cos(yaw)],fov,1,'neutral',true);
}
hall('library-entry','library',242.2,53.2,Math.PI/2);
hall('library-shelf','library',215,42);
hall('library-window','library',151,15);
hall('ib-entry','innovation-building',240.8,117.6);
hall('west-entry','community-center-w',112,63);
hall('east-entry','community-center-e',117.6,95.2);
hall('library-desk','library',186,53.2,Math.PI/2);
hall('ib-workshop','innovation-building',279,55);
hall('west-table','community-center-w',140,54);
hall('east-desk','community-center-e',133,28);
hall('east-stage','community-center-e',112,26);
hall('visitor-entry','visitor-center',61.6,70);
hall('visitor-map','visitor-center',98,48,-Math.PI/2,.95);
hall('admin-entry','administration-building',56,152.6);
hall('admin-desk','administration-building',73,11,-Math.PI/2);
hall('pavilion-entry','water-pavilion',37.8,8.4,Math.PI);
hall('cc-entry','conference-center',8.4,50.4,-Math.PI/2);
hall('cc-room','conference-center',191,149);
hall('cc-tea','conference-center',311,351);
hall('cc-group','conference-center',157,47,Math.PI);
const more=path.join(__dirname,'desk-views118.json');
const bays=path.join(__dirname,'interior-art118-views.json');
for(const filename of [more,bays])if(fs.existsSync(filename)){
 for(const v of require(filename)){
   assert(!scenes.some(s=>s.name===v.name),'Duplicate camera '+v.name);
   scenes.push({fov:66,level:1,mode:'neutral',...v});
 }
}
const gym=(id,eye,to,fov,level=1)=>shot('gym-'+id,'sports-complex',eye,to,fov,level);
gym('court',[45.4,1.62,33.6],[39,4.5,12],62);
gym('hoop',[29,1.62,30.7],[44,4,23.5],65);
gym('volley',[67.1,1.62,39.58],[70.2,2.8,16],64);
gym('wall',[100,1.62,27.8],[104.1,3.8,16.7],68);
gym('atrium',[93,1.62,39],[90,3,27],68);
gym('pool',[148.3,1.62,26.6],[183,3.44,26.6],58);
gym('lanes',[151.5,1.62,37.5],[172,2.8,23],61);
gym('dance',[113,1.62,21],[124,2.2,7],68,2);
gym('squash',[77.25,1.62,19.9],[77.25,2.55,11],65,2);
gym('bike',[158,1.62,22.3],[169,1.6,12],68,3);
gym('bike-side',[159.05,.84,11.65],[161,.64,11.65],49,3);
gym('bike-front',[159.36,1.16,10.02],[161,.67,11.65],49,3);
gym('row-front',[133.32,1.12,15.46],[135,.5,17.14],49,3);
gym('row-rear',[132.99,1.18,19.32],[135,.49,17.3],49,3);
gym('runner',[31,1.64,9.4],[54,1.4,8.8],65,3);
gym('balcony',[41.9,1.62,39.9],[43,-2.1,14.2],61,3);
gym('table',[31.1,1.62,21],[38,1.33,11],65,4);
gym('badminton',[131,1.62,38],[116,2.75,13],68,4);
gym('ninth',[183.8,1.62,38],[183.1,1.9,31.2],65,5);
gym('row',[141,1.62,21.8],[148,1.6,12],63,3);
gym('lane',[28.2,1.62,8.3],[63,1.92,8.1],64,3);
gym('weights',[145,1.62,42.2],[145,1.33,31],66,3);
gym('horizon',[156.75,1.62,22.8],[143.5,1.69,28.2],68,3);
gym('panel',[145,1.62,22.6],[145,1.65,28.2],61,3);
gym('studio',[119.9,1.62,18.66],[117,1.76,8.3],64,2);
gym('yoga',[125,1.62,42],[132,1.37,30],65,2);
gym('conditioning',[170,1.62,42],[166.25,1.84,30],65,3);
gym('feed',[133.5,1.62,32.7],[128,1.54,22],64,4);
gym('dojo',[100,1.62,39],[110,2.02,31],68,2);
const res=(id,eye,to)=>shot('hall-'+id,'residence-15'+id[0]+'-102',eye,to,68);
res('a',[0,1.56,-3.45],[0,2.23,-14.5]);
res('b',[0,1.47,-3.24],[2.5,2.5,-12]);
res('c',[0,3,-2.05],[0,3.36,-20]);
res('d',[.52,1.47,-2.65],[-1,3.72,-11.25]);
res('e',[5.1,1.47,-2.1],[-2,1.6,-9.5]);
res('g',[.65,1.47,-2.24],[0,2.18,-14.5]);
res('h',[0,1.545,-2.5],[4.6,2.36,-14]);
res('c-return',[0,3,-4.25],[0,3.1,0]);
res('a-return',[0,1.6,-5],[0,1.75,0]);
shot('gallery-entry','gallery-15f',[0,1.56,-3.8],[0,2.5,-23],65);
shot('gallery-dial','gallery-15f',[.52,1.6,-71.6],[0,1.85,-84],68);
shot('gallery-vault','gallery-15f',[1.56,1.66,-72.05],[0,5.76,-79.2],86,1,'night');
shot('gallery-aurora','gallery-15f',[.52,1.6,-71.6],[0,1.85,-84],68,1,'night');
shot('gallery-sage','gallery-15f',[.44,1.64,-21.3],[-.62,2.17,-39],62);
shot('gallery-window','gallery-15f',[-1.6,1.55,-45.1],[3.89,2.42,-44],69);
shot('gallery-gold','gallery-15f',[.35,1.58,-50.6],[.4,1.48,-64.5],61);
shot('gallery-end','gallery-15f',[-1.65,1.65,-76.55],[0,2.79,-84],66);
shot('gallery-stars','gallery-15f',[-1.65,1.65,-76.55],[0,2.79,-84],66,1,'night');
shot('gallery-north','gallery-15f',[-9,1.55,-68.15],[-15,2,-69],70);
shot('gallery-night','gallery-15f',[-9,1.55,-68.15],[-15,2,-69],70,1,'night');
const probe=`
  let pose118;
  window.roomFrame118=async pose=>{
    pose118=pose;
    const {eye,scene:place,level,mode}=pose;
    const k=s.data.meterScale;
    s.field111.select(level);
    if(!s.data.scenes[place])throw Error('Unknown scene '+place);
    s.scene=place;s.closeup=false;s.sight=null;
    s.starry93=/^gallery-(night|stars|vault|aurora)$/.test(pose.name);
    s.loopJump=true;j.quiet=true;j.view=4;j.zoom=1;frozen=false;
    s.travel.floor=s.travel.height=0;
    if(place==='academic-building'){
      s.ab.first=true;Object.assign(s,s.ab.xy(eye[0],-eye[2]));
      s.travel.height=s.travel.floor=eye[1]>5?5.02:0;
      await loadAB();
      if(!indoor)throw Error('Missing AB');
    }else{
      s.x=eye[0]*(pose.grid?1:k);s.y=eye[2]*(pose.grid?1:k);
    }
    const [x,z]=s.world(s.x,s.y);
    orbit.yaw=orbit.goal=Math.atan2(eye[0]-pose.to[0],eye[2]-pose.to[2]);orbit.pitch=orbit.tilt=0;
    Object.assign(s.prefs,{mode,season:'spring',weather:'clear',quality:pose.quality});
    if(place==='gallery-15f'){
      s.gallery.frame(0,true);
      const until=performance.now()+9000;
      while(!s.gallery.catalogue&&performance.now()<until)await new Promise(done=>setTimeout(done,25));
      if(s.gallery.catalogue?.length!==35)throw Error('Missing gallery');
      // Run the ordinary two-texture streaming queue to completion while
      // the app loop is paused. Never skip the real catalogue or labels.
      for(let i=0;i<68;i++){
        exhibition.update();await new Promise(done=>setTimeout(done,17));
      }
    }
    const start=performance.now();
    if(draw(0,false,false,s.x,s.y)===false)throw Error('not ready');
    if(place==='gallery-15f'||s.dorm?.active()){
      await new Promise(done=>setTimeout(done,800));frozen=false;draw(0,false,false,s.x,s.y);
    }
    const {calls,triangles}=r.info.render;
    const data=canvas.toDataURL('image/'+pose.format,.94);
    if(!data.startsWith('data:image/'+pose.format+';'))throw Error('capture format unavailable');
    const image=data.split(',')[1];
    return {image,calls,triangles,gl:gl.getError(),camera:cam.matrixWorld.toArray(),projection:cam.projectionMatrix.toArray(),w:canvas.width,h:canvas.height,
      ms:+(performance.now()-start).toFixed(1),clear:s.clear(s.x,s.y),position:[x,z],rooms:recentBytes,...r.info.memory};
  };
`;
const adjust=`
  if(pose118){
    const {eye,to,fov,grid}=pose118;
    const k=grid?s.data.meterScale:1;
    cam.position.set(eye[0]/k,eye[1],eye[2]/k);
    cam.lookAt(to[0]/k,to[1],to[2]/k);cam.fov=fov;nearEye=true;
  }
`;
(async()=>{
 const url=new URL(process.env.TABLET_URL||'http://127.0.0.1:8196/native/');
 url.searchParams.set('modules','raw');url.searchParams.set('lang','en');
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,
  args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{
  const width=Number(process.env.WIDTH||960),height=Number(process.env.HEIGHT||580);
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',locale:'en-US'});
  const errors=[];
  page.setDefaultTimeout(160000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){errors.push(m.text().slice(0,280));console.error(errors.at(-1));}});
  await page.addInitScript(()=>{
   localStorage.setItem('wj.lang','en');
   localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'dynamic',mode:'neutral',resolution:'auto'}));
   Date.now=()=>Date.UTC(2026,11,26,5);
   let state=718;
   Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  });
  for(const name of ['main','view'])await page.route('**/native/'+name+'.mjs*',async route=>{
   const response=await route.fetch(),text=await response.text();
   let body;
   if(name==='main'){
    body=text.replace(/function frame\(now\s*\)\s*\{/,'$& if(camera)return;')
     .replace('loading=false;refreshEvents();\n  warmWalkMask','window.stage118=true;loading=false;refreshEvents();\n  warmWalkMask');
    assert(body.includes('if(camera)return;')&&body.includes('window.stage118=true;'));
   }else{
    body=text.replace('return {draw,zoom,regions,',probe+'\n  return {draw,zoom,regions,')
     .replace('cam.updateProjectionMatrix();cam.updateMatrixWorld();',adjust+'\n    cam.updateProjectionMatrix();cam.updateMatrixWorld();');
    assert(body.includes('window.roomFrame118')&&body.includes('if(pose118)'));
   }
   await route.fulfill({response,body});
  });
  // Control run uses the same geometry, materials, level and lens. Only
  // the temporary CPU-side per-room instance filter is disabled.
  if(process.env.NO_CULL==='1')await page.route('**/native/room118.mjs*',async route=>{
   const response=await route.fetch();
   assert((await response.text()).includes('export function drawRoom118('));
   await route.fulfill({response,body:'export function drawRoom118(shell,cam,f,submit){return submit();}'});
  });
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  if(await page.locator('.welcome112 [data-lang=en]').count())await page.locator('.welcome112 [data-lang=en]').click();
  await page.locator('.put-away').first().click();
  await page.waitForFunction(()=>window.stage118&&window.roomFrame118);
  const records=[];
  for(const q of (process.env.QUALITY||'dynamic').split(','))for(const scene of scenes){
   if(process.argv[3]&&!new RegExp(process.argv[3]).test(scene.name))continue;
   for(const mode of process.env.MODES?.split(',')||[scene.mode]){
    const pose={...scene,mode,quality:q,format};
    const name=pose.name+(process.env.MODES?'-'+mode:'')+(process.env.QUALITY?'-'+q:'');
    const {image,...meta}=await page.evaluate(p=>window.roomFrame118(p),pose);
    fs.writeFileSync(path.join(out,name+'.'+format),Buffer.from(image,'base64'));
    console.log(name,meta.clear?'walkable':'viewpoint',meta.w,meta.h,meta.calls,meta.triangles,meta.ms);
    records.push({name,pose,...meta});
    fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(records,null,1)+'\n');
    assert.equal(meta.gl,0);assert(meta.calls>0&&meta.triangles>0);
   }
  }
  assert(records.length);assert.deepEqual(errors,[]);
  console.log('PASS',records.length,'indoor frames, no WebGL or page errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
