// node tests/native/v87/regions94.mjs (Node 24.2+). No build or network.
// A small valid region table lets us inject transport faults, worker denial,
// camera changes and late completions independently of the full GLB test.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {gzipSync} from 'node:zlib';

const source=new URL('../../../dku-online/src/',import.meta.url);
registerHooks({resolve(id,context,next){
  if(id==='three')return {url:new URL('../vendor/three.module.js',source).href,shortCircuit:true};
  if(id==='./public-assets.mjs')return {url:new URL('native/public-assets.ts',source).href,shortCircuit:true};
  return next(id,context);
}});
const T=await import('three');
const {campusLibrary}=await import(new URL('native87/regions86.mjs',source));
const {campusBatches,dirtyRange94}=await import(new URL('native87/blocks85.mjs',source));
const {staticTrimmer,step}=await import(new URL('native87/trim85.mjs',source));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const doc={nodes:[],meshes:[],accessors:[],bufferViews:[]};
const table={version:1,nodes:[],slots:[],chunks:[]},campus={},wires=[];
const bytes=[null];
for(let id=1;id<=4;id++){
  const n=id===4?48:1;
  const page=bytes[id]=Buffer.alloc(n*60);
  for(let i=0;i<n;i++){
    const name='fw'+id+'part'+i,key=doc.accessors.length;
    campus[name]=[[100*id,0,0,1,0]];
    doc.nodes.push({name,mesh:doc.meshes.length});table.nodes.push(id);
    doc.meshes.push({primitives:[{attributes:{POSITION:key,COLOR_0:key+1},indices:key+2}]});
    new Float32Array(page.buffer,page.byteOffset+60*i,9).set([0,0,0,1,0,0,0,1,0]);
    new Uint16Array(page.buffer,page.byteOffset+60*i+48,6).set([0,1,2,0,2,1]);
    for(const [offset,length,count] of [[0,36,3],[36,12,3],[48,12,6]]){
      doc.accessors.push({bufferView:doc.bufferViews.length,count,min:[0,0,0],max:[1,1,0]});
      doc.bufferViews.push({byteLength:length});
      table.slots.push([id,i*60+offset]);
    }
  }
}
const body=Buffer.from(JSON.stringify(doc));
table.header=body.length+28;
bytes[0]=Buffer.concat([Buffer.alloc(20),body,Buffer.alloc(8)]);
for(const [id,page] of bytes.entries()){
  const packed=wires[id]=gzipSync(page);
  table.chunks.push({file:'iris86-'+id+'.gz.bin',bytes:page.length,wireBytes:packed.length,
    sha256:digest(page),encoding:'gzip',bounds:[id*100-2,-2,id*100+2,2]});
}
const full=Buffer.concat(bytes);
table.length=full.length;table.sha256=digest(full);
const data={iris:{campus},assets:{'iris.bin':{bytes:table.length,sha256:table.sha256}}};
globalThis.Worker=class{constructor(){throw Error('Blocked by CSP');}};
const eye={x:0,z:0},front={x:400,z:0};
const connection={saveData:false};
Object.defineProperty(navigator,'connection',{value:connection,configurable:true});
async function scene(read){
  const requests=[];
  globalThis.fetch=async path=>{
    if(path==='pack/iris86.json')return Response.json(table);
    const id=table.chunks.findIndex(p=>'pack/'+p.file===path);
    assert(id>=0);requests.push(id);
    return await read?.(id,requests)??new Response(wires[id]);
  };
  const {stream,children}=await campusLibrary(data,[0,0]);
  const batches=Object.fromEntries(children.map(({name,geometry})=>[name,
    {geometry,material:{name:'Relief'},instanceMatrix:{count:1},visible:true,count:1}]));
  const obj=id=>batches['fw'+id+'part0'];
  return {stream,children,batches,requests,obj};
}
async function until(check){
  const end=performance.now()+3000;
  while(!check()){
    assert(performance.now()<end,'timed out waiting for region');
    await wait(5);
  }
}
function upload(attr,gpu){
  for(const {start,count} of attr.updateRanges)gpu.set(attr.array.subarray(start,start+count),start);
  attr.clearUpdateRanges();
  assert.deepEqual(gpu,attr.array,'resume must match a full upload');
}

{
  const {stream,obj,children,batches,requests}=await scene(async id=>{
    if(id===1||id===2)await wait(id===1?300:800);
  });
  let partialChecks=0;
  stream.bind(batches,()=>{
    const pending=children.filter(o=>o.geometry.userData.waiting86===4);
    if(!pending.length)return;
    assert.equal(pending.length,48);
    assert(pending.every(o=>!o.geometry.index&&!o.geometry.attributes.position));
    if(!partialChecks++){
      const end=performance.now()+2;
      while(performance.now()<end){} // Force the per-slice deadline to expire.
    }
  });
  stream.route([[0,0],[100,0],[200,0]],0,(x,z)=>[x,z]);
  assert.equal(stream.visible([obj(1),obj(2),obj(3)],eye,true,0),false);
  assert.deepEqual(requests,[0,1,2]);
  // A skipped pass changes instance zero and the first packed triangle.
  // The next pass changes only a disjoint range in each buffer.
  const attr=new T.InstancedBufferAttribute(new Float32Array(64),16);
  const gpu=attr.array.slice();
  const model=new T.Group(),material=new T.RawShaderMaterial({name:'test',side:T.DoubleSide,
    uniforms:{profile26:{value:new T.Vector4()}}});
  const meshes=Array.from({length:4},()=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
    g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(9),3));
    const mesh=new T.Mesh(g,material);model.add(mesh);
    mesh.matrixWorldAutoUpdate=mesh.matrixAutoUpdate=false;
    return mesh;
  });
  const pack=campusBatches(model);
  function select(a,b){
    meshes.forEach((o,i)=>{o.visible=i===a||i===b;});
    pack({intersectsSphere:()=>true});
  }
  select(0,2);
  const index=model.children.at(-1).children[0].geometry.index;
  const gpuIndex=index.array.slice();index.clearUpdateRanges();
  for(const [slot,a,b,yaw] of [[0,1,2,-1],[3,1,3,1]]){
    attr.array.fill(slot+1,16*slot,16*(slot+1));
    dirtyRange94(attr,16*slot,16);
    select(a,b);
    assert.equal(stream.visible([obj(1),obj(2),obj(3)],eye,true,yaw,8),false);
  }
  stream.nearby(300,0);
  stream.nearby(400,0);
  assert.equal(stream.visible([obj(4)],front,true,0),false);
  await until(()=>!obj(4).geometry.userData.waiting86);
  assert.equal(stream.visible([obj(4)],front,true,0),true);
  assert.deepEqual(requests,[0,1,2,4],'obsolete turn must not occupy a released slot');
  assert(partialChecks>=3);
  upload(attr,gpu);upload(index,gpuIndex);
  assert.equal(await stream.start(),true);
  await until(()=>!stream.diagnostics().workers);
  assert.deepEqual(requests,[0,1,2,4,3]);
  const d=stream.diagnostics();
  assert.equal(d.remaining,0);assert.equal(d.stagedBytes,0);
  assert(d.pages.every(p=>p.state===2&&p.attempts===1&&!p.worker));
  assert(d.pages[4].slices>=3&&d.blockedMs>=250&&d.peakStagedBytes>=bytes[4].length);
  stream.dispose();
}
{
  connection.saveData=true;
  const {stream,requests,obj}=await scene((id,q)=>{
    if(id===1)return new Response(null,{status:404});
    if(id===2){
      const packed=Buffer.from(wires[id]);packed[0]^=255;return new Response(packed);
    }
    if(id===3&&q.filter(x=>x===3).length===1)return new Response(null,{status:503});
  });
  stream.prime(campus,-Math.PI/2,0,1.6);
  assert.deepEqual(requests,[0]);
  assert.equal(stream.diagnostics().width,1);
  assert.equal(await stream.start(),false);
  await until(()=>stream.diagnostics().pages[4].state===2);
  assert.throws(()=>stream.visible([obj(1)],eye),/unavailable/);
  assert.throws(()=>stream.visible([obj(2)],eye));
  assert.equal(obj(3).geometry.userData.waiting86,0,'one-shot retry must recover');
  const d=stream.diagnostics();
  assert.deepEqual(d.pages.map(p=>p.attempts),[1,2,2,2,1]);
  assert(d.pages[1].error&&d.pages[2].error);
  stream.dispose();connection.saveData=false;
}
{
  const {stream,obj}=await scene();
  stream.prime(campus,-Math.PI/2,0,1.6);
  await until(()=>stream.diagnostics().stagedBytes>0);
  stream.dispose();
  assert.equal(await stream.complete,false);
  await until(()=>!stream.diagnostics().workers);
  assert(!obj(1).geometry.index,'disposed staged page cannot publish');
}
{
  const {stream,requests,obj}=await scene();
  assert.equal(stream.visible([],eye,true,0,7),true);
  const done=stream.start();
  assert.deepEqual(requests,[0],'a walking burst must defer discretionary reads');
  stream.visible([obj(3)],eye,true,.5,7);
  assert.deepEqual(requests,[0,3],'frustum promotions bypass the idle delay');
  stream.nearby(400,0);
  assert.deepEqual(requests,[0,3,4],'a map jump can take the other slot immediately');
  assert.equal(await done,true,'all remaining pages must load once the burst ends');
  assert.deepEqual(requests.slice().sort(),[0,1,2,3,4]);
  stream.dispose();
}
{
  let stopped=0;
  globalThis.Worker=class {
    postMessage(){throw Error('Transfer denied');}
    terminate(){stopped++;}
  };
  const {stream,requests}=await scene();
  assert.equal(stopped,1);
  assert.deepEqual(requests,[0],'failed postMessage must reuse a still-attached response');
  assert.equal(stream.diagnostics().pages[0].worker,false);
  assert.equal(await stream.start(),true);
  assert.deepEqual(requests.slice().sort(),[0,1,2,3,4]);
  stream.dispose();
}
{
  const g=new T.BufferGeometry(),n=step*600;
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
  const ix=new Uint16Array(n);for(let i=0;i<n;i++)ix[i]=i%3;
  g.setIndex(new T.BufferAttribute(ix,1));
  const o=new T.Mesh(g,new T.MeshBasicMaterial()),trim=staticTrimmer([o]);
  function settle(){
    for(let n=0;n<1000;n++){
      trim({intersectsBox:()=>false});
      if(o.userData.trim86)return;
      assert.equal(g.drawRange.count,Infinity,'partial bounds must draw conservatively');
    }
    assert.fail('trim work did not converge');
  }
  settle();assert.equal(g.drawRange.count,0);
  o.matrixWorld.makeTranslation(20,1,0);
  settle();assert.equal(o.userData.trim86.length,600);
  assert.equal(o.userData.trim86[0].min.x,20-.12);
}
console.log('Region delays, jumps, skipped uploads, atomic publication, worker denial, retry, disposal and trim passed.');
