// Node 24.2+. packed119.mjs checks attributes, skin links, animation tracks
// and order against Three. Here exercise task boundaries on the same packs.
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
import {setImmediate as turn} from 'node:timers/promises';
import assert from 'node:assert/strict';
const web=new URL('../../../dku-online/',import.meta.url);
const path='src/native87/geometry85.mjs',url=new URL(path,web).href;
const rounds=Number(process.env.RUNS||0);
const hooks=registerHooks({
 resolve(id,ctx,next){
  if(id==='three')return next(new URL('vendor/three.module.js',web).href,ctx);
  if(id==='../vendor/GLTFLoader.js')return next(new URL('vendor/GLTFLoader.js',web).href,ctx);
  return next(id,ctx);
 },
 load(id,ctx,next){
  if(id!==url+'?old')return next(id,ctx);
  const ref=process.env.DKU_V117_6||'5e1808d9f54d5d9cadc370e1a42d8abd088a5e19';
  return {format:'module',shortCircuit:true,source:execFileSync('git',['show',ref+':dku-online/'+path],{cwd:web})};
 }
});
globalThis.self=globalThis;
const {GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',web));
const {parseCampus119:read}=await import(url);
const previous=rounds?(await import(url+'?old')).parseCampus119:null;
hooks.deregister();
const raw=name=>readFileSync(new URL('native/pack/'+name+'.bin',web));
const fresh=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const save={scheduler:globalThis.scheduler,MessageChannel:globalThis.MessageChannel,
 document:globalThis.document,setTimeout:globalThis.setTimeout};
const clock=performance.now;
const restore=()=>{Object.assign(globalThis,save);performance.now=clock;};
async function verify(name,mode,expected,meshes,clips){
 const b=raw(name),loader=new GLTFLoader(),plugins=loader.pluginCallbacks.slice();
 let count=0,elapsed=0;
 globalThis.document={hidden:mode==='hidden'};
 performance.now=()=>elapsed+=mode==='coarse'?0:mode==='timer'?4:10;
 if(mode==='timer'){
  globalThis.scheduler=globalThis.MessageChannel=undefined;
  globalThis.setTimeout=(fn,ms)=>{count++;assert.equal(ms,0);return setImmediate(fn);};
 }else{
  globalThis.scheduler={async postTask(fn){
   count++;
   if(mode==='rejected')throw Error('Task queue unavailable');
   if(mode==='hide')document.hidden=true;
   await turn();fn();
  }};
 }
 try{
  const bytes=fresh(b),result=await read(loader,bytes);
  assert.equal(count,expected,name+' '+mode);
  assert.deepEqual(loader.pluginCallbacks,plugins);
  assert.equal(result.animations.length,clips);
  let n=0;
  result.scene.traverse(o=>{if(o.isSkinnedMesh){n++;assert.ok(o.skeleton.bones.length);}});
  assert.equal(n,meshes);
  assert.ok(Buffer.from(bytes).equals(b));
 }finally{restore();}
}
await verify('people05','slow',56,223,46);
await verify('people05','coarse',6,223,46);
await verify('atelier29','slow',27,107,0);
await verify('atelier29','timer',9,107,0);
await verify('atelier29','hide',1,107,0);
await verify('atelier29','hidden',0,107,0);
await verify('atelier29','rejected',1,107,0);
await verify('cats05','slow',0,8,7);
console.log('PASS large cast scheduling, coarse clock, hidden tab, timer fallback, rejected scheduler and small library');
if(rounds){
 const median=a=>+a.sort((a,b)=>a-b)[Math.floor(a.length/2)].toFixed(3);
 for(const file of ['people05','atelier29']){
  const src=raw(file);
  const rows=[previous,read].map(parse=>({parse,work:[],block:[],total:[],yields:[]}));
  for(let i=0;i<rounds+2;i++)for(const row of i%2?rows.slice().reverse():rows){
   const loader=new GLTFLoader(),raw=fresh(src),parts=[];
   globalThis.gc?.();
   let next;
   globalThis.scheduler={async postTask(fn){
    parts.push(performance.now()-next);await turn();next=performance.now();fn();
   }};
   try{
    const start=next=performance.now();await row.parse(loader,raw);
    const end=performance.now();parts.push(end-next);
    if(i>=2){
     row.work.push(parts.reduce((a,b)=>a+b,0));
     row.block.push(Math.max(...parts));row.total.push(end-start);row.yields.push(parts.length-1);
    }
   }finally{restore();}
  }
  for(const {parse,work,block,total,yields} of rows)
   console.log(file,parse===previous?'V117.6':'new',{rounds,blockMs:median(block),totalMs:median(total),workMs:median(work),yields:median(yields)});
 }
}
