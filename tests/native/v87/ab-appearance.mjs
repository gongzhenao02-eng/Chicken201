import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

registerHooks({resolve(spec,ctx,next){
  if(spec!=='three')return next(spec,ctx);
  return {url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true};
}});
const T=await import('three');
const {mount}=await import('../../../dku-online/native/ab/appearance.mjs');

// Exercise the browser's asynchronous compilation branch without a GL driver.
T.TextureLoader.prototype.loadAsync=async()=>null;
for(const [quality,coarse,mirror,parallel,passes] of [
  ['dynamic',false,true,true,2],['dynamic',true,true,true,1],
  ['high',true,true,true,2],['low',false,true,true,1],
  ['mobile',false,true,true,1],['dynamic',false,false,true,1],
  ['dynamic',false,true,false,0]
]){
  globalThis.window={matchMedia:()=>({matches:coarse})};
  const world=new T.Scene(),scene=new T.Group(),camera=new T.PerspectiveCamera();
  const original={id:'main'},target=mirror?{id:'mirror'}:null,ab={ready:false},compiled=[];
  let current=original;
  const renderer={
    extensions:{has:key=>key==='KHR_parallel_shader_compile'&&parallel},
    getRenderTarget:()=>current,setRenderTarget:t=>{current=t},
    compileAsync:async root=>{assert.equal(root,scene);compiled.push(current)}
  };
  const loader={loadAsync:async()=>({scene})};
  const indoor=await mount(world,loader,{prefs:{quality}},renderer,camera,ab,target);
  assert.equal(ab.ready,true);
  assert.equal(indoor.root.parent,world);
  assert.equal(current,original);
  assert.deepEqual(compiled,[original,target].slice(0,passes),quality);
  indoor.dispose();
}
console.log('PASS AB indoor loading and floor reflection warmup');
