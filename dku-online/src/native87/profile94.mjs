// Opt-in capture. Nothing is installed for normal sessions or Shift+P.
// ?profile=1, then DKUProfile94.segment('sports') or DKUProfile94.download().
// Rows hold relative times, counters and a scene number, never player state,
// account/route IDs, positions, key sequences, dialog text or network payloads.
import {trackStorage117} from './telemetry117.mjs';
const sessions=new WeakMap();
const segments=['cold','south','plaza','library','residence','sports','brook','waterfront','indoor','AB','walk','run','skate','tour','starry','warm'];
const passes=['main','reflect47','floorReflection'];
const fields=['atMs','callbackMs','rafMs','submitIntervalMs','unsubmittedMs','frameCpuMs',
 'scene','segment','flags','steps','keyToMoveMs','keyToDrawMs','movementPausedMs',
 'inputMs','simulationMs','stateMs','routeMs','npcMs','hudMs','cameraMs','visibilityMs','castMs','effectsMs',
 'calls','triangles','geometryCount','textureCount','bufferDataBytes','bufferSubDataBytes',
 'textureUploads','uploadMs','compileMs','gpuMs',
 ...passes.flatMap(p=>[p+'Calls',p+'Triangles',p+'Ms'])];
const flags={submitted:1,waiting:2,paused:4,background:8,loading:16,starry:32,active:64,held:128};
const col=Object.fromEntries(fields.map((key,i)=>[key,i]));
const N=147456,stride=fields.length; // More than 20 min at 120 callbacks/s.
const clock=()=>performance.now();
function distribution(samples){
 if(!samples.length)return {count:0};
 samples.sort((a,b)=>a-b);
 const pct=p=>samples[Math.ceil(p*samples.length)-1];
 const ms=samples.reduce((n,v)=>n+v,0);
 const out={count:samples.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),maxMs:samples.at(-1),ms,over:{}};
 for(const t of [33.3,50,100,200]){
  let count=0,excessMs=0;
  for(let i=samples.length-1;i>=0&&samples[i]>t;i--){count++;excessMs+=samples[i]-t;}
  out.over[t]={count,perMinute:count*60000/ms,excessMs};
 }
 return out;
}
export function profiler94(s){
 if(new URLSearchParams(globalThis.location?.search).get('profile')!=='1')return null;
 if(sessions.has(s))return sessions.get(s);
 const data=new Float32Array(N*stride),pages=new Array(N),events=new Array(512),origin=clock();
 const scenes=Object.keys(s.data?.scenes||{}).filter(id=>/^[a-z0-9_-]{1,60}$/i.test(id));
 let storage=null;
 let frame=0,totalEvents=0,base=-1,segment=0,previous=0,prevRaf=0,submitted=0,first=0,lastScene=s.scene;
 let inputAt=0,inputCode='',inputX=0,inputY=0,movedAt=0,prevYaw,turned=false,effectAt=0,seenEffect=false;
 let lastMark=0,beginAt=0,renderer,regions,guides,pass,gl,ext;
 let waitStart=0,heldAt=0,prevSuspended=true;
 const undo=[],queries=[];
 const gpu={supported:false,discarded:0,samples:0};
 const uploads={bufferDataBytes:0,bufferSubDataBytes:0,textureUploads:0,uploadMs:0,compileMs:0};
 function event(kind,value=0){
  events[totalEvents++%events.length]={atMs:clock()-origin,frame,segment,kind,value};
 }
 function add(key,value){
  if(base>=0)data[base+col[key]]+=value;
 }
 function flag(mask){if(base>=0)data[base+col.flags]|=mask;}
 function mark(key){
  if(base<0)return;
  const now=clock();
  add(key,now-lastMark);lastMark=now;
 }
 function begin(now,ready,dialog,paused){
  const start=clock();
  // A warm-up callback can miss its first draw while stream data arrives.
  // Measure that delay from resumption even when the menu was static.
  if(prevSuspended&&!dialog&&!paused&&!document.hidden){
   if(submitted)submitted=start;
   if(waitStart)waitStart=start;
  }
  base=(frame++%N)*stride;
  data.fill(0,base,base+stride);pages[base/stride]=null;
  data[base+col.atMs]=start-origin;
  data[base+col.segment]=segment;
  data[base+col.scene]=scenes.indexOf(s.scene);
  if(previous)data[base+col.callbackMs]=start-previous;
  if(prevRaf)data[base+col.rafMs]=now-prevRaf;
  previous=beginAt=lastMark=start;prevRaf=now;
  if(!ready)flag(flags.loading);
  if(document.hidden)flag(flags.background);
  if(dialog||paused)flag(flags.paused);
  if(s.starry93)flag(flags.starry);
  if(s.scene!==lastScene){event('scene-change');lastScene=s.scene;}
  poll();
 }
 function end(){
  if(base<0)return;
  const now=clock(),mask=data[base+col.flags];
  data[base+col.frameCpuMs]=now-beginAt;
  if(!(mask&flags.submitted))data[base+col.unsubmittedMs]=now-(submitted||origin);
  if(heldAt){data[base+col.movementPausedMs]=now-heldAt;heldAt=now;}
  if(!(mask&flags.held))heldAt=0;
  const suspended=!!(mask&(flags.paused|flags.background));
  if(suspended){inputCode='';inputAt=movedAt=0;heldAt=0;}
  if(prevSuspended||suspended){
   // Do not charge the first callback after a menu/background interval to
   // active play. Raw interval values remain available in the frame table.
   if(prevSuspended&&!suspended&&frame>1)flag(flags.paused);
  }
  prevSuspended=suspended;
  base=-1;pass=null;
 }
 function sim(active,requested,streaming){
  mark('inputMs');
  if(active)flag(flags.active);
  if(active&&requested&&streaming){flag(flags.held);heldAt||=clock();}
  else if(heldAt){add('movementPausedMs',clock()-heldAt);heldAt=0;}
 }
 function input(code){
  if(!/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(code)||inputAt)return;
  inputAt=clock();inputCode=code;inputX=s.x;inputY=s.y;
 }
 function moved(){
  mark('simulationMs');
  if(inputAt&&!movedAt&&(s.x!==inputX||s.y!==inputY)){
   movedAt=clock();add('keyToMoveMs',movedAt-inputAt);
  }
 }
 function waiting(active){
  mark('visibilityMs');flag(flags.waiting);
  if(!waitStart)waitStart=clock();
  const missing=[];
  for(const o of active){
   const id=o.geometry.userData.waiting86;
   if(id&&!missing.includes(id))missing.push(id);
  }
  if(base>=0)pages[base/stride]=missing;
 }
 function submit(x,y,yaw){
  if(base<0)return;
  const now=clock();
  if(submitted)add('submitIntervalMs',now-submitted);
  add('unsubmittedMs',now-(submitted||origin));
  if(!first){first=now;event('first-submit',now-origin);}
  if(waitStart){event('stream-resumed',now-waitStart);waitStart=0;}
  if(effectAt){event(seenEffect?'effect':'first-effect',now-effectAt);seenEffect=true;effectAt=0;}
  if(prevYaw===undefined)prevYaw=yaw;
  else if(!turned&&Math.abs(Math.sin((yaw-prevYaw)/2))>.045){event('first-turn');turned=true;}
  if(inputAt&&movedAt&&(x!==inputX||y!==inputY)){
   add('keyToDrawMs',now-inputAt);inputAt=movedAt=0;inputCode='';
  }
  submitted=now;flag(flags.submitted);
  if(renderer?.info.memory){
   add('geometryCount',renderer.info.memory.geometries);
   add('textureCount',renderer.info.memory.textures);
  }
 }
 // Queue GPU measurements without ever waiting for a result. A disjoint
 // invalidates the entire outstanding set, including the current interval.
 function clearQueries(){
  while(queries.length){gl.deleteQuery(queries.pop().q);gpu.discarded++;}
 }
 function poll(){
  if(!queries.length)return;
  if(gl.isContextLost()||gl.getParameter(ext.GPU_DISJOINT_EXT)){clearQueries();return;}
  while(queries.length&&gl.getQueryParameter(queries[0].q,gl.QUERY_RESULT_AVAILABLE)){
   const {q,slot,serial}=queries.shift();
   if(frame-serial<N){
    data[slot+col.gpuMs]=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6;gpu.samples++;
   }else gpu.discarded++;
   gl.deleteQuery(q);
  }
 }
 function wrap(owner,name,make){
  const original=owner?.[name];
  if(typeof original!=='function')return;
  const own=Object.hasOwn(owner,name);
  try{
   const fn=make(original);owner[name]=fn;
   undo.push(()=>{if(owner[name]===fn){if(own)owner[name]=original;else delete owner[name];}});
  }catch{} // Some platform WebGL methods are read-only.
 }
 function attach(r){
  if(renderer===r)return;
  detach();renderer=r;gl=r.getContext();
  storage=trackStorage117(gl,wrap);
  ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  gpu.supported=!!(ext&&gl.createQuery);
  wrap(r,'render',original=>function(...args){
   const p=pass;
   if(!p||base<0)return original.apply(this,args);
   const query=p==='main'&&gpu.supported&&queries.length<8&&!gl.isContextLost()?gl.createQuery():null;
   if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
   const start=clock();
   try{return original.apply(this,args);}
   finally{
    add(p+'Ms',clock()-start);
    const {calls,triangles}=r.info.render;
    add(p+'Calls',calls);add(p+'Triangles',triangles);add('calls',calls);add('triangles',triangles);
    if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push({q:query,slot:base,serial:frame});}
   }
  });
  wrap(r,'compileAsync',original=>function(...args){
   const start=clock();
   return original.apply(this,args).finally(()=>event('compile-async',clock()-start));
  });
  for(const name of ['bufferData','bufferSubData','texImage2D','texSubImage2D','texStorage2D','compressedTexImage2D','compileShader','linkProgram']){
   wrap(gl,name,original=>function(...args){
    const start=clock();
    const value=original.apply(this,args);
    const key=name==='linkProgram'||name==='compileShader'?'compileMs':'uploadMs';
    const elapsed=clock()-start;add(key,elapsed);uploads[key]+=elapsed;
    if(name==='bufferData'||name==='bufferSubData'){
     const i=name==='bufferData'?1:2,src=args[i],unit=src?.BYTES_PER_ELEMENT||1;
     const bytes=typeof src==='number'?src:args[4]?args[4]*unit:Math.max(0,(src?.byteLength||0)-(args[3]||0)*unit);
     add(name+'Bytes',bytes);uploads[name+'Bytes']+=bytes;
    }else if(key==='uploadMs'){add('textureUploads',1);uploads.textureUploads++;}
    return value;
   });
  }
 }
 function detach(){
  clearQueries();while(undo.length)undo.pop()();
  renderer=gl=ext=regions=guides=storage=null;pass=null;
 }
 function snapshot(){
  const rows=[],waitingPages=[],groups=new Map(),count=Math.min(frame,N);
  function addGroup(key,index){
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(index);
  }
  for(let i=0;i<count;i++){
   const slot=(frame-count+i)%N;
   const row=Array.from(data.subarray(slot*stride,(slot+1)*stride));
   rows.push(row);
   if(pages[slot])waitingPages.push([i,pages[slot].slice()]);
   const bits=row[col.flags];
   if(bits&flags.background)addGroup('background',i);
   else if(bits&flags.paused)addGroup('paused',i);
   else{
    addGroup('overall',i);
    addGroup('scene/'+(scenes[row[col.scene]]||'other'),i);
    addGroup('segment/'+segments[row[col.segment]],i);
   }
  }
  const summary={};
  for(const [name,indices] of groups){
   const positive=key=>indices.map(i=>rows[i][col[key]]).filter(v=>v>0);
   const sorted=indices.slice().sort((a,b)=>rows[b][col.unsubmittedMs]-rows[a][col.unsubmittedMs]);
   summary[name]={frames:indices.length,callbacks:distribution(positive('callbackMs')),
    submissions:distribution(positive('submitIntervalMs')),mainGpu:distribution(positive('gpuMs')),
    keyToMove:distribution(positive('keyToMoveMs')),keyToDraw:distribution(positive('keyToDrawMs')),
    movementPausedMs:positive('movementPausedMs').reduce((a,b)=>a+b,0),
    longestUnsubmittedMs:rows[sorted[0]][col.unsubmittedMs],
    slowest:sorted.slice(0,10).map(i=>({row:i,from:Math.max(0,i-3),through:Math.min(count-1,i+3)}))};
  }
  const region=regions?.diagnostics?.();
  if(region)for(const p of region.pages){p.failed=!!p.error;delete p.error;}
  const n=Math.min(totalEvents,events.length);
  return {version:1,storage:storage?.(),capacity:N,overwritten:frame-count,
   timing:'CPU main submission, not display presentation. GPU covers main pass when available. Zero means no sample. Segment timers can overlap.',
   flags,fields,scenes,segments,summary,rows,waitingPages,
   events:Array.from({length:n},(_,i)=>events[(totalEvents-n+i)%events.length]),
   gpu:{...gpu,pending:queries.length},uploads:{...uploads},regions:region,guides:guides?.diagnostics?.(),
   viewport:[globalThis.innerWidth,globalThis.innerHeight,globalThis.devicePixelRatio],
   drawingBuffer:[gl?.drawingBufferWidth,gl?.drawingBufferHeight]};
 }
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}));
  const a=document.createElement('a');a.download='dku-profile94.json';a.href=url;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const api={begin,end,sim,input,moved,mark,waiting,submitted:submit,attach,detach,
  pass(name){pass=name;},step(){add('steps',1);},
  release(code){if(inputCode===code&&!movedAt){inputAt=0;inputCode='';}},
  effect(){effectAt=clock();},
  map(start){event('map-dom',clock()-start);},
  route(start){const ms=clock()-start;add('routeMs',ms);if(base<0)event('route',ms);},
  sources(stream,actors){regions=stream;guides=actors;}};
 sessions.set(s,api);
 globalThis.DKUProfile94=Object.freeze({snapshot,download,storage:()=>storage?.(),segment(name){
  const index=segments.indexOf(name);
  if(index<0)return false;
  segment=index;event('segment');return true;
 }});
 return api;
}
