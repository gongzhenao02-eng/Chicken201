// Run after tools/native/build.py. Exercise the normal offline controller.
const assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
const native=path.resolve(__dirname,'../../dku-online/native');
const data=require('../../dku-online/native/pack/campus.json');
const {Motion}=require('../../dku-online/native/motion.mjs');
const {terrain}=require('../../dku-online/native/site.mjs');
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,fs.readFileSync(path.join(native,'pack',k+'.stand'))]));
const s=new Motion(data,{...grids});
const glb=zlib.gunzipSync(fs.readFileSync(path.join(native,'pack/landmarks.bin')));
assert.equal(glb.length,glb.readUInt32LE(8));
const pack=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const survey=pack.scenes[0].extras;
const site=s.terrain=terrain(s,survey);s.grids.campus=site.bits;s.stroll=true;
const [u,v,e,f]=data.anchor,k=data.meterScale;
const xy=(x,z)=>[u+(x-e)*k,v+(z-f)*k];
// Reproduce cast.ground against the release samples, including overrides.
const grid=new Map();
for(const [i,n,h] of data.cast.ground)for(let j=0;j<n;j++)grid.set(i+j,h*.001);
function ground(x,z){
  const survey=site.ground(x,z);
  if(survey!==undefined)return survey;
  const a=Math.floor(4*x),b=Math.floor(4*z),t=4*x-a,l=4*z-b,i=a*8192+b;
  const row=n=>(grid.get(n)??.004)*(1-t)+(grid.get(n+8192)??.004)*t;
  return row(i)*(1-l)+row(i+1)*l;
}
// The game coordinates of the old bench and notice sit on separate lines.
const layout=data.iris.campus;
for(const [name,rows] of Object.entries(layout)){
  if(!/^(canopy|fw50Wash|fwFineTree|fwLime|lantern|fwWhiteLamp|bench|posters|fwSign|fwSeatEdge|fw43SeatPlinth|fw43Grille|fw67SeatWave|fwPath390|fwPath380)/.test(name))continue;
  for(const [x,,z] of rows){
    assert(!(x>126&&x<381&&z>-10&&z<24.4),[name,x,z].join(' '));
  }
}
for(const [x,z] of [[153,-6],[165,-4],[370,0],[375,-2],[175.32,-8],[183.24,-8]]){
  assert(!s.clear(...xy(x,z)), 'basin or jamb '+[x,z]);
}
let samples=0,ticks=0,maxStep=0;
for(const z of [9,12.95,13.2,15,16.78,17.736,18.5,19,21,23]){
  for(let i=0;i<=2360;i++){
    const x=140+i*.1;
    assert(s.clear(...xy(x,z))&&Math.abs(ground(x,z)-.004)<.0001,'clear and level '+[x,z]);
    samples++;
  }
  for(const dir of [1,-1]){
    [s.x,s.y]=xy(dir>0?140:376,z);
    const n=Math.floor(236*data.motion.hz/data.cast.gaits.walk);
    for(let i=0;i<n;i++){
      const before=s.x;
      s.step(dir,0);
      assert(Math.abs((s.x-before)*dir/k-data.cast.gaits.walk/data.motion.hz)<1e-7,'interrupted '+[i,z]);
      ticks++;
    }
  }
}
for(const building of ['Community Center E','Sports Complex']){
  const door=data.doors.find(d=>d.active&&d.building===building&&d.dy===1);
  const x=door.localAnchor[0];
  [s.x,s.y]=xy(x,21);s.scene='campus';s.lock='';
  let last=ground(x,21);
  for(let i=0;i<2100&&s.scene==='campus';i++){
    s.step(0,-1);
    if(s.scene==='campus'){
      const h=ground(...s.world(s.x,s.y));
      maxStep=Math.max(maxStep,Math.abs(h-last));last=h;
    }
  }
  assert.equal(s.scene,door.scene,building);
}
assert(maxStep<.005);
console.log('East plaza OK', {samples,ticks,maxStep,doors:2});
