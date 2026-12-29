// Node 24 after the Web build. Real immutable public-room and sports layouts,
// no WebGL or pixel/paint timing. RUNS=3 measures selector and restore only.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const root=new URL('../../../dku-online/',import.meta.url),src=new URL('src/native87/',root);
registerHooks({resolve(id,ctx,next){
 if(id==='three')return next(new URL('vendor/three.module.js',root).href,ctx);
 return next(id,ctx);
}});
const T=await import('three');
const {fieldHouse}=await import(new URL('arena111.mjs',src));
const {publicInterior}=await import(new URL('hallways107.mjs',src));
const {drawRoom118}=await import(new URL('room118.mjs',src));
const {Motion}=await import(new URL('native/motion.mjs',root));
const read=id=>readFileSync(new URL('native/pack/'+id,root));
const data=JSON.parse(read('campus.json'));
const ctx=new Proxy({},{get(){return ()=>ctx;}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext:()=>ctx};}};
const cube=new T.BoxGeometry(),raw=read('sports-complex.stand'),campus=read('campus.stand');
const j={lang:'zh',progress:[]};
const plan=[];
for(const id of Object.keys(data.scenes)){
  if(id==='campus'||id==='academic-building'||id==='sports-complex')continue;
  const mask=read(id+'.stand');
  const s=new Motion(data,{campus,[id]:mask});
  s.scene=id;
  plan.push({id,mesh:publicInterior(T,cube,s,id,j),mask});
}
const s={data,field111:{level:1,raw},doors:Object.fromEntries(data.doors.map(d=>[d.id,d]))};
for(const level of [1,2,3,4,5]){
  s.field111.level=level;
  plan.push({id:'sports-complex',level,mask:raw,mesh:fieldHouse(T,cube,s,j)});
}
const {stops}=await import(new URL('playbook111.mjs',src));
const persp=new T.PerspectiveCamera(61,16/9,.036,1500);
const ortho=new T.OrthographicCamera(-18,18,11,-11,.01,1500);
const matrix=new T.Matrix4(),f=new T.Frustum(),aim=new T.Vector3();
function poses(item,draw){
  const {id,level,mesh}=item;
  const {w,h}=data.scenes[id],k=data.meterScale;
  let points=level?stops.filter(o=>(o.level||1)===level).map(o=>o.spot):
    Object.values(data.targets).filter(t=>t.scene===id&&Number.isFinite(t.x)).map(t=>[t.x/k,t.y/k]);
  if(!points.length)points=[[level?185:w/(2*k),level?35:h/(2*k)]];
  for(let frame=0;frame<192;frame++){
    const t=frame>=96?191-frame:frame;
    const phase=Math.floor(t/32);
    const [x,z,dir=0]=points[(phase*3)%points.length];
    const turn=t%32;
    const camera=phase===2?ortho:persp;
    const yaw=dir+turn*.021+phase*1.71;
    const pitch=phase===2?.92:phase===1?.03:.19;
    const reach=phase===2?80:phase===1?.001:4.8;
    aim.set(x+Math.sin(turn*.07)*1.4,phase===1?1.64:1.42,z+Math.cos(turn*.07)*1.4);
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(reach).add(aim);
    camera.lookAt(aim);
    camera.fov=phase===1?73:56;camera.aspect=phase===0?16/9:9/16;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    f.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    mesh.material.uniforms.cut.value=phase===2?1:0;
    draw(camera,f);
  }
}

function oracle(o){
  const m=o.instanceMatrix,c=o.instanceColor;
  const radius=o.geometry.type==='BoxGeometry'?.5:1;
  const cube=new T.Box3(new T.Vector3().setScalar(-radius),new T.Vector3().setScalar(radius));
  const bounds=[];
  for(let i=0;i<o.count;i++){
    const b=cube.clone().applyMatrix4(matrix.fromArray(m.array,i*16));
    if(o.material.uniforms.labelCount&&c.array[i*3]===1){
      b.min.y=Math.min(b.min.y,0);b.max.y=Math.max(b.max.y,.86);
    }
    bounds.push(b);
  }
  o.computeBoundingSphere();
  return {o,count:o.count,bounds,material:o.material,sphere:o.boundingSphere.clone(),
    m,c,src:m.array,rgb:c.array,save:m.array.slice(),tints:c.array.slice(),gpu:new Map()};
}
function restore(r){
  const {o,count,m,c,src,rgb,sphere}=r;
  assert(o.count===count&&o.instanceMatrix===m&&o.instanceColor===c);
  assert(m.array===src&&c.array===rgb&&o.material===r.material&&o.boundingSphere.equals(sphere));
}
// Simulate Three's first full buffer creation and subsequent subrange
// uploads. A skipped pass must leave all outstanding changes recoverable.
function upload(r,attr){
  let buffer=r.gpu.get(attr),bytes=0;
  if(!buffer){
    buffer=attr.array.slice();r.gpu.set(attr,buffer);
  }else for(const {start,count} of attr.updateRanges){
    buffer.set(attr.array.subarray(start,start+count),start);
    bytes+=count*attr.array.BYTES_PER_ELEMENT;
  }
  attr.clearUpdateRanges();
  return bytes;
}
function verify(r,f,stats){
  const {o,m,c,count,src,rgb,bounds,gpu}=r;
  assert(o.count<=count&&o.visible&&o.instanceMatrix===m&&o.instanceColor===c);
  if(o.frustumCulled&&!f.intersectsObject(o))return;
  const per=o.geometry.index.count/3;
  stats.before+=count*per;stats.after+=o.count*per;
  stats.requestedBytes+=upload(r,m)+upload(r,c);
  const mm=gpu.get(m),cc=gpu.get(c);
  let slot=0;
  for(let i=0;i<count;i++){
    let kept=slot<o.count;
    for(let j=0;kept&&j<16;j++)kept=m.array[slot*16+j]===src[i*16+j];
    for(let j=0;kept&&j<3;j++)kept=c.array[slot*3+j]===rgb[i*3+j];
    if(!kept){
      assert(!f.intersectsBox(bounds[i]),'visible room instance removed at '+i);
      continue;
    }
    for(let j=0;j<16;j++)assert(mm[slot*16+j]===src[i*16+j],'stale transform');
    for(let j=0;j<3;j++)assert(cc[slot*3+j]===rgb[i*3+j],'stale color or atlas id');
    slot++;
  }
  assert.equal(slot,o.count,'instance order changed');
}
const total=()=>({frames:0,before:0,after:0,requestedBytes:0,maxScratchBytes:0});
// Run the shipped photo and primary-submit functions against the same
// in-memory GPU mirror. Bare renders can otherwise read the restored CPU
// count against a previously compacted GPU prefix, creating duplicate signs.
const view=readFileSync(new URL('view.ts',src),'utf8');
const primary=view.slice(view.indexOf('const renderPrimary='),view.indexOf('s.meter85?.connect'));
const photo=view.slice(view.indexOf('function print()'),view.indexOf('return {draw,zoom,'));
assert.equal(view.match(/r\.render\(world,cam\)/g)?.length,1);
const photoFixture=new Function('env',`
  const {r,cam,canvas,shell107,frustum,drawRoom118,presentAA}=env;
  const world={},w=640,h=360,safe=false,s={prefs:{quality:'high'}};
  ${primary}
  ${photo}
  return {print,submitMain};
`);
let captures=0;
function capture(shell,rows,cam,frustum){
  const canvas={width:640,height:360},sizes=[],probe=total();
  let dpi=1,failed=false,lost=false;
  const r={
    capabilities:{maxTextureSize:4096},getPixelRatio:()=>dpi,
    setDrawingBufferSize(w,h,k){
      assert.equal(w,640);assert.equal(h,360);dpi=k;
      canvas.width=Math.floor(w*dpi);canvas.height=Math.floor(h*dpi);
    },
    getContext:()=>({isContextLost:()=>lost}),
    render(world,camera){
      assert.equal(camera,cam);
      sizes.push(dpi);
      if(!cam.layers.test(shell.layers)){for(const row of rows)restore(row);return;}
      assert(rows.some(row=>row.o.count<row.count),'expected a compact prefix');
      if(failed&&dpi>1)throw Error('capture failed');
      for(const row of rows)verify(row,frustum,probe);
    }
  };
  const presented=[];
  const api=photoFixture({r,cam,canvas,shell107:shell,frustum,drawRoom118,presentAA:()=>presented.push(dpi)});
  api.submitMain();
  const image=api.print();
  assert.notEqual(image,canvas);
  assert(image.width>640&&image.height>360);
  failed=true;assert.equal(api.print(),canvas);
  failed=false;lost=true;assert.equal(api.print(),canvas);
  assert.deepEqual(sizes.map(k=>k>1),[false,true,false,true,false,true,false]);
  assert.deepEqual(presented.map(k=>k>1),[true,false,false,true,false]);
  assert.equal(dpi,1);
  cam.layers.set(1);api.submitMain();cam.layers.set(0);
  api.submitMain();
  for(const row of rows)restore(row);
  captures++;
}
const rooms=total(),sports=total(),timings=[],repeat=Number(process.env.RUNS||0);
for(const item of plan){
  const {mesh,id,level}=item;
  const rows=[mesh,...mesh.children].map(oracle),charged=mesh.userData.roomBytes;
  const stats=level?sports:rooms;
  let needsPhoto=level===1||id==='library';
  const uniforms=mesh.material.uniforms;
  const textures=Object.values(uniforms).map(u=>u.value).filter(v=>v?.isTexture);
  const resources=[mesh.material,...textures,...rows.map(r=>r.o),...mesh.children.map(c=>c.geometry)];
  const released=[];
  for(const x of resources)x.addEventListener('dispose',()=>released.push(x));
  poses(item,(camera,f)=>{
    const prior=stats.requestedBytes;
    let compact=false;
    drawRoom118(mesh,camera,f,()=>{
      for(const r of rows){verify(r,f,stats);if(r.o.count<r.count)compact=true;}
    });
    if(needsPhoto&&compact){
      capture(mesh,rows,camera,f);needsPhoto=false;
    }
    stats.frames++;
    if(stats.frames%32===1){
      const versions=rows.map(({m,c})=>[m.version,c.version]);
      drawRoom118(mesh,camera,f,()=>{});
      assert.deepEqual(rows.map(({m,c})=>[m.version,c.version]),versions);
    }
    assert(stats.requestedBytes>=prior);
    for(const r of rows)restore(r);
  });
  stats.maxScratchBytes=Math.max(stats.maxScratchBytes,mesh.userData.roomBytes-charged);
  if(!level)assert(mesh.userData.roomBytes+mesh.instanceMatrix.array.byteLength*2<6*1024*1024,id);
  // Alternate partial submissions, large jumps, wide and very narrow
  // lenses and steep pitches. CPU arrays and full sort bounds must survive.
  const probe=total();
  for(let i=0;i<16;i++){
    const cam=persp;
    cam.position.set(i%3?10:110,i%2?4:31,20);
    cam.rotation.set(i%2?.24:-1.569,i*1.73,0);
    cam.near=i%3?.036:2;cam.fov=i%2?29:96;cam.aspect=i%4?.2:3;
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    f.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    if(i%3===0)assert.throws(()=>drawRoom118(mesh,cam,f,()=>{throw Error('skipped');}),/skipped/);
    else drawRoom118(mesh,cam,f,()=>{for(const r of rows)verify(r,f,probe);});
    for(const r of rows)restore(r);
  }
  persp.near=.036;
  if(repeat){
    const submit=()=>{};
    for(let i=0;i<repeat;i++)poses(item,(cam,f)=>{
      const t=performance.now();
      drawRoom118(mesh,cam,f,submit);
      timings.push(performance.now()-t);
      for(const {m,c} of rows){m.clearUpdateRanges();c.clearUpdateRanges();}
    });
  }
  // Force an edited source, then an unexpected transform. Neither can use
  // a previous compact GPU prefix to represent the original full layout.
  if(mesh.count>=256){
    mesh.instanceMatrix.needsUpdate=true;
    drawRoom118(mesh,persp,f,()=>{for(const r of rows)restore(r);});
    assert.equal(mesh.userData.roomBytes,charged);
    assert.equal(mesh.instanceMatrix.updateRanges[0].count,mesh.instanceMatrix.array.length);
    mesh.matrixWorld.makeTranslation(1,0,0);
    drawRoom118(mesh,persp,f,()=>{for(const r of rows)restore(r);});
    mesh.matrixWorld.identity();
    drawRoom118(mesh,persp,f,()=>{});
  }
  for(const r of rows){
    restore(r);
    assert.deepEqual(r.src,r.save);assert.deepEqual(r.rgb,r.tints);
  }
  mesh.material.dispose();mesh.dispose();
  assert.equal(new Set(released).size,resources.length);
  assert.equal(released.length,resources.length);
  assert.equal(mesh.userData.roomBytes,charged);
}
assert.equal(rooms.frames,22*192);assert.equal(sports.frames,5*192);
assert.equal(captures,2);
assert(rooms.after<rooms.before&&sports.after<sports.before);
console.log('PASS public rooms and sports shells, reverse views, cutaway, balls, skipped frames, atlas ids and release',{rooms,sports});
if(timings.length){
  timings.sort((a,b)=>a-b);
  console.log({passes:timings.length,medianMs:timings[timings.length>>1],p95Ms:timings[Math.floor(.95*timings.length)]});
}
