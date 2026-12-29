import {identities} from './names110.mjs';
// The keepsake is not claimed until the player confirms the finished object.
// These little mechanisms are local to one attempt. Leaving keeps all clues.
const objects={
 A:{
  title:['银杏邮局 · 时刻轮',identities.A.hall+' · Time wheel'],accent:'#ffca84',base:'#4e2d26',
  guide:['对照照片背面的时间，把圆戳调到下午三点。','Set the postmark to three in the afternoon, as written on the photo.'],
  ready:['三点整。树影碰到了长椅。','Three o’clock. The shade touches the bench.'],win:['盖上圆戳','Stamp the print'],
  buttons:[['minus','−  一小时','− 1 hour'],['plus','＋  一小时','+ 1 hour']],
  move:(n,id)=>(n+(id==='plus'?1:4))%5,done:n=>n===2,art:stamp
 },
 B:{
  title:['深海水族馆 · 透光台',identities.B.hall+' · Light table'],accent:'#9ef7ec',base:'#123e51',
  guide:['翻到月牙那一面，移动透明片，让尾鳍缺口对准竖直的光线。','Flip to the crescent. Slide the film until the notch in the tail meets the light.'],
  ready:['一线光穿过尾鳍。两张照片对上了。','A glint passes through the fin. The pictures match.'],win:['合起两张相片','Join the photos'],
  buttons:[['flip','翻面','Flip'],['left','← 左移','← Left'],['right','右移 →','Right →']],
  // Five lateral stops per face. Flipping keeps the selected stop.
  move:(n,id)=>id==='flip'?(n+5)%10:n-n%5+Math.max(0,Math.min(4,n%5+(id==='right'?1:-1))),
  done:n=>n===6,art:fish
 },
 C:{
  title:['时光电影院 · 原声剪辑',identities.C.hall+' · Sound edit'],accent:'#ffc983',base:'#502436',
  guide:['每次移动半秒。把金框移到七秒片头的最后半秒，找那声轻笑。','Step by half seconds. Frame the quiet laugh in the last half second of the seven-second opening.'],
  ready:['笔帽落地。椅子停了，第二条声轨还在动。','The pen cap falls. The seat is still. The second track keeps moving.'],win:['保留这半秒','Keep this half second'],
  buttons:[['prev','←  退半秒','← 0.5 s'],['next','进半秒  →','0.5 s →']],
  move:(n,id)=>Math.max(-2,Math.min(2,n+(id==='next'?1:-1))),done:n=>n===2,art:film
 },
 D:{
  title:['颠倒钟楼 · 双城刻度',identities.D.hall+' · Two cities'],accent:'#ffdb8d',base:'#503549',
  guide:['转动红色双头指针，让两端同时搭上发亮的窗台。','Turn the red double hand until both tips touch the glowing windowsills.'],
  ready:['两扇窗接上了。她那边也有黄昏了。','The windows line up. Now the dusk reaches her side too.'],win:['按下黄铜手柄','Press the brass lever'],
  buttons:[['ccw','↶  逆时针','↶ Left'],['cw','↷  顺时针','↷ Right']],
  move:(n,id)=>(n+(id==='cw'?1:5))%6,done:n=>n===2,art:dial
 },
 E:{
  title:['午夜食堂 · 拼接台',identities.E.hall+' · Tape splice'],accent:'#ffbe8e',base:'#502d2d',
  guide:['按椅子响起的顺序接入声道。先是两声木凳，再是三声金属椅。','Splice the channels in order. Two wooden scrapes, then three metallic ones.'],
  ready:['左边两下，右边三下。齿轮咬住了磁带。','Two on the left, three on the right. The reels catch the tape.'],win:['合上磁带盒','Close the cassette'],
  buttons:[['wood','L · 木凳','L · Wood'],['metal','R · 金属椅','R · Metal'],['rewind','重排','Clear']],
  move:(n,id)=>id==='rewind'?0:id==='wood'?1:n===1||n===2?2:0,
  done:n=>n===2,art:tape
 },
 H:{
  title:['云端车站 · 往返校样',identities.H.hall+' · Route proof'],accent:'#ffe6a2',base:'#284557',
  guide:['先坐来校的车看落日，再乘返程车看月牙。留意站牌下角的凹痕。','Ride to campus for the sunset, then back for the crescent. Watch the dent along the lower edge.'],
  ready:['右下角的凹痕到了左边。两趟车经过同一站。','The dent moves from right to left. Both trains pass the same stop.'],win:['标在地图上','Mark the map'],
  buttons:[['arrive','来校  →','To campus →'],['return','←  返程','← Return']],
  move:(n,id)=>id==='arrive'?1:n===0?0:2,done:n=>n===2,art:sign
 }
};
export function objectState(a,actions=[]){
 const {buttons,move,done}=objects[a];
 let n=0;
 for(const id of actions)if(buttons.some(b=>b[0]===id))n=move(n,id);
 return {n,ready:done(n)};
}

// All SVG content comes from the mechanism, fixed labels and local geometry.
const repeat=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('');
const text=(x,y,s,c='#fff1cc',size=20)=>`<text x="${x}" y="${y}" fill="${c}" font-family="monospace" font-weight="bold" font-size="${size}" text-anchor="middle">${s}</text>`;
const disc=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const sky=(top,low)=>`<defs><linearGradient id="o109-sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs><rect width="560" height="210" fill="url(#o109-sky)"/>`;
const cross=(x,y)=>`<path transform="translate(${x} ${y})" d="M-8 0H8M0 -8V8" stroke="#654936" stroke-width="2"/>`;
function stamp(n){
 const time=n+13;
 return sky('#30222a','#62402f')+`
  <g transform="translate(26 16) rotate(-3 147 89)">
   <rect width="294" height="178" fill="#f8e2b5" stroke="#483235" stroke-width="7" stroke-dasharray="6 6"/>
   <rect x="18" y="18" width="258" height="142" fill="#f4c476"/>
   ${cross(14,14)}${cross(280,164)}
   ${disc(65+n*43,43+n*8,21,'#ffeda8')}
   <path d="M18 86Q145 58 276 88V160H18Z" fill="#9dbdb6"/>
   <path d="M18 118L276 102V160H18Z" fill="#d7ba7b"/>
   <ellipse cx="${81+n*34}" cy="136" rx="61" ry="10" fill="#4f483f" opacity=".5"/>
   <path d="M75 131V62L49 37M75 70L113 31" fill="none" stroke="#693e28" stroke-width="8"/>
   ${repeat(10,i=>disc(39+i*9,43+Math.sin(i*9)*13,18,'#a48028'))}
   ${repeat(15,i=>disc(30+i*7,42+Math.sin(i*2)*15,10,i%3?'#c89822':'#e7b51f'))}
   <path d="M120 140V112H204V140M113 122H212" stroke="#154f7b" fill="none" stroke-width="7"/>
   <path d="M116 97H208M116 106H208" stroke="#2984ad" stroke-width="7"/>
  </g>
  <g transform="translate(439 105)">
   ${disc(0,0,89,'#f8de9b')}${disc(0,0,82,'#3a2730')}
   ${repeat(24,i=>`<path transform="rotate(${i*15})" d="M0 -68V-78" stroke="#efc382" stroke-width="${i%3?2:4}"/>`)}
   <path transform="rotate(${time*30})" d="M0 -80L-8 -58H8Z" fill="#ff895c"/>
   ${text(0,-18,'15A', '#e2ad76',18)}${text(0,20,time+':00','#fff2d5',34)}
   <path d="M-46 34H46M-33 42H33" stroke="#d09969" stroke-width="3"/>
  </g>`;
}
function fish(n){
 const back=n>=5,x=248+n%5*32;
 return sky('#0c2039','#075e73')+
  repeat(16,i=>`<circle cx="${i*37+5}" cy="${24+i*117%172}" r="${3+i%6}" stroke="#85d4e4" fill="none" opacity=".45"/>`)+`
  <path d="M0 26Q90 6 184 26T368 26T560 26" stroke="#96f5ee" opacity=".58" fill="none" stroke-width="3"/>
  <g transform="translate(${x} 108)">
   <rect x="-172" y="-73" width="344" height="146" rx="12" fill="#b0eada" fill-opacity=".11" stroke="#affef7" stroke-width="2"/>
   <g transform="scale(${back?-1:1} 1)">
    <path d="M65 0L100 -23L108 -14L116 -32L135 -43L121 0L135 43Z" fill="#ffae4b"/>
    <path d="M-40 -24Q-8 -69 42 -34L63 0L44 39Q-18 58 -40 24Z" fill="#e99143"/>
    <path d="M-107 0Q-50 -78 81 0Q-48 81 -107 0" fill="#ffd472"/>
    <path d="M-52 -27Q-32 0 -52 27" stroke="#af5f3c" stroke-width="4" fill="none"/>
    ${disc(-70,-6,6,'#132d44')}
    ${back?'<path d="M12 -22A23 23 0 1 0 12 22Q-14 0 12 -22" fill="#225065"/>':repeat(3,i=>disc(-22+i*18,0,5,'#13324b'))}
   </g>
  </g>
  <path d="M172 2V208" stroke="#95fdff" opacity=".26" stroke-width="16"/>
  <path d="M172 2V208" stroke="#fcffee" stroke-width="3" stroke-dasharray="${n===6?'none':'5 5'}"/>
  ${n===6?disc(172,93,6,'#fff8ca'):''}`;
}
function film(n){
 const cut=4+n;
 return sky('#1b192d','#372334')+`
  <rect x="14" y="12" width="532" height="186" rx="8" fill="#101422"/>
  ${repeat(24,i=>`<path d="M${24+i*22} 24h8M${24+i*22} 186h8" stroke="#b99775" stroke-width="7"/>`)}
  ${repeat(5,i=>`<rect x="${80+i*90}" y="36" width="88" height="138" fill="${i===cut-2?'#69443c':'#22243a'}"/>${text(124+i*90,60,(4.5+.5*i).toFixed(1),'#dfc2a0',19)}`)}
  ${text(48,96,'01','#f1b395')}${text(48,144,'02','#99e5f7')}
  <path d="M80 90H530M80 137H530" stroke="#897577"/>
  ${repeat(2,j=>repeat(112,i=>{
   const h=2+(i>91?(j?Math.abs(Math.sin(i*.4))*Math.abs(Math.sin(i*4))*19:0):
    (i>5&&i<15||i>22&&i<32||i>40&&i<68||i>81&&i<85?(i>80?20:15)*Math.abs(Math.sin(i*8)):0));
   return `<path d="M${82+4*i} ${90+j*47-h}v${2*h}" stroke="${j?'#8cdcee':'#fead80'}" stroke-width="2"/>`;
  }))}
  <rect x="${80+(cut-2)*90}" y="36" width="88" height="138" fill="none" stroke="#ffdf84" stroke-width="4"/>
  ${text(48,60,'s','#ffdc88')}`;
}
function dial(n){
 const angle=n*30;
 const town=repeat(13,i=>{
  const h=13+(i*37)%66;
  return `<path d="M${i*45} 210v-${h}h41v${h}" fill="#231f3a"/>${repeat(3,k=>`<path d="M${i*45+8+k*10} ${220-h}h5" stroke="#f4af72" stroke-width="5"/>`)}`;
 });
 return sky('#1e2b54','#f58462')+`
  ${town}<g transform="rotate(180 280 105)">${town}</g>
  <g transform="translate(280 105)">
   ${disc(0,0,100,'#e8ba6e')}${disc(0,0,95,'#51304a')}${disc(0,0,80,'#ef9968')}
   <path d="M-80 0A80 80 0 0 1 80 0Z" fill="#3b4877"/>
   ${disc(-38,26,21,'#ffdaa6')}
   ${repeat(60,i=>`<path transform="rotate(${i*6})" d="M0 -92V-${i%5?87:81}" stroke="#f4cc8b" stroke-width="${i%5?1:3}"/>`)}
   ${repeat(2,i=>`<g transform="rotate(${180*i})">
    <path d="M-76 22L-51 22V39H-24V25H-8V40H15V14H44V36H72L62 51L39 69L0 80L-37 71L-63 51Z" fill="#2e2237"/>
    <rect x="-72" y="26" width="21" height="19" rx="2" fill="#ffd683" stroke="#fff6c2" stroke-width="3"/>
    <path d="M-79 46H-46" stroke="#ffe9af" stroke-width="4"/>
   </g>`)}
   <g transform="rotate(${angle})">
    <path d="M0 -73V73" stroke="#ffc98a" stroke-width="8"/>
    <path d="M0 -73V73" stroke="#ed3842" stroke-width="5"/>
    <path d="M0 -79L-8 -62H8ZM0 79L-8 62H8Z" fill="#ff4941" stroke="#ffdb95"/>
   </g>
   ${disc(0,0,9,'#ffc46e')}${disc(0,0,4,'#552536')}
  </g>`;
}
function tape(n){
 return sky('#412031','#712e29')+`
 <rect x="38" y="15" width="484" height="180" rx="15" fill="#e26c36" stroke="#f89058" stroke-width="4"/>
 <rect x="63" y="30" width="434" height="129" rx="11" fill="#331f2b"/>
 ${repeat(2,i=>`<g transform="translate(${119+322*i} 95) rotate(${n*35})">
  ${disc(0,0,43,'#110f19')}${disc(0,0,32,'#f8bd7a')}${disc(0,0,22,'#251f2c')}
  ${repeat(6,k=>`<path transform="rotate(${k*60})" d="M0 16V27" stroke="#ffe5b2" stroke-width="7"/>`)}
 </g>`)}
 ${repeat(2,i=>`<g transform="translate(185 ${72+48*i})">
   ${text(0,7,i?'R':'L',i?'#89e8de':'#ffcc87',23)}
   <path d="M18 0H187" stroke="#957c7a" stroke-dasharray="3 3" stroke-width="2"/>
   ${n>i?repeat(i+2,j=>`<path transform="translate(${33+j*35+i*73} 0)" d="M-12 0H-7L-4 -11L1 18L5 -20L8 5L10 0H16" fill="none" stroke="${i?'#89e8de':'#ffcc87'}" stroke-width="3"/>`):''}
 </g>`)}
 <path d="M84 180H205M355 180H476" stroke="#a03c2d" stroke-width="6"/>
 ${text(280,186,'23:59','#351f26',23)}`;
}
function sign(n){
 const day=n!==2;
 return sky(day?'#895e71':'#102548',day?'#ffb36d':'#477d9f')+`
  <path d="M0 137Q110 45 260 148T560 86V210H0" fill="#20394b" opacity=".55"/>
  <path d="M0 148H560M0 174H560M0 196H560" stroke="#efd395" stroke-width="3"/>
  <path d="M279 142V40M128 150Q120 98 104 70L78 24M105 77L119 46" fill="none" stroke="#1f2940" stroke-width="10"/>
  ${disc(92,52,31,'#244055')}${disc(67,67,24,'#244055')}${disc(135,47,24,'#244055')}
  <g transform="translate(280 70) scale(${day?1:-1} 1)">
   <path d="M-100 -48H100V26Q79 26 79 47H-100Z" stroke="#ffdfa8" stroke-width="5" fill="#1d3443"/>
   ${!n?text(0,13,'01','#fff1cc',38):`
    ${day?disc(-47,-4,24,'#ffa35f'):`<path d="M-32 -29A29 29 0 1 0 -32 21Q-67 -4 -32 -29" fill="#fff1bc"/>`}
    <path d="M-7 -3H69M51 -19L69 -3L51 13" stroke="#ffe7b6" stroke-width="7" fill="none"/>
   `}
  </g>
  <g transform="translate(${n===1?455:100} 168)">
   <rect x="-82" y="-28" width="164" height="48" rx="18" fill="#f1e1bf"/>
   ${repeat(5,i=>`<rect x="${i*30-70}" y="-20" width="21" height="17" rx="4" fill="#243749"/>`)}
   <path d="M-76 5H76" stroke="#cd4a42" stroke-width="6"/>
   ${disc(-49,21,8,'#121a32')}${disc(49,21,8,'#121a32')}
  </g>`;
}

const css=`
.obj109{background:linear-gradient(130deg,var(--shade),#101723);border:1px solid #ffffff44;border-radius:18px;padding:clamp(12px,3vw,22px);color:#fff7eb;font:500 15px/1.5 var(--wj-body,system-ui,sans-serif);text-align:left;outline:none}
.obj109 *{box-sizing:border-box}
.obj109 .ot,.obj109 .oc{display:flex;align-items:center;gap:8px}
.obj109 .ot{justify-content:space-between;font-weight:700;font-size:clamp(16px,3.4vw,22px);line-height:1.25;color:var(--gold)}
.obj109 button[data-object]{touch-action:manipulation;font:600 15px/1.25 var(--wj-body,system-ui,sans-serif);cursor:pointer;padding:7px 11px;min-width:0;min-height:44px;color:#fff9ec;background:#16142294;border:1px solid #ffffff61;border-radius:10px}
.obj109 button[data-object=exit]{flex:none}
.obj109 .oc button{flex:1;align-self:stretch}
.obj109 button[data-object]:enabled:hover{box-shadow:inset 0 0 0 2px var(--gold)}
.obj109 button[data-object]:focus-visible{outline:3px solid #fff2bb;outline-offset:2px}
.obj109 button[data-object=win]{width:100%;margin-top:10px;color:#1b1c29;background:var(--gold);border:none}
.obj109 button[data-object]:disabled{opacity:.55;cursor:default}
.obj109 .oa{display:block;width:min(100%,max(340px,185dvh - 480px));margin:14px auto 0;border-radius:12px;overflow:hidden;box-shadow:0 0 0 2px #ffffff29}
.obj109 .om{margin:12px 0;line-height:1.55}
.obj109 .ol{font:bold 14px/1.5 ui-monospace,monospace;color:var(--gold);text-align:center;margin-top:8px}
.obj109[data-ready="1"] .om{color:var(--gold)}
@media(max-width:430px){.obj109 button[data-object]{padding:6px;font-size:14px}.obj109 .oc{gap:6px}}
@media(max-height:490px) and (min-width:580px){
 .obj109{padding:9px 12px;display:grid;grid-template-columns:1.2fr 1fr;gap:8px 14px;align-items:center}
 .obj109 .ot{grid-column:1/-1;font-size:17px}
 .obj109 .oa{width:100%;grid-row:2/5;grid-column:1;margin:0}
 .obj109 .ol{grid-column:1;grid-row:5;margin:0}
 .obj109 .om,.obj109 .oc,.obj109 button[data-object=win]{grid-column:2;margin:0;font-size:14px}
 .obj109 .oc{gap:5px}.obj109 button[data-object]{padding:5px;font-size:14px}
}
`;

export function mountObject(container,{a,lang,onWin,onExit}){
 const cfg=objects[a],tr=pair=>pair[lang==='en'?1:0];
 let n=0,closed=false;
 const root=document.createElement('div');
 root.className='obj109';root.dataset.hall=a;root.tabIndex=-1;
 root.style.setProperty('--shade',cfg.base);root.style.setProperty('--gold',cfg.accent);
 root.setAttribute('role','group');root.setAttribute('aria-label',tr(cfg.title));
 root.innerHTML=`<style>${css}</style>
  <div class="ot">${tr(cfg.title)}<button type="button" data-object="exit">${tr(['离开','Exit'])} ×</button></div>
  <svg class="oa" aria-hidden="true" viewBox="0 0 560 210"></svg>
  <div class="ol" aria-live="polite"></div>
  <div class="om" role="status"></div>
  <div class="oc">${cfg.buttons.map(([id,zh,en])=>`<button type="button" data-object="${id}">${tr([zh,en])}</button>`).join('')}</div>
  <button type="button" data-object="win">${tr(cfg.win)}</button>`;
 const win=root.querySelector('[data-object=win]');
 container.replaceChildren(root);
 function draw(warning){
  const done=cfg.done(n);
  root.dataset.ready=done?'1':'0';
  win.disabled=!done;
  root.querySelector('.oa').innerHTML=cfg.art(n);
  root.querySelector('.om').textContent=tr(warning||(done?cfg.ready:cfg.guide));
  root.querySelector('.ol').textContent={
   A:()=>String(n+13)+':00',
   B:()=>tr(n<5?['三颗点','Three dots']:['月牙','Crescent'])+'  ·  '+(n%5+1)+' / 5',
   C:()=>(5.5+n*.5).toFixed(1)+' – '+(6+n*.5).toFixed(1)+' s',
   D:()=>String(n*30)+'°   /   60°',
   E:()=>['—    —','L    —','L    R'][n],
   H:()=>tr([['01 号车窗座','Car 01 · Window'],['落日湾 →','Sunset Bay →'],['← 月牙湾','← Crescent Bay']][n])
  }[a]();
 }
 function dispose(){closed=true;root.removeEventListener('click',click);root.remove();}
 function action(id){
  if(closed)return;
  if(id==='exit'){dispose();onExit();return;}
  if(id==='win'){if(cfg.done(n)){dispose();onWin();}return;}
  if(!cfg.buttons.some(b=>b[0]===id))return;
  n=cfg.move(n,id);
  draw(a==='E'&&id==='metal'&&!n?['先接入左边的木凳声。','Splice the wooden stool on the left first.']:
   a==='H'&&id==='return'&&!n?['先从来校的车窗看出去。','Look out on the way to campus first.']:null);
  if(cfg.done(n))win.focus({preventScroll:true});
 }
 function click(e){action(e.target.closest('[data-object]')?.dataset.object);}
 function key(e){
  if(closed||e.altKey||e.metaKey||e.ctrlKey)return false;
  const k=e.code||e.key;
  let id;
  if(k==='Escape')id='exit';
  else if(/^(Digit|Numpad)?[1-3]$/.test(k))id=cfg.buttons[Number(k.at(-1))-1]?.[0];
  else if(k==='ArrowLeft'||k==='ArrowRight')id=cfg.buttons[(a==='B'?1:0)+(k==='ArrowRight'?1:0)][0];
  else if(['Enter','NumpadEnter','Space',' '].includes(k))id=(e.composedPath?.()[0]??e.target)?.dataset?.object||(cfg.done(n)?'win':cfg.buttons[0][0]);
  else return false;
  e.preventDefault?.();if(!e.repeat)action(id);return true;
 }
 root.addEventListener('click',click);draw();root.focus({preventScroll:true});
 return {key,dispose};
}
