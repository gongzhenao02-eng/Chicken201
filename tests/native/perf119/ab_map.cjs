'use strict';
// Exercise map redraws, tree invalidation and keyboard/pointer overlays.
// Screenshot readbacks are outside action timing and explicitly labelled.
const {allocate,boot,observeGame,write,delay,snapshot,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function run(){
  const [site,out,capture='no',count='3']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const s=await allocate(site),{p,info}=s,d=drive(p);
  try{
    const start=await boot(s);await observeGame(p);await delay(750);
    await d.visitAB();await delay(870);
    await p.mouse.move(11,11);
    await p.evaluate(()=>{
      const data=window.map105={frames:[],actions:[],latest:null};
      let last=performance.now();
      const frame=()=>{
        const t=performance.now();
        data.frames.push([t,t-last]);last=t;requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      function measure(){
        if(!data.latest||data.latest.t)return;
        const row=data.latest;
        row.t=performance.now();
        queueMicrotask(()=>{row.sync=performance.now()-row.t});
        requestAnimationFrame(()=>requestAnimationFrame(()=>{row.two=performance.now()-row.t}));
      }
      addEventListener('keydown',e=>{if(e.code==='KeyM')measure()},true);
      addEventListener('click',measure,true);
      const plane=game104.s.ab.graph.publicPlane;
      game104.s.ab.graph.publicPlane=function(k){
        const t=performance.now(),v=plane.apply(this,arguments);
        if(data.latest)data.latest.plane=performance.now()-t;
        return v;
      };
    });
    async function action(key,sel=null){
      await p.evaluate(key=>{map105.latest={key,at:performance.now()};map105.actions.push(map105.latest)},key);
      if(sel)await d.click(sel);else await d.press('KeyM');
      await d.raf(5);await delay(165);
      const row=await p.evaluate(()=>{
        const r=map105.latest,m=document.querySelector('.ab-map');
        map105.latest=null;
        if(!m)throw Error('Missing AB map');
        r.stop=performance.now();
        r.floor=document.querySelector('.ab-tabs button[aria-pressed=true]')?.textContent;
        r.direct=document.querySelector('.ab-options button').getAttribute('aria-pressed');
        r.tree=game104.s.ab.field.eventOn;
        r.loc=game104.s.ab.here();
        r.yaw=game104.orbit.yaw;
        r.max=Math.max(0,...map105.frames.filter(([t])=>r.t<=t&&t<=r.stop).map(q=>q[1]));
        r.ids=Array.from(document.querySelectorAll('.ab-list .ab-row'),e=>e.dataset.ab);
        return r;
      });
      assert(row.two>0&&row.ids.length&&row.floor);
      if(capture==='yes'){
        const bytes=await p.evaluate(()=>document.querySelector('.ab-map').toDataURL().split(',')[1]);
        fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(bytes,'base64'));
      }
      console.log(key,row.floor,row.tree,'two',row.two.toFixed(1),'max',row.max.toFixed(1),'graph',row.plane?.toFixed(1));
      return row;
    }
    for(let round=1;round<=+count;round++){
      const key=round+'-';
      const initial=await action(key+'open');
      for(const floor of [2,3,1]){
        const row=await action(key+'floor'+floor,'.ab-tabs button:nth-child('+floor+')');
        assert.equal(row.floor,floor+'F');
      }
      const direct=await action(key+'direct','.ab-options button:first-child');
      assert.notEqual(initial.direct,direct.direct);
      await action(key+'speed','.ab-options button:nth-child(3)');
      const tree=await action(key+'tree','.ab-options button:nth-child(2)');
      assert.notEqual(initial.tree,tree.tree);
      const back=await action(key+'restore','.ab-options button:nth-child(2)');
      assert.equal(initial.tree,back.tree);
      await p.locator('.ab-row').first().focus();await d.raf(2);
      assert(await p.locator('.ab-row.ab-highlight').count());
      await d.close();await delay(420);
    }
    const result=await p.evaluate(()=>map105);
    write(path.join(out,'response.json.gz'),{start,info,result,capture,...await snapshot(p)});
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
