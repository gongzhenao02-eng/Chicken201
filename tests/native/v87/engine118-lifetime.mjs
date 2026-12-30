import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const root=new URL('../../../dku-online/',import.meta.url),src=new URL('src/native87/',root);
registerHooks({resolve(id,ctx,next){
 if(id==='three')return next(new URL('vendor/three.module.js',root).href,ctx);
 if(id==='./public-assets.mjs')return next('data:text/javascript,export const art=x=>x,mapTexture=(l,k)=>globalThis.readMap(k);',ctx);
 if(ctx.parentURL===new URL('ab/appearance.mjs',src).href&&['./floor.mjs','./plan.mjs'].includes(id))
  return next(new URL(id,new URL('src/native/ab/',root)).href,ctx);
 return next(id,ctx);
}});
const {mount}=await import(new URL('ab/appearance.mjs',src));
const T=await import('three');
const {fieldHouse}=await import(new URL('arena111.mjs',src));
const {publicInterior}=await import(new URL('hallways107.mjs',src));
const {Motion}=await import(new URL('native/motion.mjs',root));
const read=id=>readFileSync(new URL('native/pack/'+id,root));
const data=JSON.parse(read('campus.json'));
const ctx=new Proxy({},{get(){return ()=>ctx;}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext:()=>ctx};}};
const cube=new T.BoxGeometry(),raw=read('sports-complex.stand'),campus=read('campus.stand');
const j={lang:'zh',progress:[]};

const {setGlass122}=await import(new URL('windows122.mjs',src));
const {drawRoom118}=await import(new URL('room118.mjs',src));
const source=readFileSync(new URL('view.ts',src),'utf8');
const begin=source.indexOf('const recentRooms=new Map()'),end=source.indexOf('const aim=new T.Vector3(),focus=',begin);
assert(begin>0&&end>begin);const body=source.slice(begin,end);
const s=new Motion(data,{campus,'sports-complex':raw,library:read('library.stand')});
s.field111={level:1,raw,revision:0,active:()=>s.scene==='sports-complex'};
const cam=new T.PerspectiveCamera(),lens=new T.Frustum().setFromProjectionMatrix(cam.projectionMatrix);
// Exercise the actual view cache with the shipped stands, including the
// full-size sports layouts and the camera-specific draw buffers.
for(const guides of [null,{}]){
 const furniture=new T.Group(),layouts=[{},{}],m=new T.Matrix4(),made={};
 let live=0,released=0,maxBytes=0,maxPixels=0,freedTextures=0;
 const kit={T,cube,m,s,j,drawRoom118,setGlass122,cam,lens,furniture,guides,fieldHouse,publicInterior,finishes:{furnishing:()=>new T.MeshBasicMaterial()}};
 const create=new Function('env','const {T,cube,m,s,j,drawRoom118,setGlass122,cam,lens,furniture,guides,fieldHouse,publicInterior,finishes}=env;'+body+';return {show(layout){furnish(layout,s.scene!=="campus");if(shell107)drawRoom118(shell107,cam,lens,()=>{});return recentBytes;},release};');
 const runner=create(kit),seen=new Set(),textures=new Set(),first=new Map();
 const trip=['library','campus',1,3,1,'campus'];
 for(const next of [...trip,...trip,...trip,'library']){
   s.scene=typeof next==='number'?'sports-complex':next;
   if(s.field111.active())s.field111.level=next;
   const prev=furniture.children.find(p=>p.userData.vista122)?.material?.uniforms;
   if(prev?.glass122)prev.glass122.value={name:'Test window'};
   const bytes=runner.show(s.field111.active()?layouts[next===1?0:1]:s.data.scenes[s.scene].boxes);
   if(prev?.glass122)assert.equal(prev.glass122.value,null,'cached room released the borrowed view');
   maxBytes=Math.max(bytes,maxBytes);
   const head=furniture.children[0];
   if(!seen.has(head))made[s.scene]=(made[s.scene]||0)+1;
   if(s.field111.active()){
     const expected=guides&&next===1?['court:volley','court:hoops']:[];
     assert.deepEqual(head.userData.residents.map(r=>r.key),expected);
     let pixels=0;
     for(const key of ['panels','paint','shade']){
       const tex=head.material.uniforms[key].value;
       assert.ok(tex.isCanvasTexture&&tex.image.width>1&&tex.image.height>1);
       assert.ok(!textures.has(tex));textures.add(tex);
       pixels+=tex.image.width*tex.image.height;
       tex.addEventListener('dispose',()=>freedTextures++);
     }
     maxPixels=Math.max(maxPixels,pixels);
   }else{
     if(first.has(s.scene))assert.equal(head,first.get(s.scene));
     first.set(s.scene,head);
   }
   for(const part of furniture.children)if(!seen.has(part)){
     live++;seen.add(part);
     part.addEventListener('dispose',()=>released++);
   }
 }
 runner.release();
 assert.equal(live,released);
 assert.deepEqual(made,{library:1,campus:1,'sports-complex':9});
 assert.ok(maxBytes>0&&maxBytes<=6*1024*1024);
 assert.equal(textures.size,27);assert.equal(freedTextures,27);
 for(const {image} of textures)assert.deepEqual([image.width,image.height],[1,1]);
 console.log('PASS layout reuse and disposal',{made,maxBytes,live,released,freedTextures,maxPixels});
}

// Abort before or between either asset, at either shader compile, and after
// success. Promise controls model loaders that cannot cancel their transport.
globalThis.window={matchMedia:()=>({matches:false})};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const loadTexture=T.TextureLoader.prototype.loadAsync;
async function exercise(stop){
 const lifetime=new AbortController(),world=new T.Scene(),group=new T.Group();
 const glb=Promise.withResolvers(),jpg=Promise.withResolvers(),pause=Promise.withResolvers();
 const disposed={geometry:0,map:0,grounds:0,image:0};
 const geo=new T.BoxGeometry(),map=new T.Texture({close(){disposed.image++;}}),grounds=new T.Texture();
 for(const [key,res] of Object.entries({geometry:geo,map,grounds}))
  res.addEventListener('dispose',()=>disposed[key]++);
 for(let i=0;i<2;i++)group.add(new T.Mesh(geo,new T.MeshBasicMaterial({name:'Graphics',map})));
 const ab={active:()=>true,field:{eventOn:true},ready:false},state={prefs:{quality:'high'}};
 const main={},mirror={};
 let current=main,compiles=0,loads=0;
 const renderer={
  extensions:{has:()=>true},getRenderTarget:()=>current,setRenderTarget:t=>current=t,
  async compileAsync(){
   compiles++;assert.equal(current,compiles===1?main:mirror);
   if(stop==='fail'&&compiles===2)throw Error('compile failure');
   if(stop===compiles)return pause.promise;
  }
 };
 T.TextureLoader.prototype.loadAsync=()=>{loads++;return jpg.promise;};
 const loader={loadAsync(){loads++;return glb.promise;}};
 if(stop==='pre')lifetime.abort();
 const job=mount(world,loader,state,renderer,cam,ab,mirror,null,null,lifetime.signal);
 if(stop==='pre'){assert.equal(await job,null);assert.equal(loads,0);return;}
 assert.equal(loads,2);
 if(stop!=='transport'&&stop!=='photo')glb.resolve({scene:group});
 if(stop!=='transport'&&stop!=='building')jpg.resolve(grounds);
 if(stop==='fail')await assert.rejects(job,/compile failure/);
 else if(stop==='ready'){
  const indoor=await job;
  assert.equal(compiles,2);assert.ok(ab.ready);assert.equal(group.parent,world);
  indoor.update(true,'night');assert.ok(group.visible);
  lifetime.abort();indoor.dispose();indoor.update(true,'night');
 }else{
  await tick();
  assert.equal(compiles,typeof stop==='number'?stop:0);
  assert.equal(current,main);
  lifetime.abort();assert.equal(await job,null);
 }
 glb.resolve({scene:group});jpg.resolve(grounds);pause.resolve();
 await tick();lifetime.abort();
 assert.equal(ab.ready,false);assert.equal(group.parent,null);assert.equal(group.visible,false);
 assert.equal(current,main);assert.equal(world.children.length,0);
 assert.deepEqual(disposed,{geometry:1,map:1,grounds:1,image:1});
 if(typeof stop==='number')assert.equal(compiles,stop);
}
try{
 for(const step of ['pre','transport','photo','building',1,2,'fail','ready'])await exercise(step);
}finally{T.TextureLoader.prototype.loadAsync=loadTexture;}
console.log('PASS AB lifetime across transport, both compiles, error and completion');
// Three r180 discards renderer.properties synchronously in dispose(). Its
// built-in polling timer has no cancellation hook. Model that exact API
// and force an abort on either of the two pending 10 ms polls.
assert.equal(T.REVISION,'180','Revalidate asynchronous compilation before changing Three');
const schedule=globalThis.setTimeout,cancel=globalThis.clearTimeout;
async function pollCompile(stop){
 const lifetime=new AbortController(),world=new T.Scene(),scene=new T.Group();
 const main={},mirror={},ab={},timers=new Set(),fast={},slow={};
 const loader={loadAsync:async()=>({scene})};
 let current=main,passes=0,fastQueries=0,slowQueries=0;
 const renderer={
  extensions:{has:()=>true},getRenderTarget:()=>current,setRenderTarget:t=>current=t,
  compile(object,camera,target){
   assert.equal(object,scene);assert.equal(camera,cam);passes++;
   assert.equal(current,passes===1?main:mirror);
   assert.equal(target,passes===1?world:undefined);
   return new Set([fast,slow]);
  },
  properties:{get(material){
   assert.ok(!lifetime.signal.aborted);
   return {currentProgram:{isReady(){
    if(material===fast){fastQueries++;return true;}
    ++slowQueries;return slowQueries%2===0;
   }}};
  }}
 };
 globalThis.setTimeout=(fn,ms)=>{assert.equal(ms,10);timers.add(fn);return fn;};
 globalThis.clearTimeout=fn=>timers.delete(fn);
 T.TextureLoader.prototype.loadAsync=async()=>null;
 const job=mount(world,loader,{prefs:{quality:'high'}},renderer,cam,ab,mirror,null,null,lifetime.signal);
 for(let pass=1;pass<=2;pass++){
  await tick();assert.equal(timers.size,1);assert.equal(passes,pass);assert.equal(current,main);
  const [timer]=timers;
  if(pass===stop){
   lifetime.abort();assert.equal(timers.size,0);assert.equal(await job,null);
   assert.equal(scene.parent,null);assert.ok(!ab.ready);
   timer();assert.equal(timers.size,0);
   assert.equal(slowQueries,pass*2-1);return;
  }
  timers.delete(timer);timer();
 }
 const indoor=await job;
 assert.equal(timers.size,0);assert.equal(fastQueries,2);assert.equal(slowQueries,4);
 assert.equal(passes,2);assert.ok(ab.ready);indoor.dispose();
}
try{for(const stage of [1,2,0])await pollCompile(stage);}
finally{
 globalThis.setTimeout=schedule;globalThis.clearTimeout=cancel;
 T.TextureLoader.prototype.loadAsync=loadTexture;
}
console.log('PASS Three r180 compile readiness, target restoration and timer cancellation');

// Whole-scene warmup can outlive individual materials, unlike the
// dedicated AB warmup above. Test both KHR paths and concurrent jobs.
{
 const {guardWarmup122}=await import(new URL('warm105.mjs',src));
 const timers=new Set(),cam={};
 const run=fn=>{timers.delete(fn);fn();};
 const pump=()=>{for(const fn of [...timers])run(fn);};
 globalThis.setTimeout=(fn,ms)=>{assert.equal(ms,10);timers.add(fn);return fn;};
 globalThis.clearTimeout=fn=>timers.delete(fn);
 try{
  for(const parallel of [true,false]){
   const life=new AbortController(),alive=new Map();
   const ready={},retired={},waiting={},broken={};
   let polls=0,compiled=0,lost=false;
   const r={
    compile(scene,camera,target){
     assert.equal(camera,cam);assert.equal(target,scene.target);
     compiled++;return new Set(scene.materials);
    },
    properties:{has:m=>alive.has(m),get:m=>{assert(alive.has(m),'disposed GL entry recreated');return alive.get(m);}},
    extensions:{get:k=>{assert.equal(k,'KHR_parallel_shader_compile');return parallel?{}:null;}},
    getContext:()=>({isContextLost:()=>lost})
   };
   alive.set(ready,{currentProgram:{isReady:()=>true}});
   alive.set(retired,{currentProgram:{isReady:()=>false}});
   alive.set(waiting,{currentProgram:{isReady:()=>++polls>=3}});
   alive.set(broken,{currentProgram:{isReady:()=>{throw Error('link failure');}}});
   guardWarmup122(r,life.signal);
   const s={target:{},materials:[ready,retired,waiting]};
   let finished=false;
   const pending=r.compileAsync(s,cam,s.target).then(v=>{finished=true;return v;});
   assert.equal(polls,parallel?1:0);assert.equal(timers.size,1);
   if(!parallel)pump();
   alive.delete(retired);pump();await Promise.resolve();
   assert(!finished);assert.equal(timers.size,1);
   pump();assert.equal(await pending,s);assert.equal(polls,3);assert.equal(timers.size,0);
   const exception=r.compileAsync({target:null,materials:[broken]},cam);
   pump();await assert.rejects(exception,/link failure/);
   assert.equal(timers.size,0);
   polls=0;const interrupted=r.compileAsync(s,cam,s.target);lost=true;
   pump();assert.equal(await interrupted,s);assert.equal(timers.size,0);
   lost=false;polls=0;
   const many=[r.compileAsync(s,cam,s.target),r.compileAsync(s,cam,s.target)];
   const left=[...timers];assert.equal(left.length,2);
   life.abort();assert.equal(timers.size,0);
   alive.clear();
   for(const fn of left)fn();
   assert.deepEqual(await Promise.all(many),[s,s]);
   assert.equal(await r.compileAsync(s,cam,s.target),s);
   assert.equal(compiled,5);assert.equal(timers.size,0);
  }
 }finally{globalThis.setTimeout=schedule;globalThis.clearTimeout=cancel;}
 console.log('PASS view warmup, material removal, pending links, KHR fallback, context loss, error and cancellation');
}

// The guide at CCTE leaves the resident set between the gate and the
// first window turn. Keep the same skinned program alive for the next
// appearance, with neither a live actor nor any real scene textures.
{
 const {warmShared}=await import(new URL('warm105.mjs',src));
 const world=new T.Scene();
 for(const early of [false,true]){
  let set,finish,reflections=0;
  const r={
   extensions:{has:k=>k==='KHR_parallel_shader_compile'},
   properties:{get:()=>({currentProgram:{isReady:()=>true,getUniforms(){reflections++;}}})},
   getContext:()=>({isContextLost:()=>false}),
   compileAsync(group,camera,target){
    assert.equal(camera,cam);assert.equal(target,world);
    set=group;return new Promise(done=>{finish=done;});
   }
  };
  assert.equal(warmShared({...r,extensions:{has:()=>false}},cam,world,null,{}),undefined);
  assert.equal(warmShared(r,cam,world,null,null),undefined);
  assert.equal(set,undefined);
  const release=warmShared(r,cam,world,null,{});
  assert.equal(set.parent,null);assert.equal(world.children.length,0);
  const skins=set.children.filter(o=>o.isSkinnedMesh);
  const plain=set.children.filter(o=>!o.isSkinnedMesh&&o.material.isMeshToonMaterial);
  const props=set.children.filter(o=>o.material.isMeshLambertMaterial);
  assert.deepEqual([skins.length,plain.length,props.length],[2,1,1]);
  assert.equal(plain[0].material.alphaHash,false);
  assert.equal(props[0].material.vertexColors,true);
  assert.deepEqual(skins.map(o=>o.geometry.morphAttributes.position?.length||0).sort(),[0,2]);
  for(const {material:m} of skins)assert(m.isMeshToonMaterial&&m.alphaHash&&m.map&&m.gradientMap);
  const counts=new Map();
  for(const {material:m,geometry:g} of set.children){
   for(const o of [m,g,m.map,m.gradientMap]){
    if(!o||counts.has(o))continue;
    counts.set(o,0);o.addEventListener('dispose',()=>counts.set(o,counts.get(o)+1));
   }
  }
  assert.equal(counts.size,8);
  if(early)release();
  finish();await new Promise(done=>setImmediate(done));
  assert.equal(reflections,early?0:4);
  if(!early)for(const count of counts.values())assert.equal(count,0);
  release();release();await new Promise(done=>setImmediate(done));
  for(const count of counts.values())assert.equal(count,1);
 }
 console.log('PASS persistent guide variants, prop, no KHR and release on either side of linking');
}

// The 9 shared residence interiors have 33 active exterior thresholds.
// Prepare exactly their instanced variant, without any room data or atlas.
{
 const {lobbyApproach122}=await import(new URL('hallways107.mjs',src));
 const ids=['residence-hall','faculty-residence-quad-west','faculty-residence-quad-north',
   ...['i','ii'].map(i=>'employee-center-courtyard-'+i),
   ...['i','ii','iii','iv'].map(i=>'undergraduate-student-residence-courtyard-'+i)];
 const entries=data.doors.filter(d=>d.active&&ids.includes(d.scene));
 assert.equal(entries.length,33);assert.equal(new Set(entries.map(d=>d.scene)).size,ids.length);
 const grids={campus};
 let prototype;
 for(const {scene,outside:{x,y}} of entries){
  const state={data,scene:'campus',prefs:{quality:'dynamic'},x:-5000,y:-5000};
  let count=0,released=0;
  const gate=lobbyApproach122(state,create=>{
   count++;prototype??=create(T);return ()=>released++;
  });
  gate.update();
  state.x=Infinity;gate.update();
  Object.assign(state,{x,y,scene});gate.update();
  state.scene='campus';state.prefs.quality='mobile';gate.update();
  state.prefs.quality='low';document.hidden=true;gate.update();delete document.hidden;
  assert.equal(count,0);
  gate.update();state.y+=data.meterScale*4;gate.update();
  assert.equal(count,1);assert.equal(released,0);
  gate.dispose();gate.dispose();gate.update();
  assert.equal(count,1);assert.equal(released,1);
  grids[scene]??=read(scene+'.stand');
 }
 const motion=new Motion(data,grids);
 assert.deepEqual(prototype.uniforms,{});
 for(const id of ids){
  motion.scene=id;
  const shell=publicInterior(T,cube,motion,id,j);
  assert(shell.isInstancedMesh&&shell.instanceColor);
  const mat=shell.material;
  assert.deepEqual(mat.defines,prototype.defines,id);
  assert.equal(mat.vertexShader,prototype.vertexShader);
  assert.equal(mat.fragmentShader,prototype.fragmentShader);
  shell.dispose();mat.dispose();
 }
 prototype.dispose();
 console.log('PASS 33 lobby approaches, 9 production shader matches, visibility, mobile and cleanup');
}
