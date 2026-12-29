// Snapshot the real 43 skinned actor hierarchies. The test changes hand,
// spine and parent transforms, including a chain with a twist bone. It
// compares each joint matrix and restore result against the shipped code.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
const [base,test,out]=process.argv.slice(2);
const url=p=>pathToFileURL(path.resolve(p)).href;
const file=k=>path.join(base,'native/npc-director/assets',k);
registerHooks({resolve(id,ctx,next){
  if(id==='three')return next(url(path.join(base,'vendor/three.module.js')),ctx);
  return next(id,ctx);
}});
const T=await import('three');
const original=await import(url(path.join(base,'native/role-items120.mjs')));
const candidate=await import(url(test.endsWith('.mjs')?test:path.join(test,'native/role-items120.mjs')));
const roster=JSON.parse(fs.readFileSync(file('cast.json'))).filter(x=>x.skinned);
assert.equal(roster.length,43);
let checks=0,parents=0;
function armature(row,extra){
  const bin=fs.readFileSync(file(row.file));
  const source=JSON.parse(bin.toString('utf8',20,20+bin.readUInt32LE(12)));
  const nodes=source.nodes.map(spec=>{
    const o=new T.Bone();o.name=spec.name||'';
    if(spec.translation)o.position.fromArray(spec.translation);
    if(spec.rotation)o.quaternion.fromArray(spec.rotation);
    if(spec.scale)o.scale.fromArray(spec.scale);
    if(spec.matrix){
      o.matrix.fromArray(spec.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);
    }
    return o;
  });
  source.nodes.forEach((spec,i)=>{
    for(const k of spec.children||[])nodes[i].add(nodes[k]);
  });
  const g=new T.Group();
  for(const node of nodes)if(!node.parent)g.add(node);
  for(const side of ['L','R']){
    const [u,l,h,f]=['Upperarm','Forearm','Hand','Index1'].map(name=>g.getObjectByName(side+'_'+name));
    assert(f&&f.parent===h&&h.parent===l&&l.parent===u,row.id);
    parents++;
    if(extra){
      const twist=new T.Bone();twist.rotation.x=.016;u.add(twist);twist.add(l);
    }
  }
  return g;
}
const props=['hall:A:talk','hall:F:talk','hall:E:guest','hall:G:talk','npc:south-guard','npc:office','hall:H:talk'];
function setup(g,api,id){
  const world=new T.Scene(),root=new T.Group(),fit=new T.Group(),scene=g.clone(true);
  world.add(root);root.add(fit);fit.add(scene);
  fit.scale.setScalar(.99);fit.position.y=.12;
  const rec={n:{id},prop:'phone'};
  const gear=api.roleItems120(rec,scene,root,()=>new T.MeshBasicMaterial());
  assert(gear);
  const bones=[];
  for(const s of ['L','R'])for(const n of ['Upperarm','Forearm','Hand','Index1']){
    const o=scene.getObjectByName(s+'_'+n);
    bones.push(o);
  }
  const bind=bones.map(o=>o.quaternion.clone());
  const d=new T.Quaternion(),v=new T.Vector3(.2,.83,.14).normalize();
  function apply(i){
    root.rotation.y=i*.17;
    root.position.set(60+i*.15,.5*Math.sin(i),17.6);
    world.rotation.z=.035*Math.cos(i);
    root.scale.setScalar(.74+(i%7)*.09);
    fit.rotation.y=-.03*i;
    for(let j=0;j<bones.length;j++)
      bones[j].quaternion.copy(bind[j]).multiply(d.setFromAxisAngle(v,Math.sin(i*.16+j)*.22));
  }
  function values(){
    world.updateMatrixWorld(true);
    return bones.flatMap(o=>o.matrixWorld.elements.concat(o.quaternion.toArray()));
  }
  return {gear,apply,values};
}
const bins=[[],[]];
const report={roster:[],timing:[]};
const run=(k,i)=>{for(const {gear}of bins[k]){gear.restore();gear.update()}};
for(let i=0;i<roster.length;i++){
  const row=roster[i];
  for(const extra of [false,true]){
    const skeleton=armature(row,extra);
    const id=extra?'hall:A:talk':props[i%props.length];
    const pair=[original,candidate].map(api=>setup(skeleton,api,id));
    for(let j=0;j<24;j++){
      const [a,b]=pair.map(obj=>{
        obj.apply(j);
        obj.gear.update();
        const posed=obj.values();
        obj.gear.restore();
        return posed.concat(obj.values());
      });
      assert(a.every(Number.isFinite));
      assert.deepEqual(a,b,row.id+' frame '+j);
      checks+=a.length;
    }
    if(!extra&&i<6)pair.forEach((o,k)=>bins[k].push(o));
    else for(const obj of pair)obj.gear.dispose();
  }
  report.roster.push(row.id);
}
const proto=T.Object3D.prototype,fn=proto.updateWorldMatrix;
let visits=0;
proto.updateWorldMatrix=function(...args){visits++;return fn.apply(this,args)};
try{
  report.traversals=[0,1].map(k=>{visits=0;run(k);return visits});
}finally{proto.updateWorldMatrix=fn}
for(let n=0;n<350;n++)for(const k of [0,1])run(k);
for(let round=0;round<20;round++){
  const ms=[];
  for(const k of round%2?[1,0]:[0,1]){
    const count=240,t=performance.now();
    for(let n=0;n<count;n++)run(k);
    ms[k]=(performance.now()-t)/count;
  }
  report.timing.push(ms);
}
for(const list of bins)for(const o of list)o.gear.dispose();
report.checks=checks;report.chains=parents;
report.medianPairMs=[0,1].map(k=>{
  const values=report.timing.map(r=>r[k]).sort((a,b)=>a-b);
  return (values[9]+values[10])/2;
});
if(out)fs.writeFileSync(out,JSON.stringify(report,null,1));
console.log('PASS',roster.length,'armatures with and without extra joints',checks,'values',
  'visits',report.traversals,'six role props ms',report.medianPairMs);
