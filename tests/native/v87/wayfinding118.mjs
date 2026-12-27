// Node 24.2+ with the packaged Motion, Passage and campus data. The guide,
// doors, floor plans, objectives and route solvers come directly from source.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
const web=new URL('../../../dku-online/',import.meta.url);
const hooks=registerHooks({resolve(id,ctx,next){
 if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
 if(id==='./public-assets.mjs')return next(new URL('native/public-assets.mjs',web).href,ctx);
 return next(id,ctx);
}});
const T=await import('three');
const src=name=>import(new URL('src/native87/'+name+'.mjs',web));
const {installResidences}=await src('residences101');
const {plans,findPath,targetAt}=await src('plans102');
const {platform94}=await src('platform94');
const {lobbyRelay}=await src('relay105');
const {journal109}=await src('journal109');
const {installArt118}=await src('ab/art118');
const {installAB}=await import(new URL('src/native/ab/building.mjs',web));
const {guideAB}=await import(new URL('src/native/ab/guide.mjs',web));
const {places,tour,stops}=await import(new URL('src/native/ab/places.mjs',web));
const {Motion}=await import(new URL('native/motion.mjs',web));
const {Passage}=await import(new URL('native/passage.mjs',web));
hooks.deregister();
const read=name=>readFileSync(new URL('native/pack/'+name,web));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const state=new Motion(data,grids),j={lang:'zh',progress:[]};
state.prefs={bind:'E'};
const noop=()=>{},yes=()=>true;
// Use the actual controls. Record circle centres from the canvas commands
// rather than sharing a coordinate transform with the click implementation.
class Element {
 constructor(tag){this.tag=tag;}
 children=[];dataset={};attributes={};style={setProperty:noop};
 classList={add:noop,remove:noop,toggle:noop};
 append(...nodes){for(const node of nodes)this.insertBefore(node,null);}
 insertBefore(node,before){
   node.remove();
   this.children.splice(before?this.children.indexOf(before):this.children.length,0,node);
   node.parentElement=this;
 }
 remove(){
   const p=this.parentElement;
   if(p){p.children.splice(p.children.indexOf(this),1);this.parentElement=null;}
 }
 replaceChildren(...nodes){for(const child of [...this.children])child.remove();this.append(...nodes);}
 get isConnected(){return this===document.body||!!this.parentElement?.isConnected;}
 setAttribute(k,v){this.attributes[k]=v;}
 focus(){}
 getBoundingClientRect(){return {left:17,top:23,width:256,height:this.height/this.width*256};}
 getContext(){
   if(!this.ctx){
     this.points=[];
     this.ctx=new Proxy({
       clearRect:()=>{this.points=[];},
       fillText:(text,x,y)=>this.points.push([text,x,y]),
       createLinearGradient:()=>({addColorStop:noop})
     },{get:(o,id)=>o[id]??noop});
   }
   return this.ctx;
 }
 find(predicate){
   if(predicate(this))return this;
   for(const child of this.children){const item=child.find(predicate);if(item)return item;}
 }
 byClass(id){return this.find(el=>el.className===id);}
}
const create=type=>new Element(type);
globalThis.document={head:create('head'),body:create('body'),createElement:create,getElementById:()=>null};
const body=create('article');document.body.append(body);
const say=(zh,en)=>j.lang==='zh'?zh:en;
const steering={orbit:{yaw:0,goal:0,tilt:0,pitch:0}},canvas=create('canvas');
const dorm=installResidences(state),gallery=state.gallery={active:()=>false,owned:false};
const saved=journal109(j,yes);
let resumed=0;
const host={s:state,j,steering,canvas,say,clear:noop,allowed:yes,save:yes,
 stop:()=>resumed++,toast:t=>assert.fail(t),show:page=>assert.fail('unexpected interaction '+page)};
const relay=lobbyRelay({...host,dorm,hall:gallery,data:JSON.parse(readFileSync(new URL('../shared/gallery94/relay105.json',web)))});
host.story=platform94({...host,body,relay});dorm.bind(host);
const open=()=>{
 body.replaceChildren();dorm.frame(true);dorm.render(body);
 const panel=body.byClass('diagram'),list=panel.byClass('stops');
 assert.equal(list.children.length,6);
 const map=panel.find(o=>o.tag==='canvas'),jump=panel.find(o=>o.dataset.go118);
 const choose=key=>list.find(o=>o.dataset.map102===key);
 const active=()=>list.find(o=>o.attributes['aria-pressed']==='true').dataset.map102;
 return {map,jump,choose,active};
};
const cue=()=>{
 const {jump,active}=open();
 assert.equal(active(),jump.dataset.go118);
 return active();
};
const info=()=>document.body.find(o=>o.id==='r101-hud').byClass('info').textContent;
dorm.enter('A');
assert.equal(cue(),'talk');assert.equal(info(),relay.hint('A'));
saved.update({A:{phase:0,page:2,reply:0,choice:-1}});
assert.equal(cue(),'guest');assert.equal(info(),dorm.secrets.hint('A'));
saved.update({A:{phase:2,page:15,reply:0,choice:1}});
assert.equal(cue(),dorm.secrets.goal('A'));assert.equal(info(),dorm.secrets.hint('A'));
saved.update({A:{phase:6,page:15,reply:4,choice:1}});
assert.equal(cue(),'talk');
dorm.enter('B');
j.progress=[];assert.equal(cue(),'left');assert.ok(info().includes(host.story.label('B','left')));
j.progress.push('rooms101/02000000/0');assert.equal(cue(),'right');
j.progress[0]='rooms101/03000000/0';assert.equal(cue(),'talk');
j.progress.push('platform94/-1------/0/0');assert.equal(cue(),'exit');
j.progress.push('relay105/1/0');assert.equal(cue(),'talk');assert.equal(info(),relay.hint('B'));
const stale=open().jump;j.progress=[];stale.onclick();assert.equal(resumed,0);
const detached=open().jump;open();detached.onclick();assert.equal(resumed,0);
let paths=0;
for(const [a,plan] of Object.entries(plans)){
 dorm.enter(a);
 const positions=[plan.spawn,...plan.faces.map(([id])=>findPath(a,plan.spawn,id).at(-1))];
 for(const [i,[x,z]] of positions.entries()){
   j.lang=i%2?'zh':'en';
   for(const [key] of plan.faces){
     const scene=state.scene;
     state.x=x*k;state.y=-z*k;
     const {map,choose,jump,active}=open();
     const rect=map.getBoundingClientRect(),label=choose(key).textContent;
     const [,u,v]=map.points.find(q=>q[0]===label[0]);
     choose(key==='left'?'right':'left').onclick();
     map.onclick({clientX:rect.left+u/map.width*rect.width,clientY:rect.top+(v-1)/map.height*rect.height});
     assert.equal(active(),key);assert.equal(jump.disabled,false);
     assert.equal(state.x,x*k);assert.equal(state.y,-z*k);
     map.onclick({clientX:rect.left,clientY:rect.top});assert.equal(active(),key);
     jump.onclick();
     assert.equal(state.scene,scene);assert.deepEqual(j.progress,[]);
     assert.equal(targetAt(a,state.x/k,-state.y/k,steering.orbit.yaw),key);
     assert.equal(resumed,++paths);
   }
 }
}
assert.equal(paths,294);
console.log('PASS active objective priority, side story and relay, scaled number clicks and buttons,',paths,'safe arrivals including exits, no auto-interactions.');

const ab=installAB(state),pilot=new Passage(state);
const guide=guideAB({...host,pilot,stop:noop,open:noop,onPosition:noop,toast:noop});
const root=new T.Group();
for(const name of ['Backing','Lit.Wall']){
 const mesh=new T.Mesh();mesh.material.name=name;root.add(mesh);
}
assert.ok(ab.place(stops.atrium));ab.first=true;
function guideMap(){
 body.replaceChildren();guide.map(body);
 return {tabs:body.byClass('ab-tabs').children,list:body.byClass('ab-list'),options:body.byClass('ab-options').children};
}
const button=()=>body.byClass('ab-exhibit');
guideMap();assert.equal(button(),undefined);
const old=installArt118(root,{value:0},ab),dispose=installArt118(root,{value:0},ab);
old();assert.equal(ab.exhibitViews.length,2);
assert.equal(new Set(tour).size,75);
let connections=0;
for(const tree of [false,true]){
 ab.field.eventOn=tree;
 for(const point of ab.exhibitViews){
   const dest=ab.field.point(point.x,point.y,point.k);
   assert.ok(dest&&ab.graph.connected(dest));
   for(const p of places.flat()){
     assert.ok(ab.graph.path(ab.field.point(p.x,p.y,p.k),dest)?.length);connections++;
   }
 }
}
for(const lang of ['zh','en']){
 j.lang=lang;
 for(const view of ab.exhibitViews){
   assert.ok(ab.place(stops.atrium));
   const {tabs,list,options}=guideMap();
   tabs[2].onclick();assert.equal(button(),undefined);
   tabs[view.k].onclick();assert.equal(list.children.length,places[view.k].length);
   assert.equal(button().dataset.exhibit,view.id);
   assert.ok(button().textContent.includes(view[lang]));
   if(options[0].attributes['aria-pressed']==='true')options[0].onclick();
   button().onclick();assert.ok(pilot.route?.ab);
   let ticks=0;
   while(pilot.route){
     const event=pilot.tick();assert.notEqual(event,'blocked');
     if(event==='arrived')guide.arrived(event);
     assert.ok(++ticks<10000);
   }
   const check=()=>{
     const p=ab.here();assert.equal(p.k,view.k);assert.ok(Math.hypot(p.x-view.x,p.y-view.y)<.02);
     assert.equal(steering.orbit.goal,view.yaw);
   };
   check();assert.ok(ab.place(stops.atrium));
   options[0].onclick();button().onclick();assert.ok(!pilot.route);check();
 }
}
dispose();guideMap();assert.equal(button(),undefined);
assert.equal(connections,300);
console.log('PASS original 75-stop tour,',connections,'exhibition paths, seasonal layout, bilingual walk and instant modes, mount lifetime.');
