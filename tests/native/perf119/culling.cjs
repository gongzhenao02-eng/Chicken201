'use strict';
// Diagnostic replay. Load the two local occlusion modules without changing
// the build, run both against the same post-render scene, compare every
// visibility/draw-range decision, and restore the scene before the next rAF.
// Timings are microbenchmarks and never contribute to route FPS.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function prepare([a,b]){
  const T=await import('three');
  const {world}=inspect104,batches={};
  const model=world.children.find(o=>o.name==='Scene'&&o.getObjectByName('Campus opaque finishes'));
  if(!model)throw Error('Missing campus');
  world.traverse(o=>{if(o.isInstancedMesh&&o.userData.slots)batches[o.name]=o});
  async function version(src){
    src=src.replace("'./trim85.mjs'","'"+new URL('./trim85.mjs',location.href).href+"'")
      .replace("'three'","'"+new URL('../vendor/three.module.js',location.href).href+"'")
      .replace('return {apply,restore};','return {apply,restore,changed,sources,rows,screen,active};');
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    const t=performance.now();
    try{
      const fn=(await import(url)).campusOcclusion(model,batches);
      return {fn,installMs:performance.now()-t};
    }finally{URL.revokeObjectURL(url)}
  }
  const versions=await Promise.all([version(a),version(b)]);
  const frustum=new T.Frustum(),vp=new T.Matrix4(),frames=[];
  let index=0,running=false,spot;
  window.cullStart104=k=>{spot=k;running=true};
  window.cullEnd104=()=>{running=false;return {frames:frames.splice(0),error:window.cullError104}};
  function run(o,cam){
    const {apply,restore,changed,active}=o;
    const t=performance.now();
    for(let i=0;i<3;i++){
      apply(cam,frustum);restore();
    }
    apply(cam,frustum);
    const us=(performance.now()-t)*250;
    try{
      const flags=changed.map(({o})=>[o.id,+o.visible,o.geometry.drawRange.start,o.geometry.drawRange.count]).sort((a,b)=>a[0]-b[0]);
      return {us,flags,walls:active.length};
    }finally{restore()}
  }
  function tick(){
    if(running){
      try{
        const {cam}=inspect104;
        frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
        const order=(index++)&1,results=[];
        results[order]=run(versions[order].fn,cam);
        results[order^1]=run(versions[order^1].fn,cam);
        const [a,b]=results;
        if(JSON.stringify(a.flags)!==JSON.stringify(b.flags)||a.walls!==b.walls)
          throw Error('Mismatch '+spot+' '+index+' '+JSON.stringify(results).slice(0,400));
        frames.push([performance.now(),a.us,b.us,a.walls,a.flags.length,game104.orbit.yaw]);
      }catch(e){window.cullError104=String(e);running=false}
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return versions.map(({fn,installMs})=>({sources:fn.sources.length,rows:fn.rows.length,screens:fn.screen.length,
    batches:Object.keys(batches).length,installMs}));
}
async function main(){
  const [site,folder,ref,candidate]=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const raw=path=>fs.readFileSync(path,'utf8');
  const a=raw(path.join(ref,'native/occlusion86.mjs'));
  const b=raw(candidate||path.join(site,'native/occlusion86.mjs'));
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    const launch=await boot(session,{query:''});await observeGame(p);await hook(p);await delay(5200);
    const totals=await p.evaluate(prepare,[a,b]);
    console.log('Static candidates',totals);
    const scenes={};let checked=0;
    for(const spot of ['gate','library','academic','waterfront','dense','forest','brook-walk','pitch-ramp','north-stop']){
      await d.jump(spot);await p.evaluate(spot=>cullStart104(spot),spot);
      await d.turn(2600);
      if(spot==='gate'||spot==='brook-walk')await d.move(2100,'KeyW',true,1);
      const {error,frames}=await p.evaluate(()=>cullEnd104());
      assert(!error,error);assert(frames.length>80);
      checked+=frames.length;
      const mean=k=>frames.reduce((s,r)=>s+r[k],0)/frames.length;
      console.log(spot,frames.length,'us',mean(1).toFixed(1),mean(2).toFixed(1),'walls',mean(3).toFixed(1),'cuts',mean(4).toFixed(1));
      scenes[spot]=frames;
      write(path.join(folder,'culling.json.gz'),{totals,launch,info,scenes,checked});
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
