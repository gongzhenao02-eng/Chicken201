'use strict';
// Isolate stalls from exceptions, GL validation, first VAO setup, buffer
// upload or driver queue pressure. These measurements include instrumentation
// overhead and must never be mixed into the clean benchmark.
const {allocate,boot,observeGame,write,diagnostics,delay,snapshot}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function record(){
  const {r}=inspect104,gl=r.getContext(),direct=r.renderBufferDirect;
  let active=null;
  const slow=[],uploads=[],draws=[];
  r.renderBufferDirect=function(cam,scene,g,m,o){
    const prior=active;active=o;
    const at=performance.now();
    try{return direct.apply(this,arguments)}
    finally{
      const ms=performance.now()-at;
      if(ms>1.75)draws.push({at,ms,m:m.name,g:g.name,name:o.name,parent:o.parent?.name,kind:m.uniforms?.profile26?.value.x});
      active=prior;
    }
  };
  const proto=WebGL2RenderingContext.prototype;
  const keys=new Set([...Object.getOwnPropertyNames(proto),...Object.keys(gl)]);
  for(const key of keys){
    if(key==='constructor'||typeof gl[key]!=='function')continue;
    const method=gl[key];
    gl[key]=function(){
      const at=performance.now();
      const v=method.apply(this,arguments),ms=performance.now()-at;
      if(ms>1.2){
        const stack=new Error().stack.split('\n').slice(1,10);
        slow.push({at,ms,key,stack,mesh:active?.name,id:active?.id,parent:active?.parent?.name,
          type:active?.type,material:active?.material?.name,arg:typeof arguments[0]==='number'?arguments[0]:null});
      }
      if(key==='bufferData'){
        const b=arguments[1];
        uploads.push({at,ms,bytes:b?.byteLength??b,target:arguments[0]});
      }
      return v;
    };
  }
  window.turn104={slow,uploads,draws,wraps:keys.size};
}
async function main(){
  const [site,folder,resolution='1080',route='turn']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const s=await allocate(site,{prefs:{resolution}}),{p,dev,info}=s,d=drive(p);
  try{
    const start=await boot(s);
    await observeGame(p);await hook(p);
    if(route==='turn'){await delay(1050);await d.move(3850);await d.move(4200,'KeyW',true,3)}
    await p.evaluate(record);
    await dev.send('Profiler.enable');
    await dev.send('Profiler.setSamplingInterval',{interval:750});
    await dev.send('Profiler.start');
    if(route==='short'||route==='normal')await require('./route.cjs').normal(s,1,route==='short');
    else for(const [label,segment,key] of [['gate','south'],['sports','sports','pitch-ramp'],['creek','brook','brook-walk']]){
      if(key)await d.jump(key);
      await d.sample(label,segment,()=>d.turn(3200,2));
      await d.sample(label+'2',segment,()=>d.turn(3200,2));
    }
    const {profile}=await dev.send('Profiler.stop');
    await dev.send('Profiler.disable');
    await d.mark('end');
    const trace=await p.evaluate(()=>turn104);
    assert(trace.wraps>120);
    for(const q of trace.slow)console.log(q.key,q.ms.toFixed(2),q.arg,q.material,q.mesh,q.stack[1]);
    console.log('GL ops',trace.wraps,'slow calls',trace.slow.length,'slow draws',trace.draws.length,'uploads',trace.uploads.length);
    write(path.join(folder,'turn.json.gz'),{info,start,trace,profile,...await snapshot(p)});
    assert(!info.errors.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await s.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
