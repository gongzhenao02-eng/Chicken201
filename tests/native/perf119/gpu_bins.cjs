'use strict';
// Look for expensive opaque materials without substituting shaders or hiding
// content. Diagnostic draws only: individual queries affect batching and can
// stall tiled GPUs. Score the untouched route and whole passes separately.
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function survey(leafDetail){
  const {r,world}=inspect104,gl=r.getContext();
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext||window.DKUProfile94)return false;
  const spare=[],pending=[],rows=[],programs={},bins=new WeakMap();
  const render=r.render,direct=r.renderBufferDirect;
  const leaves={};
  if(leafDetail)world.traverse(o=>{
    const m=o.material;
    if(!m?.uniforms?.family41||!o.geometry||leaves[o.name])return;
    const g=o.geometry,uv=g.attributes.uv,kinds=[0,0,0],keys=new Set();
    if(uv)for(let i=0;i<uv.count;i++){
      const x=uv.getX(i);
      if(x>63.)kinds[2]++;
      else if(x>.004){kinds[1]++;keys.add(Math.floor(x))}
      else kinds[0]++;
    }
    leaves[o.name]={kinds,keys:[...keys].sort((a,b)=>a-b),family:m.uniforms.family41.value,leaf:!!m.defines?.DKU_LEAF_CARDS};
  });
  let inside=false,frame=0,lost=0,missed=0,active=null,label='';
  function fill(){
    for(let i=spare.length;i<192;i++){
      const q=gl.createQuery();
      if(q)spare.push(q);else break;
    }
  }
  fill();
  function poll(){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
      lost+=pending.length;
      while(pending.length)gl.deleteQuery(pending.pop().query);
      fill();return;
    }
    while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
      const {query,record}=pending.shift();
      record.us=gl.getQueryParameter(query,gl.QUERY_RESULT)*.001;spare.push(query);
    }
  }
  function done(){
    if(!active)return;
    if(active.query){
      gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(active);
    }
    active=null;
  }
  function category(m){
    let bin=bins.get(m);if(bin)return bin;
    if(m.name==='Campus coverage')bin='depth';
    else if(m.uniforms?.profile26)bin='tag-'+m.uniforms.profile26.value.x;
    else if(m.uniforms?.zenith&&m.uniforms?.horizon)bin='sky';
    else if(m.isMeshToonMaterial||m.name.includes('campus daylight'))bin='actor';
    else if(m.isShaderMaterial||m.isRawShaderMaterial){
      const p=r.properties.get(m).currentProgram;
      const shader=m.fragmentShader||'';
      bin=(m.name||'glsl').slice(0,24)+'@'+shader.length;
      if(!programs[bin])programs[bin]={id:p?.id,len:shader.length,inputs:Object.keys(m.uniforms||{}).slice(0,14)};
    }else bin=m.type;
    bins.set(m,bin);
    return bin;
  }
  r.renderBufferDirect=function(camera,scene,g,m,o,group){
    if(!inside)return direct.apply(this,arguments);
    const bin=leafDetail?(m.uniforms?.family41?'leaf/'+o.name:'other'):category(m);
    if(!active||active.record.bin!==bin){
      done();
      const record={frame,label,bin,calls:0,triangles:0,us:null};
      rows.push(record);
      active={query:spare.pop(),record};
      if(active.query)gl.beginQuery(ext.TIME_ELAPSED_EXT,active.query);else missed++;
    }
    const t=r.info.render.triangles,calls=r.info.render.calls;
    try{return direct.apply(this,arguments)}
    finally{
      active.record.calls+=r.info.render.calls-calls;
      active.record.triangles+=r.info.render.triangles-t;
    }
  };
  r.render=function(scene,camera){
    if(scene!==world||r.getRenderTarget())return render.apply(this,arguments);
    frame++;
    if(frame%4===0)poll();
    inside=!!label&&frame%12===0;
    try{return render.apply(this,arguments)}
    finally{done();inside=false}
  };
  window.bins104={set:value=>{label=value},end(){
    r.render=render;r.renderBufferDirect=direct;
    poll();for(const q of spare)gl.deleteQuery(q);
    for(const {query} of pending)gl.deleteQuery(query);
    return {programs,rows,frame,missed,lost,pending:pending.length,leaves};
  }};
  return true;
}

async function main(){
  const [site,folder,resolution='1080',mode='entry']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,{prefs:{resolution}}),{p,info}=session,d=drive(p);
  try{
    const start=await boot(session,{query:''});
    await observeGame(p);await hook(p);await delay(3400);
    if(mode!=='entry')start.settled=await require('./scene.cjs').calibrated(p);
    if(!await p.evaluate(survey,mode==='leaves'))throw Error('GPU query unavailable or already in use');
    for(const k of (process.env.DKU_BINS||'gate,pitch-ramp,brook-walk,plaza,bridge,waterfront,library,dense,forest,academic,ab').split(',')){
      if(k==='ab')await d.visitAB();
      else await d.jump(k);
      await delay(650);
      await p.evaluate(key=>bins104.set(key),k);
      await delay(1500);
      await p.evaluate(key=>bins104.set('turn/'+key),k);
      await d.turn(2900);
      await p.evaluate(()=>bins104.set(''));
      console.log(k);
    }
    await delay(1100);
    const data=await p.evaluate(()=>bins104.end());
    write(path.join(folder,'gpu.json.gz'),{info,start,mode,...data});
    console.log('samples',data.rows.length,'missing',data.missed,'lost',data.lost,'pending',data.pending);
    assert(data.rows.length>200&&!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
