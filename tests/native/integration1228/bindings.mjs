// Keep diagnostics for failed, incomplete or explicitly instrumented links.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
  if(id==='three')return {url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true};
  return next(id,ctx);
}});
const {reflectBindings,prepareCrowns}=await import('../../../dku-online/src/native87/warm105.mjs');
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

// Both colour spaces must link. Test partial failure, loss, early disposal
// and a live change of the sky without exposing a real batch to a pending link.
const T=await import('three');
for(const mode of ['no-extension','unknown','duplicate','rejected','bad-link','lost','aborted','ready']){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('color',new T.Float32BufferAttribute([],4));
 const painted={DKU_LEAF_CARDS:1};
 const glint='uniform float family41,starry93;\n        varying vec2 glint93;\n';
 const original='varying vec3 albedo;\n        '+glint.repeat(mode==='unknown'?0:mode==='duplicate'?2:1)+'void main(){}';
 const make=defines=>new T.ShaderMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide,defines,fragmentShader:original});
 const leaf=new T.InstancedMesh(geometry,make(painted),1);
 const other=new T.InstancedMesh(geometry,make({...painted,DEMO:1}),1);
 const starts=[],materials=new WeakMap(),blocked=Promise.withResolvers();
 let target='restore',retired=0,freed=0;
 geometry.addEventListener('dispose',()=>{freed++});
 const ctx={
  LINK_STATUS:35714,isContextLost:()=>mode==='lost',
  getProgramParameter:p=>p.ok
 };
 const r={debug,extensions:{has:()=>mode!=='no-extension'},getContext:()=>ctx,
   properties:{get:m=>materials.get(m)},getRenderTarget:()=>target,setRenderTarget:x=>{target=x},
   compileAsync:async group=>{
    const o=group.children[0],m=o.material;
    assert.equal(o.geometry,geometry);
    assert(m.defines.DKU_REGULAR_CROWN===1);
    assert(m.fragmentShader.includes('#define starry93 0.'));
    assert(m.fragmentShader.includes('#define glint93 vec2(0.)'));
    m.addEventListener('dispose',()=>{retired++});
    starts.push(target);
    const late=target==='mirror';
    materials.set(m,{currentProgram:{program:{ok:mode!=='bad-link'||!late},isReady:()=>true,getUniforms(){}}});
    if(late)await blocked.promise;
    if(late&&mode==='rejected')throw Error('test link rejection');
   }};
 const handle=prepareCrowns(r,{},world,{leaf,other},'mirror');
 assert.equal(target,'restore');
 if(['no-extension','unknown','duplicate'].includes(mode)){assert.equal(handle,null);assert.equal(starts.length,0);continue}
 assert.deepEqual(starts,[null,'mirror']);
 handle.update(false);assert.equal(leaf.material.defines,painted);
 assert.equal(leaf.material.fragmentShader,original);
 if(mode==='aborted')handle.dispose();
 blocked.resolve();await new Promise(resolve=>setImmediate(resolve));
 handle.update(false);
 assert.equal(leaf.material.defines.DKU_REGULAR_CROWN,mode==='ready'?1:undefined,mode);
 assert.equal(other.material.defines.DKU_REGULAR_CROWN,undefined);
 assert.equal(leaf.material.fragmentShader===original,mode!=='ready');
 assert.equal(other.material.fragmentShader,original);
 const version=leaf.material.version;
 handle.update(false);assert.equal(leaf.material.version,version);
 handle.update(true);assert.equal(leaf.material.defines,painted);
 assert.equal(leaf.material.fragmentShader,original);
 handle.dispose();handle.dispose();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(retired,2);assert.equal(freed,0);
 geometry.dispose();leaf.material.dispose();other.material.dispose();leaf.dispose();other.dispose();
}
console.log('PASS crown program handover, loss, rollback and shared geometry ownership');
