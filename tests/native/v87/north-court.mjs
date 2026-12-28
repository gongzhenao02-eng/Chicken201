// Run after the web build. Check both the initial and streamed outdoor
// masks, then use all four original door IDs on the installed map.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {router} from '../../../dku-online/native/route.mjs';
import {installBoundary120} from '../../../dku-online/native/boundary120.mjs';
import {blank,recoverDoors,valid} from '../../../dku-online/native/save.mjs';
const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json'));
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const s=new Motion(data,grids);
const raw=gunzipSync(read('landmarks.bin'));
const meta=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
const site=terrain(s,meta);
installBoundary120(s);
s.stroll=true;
const [u,v,e,a]=data.anchor,k=data.meterScale;
const xy=(x,z)=>[u+(x-e)*k,v+(z-a)*k];
function check(x,z,open=true){
  assert.equal(s.clear(...xy(x,z),'campus'),open,'stand at '+[x,z]);
}
function start(x,z){
  s.travel.reset();
  const [i,j]=xy(x,z);
  Object.assign(s,{x:i,y:j,last:'',lock:'',scene:'campus',portal:false});
  assert(s.clear(i,j));
}
function walk(x,z,dx,dz,metres){
  start(x,z);
  const [i,j]=[s.x,s.y];
  for(let n=0;n<Math.ceil((metres+1)*data.motion.hz/data.cast.gaits.walk)&&Math.hypot(s.x-i,s.y-j)<k*metres;n++)
    assert.equal(s.step(dx,dz),'');
  assert(Math.hypot(s.x-i,s.y-j)>=k*metres,'walk from '+[x,z,dx,dz]);
}

const table=data.iris.campus;
// The only soccer destination is the stadium inside the eastern track.
const fields=Object.values(data.targets).filter(t=>t.cn==='足球场'||t.title==='Soccer Field');
assert.deepEqual(fields.map(t=>t.id),['place:soccer-field']);
const [stadium]=fields;
assert.equal(stadium.scene,'campus');
const [sx,sy]=xy(315.86,-138.86);
assert(Math.hypot(stadium.x-sx,stadium.y-sy)<k);
const courtTrees=Object.entries(table).filter(([name])=>name.startsWith('canopy'))
  .flatMap(([,rows])=>rows).filter(([x,,z])=>
    (x>29&&x<137&&z> -147&&z< -123)||(x>169&&x<248&&z> -158&&z< -131)||
    (x>139&&x<168&&z> -144&&z< -120));
assert(courtTrees.some(([x,,z])=>x===57.6&&z===-140.8));
assert(!courtTrees.some(([x,,z])=>x>60&&x<61.45&&z> -143&&z< -134));
for(const [x,z] of [[76,-96],[76,-100],[76,-104],[224,-104],[228,-104],[232,-104],
                     [162,-122],[166,-122],[144,-200],[144,-204],[144,-208]])
  assert(!table.fwLine.some(([u,,v])=>u===x&&v===z),'obsolete road mark '+[x,z]);
assert(!table.fwHatch.some(([x,,z])=>x===148&&z===-175));
const drain=table.fw43Slot.filter(([x,,z])=>x>144&&x<147&&z< -189.6&&z> -213.);
assert.equal(drain.length,9);
for(const [x,,,size] of drain)assert(Math.abs(x+size*.099-146.145)<.001);
// The two returns should ease feet down from the raised slabs to the
// site. Check the shipped quarter-metre contact samples. A stale road
// row would override these, even with the correct paving in the scene.
for(const [x0,step,profile] of [[146,-.25,[54,42,26,11,4]],[157.5,.25,[54,45,31,17,8,4]]]){
  for(const z of [-139.5,-138.75,-138]){
    const values=profile.map((_,i)=>{
      const x=x0+step*i,key=4*x*8192+4*z;
      assert.equal(site.ground(x,z),undefined);
      assert(!data.loop83.height[Math.round(2*z)]?.some(([a,b])=>a<=Math.round(2*x)&&Math.round(2*x)<=b));
      return data.cast.ground.find(([a,n])=>a<=key&&key<a+n)?.[2]??4;
    });
    assert.deepEqual(values,profile);
  }
}
assert(!table.fwZebra.some(([x,,z])=>x===-46&&z===-144));
for(const kind of ['rack','bicycle','parcel']){
  assert(!table[kind].some(([x,,z])=>x>96&&x<111&&z> -143&&z< -132),kind);
}
const studyDoors=[[42,-135.78],[35,-146],[39,-153.744],[46,-145.176]];
for(const installed of [false,true]){
  if(installed){s.terrain=site;s.grids.campus=site.bits;}
  // The pickup point and the dorm doors came from separate surveys. A
  // connected graph alone cannot tell if a pilot gets stuck on a column.
  const planner=router(data,installed?site.graph:data.nav),pilot=new Passage(s);
  const cage=data.targets['point:media-arts-cage'],court=data.targets['place:outdoor-basketball-court'];
  for(const [no] of studyDoors){
    const {outside}=data.doors.find(d=>d.no===no);
    for(const id of [cage.id,'resource:media-loans','resource:media-catalog',court.id,'place:library']){
      start(outside.east,-outside.north);
      const trip=planner.plan(s,id),label=[no,id,installed].join(' ');
      assert(pilot.start(trip),label);
      let event='';
      for(let n=0;n<50000&&!event;n++)event=pilot.tick();
      assert.equal(event,'arrived',label);
      assert.equal(s.scene,'campus',label);
      if(id==='place:library')assert(data.targets[id].doors.includes(trip.goal),label);
      const end=id==='place:library'?s.doors[trip.goal].outside:id===court.id?court:cage;
      assert(Math.hypot(s.x-end.x,s.y-end.y)<.02,label);
    }
  }
  for(const [x,,z] of courtTrees)check(x,z,false);
  // Along the narrow return on the west side of G's red study.
  walk(60.57,-143.1,0,1,9.7);
  walk(60.57,-133.4,0,-1,9.7);
  for(let x=-121;x<=-53;x+=.25)check(x,-90.8);
  for(let x=-117;x< -57;x+=.25)check(x,-151);
  for(const z of [-94.4,-146.8]){
    for(const x of [-113,-87,-60])check(x,z,false);
    for(const x of [-109.9,-65.7]){
      const side=z< -120?1:-1;
      for(const dx of [-.7,0,.7])walk(x+dx,z-side*4,0,side,8);
    }
  }
  // The north/south lawn rails are real. Walk across both open ends and
  // the former goals, including the old side returns, on both maps.
  for(const x of [-117.2,-56.8]){
    for(let z=-145.8;z<=-95.4;z+=.25)check(x,z);
  }
  for(const z of [-123.55,-120.6,-117.65]){
    walk(-118.1,z,1,0,64.5);
    walk(-53.6,z,-1,0,64.5);
  }
  for(const [x,z] of [[-46,-144],[-55.25,-152.04],[-60,-157.6],[-48.5,-166.23],
                       [107.577,-138],[99,-138],[105,-138],[116,-129.2],[116,-143.4],
                       [115,-126.58],[128,-145.7]])check(x,z);
  for(const [x,z] of [[-48.61,-153.46],[111,-144.4],[116,-128.1],[96,-134],
                       [68,-141],[100,-146],[115,-122.96],[125,-148.77],
                       [117.96,-148.39],[52.28,-114.93]])check(x,z,false);
  walk(129,-139.8,-1,0,28);
  walk(51.,-99.119,1,0,28.);
  walk(79.,-99.119,-1,0,28.);
  // The former planter also extended onto the verge beside the E/F
  // walk. Enter and leave the strip without an invisible last row.
  for(const row of [479,480])for(let col=1051;col<=1057;col++)
    assert(s.clear(col,row,'campus'),'old E/F verge '+[col,row]);
  for(const east of [61.8,63.,64.2]){
    walk(east,-102.,0,1,7.);
    walk(east,-95.,0,-1,7.);
  }
  // Follow the two staggered walks, crossing the new joints at both
  // ends of the tree strip. Neither map may allow a walk through a stem.
  for(const [x,z] of [[151.78,-135.49],[151.932,-127.639],[151.432,-123.912],[143.69,-138.55]])
    check(x,z,false);
  for(const [x,z,dx,dz,n] of [[148,-117,0,-1,20],[148,-138,1,0,7],[155,-120,0,-1,30],
                               [153.6,-166,0,1,28],[147.8,-121.45,1,0,8],[146,-138.3,1,0,20]]){
    walk(x,z,dx,dz,n);
    walk(x+dx*n,z+dz*n,-dx,-dz,n);
  }
  for(const [x,z,t,w] of [[71.83,-110.1305,.436588,7.74],[81.5595,-167.598,2.729203,8.21],
                          [221.46,-115.03,-.32,9],[225.0995,-176.8035,-2.736738,7.04],
                          [81.53,-88.93,2.68,8.4],[84.39,-192.73,.44,7.7],
                          [213.25,-94.26,-2.76,7.5],[210.66,-202.65,-.32,7.3]]){
    const c=Math.cos(t),r=Math.sin(t);
    const local=(a,d,open)=>check(x+c*a+r*d,z+c*d-r*a,open);
    for(const q of [-1,1])local(q*(w/2-.89),-.837,false);
    local(0,-3.,false);
    local(0,-1.65,true);
  }
  // Cross both wings in both directions, then follow each covered walk.
  for(const [x,z,dz] of [[55.5,-129.82,1],[105.44,-129.82,1],[59.6,-143.1,-1],[114.6,-143.1,-1]]){
    const length=dz>0?16.1:15.3;
    walk(x,z,0,dz,length);
    walk(x,z+dz*length,0,-dz,length);
  }
  walk(123.9,-125.76,-1,0,25);
  walk(136.2,-146.51,-1,0,25);
  check(190.,-135.88);
  for(const [x,z] of [[170.18,-135.887],[194.02,-154.094],[212.,-144.],
                       [243.,-149.],[224.6,-135.62],[205.5,-154.1]])check(x,z,false);
  for(const [x,z,dz,length] of [[189.74,-137.1,1,16.5],[232.65,-137.1,1,16.55],
                                [190.68,-152.58,-1,17.3]]){
    walk(x,z,0,dz,length);
    walk(x,z+dz*length,0,-dz,length);
  }
  walk(171.4,-133.65,1,0,36.);
  walk(174.,-156.16,1,0,28.);
  walk(172.,-147.73,1,0,52.);
  walk(234.15,-142.72,1,0,32.);
  const [x,y]=xy(-87,-94.4);
  const journal={...blank(s),x,y,progress:['first'],marker:data.doors[0].id};
  const saved=recoverDoors(s,journal);
  assert(valid(s,saved)&&s.clear(saved.x,saved.y));
  assert(Math.hypot(saved.x-x,saved.y-y)<k*2);
  assert.deepEqual(saved,{...journal,x:saved.x,y:saved.y});
  // These points were available only on the old streamed map.
  // Preserve the entire guest journal except its blocked coordinates.
  for(const [i,j] of [[680,370],[747,370],[674,386],[840,393],[841,393],[841,415],
                      [673,428],[841,449],[841,450],[673,475],[723,506],[723,507],[771,507],
                      ...Array.from({length:6},(_,r)=>[677,474+r])]){
    const old={...journal,x:i+.2,y:j-.2};
    const restored=recoverDoors(s,old);
    assert(valid(s,restored)&&s.clear(restored.x,restored.y),'old field journal '+[i,j,installed]);
    if(i===677)assert.deepEqual(restored,old,'open west lawn must keep the saved position');
    assert(Math.hypot(restored.x-old.x,restored.y-old.y)<k*2);
    assert.deepEqual(restored,{...old,x:restored.x,y:restored.y});
    assert.deepEqual(recoverDoors(s,restored),restored);
  }
}
const nav=router(data,site.graph);
for(const [no,face] of studyDoors){
  const d=data.doors.find(d=>d.no===no);
  assert(Math.abs(d.localAnchor[2]-face)<.00001);
  assert(Math.abs(d.sill.north+face)<.00001);
  assert.deepEqual(d.worldSill,d.sill);
  assert.equal(data.targets[d.id].y,d.outside.y);
  if(no===46||no===39)start(190.,-146.);
  else start(114,-139.8);
  const route=nav.plan(s,d.id);
  assert.equal(route.goal,d.id);
  assert(route.points.length>1);
  for(const [x,y] of route.points)assert(s.clear(x,y));
  for(const prompt of [false,true]){
    start(d.outside.east,-d.outside.north);
    let event='';
    if(prompt){
      assert.equal(s.doorHint()?.id,d.id);
      event=s.useDoor();
    }else{
      for(let i=0;i<160&&!event;i++)event=s.step(-d.dx,-d.dy);
    }
    assert.equal(event,d.id);
    assert.equal(s.scene,d.scene);
    assert.equal(s.useDoor(),d.id);
    assert.equal(s.scene,'campus');
    assert.deepEqual([s.x,s.y],[d.outside.x,d.outside.y]);
  }
}
console.log('PASS AB lawn, open ends, four paths, east stadium, SVB, eight exterior bays, E/F walk, seven through bays, saves, 40 guided walks and four doors');
