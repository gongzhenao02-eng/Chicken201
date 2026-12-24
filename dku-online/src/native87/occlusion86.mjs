import * as T from 'three';
import {step} from './trim85.mjs';

// A wall here is a verified *pair of triangles*, never the footprint of a
// building. Require exact complementary corners and the very same diagonal.
// This deliberately leaves archways, setbacks and unmatched seams open.
function walls(node,box,output){
  const g=node.geometry,m=node.material,profile=m.uniforms?.profile26?.value;
  if(!profile||profile.x>=18||m.transparent||!m.depthWrite||!m.depthTest||
     !m.isRawShaderMaterial||m.side!==T.DoubleSide||g.groups.length||
     g.drawRange.start||g.drawRange.count!==Infinity||box.max.y<3.5||
     box.max.y-box.min.y<2.7||Math.max(box.max.x-box.min.x,box.max.z-box.min.z)<6)return;
  const p=g.attributes.position,ids=g.index,world=node.matrixWorld.elements;
  // Only direct scale and translation: reject the tilted entrance and
  // all off-axis walls instead of rounding them onto a city grid.
  if(!p||p.count>12000||world[1]||world[2]||world[4]||world[6]||world[8]||world[9])return;
  const n=ids?ids.count:p.count,match=new Map();
  const sx=world[0],sy=world[5],sz=world[10];
  for(let i=0;i<n;i+=3){
    const a=ids?ids.getX(i):i,b=ids?ids.getX(i+1):i+1,c=ids?ids.getX(i+2):i+2;
    const ay=p.getY(a),by=p.getY(b),cy=p.getY(c),min=Math.min(ay,by,cy),max=Math.max(ay,by,cy);
    const height=(max-min)*sy;
    if(height<2.7||max*sy+world[13]<3.5)continue;
    const ax=p.getX(a),bx=p.getX(b),cx=p.getX(c);
    const az=p.getZ(a),bz=p.getZ(b),cz=p.getZ(c);
    const x=ax===bx&&ax===cx;
    if(!x&&!(az===bz&&az===cz))continue;
    const u=x?az:ax,v=x?bz:bx,w=x?cz:cx,lo=Math.min(u,v,w),hi=Math.max(u,v,w);
    const width=(hi-lo)*(x?sz:sx);
    if(width<6||width*height<38)continue;
    if((u!==lo&&u!==hi)||(v!==lo&&v!==hi)||(w!==lo&&w!==hi)||
       (ay!==min&&ay!==max)||(by!==min&&by!==max)||(cy!==min&&cy!==max))continue;
    const mask=(1<<((u===lo?0:1)+(ay===min?0:2)))|
      (1<<((v===lo?0:1)+(by===min?0:2)))|(1<<((w===lo?0:1)+(cy===min?0:2)));
    const missing=15^mask;
    if(missing!==1&&missing!==2&&missing!==4&&missing!==8)continue;
    const key=[x,x?ax:az,lo,hi,min,max].join(',');
    const other=match.get(key)||0;
    if(!(other&(missing===1?8:missing===8?1:missing===2?4:2))){
      match.set(key,other|missing);
      continue;
    }
    match.delete(key);
    const at=x?ax*sx+world[12]:az*sz+world[14];
    const left=x?lo*sz+world[14]:lo*sx+world[12],right=left+width;
    // Above all fragment cut-outs on the ground plane. Also exclude a
    // margin at every edge, including below slab joints and roof seams.
    const bottom=Math.max(.11,min*sy+world[13]),top=max*sy+world[13];
    if(bottom>=top-.5)continue;
    const bounds=new T.Box3(new T.Vector3(x?at:left,bottom,x?left:at),
                            new T.Vector3(x?at:right,top,x?right:at));
    output.push({node,x,at,left,right,bottom,top,bounds,area:width*height,eye:m.uniforms.campus_eye26});
  }
}
function shown(o){
  for(let p=o;p;p=p.parent)if(!p.visible)return false;
  return true;
}
// For a candidate volume strictly behind a wall, project all eight
// corners through the eye onto that wall. Testing inverse slopes gives
// the same extrema without per-box divisions or an NDC singularity.
function covered(box,eye,list,n){
  const a=box.min,b=box.max;
  for(let i=0;i<n;i++){
    const v=list[i],x=v.x;
    const d0=x?a.x-eye.x:a.z-eye.z,d1=x?b.x-eye.x:b.z-eye.z;
    const near=v.pos?d0:-d1,far=v.pos?d1:-d0;
    if(near<v.distance+.28)continue;
    if(a.y-eye.y<v.down*(v.down>0?far:near)||b.y-eye.y>v.up*(v.up>0?near:far))continue;
    if((x?a.z-eye.z:a.x-eye.x)<v.lo*(v.lo>0?far:near)||
       (x?b.z-eye.z:b.x-eye.x)>v.hi*(v.hi>0?near:far))continue;
    return true;
  }
  return false;
}

export function campusOcclusion(model,batches){
  const screen=[],sources=[],rows=[],active=[],changed=[];
  const instance=new T.Matrix4(),scratch=new T.Box3();
  function track(o,box){
    rows.push({o,box,start:0,count:0});
  }
  model.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||
       !o.geometry?.attributes?.position||o.name.startsWith('Campus finish · '))return;
    const g=o.geometry;
    if(!g.boundingBox)g.computeBoundingBox();
    const box=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    const before=screen.length;
    if((o.layers.mask&1)||o.userData.packed86!==undefined)walls(o,box,screen);
    if(screen.length!==before)sources.push({o,first:before,end:screen.length});
    else if(o.layers.mask===1)track(o,box.expandByScalar(.04));
  });
  for(const o of Object.values(batches)){
    if(o.instanceMatrix.count===1&&o.layers.mask===1&&o.material.name==='Relief'&&
       o.geometry.boundingBox&&o.geometry.boundingSphere?.radius>1)track(o,null);
  }
  const restore=()=>{
    for(let i=0;i<changed.length;i++){
      const r=changed[i];
      r.o.visible=true;r.o.geometry.setDrawRange(r.start,r.count);
    }
    changed.length=0;
  };
  function apply(cam,frustum){
    if(changed.length)restore();
    const eye=cam.position;
    if(!cam.isPerspectiveCamera||!model.visible||eye.y<.68||cam.layers.mask!==1)return;
    const m=cam.matrixWorldInverse.elements;
    active.length=0;
    for(let i=0;i<sources.length;i++){
      const {o,first,end}=sources[i];
      if(!shown(o)||!o.material.visible||(!(o.layers.mask&1)&&!o.userData.packed86)||
         (o.frustumCulled&&!frustum.intersectsObject(o)))continue;
      for(let j=first;j<end;j++){
        const v=screen[j],x=v.x;
        const d=v.at-(x?eye.x:eye.z),dist=Math.abs(d),t=x?eye.z:eye.x;
        if(dist<=cam.near+.6||dist>143||!frustum.intersectsBox(v.bounds))continue;
        const pad=.09+dist*.001;
        let left=v.left+pad,right=v.right-pad;
        const bottom=v.bottom+pad,top=v.top-pad;
        const cut=v.eye?.value;
        if(!cut)continue;
        // The gameplay shader can dissolve parts of a wall in front of
        // the player. Clip to its fully opaque half, with extra clearance.
        if(cut.w>0){
          const axis=x?-m[8]:m[0],slope=x?m[0]:-m[8];
          const limit=-.55-(v.at-(x?cut.x:cut.z))*axis;
          if(Math.abs(slope)<1e-7){if(limit<.02)continue;}
          else{
            const edge=(x?cut.z:cut.x)+limit/slope;
            if(slope>0)right=Math.min(right,edge);
            else left=Math.max(left,edge);
          }
        }
        if(right<=left+.25||top<=bottom+.25)continue;
        // All points in the rectangle must survive the near/far planes.
        const axis=x?m[2]:m[10],along=x?m[10]:m[2];
        const z=axis*v.at+m[14];
        if(z+Math.max(bottom*m[6],top*m[6])+Math.max(left*along,right*along)>-cam.near-.08||
           z+Math.min(bottom*m[6],top*m[6])+Math.min(left*along,right*along)<-cam.far+.1)continue;
        v.pos=d>0;v.distance=dist;
        v.lo=(left-t)/dist;v.hi=(right-t)/dist;
        v.down=(bottom-eye.y)/dist;v.up=(top-eye.y)/dist;
        const shift=Math.max(left-t,t-right,0);
        v.score=(right-left)*(top-bottom)/(dist*dist+shift*shift);
        active.push(v);
      }
    }
    if(!active.length)return;
    active.sort((a,b)=>b.score-a.score);
    const n=Math.min(12,active.length);
    for(let i=0;i<rows.length;i++){
      const r=rows[i],o=r.o,g=o.geometry;
      if(!o.visible||g.userData.waiting86||!shown(o))continue;
      let box=r.box;
      if(!box){
        if(o.count!==1||!g.boundingBox)continue;
        o.getMatrixAt(0,instance);
        box=scratch.copy(g.boundingBox).applyMatrix4(instance).expandByScalar(.08);
      }
      if(!frustum.intersectsBox(box))continue;
      const {start,count}=g.drawRange;
      if(!count)continue;
      if(covered(box,eye,active,n)){
        changed.push(r);r.start=start;r.count=count;
        o.visible=false;
      }else{
        const groups=o.userData.trim86;
        if(!groups||!g.index||start%step||!Number.isFinite(count))continue;
        let l=start/step,h=Math.ceil((start+count)/step);
        while(l<h&&covered(groups[l],eye,active,n))l++;
        while(l<h&&covered(groups[h-1],eye,active,n))h--;
        const stop=Math.min(h*step,start+count);
        if(l*step===start&&stop===start+count)continue;
        changed.push(r);r.start=start;r.count=count;
        if(l>=h)o.visible=false;else g.setDrawRange(l*step,stop-l*step);
      }
    }
  }
  return {apply,restore};
}
