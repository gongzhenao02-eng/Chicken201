'use strict';
// Physical browser key events to local pose and main-render completion.
// No simulation stepping, dt control, interpolation override or injected game state.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function probe(session,out,num){
  const {p,info}=session,d=drive(p);
  const launch=await boot(session,{query:''});
  await observeGame(p);await hook(p);await delay(2300);
  await d.jump('gate');await delay(450);
  const pose=await p.evaluate(third=>{
    const {world}=inspect104,{s}=game104;
    const [x,z]=s.world(s.x,s.y);
    const local=world.children.find(o=>o.visible&&o.children.some(c=>c.isSkinnedMesh)&&Math.hypot(o.position.x-x,o.position.z-z)<.25);
    if(third&&!local)throw Error('Cannot find local rig');
    if(!!s.eyeCamera===third)throw Error('Unexpected perspective');
    const events=[],frames=[],base=world.onAfterRender;
    window.pose104={events,frames};
    for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
      if(!e.repeat)events.push([performance.now(),type,e.code,e.timeStamp,frames.length]);
    },true);
    world.onAfterRender=function(r,scene,cam,...args){
      base.call(this,r,scene,cam,...args);
      if(r.getRenderTarget())return;
      const now=performance.now(),t=s.travel;
      const pos=third?local.position:cam.position;
      frames.push([now,s.x,s.y,t.height,t.floor,t.vertical,pos.x,pos.z,pos.y,
        cam.position.x,cam.position.z,cam.position.y,third?local.rotation.y:cam.rotation.y,t.vx,t.vz,
        (third?local.parent===world:s.eyeCamera)?1:0,document.visibilityState==='visible'?1:0]);
    };
    return {third,origin:[x,z],scale:s.data.meterScale,hz:s.data.motion.hz,travel:s.data.travel,walk:s.data.cast.gaits.walk};
  },info.thirdPerson);
  for(let i=0;i<6;i++){
    await d.mark('air/'+i);await d.press('Space');await d.sleep(1220);
  }
  for(let i=0;i<24;i++){
    await d.mark('tap/'+i);
    const key=['KeyW','KeyS','KeyA','KeyD'][i%4];
    await p.keyboard.down(key);await delay(95+(i*37)%48);
    await p.keyboard.up(key);await delay(200+(i*11)%66);
  }
  await d.mark('walk');await d.move(4700);
  await d.mark('run');await d.move(3780,'KeyW',true,3);
  await d.mark('board');await d.press('KeyF');await d.move(2470);
  await d.mark('reset');await d.jump('gate');
  if((await d.check('pace')).pace)await d.press('KeyF');
  await d.mark('fast-board');await d.move(1450,'KeyW',true);
  await d.mark('turn');await d.turn(2450,3);
  await d.press('KeyF');await d.mark('done');
  const end=await d.check('done');assert(end.valid);
  const dump=await p.evaluate(()=>({...pose104,markers:bench104.markers,lost:bench104.events,focus:bench104.visibility}));
  const {frames,events,markers}=dump;
  const take=(t,k)=>frames.filter(f=>f[0]>=t&&f[0]<k);
  const jumps=[],taps=[];
  for(let j=0;j<markers.length-1;j++){
    const {name,t}=markers[j],stop=markers[j+1].t;
    if(!/^(air|tap)\//.test(name))continue;
    const key=events.find(e=>e[1]==='keydown'&&e[0]>=t&&e[0]<stop);
    if(!key)throw Error('no '+name);
    const row=take(key[0],stop),start=frames[Math.max(0,key[4]-1)];
    if(name.startsWith('air/')){
      const air=row.filter(f=>f[3]>f[4]&&f[3]-f[4]>.004);
      assert(air.length>0);
      const still=air.slice(1).filter((f,k)=>Math.abs(f[8]-air[k][8])<1e-7).length;
      const peak=Math.max(...air.map(f=>f[8]-start[8]));
      const lag=air.find(f=>Math.abs(f[8]-start[8])>1e-6)?.[0]-key[0];
      jumps.push({n:air.length,still,ratio:still/(air.length-1),peak,lag});
    }else{
      const logical=row.find(f=>Math.hypot(f[1]-start[1],f[2]-start[2])>.0001);
      const visible=row.find(f=>Math.hypot(f[6]-start[6],f[7]-start[7])>.0001);
      const cam=row.find(f=>Math.hypot(f[9]-start[9],f[10]-start[10])>.0001);
      taps.push({key:key[2],logical:logical?.[0]-key[0],render:visible?.[0]-key[0],camera:cam?.[0]-key[0]});
    }
  }
  const sprint=take(markers.find(e=>e.name==='fast-board').t,markers.find(e=>e.name==='turn').t)
    .filter(f=>Math.hypot(f[13],f[14])>60);
  const repeated=sprint.slice(1).filter((f,k)=>Math.hypot(f[6]-sprint[k][6],f[7]-sprint[k][7])<.000001).length;
  const board={n:sprint.length,repeated,ratio:repeated/(sprint.length-1)};
  console.log('skate sprint',board);
  write(path.join(out,'motion-'+num+'.json.gz'),{info,launch,pose,...dump,jumps,taps,board,end});
  assert(frames.every(f=>f[15]&&f[16]),'pose target changed or page hidden');
  assert.equal(jumps.length,6);assert.equal(taps.length,24);
  const avg=(rows,k)=>(rows.reduce((sum,r)=>sum+r[k],0)/rows.length).toFixed(3);
  console.log(num,frames.length,'air repeated, peak and delay',...['ratio','peak','lag'].map(k=>avg(jumps,k)),
    'logical, visible, camera',...['logical','render','camera'].map(k=>avg(taps,k)));
}
async function main(){
  const [site,out,rounds='3',view='third']=process.argv.slice(2);
  assert(['first','third'].includes(view));
  fs.mkdirSync(out,{recursive:true});
  for(let i=1;i<=Number(rounds);i++){
    const session=await allocate(site,{thirdPerson:view==='third'});
    try{await probe(session,out,i)}
    catch(e){await diagnostics(session.p,path.join(out,'failure'));throw e}
    finally{await session.close()}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
