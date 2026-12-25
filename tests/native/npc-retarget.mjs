// Run from the repository root with Node 24 or later. No browser or build required.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';

const vendor=new URL('../../dku-online/vendor/',import.meta.url);
const director=new URL(process.argv.includes('--built')?'../../dku-online/native/npc-director/':'../../dku-online/src/native/npc-director/',import.meta.url);
registerHooks({resolve(spec,context,next){
  if(spec==='three')return next(new URL('three.module.js',vendor).href,context);
  if(spec.endsWith('/meshopt_decoder.module.js'))return next(new URL('meshopt_decoder.module.js',vendor).href,context);
  return next(spec,context);
}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const T=await import('three');
const {GLTFLoader}=await import(new URL('GLTFLoader.js',vendor));
const {makeActorClips,normalizedActor,gaitContactProfile,MeshoptDecoder}=await import(new URL('src/motions.mjs',director));
const {createConversationLayer}=await import(new URL('src/conversation-motion.mjs',director));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const read=name=>readFile(new URL('assets/'+name,director));
async function load(name){
  const b=await read(name);
  return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
}
const roster=JSON.parse(await read('cast.json')).filter(row=>row.skinned);
const bank=JSON.parse(await read('gestures.json'));
const donor=await load('campus-motion.glb'),source=normalizedActor(donor.scene);
const names=['Idle','Walk forward','Run forward','Sit down','Bench idle','Stand up','Idle fidget'];
assert.equal(roster.length,43);

function checkJoin(a,b,label){
  const next=new Map(b.tracks.map(t=>[t.name,t]));
  for(const track of a.tracks){
    const start=next.get(track.name).values,end=track.values;
    const error=track.name.endsWith('.quaternion')
      ? new T.Quaternion().fromArray(start).normalize().angleTo(new T.Quaternion().fromArray(end,end.length-4).normalize())
      : new T.Vector3().fromArray(start).distanceTo(new T.Vector3().fromArray(end,end.length-3));
    assert.ok(error<.001,label+' '+a.name+' to '+b.name+' '+track.name+' '+error);
  }
}

let count=0,gestures=0;
for(const row of roster){
  const {scene}=await load(row.file),actor=normalizedActor(scene,row.facing);
  const fit=new T.Group(),bounds=new T.Box3().setFromObject(actor,true);
  fit.scale.setScalar(1.72/(bounds.max.y-bounds.min.y));
  fit.add(actor);
  fit.updateMatrixWorld(true);
  const clips=makeActorClips(source,actor,donor.animations,row);
  assert.deepEqual(clips.map(c=>c.name),names,row.id);
  const mixer=new T.AnimationMixer(scene);
  const p=name=>scene.getObjectByName(name).getWorldPosition(new T.Vector3());
  const feet=['L_Foot','R_Foot'],rest=feet.map(p);
  const support=[];
  scene.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const v=new T.Vector3(),indices=[];
    for(let j=0;j<mesh.geometry.attributes.position.count;j++){
      mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld);
      if(v.y<.33)indices.push(j);
    }
    support.push({mesh,indices});
  });
  for(const [from,to] of [[0,0],[1,1],[2,2],[4,4],[6,6],[0,3],[3,4],[4,5],[5,0],[6,0]]){
    checkJoin(clips[from],clips[to],row.id);
  }
  let planted;
  for(const clip of clips){
    const label=row.id+' '+clip.name;
    const gait=clip.name.endsWith('forward');
    if(gait)assert.ok(gaitContactProfile(actor,mixer,clip)?.forwardPerCycleSecond>0,label);
    for(const track of clip.tracks){
      assert.ok(track.values.every(Number.isFinite),label);
      if(!track.name.endsWith('.quaternion'))continue;
      const q=new T.Quaternion(),prev=new T.Quaternion();
      for(let j=0;j<track.values.length;j+=4){
        q.fromArray(track.values,j);
        assert.ok(Math.abs(q.length()-1)<.001,label);
        if(j)assert.ok(prev.angleTo(q)<Math.PI/5,label+' rotation jump');
        prev.copy(q);
      }
    }
    const action=mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1).play();
    action.clampWhenFinished=true;
    const v=new T.Vector3();
    for(const time of clip.tracks[0].times){
      mixer.setTime(time);
      fit.updateMatrixWorld(true);
      const ankles=feet.map(p);
      const width=ankles[0].x-ankles[1].x;
      assert.ok(width>.08&&width<(gait?.17:.29),label+' stance '+width);
      if(!gait){
        planted??=ankles;
        ankles.forEach((a,j)=>assert.ok(a.distanceTo(planted[j])<.001&&Math.abs(a.y-rest[j].y)<.001,label+' sliding foot'));
      }
      if(!gait&&time!==0&&['Idle','Idle fidget','Bench idle'].includes(clip.name))continue;
      let floor=Infinity;
      for(const {mesh,indices} of support){
        for(const index of indices){
          mesh.getVertexPosition(index,v).applyMatrix4(mesh.matrixWorld);
          floor=Math.min(floor,v.y);
        }
      }
      assert.ok(floor>-.006&&(clip.name==='Run forward'||floor<.012),label+' ground contact '+floor);
    }
    mixer.stopAllAction();
    count++;
  }
  mixer.clipAction(clips[0]).reset().play();
  mixer.update(0);
  const layer=createConversationLayer({actor,rigRoot:scene,reference:fit,data:bank});
  for(const key of Object.keys(bank.gestures)){
    if(key==='listen')layer.listen();
    else if(key==='talk')layer.speaking(true);
    else layer.begin(key);
    for(let j=0;j<bank.gestures[key].duration*30;j++){
      layer.restore();
      mixer.update(1/30);
      layer.apply(1/30);
      feet.forEach((name,k)=>assert.ok(p(name).distanceTo(planted[k])<.001,row.id+' '+key));
      assert.ok(Number.isFinite(p('R_Hand').length()),row.id+' '+key);
    }
    layer.restore();
    layer.close();
    gestures++;
  }
}
console.log('PASS',roster.length,'rigs,',count,'clips,',gestures,'gesture checks');
