'use strict';
// Visual test, separate from timed routes. Use the same survey lens as
// tests/native/v87/aerial92.cjs, without replacing any rendered geometry.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook,calibrated}=require('./scene.cjs');
const {guest,capture}=require('./visual.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const lenses=[
  ['library',6,124,2,52,0,-32],
  ['visitor',7,225,2.8,144,0,-1],
  ['gallery',9,85,10,19,180,-15],
  ['plaza',4,152,3,2,0,20],
  ['fountain',5,371.59,3,-66,0,15],
  ['canal',8,166,2.5,244,0,19],
  ['lake',3,-173,3,-24,180,20],
  ['court',2,-61,3,57,0,23],
];
async function run(){
  const [site,out,policy='original',stop='full']=process.argv.slice(2);
  const {spawn,sportsPool}=JSON.parse(fs.readFileSync(path.join(site,'native/pack/campus.json')));
  lenses[4][2]=sportsPool.x;lenses[4][4]=sportsPool.z+sportsPool.rz+4;
  const s=await allocate(site),{p,info}=s,d=drive(p);
  fs.mkdirSync(out,{recursive:true});
  const metadata={info,policy,stop,frames:{}};
  try{
    await p.addInitScript(guest,{spawn,exact:true});
    await boot(s,{query:''});await observeGame(p);await hook(p);await delay(2600);
    await p.evaluate(()=>{
      const {r,world}=inspect104,draw=r.render;
      stillClock119.hold=true;
      window.passes119=[];
      r.render=function(scene,camera){
        const off=scene===world&&this.getRenderTarget();
        const start=performance.now();
        const result=draw.apply(this,arguments);
        if(off)passes119.push([Math.log2(camera.layers.mask),this.info.render.calls,this.info.render.triangles,performance.now()-start]);
        return result;
      };
    });
    for(const mode of (stop==='entry'?['entry']:['entry','lit'])){
      if(mode==='lit'){
        await p.evaluate(()=>{game104.s.sight=null;stillClock119.hold=false});
        metadata.calibrated=await calibrated(p);
      }
      for(const [label,layer,x,y,z,b,a] of lenses){
        await p.evaluate(([x,y,z,yaw,angle])=>{
          passes119.length=0;
          const reach=8,r=Math.PI/180;
          angle*=r;yaw*=r;
          const aim=[x-reach*Math.sin(yaw)*Math.cos(angle),y-reach*Math.sin(angle),z-reach*Math.cos(yaw)*Math.cos(angle)];
          game104.s.sight={aim,yaw,angle,reach,fov:58,roll:0,light:'neutral',season:1,overview:false,span:0};
        },[x,y,z,b,a]);
        await d.raf(8);await delay(240);
        const key=mode+'-'+label;
        const row=metadata.frames[key]=await capture(p,out,key);
        row.passes=await p.evaluate(()=>passes119);row.expected=layer;
        console.log(key,row.shaders.join(','),'secondary',row.passes.map(q=>q.slice(0,3).join('/')).join(' '));
        write(path.join(out,'cameras.json'),metadata);
        assert(row.shaders.length);
        if(mode==='entry')assert(row.shaders.every(q=>q<45000),'Shader switched during entry fixture');
      }
    }
    for(const [key,row] of Object.entries(metadata.frames)){
      const suppressed=policy==='delayed'&&key.startsWith('entry')&&[6,7,9].includes(row.expected);
      assert(suppressed?!row.passes.length:row.passes.some(q=>q[0]===row.expected),key+' layer '+row.expected);
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
