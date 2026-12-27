'use strict';
// Temporary shader substitutions for attribution only. Each case uses a
// throwaway tab. None is a quality preset or an accepted performance run.
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs'),{guest}=require('./visual.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function prepare(){
  const {r,world}=inspect104,gl=r.getContext();
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext||window.DKUProfile94)throw Error('Need a free GPU query');
  const edits={
    base:{}, flat:{finish26:'return dye;'},
    plain:{field56:'return vec3(.5);'},
    fixed:{noise56:'return .5;'},
    shade:{shade28:'return 0.;',runner28:'return 0.;'},
    finish:{material36:'return rgb;'},
    pave:{surveyedFlags:'',courtPaving:'',entryPaving:'',northPaving:'',boardWear:'return c;',pathFinish:'return c;'},
    grain:{stone41:'return albedo;'},
    simple:{main:'surfaceColor=vec4(pigment26,1.);'},
  };
  const variants=new Map(),originals=new Map();
  function replace(src,name,body){
    const pat=new RegExp('\\b(?:void|vec[234]|float)\\s+'+name+'\\s*\\([^;{}]*\\)\\s*\\{');
    const match=pat.exec(src);
    if(!match){
      if(name==='main')throw Error('Could not locate main');
      return src;
    }
    let b=match.index+match[0].length,i=b,d=1;
    while(d&&i<src.length){
      const c=src[i++];
      if(c==='{')d++;
      if(c==='}')d--;
    }
    if(d)throw Error('invalid edit '+name);
    return src.slice(0,b)+body+src.slice(i-1);
  }
  function variant(src,mode){
    if(!variants.has(src)){
      const table={};
      for(const [key,changes] of Object.entries(edits)){
        let text=src;
        for(const [f,body] of Object.entries(changes))text=replace(text,f,body);
        table[key]=text;
      }
      variants.set(src,table);
    }
    return variants.get(src)[mode];
  }
  const queries=Array.from({length:64},()=>gl.createQuery()),pending=[],rows=[];
  const original=r.render;
  let site='',mode='base',active=false,count=0;
  function poll(){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error('GPU disjoint');
    while(pending.length&&gl.getQueryParameter(pending[0].q,gl.QUERY_RESULT_AVAILABLE)){
      const {q,row}=pending.shift();
      row.gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6;queries.push(q);
    }
  }
  function swap(k){
    const {opaque}=r.renderLists.get(world,0);
    count=0;
    for(const {material:m} of opaque){
      if(!m.uniforms?.pigment26||m.defines.SPORTS_WINDOW||!m.colorWrite)continue;
      count++;
      if(!originals.has(m))originals.set(m,m.fragmentShader);
    }
    if(!count)throw Error('No surfaces found');
    for(const [m,src] of originals){
      const dst=variant(src,k);
      if(dst!==m.fragmentShader){m.fragmentShader=dst;m.needsUpdate=true;}
    }
    mode=k;
  }
  r.render=function(scene){
    if(scene!==world||r.getRenderTarget())return original.apply(this,arguments);
    poll();
    if(!active)return original.apply(this,arguments);
    const q=queries.pop();
    if(!q)throw Error('Too many queries pending');
    gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
    const from=performance.now();
    try{return original.apply(this,arguments)}
    finally{
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      const row={site,mode,gpu:null,ms:performance.now()-from,count,tri:r.info.render.triangles,calls:r.info.render.calls};
      rows.push(row);pending.push({q,row});
    }
  };
  const frames=n=>new Promise(done=>{
    function step(){if(--n>0)requestAnimationFrame(step);else done()}
    requestAnimationFrame(step);
  });
  window.cost104={
    async check(label,k,n){
      site=label;swap(k);
      await frames(8);active=true;await frames(n);active=false;
      await frames(7);poll();
      const values=rows.filter(q=>q.site===label&&q.mode===k&&q.gpu>0).map(q=>q.gpu).sort((a,b)=>a-b);
      if(values.length<n-3)throw Error('Short sample');
      return {label,k,median:values[values.length>>1],n:values.length,materials:originals.size,families:variants.size};
    },
    end(){
      swap('base');r.render=original;
      poll();
      for(const q of queries)gl.deleteQuery(q);
      for(const {q} of pending)gl.deleteQuery(q);
      return rows;
    }
  };
}
async function main(){
  const [site,out,resolution='1080',modes='base,plain,fixed,shade,finish,pave,grain,flat,simple,base']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const s=await allocate(site,{prefs:{resolution}}),{p,info}=s,d=drive(p);
  try{
    const {spawn}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
    await p.addInitScript(guest,{spawn,exact:true});
    const start=await boot(s,{query:''});await observeGame(p);await hook(p);await delay(4600);
    await p.evaluate(prepare);
    const summary=[];
    for(const key of ['gate','sprint','plaza','bridge','waterfront','brook-walk','academic']){
      await d.jump(key,key==='sprint'?[166.1,222,0]:null);
      await delay(720);
      for(const mode of modes.split(',')){
        const result=await p.evaluate(([label,k])=>cost104.check(label,k,30),[key,mode]);
        summary.push(result);
        console.log(key,mode,result.median.toFixed(2),result.n,result.materials,result.families);
      }
    }
    const rows=await p.evaluate(()=>cost104.end());
    write(path.join(out,'cost.json.gz'),{info,start,summary,rows});
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await s.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
