// Node 24.2+. Parse the actual models and animation bank without WebGL.
// Only network, screen projection UI and raster texture decode are stubbed.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {setTimeout as wait} from 'node:timers/promises';
const web=new URL('../../../dku-online/',import.meta.url);
const actors=new URL('src/native/npc-director/',web);
const read=name=>readFile(new URL('assets/'+name,actors));
registerHooks({resolve(id,context,next){
 if(id==='three')return next(new URL('vendor/three.module.js',web).href,context);
 if(id.includes('/vendor/'))return next(new URL('vendor/'+id.split('/vendor/').at(-1),web).href,context);
 return next(id,context);
}});
globalThis.self=globalThis;
globalThis.document={getElementById:()=>({classList:{toggle(){}},style:{}})};
globalThis.matchMedia=()=>({matches:false});
let previews=0,closed=0,walking=!!process.env.DKU_TEST_WALK118;
globalThis.createImageBitmap=async(source,opts)=>{
 if(opts?.resizeWidth){
  previews++;
  return {width:opts.resizeWidth,height:opts.resizeHeight,close(){closed++;}};
 }
 return walking?{width:1280,height:720,close(){}}:{width:256,height:256,close(){}};
};
const T=await import('three');
const {GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',web));
const {npcActors}=await import(new URL('actors.mjs',actors));
const cast=JSON.parse(await read('cast.json')).filter(r=>r.skinned).slice(0,5);
const gestures=JSON.parse(await read('gestures.json'));
const loads=new Map();
const transport=globalThis.fetch;
globalThis.fetch=async path=>{
 if(String(path?.url||path).startsWith("blob:"))return transport(path);
 assert.match(String(path),/gestures\.json$/);
 return Response.json(gestures);
};
let slow;
GLTFLoader.prototype.loadAsync=async function(href){
 const path=href.split('/assets/').at(-1);
 loads.set(path,(loads.get(path)||0)+1);
 if(path===cast[4].file)await new Promise(ok=>{slow=ok;});
 const bytes=await read(path);
 return this.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
};
const guides=[];
const make=(id,look=0,x=3)=>({scene:'campus',n:{id,cast:cast[look].id},
 frame:{position:[x,0,0],heading:0,moving:false}});
const director={all:()=>guides,get:id=>guides.find(r=>r.n.id===id),current:()=>null};
const world=new T.Scene(),s={world:()=>[0,0],scene:'campus',travel:{vx:0,vz:0}};
const api=npcActors({world,s,director,ground:()=>0,cast,canvas:{},walking:()=>walking});
const draw=()=>api.update(new T.PerspectiveCamera(),.05);
async function until(test){
 const end=performance.now()+6000;
 while(!test()){if(performance.now()>=end)assert.fail(JSON.stringify(api.diagnostics()));await wait(5);}
}
const first=make('Ada'),second=make('Lin');
guides.push(first,second);
draw();await until(()=>api.diagnostics().loaded===2);draw();
assert.equal(loads.get(cast[0].file),1,'two instances share a fetch');
const group=world.children[0];
const skin=o=>{let mesh;o.traverse(n=>{if(!mesh&&n.isSkinnedMesh)mesh=n;});return mesh;};
const [left,right]=group.children.map(skin);
assert(left&&right);
assert.equal(left.geometry,right.geometry);
assert.notEqual(left.skeleton,right.skeleton);
assert.notEqual(left.skeleton.bones[0],right.skeleton.bones[0]);
assert.notEqual(left.material,right.material);
if(walking){
 const full=left.material.map;
 left.material.onBeforeRender();right.material.onBeforeRender();
 const small=left.material.map;
 assert.equal(small,right.material.map);
 assert.equal(full.image.width,1280);assert.equal(small.image.width,768);
 assert.equal(small.image.height,432);assert(!small.generateMipmaps);
 walking=false;left.material.onBeforeRender();assert.equal(left.material.map,full);
 walking=true;left.material.onBeforeRender();assert.equal(left.material.map,small);
}
let releases=0;left.geometry.addEventListener('dispose',()=>releases++);
first.frame.moving=true;
for(let i=0;i<10;i++){first.frame.position[0]+=.17;draw();}
assert(left.skeleton.bones.some((b,i)=>b.quaternion.angleTo(right.skeleton.bones[i].quaternion)>.01),
 'retargeted motion must bind to the moving clone only');
first.frame.position[0]=35;draw();
assert.equal(api.diagnostics().entries,2,'retain at the boundary');
first.frame.position[0]=45;draw();
assert.equal(api.diagnostics().entries,1);
assert.equal(releases,0,'do not dispose shared model');
second.frame.position[0]=45;draw();
assert(api.diagnostics().idleBytes>0);
first.frame.position[0]=5;draw();await until(()=>api.diagnostics().loaded===1);
assert.equal(loads.get(cast[0].file),1,'returning guide reuses the cached appearance');
for(let i=1;i<4;i++){
 first.n.cast=cast[i].id;
 draw();await until(()=>api.diagnostics().loaded===1);
 assert.equal(loads.get(cast[i].file),1);
 assert(api.diagnostics().idleBytes<=32*1024*1024);
}
first.frame.position[0]=50;draw();
assert.equal(releases,1,'oldest unused geometry released on eviction');
const late=make('late',4);
guides.push(late);draw();assert(slow);
guides.pop();draw();
const stats=api.diagnostics();api.dispose();slow();
await wait(150);
assert.equal(world.children.length,0);
assert.equal(api.diagnostics().templates,0);
assert.equal(api.diagnostics().queued,0);
assert.equal(releases,1);
if(walking){assert(previews>0);assert.equal(closed,previews);console.log('Shared preview textures restored and released',closed);}
console.log('Guide sharing, independent poses, hysteresis, appearance switch, eviction and late disposal passed.',stats);

// The two speakers win, ties at the seventh slot retain roster order, and
// an off-screen bubble should not invalidate layout every animation frame.
{
 const roster=[9,5,2,1,-2,4,-5,3,33,45].map((x,i)=>make('guide'+i,0,x));
 const director={roster:()=>roster,get:id=>roster.find(r=>r.n.id===id),performance:()=>null};
 let hidden=false,writes=0;
 const bubble={get hidden(){return hidden;},set hidden(v){writes++;hidden=v;}};
 globalThis.document.getElementById=()=>bubble;
 const check=npcActors({world,s,director,ground:()=>0,cast,canvas:{},walking:()=>walking});
 const camera=new T.PerspectiveCamera(),context={active:roster[9],near:roster[8]};
 const render=()=>check.update(camera,.016,context);
 render();await until(()=>check.diagnostics().loaded===7);render();
 const shown=()=>world.children[0].children.filter(g=>g.visible).map(g=>g.position.x);
 assert.deepEqual(shown(),[45,33,1,2,-2,3,4]);
 render();assert.equal(writes,1);
 context.near=null;
 render();await until(()=>check.diagnostics().loaded===8);render();
 assert.deepEqual(shown(),[45,1,2,-2,3,4,5]);
 check.dispose();
 console.log('Guide speaker priority, roster order at cutoff and single bubble hide passed.');
}
