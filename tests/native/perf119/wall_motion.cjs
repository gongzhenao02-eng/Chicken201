'use strict';
// Find straight sections of the shipped stand grid, then back the player
// toward each wall via normal inputs. Record the actual third-person camera.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function fixtures(){
  const {s}=game104,grid=s.data.scenes.campus,site=s.data.anchor,k=s.data.meterScale;
  const tests=[];
  for(const [east,z] of [[166,184],[-110,26],[127,45],[-61,95],[312,-90],[-280,58],[148,-224]]){
    let best=null,best2=Infinity;
    const x0=Math.round(site[0]+(east-site[2])*k),y0=Math.round(site[1]+(z-site[3])*k);
    for(let y=Math.max(21,y0-180);y<Math.min(grid.h-6,y0+180);y++){
      for(let x=Math.max(8,x0-180);x<Math.min(grid.w-8,x0+180);x++){
        const d2=(x-x0)**2+(y-y0)**2;
        if(d2>=best2||s.clear(x,y)||!s.clear(x,y-1))continue;
        let good=true;
        for(let i=-2;i<=2&&good;i++)for(let j=-16;j<=1;j++){
          if(s.clear(x+i,y+j)!==(j<0)){good=false;break}
        }
        if(!good)continue;
        best=[...s.world(x,y-.5-5.83*k),0];
        best2=d2;
      }
    }
    if(!best)throw Error('No wall at '+east+','+z);
    tests.push(best);
  }
  return tests;
}
function attach(){
  const {world}=inspect104,{s,orbit}=game104;
  const saved=world.onAfterRender,fn=orbit.boom;
  let data=null,arm=0;
  orbit.boom=function(...args){
    arm=fn.apply(this,args);return arm;
  };
  world.onAfterRender=function(r,scene,camera,...args){
    saved.call(this,r,scene,camera,...args);
    if(!data||r.getRenderTarget())return;
    data.push([performance.now(),arm,...camera.position.toArray(),...s.world(s.x,s.y),s.travel.vz,orbit.yaw]);
  };
  window.wall104=beg=>{const a=data;data=beg?[]:null;return a};
}
async function main(){
  const [site,folder]=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,{thirdPerson:true}),{p,info}=session,d=drive(p);
  try{
    const launch=await boot(session,{query:''});await observeGame(p);await hook(p);await delay(2300);
    const tests=await p.evaluate(fixtures),paths=[];
    await p.evaluate(attach);
    for(const [id,point] of tests.entries()){
      const initial=await d.jump('wall-'+id,point);await delay(360);
      await p.evaluate(()=>wall104(true));
      await d.raf(3);
      await d.move(1760,'KeyS');
      const frames=await p.evaluate(()=>wall104(false));
      const last=await d.check('wall-end');
      assert(last.scene==='campus'&&last.valid&&frames.length>24);
      const steps=frames.slice(1).map(([t,arm,x,y,z],i)=>{
        const [prev,b,px,py,pz]=frames[i];return [t-prev,b-arm,Math.hypot(x-px,y-py,z-pz)];
      });
      const peak=k=>Math.max(...steps.map(q=>q[k]));
      const stat={id,point,n:frames.length,dz:last.pos[1]-initial.pos[1],gap:peak(0),arm:peak(1),
        camera:peak(2),over10:steps.filter(q=>q[2]>.10).length,over5:steps.filter(q=>q[2]>.05).length};
      console.log('path',id,'n',stat.n,'dz',stat.dz.toFixed(3),'max gap',stat.gap.toFixed(2),
                  'max arm',stat.arm.toFixed(4),'camera',stat.camera.toFixed(4),'over 10cm',stat.over10);
      paths.push({stat,frames});
      write(path.join(folder,'walls.json.gz'),{launch,info,tests,paths});
    }
    assert(paths.every(q=>q.stat.dz>1));
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
