'use strict';
// Intrusive diagnosis. Do not mix the GL wrappers or CDP traces into timing trials.
const {allocate,boot,observeGame,write,snapshot,metrics,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const {hook}=require('./scene.cjs');
const path=require('node:path'),fs=require('node:fs');
function driver(){
  const gl=WebGL2RenderingContext.prototype;
  const calls=window.trace104=[],ids=new WeakMap();
  let seq=0,id=0;
  const ts=()=>performance.now();
  for(const name of ['texStorage2D','texImage2D','texSubImage2D','generateMipmap','bufferData','bufferSubData','getActiveAttrib',
    'getAttribLocation','getProgramParameter','getProgramInfoLog','getShaderInfoLog','getError','getActiveUniform','getUniformLocation',
    'getShaderParameter','linkProgram','flush','clientWaitSync','getQueryParameter','useProgram','drawElements','drawArrays','clear']){
    const raw=gl[name];
    gl[name]=function(...args){
      const t=ts(),result=raw.apply(this,args),cost=ts()-t;
      if(name==='linkProgram')ids.set(args[0],++seq);
      if(name==='useProgram')id=ids.get(args[0])||0;
      if(cost>=.4||name==='linkProgram'||name.startsWith('tex')||name==='bufferData'&&args[1]?.byteLength>640000){
        let item=ids.get(args[0])||id;
        if(name.startsWith('tex'))item=args.map(a=>a?.width?[a.width,a.height]:typeof a==='number'?a:typeof a);
        if(name==='bufferData')item=args[1]?.byteLength;
        calls.push([t,cost,name,item]);
      }
      return result;
    };
  }
  for(const [object,name] of [[window,'createImageBitmap'],[HTMLImageElement.prototype,'decode']]){
    if(!object[name])continue;
    const raw=object[name];
    object[name]=function(...args){
      const t=ts();
      return raw.apply(this,args).then(result=>{calls.push([t,ts()-t,name,result?.width||this.width]);return result});
    };
  }
  document.addEventListener('cancel',e=>calls.push([ts(),0,'dialogCancel',e.target.tagName]),true);
  document.addEventListener('close',e=>calls.push([ts(),0,'dialogClose',e.target.tagName]),true);
}
async function main(){
  const [site,folder,mode='near']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,{prefs:{quality:'dynamic',resolution:'1080'}});
  const {p,info,dev}=session,d=drive(p);
  try{
    await p.addInitScript(driver);
    const start=await boot(session);
    await observeGame(p);await hook(p);
    await p.evaluate(()=>{
      const {r}=inspect104;
      for(const name of ['render','compileAsync','initTexture']){
        const f=r[name];
        r[name]=function(...args){
          const t=performance.now();
          const ret=f.apply(this,args);
          const cost=performance.now()-t;
          const label=args[0]?.name||args[0]?.type||'';
          if(cost>5||name!=='render')trace104.push([t,cost,'r.'+name,label]);
          if(name==='compileAsync')ret.then(()=>trace104.push([t,performance.now()-t,'compile.ready',label]));
          return ret;
        };
      }
    });
    await d.sleep(1500);
    const before=await metrics(session);
    await dev.send('Profiler.enable');
    await dev.send('Profiler.setSamplingInterval',{interval:600});
    await dev.send('Profiler.start');
    if(mode==='near'){
      await d.jump('academic');
      await d.sample('approach','walk',()=>d.turn(3200));
      console.log('AB preloaded',await p.evaluate(()=>!!game104.s.ab?.ready));
    }
    await d.visitAB();await d.sleep(500);
    await d.floor(2);await d.sleep(300);
    await d.reset();await d.sleep(220);
    await d.dorm('A');await d.sleep(420);
    await d.dorm('H');await d.sleep(260);
    await d.outside('H');
    const {profile}=await dev.send('Profiler.stop');
    await dev.send('Profiler.disable');
    write(path.join(folder,'switch.cpuprofile'),profile);
    const after=await metrics(session);
    const escape=[];
    for(let i=0;i<10;i++){
      await d.close();await d.raf();
      await d.press('Escape');await d.raf(4);
      escape.push(await p.evaluate(()=>document.querySelector('#tablet.raised,dialog[open]')?.innerText.slice(0,18)||''));
    }
    await d.close();
    const events=await p.evaluate(()=>trace104);
    const raw=await snapshot(p);
    const output={info,start,before,after,escape,events,...raw};
    write(path.join(folder,'raw.json.gz'),output);
    console.log('Escape',escape.map(v=>v?'ok':'closed').join(' '),'errors',JSON.stringify(info.errors||[]));
    for(const e of events.filter(e=>e[1]>=3&&e[0]>start.ready&&e[2]!=='r.render').sort((a,b)=>a[0]-b[0]).slice(0,45))
      console.log(e[0].toFixed(1),e[1].toFixed(2),e[2],JSON.stringify(e[3]));
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
