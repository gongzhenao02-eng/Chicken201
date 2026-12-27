import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {art} from './public-assets.mjs';
import {studentEnabled} from './student-profile.mjs';

// The first thirty indices also bind the classic face, wardrobe and action props.
// A failed optional upgrade must never make a saved character unplayable.
export async function loadStudent(parse=(loader,bytes)=>loader.parseAsync(bytes,'')){
  if(!studentEnabled())return null;
  try{
    const [response,motion]=await Promise.all([art('pack/student.bin'),art('pack/student-motion.json')]);
    if(!response.ok||!motion.ok)throw Error('Missing student bundle');
    const {clips,version}=await motion.json();
    if(version!==1||!['idle','walk','run','stairs','sprint','jump','land'].every(k=>clips[k]?.frames>0))throw Error('Incomplete motion library');
    const {scene}=await parse(new GLTFLoader(),await response.arrayBuffer());
    const parts={};
    scene.traverse(m=>{if(m.isSkinnedMesh){parts[m.name]=m;m.geometry.name='student/'+m.name;}});
    if(!parts.top0||!parts.face0m0)throw Error('Incomplete student skin');
    const source=parts.top0;
    const names=new Set(source.skeleton.bones.map(b=>b.name));
    for(const clip of Object.values(clips))for(const [k,track] of Object.entries(clip.keys)){
      if(!names.has(k.replace(/[@#]$/,''))||!track.length)throw Error('Unknown channel '+k);
      if(track.length===1)clip.keys[k]=Array(clip.frames+1).fill(track[0]);
      else if(track.length!==clip.frames+1)throw Error('Bad duration '+k);
    }
    let task;
    const skin={parts,source,clips,revision:0,disposed:false};
    skin.expand=()=>task??=(async()=>{
      try{
        const r=await art('pack/student-wardrobe.bin');
        if(!r.ok)throw Error('Missing extended wardrobe');
        const {scene}=await parse(new GLTFLoader(),await r.arrayBuffer());
        const next={};
        scene.traverse(m=>{
          if(!m.isSkinnedMesh)return;
          if(!compatible(skin,m)||m.skeleton.bones.length!==names.size)throw Error('Incompatible wardrobe');
          m.geometry.name='student/'+m.name;
          next[m.name]=m;
        });
        if(skin.disposed){for(const m of Object.values(next)){m.geometry.dispose();m.material.dispose();}return;}
        Object.assign(parts,next);skin.revision++;
      }catch(error){console.warn('Keeping the base wardrobe',error);}
    })();
    return skin;
  }catch(error){console.warn('Using the original wardrobe',error);return null;}
}
export function compatible(skin,src){
  const bones=skin?.source.skeleton.bones;
  return bones&&src.skeleton.bones.every((b,i)=>b.name===bones[i]?.name&&b.position.distanceTo(bones[i].position)<.0001);
}
