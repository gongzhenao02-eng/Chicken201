'use strict';
// Opt-in isolated program comparison. Never used to collect gameplay results.
// A specification is an array of {tags:number[], shader:string}. Every program
// must link, and stays referenced until the temporary browser is closed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function instrument(site){
  const source=fs.readFileSync(path.join(site,'native/surface.mjs'),'utf8');
  const line='if(enhanced)return calibratedShader(kind);';
  assert.equal(source.split(line).length,2);
  return source.replace(line,'if(enhanced)return window.useVariants105&&window.variants105?.get(kind)||calibratedShader(kind);');
}
async function link(spec){
  const T=await import('three');
  const {r,world}=inspect104,gl=r.getContext();
  const active=r.renderLists.get(world,0).opaque.find(row=>row.material.uniforms?.pigment26&&!row.material.defines?.SPORTS_WINDOW);
  if(!active)throw Error('Expected surface');
  const vertexShader=active.material.vertexShader,camera=new T.PerspectiveCamera();
  const pins=window.pins105=[];
  window.variants105=new Map();
  const t=performance.now();
  return await Promise.all(spec.map(async({tags,shader})=>{
    const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,vertexShader,fragmentShader:shader});
    const mesh=new T.Mesh(new T.BufferGeometry(),material);
    pins.push(mesh);
    await r.compileAsync(mesh,camera,world);
    const elapsed=performance.now()-t;
    const linked=r.properties.get(material).currentProgram;
    if(!linked?.program||!gl.getProgramParameter(linked.program,gl.LINK_STATUS))
      throw Error('Shader link failed '+tags+' '+gl.getProgramInfoLog(linked?.program));
    linked.getUniforms();
    for(const k of tags){
      if(variants105.has(k))throw Error('Repeated tag '+k);
      variants105.set(k,shader);
    }
    return {tags,len:shader.length,ms:elapsed};
  }));
}
module.exports={instrument,link};
