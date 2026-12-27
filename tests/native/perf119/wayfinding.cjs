'use strict';
// Exercise the actual dorm map at the entrance and on every destination.
// A Canvas2D flush can hang the compositor after the originating event.
// Keep measuring after the first rAF and across the following dismissal.
const {allocate,boot,observeGame,write,diagnostics,delay,snapshot}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function record(mode){
  if(mode==='cpu'||mode==='allCPU'){
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,options){
      if(type==='2d'&&(this.width===740&&this.height===570||mode==='allCPU'&&this.width===156&&this.height===156))
        return get.call(this,type,{...options,willReadFrequently:true});
      return get.apply(this,arguments);
    };
  }
  const frames=[],events=[],loaf=[];
  const tick=()=>{frames.push(performance.now());requestAnimationFrame(tick)};
  requestAnimationFrame(tick);
  if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())loaf.push({start:e.startTime,ms:e.duration,render:e.renderStart,
        scripts:e.scripts.map(q=>[q.sourceFunctionName,q.sourceURL?.split('/').at(-1),q.duration])});
    }).observe({type:'long-animation-frame'});
  }
  for(const kind of ['keydown','click'])document.addEventListener(kind,e=>{
    const select=kind==='keydown'&&e.code==='KeyM'?'open':e.target.closest?.('[data-map102]')?.dataset.map102;
    if(!select)return;
    const row={select,at:performance.now()};
    events.push(row);
    requestAnimationFrame(()=>{
      row.raf=performance.now()-row.at;
      requestAnimationFrame(()=>{row.two=performance.now()-row.at});
    });
  },true);
  window.plans104={frames,events,loaf};
}

async function main(){
  const [site,folder,mode='normal',letters='AHCDH',rounds='1']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  try{
    await p.addInitScript(record,mode);
    const launch=await boot(session,{query:''});
    await observeGame(p);
    await delay(1700);
    const rows=[];
    for(let round=1;round<=+rounds;round++)for(const hall of letters){
      await d.dorm(hall);await delay(510);
      for(const action of ['open','right','talk','back','exit','left','close','return']){
        await d.mark('diagram/'+round+'/'+hall+'/'+action);
        const begin=await p.evaluate(()=>performance.now());
        if(action==='open')await d.press('KeyM');
        else if(action==='close')await d.close();
        else if(action==='return')await d.outside(hall);
        else await d.click('[data-map102="'+action+'"]');
        await d.raf(4);await delay(135);
        const result=await p.evaluate(([begin,action])=>{
          const {events,frames}=plans104;
          const end=performance.now();
          const active=frames.filter(t=>t>=begin);
          const gaps=active.map((v,i)=>v-(i?active[i-1]:frames[frames.length-active.length-1]));
          const map=document.querySelector('dialog[open] #r101 .diagram canvas');
          const sel=document.querySelector('dialog[open] #r101 .diagram [aria-pressed=true]')?.dataset.map102;
          return {begin,end,sel,ctx:map?.getContext('2d').getContextAttributes?.(),size:map&&[map.width,map.height],
            max:Math.max(0,...gaps),n:gaps.length,events:events.filter(q=>q.at>=begin),foreground:!document.hidden&&document.hasFocus()};
        },[begin,action]);
        if(!['close','return'].includes(action)){
          assert.deepEqual(result.size,[740,570]);
          if(action!=='open')assert.equal(result.sel,action);
          if(mode==='still'&&['open','back'].includes(action)){
            const data=await p.evaluate(()=>document.querySelector('#r101 .diagram canvas').toDataURL('image/png'));
            fs.writeFileSync(path.join(folder,hall+'-'+action+'.png'),Buffer.from(data.split(',')[1],'base64'));
          }
        }else assert(!result.size);
        rows.push({round,hall,action,...result});
      }
      console.log(round,hall,rows.slice(-8).map(q=>q.action+' '+q.max.toFixed(1)).join(' '));
    }
    const sample=await p.evaluate(()=>plans104),{log}=await snapshot(p,false);
    write(path.join(folder,'maps.json.gz'),{mode,info,launch,sample,rows,log});
    assert(rows.every(q=>q.foreground)&&!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e;}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
