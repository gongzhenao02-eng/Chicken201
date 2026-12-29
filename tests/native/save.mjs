import {Motion} from '../../dku-online/native/motion.mjs';
import {blank,valid,restore,persist,mainKey,periodicSave} from '../../dku-online/native/save.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='dku-online/native/pack/';
const d=JSON.parse(fs.readFileSync(root+'campus.json'));
const s=new Motion(d,Object.fromEntries(Object.keys(d.scenes).map(k=>[k,fs.readFileSync(root+k+'.stand')])));
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const j=blank(s);
assert(valid(s,j));
for(const invalid of [{version:3},{owner:'PLAYER'},{token:'secret'},{x:-10},{scene:'library'},{lang:'fr'},{seen:['constructor']},{saved:[{}]},{plans:['a'.repeat(514)]},{zoom:0},{avatar:'../'}]){
  assert(!valid(s,{...j,...invalid}));
}
j.plans.push('test');j.saved.push('resource:it-help');
persist(s,j,storage);
const door=d.doors.find(d=>d.scene==='library');
Object.assign(s,{x:door.inside.x,y:door.inside.y,scene:door.scene,last:door.id});
persist(s,j,storage);
assert.deepEqual(restore(s,storage).j,j);
assert.throws(()=>persist(s,j,{getItem:storage.getItem,setItem:()=>{throw Error('full');}}));
assert.deepEqual(restore(s,storage).j,j);
store.set(mainKey,'{');
assert.equal(restore(s,storage).j.scene,'campus');
assert(restore(s,storage).blocked);
assert.throws(()=>persist(s,j,storage));
assert.equal(store.get(mainKey),'{');
store.set(mainKey,'{"version":99}');
assert(restore(s,storage).blocked);
assert.equal(restore(s,storage).j.saved.length,0);
console.log('Web guest persistence, write failure, recovery, future schema, malformed and owner refusal OK');
const {progress}=await import('../../dku-online/native/tasks.mjs');
const q=blank(s);
q.progress=d.tasks.map(t=>t.id);
q.saved.push('resource:library','club:heart');
const events=['talk:npc:south-guard','mark:place:library','enter:library','talk:npc:library-it','read:resource:it-help','observe:point:tower',
  'talk:npc:library-librarian','sit:library','talk:facility:library-booking','read:resource:room-booking','talk:npc:innovation-project','plan:study',
  'talk:npc:ccte-reception','talk:club:heart','talk:club:heart','talk:club:acg','talk:club:ai','talk:npc:cctw-services','read:mail','observe:point:lake'];
for(const e of events)progress(d,q,e);
assert.deepEqual(q.stamps,['first-footsteps','study-explorer','beyond-classroom']);
assert(valid(s,q));
fs.writeFileSync('build/native/app/tasks-test.json',JSON.stringify({events,progress:q.progress,stamps:q.stamps}));
console.log('3 quest rewards, held bookmarks and duplicate club dialogue OK');

// Restoring a guest by the west stone screen must not reset their
// progress, even on a cold launch before the 3D landmark pack loads.
{
  let recovered=0;
  for(const [l,t,r,b] of d.adminRecovery75){
    for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
      const v={...blank(s),x:x+.26,y:y-.23,plans:['study'],saved:['resource:it-help']};
      assert(!s.clear(v.x,v.y,'campus'));
      const files=new Map([[mainKey,JSON.stringify(v)],[mainKey+'.bak',JSON.stringify(blank(s))]]);
      const reader={getItem:key=>files.get(key)??null};
      const result=restore(s,reader);
      assert(!result.blocked&&valid(s,result.j));
      assert.deepEqual(result.j,{...v,x:l-1});
      assert.equal(files.get(mainKey),JSON.stringify(v));
      recovered++;
    }
  }
  assert.equal(recovered,223);
  const beyond={...blank(s),x:1357,y:751};
  assert(!s.clear(beyond.x,beyond.y,'campus'));
  assert(restore(s,{getItem:key=>key===mainKey?JSON.stringify(beyond):null}).blocked);
  console.log('PASS west screen journal recovery',recovered);
}

// Zero is a valid callback handle. Check cancellation, coalescing, fallback
// and reading current position at flush time (no stale account snapshots).
{
  let id=0,position=14;
  const pending=new Map(),writes=[],record=()=>writes.push(position);
  const task=periodicSave(record,{
    requestIdleCallback(fn,opts){
      assert.equal(opts.timeout,900);
      pending.set(id,fn);return id++;
    },
    cancelIdleCallback(handle){assert(pending.delete(handle));}
  });
  task.queue();task.queue();
  assert.equal(pending.size,1);task.cancel();task.cancel();
  assert.equal(pending.size,0);assert.deepEqual(writes,[]);
  task.queue();position=19;
  const [flush]=pending.values();pending.clear();flush();
  assert.deepEqual(writes,[19]);
  task.queue();assert.equal(pending.size,1);task.cancel();
  position=33;periodicSave(record,{}).queue();
  assert.deepEqual(writes,[19,33]);
  console.log('Periodic save cancellation, coalescing and synchronous fallback OK');
}
