'use strict';
// Offline shader diagnostics. No game, clear, draw or WebGL readback in the
// timed section. KHR wall time includes competing compiles in the same batch.
const {allocate,write}=require('./session.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url');
async function sources(site){
  const url=f=>pathToFileURL(path.resolve(site,f)).href;
  const src=url('native/surface.mjs'),hook=registerHooks({
    resolve(id,ctx,next){return next(id==='three'?url('vendor/three.module.js'):id,ctx)},
    load(id,ctx,next){
      if(id!==src)return next(id,ctx);
      const q=next(id,ctx);
      return {...q,source:q.source+'\nexport {vertexShader,firstShader,mobileShader,calibratedShader};'};
    }
  });
  try{
    const {vertexShader,firstShader,mobileShader,calibratedShader}=await import(src);
    const {palettePrograms,specialise}=await import(url('native/palette105.mjs'));
    const {finishes}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
    const distant=[...new Set(finishes.map(row=>row[1]))];
    const variants={arrival:firstShader,low:mobileShader};
    const families=palettePrograms(calibratedShader,finishes);
    if(families)for(const k of [1,0,5,9,38,28])variants['base'+k]=families.get(k);
    const laneBody=String.raw`
    vec3 v=vec3(0.);
    float a=.53;
    vec2 q=p+vec2(19.17,-7.31),r=p+vec2(-11.41,23.53);
    mat2 turn=mat2(vec2(1.67,1.21),vec2(-1.21,1.67));
    for(int i=0;i<DKU_DETAIL_OCTAVES;i++){
        v+=a*vec3(noise56(p),noise56(q),noise56(r));
        p=turn*p+vec2(7.13,3.71);
        q=turn*q+vec2(7.13,3.71);
        r=turn*r+vec2(7.13,3.71);
        a*=.47;
    }
    return v/.995;`;
    const combine=code=>code.replace(/(vec3 field56\(vec2 p\)\s*\{)[^}]+/,'$1'+laneBody+'\n');
    const tags=Array.from({length:63},(_,k)=>k);
    const sets=[[1,3,11,23,42],[24,26,28]];
    sets.push(tags.filter(t=>!sets.some(g=>g.includes(t))));
    for(const [i,set] of sets.entries())variants['lite'+i]=specialise(mobileShader,set,distant);
    const other=(...groups)=>tags.filter(t=>!groups.some(g=>g.includes(t)));
    const flags=[1,3,4,11,13,16,23,42,60,61],courts=[24,26,28,31,62],mixed=[38,54];
    const excluded=other(flags,courts,mixed);
    for(const [i,bucket] of [flags,courts,mixed,excluded,[...flags,...excluded],[...courts,...excluded],
      [1,24,28],[38,54,9,22,44,55],[...flags,24,28,62],other(flags,courts)].entries()){
      variants['split'+i]=specialise(mobileShader,bucket,distant);
    }
    for(const [k,q] of Object.entries(variants)){
      variants[k+'-rgb']=combine(q);
      // Contribution tests only. Mark deliberate omissions explicitly.
      variants[k+'-omitField']=q.replace(/(vec3 field56\(vec2 p\)\s*\{)[^}]+/,'$1return vec3(.5);');
      variants[k+'-omitNight']=q.replaceAll('starry93>.5','false');
      variants[k+'-omitPaving']=q.replace(/\b(surveyedFlags|courtPaving|entryPaving|northPaving)\(dye,[^;]+;/g,';');
    }
    return {vertexShader,variants};
  }finally{hook.deregister()}
}
async function run(){
  const [site,folder,keys='low,low-rgb,low-omitField,low-omitNight',seconds='220']=process.argv.slice(2);
  const {vertexShader,variants}=await sources(site);
  const list=keys.split(',').map(key=>({key,src:variants[key]}));
  assert(list.every(q=>q.src)&&new Set(list.map(q=>q.src)).size===list.length);
  const s=await allocate(site),{p}=s;
  fs.mkdirSync(folder,{recursive:true});
  try{
    await p.exposeFunction('compiled105',row=>console.log(row.key,row.bytes,Math.round(row.ms),row.ok,row.log));
    const output=await p.evaluate(async({vs,list,timeout})=>{
      const gl=document.createElement('canvas').getContext('webgl2');
      const ext=gl.getExtension('KHR_parallel_shader_compile'),gpu=gl.getExtension('WEBGL_debug_renderer_info');
      const renderer=gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL);
      if(!ext||/swiftshader/i.test(renderer))throw Error('A hardware KHR context is required');
      const t=performance.now(),rows=[],pending=[];
      for(const {key,src} of list){
        const program=gl.createProgram(),shaders=[];
        for(const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,src]]){
          const obj=gl.createShader(kind);shaders.push(obj);
          gl.shaderSource(obj,'#version 300 es\n#define SHADER_TYPE RawShaderMaterial\n#define SHADER_NAME \n'+code);
          gl.compileShader(obj);gl.attachShader(program,obj);
        }
        gl.linkProgram(program);pending.push({key,program,shaders,bytes:src.length});
      }
      gl.flush();
      while(pending.length&&!gl.isContextLost()&&performance.now()-t<timeout){
        await new Promise(resolve=>setTimeout(resolve,18));
        for(let i=pending.length-1;i>=0;i--){
          const {key,program,shaders,bytes}=pending[i];
          if(!gl.getProgramParameter(program,ext.COMPLETION_STATUS_KHR))continue;
          const ok=gl.getProgramParameter(program,gl.LINK_STATUS),ms=performance.now()-t;
          const log=ok?'':[gl.getProgramInfoLog(program),...shaders.map(o=>gl.getShaderInfoLog(o))].join('|').slice(0,500);
          const row={key,bytes,ms,ok,log};rows.push(row);
          gl.deleteProgram(program);for(const o of shaders)gl.deleteShader(o);
          pending.splice(i,1);await compiled105(row);
        }
      }
      return {renderer,rows,pending:pending.map(o=>o.key),lost:gl.isContextLost(),error:gl.getError()};
    },{vs:vertexShader,list,timeout:1000*Number(seconds)});
    write(path.join(folder,'link.json'),{...output,keys,info:s.info});
    assert(!output.error&&!output.lost&&!output.pending.length&&output.rows.every(o=>o.ok));
  }finally{await s.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
module.exports={sources};
