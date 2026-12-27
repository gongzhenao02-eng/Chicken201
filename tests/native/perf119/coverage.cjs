'use strict';
// Test the actual production depth draws. Read both buffers within the same
// main pass, same matrices, bindings, pose, weather and reflection textures.
// Runs separately from performance trials; GPU readback synchronizes.
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs'),{guest}=require('./visual.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

// Only the diagnostic tab compiles both sets. Switch after the first draw,
// before any input, environment or timing value can change.
async function generalPrograms(){
  const T=await import('three'),{r,world,cam}=inspect104,gl=r.getContext();
  const {general105}=await import('./surface.mjs');
  const sources=new Set([general105(0),general105(9)]),pins=window.unfolded105=[];
  const base=r.renderLists.get(world,0).opaque.find(q=>q.material.uniforms?.pigment26&&!q.material.defines?.SPORTS_WINDOW);
  const vertexShader=base.material.vertexShader;
  await Promise.all(Array.from(sources,async fragmentShader=>{
    const material=new T.RawShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,glslVersion:T.GLSL3,toneMapped:false});
    const pin=new T.Mesh(new T.BufferGeometry(),material);pins.push(pin);
    await r.compileAsync(pin,cam,world);
    const item=r.properties.get(material).currentProgram;
    if(!gl.getProgramParameter(item.program,gl.LINK_STATUS))throw Error('General shader did not link');
    item.getUniforms();
  }));
}

function install({palette,isolate}){
  const {r,world}=inspect104,gl=r.getContext(),marker=world.getObjectByName('Campus coverage');
  if(!marker)throw Error('This platform has no active coverage test');
  if(!r.autoClear)throw Error('Need a fresh main buffer on each render');
  const render=r.render,W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
  const pixels=new Uint8Array(W*H*4),other=new Uint8Array(pixels.length);
  const a=new Uint32Array(pixels.buffer),b=new Uint32Array(other.buffer);
  let next=null,peak=0,bad=0;
  const rows=[],worst={};
  r.render=function(scene,cam){
    if(!next||scene!==world||this.getRenderTarget()||!cam.isPerspectiveCamera||!marker.visible)
      return render.apply(this,arguments);
    const {site,index,done}=next;
    next=null;
    const result=render.apply(this,arguments);
    const calls=r.info.render.calls,tri=r.info.render.triangles;
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    const variants=palette?r.renderLists.get(world,0).opaque.filter(x=>x.material.uniforms?.pigment26&&!x.material.defines?.SPORTS_WINDOW)
      .map(x=>[x.material,x.material.fragmentShader]):null;
    if(palette)window.unfold105=true;else marker.visible=false;
    try{
      render.apply(this,arguments);
      gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,other);
    }finally{marker.visible=true;window.unfold105=false}
    const switched=variants?.filter(([m,s])=>m.fragmentShader!==s).length;
    let n=0,gt12=0,max=0,maxAt=0;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
      let diff=0;
      const k=i*4;
      for(let c=k;c<k+4;c++)diff=Math.max(diff,Math.abs(pixels[c]-other[c]));
      n++;
      if(diff>12)gt12++;
      if(diff>max){max=diff;maxAt=i}
    }
    peak=Math.max(peak,max);bad+=gt12;
    const sources={};
    if(gt12&&isolate){
      const changed=[];
      for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
        const k=i*4;
        if(Math.max(Math.abs(pixels[k]-other[k]),Math.abs(pixels[k+1]-other[k+1]),Math.abs(pixels[k+2]-other[k+2]))>12)
          changed.push([i,b[i],0]);
      }
      // Recover the tag of each changed pixel from six bit-subset draws.
      // Use exact colour matches, flag intermediate values as ambiguous.
      window.unfold105=true;
      try{
        for(let bit=1;bit<=32;bit*=2){
          window.mask105=bit;
          render.apply(this,arguments);
          gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,other);
          for(const q of changed){
            const value=b[q[0]];
            if(value===q[1])q[2]|=bit;
            else if(value!==a[q[0]])q[2]|=64;
          }
        }
      }finally{window.unfold105=false;window.mask105=0}
      for(const [,,k] of changed)sources[k]=(sources[k]||0)+1;
    }
    const row={site,index,n,gt12,max,switched,sources,x:maxAt%W,y:H-1-Math.floor(maxAt/W),
      extra:calls-r.info.render.calls,triangles:tri-r.info.render.triangles,
      matrix:cam.matrixWorld.toArray(),projection:cam.projectionMatrix.toArray()};
    rows.push(row);
    if(n&&(!worst[site]||worst[site].n<n))worst[site]=row;
    done();
    return result;
  };
  window.compare104={
    async run(site,count){
      const {orbit}=game104,yaw=orbit.yaw;
      for(let i=0;i<count;i++){
        orbit.goal=orbit.yaw=yaw+i*Math.PI*2/count;
        orbit.pitch=orbit.tilt=i%6===0?.42:i%7===3?-.15:0;
        await new Promise(done=>{next={site,index:i,done}});
      }
      orbit.pitch=orbit.tilt=0;
      orbit.goal=orbit.yaw=yaw;
      const chunk=rows.slice(-count),depth=chunk.filter(q=>palette?q.switched>0:q.triangles>0);
      return {site,n:chunk.length,depth:depth.length,
        extra:depth.reduce((a,q)=>a+q.extra,0),
        diff:chunk.reduce((a,q)=>a+q.n,0),gt12:chunk.reduce((a,q)=>a+q.gt12,0)};
    },
    end(){r.render=render;return {rows,W,H,peak,bad,worst}}
  };
}
async function main(){
  const [site,out,count='36',resolution='1080',quality='dynamic',mode='depth']=process.argv.slice(2);
  const isolate=mode==='isolate',palette=mode==='palette'||isolate;
  fs.mkdirSync(out,{recursive:true});
  const {spawn}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
  const s=await allocate(site,{prefs:{quality,resolution},context:palette?{serviceWorkers:'block'}:{}}),{p,info}=s,d=drive(p);
  try{
    if(palette){
      const file=fs.readFileSync(path.join(site,'native/surface.mjs'),'utf8');
      const low=quality==='low';
      const line=low?'function programFor(kind){':'if(enhanced)return calibratedByKind?.get(kind)||calibratedShader(kind);';
      assert.equal(file.split(line).length,2,'Inspect shader selection before testing');
      const body=low?
        file.replace(line,line+'if(lightReady&&window.unfold105&&(!window.mask105||(kind&window.mask105)))return mobileShader;')
          +'\nexport function general105(){return mobileShader;}':file.replace(line,'if(enhanced&&window.unfold105&&(!window.mask105||(kind&window.mask105)))return calibratedShader(kind);'+line)
        +'\nexport {calibratedShader as general105};';
      await p.route(s.url+'surface.mjs',q=>q.fulfill({body,contentType:'text/javascript'}));
    }
    await p.addInitScript(guest,{spawn,exact:true});
    const start=await boot(s,{query:palette?'?modules=raw':''});
    await observeGame(p);await hook(p);await delay(3400);
    if(quality==='high'&&!palette)await require('./scene.cjs').calibrated(p);
    if(process.env.DKU_BROAD==='1')await p.evaluate(()=>{
      const marker=inspect104.world.getObjectByName('Campus coverage');
      for(let i=0;i<30;i++)marker.userData.sample(.025);
      stillClock119.hold=true;
    });
    if(palette){
      if(quality==='low')await p.waitForFunction(()=>{
        const {r,world}=inspect104;
        return r.renderLists.get(world,0).opaque.some(({material:m})=>m.uniforms?.pigment26&&!m.defines?.SPORTS_WINDOW&&
          m.fragmentShader.includes('pathFinish(result,coord26,profile36.x)'));
      },null,{timeout:160000,polling:200});
      else await require('./scene.cjs').calibrated(p);
      await p.evaluate(generalPrograms);
    }
    await p.evaluate(install,{palette,isolate});
    const summary=[];
    for(const key of ['gate','plaza','bridge','waterfront','brook-walk','academic','library','dense',
      'north-stop','food-pickup-locker','sw-turn','pitch-ramp','pond','night','rain']){
      if(key==='night')await d.climate('night','clear','winter');
      else if(key==='rain')await d.climate('noon','downpour','spring');
      else await d.jump(key);
      if(key==='night')await d.jump('academic');
      if(key==='rain')await d.jump('bridge');
      await delay(350);
      const row=await p.evaluate(async ([spot,n])=>{
        let id;
        try{
          return await Promise.race([compare104.run(spot,n),new Promise((_,fail)=>{
            id=setTimeout(()=>fail(Error('No main pass at '+spot)),90000);
          })]);
        }finally{clearTimeout(id)}
      },[key,+count]);
      summary.push(row);
      console.log(key,row.n,row.depth,row.extra,row.diff,row.gt12);
    }
    const data=await p.evaluate(()=>compare104.end());
    write(path.join(out,'coverage.json.gz'),{info,start,summary,...data});
    console.log('changed',data.bad,'peak',data.peak,'worst',Object.keys(data.worst));
    assert(data.rows.length===+count*summary.length&&data.rows.some(row=>palette?row.switched>0:row.triangles>0));
    if(palette){
      assert(data.rows.every(q=>q.triangles===0&&q.extra===0),'Geometry or order changed');
      console.log('Changed program on '+data.rows.reduce((a,q)=>a+q.switched,0)+' draws');
    }
    if(isolate){
      const folded={};
      for(const row of data.rows)for(const [key,n] of Object.entries(row.sources))folded[key]=(folded[key]||0)+n;
      console.log('Changed pixels by tag',JSON.stringify(folded));
    }
    assert(!info.crashes.length&&!info.errors.length&&(isolate||data.bad===0));
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await s.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
