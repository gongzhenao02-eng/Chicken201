import {readFileSync} from 'node:fs';
import {installCourt} from '../../dku-online/native/playbook111.mjs';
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
import {preference} from '../../dku-online/native/npc-director/src/memory.mjs';
import {createConversation} from '../../dku-online/native/npc-director/src/director.mjs';
import {chatTurn} from '../../dku-online/native/npc-director/src/chat.mjs';
import portraitIds from '../../dku-online/native/npc-director/src/portrait-ids.mjs';
assert.deepEqual(portraitIds,cast.map(c=>c.id));
const portraits=readFileSync('dku-online/native/npc-director/portraits.webp');
assert.equal(portraits.toString('ascii',8,12),'WEBP');
assert(portraits.length<512*1024);
const raw=gunzipSync(read('landmarks.bin'));
const site=terrain(motion,JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras);
motion.terrain=site;motion.grids.campus=site.bits;
const floor=installCourt(motion);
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
const localAnswer=(...args)=>chatTurn(...args).answer;
const replies=new Set();
for(const n of defaults){
 const script=n.conversations[0],profile=n.profile;
 const chat=createConversation(script,profile);
 const hello=chat.current();
 assert.deepEqual(hello.choices[2].label,profile.topic);
 assert.deepEqual(chat.choose(2).say,profile.interests);
 for(const [i,r] of profile.replies.filter(r=>r.label).entries()){
  assert.deepEqual(chat.current().choices[i].label,r.label);
  const branch=chat.choose(i);
  for(const lang of ['en','zh']){
   assert(r.say[lang]&&r.label[lang]);
   assert.deepEqual(chatTurn(r.label[lang],{n},lang,'10:00'),{answer:r.say[lang]});
   assert.equal(branch.say[lang],r.say[lang]);
   replies.add(r.say[lang]);
  }
  assert.equal(chat.choose(0).id,'personal');
 }
 assert.equal(chat.choose(2).id,'hello');
 assert.equal(chat.choose(0).id,'about');
 assert.equal(chat.choose(2).id,'tip');
 assert.equal(script.nodes[0].choices[2].next,'tip');
}
assert.equal(replies.size,104);
assert.match(localAnswer('What do you photograph?',row,'en','08:00'),/gateposts/);
assert.match(localAnswer('What are your plans?',row,'en','08:00'),/10:00/);
assert.match(localAnswer('下雨怎么拍？',row,'zh','08:00'),/水洼/);
console.log('PASS 26 personal topics, 52 bilingual branches, typed replies and tour links.');
d.open(id);d.remember(preference('I prefer quiet places'));d.close();
assert.equal(d.memory(row).visits,1);
assert.equal(make().memory(row).preference,'quiet');
assert.equal(d.memory(d.get('guide-library')).preference,undefined);
d.loadLife('second');assert.equal(d.memory(row).visits,undefined);d.loadLife('guest');
assert.equal(d.memory(row).visits,1);
const patch=profile=>({version:3,characters:[{id,profile}]});
d.import(patch({interests:{en:'Orchids'}}));
assert.equal(d.get(id).n.profile.interests.en,'Orchids');
assert.equal(localAnswer('Hobbies?',d.get(id),'en','08:00'),'Orchids');
assert(!JSON.stringify(d.export()).includes('quiet places'));
for(const invalid of [false,[],null,{apiKey:'forbidden'},{schedule:[{at:'27:00',activity:'invalid'}]},
  {schedule:[{at:'10:00',speed:0,activity:'invalid',destination:'home'}]},
  {schedule:[{at:'09:30',activity:'study',destination:{scene:'library',x:-1,y:5}}]}]){
  assert.throws(()=>d.import(patch(invalid)));
  assert.equal(make().get(id).n.profile.interests.en,'Orchids');
}
console.log('PASS character profiles, guest memory isolation, two-way Library travel, local replies, failure recovery and JSON import.');

// A profile edit while walking must not restore an earlier autosave or lose a route.
const editing=make();
editing.advanceTo('10:00');
editing.saveLife();
for(let i=0;i<60;i++)editing.tick(.1);
const walker=editing.get(id),pos=walker.frame.position.slice(),beforeScene=walker.scene;
assert(!walker.route.done);
editing.import(patch({interests:'Clouds'}));
const edited=editing.get(id);
assert.equal(edited.scene,beforeScene);
assert.deepEqual(edited.frame.position,pos);
editing.tick(.1);
assert.notDeepEqual(edited.frame.position,pos);
assert(Math.hypot(edited.frame.position[0]-pos[0],edited.frame.position[2]-pos[2])<.13);
editing.advanceTo('23:59');
for(let i=0;i<52;i++)editing.tick(.1);
assert.equal(editing.clock(),'00:00');
assert.equal(edited.stop,edited.stops.at(-1));
editing.advanceTo('08:00');
editing.tick(.1);
assert.equal(edited.stop,edited.stops[0]);
console.log('PASS portrait coverage, mid-route edits and midnight reset.');

// Run a continuous day in the built client, including offscreen actors and midnight.
const day=createWorldDirector({motion,defaults,cast});
globalThis.matchMedia=()=>({matches:false});
const gallery=installGallery(motion),dorm=installResidences(motion);
const exclusive=id=>id===gallery.door||!!dorm.gate(id);
import {privatePortal} from '../../dku-online/native/npc-director/src/studio-routes.mjs';
for(const door of data.doors)assert.equal(privatePortal(door.id),exclusive(door.id),door.id);
const nav=router(data,site.graph,exclusive);
{
 const roster=JSON.parse(readFileSync('shared/campus/npc/characters.json'));
 const verifier=createWorldDirector({motion,defaults,cast});
 verifier.setPlanner(nav.guides);
 assert.equal(verifier.import(roster).count,26);
 const stop=roster.characters.find(n=>n.id==='guide-north-gate').profile.schedule.find(t=>t.at==='08:05');
 assert.equal(stop.destination.x,310);
 assert.equal(motion.clear(327,59,'sports-complex'),false);
 stop.destination.x=327;
 for(const level of [2,3,4,5,1]){
  floor.select(level);
  const activeMask=motion.grids['sports-complex'];
  assert.equal(verifier.import(roster).count,26);
  const point=verifier.get('guide-north-gate').n.profile.schedule.find(t=>t.at==='08:05').destination;
  assert.equal(point.x,310);assert.equal(point.y,59);
  assert.equal(floor.level,level);assert.equal(motion.grids['sports-complex'],activeMask);
 }
 stop.destination.x=-5;
 assert.throws(()=>verifier.import(roster));
 console.log('PASS full team JSON, legacy gym stop, five levels, original player mask and invalid custom destination rejection');
}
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
let closest=Infinity;
for(let frame=0;frame<72000;frame++){
  day.tick(.1);
  for(const [index,r] of roster.entries()){
    const log=logs[index],p=r.frame.position;
    for(let k=0;k<index;k++)if(roster[k].scene===r.scene){
      const q=roster[k].frame.position;
      closest=Math.min(closest,(q[0]-p[0])**2+(q[2]-p[2])**2);
    }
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
assert(Math.sqrt(closest)>=.6199);
console.log('PASS full-day spacing',Math.sqrt(closest).toFixed(3),'m');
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

// A timetable change made before terrain is ready must survive the deferred
// restore, without replacing saved conversations with the temporary roster.
{
 const ownerKey='dku.npc.life.v1.guest',sessions=new Map();
 const saved=JSON.stringify({version:1,minutes:501,people:{[id]:{visits:4,preference:'quiet'}}});
 sessions.set(ownerKey,saved);
 const io={getItem:k=>motion.pendingSites?null:sessions.get(k),setItem:(k,v)=>sessions.set(k,v)};
 motion.pendingSites=true;
 const boot=createWorldDirector({motion,defaults,cast,storage:io});
 boot.advanceTo('08:03');boot.advanceTo('08:05');boot.saveLife();
 assert.equal(sessions.get(ownerKey),saved);
 motion.pendingSites=false;boot.loadLife('guest');
 assert.equal(boot.clock(),'08:05');boot.saveLife();
 const actual=JSON.parse(sessions.get(ownerKey));
 assert.equal(actual.minutes,485);assert.equal(actual.people[id].visits,4);
 motion.pendingSites=true;boot.advanceTo('16:00');boot.saveLife();
 motion.pendingSites=false;boot.loadLife('other');
 assert.equal(boot.clock(),'08:00');
 boot.loadLife('guest');assert.equal(boot.clock(),'08:05');
 console.log('PASS deferred timetable edits, guarded guest restore, existing visits and profile isolation');
}

// Validate every leg with the real terrain and reject a day that cannot fit.
const library=defaults.find(n=>n.id===id).profile.schedule[1].destination;
const stopAt=(at,destination)=>({at,activity:'Walk',destination});
const test=make(),original=test.export();
const legs=test.validateNpc(test.get(id).n);
assert(legs.some(l=>l.doors>0&&l.meters>1&&l.minutes>0));
for(const schedule of [
 [stopAt('10:00',library),stopAt('10:01','home')],
 [stopAt('00:00','home'),stopAt('23:59',library)]
]){
 assert.throws(()=>test.import(patch({schedule})),/campus minutes/);
 assert.deepEqual(test.export(),original);
}
const disconnected=make();
disconnected.setPlanner({plan:()=>null});
assert.throws(()=>disconnected.import(patch({schedule:[stopAt('09:00',library)]})),/No walkable route/);
const invalidKey='dku-npc-authoring-v1',oldValue=files.get(invalidKey);
const broken=structuredClone(defaults[1]);
broken.profile.schedule=[stopAt('09:00',library),stopAt('09:01','home')];
const partial=JSON.stringify({version:2,npcs:[original.npcs[0],broken]});
files.set(invalidKey,partial);
const rescued=make();rescued.restoreFromStorage();
assert.equal(rescued.recovery().issues.length,1);
assert.deepEqual(rescued.get(id).n.profile,original.npcs[0].profile);
assert.equal(rescued.get(broken.id).n,defaults[1]);
rescued.import(patch({memory:true}));
assert.equal(files.get(invalidKey+'.recovery'),partial);
files.set(invalidKey,oldValue);
console.log('PASS route duration, midnight, inaccessible destinations and saved record recovery');

import {factsFrom} from '../../dku-online/native/npc-director/src/memory.mjs';
const friend=make();
friend.loadLife('memory-check');
friend.open(id);
for(const statement of ['Call me Kai','I enjoy photography','我的专业是物理','My favorite place is the Library','I prefer quiet spaces'])
 friend.remember(factsFrom(statement));
friend.close();
const later=make();later.loadLife('memory-check');
const met=later.get(id),facts=later.memory(met);
assert.equal(facts.visits,1);
assert.equal(facts.nickname,'Kai');
assert.equal(facts.subject,'物理');
assert.equal(facts.hobby,'photography');
assert.equal(facts.place,'the Library');
assert.equal(later.memory(later.get('guide-library')).nickname,undefined);
assert.match(localAnswer('What is my name?',met,'en','08:00',facts),/Kai/);
assert.match(localAnswer('我叫什么？',met,'zh','08:00',facts),/Kai/);
for(const [question,expected] of [['我叫什么','Kai'],['我的专业是什么？','物理'],['我的爱好是什么','photography']]){
 const turn=chatTurn(question,met,'zh','08:00',facts);
 assert.equal(turn.facts,null);
 assert(turn.answer.includes(expected));
}
later.editMemory(id,'nickname');
later.loadLife('memory-check');assert.equal(later.memory(met).nickname,undefined);
assert.equal(later.memory(met).subject,'物理');
later.loadLife('other');assert.deepEqual(later.memory(met),{});
later.loadLife('memory-check');later.editMemory(id,'clear');later.loadLife('memory-check');
assert.deepEqual(later.memory(met),{});
assert.deepEqual(factsFrom('Call me sk-'+'x'.repeat(24)),{});
assert(!JSON.stringify(later.export()).includes('Kai'));
console.log('PASS long-term memory, offline recall, account isolation and deletion');

const group=Array.from({length:10},(_,i)=>{
 const n=structuredClone(defaults.find(n=>n.id===id));
 n.id='person-'+i;
 n.movement.home[0]+=(i%5-2)*.85;n.movement.home[2]+=Math.floor(i/5)*.9;
 return n;
});
for(const dt of [.1,.06,.12]){
 const guides=createWorldDirector({motion,defaults:group,cast});
 guides.setPlanner(router(data,site.graph));
 const agents=guides.all();
 guides.advanceTo('10:00');
 let minimum=Infinity,visits=0,returns=0;
 for(let i=0;i<=Math.floor(1190/dt);i++){
  const previous=agents.map(r=>r.scene);
  guides.tick(dt);
  for(const [j,r] of agents.entries()){
   if(previous[j]!==r.scene){if(r.scene==='library')visits++;else returns++;}
   const [x,,z]=r.frame.position;
   assert(motion.clear(...guides.coordinate(r.frame.position,r.scene),r.scene));
   for(let k=0;k<j;k++)if(agents[k].scene===r.scene){
    const [u,,v]=agents[k].frame.position;
    minimum=Math.min(minimum,(x-u)**2+(z-v)**2);
   }
  }
  if(i===Math.floor(580/dt))assert(agents.every(r=>r.scene==='library'&&r.route?.done));
 }
 assert(agents.every(r=>r.scene==='campus'&&r.route?.done));
 assert.equal(visits,10);assert.equal(returns,10);
 assert(Math.sqrt(minimum)>=.6199);
 console.log('PASS 10 simultaneous Library visits and returns, step',dt,'minimum spacing',Math.sqrt(minimum).toFixed(3));
}

// Cloning a character should not stack bodies or change the exported home.
const clones=group.map(n=>({...n,movement:group[0].movement}));
const sharedHome=createWorldDirector({motion,defaults:clones,cast});
sharedHome.setPlanner(router(data,site.graph));
sharedHome.tick(.1);
const positions=sharedHome.all();
for(const [i,r] of positions.entries()){
 assert.deepEqual(r.n.movement.home,clones[0].movement.home);
 assert(sharedHome.clear(r.frame.position,r.scene));
 for(const other of positions.slice(0,i)){
  const a=r.frame.position,b=other.frame.position;
  assert(Math.hypot(a[0]-b[0],a[2]-b[2])>=.62);
 }
}
console.log('PASS 10 overlapping authored home positions, distinct walkable spawns');
