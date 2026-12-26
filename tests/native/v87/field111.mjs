// Real campus masks and door logic, with the fieldhouse model read directly
// from source so room edits can be checked before repacking the portable build.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {blank,persist,restore,valid} from '../../../dku-online/native/save.mjs';
import {
 sports,stations,stops,stairs,ninth,inside,limits,footprints,
 installCourt,writeCard,readCard
} from '../../../dku-online/src/native87/playbook111.mjs';

const read=file=>readFileSync(new URL('../../../dku-online/native/pack/'+file,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,new Uint8Array(read(id+'.stand'))]));
const s=new Motion(data,grids),raw=grids[sports],original=raw.slice(),court=installCourt(s);
const {w,h,doors:ids}=data.scenes[sports],doors=ids.map(id=>s.doors[id]);
const point=(x,z)=>Math.round(x*k)+Math.round(z*k)*w;
const open=(g,i)=>!!(g[i>>3]&1<<(i&7));
const levels=[1,2,3,4,5],masks=[];
assert.equal(doors.length,3);assert.equal(court.raw,raw);
assert.equal(court.level,1);assert(!court.active());assert.equal(court.layout,null);
assert.equal(new Set(stops.map(p=>p.id)).size,stops.length);
for(const stop of stops){
  assert(stop.label.every(v=>v.trim()));
  assert.doesNotMatch(stop.label[1],/\p{Script=Han}/u);
  assert(stop.spot.every(Number.isFinite));
}
for(const [index,required] of [
  'main stairs arc pool volley hoops desk kit meet','squash dance dojo yoga',
  'track rail row spin lift stretch','table line flight'
].entries()){
  for(const id of required.split(' ')){
    const stop=stops.find(v=>v.id===id);
    assert(stop&&(stop.level||1)===index+1,'Missing '+id+' on '+(index+1)+'F');
  }
}
assert(!stops.some(v=>v.id===ninth.id||v.id===inside.id));
assert.equal(inside.level,5);
assert.deepEqual(stations.slice(0,3).map(v=>v.max),[600,300,400]);

// First test the Q/door interaction itself, not just spawn coordinates.
for(const door of doors){
  Object.assign(s,{scene:'campus',x:door.outside.x,y:door.outside.y,lock:'',last:''});
  s.travel.reset();
  assert.equal(s.doorHint()?.id,door.id);
  assert.equal(s.useDoor(),door.id);assert.equal(s.scene,sports);
  assert.equal(s.x,door.inside.x);assert.equal(s.y,door.inside.y);assert(court.active());
  assert.equal(s.doorHint()?.id,door.id);
  assert.equal(s.useDoor(),door.id);assert.equal(s.scene,'campus');
  assert.equal(s.x,door.outside.x);assert.equal(s.y,door.outside.y);assert(!court.active());
}
assert.equal(s.useDoor(),doors.at(-1).id);
const last=s.last;

// Ordinary four-neighbour walking only. A pair of blocked diagonal corners
// must never count as a route. No graph from the game's navigator is used.
function flood(grid,start){
  assert(open(grid,start),'Blocked starting point '+start);
  const seen=new Uint8Array(w*h),queue=[start];seen[start]=1;
  for(let n=0;n<queue.length;n++){
    const i=queue[n],x=i%w;
    for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w]){
      if(j<0||j>=w*h||seen[j]||!open(grid,j))continue;
      seen[j]=1;queue.push(j);
    }
  }
  return seen;
}
const first=doors[0].inside;
const publicArea=flood(raw,Math.round(first.x)+w*Math.round(first.y));
let traversable=0,visited=0;
for(const n of levels){
  court.select(n);assert.equal(court.layout.level,n);
  const grid=grids[sports];masks[n]=grid;
  assert.notEqual(grid,raw);
  const landings=stops.filter(q=>(q.level||1)===n);
  if(n===1)landings.push(ninth,...doors.map(d=>({id:d.id,spot:[d.inside.x/k,d.inside.y/k]})));
  else landings.push(n===5?inside:stairs);
  const origin=n===5?inside:stairs;
  const area=flood(grid,point(...origin.spot));
  for(const {id,spot:[x,z]} of landings){
    assert(s.clear(x*k,z*k),'Blocked '+id+' on '+n+'F at '+[x,z]);
    assert(area[point(x,z)],'Unreachable '+id+' on '+n+'F at '+[x,z]);visited++;
  }
  if(n===1){
    const staff=Object.values(data.targets).filter(v=>v.scene===sports&&v.kind==='NPC');
    assert.equal(staff.length,2);
    for(const npc of staff){
      let approached=false;
      for(let i=0;i<area.length&&!approached;i++)if(area[i]){
        const x=i%w,y=Math.floor(i/w);
        if(Math.hypot(x-npc.x,y-npc.y)>3*k)continue;
        s.x=x;s.y=y;approached=s.nearest()===npc.id;
      }
      assert(approached,'No interaction spot for '+npc.id);
    }
  }
  const fence=limits[n],boxes=footprints(n);
  for(const rect of boxes){
    const [l,r,t,b]=rect;
    assert(rect.length===4&&rect.every(Number.isFinite)&&r>l&&b>t,'Bad footprint '+rect);
    assert(!open(grid,point((l+r)/2,(t+b)/2)),'Walkable solid on '+n+'F '+rect);
  }
  let count=0;
  for(let i=0;i<w*h;i++){
    if(!open(grid,i))continue;
    assert(open(original,i),'New walkable cell on '+n+'F');
    // The old standing mask contains six enclosed desk-side pockets.
    // No new obstacle may divide the publicly accessible area.
    if(n===1&&!publicArea[i])continue;
    const x=(i%w)/k,z=Math.floor(i/w)/k;
    assert(area[i],'Unexpected isolated cell on '+n+'F at '+[x,z]);
    if(fence)assert(x>fence[0]&&x<fence[1]&&z>fence[2]&&z<fence[3]);
    count++;
  }
  traversable+=count;
  console.log('PASS floor',n,'connected cells',count,'landings',landings.length,'footprints',boxes.length);
}
assert.equal(new Set(masks.slice(1)).size,5);
assert.deepEqual(raw,original);
console.log('PASS three physical doors,',visited,'landings including the brass seam and hidden room,',traversable,'walkable cells');

// Records persist independently of the visit order. A zero still counts as
// a completed round. Only a better result changes an existing high score.
const prior=['gallery94/2/2026-12-25/1','stella108/15/2/5','secrets109/legacy','rooms101/30000000/1'];
const empty={records:[0,0,0],mask:0,letter:0};
for(const bad of ['601/0/0/1/0','0/301/0/2/0','0/0/401/4/0','1/0/0/0/0','1/1/0/1/0','0/0/0/2/1','-1/0/0/0/0','0/0/0/8/0','0/0/0/7/2','0/0/0/7/1/tail']){
  assert.deepEqual(readCard({progress:['field111/'+bad]}),empty,bad);
}
for(const [index,score] of [[0,-1],[0,601],[1,301],[2,401],[1,NaN],[2,10.5],[-1,0],[4,0],[.5,1],[NaN,0]]){
  const j={progress:prior.slice()};
  assert.equal(writeCard(j,index,score),false);assert.deepEqual(j.progress,prior);
}
for(const order of [[0,1,2],[2,0,1],[1,2,0],[0,2,1],[1,0,2],[2,1,0]]){
  const j={progress:prior.slice()};
  let mask=0;
  for(const idx of order){
    assert(!writeCard(j,3));
    assert(writeCard(j,idx,0));mask|=1<<idx;
    assert.equal(readCard(j).mask,mask);
  }
  assert(writeCard(j,3));assert(writeCard(j,3));
  for(const idx of order){
    assert(writeCard(j,idx,stations[idx].max));assert(writeCard(j,idx,1));
  }
  assert.deepEqual(readCard(JSON.parse(JSON.stringify(j))),{records:[600,300,400],mask:7,letter:1});
  assert.deepEqual(j.progress.slice(0,-1),prior);
}
const full={progress:Array(500).fill('previous')},before=full.progress.slice();
assert(!writeCard(full,0,100));assert.deepEqual(full.progress,before);
full.progress.pop();assert(writeCard(full,0,100));assert(writeCard(full,2,120));
assert.equal(full.progress.length,500);assert.deepEqual(readCard(full).records,[100,0,120]);
court.select(4);court.stamp(full);assert.equal(full.progress.length,500);
assert.deepEqual(readCard(full).records,[100,0,120]);
full.progress.shift();court.stamp(full);assert.equal(full.progress.length,500);
court.select(3);court.stamp(full);assert.equal(full.progress.length,500);
assert.equal(full.progress.at(-1),'fieldLevel111/3');
court.select(1);court.stamp(full);assert.equal(full.progress.length,499);

// Save and reopen each floor. Switching floors must not mutate the base mask
// or silently move an already valid visit, including the hidden room.
for(const n of levels){
  const saved={...blank(s),progress:prior.slice()};
  const [x,z]=(n===5?inside:stops.find(v=>(v.level||1)===n)).spot;
  const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  Object.assign(s,{scene:sports,x:x*k,y:z*k,last});court.select(n);
  assert(writeCard(saved,2,200));
  if(n===5)for(const id of [0,1,3])assert(writeCard(saved,id));
  court.stamp(saved);
  persist(s,saved,storage);
  const loaded=restore(s,storage);
  assert(!loaded.blocked);assert.deepEqual(loaded.j,saved);
  court.select(n===1?4:1);court.restore(loaded.j);
  assert.equal(court.level,n);assert.equal(s.grids[sports],masks[n]);
  assert.deepEqual(loaded.j,saved);assert(valid(s,loaded.j));
  assert.deepEqual(readCard(loaded.j).records,[0,0,200]);
  const old={...loaded.j,x:164*k,y:26.6*k};
  if(open(masks[n],point(164,26.6))){old.x=91*k;old.y=29*k;}
  assert(court.valid(old)&&!s.clear(old.x,old.y));
  const pos=[old.x,old.y];
  court.restore(old);assert(s.clear(old.x,old.y));assert.equal(old.last,last);
  assert.deepEqual(old.progress,saved.progress);
  let nearest=Infinity;
  for(let i=0;i<w*h;i++)if(open(masks[n],i))
    nearest=Math.min(nearest,(pos[0]-i%w)**2+(pos[1]-Math.floor(i/w))**2);
  assert.equal((old.x-pos[0])**2+(old.y-pos[1])**2,nearest);
  assert(!court.valid({...old,x:-100}));assert(!court.valid({...old,y:NaN}));
}
const elsewhere={...blank(s),progress:[...prior,'fieldLevel111/5']};
court.restore(elsewhere);assert.equal(court.level,1);
s.scene='campus';court.stamp(elsewhere);assert.deepEqual(elsewhere.progress,prior);
s.scene=sports;court.setSolo(false);assert.equal(s.grids[sports],raw);
assert(!court.active());assert.equal(court.layout,null);
Object.assign(s,{x:164*k,y:26.6*k,last});assert(s.clear(s.x,s.y));
court.setSolo(true);assert.equal(court.level,1);assert.equal(s.grids[sports],masks[1]);
assert(s.clear(s.x,s.y));assert.deepEqual(raw,original);
console.log('PASS all score orders, limits, replay, 500-entry cap, saved floors, old-position recovery and shared mask isolation');
