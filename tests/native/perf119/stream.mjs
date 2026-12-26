// Unit-test optional V119 vertex submissions without a GL context.
// transfer.cjs checks the r180 ordering with the actual ANGLE driver.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const url=name=>pathToFileURL(path.resolve(process.argv[2],name)).href;
registerHooks({resolve(id,c,next){return next(id==='three'?url('vendor/three.module.js'):id,c)}});
const T=await import('three');
const {prepareBuffers}=await import(url('native/stream105.mjs'));
const world=new T.Scene(),model=new T.Group(),loop=new T.Group();
const data={loop83:{sites:[{p:[0,0],yaw:0},{p:[250,-80],yaw:-1.5}]},iris:{campus:{}}};
const bytes=new Map();
const add=(n,m,x=0,z=-20)=>{
  const g=new T.BufferGeometry();
  g.boundingSphere=new T.Sphere(new T.Vector3(x,0,z),5);
  const a=new T.BufferAttribute(new Float32Array(n*256),4);
  g.setAttribute('position',a);
  g.setAttribute('alias',a);
  bytes.set(g,a.array.byteLength);
  const o=new T.Mesh(g);
  m?.add(o);
  return g;
};
assert.equal(prepareBuffers(world,model,loop,[],{},{loop83:{}}),null);
const waiting=add(220,model),busy=add(100,loop),dynamic=add(220,loop),bad=add(220,loop);
waiting.userData.waiting86=true;
bad.boundingSphere=null;
busy.addEventListener('dispose',()=>assert.fail('Borrowed geometry was disposed'));
dynamic.getAttribute('position').setUsage(T.DynamicDrawUsage);
const skip=new Set([waiting,busy,dynamic,bad,add(4,model),add(2120,model)]);
const middle=add(240,model);
model.add(new T.Mesh(middle));
const shore=new T.Mesh(add(200,null));
const fixed=new T.InstancedMesh(add(160,null),new T.MeshBasicMaterial(),1);
const many=new T.InstancedMesh(add(160,null),new T.MeshBasicMaterial(),2);
data.iris.campus.single=[[0,0,-3,1,Math.PI]];
data.iris.campus.row=[[0,0,-3,1,0],[12,0,-3,1,0]];
skip.add(many.geometry);
let selected=0;
function run(){
  const q=prepareBuffers(world,model,loop,[[shore]],{single:fixed,row:many},data);
  assert.equal(world.children.length,1);
  const group=world.children[0];
  assert.equal(group.visible,false);
  const seen=new Set();
  let steps=0,disposed=0,bound=false;
  while(q.begin()){
    assert(++steps<2400,'Must yield and eventually drain');
    let n=0,count=0;
    for(const mesh of group.children)if(group.visible&&mesh.visible){
      const g=mesh.geometry;
      if(!bound){mesh.material.addEventListener('dispose',()=>disposed++);bound=true;}
      assert(!skip.has(g)&&!seen.has(g)&&bytes.has(g));
      seen.add(g);
      assert(!mesh.material.visible&&!mesh.frustumCulled);
      n+=bytes.get(g);count++;
      selected+=bytes.get(g);
    }
    assert(count<=4);
    assert(count<=1||n<=384*1024);
    q.end();
    assert(!group.visible);
  }
  q.dispose();
  assert(!world.children.length&&!group.children.length);
  assert.equal(disposed,bound?1:0);
  return seen;
}
const first=run();
assert.equal(first.size,3);
assert(first.has(middle)&&first.has(shore.geometry)&&first.has(fixed.geometry));
selected=0;
for(let i=0;i<680;i++)add(96,model,i%55,-(i%260));
const second=run();
assert(selected>=47*1024*1024&&selected<=48*1024*1024);
const q=prepareBuffers(world,model,loop,[],{},data);
q.begin();q.end();q.dispose();assert(!world.children.length);
console.log('PASS budget, visibility, duplicate attributes, eligibility and teardown',second.size,'geometries',selected/1048576,'MiB');
