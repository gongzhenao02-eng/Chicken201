// node tests/native/v87/story101.mjs. Exercise in-room interactions against the real journal.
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
const j={lang:'zh',progress:['enter:campus','gallery94/1/fake']};
let story,saves=0,resumes=0,route,warning;
const open=()=>{body.replaceChildren();story.render();};
const host={s,j,body,say:(a,b)=>j.lang==='zh'?a:b,toast:t=>{warning=t;},save:()=>{saves++;},
 walkDorm:id=>{route=id;},show:id=>{assert.equal(id,'platform94');open();},stop:()=>{resumes++;body.replaceChildren();}};
story=platform94(host);
const find=id=>body.all.find(o=>o.dataset.story===id);
const click=(...ids)=>{for(const id of ids){const a=find(id);assert(a,'Expected '+id);a.onclick();}};
const slide=(id,v)=>{const input=find(id);input.value=String(v);input.oninput();};
assert(!story.open('F'));assert(!story.open('A','bad'));assert(!story.status('F').done);
open();
for(const letter of 'ABCDEFGH'){
 click(letter,letter==='F'?'west':'walk'+letter,'index');
 assert.equal(route,letter);
}
s.scene='inside';
const puzzle={
 A(){click('check');assert(!story.status('A').solved);slide('align',4);click('check');},
 B(){click('gate0','gate0','gate1','gate2','check');assert(!story.status('B').solved);click('gate2','check');},
 C(){slide('align',17);click('check');assert(!story.status('C').solved);click('wide','check');},
 D(){slide('align',7);click('check');assert(!story.status('D').solved);slide('align',4);click('check');},
 E(){click('bowl1');assert(!find('books'));click('bowl0','books');},
 G(){click('auto','switch','left','right');assert(!story.status('G').solved);click('right');},
 H(){click('tray','cup');}
};
let count=0;
for(const letter of 'HCEAGBD'){
 for(const k of ['left','right','back','talk'])assert(story.label(letter,k));
 assert.equal(story.label(letter,'talk'),story.label(letter,'npc'));
 assert.equal(story.status(letter).count,count);
 story.open(letter);assert(!find('choose0'));click('resume');
 assert(story.status(letter).visited);assert(!story.status(letter).clue);
 story.open(letter,'right');assert(!find('check'));click('resume');
 story.open(letter,'left');if(letter==='H')click('route4');
 click('collect','resume');
 assert(story.status(letter).clue);assert(!story.status(letter).solved);
 if(letter==='H'){assert.equal(story.status(letter).line,4);assert(!story.status('F').done);}
 j.progress=JSON.parse(JSON.stringify(j.progress));
 story=platform94(host);
 story.open(letter,'right');puzzle[letter]();click('resume');
 assert(story.status(letter).solved);assert(!story.status(letter).done);
 story.open(letter,count%2?'talk':'back');
 click('choose1','resume');
 assert.equal(story.status(letter).count,++count);
 assert.equal(story.status(letter).choice,1);
 story.open(letter);click('another','choose0','resume');
 assert.equal(story.status(letter).choice,1);
}
assert.equal(count,7);assert(resumes>=42);
assert.equal(j.progress.filter(v=>v.startsWith('rooms101/')).length,1);
assert.equal(j.progress.filter(v=>v.startsWith('platform94/')).length,1);
assert(!s.starry93);
story.open('H','back');assert(!find('depart'));
j.progress.push('gallery94/1/2026-12-25/0');
story.open('H','back');assert.equal(story.status('H').count,8);
click('depart','sun','shutter','take','left','left','left','far','use');
assert.equal(story.status('A').endings,1);
j.lang='en';story.open('E');assert.equal(story.label('E','npc'),'June Mercer');
const orphan=find('another');j.progress=[];orphan.onclick();assert(!find('choose0'));
assert(!story.status('A').done);assert(!story.status('E').visited);
j.progress=Array.from({length:500},(_,i)=>'other/'+i);
story.open('H','left');click('collect');assert.equal(j.progress.length,500);
assert.match(warning,/full/);
console.log('PASS seven physical story lines, four points per hall, English and Chinese, journal continuity, first answers, train gate, ordinals, rewind and save limits');
