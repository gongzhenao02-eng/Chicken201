'use strict';
// Browser process group only. Never use system-wide VRAM or a user's open tabs.
const {spawn}=require('node:child_process'),{createInterface}=require('node:readline');
const {once}=require('node:events'),path=require('node:path'),fs=require('node:fs');
const {metrics,write}=require('./session.cjs');
async function meter(session,folder,seconds){
  const {p,top,dev}=session,reads=[];
  await p.evaluate(duration=>{
    const {world,r}=inspect104;
    const count=Math.ceil((duration+300)*380),submits=new Float64Array(count),callbacks=new Float64Array(count);
    const m=window.meter104={submits,callbacks,frame:0,callback:0,from:performance.now(),distance:0,warps:0};
    const original=world.onAfterRender;
    let previous,x,y,place;
    world.onAfterRender=function(renderer,...rest){
      original.call(this,renderer,...rest);
      if(renderer.getRenderTarget()||m.end)return;
      const now=performance.now(),s=game104.s;
      m.submits[m.frame++]=now;
      if(place===s.scene&&previous!==undefined){
        const d=Math.hypot(s.x-x,s.y-y)/s.data.meterScale;
        if(d>3)m.warps++;else m.distance+=d;
      }
      x=s.x;y=s.y;place=s.scene;previous=now;
    };
    const tick=()=>{if(!m.end){callbacks[m.callback++]=performance.now();requestAnimationFrame(tick)}};
    requestAnimationFrame(tick);
  },seconds);
  const child=spawn(process.env.PYTHON||'python',['-u',path.join(__dirname,'memory.py')],{windowsHide:true,stdio:['pipe','pipe','inherit']});
  const input=createInterface({input:child.stdout});
  let error;
  child.on('error',e=>{error=e});
  let reading=null,timer;
  async function read(label,collect=false){
    if(reading)await reading;
    const sample=async()=>{
      if(error||child.exitCode!==null)throw error||Error('memory.py exited');
      if(collect)await dev.send('HeapProfiler.collectGarbage');
      const page=await p.evaluate(label=>{
        const {world,r}=inspect104,m=meter104;
        const {s}=game104;
        let objects=0,meshes=0,skinned=0;
        world.traverse(o=>{objects++;if(o.isMesh)meshes++;if(o.isSkinnedMesh)skinned++});
        return {label,t:performance.now(),since:performance.now()-m.from,submits:m.frame,callbacks:m.callback,
          focused:document.hasFocus(),hidden:document.hidden,scene:s.scene,modal:!!document.querySelector('dialog[open],#tablet.raised'),
          pos:s.world(s.x,s.y),valid:s.clear(s.x,s.y),distance:m.distance,warps:m.warps,objects,meshes,skinned,
          dom:document.getElementsByTagName('*').length,heap:performance.memory?.usedJSHeapSize,
          memory:{...r.info.memory},programs:r.info.programs.length,render:{...r.info.render},buffer:[r.domElement.width,r.domElement.height]};
      },label);
      const processes=(await top.send('SystemInfo.getProcessInfo')).processInfo;
      const ids=processes.map(e=>e.id),response=once(input,'line');
      child.stdin.write(JSON.stringify(ids)+'\n');
      const data=await metrics(session);
      const [line]=await response;
      const os=JSON.parse(line);
      const sum=(list,key)=>list.length&&list.every(s=>typeof s[key]==='number')?list.reduce((a,b)=>a+b[key],0):null;
      const gpu=Object.values(os.gpu);
      const totals={rss:sum(os.processes,'rss'),private:sum(os.processes,'private'),
        dedicated:sum(gpu,'dedicated'),shared:sum(gpu,'shared')};
      const record={page,data,os,totals,processes,collect};
      reads.push(record);fs.appendFileSync(path.join(folder,'memory.jsonl'),JSON.stringify(record)+'\n');
      console.log('memory',label,Math.round(page.since/1000),page.scene,'GPU resources',page.memory.geometries,page.memory.textures,page.programs,
        'MiB heap/private/dedicated',...[page.heap,totals.private,totals.dedicated].map(x=>x===null?'-':Math.round(x/1048576)),'walk',Math.round(page.distance));
      return record;
    };
    reading=sample();
    try{return await reading}finally{reading=null}
  }
  function start(ms=20000){
    timer=setInterval(()=>{if(!reading)read('periodic').catch(e=>{error=e;clearInterval(timer)})},ms);
  }
  async function stop(){
    clearInterval(timer);
    const end=await p.evaluate(()=>{
      const m=meter104;m.end=performance.now();
      if(m.frame>m.submits.length||m.callback>m.callbacks.length)throw Error('Long run overflow');
      return {from:m.from,end:m.end,frame:m.frame,callback:m.callback,distance:m.distance,warps:m.warps};
    });
    if(reading)await reading;
    if(error)throw error;
    for(const [key,size] of [['submits',end.frame],['callbacks',end.callback]]){
      const blocks=[];
      for(let offset=0;offset<size;offset+=48000){
        const text=await p.evaluate(({key,offset,size})=>{
          const bytes=new Uint8Array(meter104[key].buffer,offset*8,Math.min(48000,size-offset)*8);
          let binary='';for(let j=0;j<bytes.length;j+=8192)binary+=String.fromCharCode(...bytes.subarray(j,j+8192));
          return btoa(binary);
        },{key,offset,size});
        blocks.push(Buffer.from(text,'base64'));
      }
      fs.writeFileSync(path.join(folder,key+'.f64le'),Buffer.concat(blocks));
    }
    write(path.join(folder,'clock.json'),end);
    return end;
  }
  function close(){clearInterval(timer);child.stdin.end();input.close()}
  return {read,start,stop,close,reads};
}
module.exports={meter};
