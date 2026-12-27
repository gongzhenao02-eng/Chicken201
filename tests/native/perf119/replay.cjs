// Visual continuity lab, never used for timing. Keep real assets, rendering
// and collision. Drive only the game's clock in 1/120 s increments. Compare
// 360° camera sweeps at the same yaw; stepping on foot also exercises the
// half-frame between two logical ticks. Save full, unscaled PNGs.
'use strict';
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook,calibrated}=require('./scene.cjs');
const {guest,capture}=require('./visual.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');

function controller(){
  const {s,orbit}=game104,c=stillClock119;
  const {cam,r,world}=inspect104;
  if(!c.hold||c.t>=1||!s.gallery)throw Error('Expected deterministic V119 fixture');
  const fn=world.onAfterRender;
  let label='',counter=0,last=-1;
  const rows=[];
  world.onAfterRender=function(renderer,scene,camera,...args){
    fn.call(this,renderer,scene,camera,...args);
    if(!label||last===counter||renderer.getRenderTarget())return;
    last=counter;
    const e=camera.matrixWorld.elements,body=s.travel;
    rows.push({label,counter,x:s.x,y:s.y,h:body.height,yaw:orbit.yaw,eye:[e[12],e[13],e[14]],
      calls:r.info.render.calls,triangles:r.info.render.triangles,scene:s.scene});
  };
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  window.trace119={
    rows,
    async run(key,n,pan){
      label=key;
      for(let i=1;i<=n;i++){
        if(pan)orbit.goal=orbit.yaw=pan.a+(pan.b-pan.a)*i/n;
        counter++;
        // Bias by one tenth of a nanosecond to disambiguate exact 60 Hz ties.
        c.t+=1000/120+1e-7;
        await frame();
      }
      if(last!==counter)await frame();
      label='';
      if(last!==counter)throw Error('No camera sample on '+key+'/'+counter);
    }
  };
}
async function main(){
  const [folder,out,density='normal']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const {spawn}=JSON.parse(fs.readFileSync(path.join(folder,'native/pack/campus.json')));
  const session=await allocate(folder),{p,info}=session,d=drive(p);
  const metadata={info,mode:'replay',density,frames:{}};
  const N=density==='pilot'?6:24;
  const tick=(key,n,pan)=>p.evaluate(args=>trace119.run(...args),[key,n,pan]);
  const snap=async(name,i)=>{
    const k=name+'-'+String(i).padStart(2,'0');
    const frame=metadata.frames[k]=await capture(p,out,k);
    frame.sample=await p.evaluate(()=>trace119.rows.at(-1));
    console.log(k,frame.sample.counter,frame.state.scene,frame.calls,frame.triangles);
    write(path.join(out,'cameras.json'),metadata);
  };
  try{
    await p.addInitScript(guest,{spawn,exact:true});
    await boot(session,{query:''});await observeGame(p);await hook(p);
    metadata.calibrated=await calibrated(p);await p.evaluate(controller);
    await d.jump('gate');await delay(1200);
    await p.keyboard.down('KeyW');
    for(let i=0;i<N;i++){
      await tick('steps',i===0?48:i<8?1:11);
      await snap('steps',i);
    }
    await p.keyboard.up('KeyW');await tick('release',18);
    for(const [point,key] of [['brook-walk','brook'],['waterfront','shore'],['academic','tower']]){
      await d.jump(point);await delay(900);
      const start=await p.evaluate(()=>game104.orbit.yaw);
      for(let i=0;i<=N;i++){
        const yaw=a=>start+2*Math.PI*a/N;
        await tick(key,i===0?12:Math.round(288/N),{a:yaw(Math.max(0,i-1)),b:yaw(i)});
        await snap(key,i);
      }
    }
    metadata.trace=await p.evaluate(()=>trace119.rows);
    assert(metadata.trace.every(row=>row.scene==='campus'&&row.triangles>10000));
    assert(Math.hypot(metadata.trace[0].x-metadata.trace[46].x,metadata.trace[0].y-metadata.trace[46].y)>.1,'No movement');
    assert.deepEqual(info.errors,[]);
    write(path.join(out,'cameras.json'),metadata);
    console.log('ok',metadata.trace.length,'steps',Object.keys(metadata.frames).length,'stills');
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
