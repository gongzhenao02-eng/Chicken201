// Rely only on the public surfaces API and a fake asynchronous renderer.
// Separately prove actual WebGL compilation with activation.cjs and coverage.cjs.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {readFileSync} from 'node:fs';

const site=process.argv[2];
const url=file=>pathToFileURL(path.resolve(site,file)).href;
registerHooks({resolve(id,c,next){return next(id==='three'?url('vendor/three.module.js'):id,c)}});
const T=await import('three');
const {surfaces}=await import(url('native/surface.mjs'));
const {finishes}=JSON.parse(readFileSync(path.join(site,'native/pack/campus.json')));
globalThis.fetch=async file=>{
  if(file.endsWith('panes46.bin'))return new Response(new Uint32Array([0x36343046]));
  assert.match(file,/pack\/(relief|site)57.png/);return new Response('mock');
};
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}});
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Windows'},configurable:true});
globalThis.location={search:''};
globalThis.matchMedia=()=>({matches:false});
const camera=new T.PerspectiveCamera();
const test=async (mode,low)=>{
  const world=new T.Scene(),records=new Map(),pending=[];
  let disposed=0,lost=false;
  const gl={isContextLost:()=>lost,getProgramParameter:p=>p.ok};
  const renderer={
    extensions:{has:()=>true},getContext:()=>gl,properties:records,
    compileAsync(mesh){
      const material=mesh.material;
      material.addEventListener('dispose',()=>disposed++);
      const program={ok:true};
      records.set(material,{currentProgram:{program,isReady:()=>true}});
      return new Promise((accept,reject)=>pending.push({material,program,accept,reject}));
    }
  };
  location.search=mode==='off'?'?noPalette=1':'';
  const data={finishes,facades46:{parts:0}};
  const f=await surfaces(world,{scene:new T.Scene()},data,renderer,{},()=>low);
  const update=()=>f.update(0,0,0,camera,1080,'neutral',false,false,.5);
  const fallback=low?1:2;
  const count=mode==='off'?fallback:low?4:6;
  const result=low?update():f.enrich(camera);
  assert.equal(pending.length,count);
  if(!low)assert.equal(await f.enrich(camera),false);
  else{update();assert.equal(pending.length,count);}
  const first=f.relief(1).fragmentShader;
  assert(first.length<60000);
  for(let i=count-1;i>0;i--)pending[i].accept();
  await new Promise(setImmediate);
  assert(!f.enhanced);
  assert.equal(f.relief(1).fragmentShader,first);
  if(mode==='dispose')f.dispose();
  if(mode==='loss')lost=true;
  if(mode==='link'||mode==='twice')pending[0].program.ok=false;
  if(mode==='reject')pending[0].reject(Error('test rejection'));
  else pending[0].accept();
  await new Promise(setImmediate);
  if(['link','reject','twice'].includes(mode)){
    assert.equal(disposed,count);
    assert(!f.enhanced);
    assert.equal(pending.length,count+fallback);
    if(mode==='twice')pending[count].program.ok=false;
    for(const p of pending.slice(count))p.accept();
  }else assert.equal(pending.length,count);
  const success=!['loss','dispose','twice'].includes(mode);
  if(low){
    await new Promise(setImmediate);
    assert(!f.enhanced);
  }else{
    assert.equal(await result,success);assert.equal(f.enhanced,success);
  }
  if(mode!=='dispose'){
    const shader=f.relief(1).fragmentShader;
    if(success){
      if(low){
        assert(shader.includes('pathFinish(result,coord26,profile36.x)'));
        assert(pending.some(p=>p.material.fragmentShader===shader));
        update();assert.equal(pending.length,count+(mode==='link'||mode==='reject'?1:0));
      }else assert(shader.length>99000);
      if(mode!=='complete')assert.equal(shader,pending.at(-fallback).material.fragmentShader);
    }else assert.equal(shader,first);
    f.dispose();
  }
  assert.equal(disposed,pending.length);
};
for(const low of [true,false])for(const mode of ['complete','off','link','reject','loss','dispose','twice']){
  const warn=console.warn,warnings=[];
  console.warn=m=>warnings.push(m);
  try{await test(mode,low);}finally{console.warn=warn}
  assert.equal(warnings.length,mode==='twice'?2:['link','reject'].includes(mode)?1:0);
}
console.log('PASS atomic exterior and paving publication, fallback, rejection, context loss and disposal');
