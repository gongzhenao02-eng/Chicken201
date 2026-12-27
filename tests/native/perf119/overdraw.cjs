'use strict';
// Isolate the production depth prepass from other changes. Keep the same
// scene, materials and camera. Alternate consecutive blocks in ABBA order.
// This fixed-camera diagnostic is never mixed into real gameplay timings.
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook,calibrated}=require('./scene.cjs'),{guest}=require('./visual.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function install({choice,programs}){
  const {r,world}=inspect104,gl=r.getContext(),marker=world.getObjectByName('Campus coverage');
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext||!marker||window.DKUProfile94)throw Error('Need the production marker and a free WebGL timer');
  const spare=Array.from({length:48},()=>gl.createQuery()),pending=[],rows=[];
  let dropped=0,active=null,key='',count=0,mode=false,block=0;
  const render=r.render;
  function poll(){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error('Timer disjoint');
    while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
      const {query,row}=pending.shift();
      row.gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)*1e-6;
      spare.push(query);
    }
  }
  r.render=function(scene,cam){
    if(scene!==world||r.getRenderTarget())return render.apply(this,arguments);
    poll();
    if(!active)return render.apply(this,arguments);
    if(!marker.visible)throw Error('Depth path unavailable');
    const take=count>=2&&block>=0;
    const query=take?spare.pop():null;
    if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    else if(take)dropped++;
    if(programs)window.useVariants105=!!mode;
    else{
      marker.visible=!!mode;
      if(choice)marker.testId=mode;
    }
    const t=performance.now();
    try{return render.apply(this,arguments)}
    finally{
      const cpu=performance.now()-t;
      marker.visible=true;
      if(query){
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        const row={t,block,key,mode,cpu,calls:r.info.render.calls,triangles:r.info.render.triangles,
          gpu:null,yaw:game104.orbit.yaw,view:cam.matrixWorld.elements.slice(),quality:game104.s.prefs.quality};
        pending.push({query,row});rows.push(row);
      }
      if(++count>=active.n+2){
        const {done}=active;active=null;done();
      }
    }
  };
  window.overdraw105={
    async measure(spot,angles,n){
      const {orbit}=game104;
      const yaw=orbit.yaw;
      for(let q=0;q<angles;q++){
        key=spot+'/'+q;
        orbit.goal=orbit.yaw=yaw+2*Math.PI*q/angles;
        const fwd=choice?[...choice.slice(q%choice.length),...choice.slice(0,q%choice.length)]:null;
        const plan=choice?fwd.concat([...fwd].reverse()):null;
        for(block=-1;block<(plan?.length||4);block++){
          mode=choice?(block<0?1:plan[block]):block<0||((block===0||block===3)===!!(q%2));
          count=0;
          await new Promise(done=>{active={done,n:block<0?4:n}});
        }
      }
      orbit.goal=orbit.yaw=yaw;
    },
    async end(){
      for(let i=0;i<100&&pending.length;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
      poll();r.render=render;
      for(const q of spare)gl.deleteQuery(q);
      for(const {query} of pending)gl.deleteQuery(query);
      return {rows,dropped,pending:pending.length,visibility:bench104.visibility,plainDepth:window.plainDepth105};
    }
  };
}
async function main(){
  const [site,folder,angles='8',samples='7',resolution='1080',test='']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const {spawn}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
  const programs=test.endsWith('.json');
  const choice=programs?[0,1]:test?test.split(',').map(Number):null;
  const entry=process.env.DKU_SURFACE_PHASE==='entry',quality=process.env.DKU_PRESET||'dynamic';
  const broad=process.env.DKU_BROAD==='1';
  const session=await allocate(site,{prefs:{resolution,quality},context:choice?{serviceWorkers:'block'}:{}});
  const {p,info}=session,d=drive(p);
  try{
    if(programs){
      const script=require('./compare_programs.cjs').instrument(site);
      await p.route(session.url+'surface.mjs',q=>q.fulfill({body:script,contentType:'text/javascript'}));
    }else if(choice){
      const script=require(process.env.DKU_DEPTH_COST?'./depth_cost.cjs':'./sweep.cjs').instrument(site);
      await p.route(session.url+'depth105.mjs',q=>q.fulfill({body:script,contentType:'text/javascript'}));
    }
    await p.addInitScript(guest,{spawn,exact:true});
    const start=await boot(session,{query:choice?'?modules=raw':''});
    await observeGame(p);await hook(p);
    if(entry){
      // Deliberately keep the interactive first shader throughout the
      // paired probe, independent from the production speed comparison.
      await p.evaluate(()=>{stillClock119.hold=true});
      await delay(3400);
    }
    const full=entry?null:await calibrated(p);
    if(broad)await p.evaluate(()=>{
      const marker=inspect104.world.getObjectByName('Campus coverage');
      for(let i=0;i<30;i++)marker.userData.sample(.025);
    });
    const check=()=>p.evaluate(()=>{
      const {world,r}=inspect104;
      const walls=r.renderLists.get(world,0).opaque.filter(x=>x.material.uniforms?.pigment26&&!x.material.defines?.SPORTS_WINDOW);
      return [...new Set(walls.map(x=>x.material.fragmentShader.length))].sort();
    });
    const initial=await check();
    console.log('material lengths',initial,'preset',quality,'broad',broad);
    let links;
    if(programs){
      links=await p.evaluate(require('./compare_programs.cjs').link,JSON.parse(fs.readFileSync(test)));
      console.log('programs',links.map(q=>[q.len,Math.round(q.ms)]));await delay(360);
    }
    await p.evaluate(install,{choice,programs});
    const targets=['gate','plaza','library','waterfront','bridge','academic','dense','brook-walk','pitch-ramp','north-stop','forest'];
    for(const spot of targets){
      await d.jump(spot);await delay(430);
      await p.evaluate(v=>overdraw105.measure(...v),[spot,+angles,+samples]);
      console.log(spot);
    }
    const result=await p.evaluate(()=>overdraw105.end());
    const last=await check();
    if(entry)assert.deepEqual(last,initial,'shader changed during entry experiment');
    write(path.join(folder,'overdraw.json.gz'),{info,start,full,angles,samples,targets,choice,links,entry,broad,quality,initial,last,...result});
    assert.equal(result.rows.length,targets.length*angles*samples*(choice?choice.length*2:4));
    assert(!result.dropped&&!result.pending&&!info.crashes.length&&!info.errors.length);
    assert(start.focus&&!result.visibility.some(([t,v,f])=>t>=start.ready&&(!f||v!=='visible')),'Tab backgrounded during measurement');
    const locks=new Map();
    for(const {view,key} of result.rows){
      if(locks.has(key))assert.deepEqual(view,locks.get(key),'camera drift at '+key);
      else locks.set(key,view);
    }
    console.log('fixed cameras',locks.size,'GPU samples',result.rows.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
