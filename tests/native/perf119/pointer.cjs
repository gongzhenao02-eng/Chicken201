'use strict';
// Real browser mouse input, the Orbit controller, then the final camera
// transform in Scene.onAfterRender. No simulated RAF or patched game code.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {hook}=require('./scene.cjs'),{drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function observe(){
  const {world}=inspect104,{orbit}=game104,base=world.onAfterRender;
  const frames=[],inputs=[],marks=[];
  document.addEventListener('pointermove',e=>{
    if(e.buttons===1)inputs.push([performance.now(),e.timeStamp,orbit.yaw,orbit.goal,e.clientX,e.clientY]);
  },true);
  world.onAfterRender=function(r,scene,cam,...args){
    base.call(this,r,scene,cam,...args);
    if(r.getRenderTarget())return;
    const e=cam.matrixWorld.elements;
    frames.push([performance.now(),orbit.yaw,orbit.goal,orbit.tilt,orbit.pitch,Math.atan2(e[8],e[10]),document.hasFocus()&&!document.hidden]);
  };
  window.look104={frames,inputs,marks};
}
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
async function main(){
  const [site,folder,num='1']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    const launch=await boot(session,{query:''});
    await observeGame(p);await hook(p);await d.jump('gate');await delay(2200);
    await p.evaluate(observe);
    const mark=id=>p.evaluate(id=>look104.marks.push([id,performance.now()]),id);
    for(let i=0;i<24;i++){
      const sign=i%2?-1:1,dx=[16,105,328,581][(i>>1)%4];
      await p.mouse.move(720-sign*dx/2,412);
      await p.mouse.down();
      await mark('step/'+i);
      await p.mouse.move(720+sign*dx/2,412);
      await p.mouse.up();
      await delay(440);await d.raf(2);
    }
    for(let i=0;i<6;i++){
      const sign=i%2?-1:1;
      await p.mouse.move(720-sign*480,412);
      await p.mouse.down();
      await mark('drag/'+i);
      await p.mouse.move(720+sign*480,412,{steps:72});
      await p.mouse.up();await delay(460);
    }
    await mark('end');
    const data=await p.evaluate(()=>look104);
    const {marks,frames,inputs}=data,steps=[],drags=[];
    for(let i=0;i<marks.length-1;i++){
      const [label,start]=marks[i],stop=marks[i+1][1];
      const since=inputs.filter(f=>f[0]>=start&&f[0]<stop);
      assert(since.length,label);
      const [t,stamp]=since[0];
      const active=frames.filter(f=>f[0]>=t&&f[0]<stop);
      const before=frames.findLast(f=>f[0]<t);
      const goal=active.at(-1)[2],sweep=angle(goal-before[2]);
      const fractions=active.map(f=>angle(f[5]-before[5])/sweep);
      const progress=fractions.at(-1);
      const over=Math.max(...fractions)-1;
      const at=q=>active[fractions.findIndex(x=>x>=q)]?.[0]-t;
      const row={label,t,dispatch:t-stamp,n:since.length,sweep,first:at(.0001),p10:at(.1),p50:at(.5),p90:at(.9),p99:at(.99),over,progress};
      if(label.startsWith('step/'))steps.push(row);
      else{
        const duration=since.at(-1)[0]-t;
        const mid=active.filter(f=>f[0]>t+duration*.22&&f[0]<t+duration*.88);
        row.duration=duration;
        row.meanDelayMs=mid.reduce((v,f)=>v+angle(f[2]-f[5])/sweep*duration,0)/mid.length;
        drags.push(row);
      }
    }
    write(path.join(folder,'pointer-'+num+'.json.gz'),{info,launch,...data,steps,drags});
    assert(steps.every(e=>e.n===1)&&steps.length===24);
    assert([...steps,...drags].every(e=>Math.abs(e.sweep)>.01&&Math.abs(e.progress-1)<.002&&e.over<.002));
    assert(frames.every(f=>f[6])&&!info.errors.length&&!info.crashes.length);
    const avg=(rows,k)=>rows.reduce((v,f)=>v+f[k],0)/rows.length;
    console.log(num,'n',steps.length,...['first','p10','p50','p90','p99','over'].map(k=>k+' '+avg(steps,k).toFixed(3)),'drags',avg(drags,'meanDelayMs').toFixed(2));
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e;}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
