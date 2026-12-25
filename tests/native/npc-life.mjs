import {readFileSync} from 'node:fs';
import {Motion} from '../../dku-online/native/motion.mjs';
import {installGallery} from '../../dku-online/native/gallery94.mjs';
import {installResidences} from '../../dku-online/native/residences101.mjs';
import {router,guideDestination} from '../../dku-online/native/route.mjs';
import {createWorldDirector} from '../../dku-online/native/npc-director/world-runtime.mjs';
const read=n=>readFileSync('dku-online/native/pack/'+n);
const data=JSON.parse(read('campus.json'));
const motion=new Motion(data,Object.fromEntries(Object.keys(data.scenes).map(k=>[k,new Uint8Array(read(k+'.stand'))])));
const cast=JSON.parse(readFileSync('dku-online/native/npc-director/assets/cast.json'));
const defaults=JSON.parse(read('npc-defaults.json')).npcs;
const pack='asset-packs/43 character and animation pack/';
const assets='dku-online/native/npc-director/assets/';
const rigs=JSON.parse(readFileSync(pack+'cast.json'));
const deployed=JSON.parse(readFileSync(assets+'cast.json')).filter(c=>c.skinned);
if(JSON.stringify(deployed)!==JSON.stringify(rigs))throw Error('Unexpected runtime cast');
for(const c of rigs)if(!readFileSync(pack+c.file).equals(readFileSync(assets+c.file)))throw Error(c.id);
for(const name of ['gestures.json','campus-motion.glb']){
 if(!readFileSync(pack+'animations/'+name).equals(readFileSync(assets+name)))throw Error(name);
}
if(!defaults.every(n=>rigs.some(c=>c.id===n.cast)))throw Error('Guide missing from animation pack');
console.log('PASS 43 submitted rigs, motion donor and gesture bank match built Web assets.');
import {strict as assert} from 'node:assert';
import {gunzipSync} from 'node:zlib';
import {terrain} from '../../dku-online/native/site.mjs';
import {ask,characterContext,preference} from '../../dku-online/native/npc-director/src/chat.mjs';
const raw=gunzipSync(read('landmarks.bin'));
const site=terrain(motion,JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras);
motion.terrain=site;motion.grids.campus=site.bits;
const files=new Map();
const storage={getItem:key=>files.get(key),setItem:(key,v)=>files.set(key,v)};
const make=()=>{
  const d=createWorldDirector({motion,defaults,cast,storage});
  d.setPlanner(router(data,site.graph));
  return d;
};
const id='guide-south-gate',d=make(),row=d.get(id);
assert(defaults.every(n=>n.profile?.personality?.zh&&n.profile.interests?.en));
const player=[motion.scene,motion.x,motion.y,motion.last];
d.advanceTo('10:00');
d.tick(.1,{paused:true});
assert.equal(d.clock(),'10:00');
for(const [time,scene] of [['10:00','library'],['12:00','campus']]){
  d.advanceTo(time);
  let transfers=0;
  for(let i=0;i<3500;i++){
    const before=row.scene;
    d.tick(.1);
    if(before!==row.scene)transfers++;
    const [x,y]=d.coordinate(row.frame.position,row.scene);
    assert(motion.clear(x,y,row.scene),'walkable: '+row.scene+' '+x+','+y);
    assert(!row.retry,'blocked: '+row.scene+' '+x+','+y);
    if(i===500){
      d.saveLife();
      const loaded=make().get(id);
      assert.equal(loaded.scene,row.scene);
      assert(Math.abs(loaded.frame.position[0]-row.frame.position[0])<1e-5);
    }
  }
  assert.equal(row.scene,scene);
  assert.equal(transfers,1);
  assert.equal(row.route.done,true);
}
assert.deepEqual([motion.scene,motion.x,motion.y,motion.last],player);
for(const [time,who,scene] of [
 ['13:00','guide-library','library'],['15:00','guide-innovation-building','innovation-building'],
 ['17:00','guide-library','campus'],['18:00','guide-innovation-building','campus']
]){
  d.advanceTo(time);
  for(let i=0;i<2400;i++)d.tick(.1);
  assert.equal(d.get(who).scene,scene);
  assert(d.get(who).route.done);
}
const card=characterContext(d,row,'en',()=> 'South Gate');
const query={question:'What do you photograph?',row,card,memory:{},turns:[],online:true};
for(const request of [async()=>{throw Error('offline')},async()=>({ok:false,status:429}),
    async()=>({ok:true,json:async()=>({reply:null})}),async()=>({ok:true,json:async()=>({reply:{}})})]){
  const reply=await ask({...query,request});
  assert.equal(reply.source,'local');assert.match(reply.answer,/gateposts/);
}
let calls=0;
const request=async(url,opts)=>{
  calls++;
  assert.equal(url,'/api/npc/chat');assert.equal(opts.method,'POST');
  assert(!opts.headers.Authorization);
  return {ok:true,json:async()=>({reply:'Hi from the gate!'})};
};
await ask({...query,request,online:false});
assert.equal(calls,0);
assert.equal((await ask({...query,request})).source,'DeepSeek');
assert.equal(calls,1);
d.open(id);d.remember(preference('I prefer quiet places'));d.close();
assert.equal(d.memory(row).visits,1);
assert.equal(make().memory(row).preference,'quiet');
assert.equal(d.memory(d.get('guide-library')).preference,undefined);
d.loadLife('second');assert.equal(d.memory(row).visits,undefined);d.loadLife('guest');
assert.equal(d.memory(row).visits,1);
const patch=profile=>({version:3,characters:[{id,profile}]});
d.import(patch({ai:false,interests:{en:'Orchids'}}));
assert.equal(d.get(id).n.profile.interests.en,'Orchids');
assert.equal(d.export().npcs[0].profile.ai,false);
assert(!JSON.stringify(d.export()).includes('quiet places'));
await ask({...query,request,row:d.get(id)});
assert.equal(calls,1);
for(const invalid of [{apiKey:'forbidden'},{schedule:[{at:'27:00',activity:'invalid'}]},
  {schedule:[{at:'10:00',speed:0,activity:'invalid',destination:'home'}]},
  {schedule:[{at:'09:30',activity:'study',destination:{scene:'library',x:-1,y:5}}]}]){
  assert.throws(()=>d.import(patch(invalid)));
  assert.equal(make().get(id).n.profile.interests.en,'Orchids');
}
console.log('PASS character profiles, guest memory isolation, two-way Library travel, local replies, failure recovery and JSON import.');

// Run a continuous day in the built client, including offscreen actors and midnight.
const day=createWorldDirector({motion,defaults,cast});
globalThis.matchMedia=()=>({matches:false});
const gallery=installGallery(motion),dorm=installResidences(motion);
const exclusive=id=>id===gallery.door||!!dorm.gate(id);
const nav=router(data,site.graph,exclusive);
const crossed=new Set();
day.setPlanner({plan(actor,goal){
  const path=nav.guides.plan(actor,goal);
  for(const gate of path?.transfers??[]){
    assert(!exclusive(gate),'NPC entered a private hall through '+gate);
    crossed.add(gate);
  }
  return path;
}});
const roster=day.all();
assert.equal(roster.length,26);
assert.equal(new Set(roster.map(r=>r.n.cast)).size,26);
const logs=roster.map(r=>({scene:r.scene,entered:0,exited:0,seen:new Set(),distance:0,last:r.frame.position}));
const buildings=new Set();
for(let frame=0;frame<72000;frame++){
  day.tick(.1);
  for(const [index,r] of roster.entries()){
    const log=logs[index],p=r.frame.position;
    if(r.retry)assert.fail(r.n.id+' blocked at '+day.clock()+' in '+r.scene);
    if(log.scene!==r.scene){
      if(r.scene==='campus')log.exited++;
      else {
        assert.equal(log.scene,'campus');log.entered++;buildings.add(r.scene);
        const id=guideDestination(motion,day,r,nav);
        assert(id&&motion.doors[id].active&&!exclusive(id),'invalid timetable destination '+id);
        assert.equal(motion.doors[id].scene,r.scene);
        assert.equal(nav.plan(motion,id).goal,id);
      }
      log.scene=r.scene;
    }else if(p!==log.last){
      const meters=Math.hypot(p[0]-log.last[0],p[2]-log.last[2]);
      // An arrival finishes at the travel speed. Home patrols resume on subsequent frames.
      const speed=log.completed===r.stop?r.n.movement.speed:r.stop.speed??r.n.movement.speed;
      if(meters>speed*.1+.0001)assert.fail(r.n.id+' moved '+meters+' m at '+day.clock()+' (limit '+speed+' m/s)');
      if(r.scene==='campus')log.distance+=meters;
    }
    if(p!==log.last){
      const [x,y]=day.coordinate(p,r.scene);
      assert(motion.clear(x,y,r.scene),r.n.id+' entered a blocked tile');
    }
    log.last=p;
    log.completed=r.route?.done?r.stop:null;
    if(r.route?.done)log.seen.add(r.stop.at);
  }
}
for(const [i,r] of roster.entries()){
  const log=logs[i];
  assert.deepEqual(log.seen,new Set(r.stops.map(s=>s.at)),r.n.id+' missed a stop');
  assert(log.entered>=2&&log.entered===log.exited,r.n.id+' did not complete both visits');
  assert(log.distance>20,r.n.id+' needs an outdoor walk');
  assert.equal(r.scene,'campus');
  assert.equal(r.route.goal,r.home.map);
}
assert.deepEqual([motion.scene,motion.x,motion.y,motion.last],player);
console.log('PASS day cycle',roster.length,'guides',logs.reduce((n,l)=>n+l.seen.size,0),'stops',
  logs.reduce((n,l)=>n+l.entered,0),'visits',buildings.size,'indoor scenes');
for(const r of roster){
  const pos=guideDestination(motion,day,r,nav);
  assert.equal(pos.scene,'campus');
  assert(nav.plan(motion,pos)?.points.length,r.n.id+' inaccessible from campus');
}
assert(crossed.size>=23);
console.log('PASS timetable directions to 26 outdoor guides and all 52 indoor visits, excluding 8 solo portals');
const updates=JSON.parse(readFileSync('shared/campus/npc/characters.json'));
assert.equal(day.import(updates).count,26);
for(const n of day.export().npcs){
  const original=defaults.find(entry=>entry.id===n.id);
  assert.deepEqual(n.profile.schedule,original.profile.schedule);
  assert.equal(n.cast,original.cast);
}
