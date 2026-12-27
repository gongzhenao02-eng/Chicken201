'use strict';
// Standalone pass-by-pass GPU survey. Never run concurrently with ?profile=1.
// Non-blocking timer queries only. Missing/disjoint samples remain null.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');

function survey(){
  if(window.DKUProfile94)throw Error('profile94 is already using the GPU timer');
  const {r,world}=inspect104,gl=r.getContext(),render=r.render;
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const pool=[],pending=[];
  const state=window.passes104={available:!!ext,disjoint:0,skipped:0,rows:[],label:'load'};
  let frame=0,inside=false;
  if(ext)for(let i=0;i<48;i++){
    const q=gl.createQuery();if(q)pool.push(q);
  }
  function poll(){
    if(!ext||!pending.length)return;
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
      state.disjoint+=pending.length;
      for(const {query} of pending)gl.deleteQuery(query);
      pending.length=0;
      while(pool.length<48){
        const q=gl.createQuery();if(!q)break;
        pool.push(q);
      }
      return;
    }
    while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
      const {query,item}=pending.shift();
      item.gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)*1e-6;
      pool.push(query);
    }
  }
  r.render=function(scene,camera){
    if(inside)return render.call(this,scene,camera);
    const target=r.getRenderTarget(),main=!target&&scene===world,s=game104.s;
    const pass=main?'main':target?(s.ab?.active()?'floor':'water'):'other';
    if(main&&frame%4===0)poll();
    const item={frame,label:state.label,pass,scene:s.scene,at:performance.now(),gpu:null,
      w:target?.width||r.domElement.width,h:target?.height||r.domElement.height};
    const query=pool.pop();
    if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    else if(ext)state.skipped++;
    inside=true;
    const start=performance.now();
    try{return render.call(this,scene,camera)}
    finally{
      item.cpu=performance.now()-start;
      if(query){
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        pending.push({query,item});
      }
      inside=false;
      item.calls=r.info.render.calls;item.triangles=r.info.render.triangles;
      state.rows.push(item);if(main)frame++;
    }
  };
  state.stop=()=>{
    r.render=render;poll();
    state.pending=pending.length;
    for(const q of pool)gl.deleteQuery(q);
    for(const {query} of pending)gl.deleteQuery(query);
    delete state.stop;
  };
}
async function main(){
  const [site,folder,rounds='3',resolution='1080']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  for(let i=1;i<=Number(rounds);i++){
    const session=await allocate(site,{prefs:{resolution}});
    const {p,info}=session,d=drive(p);
    try{
      const start=await boot(session,{query:''});await observeGame(p);await hook(p);
      await d.sleep(2700);await p.evaluate(survey);
      const span=async(label,work)=>{
        await d.sleep(350);
        const before=await d.check(label);
        await p.evaluate(n=>passes104.label=n,label);
        await work();
        await p.evaluate(()=>passes104.label='change');
        const after=await d.check(label);
        assert(before.scene===after.scene&&!after.paused);
      };
      await d.jump('waterfront');
      await span('still-water',()=>d.sleep(4700));
      await span('turn-water',()=>d.turn(5600,2));
      await d.climate('noon','downpour','spring');
      await span('storm',()=>d.turn(4500,2));
      await d.climate('neutral','clear','autumn');
      await d.jump('bridge');await span('bridge',()=>d.turn(4600,2));
      await d.jump('academic');await span('street',()=>d.turn(4600,2));
      await d.visitAB();await span('still-atrium',()=>d.sleep(4100));
      await span('turn-atrium',()=>d.turn(5400,2));
      await d.floor(1);await span('upper-floor',()=>d.turn(4200,2));
      await d.reset();await delay(800);
      const data=await p.evaluate(()=>{passes104.stop();return passes104});
      write(path.join(folder,'passes-'+i+'.json.gz'),{info,start,...data});
      const passes={};
      for(const r of data.rows)passes[r.pass]=(passes[r.pass]||0)+1;
      console.log(i,passes,'timer',data.available,'disjoint',data.disjoint,'pending',data.pending,'skipped',data.skipped);
      assert(passes.main&&passes.floor&&passes.water&&!info.errors.length&&!info.crashes.length);
    }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
    finally{await session.close()}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
