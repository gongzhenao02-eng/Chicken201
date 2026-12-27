'use strict';
// Sample scene graph and actual render lists separately from the timing trials.
// Count referenced allocations, never label this as physical VRAM.
const {allocate,boot,observeGame,write,delay}=require('./session.cjs'),{drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path');
async function hook(p){
  await p.evaluate(async()=>{
    const T=await import('three');
    const proto=T.Scene.prototype,original=proto.onAfterRender;
    const {world,r,cam}=await new Promise((resolve,reject)=>{
      const id=setTimeout(()=>{proto.onAfterRender=original;reject(Error('No scene rendered'))},5000);
      proto.onAfterRender=function(renderer,scene,camera,...rest){
        if(renderer.domElement.id==='world'&&!renderer.getRenderTarget()&&this.isScene){
          proto.onAfterRender=original;clearTimeout(id);
          resolve({world:scene,r:renderer,cam:camera});
        }
        return original.call(this,renderer,scene,camera,...rest);
      };
    });
    window.inspect104={world,r,cam,revision:T.REVISION};
  });
}
// Capture the *last submitted* exterior material class at the existing
// sample boundaries. Two runs at identical quality may finish their async
// links at different times. Do not poll the GL or force a program switch.
async function watchPasses(p){
  await p.evaluate(()=>{
    const {world,r}=inspect104,original=check104;
    const types=new Map();
    function classify(fs){
      if(!types.has(fs))types.set(fs,fs.includes('cladding92(')?'full':fs.includes('void entryPaving')?'light':'entry');
      return types.get(fs);
    }
    function sample(){
      const state={entry:0,light:0,full:0};
      const list=r.renderLists.get(world,0).opaque;
      let first;
      for(let i=0;i<list.length;i++){
        const m=list[i].material;
        if(!m.uniforms?.pigment26||m.defines?.SPORTS_WINDOW)continue;
        first??=m;
        state[classify(m.fragmentShader)]++;
      }
      if(first){
        const u=first.uniforms,field=u.casters92?.value?.image;
        state.sun=[field?.width,field?.height,field?.depth];
        state.probes=u.surrounding92?.value?.image?.depth;
        state.phase=['entry','light','full'].filter(k=>state[k]).join('+');
      }else state.phase='other';
      return state;
    }
    window.check104=label=>{
      const q=original(label);
      if(label.startsWith('start/')||label.startsWith('end/'))q.surface=sample();
      return q;
    };
  });
}
// This is only used for explicitly settled measurements and image checks.
// The normal route always starts as soon as the production UI allows movement.
async function calibrated(p,timeout=300000){
  await p.waitForFunction(()=>{
    const {world,r}=inspect104;
    const materials=r.renderLists.get(world,0).opaque.filter(x=>x.material.uniforms?.pigment26&&!x.material.defines?.SPORTS_WINDOW);
    const u=materials[0]?.material.uniforms;
    // Since V119 only the selected full-resolution sun slice is resident,
    // including on the six-light bake. A 1×1 placeholder is not ready.
    const field=u?.casters92?.value.image,expected=game104.s.data.flightSurvey.sunField;
    return field?.width===expected.width&&field?.height===expected.height&&field.depth===1&&u.surrounding92?.value.image.depth===18&&
      materials.some(x=>x.material.fragmentShader.includes('c=facade92(dye,p,n,span)'));
  },null,{timeout,polling:250});
  return p.evaluate(()=>{
    const {world,r}=inspect104;
    const rows=r.renderLists.get(world,0).opaque.map(x=>x.material).filter(m=>m.uniforms?.pigment26&&!m.defines?.SPORTS_WINDOW);
    const u=rows[0].uniforms;
    const ext=[...new Set(rows.map(m=>m.fragmentShader.length))];
    if(window.stillClock119)stillClock119.hold=true;
    return {t:performance.now(),sky:u.casters92.value.image.depth,probes:u.surrounding92.value.image.depth,ext};
  });
}
async function sample(p){
  return p.evaluate(()=>{
    const {world,r,cam,revision}=inspect104;
    const roots=[],materials=new Set(),textures=new Set(),geometry=new Set(),allocs=new Set();
    let geoBytes=0;
    function buffer(a){if(!a)return;const key=a.data||a;if(!allocs.has(key)){allocs.add(key);geoBytes+=key.array.byteLength}}
    function texture(v){if(v?.isTexture)textures.add(v)}
    function material(m){
      if(!m||materials.has(m))return;
      materials.add(m);
      for(const v of Object.values(m))texture(v);
      if(m.uniforms)for(const v of Object.values(m.uniforms))texture(v.value);
    }
    for(const parent of world.children){
      let count=0,fixed=0,skeleton=0,visible=0,meshes=0,instances=0;
      parent.traverse(o=>{
        count++;if(!o.matrixAutoUpdate&&!o.matrixWorldAutoUpdate)fixed++;
        if(o.isBone)skeleton++;
        if(o.isInstancedMesh){instances++;buffer(o.instanceMatrix);buffer(o.instanceColor)}
        if(o.geometry){
          meshes++;
          if(!geometry.has(o.geometry)){
            geometry.add(o.geometry);buffer(o.geometry.index);
            Object.values(o.geometry.attributes).forEach(buffer);
          }
          if(Array.isArray(o.material))o.material.forEach(material);else material(o.material);
        }
      });
      parent.traverseVisible(()=>visible++);
      roots.push({name:parent.name||parent.children[0]?.name||parent.material?.name||parent.type,
        count,fixed,skeleton,visible,meshes,instances,worldUpdate:Object.hasOwn(parent,'updateMatrixWorld')});
    }
    const drawn=[];
    const list=r.renderLists.get(world,0);
    for(const batch of ['opaque','transmissive','transparent'])for(const {object:o,geometry:g,material:m,group} of list[batch]||[]){
      const n=Math.min(g.drawRange.count,group?.count??Infinity,g.index?.count??g.attributes.position?.count??0);
      drawn.push({name:o.name||o.parent.name||o.type,material:m.name||m.type,profile:m.uniforms?.profile26?.value?.x,
        kind:batch,triangles:n*(o.count??1)/3,instances:o.count,geom:g.id,mat:m.id,layer:o.layers.mask});
    }
    roots.sort((a,b)=>b.count-a.count);drawn.sort((a,b)=>b.triangles-a.triangles);
    const maps=[...textures].map(t=>[t.name,t.image?.width,t.image?.height,t.generateMipmaps,t.type,t.format]);
    return {roots,drawn,maps,geometry:geometry.size,materials:materials.size,textures:textures.size,geoBytes,
      memory:r.info.memory,programs:r.info.programs.length,render:r.info.render,revision};
  });
}
async function main(){
  const [folder,out]=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const session=await allocate(folder);
  const {p}=session,d=drive(p);
  try{
    const launch=await boot(session);await observeGame(p);await hook(p);await delay(3000);
    for(const spot of ['spawn','plaza','bridge','waterfront','library','academic','ab','dorm','res-stop','north-stop','brook-walk','pitch-ramp']){
      if(spot==='ab')await d.visitAB();
      else if(spot==='dorm'){await d.reset();await d.dorm('A')}
      else if(spot!=='spawn'){if(spot==='res-stop')await d.outside('A');await d.jump(spot)}
      await delay(500);
      const a=await sample(p);write(path.join(out,spot+'.json'),a);
      console.log(spot,a.revision,a.render.calls,a.render.triangles,a.programs,a.roots.reduce((n,g)=>n+g.count,0),a.drawn.slice(0,4).map(v=>v.name+' '+Math.round(v.triangles/1000)+'k').join('; '));
    }
    write(path.join(out,'metadata.json'),{info:session.info,launch});
    if(session.info.errors.length)throw Error(session.info.errors.join('\n'));
  }finally{await session.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={hook,sample,calibrated,watchPasses};
