// Run after tools/native/build.py. Exercise the normal offline controller.
const assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
const native=path.resolve(__dirname,'../../dku-online/native');
const data=require('../../dku-online/native/pack/campus.json');
const {Motion}=require('../../dku-online/native/motion.mjs');
const {terrain}=require('../../dku-online/native/site.mjs');
const {router}=require('../../dku-online/native/route.mjs');
const {Passage}=require('../../dku-online/native/passage.mjs');
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,fs.readFileSync(path.join(native,'pack',k+'.stand'))]));
const s=new Motion(data,{...grids});
const glb=zlib.gunzipSync(fs.readFileSync(path.join(native,'pack/landmarks.bin')));
assert.equal(glb.length,glb.readUInt32LE(8));
const pack=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const survey=pack.scenes[0].extras;
const site=s.terrain=terrain(s,survey);s.grids.campus=site.bits;s.stroll=true;
const nav=router(data,site.graph),pilot=new Passage(s);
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
const ramp=(q,d)=>[26.622+(d-.043*q)/Math.hypot(1,.043),-172.896-(q+.043*d)/Math.hypot(1,.043)];
const foot=h=>.033+.637*(7.77-h)/6.48;
let err=0,samples=0;
const stops=[],blocked=[];
for(const q of [-3.96,-4.51,-3.41]){
  const check=d=>{
    const p=ramp(q,d),diff=Math.abs(ground(...p)-foot(d));
    if(!s.clear(...xy(...p)))blocked.push([q,d]);
    err=Math.max(err,diff);samples++;
    return Number(ground(...p).toFixed(4));
  };
  for(let j=0;j<7;j++){
    const h=check(7.77-j*1.08);
    if(q===-3.96)stops.push(h);
  }
  for(let i=0;i<=65;i++)check(Math.min(7.77,1.29+.1*i));
}
console.log('G26',stops,samples,'samples',err,'m max error',blocked.length,'blocked',blocked.slice(0,2));
assert(err<.03&&!blocked.length);
for(const q of [-3.96,-4.51,-3.41])for(const run of [false,true]){
  [s.x,s.y]=xy(...ramp(q,8.31));
  for(const d of [1.18,8.31]){
    const [x,y]=xy(...ramp(q,d));
    for(let i=0;i<500&&Math.hypot(x-s.x,y-s.y)>.15;i++){
      const dx=x-s.x,dy=y-s.y,l=Math.hypot(dx,dy);
      s.step(dx/l,dy/l,run);
      assert.equal(s.scene,'campus');
    }
    assert(Math.hypot(x-s.x,y-s.y)<.16,JSON.stringify({q,d,run,pos:s.world(s.x,s.y)}));
  }
}
console.log('PASS G26 walking and running, 12 traversals');

// V58 0812. The south entrance used to have handrails over a
// solid planter. Walk up the new ramp, turn onto the landing and return.
let maxDeviation=0;
for(const x of [-80.77,-80.5,-80.23]){
  for(let n=0;n<=62;n++){
    const z=74.5+n*.1;
    const deviation=Math.abs(ground(x,z)-(.64-.593*(z-74.5)/6.25));
    assert(s.clear(...xy(x,z)), 'AB ramp blocked '+[x,z]);
    maxDeviation=Math.max(maxDeviation,deviation);
  }
  for(const run of [false,true]){
    [s.x,s.y]=xy(x,81.21);
    for(const [a,b] of [[x,73.72],[-76.28,73.72],[x,73.72],[x,81.21]]){
      const [tx,ty]=xy(a,b);
      for(let j=0;j<400&&Math.hypot(tx-s.x,ty-s.y)>.15;j++){
        const dx=tx-s.x,dy=ty-s.y,l=Math.hypot(dx,dy);
        s.step(dx/l,dy/l,run);
        assert.equal(s.scene,'campus');
      }
      assert(Math.hypot(tx-s.x,ty-s.y)<.16,JSON.stringify({x,a,b,run,pos:s.world(s.x,s.y)}));
    }
  }
}
console.log('AB ramp max deviation',maxDeviation);
assert(maxDeviation<.015);

// T6 and T7 have physically separate sections. Reset only between
// sections, never between consecutive points of a single walk.
const {execFileSync}=require('node:child_process');
const ring=JSON.parse(execFileSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'),['-c',`
import sys, json
sys.path.insert(0,'tools/native')
from ring49 import Drive
r=Drive()
print(json.dumps([[round(x,3),round(z,3)] for x,y,z in
    [r.pt(t,0,0) for t in range(0,int(r.length),4)]+[r.pt(r.length,0,0)]]))
`],{encoding:'utf8'}));
assert.equal(ring.length,557);
assert.deepEqual(ring[0],ring.at(-1));
const roundTrip=pts=>pts.slice(1).concat(pts.slice(0,-1).reverse());
const trips={
  T1:[[166.11,242.45],[166.11,198.9],[166.11,161],[166.11,125],[179.2799,-7.1712]],
  T2:[[-367,-6.21],[-335,-6.21],[-333,-30],[-281.153,-152.83],[-261,-153],[-261,-161],[-261,-169]],
  T3:[[19,-226.57],[168,-233.1],[317.79,-233.16],[390.4,-143.28],[390.4,-20],[384,-20.064]],
  T4:[[-237,114.5],[-237,129],[-237,151],[-237,158.1],[-233.86,157.1]],
  T5:[[-318.9913,116.0462],[-319.7257,112.1141],[-320.3416,107.1407],[-319.955,104.0107],[-322.5889,104.5191],[-319.955,104.0107],[-320.2088,96.9305]],
  T6A:[[-230.2,-21.7],[-211.45,-21.7],[-211.45,-24.25],[-204.34,-24.25],[-187.8,-24.25],[-183.09,-22.68],[-158.36,-23.64]],
  T6B:[[-211.45,-81],[-211.45,-57.15],[-211.45,-50.88],[-207.7,-50.88]],
  T7B:[[-147.8,110.84],[-147.8,105.73],[-147.25,92.23],[-147.25,90.8],[-134.16,90.8]],
  Ring:ring,Link:[ring.at(-4),ring[0],ring[3]]
};
const res={};
function place([x,z]){[s.x,s.y]=xy(x,z);s.scene='campus';s.lock='';s.last='';s.travel.reset();pilot.cancel()}
function attempt(name,pts){
  let previous=pts[0],walked=0,legs=0,frames=0;
  const stops=[],marks=[],loc=()=>s.world(s.x,s.y).map(x=>+x.toFixed(3));
  const trace=[];
  place(pts[0]);trace.push(loc());
  for(const p of pts){
    const [a,b]=xy(...p);
    if(!s.clear(a,b))stops.push(p.map(x=>+x.toFixed(2)));
  }
  const msg={stops,walked,legs,frames,marks,trace};
  res[name]=msg;
  if(stops.length){console.log(name,'blocked endpoints',stops.length,stops.slice(0,5));return}
  const seq=roundTrip(pts);
  for(const p of seq){
    const [x,y]=xy(...p);
    const route=nav.plan(s,{scene:'campus',x,y});
    if(!pilot.start(route)){console.log(name,'no plan',previous,p);msg.failed=p;break}
    let result='',ticks=0;
    while(!result&&ticks++<30000){
      const a=s.x,b=s.y;
      result=pilot.tick();
      msg.frames++;
      if(!(msg.frames%15))trace.push(loc());
      const delta=Math.hypot(s.x-a,s.y-b)/k;
      assert(delta<=3.65/data.motion.hz+.001&&s.scene==='campus');
      msg.walked+=delta;
    }
    if(result!=='arrived'||Math.hypot(s.x-x,s.y-y)>.77){
      console.log(name,result,'failed',previous,p,loc());msg.failed=p;break
    }
    marks.push(loc());previous=p;msg.legs++;
  }
  console.log(name,msg.legs,seq.length,msg.walked.toFixed(2));msg.walked=+msg.walked.toFixed(3);
}

function direct(name,pts){
  const seq=roundTrip(pts);
  place(pts[0]);
  const msg=res[name]={stops:[],walked:0,legs:0,frames:0,marks:[],trace:[]};
  for(const p of seq){
    const [x,y]=xy(...p);
    for(let i=0;i<1250&&Math.hypot(s.x-x,s.y-y)>.18;i++){
      const a=s.x,b=s.y,len=Math.hypot(x-a,y-b);
      s.step((x-a)/len,(y-b)/len,false);
      msg.frames++;msg.walked+=Math.hypot(s.x-a,s.y-b)/k;
      if(msg.frames%15===0)msg.trace.push(s.world(s.x,s.y));
      assert(s.scene==='campus');
    }
    if(Math.hypot(s.x-x,s.y-y)>.19){console.log('blocked',p,s.world(s.x,s.y));msg.failed=p;break}
    msg.legs++;msg.marks.push(s.world(s.x,s.y));
  }
  console.log(name,msg.legs,seq.length,msg.walked.toFixed(2));
}
for(const [id,pts] of Object.entries(trips)){
  if(id==='T6A'||id==='Ring')direct(id,pts);
  else attempt(id,pts);
}

// The direct manual traverse must also work as a sequence of tap targets.
attempt('T6-guided',trips.T6A);
// The old end point was on the granite cap at z=-21.726. Reach the
// opposite bank in both directions while keeping the curb impassable.
assert.equal(s.clear(...xy(-183.09,-21.7)),false,'east cap');
assert.equal(s.clear(...xy(-183.09,-22.68)),true,'east walking line');
for(const [key,row] of Object.entries(res)){
  assert.deepEqual(row.stops,[],key);
  assert.equal(row.legs,roundTrip(key==='T6-guided'?trips.T6A:trips[key]).length,key);
}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(res));
