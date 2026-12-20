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
// The two entrance planes, the stone cut, the corner and the open
// rear portico exercise different parts of the same exported floor.
const pos=()=>s.world(s.x,s.y);
const at=(x,z)=>{s.scene='campus';s.lock='';s.returnVia=null;[s.x,s.y]=xy(x,z);assert.ok(s.clear(s.x,s.y),[x,z].toString())};
let frames=0,jump=0;
function walk(points,run,limit=.137){
  const [a,b]=points[0];
  at(a,b);
  let previous=ground(a,b);
  for(const [x,z] of points.slice(1)){
    let ok=false;
    // A long unobstructed court can exceed the old 28.8 m timeout.
    const [x0,z0]=pos(), budget=120+Math.ceil(Math.hypot(x-x0,z-z0)/.02);
    for(let n=0;n<budget;n++){
      const [p,q]=pos(),dx=x-p,dz=z-q,d=Math.hypot(dx,dz);
      if(d<.094){ok=true;break}
      s.step(dx/d,dz/d,run);
      assert.equal(s.scene,'campus','unexpected entry at '+[p,q]);
      const h=ground(...pos());
      jump=Math.max(jump,Math.abs(previous-h));
      assert.ok(Math.abs(previous-h)<limit,'floor step '+[p,q,previous,h]);
      previous=h;
      frames++;
    }
    assert.ok(ok,'blocked from '+points[0]+' towards '+[x,z]+' at '+pos());
  }
}
for(const [cx,cz,toe,mm,rise] of [[205.496,-224.386,2.952,113,126],[86.647,-214.392,2.987,46,122]]){
  const sample=Array.from({length:16},(_,j)=>(grid.get(Math.round(cx*4)*8192+Math.round((cz-toe-.5)*4)+j)||.004));
  const levels=[...new Set(sample.slice(0,13).map(v=>Math.round(1000*v)))];
  assert.deepEqual(levels,[0,1,2,3,4].map(i=>mm+i*rise),'riser heights '+cx);
  for(const q of [-1,1]){
    assert.ok(!s.clear(...xy(cx+q*2.043,cz-1.717)),'planted strip '+cx);
    for(const d of [.91,1.3,1.88,2.41,2.82,3.276]){
      assert.ok(s.clear(...xy(cx+q*.915,cz-d)),[cx,q,d].toString());
      assert.ok(Math.abs(ground(cx+q*.915,cz-d)-ground(cx,cz-d))<.001);
    }
  }
}
const routes=[
  // Walk through the changes of paving in 3812–3825. Both turning
  // directions must reach the centre of the tennis walk without a step.
  [[148,-206],[148,-187.77],[198,-187.77],[198,-181.86],[268.91,-181.86]],
  [[153.93,-156.1],[153.93,-178.74],[148,-178.74],[141,-178.74]],
  [[206.14,-187.8],[210.1,-195.83],[210.1,-200.36]],
  [[162.316,-229.03],[162.316,-223.612],[160.449,-223.612],[160.449,-214.461]],
  [[162.316,-229.03],[162.316,-223.612],[176.937,-223.612],[176.937,-209.101]],
  [[86.647,-221.556],[86.647,-215.843]],
  [[205.496,-228.992],[205.496,-225.837]]
];
for(const run of [false,true]){
  for(const path of routes){
    walk(path,run);
    walk([...path].reverse(),run);
  }
  for(const [no,a,b,dx,dz] of [[34,86.647,-221.556,0,1],[38,205.496,-228.992,0,1],[40,148.,-211.573,1,0]]){
    at(a,b);
    let entered='';
    for(let n=0;n<750 && s.scene==='campus';n++)entered=s.step(dx,dz,run);
    assert.equal(entered,data.doors.find(d=>d.no===no).id,'approach '+no+' at '+pos());
  }
}
console.log('PASS residence stair and corner walks in both directions and speeds',frames,jump);
