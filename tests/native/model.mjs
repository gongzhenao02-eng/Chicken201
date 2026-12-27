// Node CPU import check. Decode and verify embedded image bytes with Pillow;
// substitute only the image adapter. There is no GL context in this test.
import {registerHooks} from 'node:module';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {MeshoptDecoder} from '../../dku-online/vendor/meshopt_decoder.module.js';
registerHooks({resolve(specifier,ctx,next){
  if(specifier==='three')return {shortCircuit:true,url:new URL('../../dku-online/vendor/three.module.js',import.meta.url).href};
  return next(specifier,ctx);
}});
globalThis.self=globalThis;
const python=process.env.PYTHON||(process.platform==='win32'?'python':'python3');
let decoded=0;
globalThis.createImageBitmap=async blob=>{
  // On macOS a synchronous pipe can block while Pillow waits for EOF.
  // Give the decoder a seekable file and clean it up even on an exception.
  const folder=fs.mkdtempSync(join(tmpdir(),'dku-decoder-'));
  const file=join(folder,'image');
  let child;
  try{
    fs.writeFileSync(file,Buffer.from(await blob.arrayBuffer()));
    child=spawnSync(python,['-c','import sys;from PIL import Image; im=Image.open(sys.argv[1]); im.load();print(im.width,im.height)',file],{timeout:15000});
  }finally{
    fs.rmSync(folder,{recursive:true,force:true});
  }
  if(child.error)throw child.error;
  assert.equal(child.status,0,child.stderr.toString());
  const [width,height]=child.stdout.toString().trim().split(' ').map(Number);
  decoded++;
  return {width,height};
};
const {GLTFLoader}=await import('../../dku-online/vendor/GLTFLoader.js');
const T=await import('three');
await MeshoptDecoder.ready;
let failed=0;
const manager=new T.LoadingManager();
manager.onError=()=>failed++;
const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
const pack=JSON.parse(fs.readFileSync('build/native/public/campus.json'));
const report=JSON.parse(fs.readFileSync('build/native/model.json'));
const {addressPanes46}=await import('../../dku-online/native/surface.mjs');
const reference=new Map();
// The archive predates the new sports elevations. Its mesh indices can
// no longer be used as addresses for the web sidecar. Check it separately
// below, then compare the released web stream with the embedded version.
function paneParity(asset,web){
  if(web){
    const body=fs.readFileSync('build/native/public/panes46.bin');
    const bytes=body.buffer.slice(body.byteOffset,body.byteOffset+body.length);
    addressPanes46(asset,bytes,pack.facades46.parts);
    assert.throws(()=>addressPanes46(asset,bytes.slice(0,-4),pack.facades46.parts),/Invalid pane/);
  }
  let count=0;
  assert.equal(asset.parser.json.nodes.find(n=>n.name==='SC | Main entry | recessed door glazing').mesh,undefined);
  asset.scene.traverse(node=>{
    if(!node.isMesh)return;
    const assoc=asset.parser.associations.get(node);
    if(!assoc)return;
    const {meshes,primitives}=assoc;
    const spec=asset.parser.json.meshes[meshes]?.primitives?.[primitives];
    if(!spec)return;
    const [name,kind,baked]=pack.finishes[spec.material];
    if(kind!==9||baked||name==='OC | clear pavilion glass')return;
    const {position,uv,uv1}=node.geometry.attributes;
    const key=meshes+'/'+primitives;
    assert(uv&&uv1&&uv.count===position.count&&uv1.count===position.count,key);
    const bytes=[uv,uv1].map(a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
    if(web)reference.set(key,bytes);
    else assert.deepEqual(bytes,reference.get(key),key);
    count++;
  });
  assert.equal(reference.size,pack.facades46.parts);
  assert.equal(count,pack.facades46.parts);
  if(!web)console.log('PASS facade streams, identical web and native addresses on',count,'primitives');
}
async function inspect(path,source,web=false){
  const b=fs.readFileSync(path);
  const asset=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
  const {scene}=asset;
  const pivot=new T.Vector3(...pack.library.pivot);
  let meshes=0,triangles=0;
  scene.traverse(o=>{
    if(source&&o.userData['Campus group']===pack.library.group){
      o.position.sub(pivot).multiplyScalar(pack.library.factor).add(pivot);
      o.scale.multiplyScalar(pack.library.factor);
      o.updateMatrix();
    }
    if(!o.isMesh)return;
    const n=o.isInstancedMesh?o.count:1;
    meshes+=n;
    triangles+=n*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  });
  if(source){
    // Multiple materials may give a child the generated name of a different
    // authored tier. Verify the GLTF metadata used by the Web client.
    const expected=new Set(pack.fieldReplace),found=[];
    scene.traverse(o=>{
      if(o.userData['Campus group']==='Athletics grandstand'&&expected.has(o.userData.name))found.push(o.userData.name);
    });
    assert.equal(expected.size,20);
    assert.equal(found.length,expected.size);
    assert.deepEqual(new Set(found),expected);
    const doc=asset.parser.json;
    const oldDoor=doc.nodes.find(n=>n.name==='SC | Main entry | recessed door glazing');
    const [spec]=doc.meshes[oldDoor.mesh].primitives;
    assert.equal(doc.meshes[oldDoor.mesh].primitives.length,1);
    assert.equal(doc.materials[spec.material].name,'SC | clear doors');
    console.log('PASS Three.js grandstand metadata, 20 distinct authored nodes');
  }
  const bounds=new T.Box3().setFromObject(scene,true);
  console.log(path,meshes,'primitive instances',triangles,'triangles',decoded,'cumulative images');
  // Retired nodes keep their identifiers but no draw primitives.
  for(const name of ['Curved steel arcade post','Curved steel arcade post.001',
      'SC | Plaza | timber seat ledges','CC | East plaza | small path lights',
      'SC | Plaza | expansion-joint paving','CC | East plaza | reflecting water',
      'CC | East plaza | reflecting basin coping','SC | Main entry | recessed door frames',
      'SC | Main entry | recessed door glazing','SC | Main entry | door pulls']){
    const nodes=asset.parser.json.nodes.filter(node=>node.name===name);
    assert.equal(nodes.length,1);
    assert.equal(nodes[0].mesh!==undefined,source);
  }
  const doc=asset.parser.json;
  const landing=doc.nodes.find(node=>node.name==='SC | Main entry | canopy and landing');
  const materials=doc.meshes[landing.mesh].primitives.map(p=>doc.materials[p.material].name);
  assert.equal(materials.some(m=>m.includes('gray granite pavers')),source);
  assert(materials.some(m=>m.includes('metal soffit'))&&materials.includes('SC | warm white strips'));
  // Baselines include instance multiplicity. The excluded shells are
  // replaced separately in iris.bin, not drawn on top of their originals.
  assert.equal(meshes,source?report.drawnPrimitives:5897);
  // The default shell includes the hall69 changes in dde1734. Pin each
  // sports component so missing glazing cannot hide behind extra cladding.
  const hall = new Map([
    ['SC | Concourse | full-height glazing',1208],
    ['SC | Concourse | ceiling lights behind glass',612],
    ['SC | Concourse | visible structure',9512],
    ['SC | Perimeter | folded edge metal',15090],
    ['SC | Main entry | canopy and landing',204],
    ['SC | Upper halls | full-height glazing',1162],
    ['SC | West hall frame | individually jointed cladding',3714],
    ['SC | West hall | continuous shadow louvers',746],
    ['SC | East plaza | low reflecting basin',12],
    ['SC | East plaza | modeled water surface',12],
    ['SC | East plaza | coping',48],
    ['SC | East plaza | fountain nozzle rings',120],
    ['SC | Roof | slim folded perimeter coping',96]
  ]);
  assert.equal(triangles,source?report.drawnTriangles:1199369);
  if(!source){
    for (const [name,expected] of hall){
      const count=doc.nodes.filter(n=>n.name===name && n.mesh!==undefined)
        .flatMap(n=>doc.meshes[n.mesh].primitives)
        .reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
      assert.equal(count,expected,name);
    }
    for(const [prefix,count] of [['SC | ',32536],['OC | 07D | ',16812],['OC | 07F | ',26712],
                                ['15D | ',18434],['15H | ',22220]]){
      let total=0;
      for(const node of doc.nodes){
        if(!node.name?.startsWith(prefix)||node.mesh===undefined)continue;
        for(const part of doc.meshes[node.mesh].primitives)total+=doc.accessors[part.indices].count/3;
      }
      assert.equal(total,count,prefix);
    }
  }
  assert.equal(failed,0);
  if(!source)paneParity(asset,web);
  if(web)await verifyDistance(asset);
  return bounds;
}
const a=await inspect('dku-online/assets/dku-campus.glb',true);
const webPath='dku-online/assets/dku-campus-geometry.glb';
assert(fs.readFileSync(webPath).equals(fs.readFileSync('build/native/app/campus.bin')));
const online=await inspect(webPath,false,true);
const b=await inspect('build/native/app/campus.bin',false);
assert(online.equals(b));
console.log('Bounds delta (m)',a.min.distanceTo(b.min),a.max.distanceTo(b.max));
assert(a.min.distanceTo(b.min)<.05&&a.max.distanceTo(b.max)<.05);
assert.equal(decoded,report.images); // Only the offline survey source has images.

// Exercise the live Three.js group switch in both directions, including the
// dead band where a camera moving back and forth must retain its current LOD.
async function verifyDistance(asset){
  const {districts}=await import('../../dku-online/native/distance36.mjs');
  const saved=globalThis.fetch,groupCount=pack.lod36.groups.length;
  const nearNodes=new Set(pack.lod36.groups.flatMap(g=>g[2]));
  assert.equal(nearNodes.size,pack.lod36.groups.reduce((n,row)=>n+row[2].length,0));
  assert.equal(groupCount,28);
  try{
    globalThis.fetch=async path=>{
      assert.equal(path,'pack/horizon36.bin');
      return new Response(fs.readFileSync('build/native/public/horizon36.bin'));
    };
    const adjust=await districts(loader,asset,pack,new T.MeshBasicMaterial());
    const groups=asset.scene.children.slice(-groupCount-1,-1);
    const layer=asset.scene.children.at(-1);
    let triangles=0;
    for(const [i,[label,key,ids,x,y,z,r]] of pack.lod36.groups.entries()){
      const far=layer.getObjectByName(label),near=groups[i];
      assert.equal(near.children.length,ids.length);
      assert(near.children.every(n=>n.userData['Campus group']===key));
      const geo=far.geometry,{position,normal,color,uv}=geo.attributes;
      assert.equal(position.count,normal.count);
      assert.equal(position.count,uv.count);
      assert.equal(color.count,uv.count);
      const center=new T.Vector3(x,y,z),v=new T.Vector3();
      for(let j=0;j<position.count;j++){
        assert(Math.abs(v.fromBufferAttribute(normal,j).length()-1)<.002);
        assert(v.fromBufferAttribute(position,j).distanceTo(center)<r+.005);
        assert(uv.getX(j)>=0&&uv.getX(j)<=11&&Number.isInteger(uv.getX(j)));
      }
      assert(geo.index.array.every(a=>a<position.count));
      triangles+=geo.index.count/3;
      for(const [offset,expected,range=134] of [[-30,false],[5,false],[11,true],[0,true],[-11,false],[11,true],[500,false,0]]){
        adjust(new T.Vector3(x+r+134+offset,y,z),range);
        assert.equal(far.visible,expected,label);
        assert.equal(near.visible,!expected,label);
      }
    }
    assert(groups.every(o=>o.visible)&&layer.children.every(o=>!o.visible));
    console.log('PASS distance switching, original restoration, class and geometry',groupCount,nearNodes.size,triangles);
  }finally{globalThis.fetch=saved;}
}
