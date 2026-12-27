'use strict';
// First-use program diagnostics. Compare cache keys against the backed-up
// probes without creating game objects or altering the renderer cache.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path');
async function run(){
  const [site,out]=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const session=await allocate(site),{p}=session,d=drive(p);
  try{
    await p.addInitScript(()=>{
      const proto=WebGL2RenderingContext.prototype,src=proto.shaderSource,link=proto.linkProgram,attach=proto.attachShader;
      let serial=0;const shaders=new WeakMap();
      proto.shaderSource=function(s,source){shaders.set(s,source);return src.apply(this,arguments)};
      proto.attachShader=function(p,s){
        (p.shader104??=[]).push(shaders.get(s));return attach.apply(this,arguments)
      };
      proto.linkProgram=function(p){p.link104=++serial;return link.apply(this,arguments)};
    });
    await boot(session);await observeGame(p);await hook(p);
    const snapshot=async name=>{
      const programs=await p.evaluate(()=>{
        const {r,world}=inspect104;
        const list=r.info.programs.map(o=>({name:o.name,id:o.id,linked:o.program.link104,used:o.usedTimes,
          cache:o.cacheKey.slice(0,370),shader:o.program.shader104.map(s=>[s.length,s.match(/#define SHADER_NAME (.*)/)?.[1],
            s.match(/#define SHADER_TYPE (.*)/)?.[1],[...s.matchAll(/^#define (USE_[^\n]+|FLAT_SHADED|DOUBLE_SIDED)/gm)].map(v=>v[1]).sort()])}));
        const materials=[];
        world.traverseVisible(o=>{
          if(!o.material||Array.isArray(o.material))return;
          const m=o.material,sh=r.properties.get(m).currentProgram;
          if(!sh||!sh.program)return;
          const id=sh.program.link104;
          if(!materials.some(v=>v.id===id))materials.push({id,name:m.name,type:m.type,mesh:o.name,geom:o.geometry.type,keys:Object.keys(o.geometry.attributes)});
        });
        return {list,materials};
      });
      write(path.join(out,name+'.json'),programs);
      console.log(name,programs.list.length,programs.list.slice(-6).map(o=>o.linked+'-'+o.name.slice(0,15)).join(' '));
    };
    await snapshot('boot');await delay(1700);await snapshot('south');
    for(const spot of ['academic','library','pitch-ramp','bridge','waterfront','north-stop','dense','plaza','gate']){
      await d.jump(spot);await delay(320);await snapshot(spot);
    }
    await d.dorm('A');await delay(230);await snapshot('A');
    await d.dorm('H');await delay(230);await snapshot('H');
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await session.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
