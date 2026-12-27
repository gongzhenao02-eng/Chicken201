// The first pass after a program change must reach every material at once.
// Run after building with Node 24. Only texture decoding and GL linking are
// stubbed. The program variants come from the real generated surface module.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const root=new URL('../../../dku-online/',import.meta.url);
const file=new URL('native/surface.mjs',root).href;
const hooks=registerHooks({
  resolve(id,ctx,next){return id==='three'?next(new URL('vendor/three.module.js',root).href,ctx):next(id,ctx);},
  load(url,ctx,next){
    const mod=next(url,ctx);
    if(url!==file)return mod;
    return {...mod,source:mod.source+'\nexport {mobileShader,firstShader,siteShader,envelopeShader,fragmentShader,sportShader};'};
  }
});
const T=await import('three'),shaders=await import(file);
hooks.deregister();
globalThis.location={search:''};
globalThis.fetch=async path=>{
  assert(['pack/panes46.bin','pack/site57.png','pack/relief57.png'].includes(path));
  return {ok:true,arrayBuffer:async()=>new Uint32Array([0x36343046]).buffer,blob:async()=>new Blob([])};
};
let closed=0;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){closed++;}});
const world=new T.Scene(),scene=new T.Scene(),camera=new T.PerspectiveCamera();
const glass=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({name:'SC | pane glass'}));
scene.add(glass);
const context={isContextLost:()=>false,getProgramParameter:()=>true,LINK_STATUS:1};
const renderer={extensions:{has:()=>true},info:{render:{frame:0}},
  getContext:()=>context,compileAsync:async()=>{},properties:{get:()=>({currentProgram:{program:{}}})}};
let calls=0,compact=false;
const stars={value:0};
const finishes=await shaders.surfaces(world,{scene,parser:{associations:new Map()}},
  {facades46:{parts:0},finishes:[['SC | pane glass',9,0,0,0,1,1,1]]},renderer,{starry93:stars},()=>{calls++;return compact;});
const ground=finishes.relief(28),envelope=finishes.block();
const {mobileShader,firstShader,siteShader,envelopeShader,fragmentShader,sportShader}=shaders;
function draw(expected,other=expected){
  renderer.info.render.frame++;
  calls=0;
  for(let i=0;i<256;i++){
    const mesh={isInstancedMesh:!!(i%2)};
    for(const [material,program] of [[ground,expected],[envelope,other],[glass.material,sportShader]]){
      material.onBeforeRender(renderer,world,camera,null,mesh);
      assert(material.fragmentShader===program,'wrong program after preset change');
      assert.equal(material.uniforms.instanced26.value,mesh.isInstancedMesh);
    }
  }
  assert.equal(calls,1,'one preset decision per independent camera pass');
}
draw(firstShader);
stars.value=1;draw(mobileShader);
stars.value=0;draw(firstShader);
assert(await finishes.enrich(camera));
draw(siteShader,envelopeShader);
compact=true;draw(mobileShader);
compact=false;draw(siteShader,envelopeShader);
assert(await finishes.refine(camera));draw(fragmentShader);
compact=true;draw(mobileShader);
compact=false;draw(fragmentShader);
finishes.dispose();assert.equal(closed,2);
console.log('PASS 9 camera passes, 6,912 material callbacks, preset transitions, sky, window and instance state, texture release.');
