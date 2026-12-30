// Check registration against the actual doors and the cutaway clipping matrix.
import * as T from '../../../dku-online/vendor/three.module.js';
import {threshold122,jambs122,survey122,register122,aperture122,windowView122,
 entranceAperture122,glassUniforms122,setGlass122} from '../../../dku-online/src/native87/windows122.mjs';
import assert from 'node:assert/strict';
import {shoulder122} from '../../../dku-online/src/native87/camera122.mjs';
import {publicBoom} from '../../../dku-online/src/native87/hallways107.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {Motion} from '../../../dku-online/native/motion.mjs';
import {Passage} from '../../../dku-online/native/passage.mjs';

import {installAB} from '../../../dku-online/native/ab/building.mjs';
import {blank,persist,restore,valid} from '../../../dku-online/native/save.mjs';
import {installAtlas119,buildings119} from '../../../dku-online/src/native87/atlas119.mjs';

const read=name=>readFileSync(new URL('../../../dku-online/native/pack/'+name,import.meta.url));
const data=JSON.parse(read('campus.json')),k=data.meterScale;
const grids=Object.fromEntries(Object.keys(data.scenes).map(id=>[id,read(id+'.stand')]));
const s=new Motion(data,grids),pilot=new Passage(s),j=blank(s);
const ab=installAB(s),atlas=installAtlas119(s);

let buildings=0,levels=0,exits=0,checks=0;
for(const b of buildings119){
 const first=atlas.floor(b.id,0);
 if(first.f.dome){
  const frame=survey122(first,first);
  assert.equal(frame.code,'OBS');assert.equal(frame.height,1.568);
  assert.equal(survey122(first,first),frame);
  assert.deepEqual(register122(frame,2.5,2.5),[-237,170.8]);
  for(let i=0;i<360;i++){
   const a=i*Math.PI/180;
   const {nx,nz,plane}=aperture122(frame,2.5,2.5,a,.42,1.8);
   assert(Math.abs(plane+237*nx-170.8*nz-2.76)<1e-6);
   const [x,z]=register122(frame,2.5+nx,2.5+nz);
   assert(Math.abs(plane-nx*x-nz*z-1.76)<1e-6);
  }
  continue;
 }
 buildings++;
 let h=0;
 for(const [n,f] of b.floors.entries()){
  const g=atlas.floor(b.id,n),frame=survey122(g,first);
  assert.equal(survey122(g,first),frame,'reuse field survey');
  assert.equal(frame.height,h);
  h+=f.h||4.3;
  levels++;
  const [x,z,u,v]=frame.plan;
  for(let i=0;i<=10;i++)for(let m=0;m<=10;m++){
   const p=register122(frame,x+(u-x)*i/10,z+(v-z)*m/10);
   assert(p.every(Number.isFinite));checks++;
  }
  if(n)continue;
  assert.equal(first.doors.length,frame.doors.length,b.code);
  const edges=jambs122(g);
  for(const [i,d] of first.doors.entries()){
   const o=threshold122(first,i),key=b.code+' door '+i;
   assert(o,key);
   assert(o.distance>0&&o.distance<4,key);
   const [x,z]=[o.x,o.z],{dx,dy}=d;
   for(const t of [-1.12,0,1.12]){
    const r=x+t*dy,w=z-t*dx;
    assert(!edges.some(([a,b,c,d])=>r>=a-.09&&r<=c+.09&&w>=b-.09&&w<=d+.09),key+' glass in opening');
    const [e,south]=register122(frame,r,w);
    assert(Math.hypot(e-d.trigger.east-t*dy,south+d.trigger.north+t*dx)<1e-4,key+' threshold offset');
    const q=aperture122(frame,r-.5*dx,w-.5*dy,Math.atan2(-dx,-dy),.45,1.8);
    assert(q&&q.nx===dx&&q.nz===dy,key+' wrong wall');
   }
   exits++;
  }
 }
}
assert.deepEqual([buildings,levels,exits],[13,31,26]);
const b=buildings119.find(b=>b.code==='CCTE'),g=atlas.floor(b.id,0),frame=survey122(g,g);
assert.equal(aperture122({...frame,walls:[[30,30,50,30,'block']]},40,28,Math.PI,.4,1.8),undefined);
const weather={mode:'neutral',air:{season:0}},world=new T.Scene(),renderer={domElement:{width:1280,height:720}};
const draw=windowView122(T,world,renderer,{prefs:{},scene:g.b.id,atlas119:{current:g,floor:()=>g}});
const aim=new T.Vector3(40.4,1,28.2);
const ortho=new T.OrthographicCamera(-9,9,6,-6,.1,1500);
ortho.position.set(40.4,351,28.2-350);ortho.lookAt(aim);ortho.updateMatrixWorld();
const result=draw.project(ortho,weather,Math.PI,false,40.4,28.2,aim);
const ground=result.eye.clone().setY(0);
assert(result.frustum.containsPoint(ground),'missing grade in plan');
assert(!result.frustum.containsPoint(ground.clone().setY(2)),'roof in plan');
const cam=new T.PerspectiveCamera(58,1.8,.08,1300);
cam.position.copy(aim);cam.lookAt(40.4,1,35);cam.updateMatrixWorld();
const view=draw.project(cam,weather,Math.PI,false,40.4,28.2,aim);
assert(!view.frustum.containsPoint(view.eye.clone().add(new T.Vector3(0,0,.2))));
assert(view.frustum.containsPoint(view.eye.clone().add(new T.Vector3(0,0,12))));
assert.equal(world.children.length,1);
const sheet=world.children[0],sky=world.background=new T.Color('skyblue');
const tree=new T.Mesh(new T.BoxGeometry()),grove=new T.Group(),other=new T.Group();
grove.add(tree);let borrowed,texture,cleaned=0,passes=0;
Object.assign(renderer,{
 autoClear:true,autoClearDepth:true,autoClearColor:true,getRenderTarget:()=>null,
 info:{render:{calls:4,triangles:92}},
 render(scene,lens){
  borrowed=scene;passes++;
  assert.deepEqual(scene.children,[grove,other]);
  assert.equal(tree.parent,grove);assert.equal(grove.parent,null);
  assert.equal(lens,view.lens);assert.equal(scene.background,sky);
 },
 copyFramebufferToTexture(map){texture=map;}
});
const spatial={draw:(lens,frustum,submit)=>submit()};
draw.draw([grove,other],[tree],true,spatial);
assert.deepEqual(borrowed.children,[]);
assert.equal(draw.stats.bytes,1280*720*4);
assert.equal(sheet.material.uniforms.map122.value,texture);
texture.addEventListener('dispose',()=>cleaned++);
assert.throws(()=>draw.present(()=>{
 assert(!renderer.autoClearColor&&!sheet.visible&&!world.background);
 throw Error('interrupted');
}),/interrupted/);
assert(renderer.autoClearColor&&sheet.visible&&world.background===sky);
assert.equal(draw.stats.direct,1);
assert(!draw.project(cam,weather,Math.PI,false,40.4,28.2,aim));
assert.equal(draw.stats.reuses,1);
draw.present(()=>assert(sheet.visible&&renderer.autoClearColor));
assert.equal(draw.stats.direct,1);
cam.position.x+=.3;cam.updateMatrixWorld();
assert(draw.project(cam,weather,Math.PI,false,40.7,28.2,aim));
draw.draw([grove,other],[tree],true,spatial);
renderer.getRenderTarget=()=>({});
draw.present(()=>assert(sheet.visible&&renderer.autoClearColor));
assert.equal(passes,2);assert.equal(draw.stats.direct,1);
draw.dispose();assert.equal(world.children.length,0);
assert.equal(cleaned,1);assert.equal(draw.stats.bytes,0);
// The same camera and full-resolution buffer survive a clipped draw,
// including a rejected outside batch. Never leak the scissor into the room.
{
 const full=new T.Vector4(0,0,640,360),rect=full.clone();
 let enabled=false,crops=0;
 const gpu={...renderer,getRenderTarget:()=>null,getPixelRatio:()=>2,
  setScissorTest:v=>{enabled=v;},getScissorTest:()=>enabled,
  getScissor:v=>v.copy(rect),setScissor:(...args)=>args.length===1?rect.copy(args[0]):rect.set(...args),
  render(){
   assert(enabled);assert.equal(rect.z,640);assert(rect.y>=0&&rect.w<350&&rect.y+rect.w<=360);
   crops++;
  }};
 const win=windowView122(T,world,gpu,{prefs:{},scene:g.b.id,atlas119:{current:g,floor:()=>g}});
 const eye=new T.PerspectiveCamera(56,16/9,.036,1500);
 eye.position.set(40.4,2.7,23.574);eye.lookAt(40.4,1.42,28.2);eye.updateMatrixWorld();
 const prior=eye.projectionMatrix.clone();
 const shot=win.project(eye,weather,Math.PI,false,40.4,28.2,aim);
 assert(win.stats.view.band);
 assert(shot.frustum.containsPoint(shot.eye.clone().add(new T.Vector3(0,0,12))));
 assert.throws(()=>win.draw([other],[],true,{draw(){assert(enabled);throw Error('cancel crop');}}),/cancel crop/);
 assert(rect.equals(full)&&!enabled);
 win.draw([other],[],true,spatial);assert.equal(crops,1);
 assert(eye.projectionMatrix.equals(prior)&&rect.equals(full)&&!enabled);
 enabled=true;eye.position.x+=.13;eye.updateMatrixWorld();
 assert(win.project(eye,weather,Math.PI,false,40.4,28.2,aim));
 assert.equal(win.stats.view.band,null);assert(enabled);
 win.dispose();
}
// Strafe across the glass returns on both approaches. The camera remains
// inside the doorway even with a tall phone viewport and a trailing pivot.
for(const aspect of [16/9,9/16]){
 let previous;
 const room={scene:b.id,data:{meterScale:k,scenes:{[b.id]:g}},grids:{[b.id]:g.mask},atlas119:{current:g}};
 for(let step=-80;step<=120;step++){
  const x=40.4+step*.02,aim={x,y:1.42,z:28.2};
  assert(g.test(x*k,aim.z*k));
  shoulder122(g,aim,0,-1,4.8,aspect);
  assert(publicBoom(room,aim,0,-1,.27,4.8)>4.79,'camera inside glass '+x);
  if(previous)assert(Math.abs(aim.x-previous)<.021);
  previous=aim.x;
 }
}
// Entry and atrium panes share a capture. The sports hall faces in the
// opposite direction. Keep the vertical level, even if a frame is reused.
const gate={x:10,z:-2,dx:1,dz:0,half:5,u:-71,v:-12};
const front={panes:[{...gate,id:'lower',maxY:9.8},{...gate,id:'upper',minY:9.8}]};
for(const reverse of [false,true])for(const aspect of [16/9,9/16]){
 const room={...front,reverse},sign=reverse?-1:1;
 for(const y of [1.6,6.62,11.86])for(const z of [-3,-2,-1]){
  const at={x:8,y,z};
  assert(!entranceAperture122(room,at,Math.PI/2,.48,aspect));
  const wall=entranceAperture122(room,at,-Math.PI/2,.48,aspect);
  assert.equal(wall.nx,sign);
  assert.equal(wall.pane.id,y>9.8?'upper':'lower');
  assert.equal(wall.u,gate.u-2*sign);
  assert.equal(wall.v,gate.v+(z-gate.z)*sign);
  const uniforms=glassUniforms122(T),map={};
  setGlass122(uniforms,{view:{wall}},map);
  assert.equal(uniforms.glass122.value,map);assert.equal(uniforms.veil122.value.x,1);
  setGlass122(uniforms,null,null);
  assert.equal(uniforms.glass122.value,null);assert.equal(uniforms.veil122.value.length(),0);
  checks++;
 }
}
const mound={dome:true,site:[-239.5,168.3,-234.5,173.3]};
for(let i=0;i<360;i++){
 const patch=aperture122(mound,3,4,i*Math.PI/180,.49,1.6);
 assert(Math.abs(patch.plane+237*patch.nx-170.8*patch.nz-2.76)<1e-4);checks++;
}
console.log({buildings,levels,exits,checks});
