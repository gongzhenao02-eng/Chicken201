// Standalone topology, save handling, route and ground checks. No browser required.
const assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
const native=path.resolve(__dirname,'../../dku-online/native');
const data=require('../../dku-online/native/pack/campus.json');
const {Motion}=require('../../dku-online/native/motion.mjs');
const {terrain}=require('../../dku-online/native/site.mjs');
const {router}=require('../../dku-online/native/route.mjs');
const {Passage}=require('../../dku-online/native/passage.mjs');
const {blank,restore,valid,mainKey,persist,settleJournal}=require('../../dku-online/native/save.mjs');
const grids=Object.fromEntries(Object.keys(data.scenes).map(k=>[k,fs.readFileSync(path.join(native,'pack',k+'.stand'))]));
const base=new Motion(data,grids),s=new Motion(data,{...grids});
const glb=zlib.gunzipSync(fs.readFileSync(path.join(native,'pack/landmarks.bin')));
assert.equal(glb.length,glb.readUInt32LE(8));
const pack=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const survey=pack.scenes[0].extras;
const site=s.terrain=terrain(s,survey);s.grids.campus=site.bits;s.stroll=true;
const nav=router(data,site.graph),pilot=new Passage(s);
const [u,v,e,f]=data.anchor,k=data.meterScale;
const xy=(x,z)=>[u+(x-e)*k,v+(z-f)*k];
let checks={walked:0,reloads:0,freedCells:0,relocatedSaves:0,unchangedSaves:0,gridSquares:0,
            links:0,tiles:0,entryPaths:0,portalChecks:0,treadTests:0};
const near=(actual,expected,tolerance=.001)=>{
  assert.ok(Math.abs(actual-expected)<tolerance,actual+' vs. '+expected);
};
// Simulate a cold start with a fresh save on a previously blocked tile.
// The actual application reads the journal *before* installing the pack.
const pending=new Motion(data,{...grids});
pending.pendingSites=true;
function roundTrip(x,y){
  const input={...blank(pending),x:x+.27,y:y-.09,progress:['first'],stamps:['crest'],plans:['多看一眼']};
  const fresh=new Map([[mainKey,JSON.stringify(input)],[mainKey+'.bak',JSON.stringify(blank(pending))]]);
  const storage={getItem:k=>fresh.get(k)??null,setItem:(k,v)=>fresh.set(k,v)};
  pending.pendingSites=true;
  let loaded=restore(pending,storage);
  assert.equal(loaded.blocked,false);
  assert.deepEqual(loaded.j,input,'A fresh journal fell through to the older backup');
  Object.assign(pending,{x:input.x,y:input.y,scene:'campus'});
  persist(pending,loaded.j,storage);
  assert.deepEqual(JSON.parse(fresh.get(mainKey)),input);
  // Install normally. A player in the new cross passage keeps exact coordinates.
  pending.terrain=site;
  pending.grids.campus=site.bits;
  site.relocate(pending);site.relocate(loaded.j);settleJournal(pending,loaded.j);
  assert.ok(valid(pending,loaded.j)&&pending.clear(pending.x,pending.y));
  assert.deepEqual(loaded.j,input);
  assert.deepEqual(restore(pending,storage),{blocked:false,j:input});
  // Repeat with an unavailable pack and with a journal imported afterwards.
  pending.terrain=null;pending.grids.campus=grids.campus;pending.pendingSites=true;
  loaded=restore(pending,storage);
  assert.deepEqual(loaded.j,input);
  settleJournal(pending,loaded.j);
  assert.ok(valid(pending,loaded.j)&&pending.clear(pending.x,pending.y));
  assert.ok(Math.hypot(pending.x-input.x,pending.y-input.y)<5);
  assert.deepEqual(loaded.j,{...input,x:pending.x,y:pending.y});
  assert.deepEqual(restore(pending,storage),loaded);
  persist(pending,loaded.j,storage);
  assert.deepEqual(JSON.parse(fresh.get(mainKey+'.bak')),input);
  pending.pendingSites=true;
  checks.reloads++;
}
// Every modified stand cell must be represented once in the route graph.
// The old map and non-campus scenes must still be independently usable.
const {tiles,coords,extra,arcs}=site.graph;
const [first,last]=data.scenes.campus.slice;
const coverage=new Map();
const width=data.scenes.campus.w;
const ids=extra.concat(Array.from({length:last-first},(_,i)=>first+i)).filter(i=>tiles[i]);
const active=new Set(ids);
for(const id of ids){
  const [a,b,c,d]=tiles[id];
  if(c<1147||a>1394||d<955||b>1101)continue;
  checks.tiles++;
  for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){
    const i=y*width+x;
    assert.ok(!coverage.has(i),'Duplicate navigation rectangles at '+x+','+y);
    assert.ok(s.clear(x,y),'A route enters a barrier at '+x+','+y);
    coverage.set(i,id);
  }
}
for(let y=963;y<=1093;y++)for(let x=1152;x<=1388;x++){
  const id=width*y+x;
  checks.gridSquares++;
  assert.equal(s.clear(x,y,'campus',true),base.clear(x,y),'Online prediction must retain the server grid');
  assert.equal(coverage.has(id),s.clear(x,y),'Grid mismatch '+x+','+y);
  if(!base.clear(x,y)){
    if(s.clear(x,y)){checks.freedCells++;roundTrip(x,y);}
    else assert.equal(valid(pending,{...blank(pending),x,y}),false,'Unrelated invalid cell allowed');
    continue;
  }
  const b=blank(base);
  Object.assign(b,{x,y,progress:['walk'],stamps:['old'],plans:['校名墙']});
  const store=new Map([[mainKey,JSON.stringify(b)]]);
  const backup={getItem:key=>store.get(key)??null,setItem:(key,x)=>store.set(key,x)};
  const {j,blocked}=restore(s,backup);
  assert.ok(!blocked&&valid(s,j)&&s.clear(j.x,j.y));
  assert.deepEqual(j,{...b,x:j.x,y:j.y});
  if(!s.clear(x,y)){
    checks.relocatedSaves++;
    // A save in the middle of a cabin must clear its short side.
    const inCabin=Math.abs(s.world(x,y)[0]-survey.entry.center[0])>40;
    assert.ok(Math.hypot(x-j.x,y-j.y)<(inCabin?6.2:5));
    Object.assign(s,{x:j.x,y:j.y});persist(s,j,backup);
    assert.deepEqual(JSON.parse(store.get(mainKey+'.bak')),b);
  }else{
    checks.unchangedSaves++;assert.equal(x,j.x);assert.equal(y,j.y);
  }
}
assert.equal(checks.reloads,checks.freedCells);
assert.ok(checks.freedCells>30&&checks.relocatedSaves>50,'Old and updated grids must be distinct');
const extraSet=new Set(extra);
for(const [a,b] of arcs){
  if(!extraSet.has(a)&&!extraSet.has(b))continue;
  const [x,y]=coords[a],[h,z]=coords[b];
  for(let j=1;j<150;j++){
    const t=j/150;
    assert.ok(s.clear(x+t*(h-x),y+t*(z-y)),'An inserted link intersects an obstacle');
  }
  checks.links++;
}
for(const [a,b] of data.nav.ports){
  for(const id of [a,b])if(id>=first&&id<last)assert.ok(active.has(id));
}
const t=survey.tower,p=t.pitch;
for(let i=0;i<t.tiles[0];i++)for(let j=0;j<t.tiles[1];j++){
  const x=t.center[0]+(i+.5-t.tiles[0]*.5)*p,z=t.center[2]+(j+.5-t.tiles[1]*.5)*p;
  const c=Math.min(5,1+Math.min(i,t.tiles[0]-1-i)+Math.min(j,t.tiles[1]-1-j));
  near(site.ground(x,z),t.floor+c*t.rise,.018);
  checks.treadTests++;
}
for(const a of [-1,1]){
  assert.ok(s.clear(...xy(e+a*3.28,f)));
  assert.ok(s.clear(...xy(e,f+a*2.14)));
  for(const b of [-1,1])assert.ok(!s.clear(...xy(e+a*3.28,f+b*2.14)));
}
const spot=(x,z)=>{
  [s.x,s.y]=xy(x,z);s.scene='campus';s.lock='';s.last='';s.travel.reset();pilot.cancel();
  return s.clear(s.x,s.y);
};
function walk(A,B,strict=false){
  const [x,y]=xy(...B);
  if(!spot(...A)||!s.clear(x,y)){
    if(strict)throw Error('Bad endpoint '+JSON.stringify([A,B]));return;
  }
  const route=nav.plan(s,{scene:'campus',x,y});
  assert.ok(pilot.start(route),JSON.stringify([A,B]));
  let result,ticks=0;
  while(!result&&ticks++<4800)result=pilot.tick();
  assert.equal(result,'arrived','Blocked at '+JSON.stringify([A,B,s.world(s.x,s.y)]));
  assert.ok(Math.hypot(s.x-x,s.y-y)<.772,JSON.stringify([A,B,s.world(s.x,s.y)]));
  checks.walked++;return route.points.length;
}
assert.equal(walk([166.1,242.5],[166,199],true),2);
assert.equal(walk([166,161],[166,125],true),2);
assert.equal(walk([e,f-8],[e,f+8],true),2);
assert.equal(walk([e-8,f],[e+8,f],true),2);
// The same walk used to hit the old tower in local guide mode. Actual
// multiplayer must still stop at the same place as the unmodified V55 grid.
const peer=new Motion(data,{...grids,campus:site.bits});
peer.terrain=site;
for(const player of [peer,base]){
  [player.x,player.y]=xy(e-8,f);
  for(let i=0;i<200;i++)player.step(1,0,false,k*2,true);
}
near(peer.x,base.x);near(peer.y,base.y);
assert.ok(peer.world(peer.x,peer.y)[0]<e-4);
for(let i=0;i<36;i++)for(let j=0;j<8;j++){
  const a=2*Math.PI*i/36,b=a+Math.PI+.123*j;
  walk([e+9*Math.cos(a),f+9*Math.sin(a)],[e+5.9*Math.cos(b),f+5.9*Math.sin(b)]);
}
for(const x of [-33,-29,-24,-16,-4,0,8,20,31])for(const z of [-31,-20,-3,0,19,34]){
  if(walk([e+x,199],[e+z,164]))checks.entryPaths++;
}
assert.ok(checks.entryPaths>=25);
checks.approaches=0;
const [cx,,cz]=survey.entry.center;
for(const sign of [-1,1]){
  for(const [m,d] of survey.entry.approach){
    assert.ok(!s.clear(...xy(cx+sign*m,cz+d)));
  }
  for(const offset of [22.2,23.7,24.6,30.3,35.7,39.45]){
    const lane=cx+sign*offset;
    if(offset<26)assert.equal(walk([lane,cz+21.73],[lane,cz+1.33],true),2);
    else assert.equal(walk([lane,cz+7],[lane,cz-5.8],true),2);
  }
  for(const origin of [28,32,36,39.5,43,44.8,47.1]){
    for(const end of [26,30,32,36,39,41,43,48]){
      if(walk([cx+sign*origin,cz+7.24],[cx+sign*end,cz-8.3]))checks.approaches++;
    }
  }
  const eye={x:cx+sign*44.04,y:1.5,z:cz+4.8};
  const d=site.cameraLimit(eye,0,-1,.17,5.5);
  assert.ok(d>1.1&&d<2.3,'Camera has to stop before the dark glass');
}
assert.ok(checks.approaches>75);
// Sample the analytic contact height at both bends, the kerbs, the grates,
// the straight approach and the full pedestrian crossing.
const drive=survey.entry.drive;
checks.roadHeights=0;
const heightsAt=[
  [drive.inner-.53,.054],[drive.inner-.1,.062],[drive.inner+.11,.043],
  [drive.centre,.043],[drive.outer-.19,.043],[drive.outer+.13,.053]
];
for(const sign of [-1,1]){
  for(let k=0;k<=96;k++){
    const angle=Math.PI*k/192;
    for(const [r,h] of heightsAt){
      const x=cx+sign*(drive.axis+r*Math.cos(angle)),z=cz+drive.turn+r*Math.sin(angle);
      near(site.ground(x,z),h);checks.roadHeights++;
    }
  }
  for(const r of [29.8,31.5,34.2,35.9]){
    for(const a of [-9.4,-4.2,-1.36,1.23,12.5,19.11,19.21,19.53,22,23.47]){
      near(site.ground(cx+sign*r,cz+a),a===19.21 ? .044 : .043);
      checks.roadHeights++;
    }
  }
}
for(const x of [-2,-1,0,1,2]){
  for(let i=0;i<=180;i++){
    const z=cz+drive.turn+drive.inner+.003+i*.049;
    near(site.ground(cx+x,z),.043);checks.roadHeights++;
  }
  walk([cx+x,214],[cx+x,195],true);
}

for(const [x,z] of [[166,125],[166,161],[166,147]])walk([166,199],[x,z],true);
for(const door of data.doors.filter(o=>o.id.includes('kunshan-observatory'))){
  const [x,z]=s.world(door.trigger.x,door.trigger.y);
  assert.ok(spot(x,z+door.dy*2));
  let event;
  for(let i=0;i<180&&!event;i++)event=s.step(-door.dx,-door.dy,false,k*2.1,true);
  assert.equal(event,door.id);assert.equal(s.scene,door.scene);
  assert.ok(s.clear(s.x,s.y));
  assert.ok(site.ground(x,z)>1.42);
  s.scene='campus';checks.portalChecks++;
}
assert.equal(checks.portalChecks,2);
for(let i=0;i<3;i++){
  const z=survey.entry.center[2]+survey.entry.flagZ;
  assert.ok(!s.clear(...xy(survey.entry.center[0]+(i-1)*survey.entry.pitch,z)));
}
for(const r of [3,5,7,9,10.7]){
  const u=survey.dome;
  const q=Math.max(0,(r-u.crest)/(u.bank-u.crest));
  near(site.ground(u.center[0]+r,u.center[2]),u.base+(u.curb-u.base)*q*(.44+.56*q));
}
assert.ok(site.ground(166,180)>site.ground(166,189)+.76);
const {relief}=survey.entry;
const heights=Buffer.from(relief.values,'base64');
checks.reliefPoints=0;
for(let i=0;i<heights.length;i+=7)if(heights[i]>110){
  const x=relief.left+i%relief.w/relief.cells,z=relief.top+Math.floor(i/relief.w)/relief.cells;
  near(site.ground(x,z),(189.78-z)*survey.entry.grade+heights[i]*.002);
  checks.reliefPoints++;
}
assert.ok(checks.reliefPoints>1000);
console.log(JSON.stringify(checks));

// Cross-check the generated Godot overlay against the live Web motion data.
const godot=path.resolve(native,'../../build/native/app/pack');
const manifest=JSON.parse(fs.readFileSync(path.join(godot,'sites58.json'),'utf8'));
assert.equal(manifest.revision,data.contentRevision);
assert.ok(!pack.images?.length && !pack.textures?.length);
const copy=Buffer.from(grids.campus);
for(const [offset,value] of manifest.replace)copy[offset]=value;
assert.ok(copy.equals(site.bits),"Web and Godot masks differ");
assert.deepEqual(site.graph.extra,manifest.extra.map(([id])=>id));
assert.deepEqual(site.graph.arcs,manifest.arcs);
const {createWorldDirector}=require('../../dku-online/native/npc-director/world-runtime.mjs');
const defaults=require('../../dku-online/native/pack/npc-defaults.json').npcs;
const cast=require('../../dku-online/native/npc-director/assets/cast.json');
const director=createWorldDirector({motion:s,defaults,cast,storage:{getItem:()=>null,setItem:()=>{}}});
assert.equal(director.all().length,26);
for(const r of director.all()){
  const {home,mode,waypoints}=r.n.movement;
  assert.ok(director.clear(home,r.scene),r.n.id);
  if(mode==='roam'){
    const path=[home,...waypoints,home];
    for(let i=1;i<path.length;i++)assert.ok(director.clearSegment(path[i-1],path[i],r.scene),r.n.id);
  }
}
let groundcover=0;
for(const name of Object.keys(data.landscape57.groundcover)){
  for(const [x,,z] of data.iris.campus[name]){
    assert.ok(!Number.isFinite(site.ground(x,z)),name+' overlaps a landmark at '+[x,z]);
    groundcover++;
  }
}
console.log('PASS V58 shared collision and navigation, 26 guides and',groundcover,'groundcover placements');
