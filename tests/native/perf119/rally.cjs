'use strict';
// Attribute the first volleyball frame separately from the court entrance.
// Backend interventions are isolated tests, never the release measurements.
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{enter,walkTo,interact}=require('./sports.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function fixture(mode){
  const original=HTMLCanvasElement.prototype.getContext;
  const seen=new Set();
  window.games119=[];window.courts119=[];
  let prev=performance.now();
  requestAnimationFrame(function record(){
    const now=performance.now();
    if(window.practice119)games119.push([now,now-prev]);
    prev=now;requestAnimationFrame(record);
  });
  HTMLCanvasElement.prototype.getContext=function(kind,options){
    if(!window.practice119||kind!=='2d')return original.apply(this,arguments);
    const display=!!(this.getRootNode()?.host||this.isConnected);
    if(!display&&this.width!==680&&this.width!==1360)return original.apply(this,arguments);
    if(display&&!seen.size){
      const head=this.getRootNode(),dialog=head.host.closest('dialog');
      const style=(node,css)=>node.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
      if(mode.includes('blur'))style(document.head,'dialog[data-page=field111]::backdrop{backdrop-filter:none!important}');
      if(mode.includes('rad')){
        style(document.head,'dialog[data-page=field111]{border-radius:0!important;box-shadow:none!important;animation:none!important}');
        style(head,':host, *{border-radius:0!important;box-shadow:none!important;background-image:none!important}');
      }
      if(mode.includes('border'))style(head,'button{border-color:transparent!important}');
      if(mode.includes('skin'))style(head,'button{border-radius:0!important}');
      if(mode.includes('fade'))style(head,'button:disabled{opacity:1!important}');
      if(mode.includes('host'))style(head,':host{border-radius:0!important;overflow:visible!important}');
      if(mode.includes('rim'))style(document.head,'dialog[data-page=field111]{border-radius:0!important;box-shadow:none!important}');
      if(mode.includes('flat'))style(head,'.track{background:#3f6578!important}');
      if(mode.includes('solid'))style(head,'.track{opacity:1!important}');
      if(mode.includes('pieces'))style(head,`
        .track{background:#3f6578!important}
        .track:before,.track:after{content:"";position:absolute;inset:0 34%;background:#6ebeac}
        .track:after{inset:0 42%;background:#ffc45d}`);
      if(mode.includes('ruler'))style(head,'.track{visibility:hidden!important}');
      if(mode.includes('sharp'))style(head,'.track,.track i{border-radius:0!important}');
      if(mode.includes('hide'))style(head,'canvas{opacity:0!important}');
      if(mode.includes('nocss'))style(head,':host > :not(canvas){opacity:0!important}');
      if(mode.includes('layer'))style(head,'canvas{transform:translateZ(0)}');
      if(mode.includes('full'))style(head,':host{transform:translateZ(0)}');
      if(mode.includes('dpr'))Object.defineProperty(window,'devicePixelRatio',{value:1,configurable:true});
      window.sport119blur=getComputedStyle(dialog,'::backdrop').backdropFilter;
    }
    const cpu=mode.includes('both')||mode.includes(display?'front':'back');
    const c=cpu?original.call(this,kind,{...options,willReadFrequently:true}):original.apply(this,arguments);
    if(!seen.has(c)){
      seen.add(c);courts119.push([performance.now(),display?'front':'back',c.getContextAttributes(),this.width,this.height,this.getRootNode()?.host?.id]);
    }
    return c;
  };
}
async function run(){
  const [site,out,modes='plain,back,both',rounds='1']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  for(let i=0;i<+rounds;i++){
    const variants=modes.split(',');
    for(let n=0;n<variants.length;n++){
      const mode=variants[(n+i)%variants.length];
      const file=path.join(out,mode+'-'+(i+1)+'.json');
      if(fs.existsSync(file))continue;
      const s=await allocate(site),{p,info}=s,d=drive(p);
      try{
        const start=await boot(s);
        await observeGame(p);await enter(d);await d.turn(750);await walkTo(d,'volley');
        await p.evaluate(fixture,mode);
        const capture=process.env.DKU_CAPTURE_GAME==='1';
        const result=await interact(p,d,'volley',2,capture?async()=>{
          const host=p.locator('#rally111');
          const track=host.locator('.track');
          await host.screenshot({path:path.join(out,mode+'-aim.png')});
          // Render the configured swing bar at its exact midpoint. Restore
          // before the real Space/Arrow sequence lets the simulation drive.
          const before=await track.evaluate(el=>{
            const value=el.hidden;el.hidden=false;return value;
          });
          try{await host.screenshot({path:path.join(out,mode+'-center.png')});}
          finally{await track.evaluate((el,v)=>{el.hidden=v;},before);}
        }:+(process.env.DKU_PAUSE_GAME||0));
        const contexts=await p.evaluate(()=>courts119);
        console.log('observed',JSON.stringify(contexts));
        assert(contexts.some(c=>c[1]==='front')&&contexts.some(c=>c[1]==='back'),JSON.stringify(contexts));
        assert(!info.errors.length&&!info.crashes.length);
        const [t]=contexts[0],first=result.gaps.filter(([x])=>x>t&&x<t+800);
        const peak=Math.max(...first.map(x=>x[1])),over=first.filter(x=>x[1]>50).length;
        console.log(mode,'initial peak',peak.toFixed(1),'over50',over,'contexts',contexts.map(x=>x[2].willReadFrequently));
        await delay(30);
        write(file,{info,start,result,contexts,peak,over,mode});
      }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
      finally{await s.close()}
    }
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
