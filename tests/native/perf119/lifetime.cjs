'use strict';
// Intrusive WebGL accounting, kept separate from performance acceptance.
// Buffer byte counts are requested storage, not a measurement of VRAM.
// Weak keys do not retain GL resources. Track explicit release and GC separately.
const {allocate,boot,observeGame,metrics,write,diagnostics,delay}=require('./session.cjs');
const {hook}=require('./scene.cjs'),{drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function record(){
  if(location.protocol!=='http:')return;
  const types=['Buffer','Texture','Renderbuffer','Framebuffer','VertexArray','Program','Shader','Query','Sampler'];
  const gl=WebGL2RenderingContext.prototype;
  const stats={},keys=new WeakMap(),bound=new Map();
  function release(m,gc=false){
    if(!m||!m.live)return;
    const row=stats[m.name];m.live=false;
    row.live--;row[gc?'collected':'deleted']++;
    row.bytes-=m.bytes;
  }
  const registry=new FinalizationRegistry(m=>release(m,true));
  for(const name of types){
    const create=gl['create'+name],remove=gl['delete'+name];
    const row=stats[name]={created:0,deleted:0,collected:0,live:0,peak:0,bytes:0,peakBytes:0};
    gl['create'+name]=function(...args){
      const item=create.call(this,...args);
      if(item){
        const m={name,bytes:0,live:true};
        keys.set(item,m);registry.register(item,m,item);
        row.created++;row.peak=Math.max(row.peak,++row.live);
      }
      return item;
    };
    gl['delete'+name]=function(item){
      const out=remove.call(this,item);
      if(item){release(keys.get(item));registry.unregister(item)}
      return out;
    };
  }
  const bind=gl.bindBuffer,data=gl.bufferData;
  const vao=new WeakMap(),defaultVAO={};
  let active=defaultVAO;
  const switcher=gl.bindVertexArray;
  gl.bindVertexArray=function(v){
    const out=switcher.call(this,v);active=v||defaultVAO;
    bound.set(this.ELEMENT_ARRAY_BUFFER,vao.get(active));return out;
  };
  gl.bindBuffer=function(target,item){
    const out=bind.call(this,target,item);
    bound.set(target,keys.get(item));
    if(target===this.ELEMENT_ARRAY_BUFFER)vao.set(active,keys.get(item));
    return out;
  };
  gl.bufferData=function(...arg){
    const out=data.call(this,...arg),a=arg[1],m=bound.get(arg[0]);
    if(!m?.live)return out;
    let size=typeof a==='number'?a:a?.byteLength||0;
    if(a?.BYTES_PER_ELEMENT)size=arg[4]?arg[4]*a.BYTES_PER_ELEMENT:size-(arg[3]||0)*a.BYTES_PER_ELEMENT;
    stats.Buffer.bytes+=size-m.bytes;m.bytes=size;
    stats.Buffer.peakBytes=Math.max(stats.Buffer.peakBytes,stats.Buffer.bytes);
    return out;
  };
  window.alive104={stats,frames:[],samples:[]};
}

async function main(){
  const [site,folder,repeats='3']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const f=path.join(folder,'log.jsonl');
  if(fs.existsSync(f))throw Error('select a fresh folder');
  const session=await allocate(site);
  const {p,dev,info}=session,d=drive(p,.6);
  async function sample(label,collect=false){
    if(collect){await dev.send('HeapProfiler.collectGarbage');await delay(120)}
    const row=await p.evaluate(label=>{
      const {r,world}=inspect104;
      const sets={};const geometry=new Set(),material=new Set(),texture=new Set();
      const probe=tex=>{if(tex?.isTexture)texture.add(tex)};
      let objects=0;
      world.traverse(o=>{
        objects++;
        if(o.geometry)geometry.add(o.geometry);
        if(!o.material)return;
        const p=o.material.name||o.name||o.material.type||'other';
        const key=o.isSkinnedMesh?'skinned':p==='Relief'||p==='Distant'?p:o.type;
        sets[key]=(sets[key]||0)+1;
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
          if(material.has(m))continue;
          material.add(m);for(const v of Object.values(m))probe(v);
          if(m.uniforms)for(const v of Object.values(m.uniforms))probe(v?.value);
        }
      });
      let canvasPixels=0,largePixels=0;
      for(const x of texture){
        const pixels=(x.image?.width||0)*(x.image?.height||0);
        if(x.isCanvasTexture)canvasPixels+=pixels;
        if(pixels>1024**2)largePixels+=pixels;
      }
      const {s}=game104;
      return {label,t:performance.now(),scene:s.scene,objects,geometry:geometry.size,material:material.size,
        texture:texture.size,sets,canvasPixels,largePixels,visible:!document.hidden,focus:document.hasFocus(),
        memory:{...r.info.memory},programs:r.info.programs.length,heap:performance.memory?.usedJSHeapSize,
        gl:alive104.stats,draw:{...r.info.render},dom:document.getElementsByTagName('*').length};
    },label);
    const cdp=await metrics(session);
    fs.appendFileSync(f,JSON.stringify({row,cdp,collect})+'\n');
    console.log(label,row.scene,row.memory.geometries,row.memory.textures,row.programs,
      row.gl.Texture.live,row.gl.Buffer.live,(row.gl.Buffer.bytes/1048576).toFixed(1),
      Math.round(row.heap/1048576),row.dom,cdp.jsEventListeners);
    assert(row.visible);
    return row;
  }
  try{
    await p.addInitScript(record);
    const start=await boot(session,{query:''});await observeGame(p);await hook(p);
    await p.evaluate(()=>{
      const {world}=inspect104,saved=world.onAfterRender;
      world.onAfterRender=function(r,...args){
        saved.call(this,r,...args);
        if(!r.getRenderTarget())alive104.frames.push([performance.now(),game104.s.scene]);
      };
    });
    await delay(3800);await sample('start',true);
    for(let i=0;i<Number(repeats);i++){
      for(const k of ['pitch-ramp','brook-walk','library','north-stop','waterfront','academic']){
        await d.jump(k);await d.turn(1000);await sample(i+'/'+k);
      }
      await d.visitAB();await d.turn(1200);await sample(i+'/AB');
      for(const k of [1,2,0]){await d.floor(k);await d.turn(1000)}
      await d.reset();await d.jump('gate');
      for(const letter of 'AABCDEFGHA'){
        await d.dorm(letter);await d.turn(1200);
        await sample(i+'/hall-'+letter);
        await d.outside(letter);await delay(160);
      }
      await d.menu();await d.npc('12:26');await d.npc('08:05');
      await d.jump('gate');await delay(2800);
      await sample(i+'/gate',true);
    }
    const trace=await p.evaluate(()=>({events:bench104.events,markers:bench104.markers,long:bench104.long,frames:alive104.frames}));
    write(path.join(folder,'trace.json.gz'),{info,start,...trace});
    assert.equal(info.errors.length+info.crashes.length,0);
    assert(!trace.events.some(x=>x[0]==='lost'));
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={record};
