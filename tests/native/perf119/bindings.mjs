// Keep diagnostics for failed, incomplete or explicitly instrumented links.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
  if(id==='three')return {url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true};
  return next(id,ctx);
}});
const {reflectBindings}=await import('../../../dku-online/src/native87/warm105.mjs');
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'Windows'},configurable:true});
const location=globalThis.location={search:''};
const material={},world={traverse:fn=>[{}, {material},{material:[material,material]}].forEach(fn)};
let program,ready=false,lost=false,success=false,log=[],checked=0;
const debug={checkShaderErrors:true,onShaderError:null};
const gl={
  LINK_STATUS:35714,isContextLost:()=>lost,
  getProgramParameter(p,flag){
    assert.equal(flag,this.LINK_STATUS);assert.equal(p,program.program);
    checked++;
    return success;
  }
};
const renderer={debug,properties:{get:m=>m===material?{currentProgram:program}:null},getContext:()=>gl};
const fresh=()=>{program={program:{},isReady:()=>ready,getUniforms:()=>log.push(debug.checkShaderErrors)}};
function expect(arr,n){
  log=[];checked=0;
  reflectBindings(renderer,world);
  assert.deepEqual(log,arr);
  assert.equal(checked,n);
  assert(debug.checkShaderErrors);
}
fresh();expect([],0);
ready=true;expect([true],1);
success=true;fresh();expect([false],1);expect([],0);
lost=true;fresh();expect([true],0);lost=false;
debug.onShaderError=()=>{};fresh();expect([true],0);debug.onShaderError=null;
location.search='?shaderLogs=1';fresh();expect([true],0);location.search='';
navigator.userAgent='Mac';fresh();expect([true],0);navigator.userAgent='Windows';
fresh();program.getUniforms=()=>{throw Error('interrupted')};
assert.throws(()=>reflectBindings(renderer,world),/interrupted/);
assert.equal(debug.checkShaderErrors,true);
console.log('PASS link guard, diagnostics, reset on throw, cold and shared materials');
