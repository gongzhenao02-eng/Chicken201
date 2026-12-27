// node tests/native/v87/mystery120.mjs. Uses the normal V117 pack,
// journal, navigator and passage controller. No browser or network required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';
import {installAB} from '../../../dku-online/native/ab/building.mjs';
import {blank,persist,restore,valid} from '../../../dku-online/native/save.mjs';
import {installAtlas119} from '../../../dku-online/src/native87/atlas119.mjs';
import {mystery120} from '../../../dku-online/src/native87/mystery120.mjs';
import {advance120,near120,unpack120,pack120,fresh120,acts120,live120,prefix120}
 from '../../../dku-online/src/native87/mystery-case120.mjs';

// The scripted solutions are independent of the data used to check them.
const answer=['06','201','13','203','120','4'],links=['30','21','54'],claims=[1,2,0];
function step(v,action,arg){
 const next=advance120(v,action,arg,true);
 assert.notEqual(next,v,[action,arg,pack120(v)].join(':'));
 assert.deepEqual(unpack120(pack120(next)),next);
 return next;
}
const none=fresh120();
for(const token of ['','mystery120/1/1/1/3//0/2/2','mystery120/1/2//0/66//0/0',
 'mystery120/1/4//1/01//0/0','mystery120/1/7/011110/3///3/4',
 'mystery120/1/6/000000/3///3/4','mystery120/1/4/010010/2/62/0/0/0'])
 assert.deepEqual(unpack120(token),none,token);
let live=0,runs=0;
for(let flags=0;flags<64;flags++){
 let v=step(none,'begin');
 for(let i=0;i<6;i++){
  assert.equal(advance120(v,'inspect'),v,'No remote investigation');
  assert.equal(advance120(v,'reply',0,true),v,'No skipped puzzle');
  v=step(v,'inspect');
  assert.equal(advance120(v,'pick',1,false),v);
  assert.equal(advance120(v,'pick',-1,true),v);
  v=step(v,'pick',1);assert.equal(advance120(v,'verify',null,true),v);
  v=step(v,'clear');
  for(const digit of answer[i])v=step(v,'pick',+digit);
  assert.equal(advance120(v,'verify',null,false),v,'Leave the floor before checking evidence');
  v=step(v,'verify');assert.equal(v.phase,'talk');
  v=step(v,'reply',(flags>>i)&1);
 }
 assert.equal(v.phase,'match');
 for(let i=0;i<3;i++){
  assert.equal(advance120(v,'decide',1),v);
  for(const digit of links[i])v=step(v,'pick',+digit);
  v=step(v,'opinion',(claims[i]+1)%3);
  assert.equal(advance120(v,'verify'),v,'Evidence without correct claim');
  v=step(v,'opinion',claims[i]);v=step(v,'verify');
 }
 assert.equal(v.phase,'decision');
 assert.equal(live120(v),(flags&44)===40);
 for(let i=0;i<2;i++)v=step(step(v,'decide',i),'reconsider');
 if(!live120(v))assert.equal(advance120(v,'decide',2),v);
 else{
  live++;v=step(v,'decide',2);assert.equal(v.seen,7);
 }
 const replay=step(v,'rewind',2);
 assert.equal(replay.replies,v.replies.slice(0,2));assert.equal(replay.seen,v.seen);
 assert.equal(replay.phase,'travel');assert.equal(replay.proof,0);runs++;
}
assert.equal(live,8);
assert.deepEqual(none,fresh120());

// Minimal panel DOM. Only the presentation layer is stubbed.
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.textContent='';this.scrollTop=0;}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes);}
 get childElementCount(){return this.children.length;}
 get isConnected(){return this===document.body||!!this.parent?.isConnected;}
 get all(){return [this,...this.children.flatMap(n=>n.all)];}
 querySelector(q){return this.all.find(n=>n.dataset.mystery===q.match(/"([^"]+)"/)?.[1]);}
 setAttribute(k,v){this[k]=v;}
 focus(){}
 scrollIntoView(){}
}
const el=tag=>new Element(tag);
globalThis.document={head:el('head'),body:el('body'),createElement:el};
const body=el('article');document.body.append(body);
const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const s=new Motion(data,grids),pilot=new Passage(s),j=blank(s);
installAB(s);
const atlas=installAtlas119(s),storage=new Map();
const journal={getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)};
const keep=['field111/1/0/0/1/0','gallery94/1/0','platform94/--------/0/0'];
j.progress.push(...keep);
let saving=true,allowed=true,story,info='',steps=0,bridges=0;
function save(){
 if(!saving)return false;
 atlas.stamp(j);persist(s,j,journal);steps++;return true;
}
const say=(zh,en)=>j.lang==='zh'?zh:en,noop=()=>{};
function show(page){
 assert.equal(page,'mystery120');body.replaceChildren();story.render();
}
const host={s,j,body,show,atlas,say,save,allowed:()=>allowed,toast:t=>{info=t;}};
atlas.bind({...host,steering:{orbit:{}},pilot,arrived:noop,transition:noop,
 clear:()=>pilot.cancel(),stop:()=>{body.replaceChildren();story.frame(false);}});
function find(id){return body.all.find(n=>n.dataset.mystery===id);}
function click(...ids){
 for(const id of ids){
  const b=find(id);assert(b?.isConnected&&!b.disabled,'Missing '+id+' in '+JSON.stringify(story.status()));
  b.onclick();
 }
}
const ownsCase=x=>x.startsWith(prefix120);
function reload(){
 const old=story.status(),recovered=restore(s,journal);
 assert(!recovered.blocked&&valid(s,recovered.j));
 Object.assign(j,recovered.j);
 assert.deepEqual(j.progress.filter(v=>!v.startsWith('floor119/')&&!v.startsWith(prefix120)),keep);
 assert.equal(j.progress.filter(v=>v.startsWith(prefix120)).length,1);
 Object.assign(s,{scene:j.scene,x:j.x,y:j.y,last:j.last});
 atlas.restore(j);
 show('mystery120');assert.deepEqual(story.status(),old);
}
function walk(){
 assert(pilot.route,info);
 for(let tick=0;tick<data.motion.hz*300;tick++){
  const r=pilot.route,result=pilot.tick();
  if(!result)continue;
  assert.equal(result,'arrived');
  if(r.trip119?.trips[r.index119]?.via==='bridge')bridges++;
  if(!atlas.advance(r))return;
 }
 assert.fail('Journey timeout');
}
try{
 story=mystery120(host);
 const launch=story.offer();
 assert.equal(launch.dataset.semantic,'mystery120');launch.onclick();
 const oldBegin=find('begin');j.progress=j.progress.slice();oldBegin.onclick();
 assert.equal(story.status().phase,'intro','Stale callbacks cannot write into a new journal');
 const previous=j.progress;
 j.progress=Array.from({length:499},(_,i)=>'other/'+i);
 show('mystery120');click('begin');
 assert.equal(story.status().phase,'intro');assert.equal(j.progress.length,499);
 j.progress=previous;
 show('mystery120');saving=false;click('begin');
 assert.deepEqual(j.progress,keep,'Failed save must not abandon progress in memory');
 saving=true;click('begin');
 assert(!find('inspect'));allowed=false;click('jump');assert.equal(s.scene,'campus');allowed=true;
 // Exercise every guided route, including the actual E → W skybridge.
 for(let i=0;i<6;i++){
  j.lang=i%2?'en':'zh';
  show('mystery120');
  if(j.lang==='en')assert(!body.all.some(n=>/[\u3400-\u9fff]/u.test(n.textContent)));
  click('walk');walk();
  const g=atlas.current;
  assert.equal(g.b.code,acts120[i].site[3]);assert.equal(g.level,acts120[i].site[1]);
  const actor=story.witness();assert.equal(actor.n.cast,['sol','seed','mimo','music','seed','sol'][i]);
  const [wx,,wy]=actor.frame.position;assert(g.test(wx*k,wy*k));assert.equal(story.witness(),actor);
  assert(near120(s,g,i));assert(!near120({...s,x:s.x+k*3},g,i));
  assert(!near120(s,{...g,level:8},i));assert(!near120(s,{...g,test:()=>false},i));
  story.frame(true);
  const hud=document.body.all.find(n=>n.id==='caseCall120');
  assert(hud&&!hud.hidden);j.quiet=true;story.frame(true);assert(hud.hidden);
  j.quiet=false;story.frame(true);assert(!hud.hidden);hud.onclick();
  click('inspect');assert(!find('reply0'));
  if(i===0){
   click('pick2','pick3','verify');assert.equal(story.status().phase,'search');
   click('clear','pick0');reload();
   const checkpoint=pack120(unpack120(j.progress.find(ownsCase)));
   const originalX=s.x;
   s.x+=k*5;click('pick6');
   assert.equal(j.progress.find(ownsCase),checkpoint);
   assert(find('jump')&&!find('verify'),'Return to site when stale controls are used');
   assert(body.all.some(n=>n.role==='alert'));
   s.x=originalX;show('mystery120');
   saving=false;click('pick6');
   assert.equal(j.progress.find(ownsCase),checkpoint,'Failed selection must roll back');
   saving=true;click('pick6');
  }else if(i===5){
   click('right','right');reload();
   const slider=find('offset');assert.equal(slider.value,'2');
   slider.value='4';slider.oninput();slider.onchange();
  }else for(const digit of answer[i])click('pick'+digit);
  click('verify');reload();
  assert.equal(story.status().phase,'talk');
  click('book','resume','reply'+'010101'[i]);assert.equal(story.status().chapter,i+1);
 }
 assert.equal(bridges,1,'Should cross the actual indoor skybridge');
 for(let i=0;i<3;i++){
  for(const digit of links[i])click('pick'+digit);
  const comparison=()=>body.all.filter(n=>n.dataset.exhibit);
  const expect=[...links[i]].map(n=>acts120[+n].site[3]);
  assert.deepEqual(comparison().map(n=>n.dataset.exhibit),expect);
  click('claim'+claims[i]);reload();
  assert.deepEqual(comparison().map(n=>n.dataset.exhibit),expect);
  for(const [k,card] of comparison().entries()){
   const a=acts120[+links[i][k]];
   assert(card.all.some(node=>node.textContent===a.finding[j.lang==='zh'?0:1]));
  }
  click('book','resume');
  assert.deepEqual(comparison().map(n=>n.dataset.exhibit),expect);
  click('verify');
  assert.equal(comparison().length,0);
 }
 click('ending2','reconsider','ending0','reconsider','ending1');reload();
 assert.equal(story.status().seen,7);
 click('book','rewind2','confirm2');
 assert.equal(story.status().chapter,2);assert.equal(story.status().seen,7);
 click('jump');assert(near120(s,atlas.current,2));assert.equal(story.status().phase,'travel');
 reload();click('inspect','pick1','pick3','verify','reply1');
 assert.equal(story.status().chapter,3);
 assert(steps>50);
 console.log('PASS mystery120', {runs,live,bridges,steps,scenes:6,conclusions:3,endings:3});
}finally{delete globalThis.document;}
