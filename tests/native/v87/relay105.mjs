// Test public callbacks with the actual bilingual script, including switching
// journals mid-dialogue, unfinished work and a quota error.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {lobbyRelay,relayState} from '../../../dku-online/src/native87/relay105.mjs';
const data=JSON.parse(readFileSync('shared/gallery94/relay105.json'));
const check=pair=>assert(pair.length===2&&pair.every(line=>typeof line==='string'&&line.trim()));
assert.equal(data.chapters.map(c=>c.letter).join(''),'ABCDEFGH');
for(const c of data.chapters){
 assert.equal(c.options.length,3);assert.equal(c.lines.length,2);assert.equal(c.after.length,2);
 for(const pair of [c.name,c.task,c.early,...c.lines,c.question,...c.options,c.hint,c.item,c.reply,...c.after])check(pair);
 check(c.options[c.correct]);
}
assert.equal(new Set(data.chapters.map(c=>c.item[0])).size,8);
assert.equal(data.endings.length,2);
for(const end of data.endings)for(const pair of [end.title,end.choice,...end.lines,end.souvenir])check(pair);
class Element{
 constructor(tag){this.tag=tag;this.dataset={};this.children=[];this.style={setProperty(){}};this.textContent='';}
 append(e){this.children.push(e);e.parent=this;}
 remove(){this.parent.children=this.parent.children.filter(e=>e!==this);this.parent=null;}
 replaceChildren(){for(const c of this.children)c.parent=null;this.children=[];}
 get isConnected(){return this===body||!!this.parent?.isConnected;}
 get childElementCount(){return this.children.length;}
 get all(){return [this,...this.children.flatMap(c=>c.all)];}
 setAttribute(n,v){this[n]=v;}
 closest(){return null;}
 focus(){}
}
const body=new Element('article');
globalThis.document={createElement:tag=>new Element(tag)};
const find=key=>body.all.find(e=>e.dataset.relay===key);
const click=(...keys)=>{for(const k of keys){const b=find(k);assert(b&&!b.disabled,'Missing control '+k);b.onclick();}};
const has=text=>body.all.some(e=>e.textContent.includes(text));
const old=['gallery94/2/2026-12-25/1','platform94/0-------/1/0','rooms101/30000000/1','enter:campus'];
for(const lang of ['zh','en']){
 let at='',walked,notice='',ok=true,saved;
 const j={progress:old.slice(),lang},s={scene:'campus',prefs:{mute:true}};
 const dorm={letter:()=>at==='F'?'':at,route:a=>walked=a,title:a=>a,arrive:a=>at=a};
 const say=(a,b)=>lang==='zh'?a:b;
 const pick=pair=>say(...pair);
 const host={data,s,j,say,dorm,hall:{active:()=>at==='F'},save:()=>{if(ok)saved=j.progress.slice();return ok;},
   toast:t=>notice=t,stop:()=>body.replaceChildren(),show:id=>{assert.equal(id,'relay105');body.replaceChildren();relay.render(body);}};
 let relay=lobbyRelay(host);
 assert(!relay.talk('A'));
 relay.banner(body);click('log','route');assert.equal(walked,'A');
 at='H';relay.talk('H');assert(!find('investigate'));assert(has(pick(data.chapters[7].early)));
 click('travel');assert.equal(at,'A');
 relay.talk('A');click('investigate');const stale=find('pick-1');j.progress=old.slice();stale.onclick();
 assert.equal(relay.state().count,0);assert.equal(j.progress.length,old.length);
 j.progress=Array(499).fill('other');relay.talk('A');click('investigate','pick-1');assert(notice);assert.equal(relay.state().count,0);
 j.progress=old.slice();s.scene='indoor';
 for(const [i,c] of data.chapters.entries()){
  at=c.letter;assert(relay.hint(at));assert(relay.talk(at));
  assert(has(pick(c.lines[0])));assert(has(pick(c.lines[1])));
  click('investigate','pick-'+((c.correct+1)%3));assert(has(pick(c.hint)));
  assert.equal(relay.state().count,i);click('read','investigate');
  const answer=find('pick-'+c.correct);if(i===2)ok=false;
  answer.onclick();answer.onclick();assert.equal(relay.state().count,i+1);
  if(!ok){ok=true;click('retry');}
  assert(has(pick(c.reply)));assert(has(pick(c.item)));assert(!relay.hint(at)||at==='H');
  assert.equal(saved.length,old.length+1);assert.deepEqual(saved.slice(0,-1),old);
  if(i<7){click('travel');assert.equal(at,data.chapters[i+1].letter);}
  j.progress=saved.slice();relay=lobbyRelay(host);
 }
 assert.equal(relay.state().ending,0);
 relay.talk('H');click('screen','later');relay.talk('H');click('screen');
 const ending=lang==='zh'?0:1;click('ending-'+ending);
 assert(has(pick(data.endings[ending].souvenir)));
 click('book','clue-F');assert(has(pick(data.chapters[5].reply)));
 for(const c of data.chapters){at=c.letter;relay.talk(at);assert(has(pick(c.after[ending])));assert(!find('investigate'));}
 assert.equal(relay.state().ending,ending+1);assert.equal(saved.at(-1),'relay105/8/'+(ending+1));
 j.progress=old.slice();assert.equal(relay.state().count,0);
}
for(const v of ['relay105/9/0','relay105/2/2','relay105/8/7','relay105/old/0','relay105/8/0/x']){
 assert.equal(relayState({progress:[v]}).count,0);
}
console.log('PASS bilingual A-H interviews, wrong-answer hints, 8 clues, 2 endings, 16 callbacks, no stale/remote advances, resume and save retry.');
