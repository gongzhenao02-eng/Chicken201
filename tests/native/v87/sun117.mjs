// Confirm all six raw shadow layers survive the GPU staging change.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
const root=new URL('../../../dku-online/native/',import.meta.url);
registerHooks({resolve(key,ctx,next){
  return key==='three'?{url:new URL('../vendor/three.module.js',root).href,shortCircuit:true}:next(key,ctx);
}});
const file=name=>readFileSync(new URL(name,root));
const data=JSON.parse(file('pack/campus.json')),f=data.flightSurvey.sunField;
const raw=gunzipSync(file('pack/'+f.file)),stride=f.width*f.height;
const {sunlight92}=await import(new URL('daylight.mjs',root));
let reads=0,low=false;
globalThis.fetch=async path=>{reads++;return new Response(file(path));};
const state={},sun=sunlight92(data,state,()=>low);
await sun.start();
const frame=i=>({sun:f.variants?.[f.modes[i]]?.sun||data.pond.sun[f.modes[i]],night:false,outdoors:1});
let texture=null;
for(const i of [5,0,3,1,2,4,0,5]){
  sun.update(frame(i));
  const {value:t}=state.casters92;
  texture??=t;
  assert.equal(t,texture);
  assert.equal(t.image.depth,1);
  assert.equal(t.image.data.byteLength,stride);
  assert.equal(state.slope92.value.z,0);
  assert(state.slope92.value.w>.99);
  assert(Buffer.from(t.image.data).equals(raw.subarray(stride*i,stride*(i+1))));
  const version=t.version;
  for(let n=0;n<120;n++)sun.update(frame(i));
  assert.equal(t.version,version);
}
sun.update({...frame(3),night:true});assert.equal(state.slope92.value.w,0);
low=true;sun.update(frame(2));assert.equal(state.slope92.value.w,0);
assert.equal(reads,2);
sun.dispose();
console.log('PASS 6 directions bit-identical, repeated frames do not dirty the texture, night and low bypass. GPU base bytes',raw.length,'->',stride);
