import assert from 'node:assert/strict';
import {journal109,halls,blankPage} from '../../../dku-online/src/native87/journal109.mjs';
import {stories,pages,reply,objective,createSecrets} from '../../../dku-online/src/native87/secrets109.mjs';
import {challenges,deal,solve} from '../../../dku-online/src/native87/twentyfour109.mjs';
import {print109} from '../../../dku-online/src/native87/prints109.mjs';
import {token109} from '../../../dku-online/src/native87/tokens109.mjs';

const legacy=['gallery94/2/2026-12-25/1','platform94/0-------/1/0','rooms101/30000000/1','enter:campus','relay105/3/0','stella108/15/2/5'];
const pair=p=>assert(p.length===2&&p.every(s=>typeof s==='string'&&s.trim())&&p[0]!==p[1]);
const images=new Map();
assert.equal(halls,'ABCDEGH');
assert.equal(Object.keys(stories).sort().join(''),halls);
for(const a of halls){
 const d=stories[a];
 for(const p of [d.title,d.name,d.role,d.reward])pair(p);
 assert.deepEqual([...d.order].sort(),['back','left','right']);
 for(const key of ['choices','clues','discoveries','replies','callbacks']){
  assert.equal(d[key].length,3);
  if(key!=='replies')d[key].forEach(pair);
 }
 assert.equal(d.reveal.length,2);d.reveal.forEach(pair);
 assert.equal(pages(d,-1).length,6);
 for(const c of [0,1,2]){
  const main=pages(d,c),ending=reply(d,c);
  assert.equal(main.length,16);assert.equal(ending.length,5);
  assert.deepEqual(main.slice(6,9),d.replies[c]);assert.deepEqual(ending[1],d.callbacks[c]);
  [...main,...ending].forEach(pair);
 }
 assert.deepEqual([0,1,2,3,4,5,6].map(phase=>objective(a,{phase})),['guest',...d.order,d.order[2],'guest','']);
 const image='ABCD'.includes(a)?print109(a):token109(a);
 assert.match(image,/^data:image\/svg\+xml;charset=utf-8,/);
 const svg=decodeURIComponent(image.split(',')[1]);
 assert.match(svg,/^<svg .*viewBox="0 0 600 240"/);
 assert.match(svg,/<\/svg>$/);assert.doesNotMatch(svg,/<script|\bhref=|\bonload=|NaN|undefined/);
 images.set(a,image);
}
assert.equal(new Set(images.values()).size,7);

const restored=j=>journal109({progress:[...j.progress]},()=>assert.fail('read unexpectedly saved')).read();
const state=(phase,choice=1)=>({page:15,phase,choice,reply:phase===6?4:0});
const raw=(tokens,mask='0',light='0')=>'secrets109/'+tokens+'/'+mask+'/'+light;
for(const bad of ['','xxxx','9-00','f-10','f340','f177','f141','a150','f163']){
 const got=restored({progress:[raw(bad,'ffffff0','true')]});
 assert.deepEqual(got.A,blankPage());assert.equal(got.mask,0);assert.equal(got.light,false);
}
{
 const j={progress:[...legacy]},book=journal109(j,()=>true);
 assert.equal(book.update({A:state(1),B:state(2),G:state(6),mask:0xffffff,light:true}),'ok');
 assert.deepEqual(restored(j),book.read());assert.equal(j.progress.length,legacy.length+1);
 assert(j.progress.at(-1).length<=512);
 // Losing either required stage revokes G's prize without resetting other rooms.
 for(const mask of [0,1,2,0xfffffc]){
  book.update({mask});
  const got=restored(j);
  assert.deepEqual(got.G,state(4));assert.deepEqual(got.B,state(2));assert.equal(got.light,true);
 }
 j.progress[j.progress.length-1]=raw('f264','800000','0');
 assert.deepEqual(book.read().A,state(6,2));assert.equal(book.read().mask,1<<23);
 j.progress=legacy.slice();assert.deepEqual(book.read().A,blankPage());
 assert.deepEqual(j.progress,legacy);
}
for(const [size,stamp,expected] of [[498,false,'ok'],[499,false,'full'],[499,true,'ok'],[500,true,'full']]){
 const j={progress:Array(size).fill('unrelated')};if(stamp)j.progress[0]=legacy[1];
 const before=j.progress.slice();let writes=0;
 const book=journal109(j,()=>{writes++;return true;});
 assert.equal(book.update({E:state(2)}),expected);
 assert.equal(writes,Number(expected==='ok'));assert.deepEqual(j.progress.slice(0,size),before);
 assert.equal(j.progress.length,size+writes);
 if(expected==='ok'){
  assert.equal(book.update({H:state(3)}),'ok');
  assert.deepEqual(restored(j).H,state(3));assert.equal(j.progress.length,size+1);
 }
}

// Keep the fake DOM small. Tests use the real reader callbacks, shadow-root
// navigation, object controls and exact arithmetic, with no WebGL or network.
class El{
 constructor(tag){
  this.tagName=tag.toUpperCase();this.style={setProperty(){}};this.dataset={};this.children=[];
  this.textContent='';this.className='';this.classList={add:k=>this.className+=' '+k};
 }
 append(...items){for(const e of items){this.children.push(e);e.parentElement=this;}}
 remove(){if(!this.parentElement)return;this.parentElement.children=this.parentElement.children.filter(e=>e!==this);this.parentElement=null;}
 replaceChildren(...items){for(const e of this.children)e.parentElement=null;this.children=[];this.append(...items);}
 attachShadow(){this.shadowRoot=new El('shadow');this.shadowRoot.parentElement=this;return this.shadowRoot;}
 get all(){return [this,...this.children.flatMap(e=>e.all),...(this.shadowRoot?.all||[])];}
 get isConnected(){return this===body||!!this.parentElement?.isConnected;}
 contains(el){return this.all.includes(el);}
 setAttribute(n,v){this[n]=v;}
 focus(){}
 set innerHTML(markup){
  // Only the six final objects use delegated controls from a static template.
  if(this.className!=='obj109')return;
  for(const [,tag,attr,val] of markup.matchAll(/<(svg|button|div) [^>]*?(class|data-object)="([^"]+)"/g)){
   const el=new El(tag);
   if(attr==='class')el.className=val;else el.dataset.object=val;
   this.append(el);
  }
 }
 addEventListener(type,fn){this['on'+type]=fn;}
 removeEventListener(type){this['on'+type]=null;}
 closest(sel){if(sel==='[data-object]'&&this.dataset.object)return this;}
 click(){
  assert(!this.disabled);
  if(this.dataset.object)this.parentElement.onclick({target:this});
  else this.onclick();
 }
 querySelector(sel){if(sel==='[data-object=win]')return this.all.find(n=>n.dataset.object==='win');return this.all.find(n=>sel==='[data-secret=prev]'?n.dataset.secret==='prev':n.className===sel.slice(1));}
}
globalThis.document={createElement:t=>new El(t)};
const body=new El('article');
const find=(id,key='secret')=>body.all.find(n=>n.dataset[key]===id);
function click(id,key){
 const el=find(id,key);assert(el,'Missing '+(key||'secret')+' control '+id);el.click();
}
const has=txt=>body.all.some(n=>n.textContent===txt);
const moves={A:['plus','plus'],B:['flip','right'],C:['next','next'],D:['cw','cw'],E:['wood','metal'],H:['arrive','return']};
function finish(a,practice=false){
 if(a==='G'){
  for(let stage=0;stage<2;stage++){
   for(const [left,op,right] of solve(deal(challenges[stage]))){
    click('tile'+left,'t24');click('op'+'+−×÷'.indexOf(op),'t24');click('tile'+right,'t24');
   }
   assert.equal(!!find('win','t24'),!practice&&stage===1);
   click(stage?(practice?'exit':'win'):'next','t24');
  }
 }else{
  assert(find('win','object').disabled);
  for(const k of moves[a])click(k,'object');
  click('win','object');
 }
}
function trial(lang,choice){
 const j={lang,progress:legacy.slice()};
 let at='A',ui,ok=true,disk=j.progress.slice(),walked;
 const say=(zh,en)=>j.lang==='zh'?zh:en,tr=p=>say(...p);
 const host={j,say,s:{prefs:{bind:'E'}},story:{label:(a,p)=>a+p},
  changeLanguage(){j.lang=j.lang==='en'?'zh':'en';host.show('secrets109');},
  show(id){assert.equal(id,'secrets109');body.replaceChildren();ui.render(body);},
  save(){if(ok)disk=j.progress.slice();return ok;},
  stop(){body.replaceChildren();ui?.dispose();},
  toast:msg=>assert.fail(msg)
 };
 function load(){
  host.stop();j.progress=disk.slice();
  ui=createSecrets(host,()=>at,(a,p)=>walked=[a,p]);
 }
 function open(p){body.replaceChildren();ui.offer(body,at,p);}
 const key=code=>assert(ui.key({code}));
 const current=()=>restored(j)[at];
 function switchPage(pair){
  const before=j.progress.slice();
  for(const expected of [lang==='en'?'zh':'en',lang]){
   click('language');
   assert.equal(j.lang,expected);assert(has(tr(pair)));assert.deepEqual(j.progress,before);
  }
 }
 load();
 if(lang==='zh'&&!choice){
  ui.meet('A');const stale=find('next');j.progress=legacy.slice();stale.click();
  assert.deepEqual(j.progress,legacy);assert(!ui.key({code:'Enter'}));
  load();j.progress=Array(500).fill('unrelated');ui.meet('A');click('next');
  assert(body.all.some(e=>e.role==='alert'));assert.equal(j.progress.length,500);
  load();ui.meet('A');ok=false;click('next');assert(find('retry'));assert.deepEqual(disk,legacy);
  ok=true;click('retry');assert.equal(restored({progress:disk}).A.page,1);assert(!find('retry'));
  disk=legacy.slice();load();
 }
 for(const a of halls){
  at=a;const d=stories[a],main=pages(d,choice),end=reply(d,choice);
  assert.equal(ui.name(a),tr(d.name));assert.equal(ui.goal(a),'guest');assert(!ui.lit(a));
  ui.offer(body,'F','left');assert(!body.children.length);
  for(const p of d.order){open(p);assert(!find('inspect'));}
  const practice=a==='G'&&choice===2;
  if(practice){
   open('right');click('math');finish(a,true);load();
   assert(!ui.lit(a));assert.deepEqual(current(),blankPage());assert.equal(restored(j).mask,3);
  }
  ui.meet(a);
  for(let i=0;i<16;i++){
   if(i===8){
    key('Escape');load();j.lang=lang==='zh'?'en':'zh';ui.meet(a);
    assert(has(tr(main[i])));key('Escape');load();j.lang=lang;ui.meet(a);
   }
   switchPage(main[i]);
   assert(has(tr(main[i])),a+' intro '+i);
   const s=current();assert.equal(s.page,i);assert.equal(s.choice,i<6?-1:choice);
   if(i===5){
    assert(!find('next'));key('Enter');assert.equal(current().choice,-1);
    key('Digit'+(choice+1));
    key('ArrowLeft');assert(!find('choice0'));key('ArrowRight');
   }else if(i<15)key(i%2?'KeyE':'Space');
  }
  assert.deepEqual(current(),state(1,choice));click('close');load();
  ui.meet(a);assert(has(tr(d.clues[0])));click('next');assert.deepEqual(walked,[a,d.order[0]]);
  host.stop();
  for(const [i,p] of d.order.entries()){
   assert.equal(ui.goal(a),p);assert(ui.hint(a).includes(tr(d.name)));
   for(const other of d.order.filter(q=>q!==p)){open(other);assert(!find('inspect'));}
   open(p);click('inspect');assert(has(tr(d.discoveries[i])));assert.equal(current().phase,i+2);
   switchPage(d.discoveries[i]);
   click('close');load();open(p);
   if(i<2){click('review');assert(has(tr(d.discoveries[i])));click('close');}
   else click('object');
   assert.equal(current().phase,i+2+Number(i===2&&practice));
  }
  if(!practice){assert(!ui.lit(a));finish(a);}
  assert.deepEqual(current(),state(5,choice));assert(ui.lit(a));
  assert(has(tr(d.reveal[0])));assert(body.all.some(n=>n.src===images.get(a)&&n.alt===tr(d.reward)));
  click('next');switchPage(d.reveal[1]);assert(has(tr(d.reveal[1])));click('close');ui.meet(a);
  for(let i=0;i<5;i++){
   if(i===2){click('close');load();ui.meet(a);}
   switchPage(end[i]);assert(has(tr(end[i])));assert.equal(current().reply,i);
   if(i<4)key('ArrowRight');
  }
  assert.deepEqual(current(),state(6,choice));assert.equal(ui.hint(a),'');
  const complete=disk.slice();click('replay');assert(has(tr(main[0])));
  for(let i=1;i<16;i++)key('Enter');
  switchPage(main[15]);assert(has(tr(main[15])));click('return');assert(has(tr(end[0])));click('close');
  assert.deepEqual(disk,complete);assert.deepEqual(disk.slice(0,legacy.length),legacy);assert.equal(disk.length,legacy.length+1);
 }
 load();ui.banner(body,at);click('shelf');
 assert.equal(body.all.filter(n=>n.tagName==='IMG').length,7);
 assert(body.all.some(n=>n.className==='rail complete'));
 for(const a of halls)assert(has(tr(stories[a].callbacks[choice])));
 assert.equal(restored(j).mask,3);assert.equal(restored(j).light,false);
 assert.equal(restored(j).F,undefined);
 host.stop();
 disk=disk.filter(row=>!row.startsWith('stella108/'));load();ui.banner(body,at);click('shelf');
 assert(!body.all.some(n=>n.className==='rail complete'));
 assert.equal(body.all.filter(n=>n.tagName==='SPAN'&&n.className==='on').length,7);
 host.stop();
}
for(const lang of ['zh','en'])for(const choice of [0,1,2])trial(lang,choice);
console.log('PASS 7 keepsakes, 42 bilingual routes of 16+5 pages, ordered clues, final objects, Make 24, replay, complete album, legacy isolation and journal recovery');
