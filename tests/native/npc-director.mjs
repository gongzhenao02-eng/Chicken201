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
let marked='',voice=false,locked=false,starts=0,resumes=0;
const ui=worldNpcUi({director:d,language:()=> 'en',hud:screen,
 begin:()=>{locked=true;starts++;},resume:()=>{locked=false;resumes++;},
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
assert.equal(ui.key({code:'Digit2'}),true);assert.equal(d.current().gesture,'guide');
screen.children[1].children[2].children[1].onclick();
assert.equal(marked,'place:south-gate');assert.equal(d.active(),undefined);assert.equal(voice,false);assert.ok(!locked&&screen.hidden);
ui.open(id);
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
