// Verify preservation of every valid glTF joint ID and every vertex weight.
// Uses actual Three.js attributes, including interleaved and normalized inputs.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../../../dku-online/vendor/three.module.js';
registerHooks({resolve(id,ctx,next){
  if(id==='three')return {url:new URL('../../../dku-online/vendor/three.module.js',import.meta.url).href,shortCircuit:true};
  return next(id,ctx);
}});
function platform(userAgent){
  Object.defineProperty(globalThis,'navigator',{value:{userAgent},configurable:true});
}
platform('Windows NT 10.0');
const {skinLayout105:prepare}=await import('../../../dku-online/src/native87/warm105.mjs?windows');
const g=new T.BufferGeometry();
const w=new T.BufferAttribute(new Uint8Array([0,10,45,200]),4,true);
g.setAttribute('skinWeight',w);
assert.equal(prepare(g),g);
let n=0;
for(const Type of [Uint8Array,Uint16Array,Float32Array]){
  const cap=Type===Uint8Array?256:65536;
  for(const interleaved of [false,true])for(const normalized of [false,true]){
    const source=Type.from({length:cap},(_,i)=>i);
    const attr=interleaved?new T.InterleavedBufferAttribute(new T.InterleavedBuffer(source,4),4,0,normalized):
      new T.BufferAttribute(source,4,normalized);
    attr.name='JOINTS_0';
    g.setAttribute('skinIndex',attr);
    prepare(g);
    const result=g.attributes.skinIndex;
    assert.equal(result.name,attr.name);
    assert.equal(result.count,attr.count);
    assert.equal(result===attr,normalized||Type===Float32Array);
    assert.equal(prepare(g).attributes.skinIndex,result);
    assert.equal(prepare(g).attributes.skinWeight,w);
    for(let i=0;i<attr.count;i++)for(let j=0;j<4;j++){
      assert.equal(result.getComponent(i,j),attr.getComponent(i,j));
      n++;
    }
  }
}
platform('Other');
const {skinLayout105:other}=await import('../../../dku-online/src/native87/warm105.mjs?other');
const ids=new T.BufferAttribute(new Uint8Array([30,4,80,3]),4);
g.setAttribute('skinIndex',ids);assert.equal(other(g).attributes.skinIndex,ids);
console.log('Skin channels exact',n,'weight and cache identity preserved');
