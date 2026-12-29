// Independent per-cell edges versus the merged geometry and continuous camera sweep.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {wallPlan,publicBoom,doorWall} from '../../../dku-online/native/hallways107.mjs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {Orbit} from '../../../dku-online/native/orbit.mjs';
const read=f=>readFileSync(new URL('../../../dku-online/native/pack/'+f,import.meta.url));
const campus=read('campus.stand');
const data=JSON.parse(read('campus.json')),k=data.meterScale;
let count=0,edges=0,runs=0,rays=0,before=0,doors=0;
for(const [scene,{w,h}] of Object.entries(data.scenes)){
  if(scene==='campus'||scene==='academic-building')continue;
  const mask=read(scene+'.stand'),orbit=new Orbit();
  function clear(x,z){
    const u=Math.round(x),v=Math.round(z),i=u+v*w;
    return u>=0&&u<w&&v>=0&&v<h&&!!(mask[i>>3]&(1<<(i&7)));
  }
  const s={data,scene,grids:{[scene]:mask},clear};
  const plan=wallPlan(mask,w,h),remaining=new Set();
  const key=(x,z,dx,dz)=>[x,z,dx,dz].join('/');
  for(const {axis,at,mid,length,normal} of plan){
    for(let j=0;j<length;j++){
      const a=mid-(length-1)/2+j,b=at-normal/2;
      const edge=axis?key(b,a,normal,0):key(a,b,0,normal);
      assert(!remaining.has(edge),scene+' duplicate '+edge);
      remaining.add(edge);
    }
  }
  const directions=[[0,-1],[0,1],[-1,0],[1,0]];
  let n=0;
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    if(!clear(x,z))continue;
    let boundary=false;
    for(const [dx,dz] of directions)if(!clear(x+dx,z+dz)){
      assert(remaining.delete(key(x,z,dx,dz)),scene+' missing boundary at '+x+','+z);
      boundary=true;edges++;
    }
    if(!boundary||n++%10)continue;
    s.x=x;s.y=z;
    for(let i=0;i<8;i++){
      const yaw=orbit.yaw=i*Math.PI/4,angle=.255,dx=Math.sin(yaw),dz=Math.cos(yaw);
      const length=publicBoom(s,{x:x/k,y:1.42,z:z/k},dx,dz,angle,5.35);
      const safe=d=>clear(x+dx*d*k*Math.cos(angle),z+dz*d*k*Math.cos(angle));
      function crosses(limit){
        for(let d=0;d<limit;d+=.04)if(!safe(d))return true;
        return !safe(limit);
      }
      if(crosses(orbit.boom(s,5.35,angle)))before++;
      assert(length>=0&&length<=5.35&&!crosses(length),scene+' boom at '+[x,z,i]);
      const high=publicBoom(s,{x:x/k,y:1.62,z:z/k},dx,dz,1.26,8);
      assert(1.62+high*Math.sin(1.26)<=5.121);
      rays++;
    }
  }
  assert.equal(remaining.size,0,scene);
  const mover=new Motion(data,{campus,[scene]:mask});
  mover.scene=scene;mover.fair=false;
  for(const door of data.doors)if(door.active&&door.scene===scene){
    const wall=doorWall(mask,w,h,door);
    assert(wall,door.id+' missing jamb');
    mover.x=wall.x-door.dx*.23;mover.y=wall.z-door.dy*.23;
    assert(mover.clear(mover.x,mover.y));
    assert.equal(mover.doorHint()?.id,door.id,'exit from wall '+door.id);
    assert.equal(mover.useDoor(),door.id);assert.equal(mover.scene,'campus');
    mover.scene=scene;
    assert(clear(door.inside.x,door.inside.y),door.id);doors++;
  }
  count++;runs+=plan.length;
}
assert.equal(count,23);assert(rays>1000&&before>0&&doors>=23&&runs<edges);
console.log('PASS public interiors',count,'door arrivals',doors,'grid edges',edges,'wall runs',runs,'camera rays',rays,'crossings at .04m samples',before,'-> 0, high-angle caps',rays);
