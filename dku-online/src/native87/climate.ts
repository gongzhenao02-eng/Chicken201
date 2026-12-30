import {programs,programName} from './score118.mjs';
import {foley122} from './foley122.mjs';
import {resolutions} from './resolution.mjs';
import {resolveAir} from './elements.mjs';
const key='dku.pond21.prefs';
const tr=k=>k==='mobile'?(window.CampusLocale.contentLocale()==='en'?'Mobile saver':window.CampusLocale.script('手机省电')):window.CampusLocale.t('pond.'+k);
export function defaultQuality(saved,coarse,shortSide,original){
 if(['dynamic','high','low','mobile'].includes(saved))return saved;
 return coarse&&shortSide<=820?'mobile':original;
}
export function lightMode(s,j){
 if(s.starry93&&!s.closeup)return 'night';
 const d=s.data.pond,p=s.prefs||d.prefs;
 return s.sight?.light||(p.mode==='legacy'?d.legacy[j.sky]:p.mode==='auto'?d.hours[Math.floor(Date.now()/3600000+8)%24]:p.mode);
}
export function climate(s,j,music,dialog,{body,button,show,toast,sound,read}){
 const d=s.data.pond,p=s.prefs={...d.prefs,season:'calendar',resolution:'auto'},layers=new Map();
 const variants=s.data.flightSurvey?.sunField?.variants??{};
 const original=p.quality;
 let quality;
 try{
   const saved=JSON.parse(localStorage.getItem(key)||'{}');
   quality=saved.quality;
   for(const k in p)if(typeof saved[k]===typeof p[k])p[k]=saved[k];
 }catch{}
 p.quality=defaultQuality(quality,matchMedia('(pointer: coarse)').matches,Math.min(innerWidth,innerHeight),original);
 if(!resolutions.includes(p.resolution))p.resolution='auto';
 if(!programs.includes(p.track))p.track='auto';
 if(p.rain&&p.weather==='clear')p.weather='drizzle';
 p.rain=false;
 if(!['cycle',...Object.keys(d.weather)].includes(p.weather))p.weather='clear';
 if(!['calendar',...d.seasons].includes(p.season))p.season='calendar';
 if(!Object.hasOwn(d.modes,p.mode)&&!Object.hasOwn(variants,p.mode)&&!['auto','legacy'].includes(p.mode))p.mode='legacy';
 if(!/^[QEGJKL]$/.test(p.bind))p.bind='Q';
 for(const k of ['music','ui','ambience','steps'])p[k]=Math.min(1,Math.max(0,p[k]));
 let enabled=false,zone='',last=0;
 const effects=s.foley122=foley122(s,p,read);
 function apply(){
   for(const k of ['contrast','large','left'])document.documentElement.classList.toggle(k,p[k]);
   try{localStorage.setItem(key,JSON.stringify(p));}catch{}
   music.update(p.music*(dialog.open?.35:1),p.mute);
   effects.apply();
   if(p.mute||document.hidden)for(const a of layers.values())a.pause();
 }
 apply();
 function play(k,v,loop=false,rate=1){
   if(!enabled||p.mute||document.hidden||!v)return;
   if(!layers.has(k))layers.set(k,new Audio('pack/pond-'+k+'.wav'));
   const a=layers.get(k);a.loop=loop;a.volume=v;a.playbackRate=rate;
   if(!loop)a.currentTime=0;
   if(a.paused)a.play().catch(()=>{});
 }
 document.addEventListener('visibilitychange',apply);
 document.addEventListener('click',e=>{if(e.isTrusted){enabled=true;if(e.target.closest('button'))play('key',p.ui);}},true);
 window.addEventListener('keydown',e=>{if(e.isTrusted)enabled=true;});
 function tick(talking=false){
   if(performance.now()-last<90||document.hidden)return;last=performance.now();
   let best=0,place='path';
   if(s.scene!=='campus'){place=({library:'pages','sports-complex':'court'})[s.scene]||'indoor';best=1;}
   else for(const [name,id,r] of d.zones){
     const a=s.data.targets[id],q=Math.min(1,(r-Math.hypot(a.x-s.x,a.y-s.y))/24);
     if(q>best){place=name;best=q;}
   }
   if(s.sight?.bed){place=s.sight.bed;best=place==='path'?0:1;}
   if(!s.sight&&zone!==place&&p.captions)toast('♫ '+(['pages','court'].includes(place)?window.CampusLocale.t('ui.copy.'+place):tr(place)));
   zone=place;
   const duck=talking?.26:dialog.open?.44:1;
   music.update(p.music*duck,p.mute);
   for(const name of new Set([...layers.keys(),place,'path','rain'])){
     const a=layers.get(name);if(a&&!a.loop)continue;
     const weight=name==='rain'?Math.sqrt(s.rainfall||0):name===place&&place!=='path'?best:name==='path'?1-best:0;
     const target=p.ambience*duck*weight;
     const vol=(a?.paused?0:a?.volume||0)*.74+target*.26;
     if(vol<.001){if(a){a.pause();a.volume=0;}}else play(name,vol,true);
   }
 }
 function menu(){
   function choice(k,selected,act,label=tr(k)){
     const b=button((selected?'✓  ':'')+label,()=>{act();apply();show('climate',true);body.querySelector('[data-pref='+k+']')?.focus();});
     b.setAttribute('aria-pressed',String(selected));b.dataset.pref=k;
   }
   function cycle(k,options){
     const next=()=>{p[k]=options[(options.indexOf(p[k])+1)%options.length];apply();show('climate',true);body.querySelector('[data-pref='+k+']')?.focus();};
     button(tr(k)+' · '+tr(p[k])+'  ›',next).dataset.pref=k;
   }
   const crowdButton=button((p.crowds?'✓  ':'')+window.CampusLocale.t('ui.copy.crowds'),()=>{
     p.crowds=!p.crowds;apply();show('climate',true);body.querySelector('[data-pref=crowds]')?.focus();
   });
   crowdButton.dataset.pref='crowds';crowdButton.setAttribute('aria-pressed',String(p.crowds));
   cycle('weather',['cycle',...Object.keys(d.weather)]);
   cycle('season',['calendar',...d.seasons]);
   for(const k of ['auto',...Object.keys(d.modes)])choice(k,!s.starry93&&(p.mode===k||p.mode==='legacy'&&d.legacy[j.sky]===k),()=>{s.gallery?.disable();s.starry93=false;p.mode=k;});
   for(const k of Object.keys(variants)){
     const [zh,en]=variants[k].label;
     choice(k,!s.starry93&&p.mode===k,()=>{s.gallery?.disable();s.starry93=false;p.mode=k;},window.CampusLocale.contentLocale()==='en'?en:window.CampusLocale.script(zh));
   }
   for(const k of ['mute','captions','left','contrast','large'])choice(k,p[k],()=>p[k]=!p[k]);
   choice('quiet',j.quiet,()=>j.quiet=!j.quiet);
   for(const k of ['dynamic','high','low','mobile'])choice(k,p.quality===k,()=>p.quality=k);
   if(s.meter85){
     const caption=()=> (s.meter85.enabled?'✓  ':'')+(j.lang==='en'?'Performance stats':'性能统计')+' · Shift + P';
     let exportStats;
     const stats=button(caption(),()=>{
       stats.setAttribute('aria-pressed',String(s.meter85.toggle()));stats.textContent=caption();
       exportStats.disabled=!s.meter85.enabled&&!s.meter85.report().started;
     });
     stats.dataset.pref='stats85';stats.setAttribute('aria-pressed',String(s.meter85.enabled));
     exportStats=button(j.lang==='en'?'Save performance report · JSON':'保存性能报告 · JSON',()=>s.meter85.download());
     exportStats.dataset.pref='timing117';
     exportStats.disabled=!s.meter85.enabled&&!s.meter85.report().started;
   }
   const say=(zh,en)=>window.CampusLocale.contentLocale()==='en'?en:window.CampusLocale.script(zh);
   button(tr('music')+' · '+programName(p.track,say)+'  ›',()=>{
     p.track=programs[(programs.indexOf(p.track)+1)%programs.length];j.music=true;apply();sound(true);show('climate',true);
     body.querySelector('[data-pref=track]')?.focus();
   }).dataset.pref='track';
   for(const k of ['music','ambience','steps','ui']){
     const label=document.createElement('label'),input=document.createElement('input');
     label.textContent=k==='steps'?say('脚步与骑行','Steps & wheels'):tr(k);
     input.dataset.pref=k;input.type='range';input.value=String(Math.round(p[k]*100));
     input.oninput=()=>{p[k]=Number(input.value)/100;apply();};label.append(input);body.append(label);
   }
   button(tr('bind')+' · '+p.bind,()=>{p.bind='QEGJKL'[('QEGJKL'.indexOf(p.bind)+1)%6];apply();show('climate',true);body.querySelector('[data-pref=bind]').focus();}).dataset.pref='bind';
   button(tr('restore'),()=>{s.gallery?.disable();s.starry93=false;Object.assign(p,d.prefs,{resolution:'auto'});apply();sound();show('climate',true);});
 }
 return {menu,tick,apply,motion:effects.motion};
}

// A promotion can look safe on a 60 Hz display while actually having only a
// fraction of a millisecond to spare. If the *same* step fails twice soon
// after promotion, retry less often. Count only active time. A successful
// promotion, a different tier or an explicit preset clears the history.
function promotionWatch(){
 let target=-1,probe=0,misses=0;
 function reset(){target=-1;probe=misses=0;}
 return {
   reset,
   tick(ms){if(probe>0&&(probe-=ms)<=0)reset();},
   promote(level){
     if(level!==target)misses=0;
     target=level;probe=1900;
   },
   retreat(normal){
     if(probe<=0){reset();return normal;}
     probe=0;misses=Math.min(4,misses+1);
     return Math.min(30000,normal*2**(misses-1));
   }
 };
}

// Budget elapsed time, not refreshes. One slow upload or a background tab
// cannot repeatedly resize the framebuffer. Leave explicit presets untouched.
export function frameBudget(software=false){
 // Keep touch and desktop history independent. Leave isolated stalls
 // alone and wait for sustained headroom before moving back up.
 const phone=[.55,.63,.71,.78,.90];
 let tier=3,busy=0,free=0,settle=0;
 let slow=0,fast=0,hold=0,level=software?2:5,blocked=false,ceiling=0;
 // Only enter the two emergency tiers under sustained load. A long
 // blocking frame does not by itself trade detail for speed.
 const scales=[.53,.61,.70,.79,.92,1,1.18],watch=promotionWatch();
 return (dt,quality,active=true)=>{
   if(quality==='mobile'){
     slow=fast=hold=ceiling=0;blocked=false;watch.reset();
     if(!active||dt<=0||dt>2500)busy=free=settle=0;
     else if(settle>0)settle-=Math.min(100,dt);
     else{
       const ms=Math.min(90,dt);
       busy=dt>36?busy+ms:Math.max(0,busy-ms*2);
       free=dt<23?free+ms:Math.max(0,free-ms*5);
       if(busy>=350&&tier>0){tier--;settle=850;busy=free=0;}
       if(free>=3400&&tier<phone.length-1){tier++;settle=900;busy=free=0;}
     }
     return phone[tier];
   }
   busy=free=settle=0;
   // Sustained software rendering stalls can exceed 2.5 s on every
   // frame. Count consecutive stalls, never a long hidden-tab interval.
   if(quality!=='dynamic'||!active||dt<=0||dt>12000){
     slow=fast=hold=0;blocked=false;
     if(quality!=='dynamic'){ceiling=0;watch.reset();}
     return quality==='high'?1.5:quality==='low'?.68:scales[level];
   }
   const elapsed=Math.min(dt,100);
   watch.tick(elapsed);
   ceiling=Math.max(0,ceiling-elapsed);
   if(hold>0){hold-=elapsed;return scales[level];}
   // One shader upload, map open or GC pause is not sustained GPU load.
   // Wait for a second long frame before reallocating the framebuffer and
   // switching detail bands. Sustained overload still skips two steps.
   if(dt>88&&blocked&&level>0){
     level=Math.max(0,level-2);slow=fast=0;hold=650;ceiling=watch.retreat(6500);blocked=false;
     return scales[level];
   }
   blocked=dt>88;
   slow=dt>(level<=2?33:24)?slow+elapsed:Math.max(0,slow-elapsed*1.4);
   fast=dt<19?fast+elapsed:Math.max(0,fast-elapsed*6);
   if(level>0&&slow>=(level<=2?480:240)){level--;slow=fast=0;hold=520;ceiling=watch.retreat(5400);blocked=false;}
   else if(level<scales.length-1&&fast>=3500&&!ceiling){level++;watch.promote(level);slow=fast=0;hold=450;}
   return scales[level];
 };
}

// Avoid supersampling Retina displays in automatic mode. Explicit presets
// and the separate high-resolution photo render keep their own budgets.
export function renderRatio(w:number,h:number,dpr:number,scale:number,quality:string){
 const auto=quality==='dynamic';
 const density=Math.max(1,Math.min(2.5,dpr));
 if(quality==='mobile')return Math.min(Math.min(density,1.55)*scale,Math.sqrt(1100000/Math.max(1,w*h))*scale/.90);
 // Bound the 3D buffer only. The HUD stays at display resolution.
 // Preserve the old high preset and the existing normal dynamic tiers.
 const px=quality==='low'?Math.min(1,density*scale):
   auto&&density>=2?(scale<.70?Math.max(.75,scale*1.43):Math.max(1,density*Math.min(1,scale*scale))):density*scale;
 const cap=auto?4096000:quality==='low'?3000000:scale>1.3?8294400:5760000;
 return Math.min(px,Math.sqrt(cap*Math.min(1,scale*scale)/Math.max(1,w*h)));
}

// Offer one extra step only after the automatic budget has already
// recovered. Long cooldown avoids repeatedly reallocating on borderline GPUs.
export function detailBudget93(){
 const watch=promotionWatch();
 let on=false,fast=0,busy=0,cooldown=0;
 return (dt,quality,scale,active)=>{
   if(quality!=='dynamic'||scale<1.18){
     if(on)cooldown=12000;
     watch.reset();
     fast=busy=0;on=false;
   }
   if(!active||dt<=0||dt>2500)return on;
   const ms=Math.min(dt,90);
   watch.tick(ms);
   cooldown=Math.max(0,cooldown-ms);
   if(quality!=='dynamic'||scale<1.18)return false;
   if(on){
     busy=dt>21?busy+ms:Math.max(0,busy-ms*2);
     if(busy>=158){on=false;fast=busy=0;cooldown=watch.retreat(12000);}
   }else if(!cooldown){
     fast=dt<18.4?fast+ms:Math.max(0,fast-ms*6);
     if(fast>=3800){on=true;busy=0;watch.promote(1);}
   }
   return on;
 };
}
export function crispRatio93(w,h,dpr,scale,quality,boost){
 const normal=renderRatio(w,h,dpr,scale,quality);
 if(!boost||quality!=='dynamic'||scale<1.18)return normal;
 const density=Math.max(1,Math.min(dpr,2.5));
 return Math.max(normal,Math.min(Math.max(1.38,density),Math.sqrt(5760000/Math.max(1,w*h))));
}

export function environment(T,model,s,j,software=false){
 const d=s.data.pond,windows=new Set();
 const budget=frameBudget(software),detail=detailBudget93();
 let last=0,clock=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 model.updateMatrixWorld(true);
 model.traverse(o=>{
   o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false;
   if(o.isMesh)for(const m of [o.material].flat())
     if(/glass [13]|pavilion glass|window/i.test(m.name)&&m.emissive)windows.add(m);
 });
 return (seconds)=>{
   const now=performance.now(),dt=last?now-last:0;
   const active=seconds>0&&!document.hidden;
   last=active?now:0;
   const p=s.prefs||d.prefs;
   const scale=budget(dt,p.quality,active);
   const eco=scale<.8;
   const selected=lightMode(s,j);
   const variants=s.data.flightSurvey?.sunField?.variants;
   const preset=variants&&Object.hasOwn(variants,selected)?variants[selected]:null;
   const mode=preset?.base??selected;
   const still=j.quiet||reduce.matches;
   if(!still)clock+=Math.min(.08,Math.max(0,seconds));
   const air=resolveAir(d,p,mode,clock,Date.now()/1000,s.scene!=='campus'||s.closeup,eco,still);
   if(preset&&!s.closeup&&s.scene==='campus'){
     air.sun=preset.sun;
     air.rim=preset.rim;
   }
   if(s.sight?.season>=0)air.season=s.sight.season;
   if(s.starry93&&!s.closeup){
     air.sky.fill(0);air.season=2;air.zenith='#071453';air.rim='#4374cb';
     air.sun=[.41,.25,-.878];air.wind=still||eco||s.scene!=='campus'?0:.78;
   }
   s.rainfall=air.sky[1];
   return {mode,scale,boost:detail(dt,p.quality,scale,active),windows,wind:air.wind,air,still};
 };
}
