// Node 24.2+, from repository root. No WebGL, assets or built site required.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
const web=new URL('../../../dku-online/',import.meta.url);
const old=process.argv.includes('--compare')&&process.argv[process.argv.indexOf('--compare')+1];
if(old!==false)assert.match(old,/^[0-9a-f]{7,40}$/);
const hooks=registerHooks({resolve(id,ctx,next){
 if(ctx.parentURL?.endsWith('?v117')&&id.startsWith('./'))return next(id+'?v117',ctx);
 return next(id==='three'?new URL('vendor/three.module.js',web).href:id,ctx);
},load(url,ctx,next){
 if(!url.endsWith('?v117'))return next(url,ctx);
 const key=old+':dku-online/src/native87/'+new URL(url).pathname.split('/').pop();
 return {format:'module',shortCircuit:true,source:execFileSync('git',['show',key],{encoding:'utf8'})};
}});
const T=await import('three');
const {rooms101}=await import(new URL('src/native87/rooms101.mjs',web));
// Run the actual plan initialization. It upgrades blocks to physical
// contacts before any builder runs, as in a browser launched from campus.
const {plans}=await import(new URL('src/native87/plans102.mjs',web));
const prior=old&&(await import(new URL('src/native87/rooms101.mjs?v117',web))).rooms101;
if(old){
 const loaded=await import(new URL('src/native87/plans102.mjs?v117',web));
 // Four arrival bearings now aim through the free vestibule. Pin both
 // the original and the new angles, retaining exact equality on all other
 // plan fields (including arrival coordinates, exits, contacts and art).
 const reference=JSON.parse(JSON.stringify(loaded.plans));
 for(const [id,from,to] of [['B',-.26,-.12],['D',.23,-.19],['E',.78,.12],['H',-.38,-.14]]){
   assert.equal(reference[id].spawn[2],from,id+' reference bearing');
   assert.equal(plans[id].spawn[2],to,id+' return bearing');
   reference[id].spawn[2]=to;
 }
 assert.deepEqual(JSON.parse(JSON.stringify(plans)),reference);
}
hooks.deregister();
const ctx=new Proxy({},{get(){return ()=>ctx;}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext:()=>ctx};}};
const letters='ABCDEGH';
const expected=[3395,1289,1777,1735,1236,1138,1141];
// The two stand-ins can now be hidden independently. Concatenate their
// original instances and the room batches in authored order for comparison.
function batches(meshes){
 const groups=new Map();
 for(const m of meshes){
   const key=JSON.stringify([m.geometry.type,m.geometry.parameters]);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(m);
 }
 return Array.from(groups.values(),list=>{
   const count=list.reduce((n,m)=>n+m.count,0);
   function join(field,size){
     const array=new Float32Array(count*size);
     let i=0;
     for(const m of list){array.set(m[field].array.subarray(0,m.count*size),i);i+=m.count*size;}
     return {array};
   }
   return {geometry:list[0].geometry,count,instanceMatrix:join('instanceMatrix',16),instanceColor:join('instanceColor',3)};
 });
}
// Check representative optical anchors. Channels 1, 2, 3 are warm light,
// cool light, and daylight. A and E share a timber finish, not a light map.
const anchors={
 A:[[4.213,12.58,1],[5.9,11.7,3]],B:[[.83,12.3,2]],
 C:[[1.28,5.15,1],[0,20.7,2],[11.42,5.03,3]],
 D:[[-7.722,4.088,1],[9.94,10,3]],E:[[-2.7,8,1],[-11,10,3]],
 G:[[-6.8,5.5,1],[4.8,6.3,2]],H:[[0,6.6,1],[9.05,19.34,3]]
};
let shots=0,contacts=0,highBytes=0,mobileBytes=0;
for(const quality of ['high','mobile']){
 for(const [i,id] of [...letters].entries()){
   const world=new T.Scene(),plan=plans[id],before=JSON.stringify(plan);
   let found=false;
   const s={prefs:{quality},dorm:{secrets:{lit:letter=>found&&id===letter}}};
   const j={lang:'zh'},room=rooms101(world,s,j);
   room.update(id,.05);
   const group=world.children[0],meshes=group.children.filter(o=>o.isInstancedMesh);
   if(prior){
     const scene=new T.Scene(),other=prior(scene,s,j);other.update(id,.05);
     const baseline=batches(scene.children[0].children.filter(o=>o.isInstancedMesh));
     const current=batches(meshes);
     assert.equal(baseline.length,current.length);
     let triangles=0,lost=0;
     for(const [k,m] of current.entries()){
       const a=baseline[k],type=m.geometry.type;
       assert.equal(type,a.geometry.type);
       assert.deepEqual(m.geometry.parameters,a.geometry.parameters);
       const diff=a.count-m.count;
       const geom=m.geometry.parameters;
       const planter=!process.argv.includes('--same-layout')&&id==='B'&&(type!=='CylinderGeometry'||geom.radiusTop===.5&&!geom.openEnded);
       assert.equal(diff,planter?({CylinderGeometry:19,TorusGeometry:19,IcosahedronGeometry:171}[type]??0):0);
       if(!diff){
         assert.deepEqual(a.instanceMatrix.array,m.instanceMatrix.array);
         assert.deepEqual(a.instanceColor.array,m.instanceColor.array);
       }
       lost+=diff;
       triangles+=diff*(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
     }
     if(lost)console.log(id,quality,'removed stray instances',lost,'triangles',triangles);
     other.dispose();
   }
   assert.equal(meshes.reduce((n,m)=>n+m.count,0),expected[i]);
   if(id==='B'){
     assert.equal(plan.blocks,plan.contacts);
     const kelp=[],matrix=new T.Matrix4();
     for(const rings of meshes.filter(m=>m.geometry.type==='TorusGeometry'))for(let k=0;k<rings.count;k++){
       rings.getMatrixAt(k,matrix);
       const e=matrix.elements;
       if(Math.abs(e[13]-.822)<.001)kelp.push([e[12],-e[14],e[0]].map(v=>+v.toFixed(3)));
     }
     assert.deepEqual(kelp,[[-8.8,7.86,.78],[8.92,15.94,.81],[4.48,21.05,.72],[-4.98,20.78,.64]]);
   }
   const materials=new Set(meshes.map(m=>m.material));
   assert.equal(materials.size,1);
   const shader=meshes[0].material;
   assert.match(shader.vertexShader,/hallDeck=slab118/);
   assert.match(shader.fragmentShader,/hallFinish118/);
   const u=shader.uniforms,map=u.roomLightMap.value,scale=u.roomLightScale.value;
   assert.equal(map.isDataTexture,true);assert.equal(map.premultiplyAlpha,false);
   assert.equal(map.colorSpace,T.NoColorSpace);assert.equal(map.format,T.RGBAFormat);
   assert.equal(map.generateMipmaps,false);assert.equal(map.minFilter,T.LinearFilter);
   assert.equal(map.magFilter,T.LinearFilter);
   const {width,height,data}=map.image,version=map.version;
   assert.equal(data.byteLength,width*height*4);
   if(quality==='high')highBytes=Math.max(highBytes,data.byteLength);
   else mobileBytes=Math.max(mobileBytes,data.byteLength);
   function sample(x,z,k){
     const a=Math.floor((.5+x*scale.x)*width),b=Math.floor((.5+z)*scale.y*height);
     assert.ok(a>=0&&a<width&&b>=0&&b<height,id+' out of bounds at '+[x,z]);
     return data[(a+width*b)*4+k];
   }
   for(const [x,z] of plan.contacts){
     assert.ok(sample(x,z,0)>=102,id+' shadow at '+[x,z]);contacts++;
   }
   for(const [x,z,k] of anchors[id])assert.ok(sample(x,z,k)>152,id+' light at '+[x,z,k]);
   for(const [name,[x,z]] of Object.entries({...plan.points,exit:plan.exit})){
     if(name==='talk'||name==='guest')assert.ok(sample(x,z,0)>230);
     const probe=new T.Raycaster(new T.Vector3(x,20,-z),new T.Vector3(0,-1,0));
     assert.equal(room.pick(probe),name,id+' '+name);shots++;
   }
   assert.deepEqual(u.roomDoor.value.toArray(),[plan.exit[0],plan.exit[1],id==='C'?1.53:0]);
   let disposed=0;
   map.addEventListener('dispose',()=>disposed++);
   j.quiet=true;found=true;
   for(let k=0;k<60;k++)room.update(id,.05,true);
   assert.equal(u.t.value,.05);assert.equal(u.sealed.value,1);assert.equal(u.unlocked.value,1);
   assert.equal(map.version,version);assert.equal(u.roomLightMap.value,map);
   room.update('');assert.equal(room.pick(null),null);
   assert.equal(disposed,quality==='mobile'?1:0);
   if(quality==='high'){
     room.update(id);assert.equal(world.children[0],group);
     assert.equal(map.version,version);assert.equal(u.t.value,0);
   }
   room.dispose();room.dispose();assert.equal(disposed,1);
   assert.equal(JSON.stringify(plan),before);
 }
}
assert.ok(highBytes<=248000&&mobileBytes<=140000);
console.log('PASS 7 rooms × 2 qualities,',contacts,'contacts,',shots,'picks, instance counts, light anchors, reuse and disposal. Peak bytes per map',{highBytes,mobileBytes});
