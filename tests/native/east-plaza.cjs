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
    // 3663: only the registered row along the far building is planted.
    if(/^(canopy4|fwLime|fw50Wash)$/.test(name)&&z>18&&z<20&&
       ((x>275.246&&x<317.883)||(x>322.293&&x<362.632)))continue;
    const apron=x>271.076&&x<294.04;
    const walkStart=x<216.631||apron?-10:-3.978;
    assert(!(x>126&&x<381&&z>walkStart&&z<24.4),[name,x,z].join(' '));
  }
}
for(const [x,z] of [[153,-6],[165,-4],[371,6],[375,3],[375,10],[368,10],[368,2],[175.32,-8],[183.24,-8]]){
  assert(!s.clear(...xy(x,z)), 'basin or jamb '+[x,z]);
}
let samples=0,ticks=0,maxStep=0;
// 3663/64. The pool occupies the eastern end of the green. Exercise
// the original walk on the west and BOTH full-length walks around it.
const lanes=[[-1.715,215,386],[9,140,366.2],[11.65,140,385],
  ...[12.43,12.95,13.2,13.5,13.9,14.4,15,15.52].map(z=>[z,140,376]),
  ...[16.78,17.736,18.5,19,21,23].map(z=>[z,140,274.91])];
for(const [x,z] of [[280.097,19.287],[342.962,18.793],[358.117,19.459],[361.763,6.091],
                    [386.246,3.336],[386.246,16.712]]){
  assert(!s.clear(...xy(x,z)), 'missing planted or solid footprint '+[x,z]);
}
for(const [z,from,to] of lanes){
  for(let i=0;i<=Math.round((to-from)*10);i++){
    const x=from+i*.1;
    assert(s.clear(...xy(x,z))&&Math.abs(ground(x,z)-.004)<.0001,'clear and level '+[x,z]);
    samples++;
  }
  for(const dir of [1,-1]){
    [s.x,s.y]=xy(dir>0?from:to,z);
    const n=Math.floor((to-from)*data.motion.hz/data.cast.gaits.walk);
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
  const start=building==='Sports Complex'?14.73:21;
  [s.x,s.y]=xy(x,start);s.scene='campus';s.lock='';
  let last=ground(x,start);
  for(let i=0;i<2100&&s.scene==='campus';i++){
    s.step(0,-1);
    if(s.scene==='campus'){
      const h=ground(...s.world(s.x,s.y));
      maxStep=Math.max(maxStep,Math.abs(h-last));last=h;
    }
  }
  assert.equal(s.scene,door.scene,building);
}
// The break in the two planted strips must still reach door 61.
const staff=data.doors.find(d=>d.no===61);
assert(staff.active);
for(const dx of [-.489,0,.489]){
  [s.x,s.y]=xy(staff.localAnchor[0]+dx,13.918);s.scene='campus';s.lock='';
  for(let j=0;j<720&&s.scene==='campus';j++)s.step(0,1);
  assert.equal(s.scene,staff.scene,'employee north approach');
}
assert(maxStep<.005);
console.log('East plaza OK', {samples,ticks,maxStep,doors:3});

// 3648, 3705 and 3727. Walk to the landing and back. The high end of
// the ramp and the stairs must coincide, while its handrails block shortcuts.
let rampTicks=0,rampRise=0;
for(const [x,z,X,Z] of [[258.7,-50.4,274.21,-50.4],[274.21,-54.73,274.21,-50.4],
                       [240.28,-55.7,240.28,-47.57],[383.91,-43.83,383.91,-2.11],
                       [214.16,-53.57,214.16,-1.802]]){
  for(const sign of [1,-1])for(const run of [false,true])for(const network of [false,true]){
    const travel=Math.hypot(X-x,Z-z),dx=sign*(X-x)/travel,dz=sign*(Z-z)/travel;
    const inc=data.cast.gaits[run?'run':'walk']/data.motion.hz;
    [s.x,s.y]=sign>0?xy(x,z):xy(X,Z);s.scene='campus';s.lock='';
    for(let i=0;i<Math.floor(travel/inc);i++){
      const [a,b]=s.world(s.x,s.y);
      s.step(dx,dz,run,0,network);
      const [u,v]=s.world(s.x,s.y);
      assert(s.scene==='campus'&&Math.abs(Math.hypot(u-a,v-b)-inc)<1e-7,'stalled '+[a,b,run,network]);
      const rise=Math.abs(ground(u,v)-ground(a,b));
      assert(rise<inc*.407+1e-6,'abrupt rise '+[a,b,u,v,rise]);
      rampRise=Math.max(rampRise,rise);rampTicks++;
    }
  }
}
for(const [x,z,h] of [[258.7,-50.4,.004],[261,-50.4,.082],[269,-50.4,.349],[274.21,-50.4,.411],
                       [240.12,-48,.316],[274,-53,.004],[383.89,-20,.004]]){
  assert(Math.abs(ground(x,z)-h)<.004,'height '+[x,z,ground(x,z)]);
}
for(const z of [-51.522,-49.294])for(let x=259.61;x<270.74;x+=.05){
  assert(!s.clear(...xy(x,z)),'rail '+[x,z]);
}
console.log('PASS sports walks', {rampTicks,rampRise});
