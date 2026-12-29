// Node 24+, after building Web. BENCHMARK=1 node --expose-gc tests/native/v87/groves120.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
const web=new URL('../../../dku-online/',import.meta.url);
const originalURL=new URL('src/native87/geometry85.mjs?v117',web).href;
const hook=registerHooks({load(url,ctx,next){
  if(url!==originalURL)return next(url,ctx);
  const ref=process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93';
  const source=execFileSync('git',['show',ref+':dku-online/src/native87/geometry85.mjs']);
  return {format:'module',source,shortCircuit:true};
},resolve(id,parent,next){
  if(id==='three')return next(new URL('vendor/three.module.js',web).href,parent);
  if(id==='../vendor/GLTFLoader.js'&&(parent.parentURL.endsWith('/geometry85.mjs')||parent.parentURL===originalURL))
    return next(new URL('vendor/GLTFLoader.js',web).href,parent);
  return next(id,parent);
}});
globalThis.self=globalThis;
const {GLTFLoader}=await import('../../../dku-online/vendor/GLTFLoader.js');
const {parseCampus119,skipRetiredGroves}=await import('../../../dku-online/src/native87/geometry85.mjs');
const {removeLegacyGroves}=await import('../../../dku-online/native/iris.mjs');
// The self-contained suite needs no git history. For timed comparisons
// also install the exact V117 filter, including its original extension check.
const reference=process.env.BENCHMARK?(await import(originalURL)).skipRetiredGroves:null;
hook.deregister();

// Preserve unrelated and ambiguous trees even if they have a similar label.
function filter(change){
  const json={nodes:[{name:'Old campus tree instances',children:[1],extensions:{}},{mesh:0},{name:'Keep'}],
    meshes:[{primitives:[{material:0}]}],materials:[{name:'Canopy • bark'},{name:'Roof'}],
    scenes:[{nodes:[0,2]}]};
  change(json);
  skipRetiredGroves({json}).beforeRoot();
  return json.scenes[0].nodes;
}
assert.deepEqual(filter(()=>{}),[2]);
assert.deepEqual(filter(d=>{delete d.nodes[0].extensions;}),[2]);
for(const change of [
  d=>d.nodes[0].extensions={KHR_lights_punctual:{light:0}},
  d=>d.nodes[0].camera=0,
  d=>d.nodes[1].camera=0,
  d=>d.nodes[1].extensions={EXT_mesh_gpu_instancing:{attributes:{}}},
  d=>d.nodes[1].children=[2],
  d=>d.meshes[0].primitives.push({material:1}),
  d=>d.meshes[0].primitives[0].mode=1,
  d=>d.meshes[0].primitives[0].extensions={unknown:{}},
  d=>d.nodes[0].name='Seasonal grove',
  d=>d.animations=[{}],
  d=>d.skins=[{}]
])assert.deepEqual(filter(change),[0,2]);

// The V117 reference starts from Three's normal loader and then performs
// the runtime cleanup. Compare the actual old and new paths end to end.
const input=readFileSync(new URL('assets/dku-campus-geometry.glb',web));
const bytes=input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength);
const before=new GLTFLoader();
if(reference)before.register(reference);
const after=new GLTFLoader().register(skipRetiredGroves);
const load=optimized=>optimized?parseCampus119(after,bytes):before.parseAsync(bytes,'');
function nodes({scene}){
  const all=[];
  scene.traverse(node=>all.push(node));
  return all;
}
async function compare(){
  const a=await load(false),b=await load(true);
  const previous=nodes(a).length,roots=a.scene.children.length,current=nodes(b).length;
  assert.ok(current<previous,'no legacy canopy nodes skipped');
  removeLegacyGroves(a.scene);removeLegacyGroves(b.scene);
  const left=nodes(a),right=nodes(b);
  assert.equal(left.length,right.length);
  assert.equal(right.length,current,'obsolete roots survived the parser');
  const view=attr=>Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength);
  function same(x,y){
    assert.equal(x.itemSize,y.itemSize);
    assert.equal(x.normalized,y.normalized);
    assert.equal(x.array.constructor,y.array.constructor);
    assert.ok(view(x).equals(view(y)));
  }
  for(const [i,x] of left.entries()){
    const y=right[i];
    assert.equal(x.name,y.name);assert.equal(x.type,y.type);
    assert.deepEqual(x.userData,y.userData);
    assert.equal(x.children.length,y.children.length);
    assert.ok(x.matrixWorld.equals(y.matrixWorld));
    assert.deepEqual(a.parser.associations.get(x),b.parser.associations.get(y));
    if(!x.geometry)continue;
    assert.deepEqual(a.parser.associations.get(x.material),b.parser.associations.get(y.material));
    assert.equal(x.material.name,y.material.name);
    assert.deepEqual(Object.keys(x.geometry.attributes).sort(),Object.keys(y.geometry.attributes).sort());
    for(const id of Object.keys(x.geometry.attributes))same(x.geometry.attributes[id],y.geometry.attributes[id]);
    if(x.geometry.index)same(x.geometry.index,y.geometry.index);else assert.equal(y.geometry.index,null);
  }
  console.log('Legacy root parity', {rootsSkipped:roots-b.scene.children.length,previous,current,retained:right.length});
}
await compare();
if(process.env.BENCHMARK){
  assert.ok(globalThis.gc,'use --expose-gc');
  const runs=[[],[]];
  for(const side of [0,1,0,1,1,0,1,0,0,1,1,0,0,1,0,1,1,0]){
    global.gc();
    const start=performance.now();
    let last=start,max=0;
    const pulse=()=>{const t=performance.now();max=Math.max(max,t-last);last=t;};
    const handle=setInterval(pulse,1);
    const result=await load(side);
    removeLegacyGroves(result.scene);
    clearInterval(handle);pulse();
    runs[side].push([+(last-start).toFixed(2),+max.toFixed(2)]);
  }
  for(const [i,run] of runs.entries()){
    const samples=run.slice(1);
    const median=index=>{
      const a=samples.map(s=>s[index]).sort((x,y)=>x-y);
      return +(0.5*(a[3]+a[4])).toFixed(2);
    };
    console.log(JSON.stringify({packedAndFiltered:Boolean(i),medianMs:median(0),medianLongestTickMs:median(1),samples}));
  }
}
