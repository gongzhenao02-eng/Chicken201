// node tests/native/v87/engine118.mjs [RUNS=5 via env for warmed CPU timing]
// Replay the same loaded campus and culling, including wall decisions, active
// survey order, packed facades and current camera matrices. Compare only the
// final static render pass against V117.6. Counts describe indexed meshes in
// this fixture, not every prop or a rasterized frame. No WebGL or FPS estimate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture} from './verifyregions.mjs';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
const root=new URL('../../../dku-online/',import.meta.url);
// Use the tested decoder from source so a checkout with the preceding Web
// build can replay the very same geometry. No files are emitted.
registerHooks({resolve(id,c,next){
  if(id.endsWith('/native/regions86.mjs'))return next(new URL('src/native87/regions86.mjs',root).href,c);
  if(id.endsWith('/native/occlusion86.mjs'))return next(new URL('src/native87/occlusion86.mjs',root).href,c);
  if(id==='./public-assets.mjs'&&c.parentURL.includes('/src/native87/'))
    return next(new URL('src/native/public-assets.ts',root).href,c);
  return next(id,c);
}});
const ref=process.env.DKU_V117_6||'5e1808d9f54d5d9cadc370e1a42d8abd088a5e19';
const prev=execFileSync('git',['show',ref+':dku-online/src/native87/spatial117.mjs'],{cwd:root});
const original=await import('data:text/javascript;base64,'+prev.toString('base64'));
const T=await import('three');
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {spatialPasses117}=await import('../../../dku-online/src/native87/spatial117.mjs');
const {architecture,court,removeLegacyGroves}=await import('../../../dku-online/native/iris.mjs');
const {districts}=await import('../../../dku-online/native/distance36.mjs');
const {warmLeaves117}=await import('../../../dku-online/native/leaf117.mjs');
const {parseCampus119,skipRetiredGroves}=await import('../../../dku-online/native/geometry85.mjs');
const {campusBatches}=await import('../../../dku-online/native/blocks85.mjs');
const {campusOcclusion}=await import('../../../dku-online/native/occlusion86.mjs');
const {surveyTrimmer}=await import('../../../dku-online/native/trim85.mjs');
function bytes(path){
  const b=readFileSync(new URL(path,root));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
const assetFile=async p=>({ok:true,arrayBuffer:()=>bytes('native/'+p)});
const eye={value:new T.Vector4()},world=new T.Scene();
function material(name,code,variant=0){
  return new T.RawShaderMaterial({name,side:T.DoubleSide,transparent:name.startsWith('SC | pane '),
    uniforms:{profile26:{value:new T.Vector4(code,0,0,variant)},campus_eye26:eye}});
}
const {prepared,finish,data}=await fixture();
const flowers=await court(world,data,{starry93:{value:0}},prepared,warmLeaves117(assetFile));
flowers.bindSurvey({relief:(id,variant)=>{
  const m=material('Relief',id,variant);m.userData.affine120=!(id===24&&variant<0);return m;
}});
await finish();
globalThis.fetch=assetFile;
const loader=new GLTFLoader().register(skipRetiredGroves);
const asset=await parseCampus119(loader,bytes('assets/dku-campus-geometry.glb'));
loader.unregister(skipRetiredGroves);
const model=asset.scene;
removeLegacyGroves(model);world.add(model);model.updateMatrixWorld(true);
const materials=new Map(),obsolete=[],retired=new Set(data.fieldReplace),hidden=new Set(data.court47.retire);
model.traverse(o=>{
  o.matrixWorldAutoUpdate=o.matrixAutoUpdate=false;
  if(o.isMesh){
    const row=data.finishes[asset.parser.associations.get(o.material)?.materials]||data.finishes.find(r=>r[0]===o.material.name);
    if(row&&row[1]>=0){
      if(!materials.has(o.material))materials.set(o.material,material(o.material.name,row[1],row[4]));
      o.material=materials.get(o.material);
    }
  }
  const name=o.userData.name;
  if(!name)return;
  if(o.userData['Campus group']==='Athletics grandstand'&&retired.has(name))obsolete.push(o);
  else if(hidden.has(name))o.traverse(v=>{v.visible=false;v.layers.disableAll();});
  else if(/^(AB |IB |LIB )\|/.test(name)||['Projecting white roof with open sunshade bays','Bowed east atrium curtain wall','Lake terrace podium'].includes(name))
    o.traverse(v=>{if(v.isMesh)v.layers.enable(2);});
});
for(const o of obsolete)o.removeFromParent();
const batches=flowers.courtBatches;
for(const k of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic'])batches[k]?.layers.enable(2);
const cull=architecture(model,data.detailBands),adjust=await districts(loader,asset,data,material('Distant',22));
const pack=campusBatches(model),trim=surveyTrimmer(batches,flowers.active86);
const occ=campusOcclusion(model,batches,flowers.active86,true,true);
const before=original.spatialPasses117(model,flowers.active86,batches);
const after=spatialPasses117(model,flowers.active86,batches,occ);
const cam=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera();
mirror.layers.set(2);
const lens=new T.Frustum(),reflection=new T.Frustum(),matrix=new T.Matrix4();
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const state={prefs:{quality:'high'},scene:'campus',fair:true,sight:null};
const weather={scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season:1}};
const vector=new T.Vector3(),aim=new T.Vector3(),instance=new T.Matrix4();
function removed(o,g,lo,hi,f){
  const p=g.attributes.position,ix=g.index.array;
  const walls=occ.mask118(cam,f);
  if(o.isInstancedMesh){
    assert(o.count===1);o.getMatrixAt(0,instance);
  }
  for(let j=lo;j<hi;j+=3){
    let mask=63,covered=(1<<(walls?.count??0))-1;
    for(let i=j;i<j+3;i++){
      vector.fromBufferAttribute(p,ix[i]);
      if(o.isInstancedMesh)vector.applyMatrix4(instance);
      vector.applyMatrix4(o.matrixWorld);
      for(let m=0;m<6;m++)if(mask&(1<<m)&&f.planes[m].distanceToPoint(vector)>=0)mask&=~(1<<m);
      // Independent ray/plane test at every vertex. A single clipped wall
      // must cover all three rays. Combining two walls cannot close a gap.
      if(covered){
        const {x,y,z}=vector.sub(cam.position);
        for(let bits=covered;bits;bits&=bits-1){
          const bit=bits&-bits,w=walls.walls[31-Math.clz32(bit)];
          const d=(w.x?x:z)*(w.pos?1:-1);
          const across=(w.x?z:x)/d,height=y/d;
          if(!(d>w.distance+.28&&across>w.lo&&across<w.hi&&height>w.down&&height<w.up&&
             cam.near*(d/w.distance-1)/Math.hypot(x,y,z)>4/65535))covered&=~bit;
        }
      }
    }
    if(!mask&&!covered)assert.fail('Visible triangle removed '+o.name+' '+j);
  }
}

const totals=()=>({views:0,inputs:0,baseline:0,candidate:0,drawsBefore:0,drawsAfter:0,splitDraws:0});
const main=totals(),water=totals();
let measure=false;
const runs=[[],[]],noop=()=>{};
function compare(camera,f,out){
  const provided=camera===cam?f:null;
  if(measure){
    // Alternate order without injecting verification work into either time.
    for(const i of runs[0].length%2?[1,0]:[0,1]){
      const start=performance.now();
      (i?after:before).draw(camera,provided,noop);
      runs[i].push(performance.now()-start);
    }
    return;
  }
  const input=[];
  world.traverseVisible(o=>{
    if(!o.isMesh||!o.layers.test(camera.layers)||o.frustumCulled&&!f.intersectsObject(o))return;
    const g=o.geometry,count=o.isInstancedMesh?o.count:1;
    if(!count||!g.index)return;
    const lo=g.drawRange.start,hi=Math.min(lo+g.drawRange.count,g.index.count);
    if(lo>=hi)return;
    input.push({o,g,count,lo,hi,material:o.material,groups:g.groups,range:g.drawRange.count,
      index:g.index,version:g.index.version});
    out.inputs+=(hi-lo)/3*count;
  });
  before.draw(camera,provided,()=>{
    for(const {o,g,count} of input)if(o.visible){
      const {start,count:n}=g.drawRange,end=Math.min(start+n,g.index.count);
      if(end>start){out.baseline+=(end-start)/3*count;out.drawsBefore++;}
    }
  });
  const prior=out.splitDraws;
  after.draw(camera,provided,()=>{
    for(const {o,g,count,lo,hi,groups,material,index,version} of input){
      assert(o.geometry===g&&g.index===index&&g.index.version===version);
      const l=o.visible?g.drawRange.start:lo;
      const h=o.visible?Math.min(l+g.drawRange.count,g.index.count):lo;
      assert(l>=lo&&h<=hi&&l<=h&&l%3===0&&h%3===0);
      if(lo<l)removed(o,g,lo,l,f);
      if(h<hi)removed(o,g,h,hi,f);
      if(g.groups===groups){
        assert(o.material===material);
        out.candidate+=(h-l)/3*count;
        if(h>l)out.drawsAfter++;
        continue;
      }
      assert(count===1&&o.material.length===1&&o.material[0]===material);
      assert(g.groups.length>=2&&g.groups.length<=4&&groups.length===0);
      let first=l;
      for(const {start,count:n,materialIndex} of g.groups){
        assert(start>=first&&start%3===0&&n>0&&n%3===0&&start+n<=h&&materialIndex===0);
        removed(o,g,first,start,f);
        out.candidate+=n/3;out.drawsAfter++;
        first=start+n;
      }
      assert.equal(first,h);
      out.splitDraws+=g.groups.length-1;
    }
  });
  assert(out.splitDraws-prior<=(provided?5:2));
  for(const {o,g,lo,range,material,groups} of input){
    assert(o.geometry===g&&o.visible&&o.material===material&&g.groups===groups);
    assert(g.drawRange.start===lo&&g.drawRange.count===range);
  }
  out.views++;
}
function route(){
  for(let t=0;t<256;t++){
    const i=t<128?t:255-t,bank=i%8===0;
    const n=Math.floor(i*poses.length/128);
    const [x,z]=bank?[-57.4,8+4*(i/8)]:poses[n],[x2,z2]=poses[(n+2)%poses.length];
    const yaw=bank?Math.PI*.5+Math.sin(i)*.48:Math.atan2(x-x2,z-z2)+Math.sin(i*.42)*.8;
    const angle=bank?.1:[.15,.01,.32,.72][i%4],reach=bank?4.8:5.35;
    cam.fov=[48,71,60,39][i%4];cam.aspect=[16/9,9/16,1,4/3][(i>>2)%4];
    cam.near=.09;cam.far=1500;cam.updateProjectionMatrix();
    aim.set(x,1.5,z);
    cam.position.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(reach).add(aim);
    cam.lookAt(aim);cam.updateMatrixWorld(true);
    lens.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const ry=reach*Math.tan(cam.fov*Math.PI/360),rx=cam.aspect*ry;
    cull(x,1.5,z,rx,ry,Math.sin(angle),Math.cos(angle),Math.sin(yaw),Math.cos(yaw),lens,cam.position,1.63);
    adjust(cam.position,i%3===1?86:217,lens);
    pack(lens);eye.value.set(x,1.3,z,1.8);
    weather.air.season=i%4;weather.air.sky[1]=i%5?.0:.6;
    weather.mode=['neutral','night','mist','gold'][i%4];
    flowers(state,{},aim,rx,ry,angle,.016,weather,yaw,aim,reach,lens,bank);
    trim(lens);
    if(bank){
      mirror.position.copy(cam.position);mirror.position.y=2*data.court47.level-cam.position.y;
      cam.getWorldDirection(vector);vector.y*=-1;
      mirror.up.set(0,1,0).applyQuaternion(cam.quaternion);mirror.up.y*=-1;
      mirror.lookAt(vector.add(mirror.position));mirror.updateMatrixWorld(true);
      mirror.fov=cam.fov;mirror.aspect=cam.aspect;mirror.near=.055;mirror.far=460;
      mirror.updateProjectionMatrix();
      if(i%16===0)mirror.projectionMatrix.elements[2]+=.22;
      reflection.setFromProjectionMatrix(matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse));
      compare(mirror,reflection,water);
    }
    occ.apply(cam,lens);
    try{compare(cam,lens,main);}finally{occ.restore();}
  }
}
// Hold wall time constant for count comparisons. Both revisions keep their
// finite per-pass preparation quotas. Restore a real clock for CPU timing.
const saved=Object.getOwnPropertyDescriptor(performance,'now');
Object.defineProperty(performance,'now',{value:()=>1,configurable:true});
try{route();}
finally{if(saved)Object.defineProperty(performance,'now',saved);else delete performance.now;}
assert(after.stats().seeded>0&&after.stats().interiorTriangles>0);
assert(main.candidate<main.baseline&&water.candidate<water.baseline);
assert.equal(main.splitDraws+water.splitDraws,after.stats().extraDraws);
assert.equal(main.inputs-main.candidate+water.inputs-water.candidate,after.stats().savedTriangles);
assert(after.stats().bytes-after.stats().seededBytes+prepared.stream.diagnostics().preparedTreeBytes<=16*1024*1024);
console.log({main,water,before:before.stats(),after:after.stats(),treeBytes:prepared.stream.diagnostics().preparedTreeBytes});
const n=Number(process.env.RUNS||0);
if(n){
  measure=true;
  route();route();
  runs[0].length=runs[1].length=0;
  for(let i=0;i<n;i++)route();
  const summary=a=>{
    const sorted=a.slice().sort((a,b)=>a-b);
    return {passes:a.length,medianMs:sorted[Math.floor(.5*a.length)],p95Ms:sorted[Math.floor(.95*a.length)],
      sumMs:a.reduce((s,x)=>s+x,0)};
  };
  console.log('CPU selection and restoration only',{baseline:summary(runs[0]),candidate:summary(runs[1])});
}
for(const pass of [after,before]){pass.dispose();assert.equal(pass.stats().bytes,0);}
prepared.stream.dispose();
