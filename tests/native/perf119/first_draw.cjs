'use strict';
// First-draw forensic run only. Serial timing of individual WebGL submissions
// changes batching. Use uninstrumented routes to assess any optimization.
const {allocate,boot,write,delay,diagnostics}=require('./session.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');

function track(flush){
  if(window!==window.top)return;
  const proto=WebGL2RenderingContext.prototype;
  let id=0;
  const sources=new WeakMap(),links=new WeakMap(),active=new WeakMap();
  const log=window.firstDraws105={cpu:[],draws:[],links:[],uses:[],events:[],disjoint:0};
  const pending=[],seen=new Set(),pixel=new Uint8Array(4);
  let owner=null,ext=null,enabled=true,activeDraw=null;
  if(flush)document.addEventListener('DOMContentLoaded',async()=>{
    const T=await import('three'),proto=T.Scene.prototype,was=proto.onBeforeRender;
    proto.onBeforeRender=function(r,...etc){
      if(r.domElement.id==='world'){
        proto.onBeforeRender=was;
        const raw=r.renderBufferDirect;
        r.renderBufferDirect=function(cam,scene,g,m,o,group){
          if(!enabled)r.renderBufferDirect=raw;
          activeDraw={o,m,g,mirror:!!r.getRenderTarget()};
          try{return raw.apply(this,arguments)}finally{activeDraw=null}
        };
      }
      return was.call(this,r,...etc);
    };
  },{once:true});
  const size=source=>[source.length,source.match(/#define SHADER_NAME (.*)/)?.[1]||''];
  for(const name of ['attachShader','shaderSource','linkProgram','useProgram','bufferData','texSubImage2D','texSubImage3D','texStorage3D',
    'drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','getProgramInfoLog','getProgramParameter','getActiveUniform','getActiveAttrib']){
    const fn=proto[name];
    proto[name]=function(...args){
      if(!enabled||this.canvas.id!=='world')return fn.apply(this,args);
      if(!owner){
        owner=this;
        ext=this.getExtension('EXT_disjoint_timer_query_webgl2');
      }
      if(this!==owner)return fn.apply(this,args);
      if(name==='shaderSource')sources.set(args[0],size(args[1]));
      const t=performance.now();
      if(name==='attachShader'){
        const link=links.get(args[0])||{id:++id,stages:[]};
        links.set(args[0],link);link.stages.push(sources.get(args[1]));
      }
      if(name==='linkProgram')log.links.push({t,...links.get(args[0])});
      if(name==='useProgram')active.set(this,links.get(args[0])?.id);
      const program=active.get(this);
      const sample=name.startsWith('draw')&&log.draws.length<1100&&ext;
      const query=sample?this.createQuery():null;
      if(query)this.beginQuery(ext.TIME_ELAPSED_EXT,query);
      const result=fn.apply(this,args);
      if(query)this.endQuery(ext.TIME_ELAPSED_EXT);
      let drain=0;
      if(query&&flush){
        const key=program+name;
        if(!seen.has(key)||flush==='all'&&log.draws.length<82||flush==='full'&&log.draws.length<390){
          seen.add(key);
          const s=performance.now();
          this.readPixels(0,0,1,1,this.RGBA,this.UNSIGNED_BYTE,pixel);
          drain=performance.now()-s;
        }
      }
      const ms=performance.now()-t;
      if(query){
        const item={t,program,name,ms,drain,count:name.includes('Elements')?args[1]:args[2],
          instances:name.endsWith('Instanced')?args.at(-1):1};
        if(activeDraw&&drain){
          const {o,m,g,mirror}=activeDraw;
          item.object=o.name||o.parent?.name||o.type;
          item.material=m.name||m.type;item.mirror=mirror;
          item.attributes=Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,[v.array.constructor.name,v.itemSize,v.normalized,v.count]]));
        }
        pending.push([item,query]);log.draws.push(item);
      }
      if(ms>1)log.cpu.push({name,t,program,ms,size:args[1]?.byteLength||0});
      return result;
    };
  }
  window.results105=async()=>{
    enabled=false;
    for(let i=0;i<60&&pending.length;i++){
      if(owner.getParameter(ext.GPU_DISJOINT_EXT))log.disjoint++;
      while(pending.length&&owner.getQueryParameter(pending[0][1],owner.QUERY_RESULT_AVAILABLE)){
        const [row,q]=pending.shift();
        row.gpu=owner.getQueryParameter(q,owner.QUERY_RESULT)*1e-6;
        owner.deleteQuery(q);
      }
      if(pending.length)await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    log.pending=pending.length;
    log.long=bench104.long;
    return log;
  };
}
async function main(){
  const [site,out,flush='']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const s=await allocate(site),{p,info}=s;
  try{
    await p.addInitScript(track,flush);
    const launch=await boot(s,{query:''});
    await delay(1100);
    const data=await p.evaluate(()=>results105());
    write(path.join(out,'draws.json.gz'),{info,launch,...data});
    assert(data.draws.length>40&&!data.disjoint&&!data.pending);
    for(const q of data.draws.filter(q=>q.gpu>6).slice(0,20)){
      const key=data.links.find(l=>l.id===q.program);
      console.log(q.program,'link',Math.round(key.t),'draw',Math.round(q.t),q.count,q.instances,'GPU',q.gpu.toFixed(2),key.stages.map(a=>a.join('/')).join(' '));
    }
    console.log('CPU',data.cpu.filter(r=>r.ms>=10).map(r=>[r.name,Math.round(r.t),Math.round(r.ms),r.size]));
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await s.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
