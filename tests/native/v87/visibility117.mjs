// node tests/native/v87/visibility117.mjs after building the Web modules.
// A small deterministic stand-in tests the same camera and buffer code
// without loading the full campus or needing a WebGL implementation.
import assert from 'node:assert/strict';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {readLeaves117,warmLeaves117,paintLeaves117} from '../../../dku-online/src/native87/leaf117.mjs';
const base=new URL('../../../dku-online/',import.meta.url);
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('vendor/three.module.js',base).href,shortCircuit:true}:next(id,ctx);
}});
const T=await import('three');
const {staticTrimmer,step}=await import('../../../dku-online/src/native87/trim85.mjs');
const source=readFileSync(new URL('src/native87/iris.ts',base),'utf8');
const code=stripTypeScriptTypes(source).replace(/from '\.\/([^']+)'/g,(_,s)=>
  "from '"+new URL('native/'+s,base).href+"'");
const {court,architecture}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

const raw=readFileSync(new URL('native/pack/leaf-mask117.bin',base));
const leafFile=async path=>{
  assert.equal(path,'pack/leaf-mask117.bin');
  return new Response(raw);
};
{
  // The brush is authoritative even on a cache miss. Test truncation,
  // valid gzip with wrong pixels, and a request that never completes.
  const reference=await paintLeaves117(),decoded=await readLeaves117(leafFile);
  assert.deepEqual(decoded,reference);
  assert.equal(await readLeaves117(async()=>new Response(raw.subarray(0,17))),null);
  assert.equal(await readLeaves117(async()=>new Response(gzipSync(new Uint8Array(4)))),null);
  if(globalThis.crypto?.subtle){
    const stale=reference.slice();stale[0]^=1;
    assert.equal(await readLeaves117(async()=>new Response(gzipSync(stale))),null);
  }
  const stalled=warmLeaves117(()=>new Promise(()=>{}));
  assert.deepEqual(await stalled(),reference);
}

{
  const world=new T.Scene(),children=[];
  for(const name of ['canopy3','distant3','horizon3','ridge3','bare3','farbare3','ridgebare3',
    'parasol','bicycle','saffron']){
    const geometry=new T.BoxGeometry(.9,3,.9);
    geometry.computeBoundingBox();
    children.push({name,geometry});
  }
  const poses=[302,304,306,308,310,312,314,316,318].map(x=>[x,0,-6,1,.3]);
  poses.push([310,0,-60,1,.7],[310,0,-144,1,.4]);
  const data={iris:{campus:{canopy3:poses}}};
  const draw=await court(world,data,{}, {children},warmLeaves117(leafFile));
  const cam=new T.PerspectiveCamera(58,1,.05,460);
  const aim=new T.Vector3(310,1,-6);
  const slot=name=>world.getObjectByName('Reflection '+name);
  const tx=batch=>Array.from({length:batch.count},(_,i)=>batch.instanceMatrix.array[16*i+12]);
  const mirror=(x,layer=4)=>{
    cam.position.set(x,2,20);cam.updateMatrixWorld();
    draw.reflectTrees(layer,cam);
  };
  function season(season){
    draw({prefs:{quality:'high'},scene:'campus'}, {},aim,8,8,.1,.016,
      {scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season}},0,aim,5.35);
  }
  season(1);mirror(310);
  const near=slot('distant3'),far=slot('horizon3');
  const expected=poses.slice(0,9).map(p=>p[0]);
  assert.deepEqual(tx(near),expected);
  assert.deepEqual(tx(far),[310]);
  const attr=near.instanceMatrix,first=attr.version;
  assert.deepEqual(attr.updateRanges,[{start:0,count:16*9}]);
  // A skipped submission may leave the previous write outstanding.
  // A static reflection (even on another surface) must not rewrite it.
  mirror(310,7);
  assert(near.layers.isEnabled(7));
  assert.equal(attr.version,first);
  assert.deepEqual(attr.updateRanges,[{start:0,count:16*9}]);
  attr.clearUpdateRanges();
  // Only a prefix survives, and later regrows. Matrix contents are intact.
  mirror(298);assert(near.count>0&&near.count<expected.length);
  assert.deepEqual(tx(near),expected.slice(0,near.count));
  assert.equal(attr.version,first);
  mirror(310);assert.deepEqual(tx(near),expected);
  assert.equal(attr.version,first);
  // Changes in front of a skipped draw must merge with subsequent edits.
  mirror(322);assert(near.count>0&&near.count<expected.length);
  assert.deepEqual(tx(near),expected.slice(-near.count));
  const pending=attr.updateRanges[0].count;
  assert.equal(pending,16*near.count);
  mirror(310);assert.deepEqual(tx(near),expected);
  assert.deepEqual(attr.updateRanges,[{start:0,count:pending}]);
  season(2);mirror(310);
  assert(!near.visible);
  assert.deepEqual(tx(slot('farbare3')),expected,'sports walk sheds its crowns in autumn');
  assert.deepEqual(tx(slot('horizon3')),[310]);
  season(3);mirror(310);assert.deepEqual(tx(slot('ridgebare3')),[310]);
  season(1);near.geometry.userData.waiting86=3;
  mirror(310);assert(!near.visible);
  near.geometry.userData.waiting86=0;mirror(310);assert(near.visible);
  // A changed lens invalidates a still mirror, even at an identical eye.
  cam.fov=14;cam.updateProjectionMatrix();mirror(310);
  assert(near.count>0&&near.count<expected.length);
  cam.fov=58;cam.updateProjectionMatrix();mirror(310);
  assert.deepEqual(tx(near),expected);
  draw.retire([],new Map([['canopy3',x=>x===308]]));
  mirror(310);assert.deepEqual(tx(near),expected.filter(x=>x!==308));
  draw.retire(['canopy3'],new Map());
  mirror(310);assert(!near.visible&&!far.visible);
  draw.disposeMasks92();
}

// Compare the fast affine path against Three's eight-corner transform.
// Interleaved outside runs intersect as a union but must still cut to zero.
// Leave the last run incomplete and cover the projective fallback as well.
{
  const n=93,vertices=[],bounds=[],ix=new Uint16Array(step*n-9);
  for(let i=0;i<n;i++){
    const x=i%2===0?20+i:-20-i;
    vertices.push(x,0,-1,x+1,.25,1,x-.75,1,0);
    bounds.push(new T.Box3(new T.Vector3(x-.75,0,-1),new T.Vector3(x+1,1,1)));
    for(let j=0;j<step&&i*step+j<ix.length;j++)ix[i*step+j]=3*i+j%3;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(new T.BufferAttribute(ix,1));
  const o=new T.Mesh(g,new T.MeshBasicMaterial());
  const trim=staticTrimmer([o]),f=new T.Frustum();
  const transforms=[
    new T.Matrix4(),
    new T.Matrix4().makeRotationFromEuler(new T.Euler(.13,.47,.28))
      .scale(new T.Vector3(-.7,1.7,-3)).setPosition(3.4,4.2,5.3),
    new T.Matrix4().makeShear(-.21,.31,.61,-.12,.87,-.33)
  ];
  const projective=transforms[2].clone();projective.elements[3]=.0004;
  transforms.push(projective);
  for(const matrix of transforms){
    o.matrixWorld.copy(matrix);
    const world=bounds.map(b=>b.clone().applyMatrix4(matrix).expandByScalar(.12));
    for(let x=-120;x<121;x++){
      f.planes[0].setComponents(1,0,0,-x);
      f.planes[1].setComponents(-1,0,0,x+2);
      for(let j=2;j<6;j++)f.planes[j].setComponents(0,1,0,200);
      for(let i=0;i<50;i++){trim(f);if(o.userData.trim86)break;}
      assert(o.userData.trim86);
      if(x===-120)world.forEach((b,i)=>assert(b.equals(o.userData.trim86[i])));
      let l=0,h=n;
      while(l<h&&!f.intersectsBox(world[l]))l++;
      while(h>l&&!f.intersectsBox(world[h-1]))h--;
      assert.deepEqual(g.drawRange,{start:l*step,count:Math.max(0,Math.min(h*step,ix.length)-l*step)});
    }
  }
}
// The 12th and 13th walls tie in score. The first one in scene order
// must be retained, independently of earlier frames and hidden parents.
{
  const {campusOcclusion}=await import('../../../dku-online/src/native87/occlusion86.mjs');
  const model=new T.Group(),center=new T.Group();
  model.add(center);
  const finish=new T.RawShaderMaterial({side:T.DoubleSide,uniforms:{
    profile26:{value:new T.Vector4()},campus_eye26:{value:new T.Vector4(0,0,0,0)}
  }});
  function screen(x,parent=model){
    const wall=new T.Mesh(new T.PlaneGeometry(12,10),finish);
    wall.position.set(x,4,-10);parent.add(wall);return wall;
  }
  const left=screen(-22),right=screen(22);
  // The stronger central walls come last, so they must displace a tie.
  for(let i=0;i<11;i++)screen(0,center);
  const target=x=>{
    const o=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());
    o.position.set(x,3,-20);model.add(o);return o;
  };
  const a=target(-44),b=target(44);
  model.updateMatrixWorld(true);
  const c=new T.PerspectiveCamera(115,3,.1,100);
  c.position.y=3;c.updateMatrixWorld();
  const f=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  const occ=campusOcclusion(model,{},[],true);
  function check(x,y){
    occ.apply(c,f);assert.equal(a.visible,x);assert.equal(b.visible,y);
    occ.restore();assert(a.visible&&b.visible);
  }
  check(false,true);check(false,true);
  center.visible=false;check(false,false);
  left.visible=false;check(true,false);
  right.visible=false;check(true,true);
  center.visible=left.visible=right.visible=true;check(false,true);
}

// A switch through overhead view resets the perspective cell history.
{
  const model=new T.Group(),f=new T.Frustum();
  const mesh=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());
  model.add(mesh);
  const cull=architecture(model);
  function window(left){
    for(let i=0;i<6;i++)f.planes[i].setComponents(0,1,0,10);
    f.planes[0].setComponents(1,0,0,-left);
    f.planes[1].setComponents(-1,0,0,left+8);
    cull(0,0,0,10,10,0,1,0,1,f);
  }
  window(25);assert(!mesh.visible);
  window(40);assert(!mesh.visible);
  cull(0,0,0,10,10,0,1,0,1,null);assert(mesh.visible);
  window(25);assert(!mesh.visible);
  window(-2);assert(mesh.visible);
}

// Mix ordinary float geometry with normalized, interleaved and custom
// accessors. The packed attributes must match the source values exactly.
{
  const {campusBatches}=await import('../../../dku-online/src/native87/blocks85.mjs');
  const model=new T.Group(),nodes=[];
  const finish=new T.RawShaderMaterial({side:T.DoubleSide,
    uniforms:{profile26:{value:new T.Vector4()}}});
  for(let i=0;i<5;i++){
    const g=new T.PlaneGeometry(2,2);g.clearGroups();
    const a=g.attributes;
    g.setAttribute('detailUv26',a.uv.clone());
    if(i===1)g.setAttribute('uv',new T.Uint8BufferAttribute([4,5,6,7,8,9,17,255],2,true));
    if(i===2){
      const values=new Float32Array(20);
      for(let j=0;j<4;j++)values.set([j+1,2,j/7,3,1],5*j);
      const packed=new T.InterleavedBuffer(values,5);
      g.setAttribute('position',new T.InterleavedBufferAttribute(packed,3,0));
      g.setAttribute('detailUv26',new T.InterleavedBufferAttribute(packed,2,3));
    }
    if(i===3)a.normal.getY=()=>.875;
    const node=new T.Mesh(g,finish);
    node.position.set(i+.1,1.3,-i);node.scale.setScalar(i*.5+1);
    nodes.push(node);model.add(node);
  }
  model.updateMatrixWorld(true);
  model.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false;});
  campusBatches(model);
  const dest=model.children.at(-1).children[0].geometry.attributes;
  let k=0;
  for(const node of nodes){
    const a=node.geometry.attributes,m=node.matrixWorld.elements,scale=Math.fround(m[0]);
    for(let j=0;j<a.position.count;j++,k++){
      for(const key of ['position','normal','uv','detailUv26']){
        for(let axis=0;axis<a[key].itemSize;axis++){
          const get=['getX','getY','getZ'][axis];
          let value=a[key][get](j);
          if(key==='position')value=value*scale+Math.fround(m[12+axis]);
          if(key==='normal')value*=scale;
          assert.equal(dest[key][get](k),Math.fround(value),key);
        }
      }
    }
  }
}
console.log('V117 visibility passed: baked and recovery masks, reflection ranges, seasons, layer changes, streaming, retire, affine and projective trims, wall ties restoration, cell history and packed attributes.');
