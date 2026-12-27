'use strict';
// In-memory attribution test on a dedicated browser instance. Preserve object,
// material IDs, sampling, UVs and vertex data. Warm variants before timing.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function install(){
  const {world,r}=inspect104,rows=new Map(),list=[];
  world.traverse(o=>{
    const m=o.material;
    if(!m?.uniforms?.family41||!m.fragmentShader.includes('spray57(branchUV,family41)'))return;
    if(!rows.has(m))rows.set(m,{fs:m.fragmentShader,vs:m.vertexShader,
      family:m.uniforms.family41.value,uv:false,count:0,names:[],leaf:!!m.defines?.DKU_LEAF_CARDS});
    const row=rows.get(m);
    const uv=o.geometry.attributes.uv;
    if(uv)for(let i=0;i<uv.count;i++)if(uv.getX(i)>.0001){row.uv=true;break}
    row.count++;row.names.push(o.name);
    list.push({o,order:o.renderOrder,m});
  });
  window.toggleGrove104=mode=>{
    for(const [m,src] of rows){
      let {fs,vs,leaf,uv,family}=src;
      const parts=mode.split('+');
      if(parts.includes('day')){
        const uniform='uniform float family41,starry93;',literal='uniform float family41;const float starry93=0.;';
        fs=fs.replace(uniform,literal).replace('if(glint93.x>.001)','if(false)');
        vs=vs.replace(uniform,literal);
      }
      // Attribution probes only. Those marked OMIT cannot be shipped.
      if(parts.includes('OMITnoise'))fs=fs.replace('noise56(fibres.xy*21.3)','0.5');
      if(parts.includes('OMITspray'))fs=fs.replace('spray57(branchUV,family41)','1.');
      if(parts.includes('OMITleaf'))fs=fs.replace('if(branchUV.x>63.)','if(false)').replaceAll('branchUV.x>.004','false');
      if(parts.includes('OMITshadow'))vs=vs.replace('if(botanical>.5&&slope92.w>.01&&eye.z> -235.)','if(false)');
      if(!uv&&parts.includes('solid'))fs=fs.replaceAll('branchUV.x>.004','false');
      if(leaf&&parts.includes('species'))
        fs=fs.replace('spray57(branchUV,family41)','spray57(branchUV,'+family+'.)');
      if(parts.includes('leafDay')&&leaf){
        const uniform='uniform float family41,starry93;',literal='uniform float family41;const float starry93=0.;';
        fs=fs.replace(uniform,literal).replace('if(glint93.x>.001)','if(false)');
        vs=vs.replace(uniform,literal);
      }
      if(parts.includes('family')||parts.includes('leafType')&&leaf){
        fs=fs.replace('uniform float family41;const float starry93','const float family41='+family+'.;const float starry93');
        vs=vs.replace('uniform float family41;const float starry93','const float family41='+family+'.;const float starry93');
        fs=fs.replace('uniform float family41,starry93;', 'uniform float starry93;const float family41='+family+'.;');
        vs=vs.replace('uniform float family41,starry93;', 'uniform float starry93;const float family41='+family+'.;');
      }
      if(parts.includes('cone')&&leaf){
        const needle=family===1||family===6;
        fs=fs.replace('if(family==1. || family==6.){','if('+needle+'){');
      }
      if(m.vertexShader!==vs||m.fragmentShader!==fs){
        m.vertexShader=vs;m.fragmentShader=fs;m.needsUpdate=true;
      }
    }
    for(const {o,order,m} of list){
      const row=rows.get(m);
      // Reordering opaque draws can change ties. No variant is accepted
      // without separate matched-image regression.
      o.renderOrder=mode.includes('last')&&row.leaf?order+1:order;
      if(mode.includes('near')&&row.leaf)
        o.renderOrder=order+(o.name.startsWith('canopy')?1:o.name.startsWith('distant')?2:3);
    }
    return r.info.programs.length;
  };
  return [...rows.values()].map(({family,uv,leaf,count,names})=>({family,uv,leaf,count,names:names.slice(0,6)}));
}
async function main(){
  const [site,folder,resolution='1080',variants='original,solid,cone,species,family,last,near']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,{prefs:{resolution}}),{p,info}=session,d=drive(p);
  const modes=variants.split(',');
  try{
    const init=await boot(session);await observeGame(p);await hook(p);await delay(2600);
    if(process.env.DKU_MATCH==='1')await require('./scene.cjs').calibrated(p);
    const shaders=await p.evaluate(install);
    console.log('shaders',shaders.length,'leaf',shaders.filter(q=>q.leaf).length,'noUV',shaders.filter(q=>!q.uv).length);
    assert(shaders.some(q=>q.leaf));
    const set=q=>p.evaluate(m=>toggleGrove104(m),q);
    const points=(process.env.TREE_ROUTE||'pitch-ramp,brook-walk,forest,waterfront,academic').split(',');
    const programs=[];
    for(const spot of points){
      await d.jump(spot);
      for(const m of modes){
        programs.push([spot,m,await set(m)]);await d.raf(7);
      }
      for(const order of [modes,[...modes].reverse()]){
        for(const m of order){
          await set(m);await d.raf(8);
          const tag=spot==='pitch-ramp'?'sports':spot==='brook-walk'?'brook':'tour';
          await d.sample(spot+'-'+m,tag,()=>d.sleep(+process.env.TREE_DWELL||790));
        }
      }
      console.log(spot,'programs',await set('original'));
    }
    await d.mark('end');await delay(140);
    const data=await snapshot(p);
    write(path.join(folder,'grove.json.gz'),{info,start:init,shaders,programs,...data});
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
