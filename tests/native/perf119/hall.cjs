'use strict';
// Keep the map, hall picker, pointer hint and real click separated. A short
// rAF gap while a modal is open still counts in this interaction test.
const {allocate,boot,observeGame,write,snapshot,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function run(){
  const [site,folder,mode='normal',letters='AHA',hint='0']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    if(mode==='cpuTiles')await p.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(id,props){
        if(id==='2d'&&this.width===156)props={...props,willReadFrequently:true};
        return get.call(this,id,props);
      };
    });
    if(process.env.HALL_TRACK)await p.addInitScript(require('./mirrors.cjs').track);
    const start=await boot(session);
    await observeGame(p);await hook(p);
    if(process.env.HALL_TRACK){
      await p.evaluate(require('./mirrors.cjs').observeDraws);
      await p.evaluate(()=>{
        const {r}=inspect104,now=()=>performance.now();
        for(const key of ['renderBufferDirect','render','initTexture']){
          const original=r[key];
          r[key]=function(...args){
            const t=now(),result=original.apply(this,args),ms=now()-t;
            if(ms>3){
              const [,scene,,m,o]=args;
              mirror105.slow.push({t,ms,key,drawing:{type:m?.type,parent:o?.parent?.name,
                material:m?.name,mesh:o?.name,height:m?.map?.image?.height,scene:scene?.name}});
            }
            return result;
          };
        }
        const proto=HTMLCanvasElement.prototype,get=proto.getContext;
        proto.getContext=function(type,...options){
          const t=now(),result=get.call(this,type,...options),ms=now()-t;
          if(type==='2d'&&this.width===1024)mirror105.slow.push({t,ms,key:'canvas',arg:this.height});
          return result;
        };
      });
    }
    await delay(2200);
    // The overrides are isolated counterfactuals. Never use these as a
    // performance result or for a visual comparison of the game.
    if(mode==='plainTiles')await p.addStyleTag({content:'#r101 [data-dorm=enter]{background:var(--ink)!important;filter:none!important}'});
    if(mode==='tint')await p.addStyleTag({content:'#r101 [data-dorm=enter]{background:radial-gradient(ellipse at 10% 140%,#ffffff23,#ffffff00 65%),var(--ink)!important}'});
    if(mode==='gradient')await p.addStyleTag({content:'#r101 [data-dorm=enter]{background:var(--ink)!important}'});
    if(mode==='hover')await p.addStyleTag({content:'#r101 [data-dorm=enter]{filter:none!important}'});
    if(mode==='linear')await p.addStyleTag({content:'#r101 [data-dorm=enter]{background:linear-gradient(30deg,#ffffff19,#ffffff00 70%),var(--ink)!important}'});
    if(mode==='raster')await p.evaluate(()=>{
      const canvas=document.createElement('canvas'),w=192,h=80;
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(w,h);
      for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
        const u=((x+.5)/w-.1)/.9,v=((y+.5)/h-1.4)/1.4;
        pixels.data[i++]=pixels.data[i++]=pixels.data[i++]=255;
        pixels.data[i++]=35*(1-Math.sqrt((u*u+v*v)/2)/.65);
      }
      ctx.putImageData(pixels,0,0);
      const tag=document.createElement('style');
      tag.textContent='#r101 [data-dorm=enter]{background:url("'+canvas.toDataURL()+'") center / 100% 100%,var(--ink)!important;}';
      document.head.append(tag);
    });
    // Disposable diagnostic ablations only. Never included in gameplay pairs.
    if(mode==='noMaps')await p.evaluate(()=>{
      const {world}=inspect104,render=world.onBeforeRender;
      world.onBeforeRender=function(){
        if(game104.s.dorm.active())for(const root of world.children)if(root.name.startsWith('Residence ')){
          root.traverse(o=>{if(o.material?.map?.isCanvasTexture)o.visible=false});
        }
        return render.apply(this,arguments);
      };
    });
    if(mode==='noPaint')await p.addStyleTag({content:'#tablet{opacity:0!important}'});
    if(mode==='noPlan')await p.addStyleTag({content:'#r101 .diagram{display:none!important}'});
    if(mode==='noImages')await p.addStyleTag({content:'#r101 [data-dorm=enter] canvas{visibility:hidden!important}'});
    if(mode==='noFilter')await p.addStyleTag({content:'dialog, dialog *, dialog::backdrop{filter:none!important;backdrop-filter:none!important;box-shadow:none!important}'});
    if(mode==='noLists')await p.addStyleTag({content:'#r101 .tiles{visibility:hidden!important}'});
    await p.evaluate(()=>{
      const data=window.interactions104={frames:[],events:[],markers:[]};
      if(PerformanceObserver.supportedEntryTypes.includes('event'))new PerformanceObserver(list=>{
        for(const e of list.getEntries())data.events.push([e.name,e.startTime,e.processingStart,e.processingEnd,e.duration]);
      }).observe({type:'event',durationThreshold:16});
      let last=performance.now();
      function next(){const now=performance.now();data.frames.push([now,now-last]);last=now;requestAnimationFrame(next)}
      requestAnimationFrame(next);
    });
    // Prime the ordinary map before profiling the picker.
    await d.jump('academic');await delay(2700);
    await d.visitAB();await delay(420);await d.reset();await delay(1300);
    const mark=async name=>p.evaluate(name=>{interactions104.markers.push({name,t:performance.now()});mark104(name,'indoor')},name);
    const rapid=process.env.HALL_RAPID==='1';
    for(const id of letters){
      await mark('map/'+id);
      await d.press('KeyM');if(!rapid)await delay(320);
      await mark('list/'+id);await d.click('dialog[open] [data-semantic=dorm101]');if(rapid)await d.raf();else await delay(460);
      const button='[data-dorm=enter][data-hall='+id+']';
      if(process.env.HALL_CAPTURE==='1'&&id===letters[0]){
        await mark('capture/'+id);
        await p.locator(button).first().screenshot({path:path.join(folder,'tile.png')});
        await p.screenshot({path:path.join(folder,'picker.png')});
      }
      if(+hint>0){
        await mark('pointer/'+id);await p.locator(button).hover();await delay(+hint);
        if(process.env.HOVER_CAPTURE==='1'){
          await mark('hoverImage/'+id);
          await p.locator(button).screenshot({path:path.join(folder,'hover-'+id+'.png')});
        }
      }
      await mark('enter/'+id);
      if(+hint>0)await p.locator(button).click();else await d.click(button);
      await d.closed();await delay(610);
      assert.notEqual((await d.check(id)).scene,'campus');
      await mark('floorplan/'+id);await d.press('KeyM');if(rapid)await d.raf();else await delay(330);
      await mark('exit/'+id);await d.click('[data-dorm=outside]');await d.closed();await delay(680);
      assert.equal((await d.check('outside')).scene,'campus');
    }
    await mark('done');
    const samples=await p.evaluate(()=>interactions104),raw=await snapshot(p);
    const detail=process.env.HALL_TRACK?await p.evaluate(()=>mirror105):null;
    write(path.join(folder,'hall.json.gz'),{start,info,mode,letters,hint,rapid,samples,detail,...raw});
    const e=raw.raw.events.find(e=>e.kind==='segment'),origin=raw.log.markers.find(m=>m.selected).t-e.atMs;
    for(const [i,m] of samples.markers.entries()){
      const end=samples.markers[i+1]?.t;if(end===undefined)continue;
      const rows=raw.raw.rows.filter(r=>r[0]+origin>=m.t&&r[0]+origin<end);
      const max=k=>Math.max(0,...rows.map(r=>r[raw.raw.fields.indexOf(k)])).toFixed(1);
      const frames=samples.frames.filter(x=>x[0]>=m.t&&x[0]<end);
      const changes=rows.filter(r=>r[raw.raw.fields.indexOf('mainCalls')]>0);
      console.log(m.name,Math.max(...frames.map(x=>x[1])).toFixed(1),
        'first',changes.length?(changes[0][0]+origin+changes[0][5]-m.t).toFixed(1):'-',
        'CPU GPU tex uploads',...['frameCpuMs','gpuMs','textureUploads','uploadMs'].map(max));
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failed'));throw e}finally{await session.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
