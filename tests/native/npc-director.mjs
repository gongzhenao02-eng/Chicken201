import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Motion} from '../../dku-online/native/motion.mjs';
import {createWorldDirector} from '../../dku-online/native/npc-director/world-runtime.mjs';
import {worldNpcUi} from '../../dku-online/native/npc-director/world-ui.mjs';
const pack='dku-online/native/pack/';
const json=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const data=json(pack+'campus.json'),defaults=json(pack+'npc-defaults.json').npcs;
const cast=json('dku-online/native/npc-director/assets/cast.json');
const s=new Motion(data,Object.fromEntries(Object.keys(data.scenes).map(k=>[k,fs.readFileSync(pack+k+'.stand')])));
const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const d=createWorldDirector({motion:s,defaults,cast,storage});
assert.equal(d.all().length,26);
for(const r of d.all()){
 const movement=r.n.movement;
 assert.ok(d.clear(movement.home,r.scene),r.n.id);
 if(movement.mode==='roam'){
  const route=[movement.home,...movement.waypoints,movement.home];
  for(let i=1;i<route.length;i++)assert.ok(d.clearSegment(route[i-1],route[i],r.scene),r.n.id+' segment '+i);
 }
}
const id='guide-south-gate',gate=d.get(id);
[s.x,s.y]=d.coordinate(gate.frame.position,gate.scene);
d.tick(.05);
assert.equal(d.nearby()?.n.id,id);
const p=gate.frame.position;d.open(id);d.tick(.1,{paused:true});assert.deepEqual(gate.frame.position,p);
class E {
 constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.attributes={};this.hidden=false;}
 append(...e){this.children.push(...e);}
 insertBefore(e,before){this.children.splice(this.children.indexOf(before),0,e);}
 replaceChildren(...e){this.children=[...e];}
 setAttribute(k,v){this.attributes[k]=v;}
 get firstElementChild(){return this.children[0];}
 add(e){this.append(e);}
 focus(){document.activeElement=this;}
 click(){this.onclick?.();}
}
globalThis.document={createElement:t=>new E(t)};
globalThis.Option=class{constructor(label,v){this.textContent=label;this.value=v;}};
const screen=new E('main');
let marked='',voice=false,locked=false,starts=0,resumes=0,destination,canGuide=true;
const ui=worldNpcUi({director:d,language:()=> 'en',hud:screen,
 begin:()=>{locked=true;starts++;},resume:()=>{locked=false;resumes++;},
 findGuide:r=>destination=r,canGuide:()=>canGuide,
 mark:x=>{marked=x;},title:k=>k,toast:()=>{},voice:x=>{voice=x;}});
ui.open(id);
assert.ok(locked&&ui.isOpen()&&!screen.hidden);
assert.match(screen.children[1].children[1].textContent,/First time here/);
assert.equal(screen.children[0].children.length,4);assert.equal(document.activeElement,screen.children[0].children[0]);
assert.equal(ui.key({code:'ArrowDown'}),true);assert.equal(document.activeElement,screen.children[0].children[1]);
assert.equal(ui.key({code:'Digit2',repeat:true}),true);assert.equal(d.current().id,'hello');
assert.equal(ui.key({code:'Digit2'}),true);assert.equal(d.current().gesture,'guide');
for(let i=0;i<600;i++)d.tick(.1,{paused:true});
assert.equal(ui.key({code:'Enter',repeat:true}),true);
assert.ok(ui.isOpen()&&d.current().gesture==='guide');
assert.ok(ui.key({code:'Backspace'}));assert.equal(d.current().id,'hello');
assert.match(screen.children[1].children[1].textContent,/First time here/);
assert.equal(ui.key({code:'Digit2'}),true);assert.equal(d.current().gesture,'guide');
screen.children[1].children[2].children[1].onclick();
assert.equal(marked,'place:south-gate');assert.equal(d.active(),undefined);assert.equal(voice,false);assert.ok(!locked&&screen.hidden);
ui.open(id);
assert.match(screen.children[1].children[1].textContent,/good to see you again/);
screen.children[0].children[0].click();assert.equal(d.current().id,'about');
assert.equal(ui.key({code:'Escape'}),true);assert.ok(screen.hidden&&!locked);assert.equal(d.active(),undefined);
ui.open(id);screen.children[0].children[3].click();assert.ok(screen.hidden&&!locked&&starts===3&&resumes===3);
const host=fs.readFileSync('dku-online/native/main.mjs','utf8');
assert.match(host,/!talking.*!paused/);assert.match(host,/if\(npcUi\.key\(e\)\)/);
assert.doesNotMatch(host,/show\(['"]npc-dialogue/);
const n=structuredClone(gate.n);
n.id='review-test';n.movement.home=[-9999,0,0];assert.throws(()=>d.import({version:2,npc:n}),/walkable/);
assert.equal(d.get(n.id),undefined);
n.movement.home=gate.frame.position;d.import({version:2,npc:n});assert.equal(d.all().length,27);
assert.equal(d.import({version:2,npcId:n.id,conversations:n.conversations}).count,1);
const actor=d.all().find(x=>x.n.movement.mode==='roam');
[s.x,s.y]=d.coordinate(actor.n.movement.home,actor.scene);
for(let i=0;i<44;i++)d.tick(.1);
assert.ok(d.clear(actor.frame.position,actor.scene));assert.notDeepEqual(actor.frame.position,actor.n.movement.home);
const still=[...actor.frame.position];for(let i=0;i<20;i++)d.tick(.1,{paused:true});
assert.deepEqual(still,actor.frame.position);
d.tick(.02,{disabled:true});assert.equal(d.nearby(),null);
console.log('PASS V55 walk mask for 26 guides, all patrols, floating HUD direct choices, digit/arrow/tap/Escape, lock/resume, route marker and import rollback.');

// Re-entering the guest, even via the empty logout id, must restore just that journal.
d.advanceTo('18:27');d.saveLife();
const key='dku.npc.life.v1.guest',saved=store.get(key);
s.pendingSites=true;
const boot=createWorldDirector({motion:s,defaults,cast,storage:{getItem:()=>null,setItem:storage.setItem}});
boot.saveLife();assert.equal(store.get(key),saved,'startup must not reset a saved NPC day');
s.pendingSites=false;
d.loadLife('other');assert.equal(d.clock(),'08:00');assert(!d.memory(gate).visits);
d.loadLife('');assert.equal(d.clock(),'18:27');assert(d.memory(gate).visits>0);
const settings=new E('main');
ui.settings(settings);
const board=settings.children[0],select=board.children.find(e=>e.id==='director-building');
const route=board.children.find(e=>Object.hasOwn(e.attributes,'data-guide-route'));
select.value='guide-library';select.onchange();
assert.equal(route.attributes['data-guide-route'],'guide-library');
assert(!route.hidden);route.click();assert.equal(destination,d.get('guide-library'));
select.value=id;select.onchange();route.click();assert.equal(destination,gate);
canGuide=false;select.onchange();assert(route.hidden);

const find=(node,cls)=>node.className===cls?node:node.children?.map(c=>find(c,cls)).find(Boolean);
const chat=()=>find(screen,'npc-chat-switch').click();
const send=q=>{
 const form=find(screen,'npc-compose');
 form.children[0].value=q;
 return form.onsubmit({preventDefault(){}});
};
let calls=0,resolveReply;
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>{if(url==='/api/npc/status')return {ok:true,json:async()=>({enabled:true})};calls++;return new Promise(resolve=>resolveReply=resolve);};
globalThis.location={protocol:'http:',origin:'http://127.0.0.1:18091'};
ui.open(id);chat();assert(find(screen,'npc-mode').disabled);ui.close();
globalThis.location={protocol:'http:',origin:'http://127.0.0.1:8092'};
ui.open(id);chat();find(screen,'npc-mode').isConnected=true;await new Promise(resolve=>setImmediate(resolve));
const mode=find(screen,'npc-mode');assert(!mode.disabled);
assert(!d.chatOnline());await send('Do you like photography?');
assert.equal(calls,0);assert.match(screen.children[1].children.find(e=>e.tagName==='p').textContent,/gateposts/);
assert.equal(ui.key({code:'Backspace',target:{tagName:'INPUT'}}),false);
mode.click();assert(d.chatOnline());
const request=send('Hello');
assert.equal(calls,1);ui.close();
d.loadLife('other');assert(!d.chatOnline());
ui.open(id);chat();
resolveReply({ok:true,json:async()=>({reply:'late text'})});await request;
assert(!d.memory(gate).visits);assert(!screen.children[1].children.some(e=>e.textContent==='late text'));
ui.close();d.loadLife('');assert(d.chatOnline());
globalThis.location={protocol:'file:'};
ui.open(id);chat();assert(find(screen,'npc-mode').disabled);
await send('What is your schedule?');assert.equal(calls,1);
chat();assert.equal(d.current().id,'hello');ui.close();
globalThis.fetch=originalFetch;delete globalThis.location;
console.log('PASS guest resume, boot write guard, schedule route button, offline chat, player consent and late response isolation.');

// Check actual panel transforms against the original player + all-actors distance
// formula. This also tests interior scene changes and negative world coordinates.
const {registerHooks}=await import('node:module');
const hook=registerHooks({resolve(id,context,next){
 if(id==='three')return next(new URL('../../dku-online/vendor/three.module.js',import.meta.url).href,context);
 return next(id,context);
}});
const {thresholds}=await import('../../dku-online/native/doors.mjs');
hook.deregister();
let strip,actors=[],comparisons=0;
const draw=thresholds({add:o=>strip=o},s,{ground:()=>0},{
 forEachTraveler:visit=>{for(const [x,y] of actors)visit(...s.world(x,y));}
});
for(const [scene,info] of Object.entries(data.scenes)){
 s.scene=scene;s.x=s.y=-10000;
 const panels=info.doors.map(id=>{const door=s.doors[id],p=scene==='campus'?door.trigger:door.inside;return {door,p};});
 if(!panels.length)continue;
 for(const {p:target} of panels)for(const offset of [-10.1,-9,-3,0,3,9,10.1]){
  actors=[[target.x+offset,target.y],[target.x,target.y-offset]];
  draw(3);
  assert.equal(strip.count,panels.length*2);
  for(const [i,{door,p}] of panels.entries()){
   const [x,z]=s.world(p.x,p.y);
   const distance=Math.min(...actors.map(([a,b])=>Math.hypot(a-p.x,b-p.y)));
   const level=Math.min(1,Math.max(0,(10-distance)/6));
   const slide=door.width/(data.meterScale*2)*(.5+level*.94);
   const a=strip.instanceMatrix.array,base=32*i;
   for(const [index,expected] of [[12,x-slide*door.dy],[14,z+slide*door.dx],[28,x+slide*door.dy],[30,z-slide*door.dx]])
    assert(Math.abs(a[base+index]-expected)<.00008,scene+' '+door.id+' at offset '+offset);
   comparisons++;
  }
 }
}
console.log('PASS indexed NPC proximity matches brute-force panel poses across',comparisons,'door checks');
