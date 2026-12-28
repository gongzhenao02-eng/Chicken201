// Node 24+. Compare to a local pre-change Git commit, or run smoke tests
// without history. No network, texture paints, shaders or GPU draws timed.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const ref=process.argv[2];
if(ref)assert.match(ref,/^[a-f0-9]{7,40}$/);
const web=new URL('../../../dku-online/',import.meta.url);
const src=new URL('src/native87/',web);
const hooks=registerHooks({
 resolve(id,context,next){
  if(id==='three')return next(new URL('vendor/three.module.js',web).href,context);
  if(id==='./public-assets.mjs')return next('data:text/javascript,export const art=x=>x,mapTexture=(l,k)=>globalThis.readMap(k);',context);
  if(context.parentURL?.endsWith('?prior')&&/^\.\/(hallways107|floor111)\.mjs$/.test(id))id+='?prior';
  return next(id,context);
 },
 load(url,context,next){
  if(!url.endsWith('?prior'))return next(url,context);
  const key=url.slice(web.href.length,-6);
  return {format:'module',source:execFileSync('git',['show',ref+':dku-online/'+key],{encoding:'utf8'}),shortCircuit:true};
 }
});
const T=await import('three');
const {fieldHouse}=await import(new URL('arena111.mjs',src));
const {hall94}=await import(new URL("hall94.mjs",src));
const {wallPlan}=await import(new URL('hallways107.mjs',src));
const old=ref&&(await import(new URL('arena111.mjs?prior',src))).fieldHouse;
const prior=ref&&(await import(new URL('hallways107.mjs?prior',src))).wallPlan;
hooks.deregister();
const read=id=>readFileSync(new URL('native/pack/'+id,web));
const data=JSON.parse(read('campus.json'));
const plans=Object.entries(data.scenes).filter(([id])=>id!=='campus'&&id!=='academic-building')
 .map(([id,{w,h}])=>[new Uint8Array(read(id+'.stand')),w,h]);
assert.equal(plans.length,23);
let seed=0;
const byte=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24);
const extra=Array.from({length:128},(_,i)=>[Uint8Array.from({length:Math.ceil((i+1)*19/8)},byte),i+1,19]);
// Independent cell-edge oracle includes custom unaligned widths, free
// outer borders and final padding bits, as well as all real standing grids.
let count=0;
for(const [a,w,h] of plans.concat(extra)){
 const actual=wallPlan(a,w,h);
 if(ref)assert.deepEqual(actual,prior(a,w,h));
 const open=(x,z)=>{const i=x+z*w;return x>=0&&x<w&&z>=0&&z<h&&a[i>>3]&(1<<(i&7));};
 const missing=new Set();
 for(let z=0;z<h;z++)for(let x=0;x<w;x++)if(open(x,z))
  for(const dir of [-1,1]){
   if(!open(x,z+dir))missing.add([x,z,0,dir].join());
   if(!open(x+dir,z))missing.add([x,z,1,dir].join());
  }
 for(const {axis,at,mid,length,normal} of actual)for(let j=0;j<length;j++){
  const p=mid-(length-1)/2+j,q=at-normal/2;
  assert(missing.delete([axis?q:p,axis?p:q,axis,normal].join()));count++;
 }
 assert.equal(missing.size,0);
}
console.log('PASS',count,'cell edges on 23 public masks and 128 synthetic grids.');
const ctx=new Proxy({},{get(){return ()=>ctx;}});
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext:()=>ctx};}};
const cube=new T.BoxGeometry(),raw=read('sports-complex.stand');
const s={data,field111:{level:1,raw},doors:Object.fromEntries(data.doors.map(d=>[d.id,d]))};
const j={lang:'zh',progress:[]};
const sizes=[0,0],levels=[1,2,3,4,5];
let instances=0;
function release(mesh){mesh.material.dispose();mesh.dispose();}
function check(first,second){
 const compare=(a,b)=>{
  assert.equal(a.count,b.count);
  assert.deepEqual(a.instanceMatrix.array,b.instanceMatrix.array);
  assert.deepEqual(a.instanceColor.array,b.instanceColor.array);
  assert.notEqual(a.instanceMatrix.array,b.instanceMatrix.array);
  assert.notEqual(a.instanceColor.array,b.instanceColor.array);
 };
 compare(first,second);assert.equal(first.children.length,second.children.length);
 first.children.forEach((child,i)=>compare(child,second.children[i]));
}
for(const level of levels){
 s.field111.level=level;
 const m=fieldHouse(T,cube,s,j),other=fieldHouse(T,cube,s,j);
 check(m,other);
 const first=ref&&old(T,cube,s,j);
 if(first)check(first,m);
 instances+=m.count+m.children.reduce((sum,part)=>sum+part.count,0);
 const u=m.material.uniforms;
 const pixels=mesh=>['panels','paint','shade'].reduce((n,k)=>{
  const {width,height}=mesh.material.uniforms[k].value.image;
  return n+width*height;
 },0);
 if(first){sizes[0]+=pixels(first);release(first);}
 sizes[1]+=pixels(m);
 if(level===2||level===5)assert.equal(u.paint.value.image.width,2);
 const {x:cols,y:rows}=u.panelGrid.value;
 for(let i=0;i<m.count;i++)if(Math.floor(m.instanceColor.getX(i)*.5)===4)assert(m.instanceColor.getY(i)<cols*rows);
 const events=[];
 for(const r of [u.paint.value,u.panels.value,u.shade.value,m,m.material,...m.children,...m.children.map(c=>c.geometry)])
  r.addEventListener('dispose',()=>events.push(r));
 const ver=u.panels.value.version;
 for(let i=0;i<100;i++)m.userData.sync();
 assert.equal(u.panels.value.version,ver);
 j.lang='en';m.userData.sync();assert.equal(u.panels.value.version,ver+1);
 s.field111.revision=level;j.progress=['field111/'+level+'/0/0/1/0'];m.userData.sync();
 assert.equal(u.panels.value.version,ver+2);
 j.lang='zh';release(m);release(other);assert.equal(events.length,5+m.children.length*2);
 assert.equal(new Set(events).size,events.length);
}
s.field111.level=1;
const d=s.doors[data.scenes['sports-complex'].doors[0]],original=fieldHouse(T,cube,s,j);
d.active=false;const altered=fieldHouse(T,cube,s,j);assert(altered.count<original.count);
d.active=true;const restored=fieldHouse(T,cube,s,j);check(restored,original);
for(const mesh of [original,altered,restored])release(mesh);
console.log('PASS',instances,'unchanged sports instances across five levels, language, score, door invalidation and disposal.');
console.log('Floor + sign + shadow RGBA level-0 MiB, five floor builds',sizes.map(n=>+(n/262144).toFixed(3)));
if(ref){
 assert(sizes[1]<sizes[0]*.62);
 const median=a=>+a.sort((a,b)=>a-b)[a.length>>1].toFixed(3),timing=fn=>{
  const t=performance.now();fn();return performance.now()-t;
 };
 const wall=[[],[]],fresh=[[],[]],warm=[[],[]];
 for(let n=0;n<24;n++)for(const i of n%2?[1,0]:[0,1]){
  const builder=i?fieldHouse:old,plan=i?wallPlan:prior;
  const assemble=()=>{for(const level of levels){s.field111.level=level;release(builder(T,cube,s,j));}};
  s.field111={level:1,raw};
  const scan=timing(()=>{for(const a of plans)plan(...a);});
  const a=timing(assemble),b=timing(assemble);
  if(n>5){wall[i].push(scan);fresh[i].push(a);warm[i].push(b);}
 }
 console.log('CPU median ms [prior, current] across 18 cycles. Excludes canvas painting, GPU and shader work.');
 console.log('23 floor plans',wall.map(median),'5 sports floor builds',fresh.map(median),'5 sports revisits',warm.map(median));
}
// Count probes on real catalogue rows. Asynchronous completions, quality
// changes, re-entry and a west-wing move must wake a settled reader.
{
 let probes=0,inside=true,where=[0,5],effects=null,active=0,peak=0,disposed=0;
 const rows=JSON.parse(readFileSync(new URL('native/gallery94/catalog.json',web)));
 const catalogue=rows.map(row=>({...row,get side(){probes++;return row.side;}}));
 const loads=[];
 globalThis.readMap=async key=>{
  const map=new T.Texture();loads.push(key);
  map.addEventListener('dispose',()=>disposed++);
  peak=Math.max(peak,++active);await new Promise(resolve=>setImmediate(resolve));active--;return map;
 };
 const g={active:()=>inside,position:()=>where,catalogue,get performance(){return effects;},assetError(){assert.fail('Map loading failed');}};
 const state={doors:{},scene:'gallery-15f',gallery:g,prefs:{quality:'mobile'}};
 const world=new T.Scene(),hall=hall94(world,state,{lang:'en'});
 const settle=async()=>{for(let i=0;i<45;i++){hall.update();await new Promise(resolve=>setImmediate(resolve));}};
 await settle();
 for(const row of rows.filter(v=>v.side!=='W'))assert(loads.includes('gallery94/'+row.small));
 assert(!loads.includes('gallery94/'+rows[0].file));
 const checkIdle=()=>{
  probes=0;const reads=loads.length;
  for(let i=0;i<300;i++)hall.update();
  assert.equal(probes,0);assert.equal(loads.length,reads);
 };
 checkIdle();state.prefs.quality='high';await settle();
 assert(loads.includes('gallery94/'+rows[0].file));
 checkIdle();where=[-24,67.5];await settle();
 for(const row of rows)assert(loads.includes('gallery94/'+row.small));
 checkIdle();where=[0,82];await settle();
 for(const selection of [0,1,2]){
  effects={time:2.5,selection};hall.update();
  const lights=world.children[0].children.filter(m=>m.isInstancedMesh&&m.frustumCulled===false);
  assert.equal(lights.length,2);assert(lights.every(m=>m.visible));
  assert.deepEqual(lights[0].instanceMatrix.array,lights[1].instanceMatrix.array);
 }
 effects=null;inside=false;hall.update();inside=true;
 const before=loads.length;await settle();assert(loads.length>before);
 assert(peak<=3); // two simultaneous art reads plus one window map
 hall.dispose();assert.equal(disposed,loads.length);delete globalThis.readMap;
 console.log('PASS F gallery, 35 artworks, zero catalogue probes over 900 idle frames, quality transition, re-entry, three reveal choices, full map disposal.');
}
