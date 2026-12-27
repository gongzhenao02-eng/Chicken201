// Node 24. No browser, display, Git history, Web build or downloaded art.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
const web=new URL('../../../dku-online/',import.meta.url);
const source=new URL('src/native87/ab/',web),abURL=new URL('src/native/ab/',web);
const hooks=registerHooks({resolve(id,ctx,next){
 if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
 if(ctx.parentURL===new URL('appearance.mjs',source).href&&['./floor.mjs','./plan.mjs'].includes(id))
  return next(new URL(id,abURL).href,ctx);
 return next(id,ctx);
}});
const T=await import('three');
const {GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',web));
const {MeshoptDecoder}=await import(new URL('vendor/meshopt_decoder.module.js',web));
const {makeFloor}=await import(new URL('floor.mjs',abURL));
const {mount}=await import(new URL('appearance.mjs',source));
const {installArt118}=await import(new URL('art118.mjs',source));
hooks.deregister();

// Decode the actual shipped, quantized architecture. Only the three embedded
// image decodes are stubbed. Geometry, matrices, UVs and materials are real.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const file=readFileSync(new URL('academic.glb',abURL));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
scene.updateMatrixWorld(true);
const originals=new Map(),names={};
scene.traverse(o=>{
 if(!o.isMesh)return;
 originals.set(o,[o.geometry,o.geometry.index,o.geometry.attributes.position,o.matrixWorld.clone()]);
 names[o.material.name]=o;
});
let canvases=0,labels=[],paints=0;
const ctx=new Proxy({
 drawImage(){assert.fail('the new atlas must draw from vectors only');},
 fillText(label){labels.push(label);},
 fillRect(){paints++;},
 createLinearGradient:()=>({addColorStop(){}})
},{get(obj,id){return obj[id]??(()=>{});}});
globalThis.document={createElement(tag){
 assert.equal(tag,'canvas');canvases++;
 return {getContext:type=>{assert.equal(type,'2d');return ctx;}};
}};
assert.equal(installArt118(new T.Group(),{value:0}),undefined);
assert.equal(canvases,0);

const world=new T.Scene(),cam=new T.PerspectiveCamera(64,16/9,.038,300);
cam.position.set(-7.65,1.6,2.4);cam.lookAt(1,4.1,-6.9);cam.updateMatrixWorld(true);
const field=makeFloor(),ab={field,here:()=>field.point(-7.65,-2.4,0),xy:(x,y)=>({x,y}),active:()=>true};
const state={prefs:{quality:'high'},ab};
globalThis.window={matchMedia:()=>({matches:false})};
T.TextureLoader.prototype.loadAsync=async()=>null;
let target=null,compiles=0,mirrors=0,fail=false;
const renderer={
 extensions:{has:key=>key==='KHR_parallel_shader_compile'},
 compileAsync:async root=>{
  assert.equal(root,scene);
  assert.equal(root.children.at(-1).material.map.isCanvasTexture,true);
  compiles++;
 },
 getRenderTarget:()=>target,setRenderTarget:value=>{target=value;},
 render(root,mirror){
  assert.notEqual(cam,mirror);assert.ok(target?.isWebGLRenderTarget);
  assert.equal(root,scene);assert.equal(mesh.visible,true);
  for(const k of ['Lit.Terrazzo','Lit.Slab','Glass'])assert.equal(names[k].visible,false);
  mirrors++;
  if(fail)throw Error('test context interruption');
 }
};
const indoor=await mount(world,{loadAsync:async()=>({scene})},state,renderer,cam,ab,{});
assert.equal(compiles,2);assert.equal(canvases,1);
assert.ok(paints>100&&labels.includes('Canal studies')&&labels.includes('Crosscurrents'));
assert.equal(scene.visible,false);
const added=[];scene.traverse(o=>{if(o.isMesh&&!originals.has(o))added.push(o);});
assert.equal(added.length,1);
const mesh=added[0],g=mesh.geometry;
const mat=mesh.material,map=mat.map;
assert.equal(mat.transparent,false);assert.equal(mat.depthWrite,true);assert.equal(mat.side,T.FrontSide);
assert.equal(g.groups.length,0);
assert.equal(mesh.matrixAutoUpdate,false);
assert.equal(map.colorSpace,T.SRGBColorSpace);
assert.deepEqual([map.image.width,map.image.height],[1024,768]);
const bytes=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index.array.byteLength);
assert.ok(bytes<48*1024&&g.index.count/3<=640&&g.attributes.position.count<1300);

// Every attached study, painting and label must face the room and be just
// in front of existing plaster. Every LED corner must see the backing through
// the real aperture. This catches trim intrusions and coordinate reversals.
const {surface118:surface,position,uv}=g.attributes;
const point=i=>new T.Vector3().fromBufferAttribute(position,i);
const ray=new T.Raycaster(),counts=[0,0,0,0];
const wood=['Honey','Amber','Oak','Backing'].map(k=>names[k]);
let probes=0;
for(let i=0;i<position.count;i+=4){
 const kind=surface.getX(i);
 counts[kind]++;
 const a=point(i),b=point(i+1),c=point(i+2),d=point(i+3);
 const n=new T.Triangle(a,b,c).getNormal(new T.Vector3());
 for(let j=i;j<i+4;j++){
  assert.equal(surface.getX(j),kind);
  assert.ok(uv.getX(j)>0&&uv.getX(j)<1&&uv.getY(j)>0&&uv.getY(j)<1);
 }
 assert.ok(n.length()>.99);
 if(!kind)continue;
 const centre=a.clone().lerp(c,.5);
 if(kind===3){
  assert.ok(n.z>.999);
  for(const p of [a,b,c,d,centre]){
   ray.set(p.clone().addScaledVector(n,.045),n.clone().negate());
   const [hit]=ray.intersectObjects(wood,false);
   assert.equal(hit?.object?.material?.name,'Backing',p.toArray().join(' '));
   assert.ok(hit.distance>.045&&hit.distance<.1);probes++;
  }
 }else{
  if(a.x<0)assert.ok(n.x<-.999);else assert.ok(n.z<-.999);
  ray.set(centre,n.clone().negate());
  const [hit]=ray.intersectObject(names['Lit.Wall'],false);
  assert.ok(hit?.distance>.006&&hit.distance<.051,centre.toArray().join(' '));
 }
}
assert.deepEqual(counts.slice(1),[12,9,62]);
assert.equal(probes,310);
function program(o){
 const s={vertexShader:T.ShaderLib.basic.vertexShader,fragmentShader:T.ShaderLib.basic.fragmentShader,uniforms:{}};
 o.material.onBeforeCompile(s);return s;
}
const art=program(mesh);
assert.match(art.vertexShader,/attribute float surface118/);
assert.match(art.fragmentShader,/abFinish118/);
assert.match(program(names.Shadow).fragmentShader,/abP.y>15.18/);
assert.match(program(names.Backing).fragmentShader,/beam118/);
assert.match(program(names['Lit.Rug']).fragmentShader,/fibre118/);
assert.match(program(names.Graphics).vertexShader,/vMapUv\.x=\.1\*/);
// Look directly at the front and back of the three floor markers. The
// corrected reading direction must increase from screen left to right.
const signs=names.Graphics,signMap=signs.material.map;
signMap.updateMatrix();
for(const y of [1.73,6.75,11.99]){
 for(const side of [-1,1]){
  const [l,r]=[-.19,.19].map(x=>{
   ray.set(new T.Vector3(x*side,y,7+side*.24),new T.Vector3(0,0,-side));
   const [h]=ray.intersectObject(signs,false);
   const u=signMap.transformUv(h.uv.clone()).x;
   assert.equal(Math.sign(h.face.normal.z),side);
   return h.face.normal.z>.9?.1*(2*Math.floor(u*10)+1)-u:u;
  });
  assert.ok(r>l&&Math.floor(l*10)===Math.floor(r*10));
 }
}
for(const tag of ['Lit.Terrazzo','Lit.Slab']){
 const o=names[tag],{geometry:geo}=o,s=program(o);
 let smoothTop=0;
 for(let i=0;i<geo.index.count;i+=3){
  const ids=[i,i+1,i+2].map(q=>geo.index.getX(q));
  const v=ids.map(j=>new T.Vector3().fromBufferAttribute(geo.attributes.position,j));
  const normal=new T.Triangle(...v).getNormal(new T.Vector3());
  if(normal.y>.999&&ids.every(j=>geo.attributes.normal.getY(j)<.8))smoothTop++;
 }
 assert.ok(smoothTop>0,'test must cover the rounded box normals in '+tag);
 assert.match(s.fragmentShader,/normalize\(cross\(dFdx\(abP\),dFdy\(abP\)\)\)/);
 assert.match(s.fragmentShader,/abPlane118.y>\.94&&abAmount>0/);
 assert.equal(s.uniforms.abNight,art.uniforms.abNight);
}
const imageVersion=map.version;
for(const [mode,level,seasonal] of [['neutral',0,false],['gold',.37,true],['night',1,false]]){
 field.eventOn=seasonal;indoor.update(true,mode);
 assert.equal(art.uniforms.abNight.value,level);
 assert.equal(mesh.visible,true);assert.equal(names['Event.Pine'].visible,seasonal);
 assert.equal(map.version,imageVersion);assert.equal(canvases,1);
}
indoor.reflect(cam,1,.016);assert.equal(mirrors,1);
indoor.reflect(cam,2,.016);assert.equal(mirrors,1,'static reflection is reused');
fail=true;cam.position.x+=.15;
assert.throws(()=>indoor.reflect(cam,3,.016),/test context interruption/);
assert.equal(target,null);
assert.ok(names.Glass.visible&&names['Lit.Terrazzo'].visible&&names['Lit.Slab'].visible);
state.prefs.quality='mobile';indoor.reflect(cam,4,.016);assert.equal(mirrors,2);
let picked=false;
const hit=indoor.pick({intersectObjects(list,recursive){
 assert.equal(recursive,false);assert.ok(!list.includes(mesh));picked=true;
 return [{object:names['Lit.Terrazzo'],face:{normal:{y:1}},point:new T.Vector3(-7.65,0,2.4)}];
}});
assert.ok(picked);assert.equal(hit.abLevel,0);
indoor.update(false,'neutral');assert.equal(scene.visible,false);
let disposed=0;
for(const o of [map,g,mat])o.addEventListener('dispose',()=>disposed++);
indoor.dispose();indoor.dispose();
assert.equal(disposed,3);assert.equal(mesh.parent,null);
assert.equal(map.image.width,1);
for(const [o,[geo,index,pos,matrix]] of originals){
 assert.equal(o.geometry,geo);assert.equal(o.geometry.index,index);
 assert.equal(o.geometry.attributes.position,pos);assert.ok(o.matrixWorld.equals(matrix));
}
console.log('PASS AB original meshes',originals.size,'draws added per pass',added.length,
 'triangles',g.index.count/3,'geometry bytes',bytes,'slat probes',probes,
 'two mirror paths, season, time of day, picking, disposal');
