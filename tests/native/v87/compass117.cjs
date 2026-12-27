// Run from the repo root with Playwright. Optionally pass an extracted native/ directory.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const pack=resolve(process.argv[2]||'dku-online/native','pack');
const src='dku-online/src/native87/passage.ts';
const {anchor,meterScale,loop83}=require(resolve(pack,'campus.json'));
const modules={
 '/v117.mjs':execFileSync('git',['show',(process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93')+':'+src]),
 '/current.mjs':readFileSync(src)
};
async function exercise(browser){
 const page=await browser.newPage();
 await page.route('http://localhost/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/pack/atlas.png')return route.fulfill({path:resolve(pack,'atlas.png')});
  if(modules[path])return route.fulfill({contentType:'text/javascript',body:modules[path]});
  return route.fulfill({contentType:'text/html',body:'<body></body>'});
 });
 await page.goto('http://localhost/');
 return page.evaluate(async data=>{
  const {anchor:[u,v,e,s],meterScale:k,loop83:{path}}=data;
  const motion={data,world:(x,z)=>[(x-u)/k+e,(z-v)/k+s]};
  window.CampusLocale={state:{lang:'en'},text:x=>x};
  const images=[];
  window.Image=class extends Image{constructor(){super();images.push(this);}};
  const old=(await import('/v117.mjs')).compass(motion,null,null,{});
  const current=(await import('/current.mjs')).compass(motion,null,null,{});
  await Promise.all(images.map(image=>image.decode()));
  const [before,after]=[...document.querySelectorAll('canvas')].map(c=>c.getContext('2d'));
  let now=0,diff=0,max=0,changed=0,frames=0;
  const oldCalls={road:0,atlas:0},newCalls={road:0,atlas:0};
  const proto=CanvasRenderingContext2D.prototype,{stroke,drawImage}=proto;
  proto.stroke=function(...args){
   if(args[0] instanceof Path2D)(this===before?oldCalls:newCalls).road++;
   return stroke.apply(this,args);
  };
  proto.drawImage=function(...args){
   if(args[0] instanceof Image)(this===before?oldCalls:newCalls).atlas++;
   return drawImage.apply(this,args);
  };
  function check([x,z],yaw,route,cursor=0,dt=91){
   motion.x=x;motion.y=z;now+=dt;
   old(true,route,!!route,yaw,now,cursor);
   current(true,route,!!route,yaw,now,cursor);
   const a=before.getImageData(0,0,256,256).data,b=after.getImageData(0,0,256,256).data;
   let delta=0;
   for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
    max=Math.max(max,Math.abs(a[i]-b[i]));delta++;
   }
   diff+=delta;changed+=!!delta;frames++;
  }
  // Cross the closing segment and the loop's bounds. Then compare on
  // long turns with and without a route, including the 90 ms update gate.
  for(let i=-16;i<=16;i++)check(path[(i+path.length)%path.length],i/8);
  for(let i=0;i<path.length;i+=49){
   check(path[i],-i/11);
   const [x,z]=path[i];check([x+k*64,z-k*64],.5);
   check([x-k*64,z+k*64],.9);
  }
  const start={...newCalls};
  for(let i=0;i<32;i++)check([u+(i-e)*k,v-s*k],.3*i);
  const offRoad=newCalls.road-start.road;
  check(path[0],0);
  const turns={...newCalls};
  for(let i=1;i<=60;i++)check(path[0],i/9);
  const turnAtlas=newCalls.atlas-turns.atlas;
  check(path[0],0,path);
  check(path[0],1,path,0,50);
  for(let i=1;i<=60;i++)check(path[0],i/9,path);
  for(let i=1;i<45;i++){
   check(path[i],-i*.1,path,i+1);
   check(path[i],i*.1,path,i+1);
  }
  check(path[44],1);
  return {frames,changed,diff,max,oldCalls,newCalls,offRoad,turnAtlas};
 },{anchor,meterScale,loop83});
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-dev-shm-usage','--disable-gpu']});
 try{
  const result=await exercise(browser);console.log(result);
  assert.equal(result.diff,0);
  assert.equal(result.offRoad,0);
  assert.equal(result.turnAtlas,1);
  assert.equal(result.oldCalls.atlas-result.newCalls.atlas,118);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
