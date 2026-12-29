// Run after build.py, optionally supply a standalone Web package directory.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const folder=path.resolve(process.argv[2]||'dku-online','native');
const d=require(folder+'/pack/campus.json');
const {Motion}=require(folder+'/motion.mjs'),{terrain}=require(folder+'/site.mjs');
const {blank,restore,mainKey}=require(folder+'/save.mjs');
const grids=Object.fromEntries(Object.keys(d.scenes).map(k=>[k,fs.readFileSync(folder+'/pack/'+k+'.stand')]));
const raw=require('node:zlib').gunzipSync(fs.readFileSync(folder+'/pack/landmarks.bin'));
const ext=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
const spans=JSON.parse(execFileSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'),['-c',`
import sys, json, numpy as np
sys.path.insert(0,'tools/native')
from ring49 import Drive
r=Drive()
print(json.dumps(np.column_stack([r.pts,r.axis]).round(7).tolist()))
`],{maxBuffer:2e6}));
assert.deepEqual(spans[0],spans.at(-1));
const [u,v,a,b]=d.anchor,k=d.meterScale,w=d.scenes.campus.w;
const project=(x,z)=>[(x-a)*k+u,(z-b)*k+v];
const mask=grids.campus;
assert(mask.equals(fs.readFileSync('server/src/main/resources/geometry/campus.stand')));
const delta=require('../../tools/native/changes77.json');
assert.deepEqual(d.siteRecovery77,delta.closed);
let samples=0,total=0,longest=0;
for(const state of ['network','loaded']){
  const s=new Motion(d,{...grids});
  if(state==='loaded'){s.terrain=terrain(s,ext);s.grids.campus=s.terrain.bits;}
  else s.pendingSites=true;
  for(const [row,l,r] of [...delta.closed,...d.parkingRecovery80])for(let x=l;x<=r;x++){
    const old={...blank(s),x:x+.13,y:row-.23,plans:['study'],progress:['first'],saved:['resource:it-help']};
    const save=restore(s,{getItem:key=>key===mainKey?JSON.stringify(old):null});
    assert(!save.blocked && s.clear(save.j.x,save.j.y));
    assert.deepEqual(save.j,{...old,x:save.j.x,y:save.j.y});
    longest=Math.max(longest,Math.hypot(save.j.x-old.x,save.j.y-old.y)/k);
    total++;
  }
  for(const [x,z,ok] of [[-314,-68.37,false],[-281.66,-72.25,true],[-309.92,-79.66,true],[-313,-79.75,true]]){
    assert.equal(!!s.clear(...project(x,z)),ok);
  }
  if(state==='loaded'){
    for(const [x,h] of [[-334.47,.021],[-329.83,.203],[-328.43,.203],[-326.81,.021]]){
      assert(Math.abs(s.terrain.ground(x,-74.99)-h)<.0001);
    }
  }
  const speed=d.motion.run/d.motion.hz;
  for(const off of [0,-1.7,1.7])for(const dir of [1,-1]){
    const route=spans.map(([x,z,dx,dz])=>project(x-dz*off,z+dx*off));
    if(dir<0)route.reverse();
    [s.x,s.y]=route[0];
    for(let i=1;i<route.length;i++){
      const [x,y]=route[i],n=Math.ceil(Math.hypot(x-s.x,y-s.y)/speed);
      for(let j=n;j>0;j--)s.step((x-s.x)/(j*speed),(y-s.y)/(j*speed),true,0,state==='network');
      assert(s.scene==='campus' && Math.hypot(x-s.x,y-s.y)<.00001,
        JSON.stringify({state,dir,off,i,at:s.world(s.x,s.y),expected:s.world(x,y)}));
      samples++;
    }
    assert(Math.hypot(s.x-route[0][0],s.y-route[0][1])<.00001);
  }
}
assert.equal(total,4888+2*220);
console.log('PASS 12 laps',samples,'checkpoints with Motion.step,',total/2,'legacy positions per mode, max move',longest.toFixed(2),'m');
