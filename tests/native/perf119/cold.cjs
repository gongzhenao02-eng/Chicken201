'use strict';
// Identify any programs linked synchronously during the first visible frames.
// Keep the JS profiler and WebGL logging separate from the comparison runs.
const {allocate,boot,snapshot,write,delay,diagnostics}=require('./session.cjs');
const {programs}=require('./diagnose.cjs');
const fs=require('node:fs'),path=require('node:path');
function coverage(){
  const log=window.startup104={calls:[],sync:[],links:[]};
  let active=null;
  const proto=WebGL2RenderingContext.prototype;
  const link=proto.linkProgram;
  proto.linkProgram=function(...args){
    const ret=link.apply(this,args);
    log.links.push({id:driver104.at(-1).id,active});
    return ret;
  };
  for(const key of ['getActiveAttrib','getActiveUniform','getAttribLocation','getUniformLocation','getProgramInfoLog','getShaderInfoLog','getProgramParameter','getError','bufferData','texImage2D','texSubImage2D']){
    const call=proto[key];if(!call)continue;
    proto[key]=function(...args){
      const t=performance.now(),value=call.apply(this,args),dt=performance.now()-t;
      if(dt>=1)log.sync.push({key,t,dt,active});
      return value;
    };
  }
  document.addEventListener('DOMContentLoaded',async()=>{
    const T=await import('three');
    const proto=T.Scene.prototype,original=proto.onBeforeRender;
    proto.onBeforeRender=function(r,...etc){
      if(r.domElement.id==='world'&&!r.getRenderTarget()){
        proto.onBeforeRender=original;
        const raw=r.renderBufferDirect;
        let frames=0;
        r.renderBufferDirect=function(cam,scene,g,m,o,group){
          if(++frames>4200){r.renderBufferDirect=raw;return raw.apply(this,arguments)}
          const t=performance.now();
          active={tag:o.name||o.parent?.name||o.type,parent:o.parent?.parent?.name,type:o.type,
            mesh:g.name,attributes:Object.keys(g.attributes),attributeTypes:Object.entries(g.attributes).map(([k,a])=>[k,a.itemSize,a.normalized]),
            name:m.name,shader:m.type,colors:m.vertexColors,transparent:m.transparent,instanceColor:!!o.instanceColor,
            skin:!!o.isSkinnedMesh,map:!!m.map,defines:m.defines,cache:m.customProgramCacheKey().slice(0,70)};
          const ret=raw.apply(this,arguments),dt=performance.now()-t;
          if(dt>=1)log.calls.push({t,dt,active});
          active=null;return ret;
        };
      }
      return original.call(this,r,...etc);
    };
  },{once:true});
}
async function main(){
  const [site,folder]=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,dev,info}=session;
  try{
    await p.addInitScript(programs);await p.addInitScript(coverage);
    await dev.send('Profiler.enable');
    await dev.send('Profiler.setSamplingInterval',{interval:750});
    await dev.send('Profiler.start');
    const launch=await boot(session);await delay(1300);
    const {profile}=await dev.send('Profiler.stop');await dev.send('Profiler.disable');
    const gl=await p.evaluate(()=>({...startup104,programs:driver104}));
    const result=await snapshot(p);
    write(path.join(folder,'raw.json.gz'),{launch,info,...gl,...result});
    write(path.join(folder,'boot.cpuprofile'),profile);
    console.log('ready',launch.ready,'sync',gl.sync.length,'sum',Math.round(gl.sync.reduce((n,e)=>n+e.dt,0)));
    for(const e of gl.links.filter(v=>v.active)){
      const prog=gl.programs.find(q=>q.id===e.id),o=e.active;
      console.log(e.id,Math.round(prog.at),Math.round(prog.firstUse-prog.at),o.tag,o.mesh,o.name,o.shader,o.attributes.join(','),o.cache.slice(0,18));
    }
    for(const e of gl.calls.sort((a,b)=>b.dt-a.dt).slice(0,15))console.log(Math.round(e.t),e.dt.toFixed(2),e.active.name,e.active.shader,e.active.tag);
  }catch(e){await diagnostics(p,path.join(folder,'failed'));throw e}finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
