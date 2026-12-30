import * as T from 'three';
import {groundFeet} from './student-ik.mjs';
import {wrap} from './stride.mjs';

// The authoritative peer map belongs to Pond. This cache may be discarded at
// any time. Never stop processing a peer's network state when skipping a pose.
export function remoteCast({s,j,world,people,spawn,drop,paint,dress,ground,stride,student,mask122}){
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.39);
  const spec=s.data.cast,clips=spec.clips;
  const body={};
  if(student){
    const ids=new Set(student.source.skeleton.bones.slice(0,30).map(b=>b.name));
    for(const [name,clip] of Object.entries(student.clips)){
      if(!['walk','run','idle','wave','jump','land','nod','shake','clap','salute','talk','celebrate','dance','fold','think','look','point'].includes(name))continue;
      body[name]={...clip,keys:Object.fromEntries(Object.entries(clip.keys).filter(([k])=>ids.has(k.replace(/[@#]$/,''))))};
    }
  }
  let stagger=0;
  const cfg={footIK:true,lock:true};
  function update(keep,x,z,cam,dt,pixels){
    if(!s.peers?.size)return;
    const here=s.ab?.active()?s.ab.here()?.k:null;
    const eco=s.prefs?.quality==='low'||s.prefs?.quality==='mobile';
    const clock=stride.clock,range=eco?56:104;
    if(cam)frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    // Consent determines the outfit at every distance. Budget only the
    // expensive pose updates, never the clothing or profile of a peer.
    const detailed=new Set();
    if(student&&s.shareStudent){
      const choices=[];
      for(const p of s.peers.values()){
        if(!p.costume||p.sceneId!==s.scene)continue;
        const [xx,zz]=s.world(p.a,p.b),d=Math.hypot(xx-x,zz-z);
        const radius=d-(people.get('peer-'+p.id)?.near122?1.05:0);
        if(radius<(eco?3.8:6.5)&&(!cam||frustum.intersectsSphere(sphere.set(sphere.center.set(xx,ground(xx,zz)+p.lift+1,zz),1.39))))
          choices.push([radius,p.id]);
      }
      choices.sort((a,b)=>a[0]-b[0]);
      for(const [,id] of choices.slice(0,eco?2:5))detailed.add(id);
    }
    let index=0;
    for(const r of s.peers.values()){
      if(r.sceneId!==s.scene||here!=null&&r.level!=null&&r.level!==here)continue;
      const k='peer-'+r.id;
      let o=people.get(k);
      const [a,b]=s.world(r.a,r.b),dist=Math.hypot(x-a,z-b);
      const reach=range+(o?5:0);
      const base=dist<=reach?ground(a,b):0;
      const pos=sphere.center.set(a,base+r.lift+.98,b);
      const visible=dist<=reach&&(!cam||cam.layers.isEnabled(0)&&frustum.intersectsSphere(sphere));
      if(!visible){
        // Avoid reallocation at the frustum edge. Detached skeletons do not
        // participate in the world matrix walk or the reflection pass.
        if(o&&clock-o.lastVisible<1.65){
          if(o.pivot.visible){o.pivot.visible=false;world.remove(o.pivot);o.tag.hidden=true;}
          keep.add(k);
        }
        continue;
      }
      const custom=!!(student&&s.shareStudent&&r.costume);
      const id=custom?r.costume.id:(typeof r.avatar==='string'&&Object.hasOwn(s.data.avatars,r.avatar)?r.avatar:'01-qinghe');
      if(o&&(o.id!==id||o.requested122!==custom)){drop(k);o=null;}
      if(!o){
        o=spawn(k,id,custom);o.requested122=custom;
        o.remote=body;o.profile=cfg;
        o.start=++stagger%31/31;
        o.phase=o.start;
        o.tag=document.createElement('span');o.tag.className='pondTag';document.body.append(o.tag);
        o.probe=(px,pz)=>{
          const u=s.data.meterScale;
          return ground(px,pz)+s.travel.platform(o.a+(px-o.pivot.position.x)*u,o.b+(pz-o.pivot.position.z)*u,s.scene)-o.pivot.position.y;
        };
      }
      if(!o.pivot.visible){world.add(o.pivot);o.pivot.visible=true;o.last='';}
      keep.add(k);o.lastVisible=clock;o.a=r.a;o.b=r.b;o.near122=detailed.has(r.id);
      const [vx,vz,,vertical,dash,,land,,floor]=r.travel;
      const speed=Math.hypot(vx,vz);
      const moved=o.last?Math.hypot(a-o.lastX,b-o.lastZ):0;
      o.lastX=a;o.lastZ=b;
      // Keep the overlap aid continuous and keyed by the remote id: another
      // player leaving must not move this student to the other side.
      const right=String(r.id).charCodeAt(String(r.id).length-1)%2;
      let offset=.78*(right?-1:1)*(1-T.MathUtils.smoothstep(dist,.05,1.04));
      // Prevent the overlap aid shifting a remote student into a wall or through a railing.
      if(offset&&here!=null){
        const field=s.ab.field,p=field.sample(a,-b,r.travel[8]);
        const q=p&&field.move(p,offset,0);
        if(!q||q.k!==here||Math.abs(q.x-a-offset)>.01||Math.abs(q.z-p.z)>.1)offset=0;
      }
      o.pivot.position.set(a+offset,base+r.lift,b);
      const yaw=r.yaw||0;
      o.pivot.rotation.y=o.last?o.pivot.rotation.y+wrap(yaw-o.pivot.rotation.y)*(1-Math.exp(-dt*16)):yaw;
      const event=r.action,clip=event&&student?.clips[event.name];
      const live=clip&&event.age<clip.seconds&&!(s.hidePeers||vertical)?event.name:'';
      const wave=!!((r.wave||live==='wave')&&!s.hidePeers);
      const act=speed>2?'run':r.walk||speed>.12?'walk':'idle';
      const walking=act!=='idle';
      // Post-interpolation distance is authoritative for the local picture.
      if(walking&&moved<.45)o.phase=(o.phase+moved/(clips[act].stride*o.pivot.scale.y))%1;
      const phase=walking?o.phase:(clock/(body.idle||clips.idle).seconds+o.start)%1;
      const far=cam?.isPerspectiveCamera?Math.max(1,pos.applyMatrix4(cam.matrixWorldInverse).z*-1):1;
      const size=cam?.isPerspectiveCamera?Math.min(pixels,innerHeight*cam.projectionMatrix.elements[5]*.92/far):pixels;
      const level=size>(eco?270:180)?2:size>(eco?102:79)?1:0;
      const near=level===2&&dist<(eco?3.9:6.4)&&(!custom||o.near122);
      const hz=near?60:level===2?36:level===1?(eco?15:24):size>35?12:7.5;
      o.fade122=1-T.MathUtils.smoothstep(dist,range-6,range);
      if(o.personal){
        const mat=o.personal.material;
        if(!mat.alphaHash){mat.alphaHash=true;mat.needsUpdate=true;}
        mat.opacity=o.fade122;
      }else mask122?.(o);
      const bucket=Math.floor(clock*hz+o.start);
      const air=vertical?1:land?2:0;
      const motion=!walking&&live&&!wave&&(custom||body[live])?live:'';
      const name=motion||(!student&&wave?'wave':act);
      const at=motion?event.age/clip.seconds:phase;
      o.peerStep=!o.last||name!==o.last||bucket!==o.bucket||wave!==o.wave||o.air!==air||o.level!==level;
      if(o.peerStep){
        const reset=!o.last||clock-o.stepped>.45||moved>.45;
        const span=reset?1:Math.max(dt,clock-o.stepped);
        if(wave&&!o.wave)o.waveStart=clock-(live==='wave'?event.age:0);
        o.bucket=bucket;o.stepped=clock;o.air=air;o.level=level;o.wave=wave;
        o.travel={vertical,dash,land};
        o.spot.position.y=.032+(floor-r.lift)/o.pivot.scale.y;
        o.spot.visible=level>0||!eco&&size>44;
        if(o.personal){
          const look=r.costume;
          o.profile=look.cfg;o.expression=look.mood;o.outfit=look.look;
          o.pivot.scale.setScalar((spec.people[id].heightScale||1)*o.profile.height);
          o.speed=speed;
          o.travel.height=r.lift;o.travel.floor=floor;
          o.layer=wave?'wave':walking&&['point','salute'].includes(live)?live:'';
          if(o.layer)o.layerStart=live?clock-event.age:o.waveStart;
          dress(o,walking,name);
        }
        paint(o,name,at,span,[15,66,150][level]);
        if(!o.personal&&near&&!motion&&student&&!vertical&&o.joints.ToeL){
          groundFeet(o,{phase,gait:walking,stationary:!walking,grounded:true,dt:span,clock,contact:body[act].contact?.L?.[1]??.52,
            reset:reset||!o.wasNear,preview:false,release:o.age<.074,lift:r.lift-floor},o.probe);
        }
        o.wasNear=near&&!vertical;
      }
      const label='❧ '+(s.hidePeers?'':r.name)+(wave?' ✋':'');
      if(o.label!==label){o.label=label;o.tag.textContent=label;}
      const margin=-(index++%4)*24;
      if(o.margin!==margin){o.margin=margin;o.tag.style.marginTop=margin+'px';}
      o.hideTag=size<35&&!wave;
    }
  }
  return update;
}
