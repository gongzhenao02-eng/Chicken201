// The same anonymous two-tab handshake as the lake, on a separate channel.
// Only the scene actions below are sent. No journal data or player IDs.
import {pair121} from './welcome121-signal.mjs';

const styles=`
#lamps121{box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:clamp(11px,2vw,20px);background:#071b2c;border:1px solid #355c6d;border-radius:16px;color:#e3f2ee;font:15px/1.65 system-ui,sans-serif}
#lamps121 .lp-head,#lamps121 .lp-keys{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
#lamps121 .lp-head{justify-content:space-between;font-size:14px;font-weight:600;color:#ffe1a0}
#lamps121 .lp-head span{color:#a8e0df;font-size:13px}
#lamps121 svg{display:block;width:100%;height:auto;border-radius:10px;border:1px solid #315672;box-sizing:border-box}
#lamps121 .lp-guide{padding:9px 14px;border-left:3px solid #e0ba72;color:#ffe4af;background:#122f40;font:clamp(15px,1.7vw,18px)/1.7 Georgia,"Kaiti SC",KaiTi,serif;white-space:pre-line}
#lamps121 .lp-keys button{font:600 14px/1.5 system-ui,sans-serif;text-align:center;max-width:100%;min-height:44px;white-space:normal;border-radius:8px;border:1px solid #45707c;background:#143949;color:#daf3ef;cursor:pointer;margin:0;padding:9px 14px}
#lamps121 .lp-keys button.lp-main{background:#f6d79d;border-color:#ffecbf;color:#0e2938;flex:auto}
#lamps121 button:focus-visible{outline:2px solid #ffe396;outline-offset:3px}
#lamps121 .lp-keys button:hover{filter:brightness(1.09)}
#lamps121 .lp-note{font-size:12px;color:#a1bfc5}
#lamps121 .lp-reply,#lamps121 .lp-dark,#lamps121 .lp-hand,#lamps121 .lp-pulse,#lamps121 .lp-sticker{opacity:0}
#lamps121[data-off] .lp-dark{opacity:.87}
#lamps121[data-reply] .lp-reply,#lamps121[data-chair] .lp-sticker,#lamps121[data-wave] .lp-hand,#lamps121[data-pulse] .lp-pulse{opacity:1}
#lamps121[data-left] .lp-signal,#lamps121[data-wave] .lp-arm{opacity:0}
#lamps121[data-chair] .lp-chair{transform:translateX(94px)}
#lamps121 .lp-reader{transform:translate(-15px,34px)}
#lamps121[data-chair] .lp-reader{transform:translate(0,0)}
#lamps121[data-reply] .lp-reply{transform-origin:653px 164px}
#lamps121[data-side=F] .lp-f,#lamps121[data-side=LIB] .lp-lib{stroke:#ffe091;stroke-width:4}
#lamps121[data-count="1"] .lp-one,#lamps121[data-count="2"] .lp-one,#lamps121[data-count="2"] .lp-two{fill:#fff7c5}
@media(prefers-reduced-motion:no-preference){
 #lamps121 .lp-dark,#lamps121 .lp-signal{transition:opacity .45s}
 #lamps121 .lp-reader,#lamps121 .lp-chair{transition:transform .45s ease-out}
 #lamps121[data-wave] .lp-hand{transform-origin:258px 165px;animation:lpWave121 .48s ease-in-out 4 alternate}
 #lamps121[data-reply] .lp-reply{animation:lpWave121 .48s ease-in-out 4 alternate}
 @keyframes lpWave121{from{transform:rotate(-16deg)}to{transform:rotate(18deg)}}
}
`;

function windowScene(){
 let city='',books='';
 for(let n=0;n<57;n++){
  const h=15+(n*73%43),x=16*n;
  city+='<rect fill="#0a243b" x="'+x+'" y="'+(278-h)+'" width="17" height="'+h+'"/>';
  if(n%3===0)city+='<rect fill="#edb77e" x="'+(x+4)+'" y="'+(283-h)+'" width="3" height="4"/>';
 }
 for(let n=0;n<23;n++)books+='<rect fill="'+['#203f4b','#37666c','#4a7576','#5c786a'][n%4]+'" x="'+(580+11*n)+'" y="'+(50+n%5*3)+'" width="10" height="50"/>';
 return `<svg viewBox="0 0 900 322" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="lp-night" x2="0" y2="1"><stop stop-color="#04172e"/><stop offset=".8" stop-color="#2d6782"/><stop offset="1" stop-color="#0d2537"/></linearGradient>
 <linearGradient id="lp-amber" x2="0" y2="1"><stop stop-color="#662e38"/><stop offset=".62" stop-color="#e98551"/><stop offset="1" stop-color="#fbc072"/></linearGradient>
 <linearGradient id="lp-blue" x2="0" y2="1"><stop stop-color="#29495c"/><stop offset=".7" stop-color="#69a9a4"/><stop offset="1" stop-color="#abc6a3"/></linearGradient>
 <radialGradient id="lp-shine"><stop stop-color="#fffade"/><stop offset="1" stop-color="#ffeb8d" stop-opacity="0"/></radialGradient>
 <clipPath id="lp-clipping"><rect x="550" y="43" width="306" height="210"/></clipPath>
 <pattern id="lp-stars" width="133" height="117" patternUnits="userSpaceOnUse"><path d="M11 16h2M61 95h1M112 32h1M82 40h2M41 76h1" stroke="#d0e7f3" stroke-width="2"/></pattern>
 </defs>
 <path fill="url(#lp-night)" d="M0 0H900V322H0Z"/>
 <path fill="url(#lp-stars)" d="M0 0H900V263H0Z"/>
 <circle fill="url(#lp-shine)" cx="450" cy="73" r="50" opacity=".4"/><circle fill="#ffecbb" cx="450" cy="73" r="17"/>
 ${city}<path fill="#061929" d="M0 267H900V322H0Z"/>
 <path d="M0 268H900M403 279h66m-51 5h61m-33 7h20m-48 4h44m-12 9h31m-58 4h29" stroke="#ffe1a9" opacity=".45" stroke-width="2"/>
 <rect x="23" y="22" width="348" height="252" rx="4" fill="#041621"/>
 <rect x="529" y="22" width="348" height="252" rx="4" fill="#041621"/>
 <path d="M44 43H350V253H44Z" fill="url(#lp-amber)"/>
 <path d="M550 43H856V253H550Z" fill="url(#lp-blue)"/>
 <path d="M44 43H132Q135 158 79 203L99 253H44ZM350 43H309Q301 164 350 212Z" fill="#86323b"/>
 <path d="M65 43Q82 136 54 226M89 43Q112 138 56 209M115 43Q119 111 68 206M334 43L339 157" fill="none" stroke="#ad4a48" stroke-width="6"/>
 <path fill="#4e2731" d="M44 209L83 198V211L44 220ZM48 226H162V253H48Z"/>
 <g fill="#102236" class="lp-signal">
 <circle cx="208" cy="126" r="23"/><path d="M186 123Q181 97 208 98Q233 97 235 128L224 127L220 116L214 125ZM201 134H216V151Q243 151 244 178L252 251H162L173 175Q175 153 201 151Z"/>
 <path class="lp-arm" d="M222 157L245 167L282 149" fill="none" stroke="#102236" stroke-width="17" stroke-linecap="round"/>
 <g class="lp-arm" transform="translate(280 147) rotate(-11)"><path d="M-14 -6H11L25 -13H31V13H25L11 6H-14Z"/><path stroke="#ffdf9a" stroke-width="3" d="M31 -11V11"/></g>
 <path d="M227 166L257 165" stroke="#102236" stroke-width="17" stroke-linecap="round"/>
 <g class="lp-hand" fill="none" stroke="#102236" stroke-linecap="round">
 <path d="M258 165L269 114" stroke-width="16"/><path d="M270 122L259 99M269 114L269 91M272 115L280 93M276 115L289 101M268 119L251 112" stroke-width="6"/>
 </g></g>
 <g class="lp-pulse"><circle cx="312" cy="141" r="68" fill="url(#lp-shine)"/><circle cx="312" cy="141" r="9" fill="#fffef0"/>
 <path fill="#ffe9ad" opacity=".28" d="M312 139L554 114V187L312 144Z"/></g>
 ${books}<path fill="#1a3542" d="M550 94H856V104H550Z"/>
 <path d="M580 196L611 118L652 143" stroke="#1d3b46" stroke-width="7" fill="none"/>
 <path d="M616 133L580 198H762L669 133Z" fill="#ffefa0" opacity=".39"/>
 <path d="M612 142Q621 95 653 119L672 142Z" fill="#1c3d48"/>
 <ellipse cx="642" cy="142" rx="30" ry="5" fill="#fff1bb"/><circle cx="642" cy="143" r="70" fill="url(#lp-shine)" opacity=".58"/>
 <g clip-path="url(#lp-clipping)"><g class="lp-reader" fill="#0a2634"><circle cx="689" cy="122" r="21"/><path d="M667 117Q683 78 711 113L714 148L694 141L686 120L674 130ZM684 136H697V149Q715 151 720 180L723 251H669L668 165Q671 151 684 149Z"/><path stroke="#0a2634" stroke-width="14" stroke-linecap="round" d="M704 159L717 177L734 166" fill="none"/></g></g>
 <g class="lp-chair"><path d="M668 163V252M717 163V252M674 220H717" stroke="#183442" stroke-width="7"/><rect x="660" y="151" width="65" height="38" rx="8" fill="#214656"/><path d="M657 214H725V224H657Z" fill="#133044"/><rect class="lp-sticker" x="681" y="161" width="23" height="14" rx="2" fill="#fff8df"/></g>
 <path d="M550 196H744V206H738V253H728V206H550Z" fill="#113044"/>
 <path d="M594 190H649M598 183H640M592 177H645" stroke="#315064" stroke-width="6"/>
 <path d="M550 43H856V253H550Z" fill="#02152a" opacity=".92" class="lp-dark"/>
 <g class="lp-reply" fill="none" stroke="#e2cf96" stroke-linecap="round">
 <path d="M673 174L653 164L641 119" stroke-width="13"/><path d="M641 126L629 104M640 119L638 95M640 118L647 97M644 122L657 112M638 124L620 112" stroke-width="5"/></g>
 <path d="M44 80H350M550 80H856M146 43V253M749 43V253" stroke="#071f2c" stroke-width="9"/>
 <path d="M20 274H375M526 274H880" stroke="#587a89" stroke-width="4"/>
 <g fill="none" stroke="#5c7987" stroke-width="2"><rect class="lp-f" x="33" y="32" width="328" height="232"/><rect class="lp-lib" x="539" y="32" width="328" height="232"/></g>
 <g fill="#d1f4f1" text-anchor="middle" font-family="monospace" font-size="22"><text x="196" y="306">F</text><text x="703" y="306">LIB</text><text x="450" y="146">22:00</text></g>
 <g fill="#18394f" stroke="#ffc985" stroke-width="2"><circle class="lp-one" cx="433" cy="173" r="7"/><circle class="lp-two" cx="467" cy="173" r="7"/></g>
 </svg>`;
}

export function lamps121(parent,{say,side,done,back}){
 const f=side==='F',reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function add(p,tag,cls='',str=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=str;p.append(el);return el;
 }
 const root=add(parent,'div');root.id='lamps121';root.dataset.side=side;
 add(root,'style','',styles);
 const header=add(root,'div','lp-head',f?say('F 栋红窗','The Red Window of Hall F'):say('图书馆三楼','The Third Floor of the Library'));
 const status=add(header,'span');
 // Static illustration. Only the visual state attributes change at runtime.
 root.insertAdjacentHTML('beforeend',windowScene());
 const guide=add(root,'div','lp-guide');
 const copy=add(root,'div');copy.tabIndex=-1;copy.setAttribute('role','status');
 const keys=add(root,'div','lp-keys'),note=add(root,'div','lp-note');
 const text=f?say('晚上十点，站到 F 栋那扇红窗前，对图书馆三楼闪两下手电。你会看到一个人站起来，拉开一把空椅子，然后关灯。灯灭后，立刻离开。',
  'At ten, stand at the red window in Hall F. Flash a torch twice at the third floor of the library. Someone will stand up, pull out an empty chair and switch off the light. Leave as soon as the light goes out.'):
  say('晚上十点坐到靠 F 栋那一侧。等红窗里闪两下光，站起来，把对面的空椅子拉开，关灯。你会看到 F 栋的鬼离开。若它还站在那里，试着朝它挥挥手。',
  'At ten, sit on the side facing Hall F. Wait for two flashes from the red window. Stand up, pull out the empty chair opposite and turn off the light. The ghost in Hall F will leave. If it stays, try waving at it.');
 const reply=say('补充回复　“千万别继续站在那里。它会以为你没看见。然后它会向你挥手。”',
  'Reply   “Whatever you do, don’t stay there. It will think you missed it. Then it will wave at you.”');
 let link='idle',channel,closed=false,flashes=0,chair=false,off=false,left=false,wait=false,waveF=false,waveLib=false;
 let pulse=0,timer=0;
 function after(ms,fn){
  clearTimeout(timer);timer=setTimeout(()=>{if(!closed)fn();},reduced?80:ms);
 }
 function end(fn){cleanup();fn?.();}
 function button(id,label,fn,primary=false){
  const b=add(keys,'button',primary?'lp-main':'',label);
  b.type='button';b.dataset.lamp=id;b.onclick=()=>{if(!closed)fn();};
 }
 function reset(mode){
  clearTimeout(timer);clearTimeout(pulse);root.removeAttribute('data-pulse');
  flashes=0;wait=chair=off=left=waveF=waveLib=false;link=mode;render();
  if(mode==='solo'&&!f)after(780,()=>act('flash'));
 }
 function solo(){channel?.close();channel=null;reset('solo');}
 function act(event,remote=false){
  // Only accept each side's actions in their story order, even if the other
  // tab was suspended or a second visitor opened a copy of the scene.
  const fAct=event==='flash'||event==='left'||event==='waveF'||event==='stayF';
  if((remote&&fAct===f)||link==='idle'||left)return;
  if(event==='flash'&&flashes<2){
   flashes++;clearTimeout(pulse);
   if(!reduced){
    root.setAttribute('data-pulse','');
    pulse=setTimeout(()=>root.removeAttribute('data-pulse'),340);
   }
  }else if(event==='chair'&&flashes===2&&!chair)chair=true;
  else if(event==='off'&&chair&&!off&&!wait)off=true;
  else if(event==='stayLib'&&chair&&!off&&!waveF&&!wait)wait=true;
  else if(event==='stayF'&&off&&!waveLib&&!wait)wait=true;
  else if(event==='waveF'&&wait&&!off){waveF=true;wait=false;}
  else if(event==='waveLib'&&wait&&off){waveLib=true;wait=false;}
  else if(event==='left'&&off&&!wait)left=true;
  else return;
  if(!remote)channel?.send(event);
  if(left){channel?.close();channel=null;}
  clearTimeout(timer);render();
  if(link!=='solo')return;
  if(!f&&event==='flash'&&flashes===1)after(1100,()=>act('flash'));
  if(f&&event==='flash'&&flashes===2)after(1050,()=>act('chair'));
  if(f&&event==='chair')after(1350,()=>act('off'));
  // A player may also simply hesitate, without choosing the hint.
  if((!f&&event==='chair')||(f&&event==='off')){
   clearTimeout(timer);
   timer=setTimeout(()=>{if(!closed)act(f?'stayF':'stayLib');},6800);
  }
  if(event==='stayLib')after(1350,()=>act('waveF'));
  if(event==='stayF')after(1350,()=>act('waveLib'));
  if(!f&&event==='off')after(950,()=>act('left'));
 }
 function render(){
  const focused=keys.contains(document.activeElement)||document.activeElement===copy;
  keys.replaceChildren();
  root.dataset.count=String(flashes);root.dataset.link=link;
  for(const [attr,on] of Object.entries({chair,off,left,wave:waveF,reply:waveLib}))root.toggleAttribute('data-'+attr,on);
  guide.textContent=text+(f&&(waveLib||off&&wait)?'\n'+reply:'');
  status.textContent=link==='solo'?say('单人复演','Solo reenactment'):
   left?say('两页已断开','Tabs disconnected'):link==='paired'?say('本机双页 · 已相遇','Two tabs · Connected'):
   channel?say('本机双页 · 等待对岸','Two tabs · Waiting'):say('离线','Offline');
  note.textContent=link==='solo'?say('复演中，对岸按攻略行动。','In solo mode the other window follows its guide.'):
   left?say('窗前没有人了。','The window is empty.'):
   channel?say('同一浏览器、相同来源的两个标签页只传递本场动作。返回即断开。','Only scene actions pass between two same-origin tabs in this browser. Go back to disconnect.'):
   say('当前浏览器无法连接另一个标签页。','This browser cannot connect the two tabs.');
  const action=(id,z,e,fn=()=>act(id),primary=true)=>button(id,say(z,e),fn,primary);
  function finish(){end(()=>done?.(waveF||waveLib));}
  if(link==='idle'){
   copy.textContent=channel?say('在同一浏览器的另一页打开'+(f?'《图书馆三楼》':'《F 栋红窗》')+'，或请试片替你演对岸。','Open '+(f?'the library':'Hall F')+' guide in another tab of this browser, or use a scripted partner.'):
    say('试片会替你演对岸。','The test reel can play the other side.');
   action('solo','单人复演','Play solo',solo);
  }else if(left){
   copy.textContent=f?say('你离开红窗。对面书页上多了一行字。“它走了。”','You leave the window. A line appears in the other book. “It left.”'):
    say('红窗空了。玻璃上只剩你的倒影，还站在那把空椅子旁边。','The red window empties. Your reflection is still standing beside the empty chair.');
   if(!f)action('leave','离开座位','Leave the desk',finish);
  }else if(flashes<2){
   copy.textContent=flashes===0?say('十点整。湖对面，那盏台灯还亮着。','Ten sharp. The reading lamp across the lake is still on.'):
    say('第一下。椅子还在桌下。','One flash. The chair is still under the desk.');
   if(f)action('flash',flashes?'再闪一下 · 2 / 2':'闪一下手电 · 1 / 2',flashes?'Flash again · 2 / 2':'Flash the torch · 1 / 2');
  }else if(!chair){
   copy.textContent=say('第二下。窗玻璃上，两个光斑一前一后叠到了一起。','Two flashes. Both spots of light line up on the glass.');
   if(!f)action('chair','站起来，拉开空椅子','Stand and pull out the chair');
  }else if(wait){
   const myTurn=off?!f:f;
   copy.textContent=off?say('台灯灭了。红窗前的人还没走。','The lamp is out. Someone is still at the red window.'):
    say('白贴纸在灯下亮了很久。也许，对面的人没有看见。','The white sticker stays lit. Maybe the other side missed the signal.');
   if(myTurn&&link==='paired')action(off?'waveLib':'waveF','朝对岸挥挥手','Wave across the lake');
   else if(link==='paired')copy.textContent+=say(' 等另一页回应。',' Wait for the other tab to respond.');
  }else if(!off){
   copy.textContent=waveF?say('红窗里的人挥了挥手。像是怕你错过第二下。','The figure in the red window waves, afraid you missed the second flash.'):
    say('有人站起来，拉开了空椅子。椅背上那张白贴纸正对红窗。','Someone stands and pulls out an empty chair. Its white sticker faces the red window.');
   if(!f){
    action('off','关掉台灯','Switch off the lamp');
    if(!waveF)action('wait','晚一点关灯','Wait before switching off',()=>act('stayLib'),false);
   }
  }else{
   copy.textContent=waveLib?say('黑下来的窗里，有人朝红窗挥手。','Someone waves at the red window from the dark.'):
    say('灯灭了。红窗里还有一个人。','Lights out. One figure remains in the red window.');
   if(f){
    action('leave','离开红窗','Leave the window',()=>{act('left');after(1350,finish);});
    if(!waveLib)action('wait','先别走','Stay a little longer',()=>act('stayF'),false);
   }
  }
  if(link==='paired'&&!left&&!keys.childElementCount&&!wait){
   copy.textContent+=f?say(' 切到图书馆那一页。',' Switch to the library tab.'):say(' 切到 F 栋那一页。',' Switch to the Hall F tab.');
  }
  if(link==='paired'&&!left)action('solo','重新单人复演','Restart solo',solo,false);
  if(!left||!f)action('back','返回','Back',()=>end(back),false);
  if(focused)(keys.querySelector('.lp-main')||copy).focus({preventScroll:true});
 }
 function cleanup(){
  if(closed)return;
  closed=true;clearTimeout(timer);clearTimeout(pulse);
  channel?.close();channel=null;
  window.removeEventListener('pagehide',cleanup);root.remove();
 }
 window.addEventListener('pagehide',cleanup);
 channel=pair121(f,()=>reset('paired'),()=>reset('idle'),k=>act(k,true),'lamps');
 render();return cleanup;
}
