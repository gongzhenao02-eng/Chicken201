// Deterministic callback/submit timings, disjoint and unavailable GPU paths.
// Run without a build using node tests/native/v87/profile94.mjs.
import assert from 'node:assert/strict';
import {profiler94} from '../../../dku-online/src/native87/profile94.mjs';
const s={scene:'campus',x:0,y:0,data:{scenes:{campus:{},hall:{}}}};
let now=1,available=false,disjoint=false,reads=0;
globalThis.performance={now:()=>now};
globalThis.document={hidden:false};
globalThis.location={search:''};
assert.equal(profiler94(s),null);
assert.equal(globalThis.DKUProfile94,undefined);
globalThis.location.search='?profile=1';
const p=profiler94(s);
assert.equal(p,profiler94(s));
const gl={
 getExtension(name){assert.equal(name,'EXT_disjoint_timer_query_webgl2');return {TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4};},
 QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,
 createQuery(){return {};},deleteQuery(){},beginQuery(){},endQuery(){},
 getParameter(){return disjoint;},isContextLost(){return false;},
 getQueryParameter(q,param){
  if(param===this.QUERY_RESULT_AVAILABLE)return available;
  assert(available&&!disjoint,'timer must not wait');reads++;return 2300000;
 },
 bufferData(){now+=2;},bufferSubData(){now+=1;},texImage2D(){now++;},
 compileShader(){now++;},linkProgram(){now++;}
};
const renderer={getContext:()=>gl,info:{render:{}},render(n){this.info.render={calls:n,triangles:n*10};now+=n;}};
const before=renderer.render;
p.attach(renderer);
const api=globalThis.DKUProfile94;
assert.equal(api.segment('my-secret-dialog'),false);
assert.equal(api.segment('south'),true);
p.sources({diagnostics:()=>({pages:[{id:1,error:'my-secret-dialog'}]})},null);
function render(){
 for(const [pass,i] of [['reflect47',1],['floorReflection',2],['main',3]]){
  p.pass(pass);renderer.render(i);
 }
 p.pass(null);p.submitted(s.x,s.y,0);p.end();
}
p.begin(now,true,false,false);
gl.bufferData(1,new Uint32Array(3),2);
gl.bufferSubData(1,0,new Uint16Array(3),1,2);
gl.texImage2D();gl.compileShader();gl.linkProgram();
render();
p.input('KeyW');
now+=20;
p.begin(now,true,false,false);p.sim(true,true,true);p.waiting([{geometry:{userData:{waiting86:7}}}]);p.end();
now+=800;available=true;
p.begin(now,true,false,false);p.sim(true,true,false);s.x=1;p.step();p.moved();p.effect();render();
disjoint=true;
now+=16;p.begin(now,true,true,false);p.end();
document.hidden=true;
now+=200;p.begin(now,true,false,false);p.end();
assert.equal(reads,1);
const report=api.snapshot(),value=(i,k)=>report.rows[i][report.fields.indexOf(k)];
assert.equal(report.rows.length,5);
assert.equal(report.summary.overall.frames,3);
assert.equal(report.summary.background.frames,1);
assert.equal(report.summary.paused.frames,1);
assert.equal(value(0,'calls'),6);
assert.equal(value(0,'triangles'),60);
assert.equal(value(0,'mainCalls'),3);
assert.equal(value(0,'bufferDataBytes'),12);
assert.equal(value(0,'bufferSubDataBytes'),4);
assert.equal(value(0,'textureUploads'),1);
assert.equal(value(0,'compileMs'),2);
assert.equal(value(0,'uploadMs'),4);
assert.equal(value(2,'callbackMs'),800);
assert.equal(value(2,'steps'),1);
assert.equal(value(2,'keyToMoveMs'),820);
assert.equal(value(2,'keyToDrawMs'),826);
assert.equal(value(2,'submitIntervalMs'),826);
assert.equal(report.summary.overall.movementPausedMs,800);
assert.equal(report.summary.overall.submissions.over[200].count,1);
assert.equal(report.summary.overall.callbacks.p99,800);
assert.deepEqual(report.waitingPages[0][1],[7]);
assert.equal(report.gpu.samples,1);
assert.equal(report.gpu.discarded,1);
assert.equal(report.regions.pages[0].failed,true);
assert(!JSON.stringify(report).includes('my-secret-dialog'));
p.detach();
assert.equal(renderer.render,before);
gl.getExtension=()=>null;
p.attach(renderer);p.begin(now,true,false,false);render();
assert.equal(api.snapshot().gpu.supported,false);
p.detach();
console.log('Profile gating, frame/submit separation, stalls, privacy, pass aggregation and GPU availability passed.');

document.hidden=false;
now+=16;p.begin(now,true,true,false);p.submitted(0,0,0);p.end();
now+=20000;p.begin(now,true,false,false);p.waiting([]);p.end();
now+=16;p.begin(now,true,false,false);p.waiting([]);p.end();
now+=16;p.begin(now,true,false,false);p.submitted(0,0,0);p.end();
const resumed=api.snapshot();
assert.equal(resumed.rows.at(-1)[resumed.fields.indexOf('submitIntervalMs')],32);
assert.equal(resumed.summary.overall.submissions.maxMs,826);
console.log('PASS menu delay excluded across interrupted streaming submissions');
