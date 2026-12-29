// Thresholds are static except while the player approaches or leaves one.
// Cache the closed pose once per scene. Only upload the changed pairs of panels.
import * as T from 'three';
export function thresholds(world,s,cast,director=null){
  const geo=new T.BoxGeometry(1,.045,.135),mat=new T.MeshStandardMaterial({color:0xe4bc74,roughness:.74});
  const strip=new T.InstancedMesh(geo,mat,2*s.data.doors.length);
  strip.frustumCulled=false;
  strip.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const m=new T.Matrix4(),levels=new Map(),scale=new T.Vector3();
  // Index the visual opening radius in world space once per scene. A walker
  // only visits doors touching their cell. Player collisions stay in Motion.
  const cells=new Map(),k=s.data.meterScale;
  const cell=v=>Math.floor(v*k/20);
  function approach(u,v){
    const candidates=cells.get(cell(u)+65536*cell(v));
    if(!candidates)return;
    for(const panel of candidates){
      const d2=((u-panel.x)**2+(v-panel.z)**2)*k*k;
      if(d2<panel.nearest)panel.nearest=d2;
    }
  }
  let scene='',panels=[];
  world.add(strip);
  return (dt)=>{
    strip.visible=!s.sight&&!s.ab?.active();
    if(!strip.visible)return;
    const rebuild=scene!==s.scene;
    if(rebuild){
      scene=s.scene;
      cells.clear();
      panels=s.data.scenes[scene].doors.map(id=>{
        const d=s.doors[id],out=scene==='campus',p=out?d.trigger:d.inside;
        const [x,z]=s.world(p.x,p.y),y=out?cast.ground(x,z)+.064:.006,u=d.width/s.data.meterScale/2;
        const base=new T.Matrix4().makeRotationY(Math.atan2(d.dx,d.dy)).scale(scale.set(u*.95,out?1:.16,out?1:.36));
        const panel={id,d,p,x,y,z,u,base,nearest:100};
        for(let a=cell(x-10/k);a<=cell(x+10/k);a++)for(let b=cell(z-10/k);b<=cell(z+10/k);b++){
          const key=a+65536*b;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(panel);
        }
        return panel;
      });
      strip.count=panels.length*2;
    }
    if(panels.length)director?.forEachTraveler(approach);
    let first=panels.length,last=-1;
    const mix=1-Math.exp(-dt*14);
    for(let i=0;i<panels.length;i++){
      const {id,d,p,x,y,z,u,base}=panels[i];
      const dist2=Math.min(panels[i].nearest,(s.x-p.x)**2+(s.y-p.y)**2);
      panels[i].nearest=100;
      const level=levels.get(id)||0;
      if(!rebuild&&!level&&dist2>=100)continue;
      const target=dist2>=100?0:Math.min(1,(10-Math.sqrt(dist2))/6);
      const v=Math.abs(target-level)<.0001?target:level+(target-level)*mix;
      if(!rebuild&&v===level)continue;
      levels.set(id,v);
      const t=u*(.5+v*.94);
      m.copy(base);
      strip.setMatrixAt(i*2,m.setPosition(x-t*d.dy,y,z+t*d.dx));
      strip.setMatrixAt(i*2+1,m.setPosition(x+t*d.dy,y,z-t*d.dx));
      first=Math.min(first,i);last=i;
    }
    if(last>=first){
      strip.instanceMatrix.addUpdateRange(32*first,32*(last-first+1));
      strip.instanceMatrix.needsUpdate=true;
    }
  };
}
