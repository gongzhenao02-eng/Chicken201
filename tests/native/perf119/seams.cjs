'use strict';
// End-to-end browser gaps across gestures and the first second after them.
// Include unsubmitted callbacks, including the normal static menu backdrop.
const {allocate,boot,observeGame,diagnostics,snapshot,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const variants={
  original:'',
  axial:'#tablet:not(.raised) .device{transform:translate(var(--offsetX),115vh) rotate(var(--rotation)) rotateX(var(--tilt)) scale(.96)!important}',
  layer:'#tablet .glass,#tablet .device{will-change:transform}',
  light:'#tablet::before{backdrop-filter:none!important}#tablet .os-dock{backdrop-filter:none!important}',
  noMotion:'#tablet,#tablet *,#tablet:before{transition:none!important;animation:none!important}',
  control:'#tablet:not(.raised){display:none!important}',
  held:'#tablet:not(.raised) .device{content-visibility:hidden!important}',
  round:'#tablet .glass,#tablet .device,#tablet .device::before{corner-shape:round!important}',
  ease:'#tablet:not(.raised) .device{transform:translate(var(--offsetX),115vh) rotate(var(--rotation)) rotateX(var(--tilt))!important}',
};
function listen(){
  const a=window.seams105={frames:[],marks:[],events:[],css:[]};
  const b=document.querySelector('#tablet');
  let t=performance.now();
  function record(){
    const n=performance.now();
    a.frames.push([n,n-t,b.classList.contains('raised')]);t=n;requestAnimationFrame(record);
  }
  requestAnimationFrame(record);
  new MutationObserver(()=>{
    const on=b.classList.contains('raised');
    if(!a.events.length||a.events.at(-1)[1]!==on)a.events.push([performance.now(),on]);
  }).observe(b,{attributes:true,attributeFilter:['class']});
  for(const key of ['transitionstart','transitionend','transitioncancel'])b.addEventListener(key,e=>{
    if(e.target===b||e.target.classList?.contains('device'))a.css.push([performance.now(),key,e.propertyName,e.pseudoElement]);
  },true);
}
function review(v){
  const {frames,marks,events}=v.gaps;
  const data=[];
  for(let i=0;i+1<marks.length;i++){
    const {key,t}=marks[i],end=marks[i+1].t;
    const close=events.find(([n,on])=>t<n&&n<end&&!on)?.[0];
    const ui=v.log.ui.filter(e=>t<=e.start&&e.start<end);
    const inRange=frames.filter(([n])=>t<n&&n<=end);
    const stats=rows=>rows.reduce((out,[n,ms])=>ms>out.gap?{gap:ms,at:n}:out,{gap:0,at:null});
    const first=stats(inRange.filter(([n])=>n<=(close??end)));
    const after=stats(inRange.filter(([n])=>n>close));
    const row={key,opened:first.gap,closed:after.gap,at:after.at-close,ui:Math.max(0,...ui.map(x=>x.two||0))};
    data.push(row);
    console.log(key,...Object.values(row).slice(1).map(x=>Math.round(x)));
  }
  return data;
}
async function run(){
  const [site,folder,mode='original',cycles='2']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const s=await allocate(site),{p,info}=s,d=drive(p);
  try{
    const start=await boot(s);await observeGame(p);
    for(const k of mode.split('+')){
      assert(Object.hasOwn(variants,k));
      if(variants[k])await p.addStyleTag({content:variants[k]});
    }
    await p.evaluate(listen);
    const mark=key=>p.evaluate(name=>{mark104(name);seams105.marks.push({key:name,t:performance.now()})},key);
    await delay(2250);
    for(let i=0;i<+cycles;i++){
      const step=async(key,fn,turn=620)=>{
        await mark(i+'/'+key);await fn();await d.turn(turn);await d.raf(2);
      };
      await step('sports',()=>d.jump('pitch-ramp'));
      await step('brook',()=>d.jump('brook-walk'));
      await step('hall-a',()=>d.dorm('A'));
      await step('hall-h',()=>d.dorm('H'));
      await step('outside',()=>d.outside('H'));
      await step('water',()=>d.jump('waterfront'));
      await step('rain',()=>d.climate('noon','downpour','spring'));
      await step('clear',()=>d.climate('neutral','clear','autumn'));
      await step('settings',async()=>{await d.panel('settings');await delay(440);await d.close()});
      await step('resources',async()=>{await d.press('KeyR');await delay(440);await d.close()});
      await step('home',async()=>{await d.press('Escape');await delay(470);await d.close()});
    }
    await mark('end');await delay(130);
    const gaps=await p.evaluate(()=>seams105);
    const all={mode,start,gaps,info,...await snapshot(p)};
    all.results=review(all);write(path.join(folder,'seams.json.gz'),all);
    assert(!info.errors.length&&!info.crashes.length&&!all.raw.overwritten);
    assert(!gaps.frames.some(([t,ms])=>ms>2000));
  }catch(e){await diagnostics(p,path.join(folder,'failed'));throw e}
  finally{await s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
