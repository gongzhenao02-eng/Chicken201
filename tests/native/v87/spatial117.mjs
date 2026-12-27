// Run after a V117 Web build. Take the ordinary draw list immediately before
// the new pass as reference and prove each missing triangle fails at least
// one common lens plane at all three vertices. No rasterizer approximation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture} from './verifyregions.mjs';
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
const base=new URL('../../../dku-online/',import.meta.url);
function bytes(path){
  const b=readFileSync(new URL(path,base));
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
const passes=spatialPasses117(model,flowers.active86,batches);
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
  if(o.isInstancedMesh){
    assert(o.count===1);o.getMatrixAt(0,instance);
  }
  for(let j=lo;j<hi;j+=3){
    let mask=63;
    for(let i=j;i<j+3;i++){
      vector.fromBufferAttribute(p,ix[i]);
      if(o.isInstancedMesh)vector.applyMatrix4(instance);
      vector.applyMatrix4(o.matrixWorld);
      for(let m=0;m<6;m++)if(mask&(1<<m)&&f.planes[m].distanceToPoint(vector)>=0)mask&=~(1<<m);
    }
    if(!mask)assert.fail('Visible triangle removed '+o.name+' '+j);
  }
}
const totals=()=>({views:0,reduced:0,before:0,after:0,callsBefore:0,callsAfter:0});
const main=totals(),water=totals();
function verify(camera,f,result){
  const ref=[];
  world.traverseVisible(o=>{
    if(!o.isMesh||!o.layers.test(camera.layers)||!o.geometry.index||
       o.frustumCulled&&!f.intersectsObject(o))return;
    const g=o.geometry,{start,count}=g.drawRange,stop=Math.min(start+count,g.index.count);
    if(stop<=start)return;
    ref.push({o,g,start,count,stop,index:g.index,version:g.index.version,instances:o.isInstancedMesh?o.count:1});
  });
  const was=result.before-result.after;
  passes.draw(camera,camera===cam?f:null,()=>{
    for(const {o,g,start,stop,instances,index,version} of ref){
      assert(o.geometry===g&&index===g.index&&version===index.version);
      const l=o.visible?g.drawRange.start:start,h=o.visible?Math.min(g.index.count,l+g.drawRange.count):start;
      assert(l>=start&&h<=stop&&h>=l&&l%3===0&&h%3===0);
      result.before+=(stop-start)/3*instances;result.after+=(h-l)/3*instances;
      result.callsBefore++;result.callsAfter+=Number(h>l);
      if(l>start)removed(o,g,start,l,f);
      if(h<stop)removed(o,g,h,stop,f);
    }
  });
  for(const {o,g,start,count} of ref)assert(o.visible&&o.geometry===g&&g.drawRange.start===start&&g.drawRange.count===count);
  if(result.before-result.after>was)result.reduced++;
  result.views++;
}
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
    reflection.setFromProjectionMatrix(matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse));
    verify(mirror,reflection,water);
  }
  occ.apply(cam,lens);
  try{verify(cam,lens,main);}finally{occ.restore();}
}
console.log('Ordered campus pass and reversal',main);
console.log('Water court pass',water);
console.log('Statistics',passes.stats());
assert(main.views>=100&&main.reduced>0&&main.after<main.before);
assert(water.reduced>0&&water.after<water.before);
assert(passes.stats().bytes<=16*1024*1024);
passes.dispose();assert.equal(passes.stats().bytes,0);
