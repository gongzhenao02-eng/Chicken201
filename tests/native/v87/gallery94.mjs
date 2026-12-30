// Node 24.2+, after the ordinary Web build. No browser, GPU or user storage.
// Run with node tests/native/v87/gallery94.mjs. Navigation, room collision,
// keyboard routing and persistence use the release modules and actual grids.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {runInNewContext} from 'node:vm';
import {setImmediate as settle} from 'node:timers/promises';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {blank,persist,restore,valid,mainKey} from '../../../dku-online/native/save.mjs';
import {installGallery,galleryScene,westDoor,reward,clearHall} from '../../../dku-online/native/gallery94.mjs';
import {identities} from '../../../dku-online/native/names110.mjs';

const F=identities.F;
const path=new URL('../../../dku-online/native/',import.meta.url);
const read=name=>readFileSync(new URL(name,path));
const campus=JSON.parse(read('pack/campus.json'));
const grids=Object.fromEntries(Object.keys(campus.scenes).map(id=>[id,read('pack/'+id+'.stand')]));
const room='undergraduate-student-residence-courtyard-iii';
const doors=campus.doors.filter(d=>d.scene===room&&d.active);
assert.equal(doors.length,4);assert(doors.some(d=>d.id===westDoor&&d.dx===-1));
const catalog=JSON.parse(read('gallery94/catalog.json'));
for(const k of ['id','file','en','zh'])assert.equal(new Set(catalog.map(row=>row[k])).size,35);
for(const side of ['L','R'])assert.equal(catalog.filter(row=>row.side===side).length,9);
assert.equal(catalog.at(-1).id,'END');assert.equal(catalog.at(-1).zh,'星月夜');
assert.equal(catalog.at(-1).s,84);
const distinct=new Set();
for(const row of catalog){
 for(const k of ['author','artist','year','museum','hint','hintEn','source','credit','license'])assert(row[k],row.id+' '+k);
 for(const file of [row.file,row.small]){
  const image=read('gallery94/'+file);
  assert.equal(image.toString('ascii',0,4),'RIFF');assert.equal(image.toString('ascii',8,12),'WEBP');
  assert.equal(image.readUInt32LE(4)+8,image.length);
  distinct.add(createHash('sha256').update(image).digest('hex'));
 }
}
assert.equal(distinct.size,70);
let coarse=false,reduced=false,missing=false;
const requested=[];
globalThis.matchMedia=query=>({get matches(){return query.includes('coarse')?coarse:reduced;}});
globalThis.fetch=async file=>{
 assert.match(file,/^gallery94\/(?:catalog\.json|\d\d\.webp)$/);
 requested.push(file);
 if(missing)return new Response(null,{status:503});
 return new Response(read(file));
};
class Node {
 constructor(tag){this.tagName=tag.toUpperCase();this.style={};this.dataset={};this.children=[];this.textContent='';this.width=360;this.height=210;}
 append(node){this.children.push(node);node.parent=this;}
 replaceChildren(){for(const c of this.children)c.parent=null;this.children=[];}
 setAttribute(k,v){this[k]=v;}
 get isConnected(){return this===document.body||!!this.parent?.isConnected;}
 get all(){return [this,...this.children.flatMap(n=>n.all)];}
 get text(){return this.all.map(n=>n.textContent).join(' ');}
 get visible(){return this.isConnected&&!this.hidden&&(!this.parent||this.parent.visible);}
 by(cls){return this.all.find(e=>e.className===cls);}
 tag(name){return this.all.find(e=>e.tagName===name);}
 find(t){return this.all.find(e=>e.visible&&e.tagName==='BUTTON'&&e.textContent===t);}
 press(t){const el=this.find(t);assert(el,'Expected button '+t+' in '+this.text);el.click();}
 click(){this.onclick({stopPropagation(){}});}
 focus(){document.activeElement=this;}
 setPointerCapture(id){this.captured=id;}
 set src(url){this.url=url;this.onload?.();}
}
// Exercise the keydown function as shipped, with the same hall and assigned
// interaction key. Exclude startup and rendering from this isolated test.
const main=read('main.mjs').toString('utf8');
const listener=main.match(/window\.addEventListener\('keydown',e=>\{\s*if\(arrival\.open\|\|album\.active\(\)\)return;[\s\S]*?\n  \}\);/)?.[0];
assert(listener,'missing main key router');
function session(){
 const data={...campus,scenes:{...campus.scenes}};
 const s=new Motion(data,grids),j=blank(s),store=new Map(),notices=[];
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const steering={orbit:{yaw:0}};
 globalThis.document={hidden:false,body:new Node('body'),head:new Node('head'),createElement:tag=>new Node(tag)};
 s.prefs={bind:'E',quality:'low',starry93:true};s.starry93=true;
 const hall=installGallery(s);
 // main.ts registers the independent virtual scene after loading .stand files.
 data.scenes[hall.scene]={w:12,h:84,doors:[],boxes:{},slice:[0,0]};
 const save=()=>persist(s,j,storage);
 const canvas=new Node('canvas');
 hall.bind({s,j,canvas,save,steering,clear:()=>s.travel.stop(),toast:n=>notices.push(n)});
 const root=document.body.children[0],target=root.by('target'),panel=root.tag('SECTION');
 let dispatch,tours=0;
 const panels=[];
 const inactive={active:()=>false};
 runInNewContext(listener,{
  atlas:{open:()=>panels.push('atlas')},link:inactive,show:k=>panels.push(k),
  window:{addEventListener:(_,fn)=>{dispatch=fn;}},s,j,hall,wantAB:false,arrival:{},album:inactive,tablet:{openNow:false},dialog:{open:false},canvas,
  views:{outdoors:()=>s.scene==='campus'},scenes:inactive,studio:inactive,npcUi:null,keys:new Set(),heldDuringTalk:new Set(),pilot:{},perf94:null,
  shortcuts:{KeyM:'map',KeyN:'sky'},abUI:{tourKey:code=>{if(code!=='KeyJ')return false;tours++;return true;}},
  action(k){if(!hall.handle(k)&&k==='sky')hall.disable();}
 });
 const key=(code,props={})=>dispatch({code,preventDefault(){},...props});
 const tick=(dt=.016,visible=true)=>hall.frame(dt,visible);
 function enter(door=s.doors[westDoor],network=false){
  Object.assign(s,{x:door.outside.x,y:door.outside.y,scene:'campus',lock:'',last:''});
  s.travel.reset();assert(s.clear(s.x,s.y));let event;
  for(let i=0;i<12&&!event;i++)event=s.travel.step(s,-door.dx,-door.dy,false,0,false,network);
  assert.equal(event,door.id,'step through '+door.id);assert.equal(s.last,door.id);
  assert.equal(s.scene,door.id===westDoor&&!network?galleryScene:room);
 }
 function aim(x,z,yaw){
  assert(clearHall(x,z),'invalid test location '+[x,z]);
  s.x=x*data.meterScale;s.y=-z*data.meterScale;
  steering.orbit.yaw=yaw;tick();
 }
 function painter(){aim(2.1,81.8,-Math.PI/2);assert(target.visible);assert.match(target.textContent,/画家|painter/);}
 // Exercise the normal frame refresh with the panel still open. A locale
 // change must not replay an interaction, reload an image or write a clue.
 function swap(expected,verify){
  const original=j.lang,text=panel.text,progress=[...j.progress],reads=requested.length;
  const page=panel['data-page'],scene=panel['data-scene'];
  for(const lang of [original==='en'?'zh':'en',original]){
   j.lang=lang;tick();
   assert(panel.visible);assert.equal(panel['data-page'],page);assert.equal(panel['data-scene'],scene);
   assert.deepEqual(j.progress,progress);assert.equal(requested.length,reads);
   if(lang==='en'){
    for(const label of expected)assert(panel.text.includes(label),'Missing '+label+' in '+scene);
    for(const el of panel.all)for(const str of [el.textContent,el['aria-label'],el.alt])
     if(str)assert.doesNotMatch(str,/\p{Script=Han}/u);
   }
   verify?.(lang);
  }
  assert.equal(panel.text,text);
 }
 function reload(){
  const result=restore(s,storage);assert.equal(result.blocked,false);
  Object.assign(j,result.j);
  for(const k of ['scene','x','y','last'])s[k]=j[k];
  hall.restore();tick();
 }
 return {s,j,store,storage,notices,hall,steering,root,target,panel,save,key,tick,enter,aim,painter,swap,reload,tours:()=>tours,panels};
}

{
 const {s,hall,enter,save,reload,aim,key,root,tick,tours,panels}=session();
 for(const d of doors){
  if(d.id===westDoor)continue;
  enter(d);assert(!hall.active());assert(s.clear(s.x,s.y));
  save();reload();assert.equal(s.scene,room);
 }
 // Network moves retain the server's original room and west exit.
 const w=s.doors[westDoor];enter(w,true);save();reload();
 assert.equal(s.scene,room);s.lock='';
 assert.equal(s.step(w.dx,w.dy),westDoor);assert.equal(s.scene,'campus');
 s.ab={visiting:true,active:()=>true};key('KeyJ');assert.equal(tours(),1);delete s.ab;
 assert.deepEqual(panels,[]);
 key('KeyJ');key('KeyM',{shiftKey:true});assert.deepEqual(panels,['mystery120','atlas']);
 enter();await settle();tick();assert.equal(hall.position()[1],3.35);
 assert.equal(hall.catalogue.length,35);
 assert(!clearHall(0,84));assert(!clearHall(0,0));assert(!clearHall(3.65,81.8));
 assert(!clearHall(3.5,44+20));assert(!clearHall(-4,44));
 assert(hall.boom({x:0,y:1,z:-1},0,1,0,4)<1);
 for(let i=0;i<60;i++)s.travel.step(s,0,-1,false,0,false);
 assert(hall.position()[1]>40);
 aim(0,44,Math.PI/2);
 key('KeyM');assert(hall.modal);assert.match(root.text,/44\.0/);
 assert(!root.text.includes('纪念卡'));key('KeyM');
 aim(0,2.5,Math.PI);
 let event='';
 for(let i=0;i<6&&!event;i++)event=s.travel.step(s,0,1,false,0,false);
 assert.equal(event,westDoor);assert.equal(s.scene,'campus');
 assert.deepEqual([s.x,s.y],[w.outside.x,w.outside.y]);assert.equal(s.lock,westDoor);
 assert(s.facing[0]*w.dx+s.facing[1]*w.dy>.99);assert(s.clear(s.x,s.y));
 // Continuing outwards cannot bounce back. Re-entry is deliberate.
 for(let i=0;i<5;i++)assert.equal(s.step(w.dx,w.dy),'');
 assert.equal(s.scene,'campus');assert.equal(s.lock,'');
 enter();tick();key('KeyM');root.press('回到校园');assert.equal(s.scene,'campus');
 assert(!hall.owned);
}
{
 const {s,j,store,hall,enter,tick,key,aim,target,panel,root,painter,swap,reload,save}=session();
 assert(!s.starry93&&!hall.owned,'legacy prefs do not unlock the theme');
 for(const fake of ['starry93','gallery94/END','gallery94/L01','gallery94/2','gallery94/3/2026-11-11/1','gallery94/1/invalid/1','gallery94/0/2026-11-11/2','platform94/00000-00/0/0'])
  assert(!reward({progress:[fake]}),fake);
 for(const code of ['KeyJ','KeyX','KeyN']){key(code);key(code,{shiftKey:true});}
 assert(!s.starry93&&!hall.owned);
 enter();await settle();tick();save();reload();
 const stored=JSON.parse(store.get(mainKey));
 assert.equal(stored.scene,galleryScene);assert(valid(s,stored));
 assert(!valid(s,{...stored,last:doors.find(d=>d.id!==westDoor).id}));
 assert(!valid(s,{...stored,x:99999}));
 for(const [i,p] of catalog.entries()){
  const end=p.id==='END',left=p.side==='L';
  j.lang=i%2?'en':'zh';s.prefs.bind=i%2?'J':'E';
  if(p.side==='W'){
   const n=Number(p.id.slice(1))-1;
   aim(-14-5.6*Math.floor(n/2),n%2?70.65:64.35,n%2?0:Math.PI);
  }else aim(end?0:left?-2:2,end?82:p.s,end?0:left?Math.PI/2:-Math.PI/2);
  assert(target.visible);assert(target.textContent.startsWith(s.prefs.bind+' '));
  assert(target.textContent.includes(i%2?p.en:p.zh));
  const pos=[s.x,s.y];
  if(i%2)key('KeyJ');else target.click();
  assert(hall.modal);assert.equal(hall.performance,null);
  assert.equal(s.step(0,-1),'');assert.deepEqual([s.x,s.y],pos);
  await settle();
  for(const value of [...(i%2?[p.en,p.artist,p.hintEn]:[p.zh,p.en,p.author,p.artist,p.hint]),String(p.year),p.museum])assert(panel.text.includes(value),value);
  if(i%2)assert.doesNotMatch(panel.text,/\p{Script=Han}/u);
  const img=panel.tag('IMG');assert.equal(img.alt,i%2?p.en:p.zh);assert(img.url?.startsWith('blob:'));
  if(!i){
   const stage=panel.by('stage');
   panel.press('＋');assert.match(img.style.transform,/scale\(1.5\)/);
   stage.onpointerdown({pointerId:8,clientX:2,clientY:2});
   stage.onpointermove({clientX:42,clientY:32});assert.equal(stage.captured,8);
   assert.match(img.style.transform,/40px,30px/);stage.onlostpointercapture();
   stage.onwheel({deltaY:-1,preventDefault(){}});assert.match(img.style.transform,/scale\(1.9\)/);
  }
  const transform=img.style.transform;
  swap([p.en,p.artist,p.hintEn,p.museum],lang=>{
   assert.equal(panel.tag('IMG'),img);assert.equal(img.style.transform,transform);
   assert.equal(img.alt,p[lang]);assert.equal(panel['aria-label'],panel.tag('H2').textContent);
   if(lang==='en'){
    assert.equal(panel.tag('H2').textContent.split(p.en).length,2);
    assert.equal(panel.tag('SMALL').textContent.split(p.artist).length,2);
    assert(panel.all.some(el=>el['aria-label']==='Zoom in'));
    assert(panel.all.some(el=>el['aria-label']==='Zoom out'));
   }else for(const value of [p.zh,p.author,p.hint])assert(panel.text.includes(value),value);
  });
  if(!i){
   key('Digit0');assert.match(img.style.transform,/scale\(1\)/);
  }
  key('KeyX');key('Escape');assert(!hall.modal&&!hall.owned&&!s.starry93);
  assert.deepEqual([s.x,s.y],pos);
 }
 assert.equal(j.progress.length,35);
 assert(catalog.every(p=>requested.includes('gallery94/'+p.file)));
 key('KeyM');assert.match(panel.text,/✧ 15F/);panel.press(catalog[0].zh);await settle();
 panel.press('返回');assert.match(panel.text,/私人手记/);key('Escape');
 aim(2.1,81.8,Math.PI/2);assert(target.visible);assert.match(target.textContent,/端详.*星月夜/);
 painter();key('KeyE');assert(hall.modal);panel.press('稍后再来');assert(!hall.owned);
 painter();target.click();key('Escape');assert(!hall.owned);
 reload();assert(!hall.owned&&!s.starry93);
}
for(let answer=0;answer<3;answer++){
 coarse=answer===1;reduced=answer===2;
 const {s,j,hall,enter,tick,key,painter,root,target,panel,store,reload,notices}=session();
 s.prefs.bind=answer===0?'J':answer===1?'X':'E';
 enter();await settle();painter();
 assert(!hall.owned&&!s.starry93);
 key('Key'+s.prefs.bind,{repeat:true});assert(!hall.modal);
 key('Key'+s.prefs.bind);assert(hall.modal);
 key('Digit1',{repeat:true});key('Digit1',{ctrlKey:true});assert(!hall.owned);
 assert.match(panel.text,/初遇.*1 \/ 5/);const line=panel.text;
 tick(360);key('Digit3');key('Key'+s.prefs.bind,{repeat:true});assert.equal(panel.text,line);
 assert(!hall.owned);assert(!panel.find('回到校园'));
 const pages=new Set([line]);
 for(let i=2;i<=5;i++){
   key('Key'+s.prefs.bind);pages.add(panel.text);assert(panel.text.includes(i+' / 5'));
 }
 assert.equal(pages.size,5);key('ArrowLeft');assert.match(panel.text,/4 \/ 5/);
 panel.press('直接回答');assert.match(panel.text,/5 \/ 5/);
 key('Digit1',{repeat:true});key('Digit2',{ctrlKey:true});assert(!hall.owned);
 const option=panel.all.find(e=>e.tagName==='BUTTON'&&e.textContent.startsWith(String(answer+1)));
 if(answer===1)option.click();else key('Digit'+(answer+1));
 option.click(); // A detached button must never grant a duplicate.
 assert(hall.owned&&s.starry93);
 if(reduced)assert.equal(hall.performance,null);
 else assert.equal(hall.performance.selection,answer);
 assert.match(panel.text,/已解锁.*已开启/);
 if(answer===1)assert.match(panel.text,/Shift\+X/);
 assert.equal(j.progress.length,1);assert.equal(reward(j)[1],String(answer));
 assert.equal(reward(JSON.parse(store.get(mainKey)))[3],'1','write before reveal completes');
 if(answer===0){
  document.hidden=true;tick(7);assert(hall.modal);document.hidden=false;
  tick(5.9);assert(hall.modal);tick(.2);
 }else tick(100);
 const reply=panel.text;tick(300);
 assert.equal(panel.text,reply,'feedback stays visible after effects complete');assert(hall.modal);
 assert.equal(hall.performance,null);
 const switchSky={shiftKey:s.prefs.bind==='X'};
 key('KeyX',{...switchSky,repeat:true});assert(s.starry93);
 key('KeyX',switchSky);assert(!s.starry93);assert.match(panel.text,/开启星月夜/);
 key('KeyX',switchSky);assert(s.starry93);assert.match(panel.text,/1 \/ 3/);
 key('Enter');assert.match(panel.text,/2 \/ 3/);key('Space');assert.match(panel.text,/3 \/ 3/);
 assert(panel.text.includes(['两个住处','银河','放低一点'][answer]));
 key('Space');assert(hall.modal,'no auto-dismiss on final page');
 panel.press('上一页');assert.match(panel.text,/2 \/ 3/);
 if(answer===1)panel.press('回到画廊');else key('Escape');
 assert(!hall.modal);assert.equal(hall.performance,null);assert(notices.length);
 reload();assert(hall.owned&&s.starry93&&!hall.performance);
 const original=j.progress[0];
 painter();target.click();assert.match(panel.text,/重逢.*1 \/ 3.*第一次的回答/);
 assert(panel.text.includes(['湖心亭','AB 的玻璃','回宿舍'][answer]));
 key('End');key('Digit'+((answer+1)%3+1));key('Space');assert.match(panel.text,/2 \/ 3/);key('Escape');
 assert.equal(j.progress[0],original);assert.equal(j.progress.length,1);
 if(coarse){
  tick();root.press('原光影');tick();assert(!s.starry93);
  root.press('星月夜');tick();assert(s.starry93);
 }
 key('KeyM');assert.match(panel.text,/纪念卡/);
 panel.press('回到门厅');tick();assert(hall.position()[1]<4);
 key('KeyM');panel.press('回到校园');tick();
 assert.equal(s.scene,'campus');assert(s.starry93);
 if(coarse){root.press('原光影');tick();root.press('星月夜');}
 s.prefs.bind='E';
 for(const props of [{repeat:true},{ctrlKey:true},{altKey:true},{metaKey:true},{isComposing:true},{keyCode:229},{target:{closest:()=>true,matches:()=>true}}]){
  key('KeyX',props);assert(s.starry93);
 }
 key('KeyX');assert(!s.starry93&&hall.owned);reload();assert(!s.starry93&&hall.owned);
 key('KeyX');assert(s.starry93);key('KeyN');assert(!s.starry93&&hall.owned);
 reload();assert(!s.starry93&&hall.owned);
 assert.equal(session().hall.owned,false,'no cross-journal unlock');
}
coarse=false;reduced=false;
{
 const {s,j,hall,enter,tick,key,painter,panel,reload,storage}=session();
 enter();await settle();painter();key('KeyE');key('End');key('Escape');
 assert(!hall.owned,'leaving the choice page is not an answer');
 j.quiet=true;
 // Storage failures must be visible and recoverable without repeating a choice.
 const put=storage.setItem;storage.setItem=()=>{throw Error('storage full');};
 painter();key('KeyE');key('End');key('Numpad1');
 tick(.3);assert(hall.modal&&hall.owned&&s.starry93&&!hall.performance);
 assert(panel.find('重试保存'));storage.setItem=put;panel.press('重试保存');
 assert(!panel.find('重试保存'));
 hall.assetError('theme');assert(hall.owned&&!s.starry93);assert(panel.find('开启星月夜'));
 reload();assert(hall.owned&&!s.starry93);
 painter();key('KeyE');key('End');key('Digit2');assert(!s.starry93);
 panel.press('开启星月夜');assert(s.starry93);assert.equal(reward(j)[1],'0');
 panel.press('回到校园');assert.equal(s.scene,'campus');
 reload();assert(hall.owned&&s.starry93);
}
{
 const {s,j,hall,enter,key,painter,panel,reload}=session();
 enter();await settle();painter();
 j.progress=Array.from({length:500},(_,k)=>'test/'+k);
 key('KeyE');key('End');key('Digit3');assert(!hall.owned);assert.match(panel.text,/手记已满/);
 j.progress.splice(0,2,'gallery94/L01','gallery94/END');
 key('Digit3');assert(hall.owned&&s.starry93);assert.equal(j.progress.length,500);
 reload();key('KeyM');assert(panel.find(catalog[0].zh));assert(panel.find(catalog.at(-1).zh));
 assert(j.progress.includes('test/499'));
}
{
 const {hall,root,enter,notices,tick,key}=session();
 missing=true;enter();await settle();tick();
 assert(!hall.catalogue&&notices.length);
 key('KeyM');missing=false;root.press('重新载入');await settle();tick();
 assert.equal(hall.catalogue.length,35);
 key('KeyM');root.press('回到校园');assert(!hall.active()&&!hall.owned);
}
console.log('Gallery 15F passed: four entrances, return lock, legacy and network room, 35 labels and artworks, manual 5/3-page readings, three 3-page replies, long idles, full journal, failed write and sky retry, replay, refusal, touch, reduced motion, controls, save isolation and asset retry.');

// Stella and the painter can be completed independently and in either order.
// Only inspecting a successfully decoded picture in person leaves a trace.
for(const choice of [0,1,2]){
 const {s,hall,j,tick,key,enter,aim,panel,painter,reload,save}=session();
 const badge=()=>j.progress.filter(x=>x.startsWith('stella108/'));
 const step=n=>assert.deepEqual(badge(),['stella108/15/'+choice+'/'+n]);
 const control=id=>panel.all.find(e=>e.visible&&e['data-stella']===id);
 const talk=()=>{aim(-9,68.15,Math.PI);key('KeyE');assert(hall.modal);};
 const canvas=()=>{aim(-55.6,67.5,Math.PI/2);key('KeyE');};
 const inspect=async id=>{
   if(id==='W06')aim(-25.2,70.65,0);
   if(id==='W05')aim(-25.2,64.35,Math.PI);
   if(id==='R09')aim(2,62,-Math.PI/2);
   key('KeyE');assert(hall.modal);await settle();assert(panel.text.includes(id));key('Escape');
 };
 enter();await settle();
 j.lang=choice===1?'en':'zh';
 if(choice===2){painter();key('KeyE');key('End');key('Digit3');key('Escape');assert(hall.owned);}
 const sky=reward(j)?.[0];
 canvas();assert(!hall.stellaLit);key('Escape');
 await inspect('R09');assert.deepEqual(badge(),[]);
 talk();const start=panel.text;tick(650);assert.equal(panel.text,start);
 key('Digit2');assert.deepEqual(badge(),[]);
 key('KeyE');key('KeyE');const three=panel.text;key('Escape');reload();talk();assert.equal(panel.text,three);
 for(let i=0;i<3;i++)key('KeyE');
 assert(control('choice0'));key('KeyE');assert(control('choice0'));
 const old=control('choice'+choice);old.click();old.click();
 assert.equal(panel['data-page'],'7');const response=panel.text;
 key('ArrowLeft');assert(!control('choice0'));key('ArrowRight');assert.equal(panel.text,response);
 for(let i=0;i<9;i++)key('KeyE');
 step(1);key('ArrowLeft');key('Escape');reload();step(1);
 key('KeyM');panel.press(j.lang==='zh'?catalog[17].zh:catalog[17].en);await settle();step(1);key('Escape');
 await inspect('W05');step(1);
 missing=true;await inspect('R09');missing=false;step(1);
 aim(2,62,-Math.PI/2);key('KeyE');key('Escape');await settle();step(1);
 await inspect('R09');step(2);await inspect('R09');step(2);
 canvas();assert(!hall.stellaLit);key('Escape');step(2);
 await inspect('W06');step(3);save();reload();step(3);await inspect('W05');step(4);
 assert(!hall.stellaLit);canvas();step(5);assert(hall.stellaLit);key('Escape');
 reload();assert(hall.stellaLit);talk();assert.equal(panel['data-scene'],'stella-ending');
 for(let n=0;n<4;n++)key('KeyE');
 step(6);control('reread').click();assert.equal(panel['data-scene'],'stella-replay');
 key('Escape');reload();canvas();key('Escape');step(6);
 assert.equal(reward(j)?.[0],sky);assert.equal(s.starry93,!!sky);
}
{
 const {j,hall,key,enter,aim,panel}=session();
 enter();await settle();j.progress=Array.from({length:500},(_,i)=>'marker/'+i);
 aim(-9,68.15,Math.PI);key('KeyE');key('KeyE');
 assert(panel.text.includes('手记已满'));assert.equal(j.progress.length,500);
 assert.equal(j.progress[499],'marker/499');assert(!hall.stellaLit);
}
console.log('PASS Stella Web, 3 choices in two languages, 16 pages, resume, no timeout, no album or stale image credit, clue order, 5-page ending, original unlock isolation, replay and full journal');

{
 const {j,tick,key,enter,aim,panel,target,painter,swap}=session();
 enter();await settle();j.lang='zh';tick();
 key('KeyM');swap([F.hall,F.main,F.guest,F.tale]);key('Escape');
 painter();assert(target.text.includes(F.keeper));key('KeyE');
 for(let i=1;i<=5;i++){
  swap([F.keeper,'The Night Painter',i+' / 5']);
  if(i<5)key('KeyE');
 }
 key('Digit2');
 for(let i=1;i<=3;i++){
  swap([F.keeper,'The Night Painter','Starry Night unlocked',i+' / 3']);
  if(i<3)key('KeyE');
 }
 key('Escape');aim(-9,68.15,Math.PI);assert(target.text.includes(F.guest));key('KeyE');
 for(let i=1;i<=16;i++){
  assert.equal(panel['data-page'],String(i));swap([F.guest,F.tale,i+' / 16']);
  if(i<16)key(i===6?'Digit1':'KeyE');
 }
 key('Escape');
 for(const [x,z,a,clue] of [[2,62,-Math.PI/2,'River lights'],[-25.2,70.65,0,'Bridge in rain'],[-25.2,64.35,Math.PI,'Clearing sky']]){
  aim(x,z,a);key('KeyE');await settle();swap([clue]);key('Escape');
 }
 aim(-55.6,67.5,Math.PI/2);key('KeyE');swap([F.prize,'Hidden picture']);key('KeyE');swap([F.prize]);key('Escape');
 aim(-9,68.15,Math.PI);key('KeyE');
 for(let i=1;i<=5;i++){
  swap([F.guest,'Reply',i+' / 5']);
  if(i<5)key('KeyE');
 }
 key('Escape');key('KeyM');swap([F.hall,F.main,'Two Lights',F.prize]);key('Escape');
 console.log('PASS live language changes on 35 artworks, map, painter, Stella, clues, hidden painting and replies without losing progress.');
}

// Capture the text sent to the real Three.js gallery canvases. No GPU or
// image decoding is needed to verify all plaques, including the lazy wing.
{
 const three=new URL('../vendor/three.module.js',path).href;
 const hooks=registerHooks({resolve(id,c,next){
  if(id==='./public-assets.mjs')return next('data:text/javascript,export const mapTexture=()=>new Promise(()=>{});',c);
  return next(id==='three'?three:id,c);
 }});
 const T=await import(three),{hall94}=await import(new URL('hall94.mjs',path));
 hooks.deregister();
 const lines=[];let canvases=0;
 const ctx={fillText:text=>lines.push(text),fillRect(){},strokeRect(){},scale(){}};
 globalThis.document={createElement(tag){assert.equal(tag,'canvas');canvases++;return {getContext:()=>ctx};}};
 const j={lang:'en'},gallery={active:()=>true,catalogue:catalog,position:()=>[0,67.5]};
 const hall=hall94(new T.Scene(),{scene:galleryScene,gallery,doors:{},prefs:{quality:'low'}},j);
 function englishSigns(){
  const text=lines.join(' ');assert.doesNotMatch(text,/\p{Script=Han}/u);
  for(const p of catalog)assert(text.includes(p.en)&&text.includes(p.artist),p.en);
  for(const name of [F.hall,F.main,F.keeper,F.guest,F.prize,'The Night Painter'])assert(text.includes(name),name);
 }
 hall.update();englishSigns();const count=canvases;
 lines.length=0;hall.update();assert.equal(lines.length,0);
 j.lang='zh';hall.update();for(const p of catalog)assert(lines.includes(p.zh),p.zh);
 assert(lines.includes('对岸')&&lines.includes('画框之外'));
 lines.length=0;j.lang='en';hall.update();englishSigns();assert.equal(canvases,count);
 hall.dispose();
 console.log('PASS 35 bilingual wall plaques and gallery signs without redrawing each frame or allocating new canvases.');
}
