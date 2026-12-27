'use strict';
// Offline GLSL diagnostics. Compare several constant-folding scopes on the
// very same pixels. Reloading each variant in another animation would mix
// timer noise and sky, wind and reflection motion into the colour difference.
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook,calibrated}=require('./scene.cjs'),{guest}=require('./visual.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {instrument}=require('./compare_programs.cjs');

async function setup(spec){
  const T=await import('three');
  const {r,world}=inspect104,gl=r.getContext(),camera=new T.PerspectiveCamera();
  const active=r.renderLists.get(world,0).opaque.find(row=>row.material.uniforms?.pigment26&&!row.material.defines?.SPORTS_WINDOW);
  if(!active)throw Error('No live surface');
  const {vertexShader}=active.material,refs=[],programs=new Map(),variants=new Map();
  const t=performance.now(),linked=[];
  for(const {tag,label,shader} of spec){
    if(!programs.has(shader)){
      const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader:shader});
      const mesh=new T.Mesh(new T.BufferGeometry(),material);
      refs.push(mesh);
      programs.set(shader,r.compileAsync(mesh,camera,world).then(()=>{
        const value=r.properties.get(material).currentProgram;
        if(!value?.program||!gl.getProgramParameter(value.program,gl.LINK_STATUS))
          throw Error('Link failed '+tag+' '+label);
        value.getUniforms();
        linked.push({tag,label,len:shader.length,elapsed:performance.now()-t});
      }));
      // Keep a bounded batch on ANGLE even on very cold drivers.
      if(programs.size%4===0)await Promise.all(programs.values());
    }
    if(!variants.has(tag))variants.set(tag,[]);
    variants.get(tag).push({label,shader});
  }
  await Promise.all(programs.values());
  const render=r.render,W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
  const ref=new Uint8Array(W*H*4),other=new Uint8Array(ref.length);
  const a=new Uint32Array(ref.buffer),b=new Uint32Array(other.buffer);
  let next;
  window.variants105=new Map();
  window.useVariants105=false;
  const samples=[],positions=[];
  function measure(site,i,tag,label){
    let max=0,bad=0,changed=0,peak=0,sum=0,total=0;
    // Retain only coordinates with a channel change greater than 12.
    const out=[];
    for(let j=0;j<a.length;j++)if(a[j]!==b[j]){
      changed++;
      let d=0;
      for(let k=j*4;k<j*4+3;k++){
        const v=Math.abs(ref[k]-other[k]);
        sum+=v;d=Math.max(v,d);
      }
      if(d>12){
        if(out.length<1000)out.push([j%W,H-1-Math.floor(j/W),a[j],b[j]]);
        bad++;
      }
      if(d>max){max=d;peak=j}
      total+=d;
    }
    const row={site,i,tag,label,bad,changed,max,peak,sum,total};
    if(out.length)positions.push({index:samples.length,out});
    samples.push(row);
  }
  r.render=function(scene,cam){
    if(!next||scene!==world||this.getRenderTarget()||!cam.isPerspectiveCamera)
      return render.apply(this,arguments);
    const {site,i,done}=next;next=null;
    const result=render.apply(this,arguments);
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,ref);
    const visible=new Set(r.renderLists.get(world,0).opaque.map(q=>q.material.uniforms?.profile26?.value?.x));
    try{
      window.useVariants105=true;
      for(const [tag,items] of variants){
        if(!visible.has(tag))continue;
        for(const {label,shader} of items){
          variants105.set(tag,shader);
          render.apply(this,arguments);
          gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,other);
          measure(site,i,tag,label);
        }
        variants105.clear();
      }
    }finally{window.useVariants105=false;variants105.clear()}
    done();return result;
  };
  window.scan105={
    async run(site,angles){
      const {orbit}=game104,yaw=orbit.yaw;
      for(const i of angles){
        orbit.goal=orbit.yaw=yaw+i*Math.PI*2/12;
        orbit.pitch=orbit.tilt=i%6===0?.42:i%7===3?-.15:0;
        await new Promise(done=>{next={site,i,done}});
      }
      orbit.pitch=orbit.tilt=0;orbit.goal=orbit.yaw=yaw;
    },
    end(){r.render=render;return {count:refs.length,W,H,samples,positions}}
  };
  return linked;
}
async function run(){
  const [site,folder,file]=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const {spawn}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
  const session=await allocate(site,{prefs:{resolution:'1080'},context:{serviceWorkers:'block'}});
  const {p,info}=session,d=drive(p);
  try{
    const script=instrument(site);
    await p.route(session.url+'surface.mjs',q=>q.fulfill({body:script,contentType:'text/javascript'}));
    await p.addInitScript(guest,{spawn,exact:true});
    const start=await boot(session,{query:'?modules=raw'});
    await observeGame(p);await hook(p);
    const full=await calibrated(p),spec=JSON.parse(fs.readFileSync(file));
    const links=await p.evaluate(setup,spec);console.log('linked',links.length,Math.round(links.at(-1).elapsed));
    for(const [spot,angles] of [['waterfront',[0,1,2,3,4,11]],['academic',[7,8,9,10,11]],['dense',[0,2,3,4]]]){
      await d.jump(spot);await delay(500);await p.evaluate(v=>scan105.run(...v),[spot,angles]);
      console.log(spot);
    }
    const result=await p.evaluate(()=>scan105.end());
    write(path.join(folder,'scan.json.gz'),{info,start,full,links,...result});
    for(const {tag,label} of spec){
      const rows=result.samples.filter(v=>v.tag===tag&&v.label===label);
      assert(rows.length);
      console.log(tag,label,'delta',rows.reduce((a,r)=>a+r.changed,0),'bad',rows.reduce((a,r)=>a+r.bad,0),'max',Math.max(...rows.map(r=>r.max)));
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
