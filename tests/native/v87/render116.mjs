// node tests/native/v87/render116.mjs [baseline git ref]
// Set MIXED=1 to cover lens switches, portrait aspect, mirrors, different
// camera heights, quality, weather, seasons and overviews. Set REFLECT=1
// to include reflected crowns and measure requested matrix update ranges.
// Both use the same current map. The default baseline is the V116 + main
// merge, before V117 visibility changes. RUNS repeats
// measurements after warmup.
// CPU only. Two independent copies of the shipped campus, identical camera
// path, alternating measurement order. No GL context, GPU or FPS estimates.
import {fixture} from './verifyregions.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
const mixed=process.env.MIXED==='1';
const base=new URL('../../../dku-online/',import.meta.url);
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('vendor/three.module.js',base).href,shortCircuit:true}:next(id,ctx);
}});
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {MeshoptDecoder}=await import('../../../dku-online/vendor/meshopt_decoder.module.js');
const {skipRetiredGroves}=await import('../../../dku-online/native/geometry85.mjs');
const baseline=process.argv[2]||'b16e847';
const reflectTrees=process.env.REFLECT==='1';
assert.match(baseline,/^[0-9a-f]{7,40}$/);
async function build(previous){
  const files=new Map();
  function url(name){
    if(files.has(name))return files.get(name);
    const path='dku-online/src/native87/'+name;
    let code=previous?execFileSync('git',['show',baseline+':'+path],{cwd:base,encoding:'utf8'}):
      fs.readFileSync(new URL('src/native87/'+name,base),'utf8');
    if(name.endsWith('.ts'))code=stripTypeScriptTypes(code);
    code=code.replace(/from '\.\/([^']+)'/g,(_,dep)=>{
      const link=['trim85.mjs','blocks85.mjs'].includes(dep)?url(dep):new URL('native/'+dep,base).href;
      return "from '"+link+"'";
    });
    files.set(name,'data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
    return files.get(name);
  }
  const modules={};
  for(const file of ['iris.ts','distance36.ts','blocks85.mjs','trim85.mjs','occlusion86.mjs']){
    Object.assign(modules,await import(url(file)));
  }
  return modules;
}
const previous=await build(true),current=await build(false);
await MeshoptDecoder.ready;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(skipRetiredGroves);
const data=JSON.parse(fs.readFileSync(new URL('native/pack/campus.json',base)));
const modelBytes=fs.readFileSync(new URL('assets/dku-campus-geometry.glb',base));
const fetchAsset=async p=>({ok:true,arrayBuffer:async()=>fs.readFileSync(new URL('native/'+p,base)).buffer});

async function scene({court,architecture,removeLegacyGroves,districts,campusBatches,surveyTrimmer,campusOcclusion}){
  const {prepared,finish}=await fixture();
  const world=new T.Scene(),eye={value:new T.Vector4()};
  const starry93={value:0};
  // Let the fixture own the region-only transport. The secondary asset
  // uses a separate read, as it does in the browser before court().
  const {warmLeaves117}=await import('../../../dku-online/src/native87/leaf117.mjs');
  const draw=await court(world,data,{starry93},prepared,warmLeaves117(fetchAsset));
  draw.bindSurvey({relief:()=>new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide})});
  await finish();
  globalThis.fetch=fetchAsset;
  const batches=draw.courtBatches;
  for(const k of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic'])batches[k]?.layers.enable(2);
  const asset=await loader.parseAsync(modelBytes.buffer,'');
  const model=asset.scene;
  removeLegacyGroves(model);world.add(model);model.updateMatrixWorld(true);
  const materials=new Map(),nodes=[];
  model.traverse(o=>{
    o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;
    if(!o.isMesh)return;
    const row=data.finishes[asset.parser.associations.get(o.material)?.materials]||data.finishes.find(r=>r[0]===o.material.name);
    if(!row||row[1]<0)return;
    const name=o.material.name;
    if(!materials.has(name))materials.set(name,new T.RawShaderMaterial({
      name,side:T.DoubleSide,transparent:name.startsWith('SC | pane '),
      uniforms:{profile26:{value:new T.Vector4().fromArray(row,1)},campus_eye26:eye}
    }));
    o.material=materials.get(name);
  });
  // Follow the same retired and mirror-only source nodes as view.ts.
  const obsolete=[],retired=new Set(data.fieldReplace),hidden=new Set(data.court47.retire);
  model.traverse(o=>{
    const name=o.userData.name;
    if(!name)return;
    if(o.userData['Campus group']==='Athletics grandstand'&&retired.has(name))obsolete.push(o);
    else if(hidden.has(name))o.traverse(v=>{v.visible=false;v.layers.disableAll();});
    else if(/^(AB |IB |LIB )\|/.test(name)||['Projecting white roof with open sunshade bays','Bowed east atrium curtain wall','Lake terrace podium'].includes(name))
      o.traverse(v=>{if(v.isMesh)v.layers.enable(2);});
  });
  assert.equal(obsolete.length,retired.size);
  for(const o of obsolete)o.removeFromParent();
  const cull=architecture(model,data.detailBands);
  const adjust=await districts(loader,asset,data,new T.RawShaderMaterial({name:'Distant',side:T.DoubleSide,uniforms:{profile26:{value:new T.Vector4(22)}}}));
  const select=campusBatches(model);
  model.traverse(o=>{if(o.userData.packed86!==undefined)nodes.push(o)});
  const trim=surveyTrimmer(batches,draw.active86);
  const occ=campusOcclusion(model,batches,draw.active86,true);
  const meshes=Object.values(batches);
  model.traverse(o=>{if(o.isMesh)meshes.push(o)});
  return {world,mirrorUpdates:0,mirrorBytes:0,starry93,cull,adjust,select,nodes,packs:model.children.at(-1).children,draw,eye,trim,occ,meshes,times:{}};
}

const a=await scene(previous),b=await scene(current);
assert.ok(a.nodes.length&&a.packs.length);
assert.equal(a.nodes.length,b.nodes.length);
assert.equal(a.packs.length,b.packs.length);
assert.equal(a.meshes.length,b.meshes.length);
// Repacking a static source must preserve vertex attributes too, including
// UV detail streams used by the new surface shaders.
for(let k=0;k<a.packs.length;k++){
  const l=a.packs[k].geometry,r=b.packs[k].geometry;
  assert.deepEqual(l.boundingSphere,r.boundingSphere);
  for(const [key,attr] of Object.entries(l.attributes)){
    const x=attr.array,y=r.attributes[key].array;
    assert(Buffer.from(x.buffer,x.byteOffset,x.byteLength).equals(Buffer.from(y.buffer,y.byteOffset,y.byteLength)),key);
  }
}
for(const r of [a,b])r.indexData=r.packs.map(o=>{
  const {array}=o.geometry.index;
  assert(array instanceof Uint16Array);
  return array;
});
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const perspective=new T.PerspectiveCamera(48,16/9,.09,770);
const overhead=new T.OrthographicCamera(-42,42,24,-24,.09,770);
const f=new T.Frustum(),m=new T.Matrix4(),aim=new T.Vector3();

// Warm every viewpoint so the two independent 0.85 ms preparation
// budgets need not build exactly the same number of boxes in each slice.
const n=Number(process.env.N||360);
assert.ok(Number.isSafeInteger(n)&&n>0);
// A short diagnostic route still needs enough preparation frames to finish
// the same survey data under both independent time budgets.
const warm=Math.ceil(360/n)*n;
const state={prefs:{quality:'high'},scene:'campus',fair:true,sight:null};
const weather={scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season:1}};
let indices=0,matrices=0,mirrorMatrices=0;
const reflected=new T.PerspectiveCamera(),direction=new T.Vector3();
function mirrorBatches(r){
  const rows=r.world.children.filter(o=>o.name.startsWith('Reflection '));
  for(const o of rows)if(o.visible&&o.instanceMatrix.updateRanges.length){
    r.mirrorUpdates++;
    for(const range of o.instanceMatrix.updateRanges)r.mirrorBytes+=range.count*4;
    o.instanceMatrix.clearUpdateRanges();
  }
  return rows;
}
function compareMirror(){
  const left=mirrorBatches(a),right=mirrorBatches(b);
  assert.equal(left.length,right.length);
  for(let j=0;j<left.length;j++){
    const x=left[j],y=right[j];
    assert.equal(x.name,y.name);
    assert.equal(x.layers.mask,y.layers.mask);
    assert.equal(x.visible,y.visible);
    assert.equal(x.count,y.count);
    for(let p=0;p<x.count*16;p++)assert(Object.is(x.instanceMatrix.array[p],y.instanceMatrix.array[p]),x.name);
    mirrorMatrices+=x.count;
  }
}
const runs=Number(process.env.RUNS||1);
assert(Number.isSafeInteger(runs)&&runs>0);
function record(record,key,dt){
  (record.times[key]??=[]).push(dt);
}
function compare(){
  for(let j=0;j<a.meshes.length;j++){
    const left=a.meshes[j],right=b.meshes[j];
    assert.equal(left.visible,right.visible,left.name);
    if(!left.visible)continue;
    assert.equal(left.geometry.drawRange.start,right.geometry.drawRange.start,left.name);
    assert.equal(left.geometry.drawRange.count,right.geometry.drawRange.count,left.name);
    if(left.isInstancedMesh){
      assert.equal(left.count,right.count,left.name);
      const l=left.instanceMatrix.array,r=right.instanceMatrix.array;
      for(let i=0;i<left.count*16;i++)assert(Object.is(l[i],r[i]),left.name);
      matrices+=left.count;
    }
  }
  for(let j=0;j<a.nodes.length;j++)
    assert.equal(a.nodes[j].userData.packed86,b.nodes[j].userData.packed86);
  for(let j=0;j<a.packs.length;j++){
    const old=a.packs[j],now=b.packs[j],count=old.geometry.drawRange.count;
    assert.equal(old.visible,now.visible);
    assert.equal(count,now.geometry.drawRange.count);
    const left=old.geometry.index,right=now.geometry.index;
    assert.equal(left.version,right.version);
    assert.equal(left.updateRanges.length,right.updateRanges.length);
    for(let k=0;k<left.updateRanges.length;k++){
      assert.equal(left.updateRanges[k].start,right.updateRanges[k].start);
      assert.equal(left.updateRanges[k].count,right.updateRanges[k].count);
    }
    const original=a.indexData[j],actual=b.indexData[j];
    for(let k=0;k<count;k++)assert.equal(original[k],actual[k]);
    indices+=count;
  }
}
for(let sample=0;sample<n*runs+warm;sample++){
  const i=sample%n;
  const j=Math.floor(i*poses.length/n),[x,z]=poses[j],[x2,z2]=poses[(j+2)%poses.length];
  const ortho=mixed&&i%18<3,reflect=mixed&&i%6<3;
  const cam=ortho?overhead:perspective;
  if(mixed){
    perspective.fov=[48,52,32,72][(i>>>2)%4];
    perspective.aspect=[16/9,9/16,1,4/3][(i>>>3)%4];
    perspective.updateProjectionMatrix();
    state.prefs.quality=['high','mobile','low'][i%3];
    state.fair=i%5!==1;
    state.sight=i%6===1;
    weather.air.season=(i>>>2)%4;
    weather.air.sky[1]=i%7===0?.34:0;
    weather.mode=['neutral','night','gold','mist'][i%4];
    a.starry93.value=b.starry93.value=i%4===1?1:0;
    weather.scale=i%4===0?.7:1;
  }
  const reach=ortho?0:mixed?[3,8.2,5.35][i%3]:5.35;
  const ry=ortho?24:reach*Math.tan(cam.fov*Math.PI/360),rx=ortho?42:cam.aspect*ry;
  const angle=ortho?1.1:[.008,.15,.24,.32,.1][(i/30|0)%5];
  const yaw=Math.atan2(x-x2,z-z2)+Math.sin(i/9)*.9+(i%60>55?Math.PI:0);
  aim.set(x,1.5,z);
  cam.position.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(ortho?110:reach).add(aim);
  cam.lookAt(aim);cam.updateMatrixWorld();
  f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const mirror=reflectTrees&&!ortho&&sample>=warm;
  if(mirror){
    reflected.position.copy(cam.position);reflected.position.y*=-1;
    cam.getWorldDirection(direction);direction.y*=-1;
    reflected.lookAt(direction.add(reflected.position));
    reflected.projectionMatrix.copy(cam.projectionMatrix);reflected.updateMatrixWorld();
  }
  for(const idle of [false,true]){
    if(sample<warm&&idle)continue;
    for(const r of (i+Math.floor(sample/n))%2?[a,b]:[b,a]){
      const start=performance.now();
      r.cull(x,1.5,z,rx,ry,Math.sin(angle),Math.cos(angle),Math.sin(yaw),Math.cos(yaw),ortho?null:f,cam.position,
        !mixed||i%3===0?1.63:i%3===1?.86:.76);
      const arch=performance.now();
      r.adjust(cam.position,ortho?0:!mixed||i%3===0?217:i%3===1?105:86,f);
      const lod=performance.now();
      r.select(f);
      const pack=performance.now();
      r.eye.value.set(x,1.3,z,1.8);weather.air.clock=i;
      const begin=performance.now();
      r.draw(state,{},aim,rx,ry,angle,.016,weather,yaw,aim,reach,ortho?null:f,reflect);
      const plants=performance.now();
      if(sample<warm){for(let j=0;j<4;j++)r.trim(f);continue;}
      r.trim(f);
      const trim=performance.now();
      if(!ortho)r.occ.apply(cam,f);
      const walls=performance.now();
      const prefix=idle?'idle':'move';
      record(r,prefix+'Arch',arch-start);
      record(r,prefix+'Lod',lod-arch);
      record(r,prefix+'Pack',pack-lod);
      record(r,prefix+'Iris',plants-begin);
      record(r,prefix+'Trim',trim-plants);
      record(r,prefix+'Walls',walls-trim);
      record(r,prefix+'Stages',pack-start+trim-plants);
      record(r,prefix+'Total',walls-start);
      // Report separately. This projection is a diagnostic horizontal
      // mirror. It does not time the GPU or the rest of the water pass.
      if(mirror){
        const before=performance.now();
        r.draw.reflectTrees(3+i%7,reflected);
        record(r,prefix+'Mirror',performance.now()-before);
      }
    }
    if(sample<warm)continue;
    compare();
    if(mirror)compareMirror();
    a.occ.restore();b.occ.restore();
    if(i%7!==0)for(const r of [a,b])for(const pack of r.packs)pack.geometry.index.clearUpdateRanges();
  }
}
function report({times}){
 const out={};
 for(const [name,samples] of Object.entries(times)){
   samples.sort((a,b)=>a-b);
   out[name]=[.5,.95,.99].map(p=>+samples[Math.ceil(samples.length*p)-1].toFixed(4));
 }
 return out;
}
const uploads=r=>({updates:r.mirrorUpdates,bytes:r.mirrorBytes});
const mirror=reflectTrees?{mirrorMatrices,before:uploads(a),after:uploads(b)}:undefined;
if(mirror)assert(mirrorMatrices>0&&b.mirrorBytes<=a.mirrorBytes);
console.log(JSON.stringify({node:process.version,baseline,mixed,mirror,clock:'performance.now',packedNodes:a.nodes.length,packs:a.packs.length,meshes:a.meshes.length,indices,matrices,warmup:warm,samples:n*runs,msP50P95P99:{before:report(a),after:report(b)}},null,2));
