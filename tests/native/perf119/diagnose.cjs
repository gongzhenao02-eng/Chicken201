// Diagnostic pass only. Keep shader timings, CDP CPU samples and compile causes
// separate from normal play. KHR completion is observed, never forced/polled here.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const path=require('node:path'),fs=require('node:fs');
function programs(){
  const events=window.driver104=[],stages=new WeakMap(),shaders=new WeakMap(),progs=new WeakMap();
  const w=WebGL2RenderingContext.prototype;
  let id=0;
  function wrap(name,fn){
    const f=w[name];w[name]=function(...args){return fn.apply(this,[f,...args])};
  }
  wrap('shaderSource',function(f,s,src){
    const hash=src.match(/#define SHADER_NAME (.*)/)?.[1]||'';
    shaders.set(s,{length:src.length,label:hash,kind:src.includes('finish26(')?(src.includes('SPORTS_WINDOW 1')?'sports':'campus'):src.includes('firmament93(')?'stars':'',at:performance.now(),id:++id});
    return f.call(this,s,src);
  });
  wrap('attachShader',function(f,p,s){
    if(!stages.has(p))stages.set(p,[]);
    stages.get(p).push(shaders.get(s));
    return f.call(this,p,s);
  });
  wrap('linkProgram',function(f,p){
    const entry={at:performance.now(),id:++id,shaders:stages.get(p)};
    events.push(entry);progs.set(p,entry);
    return f.call(this,p);
  });
  wrap('getProgramParameter',function(f,p,q){
    const t=performance.now(),v=f.call(this,p,q),e=progs.get(p);
    if(e&&(q===0x91b1&&v||q===this.LINK_STATUS))e.ready??=performance.now();
    if(e&&performance.now()-t>2)(e.wait??=[]).push([q,t,performance.now()-t]);
    return v;
  });
  wrap('useProgram',function(f,p){
    const v=f.call(this,p),e=progs.get(p);
    if(e)e.firstUse??=performance.now();return v;
  });
}
async function cpu(session,folder,stage,action){
  const {dev}=session;
  await dev.send('Profiler.enable');
  await dev.send('Profiler.setSamplingInterval',{interval:500});
  await dev.send('Profiler.start');
  await action();
  const {profile}=await dev.send('Profiler.stop');
  await dev.send('Profiler.disable');
  write(path.join(folder,stage+'.cpuprofile'),profile);
}
async function main(){
  const [site,folder,mode='1080',quality='dynamic']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,{prefs:{quality,resolution:mode}});
  const {p,info}=session;
  try{
    await p.addInitScript(programs);
    const start=await boot(session);
    await observeGame(p);
    const log=async stage=>{
      const shaders=await p.evaluate(()=>driver104);
      write(path.join(folder,stage+'-programs.json'),shaders);
      console.log(stage,shaders.length,'programs');
      for(const e of shaders.filter(q=>q.ready-q.at>130||q.wait))
        console.log(e.id,e.at.toFixed(1),(e.ready-e.at).toFixed(1),e.shaders.map(s=>[s.length,s.label,s.kind].join('/')).join(' '),JSON.stringify(e.wait||[]).slice(0,60));
    };
    await log('boot');
    await cpu(session,folder,'south',async()=>{
      await p.keyboard.down('KeyW');await delay(2800);await p.keyboard.up('KeyW');await delay(700);
    });
    await p.keyboard.press('KeyM');
    await p.evaluate(()=>document.querySelector('[data-loop=brook-walk]').click());
    await delay(1250);
    await cpu(session,folder,'brook',async()=>{
      await p.mouse.move(1200,350);await p.mouse.down();await p.mouse.move(220,350,{steps:200});await p.mouse.up();await delay(1200);
    });
    await require('./drive.cjs').drive(p).panel('boot');
    await p.evaluate(()=>document.querySelector('dialog[open] [data-semantic=ab]').click());
    await p.locator('.ab-tools:not([hidden])').first().waitFor();
    await delay(800);
    await cpu(session,folder,'ab',async()=>{await delay(2000)});
    await log('all');
    write(path.join(folder,'raw.json.gz'),{info,start,...await snapshot(p)});
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={programs};
