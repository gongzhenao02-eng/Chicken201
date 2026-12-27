// The two sides only meet while their dedicated lake panels are open. No
// account, journal, screen coordinates, browser history, or server transport.
const style121=`
#lake121{box-sizing:border-box;width:100%;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;color:#fff5dc;background:#081c2a;border-radius:16px;padding:clamp(10px,2vw,20px);border:1px solid #346064;font:15px/1.65 var(--wj-body,system-ui,sans-serif)}
#lake121 *{box-sizing:border-box}
#lake121 [hidden]{display:none!important}
#lake121 .lk-bar,#lake121 .lk-keys{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
#lake121 .lk-bar{justify-content:space-between;letter-spacing:.03em;font-size:14px;line-height:1.5}
#lake121 .lk-side{color:#f9d591;font-weight:600}
#lake121 .lk-link{color:#a3d6d0;font-size:13px}
#lake121 .lk-link:before{content:'';display:inline-block;width:7px;height:7px;margin-right:7px;border-radius:50%;background:#77919b}
#lake121[data-link=paired] .lk-link:before{background:#90eed6;box-shadow:0 0 8px #a6ffdc}
#lake121[data-link=solo] .lk-link:before{background:#ffcf77}
#lake121 canvas{display:block;width:100%;height:auto;aspect-ratio:1000/520;touch-action:none;cursor:crosshair;border-radius:10px;border:1px solid #315e6b;box-shadow:0 5px 30px #020a112e}
#lake121 .lk-copy{font-size:clamp(15px,1.5vw,17px);color:#f3f4e7;white-space:pre-line;line-height:1.65}
#lake121 .lk-keys{margin-top:1px}
#lake121 .lk-keys button{display:block;min-height:44px;border-radius:9px;text-align:center;background:#163e4a;border:1px solid #42606a;color:#cbe9e7;padding:9px 14px;font:600 14px/1.45 var(--wj-body,system-ui,sans-serif);max-width:100%;white-space:normal;cursor:pointer;margin:0}
#lake121 .lk-keys .lk-main{color:#182c35;background:#f7d799;border-color:#f9e3ac;flex:1 1 auto}
#lake121 .lk-keys button:hover{filter:brightness(1.09)}
#lake121 :focus-visible{outline:2px solid #ffe6ab;outline-offset:3px}
#lake121 .lk-note{font-size:12px;line-height:1.6;color:#a4c4c8}
#lake121[data-stage="answer"] .lk-copy{font-family:"Kaiti SC",KaiTi,Georgia,serif;text-align:center;color:#ffe4ad;font-size:clamp(19px,2.3vw,24px)}
@media(max-width:480px){#lake121 .lk-keys button{padding:8px 11px;font-size:13px}#lake121{gap:10px}}
`;
const W=1000,H=520,turn=Math.PI*2;
const valid=n=>Number.isFinite(n)&&n>=0&&n<=1;
function node(parent,tag,cls='',s=''){
 const el=document.createElement(tag);
 el.className=cls;el.textContent=s;parent.append(el);return el;
}
function stroke(c,points,color,width=2){
 c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function disk(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,turn);c.fillStyle=color;c.fill();
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 disk(c,x,y,r,g);
}
function gradient(c,top,bottom,...colors){
 const g=c.createLinearGradient(0,top,0,bottom);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
// Draw the opposite bank once. Four curved roofs, two lights at the library,
// one red gallery window. Break the reflection into short strips of ink.
function night(){
 const sheet=document.createElement('canvas');
 sheet.width=W;sheet.height=H;
 const c=sheet.getContext('2d');
 c.lineJoin=c.lineCap='round';
 let seed=121;
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const seg=(x,y,a,b,color,w)=>stroke(c,[[x,y],[a,b]],color,w);
 const water=207;
 box(0,0,W,H,gradient(c,0,water,'#07142c','#103556','#21637b','#91bdaf'));
 glow(c,727,62,180,'#97e2f532');
 for(let i=0;i<215;i++){
  const x=rand()*W,y=rand()*151,r=.22+Math.pow(rand(),4)*1.4;
  disk(c,x,y,r,rand()<.22?'#ffe7ae':'#b3dbe4aa');
  if(r>1.52)glow(c,x,y,11,'#d6fffa60');
 }
 glow(c,727,62,68,'#ffdf9d87');disk(c,727,62,21,'#ffefc2');
 for(let i=0;i<34;i++)disk(c,715+rand()*23,51+rand()*22,rand()*3,'#e6a75429');
 for(let i=0;i<146;i++){
  const x=rand()*1040,y=82+Math.sin(.015*x)*19+rand()**2*40;
  seg(x,y,x-8-rand()*80,y+3,'#b0d2d914',.7+rand()*4);
 }
 for(let i=0;i<140;i++){
  const x=i*8,h=12+Math.floor(rand()*28);box(x,180-h,10,h,'#264e63');
 }
 // The tapering silver landmark.
 for(let j=0;j<5;j++){
  const x=320+j*4;
  seg(x-3,168,332-j*2,42,'#91b8c1',2);
  seg(x-2,163,331-j*2,43,'#3c7286',1.3);
 }
 glow(c,328,41,11,'#fce6a996');disk(c,328,41,1.7,'#fff7ba');
 function quad(x,y,w,n,col){
  const cell=w/n;
  box(x,y,w,water-y,'#10283e');
  box(x-4,y-2,w+8,4,'#8dbab8');
  for(let row=0;row<4;row++){
   const Y=y+3+row*20;
   for(let j=0;j<n;j++){
    const X=x+j*cell;
    const hot=col===1&&j===n-3&&row===1 || col===2&&row===2&&(j===3||j===4);
    const color=hot?(col===1?'#ff8e61':'#ffe29b'):rand()>.86?'#c7ba8a':'#306379';
    box(X+2,Y,cell-3,16,color);
    box(X+2,Y,cell-3,3,'#201d2b50');
    box(X+cell/2,Y,1,18,'#0a2234');
    box(X,Y,1.8,19,'#75a7b2');
    if(hot)glow(c,X+cell/2,Y+10,39,col===1?'#ff774870':'#ffe28460');
   }
   box(x-3,Y+17,w+6,2,'#4c7183');
  }
 }
 quad(-20,124,161,10,0);quad(135,104,146,8,1);
 quad(793,97,193,10,2);quad(980,118,63,4,0);
 function tree(x,h){
  seg(x,201,x-2,202-h*.85,'#092736',4);
  for(let i=0;i<26;i++){
   const j=rand(),X=x+(rand()-.5)*h*.67*Math.sin(j*Math.PI),Y=201-h+j*h*.72;
   disk(c,X,Y,4+h*rand()*.115,i<10?'#245763':'#0a3040');
  }
 }
 for(const x of [10,47,82,114,126,149,175,272,294,703,729,750,790,809,937,951,994])tree(x,34+rand()*66);
 for(let i=0;i<190;i++)disk(c,rand()*1000,194,rand()*13+5,'#123e49');
 box(0,195,W,14,'#0a2430');
 seg(0,195,W,195,'#49747c',1);
 for(let x=26;x<W;x+=65){
  glow(c,x,194,19,'#ffb85088');box(x-2,192,4,3,'#fff6ad');
 }
 // Water Pavilion, looking back towards its colonnade.
 for(let i=0;i<4;i++){
  const x=341+i*80;
  box(x,149,80,49,'#183446');
  for(let j=0;j<7;j++){
   const t=x+3+j*11;
   box(t,148,9,43,gradient(c,141,188,'#efa453','#ae7141','#2b4142'));
   box(t+2,148,2,36,'#fed38540');
  }
  for(const [dy,color,w] of [[3,'#091927',10],[0,'#e8deaf',6],[8,'#efad62',2]]){
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x-2,160+dy);
   c.bezierCurveTo(x+8,108+dy,x+72,108+dy,x+82,160+dy);c.stroke();
  }
  for(const side of [x,x+80])box(side-2,163,5,35,'#a0b4a3');
  glow(c,x+40,153,43,'#f9b66454');
 }
 for(const x of [229,648]){
  seg(x,194,x+124,194,'#bb9465',4);
  seg(x,181,x+124,181,'#e2b373',1.6);
  for(let i=0;i<=9;i++)box(x+i*13.5,181,2,13,'#8e917b');
 }
 box(332,196,338,12,'#0b1a29');box(331,195,340,3,'#fee19b');
 // Each strip samples the skyline above the horizon at a different offset.
 for(let y=0;y<water;y+=2){
  const d=(rand()-.5)*(2+y*.16);
  c.drawImage(sheet,0,water-y-2,W,2,d,y+water,W,2);
 }
 box(0,water,W,H-water,gradient(c,water,H,'#12445d5e','#083249c4','#06263bfa','#04172aff'));
 for(let i=0;i<1850;i++){
  const x=rand()*W, t=rand(),y=water+Math.pow(t,1.45)*(H-water);
  const lit=Math.abs(x-727)<10+t*rand()*52||x>335&&x<667&&y<255;
  seg(x,y,x+2+rand()*(4+t*19),y,lit?'#f4d9a258':'#69bfc324',.5+rand()*1.5);
 }
 for(const side of [0,W]){
  const dir=side?-1:1;
  for(let i=0;i<130;i++){
   const x=side+dir*Math.pow(rand(),2)*158,h=24+rand()*(143-Math.abs(side-x)*.8);
   const bend=(rand()-.45)*42+dir*16;
   c.beginPath();c.moveTo(x,H);c.quadraticCurveTo(x+3,H-h*.7,x+bend,H-h);
   c.strokeStyle=i%5===0?'#285763':'#041522';c.lineWidth=rand()*3+1;c.stroke();
   if(i%9===0)seg(x+bend,H-h,x+bend*1.08,H-h-10,'#6b6245',3);
  }
 }
 return sheet;
}

// Canonical gestures are in lake space. Pointer coordinates never leave
// this element. The final sentence is ink in the story, not partner chat.
const targets=[[653,438],[546,338],[734,305]];
const leafInk=[
 'M653 438 Q659 398 641 368',
 'M641 368 Q575 361 546 338 Q540 319 559 311 Q573 283 586 293 Q599 267 619 283 L630 304',
 'M630 304 Q631 270 648 278 Q677 254 690 279 Q711 267 718 290 Q731 287 734 305 Q712 342 641 368',
 'M641 368 Q579 330 557 319 M641 368 Q604 322 583 294 M641 368 Q627 347 612 292 M641 368 Q649 310 650 281 M641 368 Q666 333 688 284 M641 368 Q681 339 717 294'
];
const gold='#ffe192',pale='#ecfff9';
function oval(c,x,y,w,h,color,line=2){
 c.strokeStyle=color;c.lineWidth=line;c.beginPath();c.ellipse(x,y,w,h,0,0,turn);c.stroke();
}
function nib(c,x,y,color,r=5){
 glow(c,x,y,r*5,color+'9a');disk(c,x,y,r,color);
}
function sun(c,p){
 const x=371,y=349;
 c.save();c.translate(x,y);c.lineWidth=4;c.strokeStyle=pale;
 c.shadowColor='#bcfafc';c.shadowBlur=8;
 if(p>0){
  const end=turn*Math.min(1,p*2.4)-Math.PI/2;
  c.beginPath();c.arc(0,0,42,-Math.PI/2,end);c.stroke();
  if(p<.42)nib(c,42*Math.cos(end),42*Math.sin(end),pale,4);
 }
 for(let i=0;i<10;i++){
  const a=turn*i/10-.1,b=Math.min(1,(p-.42)*18-i);
  if(b<=0)break;
  const r=55+b*(i%3===1?13:18);
  stroke(c,[[54*Math.cos(a),54*Math.sin(a)],[r*Math.cos(a),r*Math.sin(a)]],pale,4);
  if(b<1)nib(c,r*Math.cos(a),r*Math.sin(a),pale,4);
 }
 if(p>=.98)nib(c,0,0,pale,5);
 c.restore();
}
function leaf(c,count,show,paths){
 c.save();c.strokeStyle=gold;c.lineWidth=4;
 c.shadowColor='#ffc54b';c.shadowBlur=7;
 for(let i=0;i<count;i++)c.stroke(paths[i]);
 if(count===3){
  c.lineWidth=1.65;c.stroke(paths[3]);
  c.fillStyle='#ffc25025';c.fill(paths[4]);
 }
 c.restore();
 if(show){
  const [x,y]=targets[count];
  glow(c,x,y,48,'#ffba5154');
  disk(c,x,y,20,'#092038');oval(c,x,y,20,20,gold,2);
  c.fillStyle=gold;c.font='bold 24px system-ui';c.textAlign='center';
  c.fillText(String(count+1),x,y+8);
 }
}
function write(c,words,fraction){
 // Leave both drawings barely visible under the sentence.
 c.fillStyle='rgba(2,16,30,'+(.83*Math.min(1,fraction*5))+')';c.fillRect(0,211,W,H-211);
 c.font='56px "Kaiti SC",KaiTi,"STKaiti","Noto Serif CJK SC",Georgia,serif';
 const width=Math.min(874,c.measureText(words).width),left=(W-width)/2;
 const tip=left+fraction*(width+16);
 c.save();c.beginPath();c.rect(left-12,248,tip-left+12,150);c.clip();
 c.fillStyle=pale;c.textAlign='left';c.shadowColor='#8cd6cd';c.shadowBlur=8;
 c.fillText(words,left,362,width);c.restore();
 if(fraction<1)nib(c,tip,346+Math.sin(fraction*104)*17,pale,4);
 else nib(c,tip+5,356,pale,3);
}

// One anonymous pair per experiment. A new visitor cannot advance an
// existing pair. The short-lived route IDs only distinguish local tabs.
export function pair121(inside,onPair,onLost,onEvent,name='water'){
 let bc,peer='',tick,last=0,paired=false;
 const id=Math.random().toString(36).slice(2,13);
 if(!id||typeof BroadcastChannel!=='function')return null;
 try{bc=new BroadcastChannel('dku-welcome121-'+name);}catch{return null;}
 function post(kind,body=null,to=peer){
  try{bc.postMessage({from:id,to,kind,body});}catch{/* fall back to solo */}
 }
 function detach(){
  const prior=paired;peer='';paired=false;if(prior)onLost();
 }
 function poll(){
  if(peer&&Date.now()-last>(paired?90000:6500))detach();
  post(!peer?(inside?'offer':'seek'):paired?'pulse':inside?'accept':'join');
 }
 bc.onmessage=({data:m})=>{
  if(!m||typeof m.from!=='string'||!/^[a-z0-9]{1,12}$/.test(m.from)||m.from===id)return;
  if(!peer&&m.to===''){
   if(inside&&m.kind==='seek')post('offer');
   if(!inside&&m.kind==='offer'){peer=m.from;last=Date.now();post('join');}
   return;
  }
  if(m.to!==id||peer&&m.from!==peer)return;
  if(inside&&m.kind==='join'){
   peer=m.from;last=Date.now();post('accept');return;
  }
  if(!peer)return;
  last=Date.now();
  if(m.kind==='bye'){detach();return;}
  if(!inside&&m.kind==='accept'){
   post('ready');if(!paired){paired=true;onPair();}return;
  }
  if(inside&&m.kind==='ready'&&!paired){paired=true;onPair();return;}
  if(paired)onEvent(m.kind,m.body);
 };
 poll();tick=setInterval(poll,1800);
 return {
  send(kind,body){if(paired)post(kind,body);},
  close(){clearInterval(tick);if(peer)post('bye');bc.onmessage=null;bc.close();}
 };
}

export function lake121(parent,{say,mode,done,back}){
 const inside=mode==='inside',motion=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const root=node(parent,'div');root.id='lake121';
 node(root,'style','',style121);
 const top=node(root,'div','lk-bar');
 node(top,'div','lk-side',inside?say('湖心亭   /   亭内','Lake Pavilion   /   Inside'):say('湖心亭   /   窗外','Lake Pavilion   /   Visitor'));
 const status=node(top,'div','lk-link');
 const canvas=node(root,'canvas');
 canvas.width=W;canvas.height=H;canvas.tabIndex=0;
 canvas.setAttribute('aria-label',inside?say('挥手后在湖面依次连接三个金色落点，也可使用下方按钮。','Wave, then join the three gold marks on the water, or use the buttons below.'):
  say('在画面中移动光点，或用方向键移动。','Move your light here with the pointer or arrow keys.'));
 const copy=node(root,'div','lk-copy');copy.setAttribute('role','status');
 const keys=node(root,'div','lk-keys'), note=node(root,'div','lk-note');
 const ctx=canvas.getContext('2d'),bank=night();
 const paths=[...leafInk,leafInk[1]+' '+leafInk[2].replace('M630 304','')].map(d=>new Path2D(d));
 const line=say('你也是来找它的吗？','Are you looking for it too?');
 const x0=.50,y0=.68;
 let phase='idle',link='waiting',dots=0,pointer=[x0,y0],started=0,lastSend=-1e4;
 let cache=[],anim=0,timeout=0,tail=0,closed=false,channel,lastFrame=0;
 function btn(id,text,fn,primary=false){
  const b=node(keys,'button',primary?'lk-main':'',text);
  b.type='button';b.dataset.lake=id;b.onclick=()=>{if(!closed)fn();};
  return b;
 }
 function later(ms,fn){
  clearTimeout(timeout);
  timeout=setTimeout(()=>{if(!closed)fn();},motion?ms:40);
 }
 function stage(next){
  clearTimeout(timeout);clearTimeout(tail);phase=next;started=performance.now();show();
 }
 function start(real){
  link=real?'paired':'solo';dots=0;cache=[];pointer=[x0,y0];stage('ready');
 }
 function solo(){
  channel?.close();channel=null;start(false);
 }
 function lost(){
  if(['ink','answer'].includes(phase)||dots===3)return;
  link='waiting';dots=0;cache=[];stage('idle');
 }
 function sendPoint(x,y,notify){
  if(!valid(x)||!valid(y))return;
  pointer=[x,y];
  const now=performance.now();
  cache.push({x:x*W,y:y*H,t:now});
  if(cache.length>72)cache.shift();
  if(notify&&link==='paired'){
   clearTimeout(tail);
   const flush=()=>{channel?.send('point',[x,y]);lastSend=performance.now();};
   if(now-lastSend>=32)flush();
   else tail=setTimeout(flush,32-(now-lastSend));
  }
  schedule();
 }
 function received(kind,p){
  if(inside){
   if(kind==='point'&&Array.isArray(p)&&p.length===2&&['ready','wave'].includes(phase))sendPoint(p[0],p[1],false);
   if(kind==='sun'&&phase==='wave')drawSun();
  }else{
   if(kind==='wave'&&phase==='ready')wave();
   if(kind==='mark'&&p===dots+1&&(phase==='leaf'||phase==='sun'))mark();
  }
 }
 function wave(){
  if(phase!=='ready')return;
  stage('wave');
  if(inside)channel?.send('wave');
  if(link==='solo')later(1200,drawSun);
 }
 function drawSun(){
  if(phase!=='wave')return;
  if(!inside)channel?.send('sun');
  cache=[];stage('sun');later(1570,()=>stage('leaf'));
 }
 function mark(){
  if(dots>=3)return;
  // A background tab may be throttled while the other side is drawing.
  if(!inside&&phase==='sun')stage('leaf');
  if(phase!=='leaf')return;
  dots++;
  if(inside)channel?.send('mark',dots);
  if(dots===3){
   started=performance.now();
   if(channel){channel.close();channel=null;link='complete';}
  }
  show();
  if(dots===3)later(1150,()=>{
   stage('ink');later(2900,()=>stage('answer'));
  });
 }
 function leave(fn){cleanup();fn?.();}
 function show(){
  const focused=keys.contains(document.activeElement);
  keys.replaceChildren();
  root.dataset.link=link;root.dataset.stage=phase;
  status.textContent=link==='solo'?say('单人复演','Solo reenactment'):
   link==='complete'?say('本机双页 · 已收笔','Two tabs · Complete'):
   link==='paired'?say('本机双页 · 已相遇','Two tabs · Connected'):
   channel?say('本机双页 · 等待对岸','Two tabs · Waiting'):say('离线','Offline');
  note.textContent=link==='solo'?say('复演中，白点按故事轨迹移动。','Solo mode. The light follows a scripted path.'):
   link==='complete'?say('落笔结束，两页已断开。','Drawing complete. The tabs have disconnected.'):
   !channel?say('浏览器无法建立本机双页连接。','Local tab pairing is unavailable in this browser.'):
   say('仅在同一浏览器、相同来源的两页间传递画面内的落点与手势。退出即断开。','Only points inside this scene and gestures pass between two same-origin tabs in this browser. Leave to disconnect.');
  switch(phase){
   case 'idle':
    copy.textContent=inside?
     (channel?say('在另一个标签页打开同一份游戏，从开场画面选择「停在湖边」。也可以一个人看完这段试片。','Open this game again in another tab and choose “Stay by the lake” on its opening screen. Or play this scene solo.'):
      say('孟姐留了这盘试片。你可以亲自试试，白点究竟会跟着谁走。','The projectionist left a test reel. See whose hand the light follows.')):
     (channel?say('把白点移过湖面。要和亭里的人相遇，请在同一浏览器的另一个标签页中进入《迎新》的湖心亭实验。','Move the light across the water. To meet someone inside, start the lake experiment in the Welcome story in another tab of this browser.'):
      say('你仍可以移动白点。要看完整的试片，请在校园内的湖心亭实验选择单人复演。','You can still move the light. To see the whole reel, choose solo mode at the lake experiment inside campus.'));
    if(inside)btn('solo',say('单人复演','Play solo'),solo,true);
    break;
   case 'ready':
    copy.textContent=inside?
     say('那粒白点横穿风吹出的水纹。站到亭下，朝它挥挥手。','A white speck moves across the ripples, against the wind. Wave to it from the pavilion.'):
     say('把白点从左移到右，再绕一圈。另一页能看见同一条轨迹。等亭里的人举手。','Move the light left, right, then around in a circle. The other tab sees your path. Watch for a wave.');
    if(inside)btn('wave',say('向白点挥手','Wave to the light'),wave,true);
    break;
   case 'wave':
    copy.textContent=inside?
     say('你举起手。倒影慢了一拍。等窗外的白点回应。','You wave. Your reflection lags behind. Wait for an answer from the other side.'):
     say('亭下有人朝你挥手。用白点画一颗小太阳。','Someone in the pavilion waved. Trace a little sun with the light.');
    if(!inside)btn('sun',say('画一颗小太阳','Draw a little sun'),drawSun,true);
    break;
   case 'sun':
    copy.textContent=say('最后一下点在圆心。跟 G 栋那张纸带上一样。','The last dot lands at the center. Just like Dex’s strip in Hall G.');
    break;
   case 'leaf':
    copy.textContent=dots===3?say('叶柄合拢。白点从太阳旁边滑了出来。','The stem closes. A white dot slips out from behind the sun.'):
     inside?say('用银杏叶回答它。依次点水上亮起的数字，或按下方按钮落笔。','Answer with a ginkgo leaf. Tap the glowing numbers in turn, or draw with the button below.'):
     say('一条金线从对岸伸来。换到亭内那一页，看看它怎么接下去。','A gold line reaches across the lake. Switch to the inside tab to finish it.');
    if(inside&&dots<3)btn('leaf',say(['落笔 · 叶柄','接上左半片','合上银杏叶'][dots],['Draw the stem','Trace the left half','Join the leaf'][dots])+'　'+(dots+1)+'/3',mark,true);
    break;
   case 'ink':
    copy.textContent=say('两边都停了手。湖面上还有一笔。','Both hands are still. The water keeps writing.');
    break;
   case 'answer':
    copy.textContent=line;
    if(inside)btn('done',say('记下这句话','Keep the question'),()=>leave(done),true);
    break;
  }
  if(inside&&link==='paired'&&['ready','wave'].includes(phase))btn('solo',say('改为单人复演','Switch to solo'),solo);
  btn('back',say('返回','Back'),()=>leave(back));
  if(focused)(keys.querySelector('.lk-main')||canvas).focus({preventScroll:true});
  schedule();
 }
 function paint(now){
  const dt=now-started;
  ctx.drawImage(bank,0,0);ctx.lineCap='round';ctx.lineJoin='round';
  const awake=phase!=='idle'&&phase!=='ready';
  // Amber sleeve in front of the centre window; the ripples echo its arc.
  disk(ctx,501,167,5,'#091829');ctx.fillStyle='#07182b';ctx.fillRect(496,172,10,23);
  if(awake){
   const d=motion&&phase==='wave'?Math.sin(dt/120)*8:2;
   stroke(ctx,[[504,175],[516,168],[517+d,155]],gold,4);
   nib(ctx,517+d,155,gold,3);
   for(let i=0;i<3;i++)oval(ctx,504,231,i*19+16,4+i*4,'#ffdfa78c',1.5);
  }
  const hovering=phase==='ready'||phase==='wave'||!inside&&phase==='idle';
  if(hovering){
   let [x,y]=pointer;
   if(motion&&link==='solo'){
    const a=Math.min(dt/2300,1)*turn;
    x=phase==='wave'?.42+.084*Math.cos(dt/270):.5+.17*Math.sin(a);
    y=phase==='wave'?.65+.125*Math.sin(dt/270):.68+.09*Math.cos(a*2);
   }
   x*=W;y*=H;
   cache=cache.filter(p=>now-p.t<1600);
   for(let i=1;i<cache.length;i++){
    const a=cache[i-1],b=cache[i];
    ctx.globalAlpha=Math.max(0,1-(now-b.t)/1600)*.77;
    if(b.t-a.t<200)stroke(ctx,[[a.x,a.y],[b.x,b.y]],pale,3);
   }
   ctx.globalAlpha=1;
   for(let i=0;i<3;i++){
    const t=motion?((now/1900+i/3)%1):(i+1)/4;
    ctx.globalAlpha=1-t;oval(ctx,x,y+2,9+50*t,3+16*t,'#dbfefe',2);
   }
   ctx.globalAlpha=1;nib(ctx,x,y,pale,6);
  }
  if(['sun','leaf','ink','answer'].includes(phase)){
   sun(ctx,phase==='sun'&&motion?Math.min(dt/1500,1):1);
   leaf(ctx,dots,inside&&phase==='leaf'&&dots<3,paths);
  }
  if(phase==='leaf'&&dots===3&&motion){
   const p=Math.min(1,dt/1000);
   nib(ctx,371-225*p,349+Math.sin(p*3.14)*39,pale,5);
  }
  if(phase==='ink'||phase==='answer')write(ctx,line,phase==='ink'&&motion?Math.min(dt/2800,1):1);
  return motion&&(hovering||phase==='sun'||phase==='ink'||(phase==='leaf'&&dots===3));
 }
 function frame(now){
  anim=0;
  if(!root.isConnected||root.closest('dialog')?.open===false){cleanup();return;}
  if(now-lastFrame<40||paint(now))schedule();
  if(now-lastFrame>=40)lastFrame=now;
 }
 function schedule(){if(!closed&&!anim)anim=requestAnimationFrame(frame);}
 function point(e){
  const r=canvas.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  if(!valid(x)||!valid(y))return;
  if(!inside&&['idle','wave','ready'].includes(phase))sendPoint(x,y,true);
  if(e.type!=='pointerdown')return;
  if(inside&&phase==='ready')wave();
  else if(!inside&&phase==='wave')drawSun();
  else if(inside&&phase==='leaf'&&dots<3){
   const [u,v]=targets[dots];
   if(Math.hypot(x*W-u,y*H-v)<=Math.max(48,W*25/r.width))mark();
  }
 }
 canvas.onpointerdown=canvas.onpointermove=point;
 canvas.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Enter'||e.key===' '){
   e.preventDefault();e.stopPropagation();if(!e.repeat)keys.querySelector('.lk-main')?.click();return;
  }
  if(inside||!['idle','wave','ready'].includes(phase))return;
  const d=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
  if(d<0)return;
  e.preventDefault();e.stopPropagation();
  const clip=n=>Math.min(1,Math.max(0,n));
  sendPoint(clip(pointer[0]+[-.02,.02,0,0][d]),clip(pointer[1]+[0,0,-.04,.04][d]),true);
 };
 function cleanup(){
  if(closed)return;
  closed=true;clearTimeout(tail);clearTimeout(timeout);cancelAnimationFrame(anim);
  channel?.close();channel=null;
  window.removeEventListener('pagehide',cleanup);root.remove();
 }
 window.addEventListener('pagehide',cleanup);
 channel=pair121(inside,()=>start(true),lost,received);
 show();
 return cleanup;
}
