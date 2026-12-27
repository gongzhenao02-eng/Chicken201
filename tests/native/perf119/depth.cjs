'use strict';
// Diagnostic experiment, never part of the shipped renderer or FPS tables.
// Keep the same frozen visual fixture while comparing GPU queries. Count
// every depth draw. Compare actual RGBA results at the end of each draw.
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs'),{guest}=require('./visual.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

async function probes(){
  const {r,world}=inspect104,T=await import('three'),gl=r.getContext();
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext||window.DKUProfile94)throw Error('GPU query unavailable');
  const spare=[],pending=[],rows=[];
  let missed=0,inside=false,primed=false,site='',mode='',measure=false;
  const render=r.render,direct=r.renderBufferDirect;
  const init=async()=>{
    for(let i=0;i<60;i++)spare.push(gl.createQuery());
    const {opaque}=r.renderLists.get(world,0);
    const base=opaque.find(v=>v.material.uniforms?.profile26).material;
    const fs=base.fragmentShader;
    const pos=fs.lastIndexOf('void main('),end=fs.indexOf('vec3 dye=',pos);
    if(pos<0||end===-1)throw Error('unsupported');
    // Keep every original ground opening, plus a conservative guard around
    // the entire cutaway. Do not draw the fine perforated sheet.
    const fragmentShader=fs.slice(0,end)
      .replace(/bool source104\(float id\)\{[^}]+\}/,'bool source104(float id){return profile26.x==id;}')+
      'if(campus_eye26.w>0.&&coord26.y>.132&&sight26.z>-.04){'+
      'vec2 l=sight26.xy*vec2(1.,.875);if(dot(l,l)<=1.01*campus_eye26.w*campus_eye26.w)discard;}'+
      'surfaceColor=vec4(0.);}';
    const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,colorWrite:false,depthWrite:true,depthTest:true,
      side:T.DoubleSide,vertexShader:base.vertexShader,fragmentShader,uniforms:{
        profile26:{value:new T.Vector4()},instanced26:{value:false},campus_eye26:base.uniforms.campus_eye26,
        shore26:base.uniforms.shore26
      }});
    material.defaultAttributeValues.detailUv26=[0,0];
    const proxy=new T.Mesh(new T.BufferGeometry(),material);
    await r.compileAsync(proxy,inspect104.cam,world);
    return material;
  };
  const m=await init();
  function poll(){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error('GPU disjoint');
    while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
      const {query,row}=pending.shift();
      row.gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)*1e-6;spare.push(query);
    }
  }
  const center=new T.Vector3();
  function covers(camera,o,g,min){
    if(!g.boundingSphere)g.computeBoundingSphere();
    const b=g.boundingSphere;
    if(!b)return true;
    center.copy(b.center);
    if(o.isInstancedMesh){
      if(o.count!==1||!o.userData.slots?.[0])return false;
      center.applyMatrix4(o.userData.slots[0]);
    }
    center.applyMatrix4(o.matrixWorld);
    return center.distanceToSquared(camera.position)*min*min<b.radius*b.radius;
  }
  function prepass(camera){
    const {opaque}=r.renderLists.get(world,0);
    for(const item of opaque){
      const {object:o,material:src,geometry:g,group}=item;
      const tag=src.uniforms?.profile26?.value;
      if(!tag||!src.depthWrite||!src.depthTest||src.transparent||src.side!==T.DoubleSide||
        src.defines?.SPORTS_WINDOW||tag.x===29||tag.x===22||src.polygonOffset)continue;
      const k=tag.x;
      const wall=k===24||k===38||k===59;
      const land=k===0||k===1||k===11;
      if(mode==='walls'&&!wall||mode==='land'&&!land||mode==='both'&&!wall&&!land)continue;
      if(mode==='light'&&!(k===1||wall&&covers(camera,o,g,.3)))continue;
      if(mode==='large'&&!(k===1||wall&&covers(camera,o,g,.55)))continue;
      if(mode==='opaque'&&!(k===1||wall&&covers(camera,o,g,.2)||land&&k===11))continue;
      if(mode==='close'&&!(wall&&covers(camera,o,g,.3)))continue;
      if(mode==='civic'&&!(k===1||wall&&covers(camera,o,g,.15)))continue;
      if(mode==='near'&&!(k===1||covers(camera,o,g,.31)))continue;
      if(mode==='soil'&&k!==1)continue;
      if(mode==='prime'&&!(land||wall&&covers(camera,o,g,.3)))continue;
      m.uniforms.profile26.value.copy(tag);m.uniforms.instanced26.value=!!o.isInstancedMesh;
      m.uniformsNeedUpdate=true;
      direct.call(r,camera,world,g,m,o,group);
    }
  }
  const rank=k=>k===1||k===0||k===11?2:k===24||k===38||k===59?0:1;
  const order=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
    (mode==='front'?a.z-b.z:rank(a.material.uniforms?.profile26?.value.x)-rank(b.material.uniforms?.profile26?.value.x))||
    a.material.id-b.material.id||a.z-b.z||a.id-b.id;
  const depth=()=>mode&&mode!=='base'&&mode!=='front'&&mode!=='layers';
  r.renderBufferDirect=function(camera){
    if(inside&&!primed&&depth()){primed=true;prepass(camera)}
    return direct.apply(this,arguments);
  };
  let read=null;
  r.render=function(scene){
    if(scene!==world||r.getRenderTarget()||!mode)return render.apply(this,arguments);
    poll();
    if(mode==='front'||mode==='layers')r.setOpaqueSort(order);
    primed=false;inside=true;
    const query=measure?spare.pop():null;
    if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    else if(measure)missed++;
    const t=performance.now();
    try{return render.apply(this,arguments)}
    finally{
      const cpu=performance.now()-t;
      if(query){
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        const row={site,mode,cpu,gpu:null,calls:r.info.render.calls,triangles:r.info.render.triangles};
        rows.push(row);pending.push({query,row});
      }
      inside=false;
      if(mode==='front'||mode==='layers')r.setOpaqueSort(null);
      if(read){
        const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        read(pixels);read=null;
      }
    }
  };
  let reference;
  const af=n=>new Promise(done=>{function step(){if(--n>0)requestAnimationFrame(step);else done()}requestAnimationFrame(step)});
  window.depth104={
    async bench(spot,key,n){
      site=spot;mode=key;
      await af(8);measure=true;await af(n);measure=false;
      const px=await new Promise(resolve=>{read=resolve});
      if(key==='base'||!reference)reference=px;
      let count=0,peak=0,sum=0;
      for(let i=0;i<px.length;i+=4){
        let d=0;
        for(let c=0;c<4;c++)d=Math.max(d,Math.abs(px[i+c]-reference[i+c]));
        peak=Math.max(peak,d);sum+=d;count+=d>12;
      }
      const sample=rows.filter(q=>q.mode===mode&&q.site===site&&q.gpu!==null);
      const median=q=>sample.map(x=>x[q]).sort((a,b)=>a-b)[sample.length>>1];
      mode='';
      return {spot,key,count,peak,mae:sum/(px.length/4),gpu:median('gpu'),cpu:median('cpu'),calls:median('calls'),triangles:median('triangles')};
    },
    finish(){
      poll();r.render=render;r.renderBufferDirect=direct;
      m.dispose();
      for(const q of spare)gl.deleteQuery(q);
      for(const {query} of pending)gl.deleteQuery(query);
      return {rows,missed,pending:pending.length};
    }
  };
}

async function main(){
  const [site,folder,resolution='1080',mode='all']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const {spawn}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
  const session=await allocate(site,{prefs:{resolution}});
  const {p,info}=session,d=drive(p),summary=[];
  try{
    await p.addInitScript(guest,{spawn,exact:true});
    const start=await boot(session,{query:''});await observeGame(p);await hook(p);await delay(3100);
    await p.evaluate(probes);
    const methods=mode==='all'?['base','front','layers','land','walls','both','all']:mode.split(',');
    for(const key of ['gate','academic','library','bridge','waterfront','plaza','pitch-ramp','brook-walk']){
      await d.jump(key);await delay(750);
      for(const method of methods){
        const v=await p.evaluate(([s,m])=>depth104.bench(s,m,52),[key,method]);
        summary.push(v);
        console.log(key,method,'CPU',v.cpu?.toFixed(2),'GPU',v.gpu?.toFixed(2),'calls',v.calls,'diff',v.count,'peak',v.peak);
      }
    }
    await delay(300);
    const result=await p.evaluate(()=>depth104.finish());
    write(path.join(folder,'ablation.json.gz'),{info,start,summary,...result});
    assert(!info.errors.length&&!info.crashes.length&&result.missed===0);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
