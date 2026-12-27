'use strict';
// Count persistent, same-placement crown detail changes. Only compare bands
// while that tree remains in consecutive renders. A tree going behind the
// camera or a deliberate sight-line cut is logged separately as a departure.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function start(p){
  return p.evaluate(()=>{
    const {world,r}=inspect104;
    const keep=world.onAfterRender;
    const trees=[];
    world.traverse(o=>{
      const m=/^(canopy|distant|horizon|ridge)\d+$/.exec(o.name);
      if(m&&o.isInstancedMesh&&o.userData.slots)
        trees.push([o,['canopy','distant','horizon','ridge'].indexOf(m[1])]);
    });
    if(!trees.length)throw Error('No crown batches');
    const last=[],series=[],events=[];
    let i=0;
    world.onAfterRender=function(renderer,...args){
      keep.call(this,renderer,...args);
      if(renderer.getRenderTarget())return;
      const now=performance.now(),counts=[0,0,0,0];
      i++;
      for(const [b,tier] of trees){
        if(!b.visible||!b.parent.visible||!b.count)continue;
        counts[tier]+=b.count;
        for(let j=0;j<b.count;j++){
          const pose=b.userData.slots[j],id=pose.placement88;
          if(!Number.isInteger(id))throw Error('Missing placement');
          const prev=last[id];
          if(prev?.i===i)throw Error('Duplicate active tree '+id);
          if(!prev){last[id]={tier,i,now,prior:-1,at:-1};continue}
          if(prev.i!==i-1){
            if(now-prev.now<=100)events.push(['resume',now,id,prev.tier,tier,now-prev.now]);
            prev.prior=-1;
          }else if(prev.tier!==tier){
            const reverse=prev.prior===tier&&now-prev.at<=700;
            events.push([reverse?'reverse':'change',now,id,prev.tier,tier,now-prev.at,pose.elements[12],pose.elements[14]]);
            prev.prior=prev.tier;prev.at=now;
          }
          prev.i=i;prev.tier=tier;prev.now=now;
        }
      }
      series.push([now,game104.orbit.yaw,r.info.render.triangles,r.info.render.calls,...counts]);
    };
    window.stopTrees104=()=>{world.onAfterRender=keep;return {series,events}};
  });
}
async function main(){
  const [site,folder,repeat='1']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    const init=await boot(session,{query:''});await observeGame(p);await hook(p);await delay(2200);
    const runs=[];
    async function capture(spot,id,test){
      await start(p);await test();await delay(270);
      const {series,events}=await p.evaluate(()=>stopTrees104());
      const trees=series.map(a=>a.slice(4).reduce((x,y)=>x+y));
      const sum=arr=>arr.reduce((x,y)=>x+y,0);
      const count=s=>events.filter(e=>e[0]===s).length;
      const change=count('change')+count('reverse'),reverse=count('reverse');
      const row={spot,id,n:series.length,meanTrees:sum(trees)/series.length,minTrees:Math.min(...trees),
        meanTriangles:sum(series.map(a=>a[2]))/series.length,changes:change,reverse,resume:count('resume')};
      console.log(spot,id,row.n,'events',change,reverse,row.resume,'active',Math.round(row.meanTrees),'tri',Math.round(row.meanTriangles));
      assert(row.n>20&&row.meanTrees>0);
      runs.push({...row,events,series});
    }
    for(let n=0;n<+repeat;n++){
      for(const spot of ['gate','forest','brook-walk','library','north-stop']){
        await d.jump(spot);
        await capture(spot,'sway',()=>p.evaluate(()=>new Promise(resolve=>{
          const {orbit}=game104;let t0,prior=0;
          const w=Math.min(innerWidth,innerHeight*1.65);
          function frame(t){
            t0??=t;const f=Math.min((t-t0)/3900,1),a=Math.sin(f*12*Math.PI)*.014;
            orbit.drag((a-prior)*w,0,innerWidth,innerHeight,4);
            prior=a;if(f<1)requestAnimationFrame(frame);else resolve();
          }
          requestAnimationFrame(frame);
        })));
        await capture(spot,'rotate',()=>d.turn(3650));
        await capture(spot,'walk',async()=>{
          for(let k=0;k<5;k++){
            const key=k%2?'KeyS':'KeyW';await p.keyboard.down(key);await delay(390);await p.keyboard.up(key);
          }
        });
        assert((await d.check('end')).valid);
        write(path.join(folder,'trees.json.gz'),{info,init,runs});
      }
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
