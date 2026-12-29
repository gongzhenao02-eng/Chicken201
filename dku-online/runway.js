
"use strict";
const $=q=>document.querySelector(q);
const spots={
 lib:{n:"Library",cn:"图书馆",i:"01",pos:[-125,83,-109],door:[-108,-49],desc:"Layered glass and a cantilevered reading volume. Start here if you want to build something together.",event:"Prototype playtest",time:"Saturday · 3:00 pm · Library Game Studio",detail:"Bring something unfinished or volunteer to play a classmate’s build.",person:"alex"},
 gym:{n:"Sports Complex",cn:"综合体育馆",i:"02",pos:[142,69,77],door:[65,75],desc:"A broad sports hall with folded stone volumes and tall strips of glass.",event:"Friday Rally Club",time:"Friday · 6:30 pm · 4F Table Tennis Courts",detail:"A casual table-tennis meetup. Beginners welcome.",person:"sam"},
 water:{n:"Water Pavilion",cn:"湖心亭",i:"03",pos:[-143,38,114],door:[-63,118],desc:"A low pavilion along the water. Follow the raised platform and find a quiet spot.",event:"Sketch by the water",time:"Sunday · 4:00 pm · Pavilion deck",detail:"Grab a notebook and join a short drawing session by the pool.",person:"lin"},
 community:{n:"Community Center",cn:"社区中心",i:"04",pos:[121,78,-102],door:[96,-32],desc:"A deep opening frames a glazed atrium facing the campus paths.",event:"Calculus sprint",time:"Thursday · 7:00 pm · Community Center",detail:"A 45-minute focus session followed by a coffee break.",person:"mei"}
};
const chapters=[
 {id:"",short:"South Gate Tower",title:"DKU <em>Online</em>",k:"South Gate Tower · 南门",desc:"",z:0},
 {id:"lib",short:"Library",title:"Library<br><em>after hours.</em>",k:"01 / Library · 图书馆",desc:"Walk toward the glass reading rooms and find someone to build with.",z:280},
 {id:"gym",short:"Sports Complex",title:"The next<br><em>rally.</em>",k:"02 / Sports Complex · 综合体育馆",desc:"Glowing fins mark the Sports Complex. Find a doubles partner on the fourth floor.",z:560},
 {id:"water",short:"Water Pavilion",title:"Pause<br><em>by the water.</em>",k:"03 / Water Pavilion · 湖心亭",desc:"A low roof over still water. Take a sketchbook and slow down.",z:840},
 {id:"community",short:"Community Center",title:"Find your<br><em>people.</em>",k:"04 / Community Center · 社区中心",desc:"The open atrium is a meeting spot. Pick up a study session or head to the campus board.",z:1120}
];
const isMobile=document.body.classList.contains('runway-mobile');
const $stage=$("#stage"),canvas=$("#runway"),g=canvas.getContext("2d"), reduced=matchMedia("(prefers-reduced-motion: reduce)");
let W=1,H=1,viewX=0,pointerX=0,active=-1,raf=0,boosted=false,fx=[],transit=null;
function go(n){n=Math.min(4,Math.max(0,n));const top=n/4*span();transit=n;window.scrollTo({top,behavior:reduced.matches?"instant":"smooth"});schedule()}
function span(){return Math.max(1,$stage.offsetHeight-$stage.querySelector(".view").offsetHeight)}
function progress(){return Math.min(1,Math.max(0,scrollY/span()))}
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=Math.max(1,r.width);H=Math.max(1,r.height);canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);g.setTransform(d,0,0,d,0,0);schedule()}
function renderOverlay(){
 const p=chapters[active], s=p.id?spots[p.id]:null, side=active>0&&active%2===1;
 const desc=p.desc;
 document.body.classList.toggle("arrival-active",active===0);
 $stage.querySelector(".view").classList.toggle("arrival",active===0);
 $("#shade").classList.toggle("right",side);$("#copy").classList.toggle("right",side);$("#watermark").hidden=active!==0;
 $("#copy").innerHTML='<p class="tiny kicker">'+p.k+'</p>'+(active===0?'<h1>'+p.title+'</h1>':'<h2>'+p.title+'</h2>')+(desc?'<p class="desc">'+desc+'</p>':'')+(s?'<p class="stop-meta">Demo plan / '+s.event+'<br>'+s.time+'</p>':'')+'<div class="go">'+(s?'<button class="primary" data-events>Events ↗</button>'+'<button class="secondary" data-step="1">'+(active===4?'Campus board ↓':'Next landmark ↓')+'</button>':'<a class="primary enter-campus" href="./native/">Enter DKU World</a><button class="secondary" data-step="1">Preview campus stops</button>')+'</div>';
 $("#position").textContent=p.short+" · Stop "+(active+1)+" of "+chapters.length;
 $("#rail").innerHTML='<span class="count tiny">Campus stops</span>'+chapters.map((q,i)=>'<button data-go="'+i+'" aria-label="Stop '+i+': '+q.short+'" aria-current="'+(i===active)+'">'+String(i).padStart(2,"0")+'</button>').join("");
 arrival(p.id);
 const previous=$('[data-step="-1"]');if(previous)previous.disabled=active===0;
}
const views=[isMobile?'avenue-mobile':'avenue-desktop','stop-library','stop-sports','stop-water','stop-community'];
const images=new Map();
function fetchFrame(i){
 if(images.has(i))return images.get(i);
 const img=new Image();img.onload=schedule;img.onerror=schedule;
 img.src='./assets/'+views[i]+'.jpg';images.set(i,img);return img;
}
function ready(i){const a=images.get(i);return a?.complete&&a.naturalWidth?a:null}
function paintFrame(image,alpha=1,z=1){
 const k=Math.max(W/image.width,H/image.height)*z;
 const a=image.width*k,b=image.height*k;
 g.save();g.globalAlpha=alpha;
 g.drawImage(image,(W-a)*.5+viewX*.65,(H-b)*.5,a,b);
 g.restore();
}
function photo(t,p){
 const from=Math.floor(p*4), to=Math.min(4,from+1), cross=p*4-from;
 const base=ready(0);
 g.clearRect(0,0,W,H);
 if(!base)return; // Bright CSS background remains visible while the image decodes.
 let a=ready(from)||base,b=ready(to);
 paintFrame(a,1,1.028+(reduced.matches?0:.032*cross));
 if(b&&b!==a&&cross>.3)paintFrame(b,Math.min(1,(cross-.3)/.66),1.028);
 fx=fx.filter(f=>t-f.start<1200);
 for(const f of fx){
   const t0=(t-f.start)/1200;
   for(let i=0;i<3;i++){
     const z=t0-i*.10;if(z<0)continue;
     g.beginPath();g.ellipse(f.x,f.y,5+z*67,3+z*24,0,0,Math.PI*2);
     g.strokeStyle='rgba(213,244,255,'+(.83*(1-z))+')';g.lineWidth=1.25;g.stroke();
   }
 }
}
fetchFrame(0);
if('requestIdleCallback' in window)requestIdleCallback(()=>fetchFrame(1),{timeout:1800});
else setTimeout(()=>fetchFrame(1),750);
function schedule(){if(!raf)raf=requestAnimationFrame(t=>{raf=0;draw(t)})}
function draw(t){
 const p=progress(), actual=Math.round(p*4);if(active!==actual){active=actual;renderOverlay()}
 if(transit!==null&&Math.abs(p-transit/4)<.009)transit=null;
 fetchFrame(Math.min(4,Math.floor(p*4)));if(p>.025)fetchFrame(Math.min(4,Math.ceil(p*4)));
 viewX=reduced.matches?0:viewX+(pointerX-viewX)*.14;photo(t,reduced.matches?actual/4:p);
 if((!reduced.matches&&Math.abs(pointerX-viewX)>.08)||fx.length)schedule()
}
function board(){transit=null;$("#board").scrollIntoView({behavior:reduced.matches?"instant":"smooth"})}
canvas.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&!reduced.matches){pointerX=(e.clientX/W-.5)*15;schedule()}});
canvas.addEventListener("pointerleave",()=>{pointerX=0;boosted=false;schedule()});
canvas.addEventListener("pointerdown",e=>{if((e.pointerType==="mouse"&&e.button!==0)||reduced.matches)return;const r=canvas.getBoundingClientRect(),y=e.clientY-r.top;if(y<H*.51)return;fx.push({x:e.clientX-r.left,y,start:performance.now()});fx=fx.slice(-5);schedule()});
for(const k of ["pointerup","pointercancel"])window.addEventListener(k,()=>{if(boosted){boosted=false;schedule()}},{passive:true});
window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",resize);
const campusRoutes={left:'./native/?app=explore',right:'./native/?app=market',up:'./native/?app=map',down:'./native/?app=profile'};
const atArrival=()=>active===0&&window.scrollY<12&&!$("#dialog").open;
const navigate=d=>location.assign(campusRoutes[d]);
window.addEventListener("keydown",e=>{
 if(e.defaultPrevented||e.target.closest(":where(input,textarea,button,dialog,a,[contenteditable])")||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const direction={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"}[e.key];
 if(direction&&atArrival()){e.preventDefault();navigate(direction);return}
 if(e.key==="PageDown"||e.key==="PageUp"){e.preventDefault();const n=(transit??active)+(e.key==="PageDown"?1:-1);if(n>4)board();else go(n)}
});
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.go!==undefined)go(+d.go);
 else if(d.step){const n=(transit??active)+Number(d.step);if(n>4)board();else go(n)}
 else if("board" in d)board();
 else if('events' in d)location.assign('./native/?app=events');
 else if(d.open==='plans')location.assign('./native/?app=calendar');
 else if(d.open==='inbox')location.assign('./native/?app=messages');
});

// Trackpads report content scrolling: swiping fingers left produces positive deltaX.
let sideways=0,lastSideScroll=0;
$stage.querySelector('.view').addEventListener('wheel',e=>{
 if(!atArrival()||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)<Math.abs(e.deltaY)*1.3||!e.deltaX)return;
 e.preventDefault();
 const now=performance.now();if(now-lastSideScroll>190||Math.sign(e.deltaX)!==Math.sign(sideways))sideways=0;
 lastSideScroll=now;sideways+=e.deltaX*(e.deltaMode===1?14:e.deltaMode===2?innerWidth:1);
 if(Math.abs(sideways)>=52){const way=sideways>0?'left':'right';sideways=0;navigate(way);}
},{passive:false});
window.DKUGestures.bind($stage.querySelector('.view'), {
 enabled:atArrival,
 onSwipe:navigate
});

resize();draw(performance.now());
