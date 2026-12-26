'use strict';
// Cold reflection and outdoor-program audit. Follow actual links and first-use
// WebGL calls. Instrumented timings are for attribution only, never for FPS.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');

function track(){
  if(window!==window.top)return;
  const log=window.mirror105={programs:[],slow:[],first:[],textures:[],changes:[]};
  const shaders=new WeakMap(),programs=new WeakMap(),members=new WeakMap();
  let seq=0;
  const proto=WebGL2RenderingContext.prototype;
  const wrap=(key,fn)=>{
    const raw=proto[key];
    proto[key]=function(...args){return fn.call(this,raw,...args)};
  };
  wrap('shaderSource',function(raw,s,code){
    const tag=code.includes('c=facade92(dye,p,n,span)')?'envelope':
      code.includes('finish26(')?(code.includes('DKU_FIRST92')?'full':'surface'):'';
    shaders.set(s,{len:code.length,tag,name:code.match(/#define SHADER_NAME (.*)/)?.[1]||''});
    return raw.call(this,s,code);
  });
  wrap('attachShader',function(raw,p,s){
    if(!members.has(p))members.set(p,[]);
    members.get(p).push(shaders.get(s));return raw.call(this,p,s);
  });
  wrap('linkProgram',function(raw,p){
    const rec={id:++seq,at:performance.now(),shaders:members.get(p),first:log.drawing};
    programs.set(p,rec);log.programs.push(rec);
    return raw.call(this,p);
  });
  const meshLog=new Set();
  const sample=(p,t,ms,key,arg)=>{
    const rec=p&&programs.get(p),id=rec?.id;
    if(rec&&key==='useProgram'&&!rec.firstUse)rec.firstUse=t;
    if(ms>=.9){
      const stack=ms>4?new Error().stack.split('\n').slice(2,9):undefined;
      log.slow.push({t,ms,key,id,arg:typeof arg==='number'?arg:null,drawing:log.drawing,stack});
    }
    if(rec&&log.drawing&&key==='useProgram'){
      const code=id+'/'+log.drawing.layer;
      if(!meshLog.has(code)){meshLog.add(code);log.first.push({id,t,...log.drawing})}
    }
  };
  for(const key of ['getProgramInfoLog','getShaderInfoLog','getProgramParameter','getShaderParameter',
    'getActiveAttrib','getAttribLocation','getActiveUniform','getUniformLocation','getError','useProgram',
    'clientWaitSync','getParameter','checkFramebufferStatus','texStorage2D','texStorage3D',
    'texSubImage2D','texSubImage3D','generateMipmap','bufferData','finish']){
    const raw=proto[key];
    proto[key]=function(){
      const t=performance.now(),result=raw.apply(this,arguments),ms=performance.now()-t;
      if(key==='getProgramParameter'&&arguments[1]===0x91b1&&result){
        const rec=programs.get(arguments[0]);if(rec)rec.ready??=t;
      }
      if(ms>=.9||key==='useProgram')sample(arguments[0],t,ms,key,arguments[1]);
      if(key==='texSubImage3D')log.textures.push([t,ms,...Array.from(arguments).slice(0,10)]);
      return result;
    };
  }
}
function observeDraws(){
  const {r}=inspect104,draw=r.renderBufferDirect,log=mirror105;
  const seen=new Set(),m={};
  r.renderBufferDirect=function(cam,scene,g,mat,o){
    m.layer=r.getRenderTarget()?cam.layers.mask:1;
    m.kind=mat.uniforms?.profile26?.value.x;
    m.material=mat.name;m.object=o.name;m.parent=o.parent?.name;m.type=mat.type;
    m.len=mat.fragmentShader?.length;m.geometry=g?.name;m.instance=!!o.isInstancedMesh;
    // Per-call object cloning would distort CPU costs. Only save on first
    // link, an observed wait or the first activation of a material family.
    const stamp=log.first.length,slow=log.slow.length,n=log.programs.length;
    const key=m.len+'_'+m.layer;
    if(m.kind!==undefined&&!seen.has(key)){
      seen.add(key);log.changes.push({t:performance.now(),...m});
    }
    log.drawing=m;
    try{return draw.apply(this,arguments)}
    finally{
      if(log.slow.length>slow||log.programs.length>n){
        const item={...m};
        for(let i=slow;i<log.slow.length;i++)log.slow[i].drawing=item;
        for(let i=n;i<log.programs.length;i++)log.programs[i].first=item;
      }
      log.drawing=null;
    }
  };
}
async function main(){
  const [site,out,order='cold',seconds='0']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    await p.addInitScript(track);
    const start=await boot(session);
    await observeGame(p);await hook(p);await p.evaluate(observeDraws);
    if(+seconds)await delay(1000*Number(seconds));
    if(order==='full')await require('./route.cjs').normal(session,1,true);
    else if(order==='enter'){
      await d.sleep(1550);
      await d.jump('academic');await d.sample('approach','plaza',()=>d.turn(3200));
      await d.visitAB();await d.sample('atrium','AB',()=>d.turn(3100));
      await d.floor(2);await d.sleep(300);await d.reset();
      await d.dorm('A');await d.sleep(500);await d.outside('A');
    }else{
      await d.sleep(720);
      const route=order==='water'?['waterfront','library','bridge','plaza','pitch-ramp','brook-walk']:
        ['library','waterfront','bridge','plaza','pitch-ramp','brook-walk','library','waterfront'];
      for(const id of route){
        await d.jump(id);await d.sample(id,'waterfront',()=>d.turn(2780,1));
      }
    }
    await d.mark('end');
    const log=await p.evaluate(()=>mirror105);
    write(path.join(out,'mirrors.json.gz'),{order,start,info,mirrors:log,...await snapshot(p)});
    for(const q of log.slow.filter(q=>q.t>=start.ready&&q.ms>=3)){
      console.log(q.t.toFixed(1),q.key,q.ms.toFixed(1),q.id,q.drawing?.layer,q.drawing?.material,q.drawing?.object);
    }
    for(const q of log.programs.filter(q=>q.at>=start.ready||q.firstUse>=start.ready)){
      console.log(q.id,Math.round(q.at),Math.round(q.ready-q.at),Math.round(q.firstUse-q.at),q.shaders.map(s=>s?.name+' '+s?.len).join('/'));
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await session.close()}
}
module.exports={track,observeDraws};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
