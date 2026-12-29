// node tests/native/v87/platform94.mjs. Exercise real journal button handlers,
// including an old gallery save and switching to a different local journal.
import assert from 'node:assert/strict';
import {platform94} from '../../../dku-online/src/native87/platform94.mjs';
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.textContent='';}
 append(child){child.remove();this.children.push(child);child.parent=this;}
 remove(){
  if(!this.parent)return;
  this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;
 }
 replaceChildren(){for(const ch of this.children)ch.parent=null;this.children=[];}
 get childElementCount(){return this.children.length;}
 get isConnected(){return this===body||!!this.parent?.isConnected;}
 get nextElementSibling(){return this.parent.children[this.parent.children.indexOf(this)+1];}
 get all(){return [this,...this.children.flatMap(c=>c.all)];}
 closest(){return null;}
 focus(){}
 setAttribute(name,v){this[name]=v;}
}
globalThis.document={createElement:name=>new Element(name)};
const body=new Element('article'),s={scene:'campus',x:14,y:9,starry93:false};
const j={lang:'zh',progress:['enter:campus','gallery94/book/0','gallery94/3/fake']};
let saves=0,route,opened,warning;
const host={s,j,body,say:(a,b)=>j.lang==='zh'?a:b,toast:t=>{warning=t;},save:()=>{saves++;},
 walk:id=>{route=id;},show:id=>{opened=id;},button:(label,on)=>{const o=new Element('button');o.textContent=label;o.onclick=on;body.append(o);return o;}};
const {render,offer}=platform94(host);
const find=id=>body.all.find(o=>o.dataset.story===id);
const click=(...ids)=>{for(const id of ids){const a=find(id);assert(a,'Expected '+id);a.onclick();}};
const slide=(id,v)=>{const input=find(id);input.value=String(v);input.oninput();};
const open=()=>{body.replaceChildren();render();};
offer();assert.equal(body.children.length,1);
body.children[0].onclick();assert.equal(opened,'platform94');
open();
assert(!find('album'));assert(!find('depart'));
click('F','west');
assert.equal(route,'door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3');
assert.equal(saves,0,'navigation must not grant the painter stamp');
click('index');
for(const [i,id] of ['H','C','B','G','A','E','D'].entries()){
 click(id);
 if(id==='A'||id==='C'){
  click('check');assert(!find('choose0'));assert(warning);
  slide('align',id==='A'?4:17);click('check');
 }else while(find('inspect'))click('inspect');
 click('choose'+String(i%2),'index');
 assert(find('album'));assert(!find('depart'));
}
assert.equal(saves,7);
assert.equal(j.progress.length,4);
const initial=[...j.progress];
click('A','another','choose1','index');
assert.deepEqual(j.progress,initial,'replay must preserve the initial choice');
click('album','light');
const img=body.all.find(n=>n.tag==='img');
assert(img.src.startsWith('data:image/svg+xml'));
slide('rewind',0);const one=img.src;slide('rewind',8);slide('rewind',0);
assert.notEqual(one,img.src);
click('missing');assert(find('west'));
j.progress.push('gallery94/2/2026-12-25/0');
open();assert(find('depart'));
click('depart','sun','shutter','take','hand','left','hand','left','left','left','far','use');
assert(find('sleeve'));click('sleeve','again','next','use');
assert(body.all.some(o=>o.textContent.includes('脚灯')));
click('again','previous','use','ninth','door0','door1','door2','door3');
assert(body.all.some(o=>o.textContent.includes('已送达')));
assert.equal(j.progress.filter(v=>v.startsWith('platform94/')).length,1);
assert.match(j.progress.find(v=>v.startsWith('platform94/')),/\/7\/1$/);
assert.deepEqual(s,{scene:'campus',x:14,y:9,starry93:false},'journal must not change the world');
open();click('album');
for(const id of ['memory0','memory1','memory2'])assert(find(id));
const oldEntry=find('memory0');
j.lang='en';j.progress=[];oldEntry.onclick();open();
assert(!find('album')&&!find('depart'));
assert.match(find('A').textContent,/Amberleaf Post/);
j.progress=['gallery94/0/2026-10-01/1'];
open();assert(find('album'));assert(!find('depart'));
s.scene='gallery-15f';click('F');assert(find('leave')&&!find('west'));
j.progress=Array.from({length:500},(_,i)=>'old/'+i);
open();click('H','inspect','inspect','choose0');
assert.equal(j.progress.length,500);assert.match(warning,/full/);
console.log('Journal stamp order, gallery gate, photos, controls, all endings, ninth door, replay and isolation passed.');
