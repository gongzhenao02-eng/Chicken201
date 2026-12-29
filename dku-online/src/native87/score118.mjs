import {itinerary118,trailSkin118} from './walk118.mjs';
// Streaming media only. Even a 100 s, 48 kHz stereo cue needs no 37 MiB
// decoded AudioBuffer. The two decks exist only after an explicit play.
// Keep the old presets and the original outdoor/indoor pair available.
export const recordings=Object.freeze({
 day:['水光初上','Waterline',96],pages:['书页之间','Marginalia',90],
 lake:['银色时分','Silver Hour',100],laps:['第二次呼吸','Second Wind',96],
 stars:['最后一幅画','The Last Frame',96],
 carefree:['Carefree','Carefree'],dream:['Dream Culture','Dream Culture']
});
const album=Object.freeze(['day','pages','lake','laps','stars']);
export const programs=Object.freeze(['auto','album',...Object.keys(recordings),'classic']);
export function cueFor(scene,mode,stars,track){
 if(track==='classic')return scene==='campus'?'carefree':'dream';
 if(Object.hasOwn(recordings,track))return track;
 if(stars||scene==='gallery-15f')return 'stars';
 if(scene==='sports-complex')return 'laps';
 if(scene==='water-pavilion'||scene==='residence-15b-102')return 'lake';
 if(scene==='visitor-center'||scene==='academic-building'||scene==='innovation-building')return 'day';
 if(scene!=='campus')return 'pages';
 return mode==='night'?'lake':'day';
}
export function programName(key,say){
 if(key==='album')return say('专辑循环 · 5 首','Loop album · 5 tracks');
 if(key==='classic')return say('原版自动切换','Original pair');
 if(!Object.hasOwn(recordings,key))return say('跟随场景','Follow scene');
 const [cn,en]=recordings[key];return say(cn,en);
}
export function score118(s,j,mode,env=globalThis){
 const doc=env.document;
 const decks=[];
 let allowed=false,muted=true,volume=0,front=null,fade=null,job=0,blocked='',error='',panel=null;
 let index=0;
 const sequence=()=>s.prefs?.track==='album';
 const pick=()=>sequence()?album[index]:cueFor(s.scene,mode(),s.starry93,s.prefs?.track);
 function advance(direction,manual){
   if(!sequence())return;
   index=(index+direction+album.length)%album.length;
   sync(manual);repaint();
 }
 const file=key=>key==='carefree'||key==='dream'?'pack/'+s.data.audio[Number(key==='dream')]:'score118/'+key+'.mp3';
 function repaint(){
   if(panel?.host.isConnected)panel.paint();else panel=null;
 }
 function gain(deck,v){
   deck.gain=v;
   const level=Math.min(1,Math.max(0,v*volume));
   if(deck.audio.volume!==level)deck.audio.volume=level;
 }
 function stopFade(){
   if(job)env.cancelAnimationFrame(job);
   job=0;fade=null;
 }
 function pause(deck){
   ++deck.request;deck.pending=false;
   if(!deck.audio.paused)deck.audio.pause();
   gain(deck,0);
 }
 function off(){
   stopFade();
   for(const d of decks)if(d.pending||!d.audio.paused||d.gain)pause(d);
 }
 function frame(now){
   job=0;if(!fade)return;
   const {to,from,start,seconds,base,old}=fade;
   const f=Math.min(1,Math.max(0,(now-start)/(seconds*1000)));
   // Equal power on a change of room. Begin from the current mix even
   // when a player reverses direction in the middle of a doorway.
   const theta=Math.PI*.5*f;
   gain(to,Math.sqrt(base*base+(1-base*base)*Math.sin(theta)**2));
   if(from)gain(from,old*Math.cos(theta));
   if(f<1)job=env.requestAnimationFrame(frame);
   else{if(from)pause(from);fade=null;repaint();}
 }
 function start(to,seconds){
   const other=decks.find(d=>d!==to&&!d.audio.paused&&d.gain>0);
   stopFade();
   if(!other&&to.gain>=1)return;
   fade={to,from:other,old:other?.gain||0,base:to.gain,start:env.performance.now(),seconds:other?seconds:.45};
   job=env.requestAnimationFrame(frame);
 }
 function reserve(key){
   const existing=decks.find(d=>d.key===key);
   if(existing)return existing;
   let deck;
   if(decks.length<2){
     const audio=new env.Audio();
     audio.loop=true;audio.preload='none';audio.volume=0;
     deck={audio,gain:0,key:'',request:0,pending:false};
     decks.push(deck);
     function next(ended){
       if(front!==deck||!sequence()||!j.music||muted||!volume||doc.hidden||deck.pending||blocked||error)return;
       if(deck.key!==pick()||!Number.isFinite(audio.duration)||audio.duration<=6)return;
       // A real ended event is the fallback for browsers which coalesce
       // timeupdate. An old deck fading out cannot skip the next song.
       if(ended?audio.ended:!audio.paused&&audio.currentTime>=audio.duration-2.5)advance(1,false);
     }
     audio.addEventListener('timeupdate',()=>{next(false);if(front===deck&&panel)repaint();});
     audio.addEventListener('ended',()=>next(true));
     audio.addEventListener('error',()=>{
       if(deck!==front||!audio.error||deck.key!==pick())return;
       fail(deck,deck.request,audio.error);
     });
   }else{
     deck=decks[0].gain<=decks[1].gain?decks[0]:decks[1];
     pause(deck);
   }
   deck.key=key;deck.audio.src=file(key);
   return deck;
 }
 function fail(deck,seq,reason){
   if(deck.request!==seq||front!==deck)return;
   deck.pending=false;stopFade();off();
   if(reason?.name==='NotAllowedError')blocked=deck.key;
   else error=deck.key;
   // Playback policy or a missing file must never erase a saved choice.
   repaint();
 }
 function sync(manual=false){
   if(!allowed||!j.music||muted||doc.hidden||!volume){off();return;}
   const key=pick();
   if(manual){
     if(error&&front?.key===error)front.key='';
     blocked=error='';
   }else if(key===blocked||key===error)return;
   if(front?.key===key){
     if(front.audio.loop===sequence())front.audio.loop=!sequence();
     if(front.pending||!front.audio.paused)return;
   }
   stopFade();
   const next=reserve(key);
   // play() can resolve before the first fade frame. Such a deck is
   // already decoding but has no audible tail for start() to fade out.
   for(const d of decks)if(d!==next&&(d.pending||!d.gain&&!d.audio.paused))pause(d);
   if(sequence()&&front!==next&&next.audio.currentTime>0)next.audio.currentTime=0;
   next.audio.loop=!sequence();
   front=next;blocked=error='';
   const change=manual?.88:2.35;
   if(!next.audio.paused){start(next,change);repaint();return;}
   const seq=++next.request;
   next.pending=true;
   // Do not silence the previous cue until its replacement really starts.
   let play;
   try{play=next.audio.play();}catch(e){fail(next,seq,e);return;}
   Promise.resolve(play).then(()=>{
     if(seq!==next.request||next!==front)return;
     next.pending=false;
     if(muted||doc.hidden||!j.music||!volume){off();return;}
     start(next,change);repaint();
   },e=>fail(next,seq,e));
   repaint();
 }
 function gesture(e){
   if(!e.isTrusted||doc.hidden)return;
   const resume=!allowed||!!blocked;allowed=true;
   if(!resume||!j.music)return;
   // Capture runs before the player receives its click (also for a
   // keyboard-generated click). Leave a blocked retry to that control.
   if(e.code==='KeyB'&&!e.shiftKey||e.composedPath?.().some(el=>el?.hasAttribute?.('data-play118')))return;
   sync(true);
 }
 for(const type of ['pointerdown','keydown','click'])doc.addEventListener(type,gesture,true);
 doc.addEventListener('visibilitychange',()=>{sync();repaint();});
 env.addEventListener('pagehide',off);
 env.addEventListener('pageshow',()=>sync());
 return {
   update(level,silent){
     const wasMuted=muted,was=volume;
     muted=!!silent;volume=Number.isFinite(level)?Math.max(0,Math.min(1,level)):0;
     if(muted!==wasMuted||volume!==was){
       for(const d of decks)gain(d,d.gain);
       repaint();
     }
     if(j.music||front&&(front.pending||!front.audio.paused)||fade)sync();
   },
   sync(manual=false){
     if(manual)allowed=true;
     sync(manual);repaint();
   },
   toggle(){
     const key=pick();
     j.music=!j.music||blocked===key||error===key;
     allowed=true;sync(true);repaint();
   },
   skip(dir){advance(dir<0?-1:1,true);},
   attach(host,paint){panel={host,paint};repaint();},
   seek(n,key=pick()){
     if(Number.isFinite(n)&&front&&front.key===key&&key===pick()&&Number.isFinite(front.audio.duration))
       front.audio.currentTime=Math.min(front.audio.duration,Math.max(0,n));
   },
   state(){
     const key=pick(),a=front?.key===key?front.audio:null;
     return {key,requested:!!j.music,blocked:blocked===key,error:error===key,muted:muted||!volume,
       playing:!!a&&!a.paused&&!front.pending,pending:!!a&&front.pending,
       seconds:a?.currentTime||0,duration:a?.duration||recordings[key][2]||0};
   }
 };
}

// A private style boundary protects the old settings layout in both the
// resizable desktop window and the original narrow mobile drawer.
const palette={
 day:['#779fa7','#ffdaa1','#265962','#17404b','#ffedc2'],
 pages:['#968277','#ffd99d','#815143','#4a3740','#fff1c2'],
 lake:['#263856','#a8a4c1','#2b455b','#15263e','#ffdd95'],
 laps:['#728caa','#ffe4be','#1c647d','#133858','#f6c368'],
 stars:['#172e57','#536497','#193453','#0d203d','#ffe9a2']
};
const skin=`
 :host{display:block;max-width:100%;width:100%;min-width:0;box-sizing:border-box;padding:0;contain:inline-size;container-type:inline-size;text-align:start;}
 *{box-sizing:border-box}
 .case{color:#f7f7ef;background:var(--deep);border-radius:16px;overflow:hidden;font:inherit;line-height:1.3;box-shadow:inset 0 0 0 1px #ffffff20}
 header{display:grid;grid-template-columns:minmax(102px,29%) 1fr;gap:18px;align-items:center;padding:15px 18px 9px 15px}
 svg{display:block;max-width:100%;fill:currentColor}
 .sleeve{width:100%;height:auto;max-height:158px;aspect-ratio:1;overflow:hidden;border-radius:8px}
 .title{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:5px}
 strong{font-size:1.21rem;line-height:1.15;font-weight:650;letter-spacing:-.02em;overflow-wrap:anywhere}
 .series{font-size:.72rem;letter-spacing:.085em;color:var(--sun);font-weight:600}
 .status{font-size:.77rem;color:#efefecda;min-height:1.05em}
 .line{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:8px 19px;width:100%}
 .level{display:flex;align-items:center;gap:7px;max-width:170px;min-width:112px;flex:1}
 .level svg{width:19px;flex:none;opacity:.9}
 .transport{display:flex;align-items:center;gap:10px;margin-top:4px}
 button,input,select{font:inherit;color:inherit;margin:0}
 button{height:40px;width:40px;display:grid;place-items:center;cursor:pointer;background:none;border:0;border-radius:50%;padding:0}
 button:hover{background:#ffffff20}
 button svg{width:18px;height:18px}
 button.primary{color:var(--deep);background:#fff7df;width:44px;height:44px}
 button.primary:hover{background:var(--sun)}
 :focus-visible{outline:2px solid var(--sun);outline-offset:2px}
 .timeline{display:flex;align-items:center;gap:10px;padding:0 18px 7px;font-size:.735rem;font-variant-numeric:tabular-nums;direction:ltr;color:#fbf7e5de}
 input{height:24px;min-width:0;flex:1;width:100%;accent-color:var(--sun);cursor:pointer}
 .mode{display:flex;align-items:center;gap:12px;padding:9px 17px 12px;background:#0002;border-top:1px solid #fff2;font-size:.87rem}
 .mode label{font-weight:500;color:#fff}
 select{background:var(--deep);border:1px solid #fff4;border-radius:8px;height:36px;cursor:pointer;padding:2px 7px 2px 9px;min-width:0;flex:1}
 kbd{font:inherit;opacity:.78;padding:3px 7px;border:1px solid #fff5;border-radius:5px}
 @container(max-width:350px){
   header{gap:11px;padding:12px 10px 6px;grid-template-columns:29% 1fr}
   .series{font-size:.68rem;letter-spacing:.04em}
   strong{font-size:1.06rem}
   .transport{gap:5px}
   .mode{gap:8px;padding-inline:11px}
   kbd{display:none}
 }
 @container(max-width:242px){
   .sleeve,.mode label{display:none}
   header{grid-template-columns:1fr}
   .title{align-items:center}
 }
 .cuts{padding:10px 14px 16px}
 .cuts h3{font-size:.77rem;font-weight:600;color:var(--sun);margin:9px 3px 7px;letter-spacing:.08em}
 .cuts button{display:grid;grid-template-columns:28px 1fr auto;gap:7px;align-items:center;justify-items:start;width:100%;height:auto;min-height:43px;text-align:start;overflow-wrap:anywhere;border-radius:8px;padding:8px;font-size:.9rem}
 .cuts button[aria-current]{color:var(--sun);background:#0002}
 .cuts small{font-variant-numeric:tabular-nums;font-size:.77rem;opacity:.85}
 .cuts .index{text-align:center;font-family:Georgia,serif;font-style:italic;letter-spacing:.025em}
 .cuts .index svg{width:13px;height:15px}
 :host([data-album118]) .case{box-shadow:0 8px 22px #0d223322}
 :host([data-album118]) details{background:#0002}
 @container (min-width:760px){
  :host([data-album118]) .case:has(details[open]){display:grid;grid-template-columns:minmax(310px,.84fr) minmax(0,1.16fr)}
  :host([data-album118]) .case:has(details:not([open])){max-width:610px;margin-inline:auto}
  :host([data-album118]) .cuts{padding:5px 12px 10px}
  :host([data-album118]) .cuts button{min-height:37px;padding:7px 9px}
  :host([data-album118]) .cuts h3{margin:7px 7px 6px}
  .player{grid-column:1;min-width:0}
  :host([data-album118]) details{border:0;border-left:1px solid #ffffff26}
  :host([data-album118]) summary{padding-top:21px;font-weight:650}
  :host([data-album118]) header{grid-template-columns:minmax(98px,32%) minmax(0,1fr);padding:17px;gap:13px}
  :host([data-album118]) .line{gap:7px}
  :host([data-album118]) .mode{padding:7px 14px 9px}
 }
 @media(forced-colors:active){button,.case{border:1px solid ButtonText}}
`;
function sleeve(){
 // One continuous waterfront drawing. All colours come from the active cue.
 const screens=Array.from({length:13},(_,i)=>'<path d="M'+(58+i*6)+' 90v27" stroke="var(--sun)" stroke-width="1.65"/>').join('');
 const stars=Array.from({length:18},(_,i)=>'<circle cx="'+(10+i*37%167)+'" cy="'+(9+i*19%61)+'" r="'+(i%5?1:1.65)+'" fill="var(--sun)"/>').join('');
 return `<svg class="sleeve" viewBox="0 0 192 192" aria-hidden="true">
   <defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="var(--sky)"/><stop offset=".66" stop-color="var(--air)"/><stop offset="1" stop-color="var(--sea)"/>
   </linearGradient></defs>
   <rect width="192" height="192" fill="url(#dawn)"/>
   <g id="stars">${stars}</g>
   <circle cx="130" cy="55" r="24" fill="var(--sun)"/>
   <path d="M0 94Q12 78 23 92T40 92L51 88H88L112 92Q130 102 148 91T170 93Q182 85 192 78V124H0Z" fill="var(--sea)" opacity=".65"/>
   <path d="M0 106H33L41 102H152L170 111H192V125H0Z" fill="var(--deep)" opacity=".65"/>
   <g id="pavilion" fill="var(--deep)">
   <path d="M38 82L76 69H111L153 82V87H38Z"/><path d="M46 86H146V91H46ZM54 90H141V117H54Z"/>
   ${screens}<path d="M47 117H148V120H47ZM42 121H152V124H42Z"/>
   <path d="M0 121H44V123H0ZM152 121H192V123H152Z"/>
   </g>
   <path d="M0 125H192V192H0Z" fill="var(--sea)" opacity=".7"/>
   <use href="#pavilion" transform="translate(1 222) scale(1 -.77)" opacity=".55"/>
   <path d="M16 127H72M99 129H146M56 135H81M106 137H172M21 143H107M71 153H129M3 157H17M135 163H183M32 171H74M78 177H108" stroke="var(--air)" stroke-width="1.6" opacity=".8"/>
   <path d="M113 133H152M119 142H141M109 148H139M124 159H133M121 171H139M125 178H128" stroke="var(--sun)" stroke-width="2.4" opacity=".83"/>
 </svg>`;
}
const glyph=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
export function scorePanel(body,music,s,j,say,apply,save,travel,standalone=false){
 const host=document.createElement('section');
 if(standalone)host.setAttribute('data-album118','');
 host.dataset.score118='';host.setAttribute('aria-label',say('水庭回声','Courtyard Echoes'));
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>${skin}${trailSkin118}</style>
 <div class="case"><div class="player">
  <header>${sleeve()}
  <div class="title">
    <span class="series"></span>
    <strong aria-live="polite"></strong>
    <span class="status"></span>
    <div class="line"><div class="transport" dir="ltr">
      <button type="button" id="prev">${glyph('M4 5h3v14H4zm16 0v14L8 12z')}</button>
      <button type="button" class="primary" id="toggle" data-play118></button>
      <button type="button" id="next">${glyph('M17 5h3v14h-3zM4 5l12 7-12 7z')}</button>
    </div>
    <label class="level">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2z"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>
      <input id="volume" type="range" min="0" max="100" step="1"/>
    </label>
    </div>
  </div></header>
  <div class="timeline"><span id="time">0:00</span><input type="range" min="0" step=".05" value="0"/><span id="total"></span></div>
  <div class="mode"><label for="cue"></label><select id="cue"></select><kbd>B</kbd></div></div>
 </div>`;
 const pick=q=>root.querySelector(q);
 const current=pick('strong'),status=pick('.status'),selector=pick('select'),button=pick('#toggle');
 const level=pick('#volume'),progress=pick('.timeline input'),time=pick('#time'),total=pick('#total');
 const tracks=Object.keys(recordings);
 const label=(node,copy)=>{node.title=copy;node.setAttribute('aria-label',copy);};
 label(pick('#prev'),say('上一曲','Previous track'));label(pick('#next'),say('下一曲','Next track'));
 label(level,say('音乐音量','Music volume'));
 level.value=String(Math.round(s.prefs.music*100));
 level.oninput=()=>{s.prefs.music=Number(level.value)/100;level.setAttribute('aria-valuetext',level.value+'%');apply();};
 label(progress,say('播放进度','Playback position'));
 pick('.mode label').textContent=say('选曲','Program');
 pick('kbd').title=say('漫游中按 B 开关音乐','Press B while walking to toggle music');
 for(const key of programs)selector.add(new Option(programName(key,say),key));
 const songButtons=[];
 if(standalone){
   const cuts=document.createElement('div'),title=document.createElement('h3');
   cuts.className='cuts';title.textContent=say('校园原声 · 07:58','ORIGINAL SCORE · 07:58');cuts.append(title);
   album.forEach((key,i)=>{
     const b=document.createElement('button');
     b.type='button';b.dataset.track=key;
     const n=document.createElement('small'),name=document.createElement('span'),len=document.createElement('small');
     n.className='index';n.setAttribute('aria-hidden','true');
     name.textContent=programName(key,say);len.textContent=mmss(recordings[key][2]);
     b.append(n,name,len);b.onclick=()=>select(key);
     songButtons.push({n,b,key,num:'0'+(i+1)});cuts.append(b);
   });
   pick('.player').append(cuts);
 }
 let shown='',prior='',drag='';
 function paint(){
   const {key,blocked,muted,error,requested,pending,playing,seconds,duration}=music.state();
   if(shown!==key){
     shown=key;
     const idx=tracks.indexOf(key);
     const colors=palette[key]||palette.pages;
     ['sky','air','sea','deep','sun'].forEach((name,i)=>host.style.setProperty('--'+name,colors[i]));
     pick('#stars').style.opacity=key==='stars'?1:key==='lake'?.48:0;
     pick('.series').textContent=idx<5?say('水庭回声','COURTYARD ECHOES')+'   /   0'+(idx+1):say('原版曲目','ORIGINAL PAIR');
     current.textContent=programName(key,say);
   }
   const view=[key,blocked,muted,error,requested,pending,playing,s.prefs.track].join('/');
   if(prior!==view){
     prior=view;
     selector.value=s.prefs.track;
     for(const song of songButtons){
       if(song.key===key){
         song.b.setAttribute('aria-current','true');
         if(playing)song.n.innerHTML=glyph('M2 10h4v8H2zm8-6h4v16h-4zm8 3h4v10h-4z');else song.n.textContent=song.num;
       }else{song.b.removeAttribute('aria-current');song.n.textContent=song.num;}
     }
     const on=requested&&!blocked&&!error;
     button.innerHTML=on?glyph('M5 4h5v16H5zm9 0h5v16h-5z'):glyph('M6 3v18l15-9z');
     label(button,on?say('暂停音乐','Pause music'):say('播放音乐','Play music'));
     button.setAttribute('aria-pressed',String(on));
     status.textContent=error?say('未能载入，请重试','Could not load. Retry playback.'):
        blocked?say('点按播放','Tap to play'):muted?say('已静音，请检查声音设置','Muted in sound settings'):
        pending?say('正在载入','Loading'):playing?say('正在播放','Now playing'):say('已暂停','Paused');
     const toggle=body.querySelector('[data-music118]');
     if(toggle)toggle.setAttribute('aria-pressed',String(requested));
   }
   if(!drag){
     progress.max=String(duration);progress.disabled=!duration||!(playing||seconds>0);
     progress.value=String(seconds);
     time.textContent=mmss(seconds);total.textContent=duration?mmss(Math.round(duration)):'–:––';
     progress.setAttribute('aria-valuetext',time.textContent+' / '+total.textContent);
   }
 }
 function select(track){
   s.prefs.track=track;j.music=true;apply();music.sync(true);save();
 }
 selector.onchange=()=>select(selector.value);
 button.onclick=()=>{music.toggle();save();};
 for(const dir of [-1,1])pick(dir===1?'#next':'#prev').onclick=()=>{
   if(s.prefs.track==='album'){j.music=true;music.skip(dir);save();return;}
   const ix=tracks.indexOf(music.state().key);select(tracks[(ix+dir+tracks.length)%tracks.length]);
 };
 // An album can advance between grabbing the thumb and releasing it.
 progress.oninput=()=>{drag||=shown;time.textContent=mmss(+progress.value);};
 progress.onchange=()=>{music.seek(+progress.value,drag||shown);drag='';paint();};
 progress.onpointercancel=progress.onblur=()=>{drag='';paint();};
 if(travel){
   host.itinerary=itinerary118(pick('.case'),s,say,travel);
   if(standalone)pick('details').open=true;
 }
 body.append(host);music.attach(host,paint);
 return host;
}
