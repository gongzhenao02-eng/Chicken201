'use strict';
// Intrusive switch experiment. Separate the first real D3D draw from KHR
// readiness without substituting the material or the visible scene.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{programs}=require('./diagnose.cjs'),{hook}=require('./scene.cjs');
const path=require('node:path'),fs=require('node:fs');
async function run(){
 const [site,folder,mode='default']=process.argv.slice(2);
 fs.mkdirSync(folder,{recursive:true});
 const session=await allocate(site),{p,info}=session,d=drive(p);
 try{
  await p.addInitScript(programs);
  if(mode.includes('read'))await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,opts){
      if(kind==='2d'&&this.width===1024)opts={...opts,willReadFrequently:true};
      return get.call(this,kind,opts);
    };
  });
  const start=await boot(session);
  await observeGame(p);await hook(p);await delay(1300);
  await d.jump('academic');await d.sample('approach','walk',()=>d.turn(3200));
  await p.waitForFunction(()=>!!game104.s.ab?.ready);
  await d.mark('prepare','walk');
  if(mode.includes('warm'))await p.evaluate(async mode=>{
    const T=await import('three'),{world,r,cam}=inspect104;
    const {rooms101}=await import('./rooms101.mjs');
    const kit=rooms101(world,game104.s,{}),root=world.getObjectByName('AB · Academic Building');
    if(!root)throw Error('Academic Building is not ready');
    const target=new T.WebGLRenderTarget(16,16);
    const touched=new Set(),queue=[];
    root.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      const key=[m.type,m.side,m.vertexColors,!!m.map,m.customProgramCacheKey()].join('/');
      if(touched.has(key))return;
      touched.add(key);
      queue.push([o,m.name]);
    });
    const box=new T.BoxGeometry(.001,.001,.001),plane=new T.PlaneGeometry(.001,.001);
    const table=new T.InstancedMesh(box,kit.program(),1);table.setColorAt(0,new T.Color());
    const swatch=new T.DataTexture(new Uint8Array([1,1,1,255]),1,1);swatch.colorSpace=T.SRGBColorSpace;swatch.needsUpdate=true;
    const label=new T.Mesh(plane,new T.MeshBasicMaterial({map:swatch,toneMapped:false}));
    const binds=window.pins104=[table,label];
    for(const pin of binds)queue.push([pin,pin===table?'kit':'poster']);
    const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const log=window.warm104=[];
    // This run changes no source or browser cache on disk. The proxies
    // are clipped behind the camera, so main never sees an extra pixel.
    for(const [o,name] of queue){
      const mesh=o.isInstancedMesh?o:new T.Mesh(o.geometry,o.material);
      mesh.frustumCulled=false;mesh.position.set(0,0,50).applyMatrix4(cam.matrixWorld);
      mesh.name='Probe '+name;
      const g=mesh.geometry,restore={...g.drawRange};
      const visible=!binds.includes(o);
      if(visible)g.setDrawRange(restore.start,3);
      const t=performance.now(),n=r.info.programs.length;
      try{
        if(mode.includes('both')&&visible&&name!=='Glass'){
          const saved=r.getRenderTarget();
          try{r.setRenderTarget(target);r.render(mesh,cam)}finally{r.setRenderTarget(saved)}
        }
        world.add(mesh);await raf();world.remove(mesh);
      }finally{g.setDrawRange(restore.start,restore.count)}
      const t2=performance.now();
      for(let l=0;l<6;l++)await raf();
      log.push([name,t,t2-t,performance.now()-t2,n,r.info.programs.length]);
    }
    target.dispose();
  },mode);
  await d.mark('prepared','walk');await delay(700);
  await d.visitAB();await delay(750);
  await d.reset();await delay(320);
  for(const letter of ['A','H','A']){
    await d.dorm(letter);await delay(430);
    await d.outside(letter);await delay(280);
  }
  await d.mark('end');
  const raw=await snapshot(p);
  const trace=await p.evaluate(()=>({warm:window.warm104||[],programs:driver104}));
  write(path.join(folder,'firstuse.json.gz'),{info,start,mode,...trace,...raw});
  const tags=raw.log.markers.filter(m=>m.selected),events=raw.raw.events.filter(e=>e.kind==='segment');
  if(tags.length!==events.length||raw.raw.overwritten)throw Error('invalid marker window');
  const offset=tags[0].t-events[0].atMs;
  console.log(mode,'warnings',info.warnings.length,'errors',info.errors.length,'offset',offset);
  for(const [name,t,c,d,n,k] of trace.warm)if(c>9||d>32||n!==k)console.log('proxy',name,c.toFixed(1),d.toFixed(1),n,k);
  const a=raw.raw.rows,head=raw.raw.fields;
  for(const [i,m] of tags.entries()){
    if(!/^(enter|prepare|exit)/.test(m.name))continue;
    const end=Math.min(tags[i+1]?.t??Infinity,m.t+(m.name==='prepare'?1400:300));
    const rows=a.filter(q=>q[0]+offset>=m.t&&q[0]+offset<end);
    const max=k=>Math.max(0,...rows.map(q=>q[head.indexOf(k)])).toFixed(2);
    console.log(m.name,Math.round(m.t),...['submitIntervalMs','frameCpuMs','mainMs','gpuMs','textureUploads','uploadMs','bufferDataBytes'].map(max));
  }
 }catch(e){await diagnostics(p,path.join(folder,'failed'));throw e}finally{await session.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
