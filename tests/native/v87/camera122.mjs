import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Orbit} from '../../../dku-online/native/orbit.mjs';
import {columns122,follow122,viewState122,openingMask122,openRoof122} from '../../../dku-online/native/camera122.mjs';
// Preserve the material's existing uniforms and shader hooks. A shared
// survey material can be encountered in several districts during streaming.
{
  const pivot={value:[12,1,14,3]};
  const mat={userData:{},customProgramCacheKey:()=>'metal',onBeforeCompile(q){q.uniforms.light='existing'}};
  openRoof122(mat,pivot);openRoof122(mat,pivot);
  assert.equal(mat.customProgramCacheKey(),'metal|opening122');
  const program={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <clipping_planes_fragment>'};
  mat.onBeforeCompile(program);
  assert.equal(program.uniforms.light,'existing');
  assert.equal(program.uniforms.opening122,pivot);
  assert(program.vertexShader.includes('#include <project_vertex>'));
  assert.equal(program.fragmentShader.split(openingMask122).length,2);
  assert(program.fragmentShader.includes('cutPixel122(q.xy,opening122.w)'));
  assert(program.fragmentShader.includes('#include <clipping_planes_fragment>'));
}
const storage=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},configurable:true});
const s={scene:'campus',ride120:{mode:'walk'},eyeLevel:true},j={view:4,zoom:1},orbit=new Orbit();
const view=viewState122(s,j,()=>({orbit}),()=>{},()=>{});
assert.equal(view.current(),'first');
const sequence=['follow','over','over','over','over','first'];
for(const target of sequence){view.cycle();assert.equal(view.current(),target);}
for(const walking of ['first','follow','over']){
  for(const mode of ['bike','scooter','board']){
    view.select(walking);
    j.zoom=1.25;view.zoom();
    s.ride120.mode=mode;view.sync();
    assert.equal(view.current(),'follow');
    view.toggle();assert.equal(view.current(),'over');
    view.select('first');
    s.ride120.mode='walk';view.sync();
    assert.equal(view.current(),walking);assert.equal(j.zoom,1.25);
    s.scene='community-center-w';view.sync();j.view=4;j.zoom=1;
    s.scene='campus';view.sync();assert.equal(view.current(),walking);assert.equal(j.zoom,1.25);
    s.eyeLevel=!s.eyeLevel;j.view=1;view.restore();
    assert.equal(view.current(),walking);assert.equal(j.zoom,1.25);
  }
}
storage.set('dku.walk-view122','{"view":14,"eye":"yes","zoom":0}');view.restore();assert.equal(view.current(),'over');
assert.equal(orbit.elevation(0),Math.PI/4);
for(let k=0;k<360;k++){
  orbit.yaw=k*Math.PI/180;
  const [dx,dz]=orbit.intent(0,-1);
  assert(Math.abs(dx+Math.sin(orbit.yaw))<1e-9&&Math.abs(dz+Math.cos(orbit.yaw))<1e-9);
}
const raw=gunzipSync(readFileSync(new URL('../../../dku-online/native/pack/camera122.bin',import.meta.url)));
const field=columns122(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
assert(field.bytes<4e6);
const cases=[[88.072,-140.635],[84.39,-192.73],[83.68,-194.31],[124.429,51.885],[122.42,51.885],[-39,85],[-65,103]];
assert(field.sweep(84.39,1.315,-192.73,-Math.sin(.44),-Math.cos(.44),.255,5.28)<3);
let n=0,max=0;
for(const [x,z] of cases)for(const a of [.15,.255,.49]){
  let depth=5,last;
  for(let k=-180;k<=180;k++){
    const yaw=k*Math.PI/180,sin=Math.sin(yaw),cos=Math.cos(yaw);
    const q=follow122(field,s,{x,y:1.315,z},sin,cos,a,5.28,depth,!last,1/60);
    depth=q.depth;
    const p=[x+q.back*sin,1.315+q.up,z+q.back*cos];
    assert(!field.blocked(...p),'occupied eye '+JSON.stringify([x,z,a,k,p]));
    if(last)max=Math.max(max,Math.hypot(...p.map((v,i)=>v-last[i])));
    last=p;n++;
  }
}
assert(max<.29,'obstacle at a grazing angle pulls the boom too far in one degree: '+max);
// Back out from under the staggered library canopy, then walk in. A
// ceiling probe over the player alone used to jump over 40 cm in one
// frame even though the feet advanced less than 2 cm and yaw was fixed.
let steps=0,maxTravel=0,maxPitch=0;
for(const hz of [60,120])for(const yaw of [-Math.PI/2,-1.554])for(const tilt of [.075,.255,.49,.8,1.1,1.26]){
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  let last,depth=5.28;
  for(let i=0;i<=hz*6;i++){
    const path=(3-Math.abs(3-i/hz))*1.86;
    const x=122.42-sin*path,z=51.885-cos*path,y=1.319;
    const q=follow122(field,s,{x,y,z},sin,cos,tilt,5.28,depth,!last,1/hz);
    const p=[x+q.back*sin,y+q.up,z+q.back*cos],pitch=Math.atan2(q.up,q.back+q.lead);
    assert(!field.blocked(...p)&&!q.eye,'under the library canopy');
    if(last){
      const travel=Math.hypot(...p.map((v,i)=>v-last.p[i]));
      const pan=Math.abs(pitch-last.pitch);
      assert(travel<12/hz&&pan<3.6/hz,JSON.stringify({hz,path,yaw,tilt,travel,pan}));
      maxTravel=Math.max(maxTravel,travel);maxPitch=Math.max(maxPitch,pan);
    }
    last={p,pitch};depth=q.depth;steps++;
  }
}
console.log('PASS library canopy, 60 & 120 Hz',steps,'frames, max step',maxTravel.toFixed(3),'m and',(maxPitch*180/Math.PI).toFixed(2),'degrees');
console.log('PASS campus view preferences + ride/door/reload, 360 headings,',n,'sweeps, max 1 degree step',max.toFixed(3));
