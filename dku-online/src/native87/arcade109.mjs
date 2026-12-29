// G-02 · Borrowed Light. A ray enters from the left and must reach the
// second cabinet. Positions are in grid coordinates; the y axis points down.
// Mirrors in each row are [column, row, initial backslash, final backslash],
// ordered along the solved path, allowing a one-turn assist without a timer.
const stages=[
  {from:3,to:1,mirrors:[[3,3,1,0],[3,1,0,0]]},
  {from:1,to:2,mirrors:[[1,1,0,1],[1,4,0,1],[5,4,1,0],[5,2,0,0]]},
  {from:3,to:4,mirrors:[[5,3,1,0],[5,0,0,1],[1,0,1,0],[1,2,1,1],[3,2,0,1],[3,4,0,1]]}
];

export function lightPuzzle(index){
  const {from,to,mirrors}=stages[index];
  const tilt=mirrors.map(m=>m[2]);
  function flip(i){if(mirrors[i])tilt[i]^=1;}
  function assist(){
    const i=mirrors.findIndex((m,i)=>tilt[i]!==m[3]);
    flip(i);return i;
  }
  function trace(){
    let x=-1,y=from,dx=1,dy=0;
    const path=[[x,y]],lit=new Set();
    // Mirror reflection is reversible, so a ray entering from outside cannot
    // enter a closed orbit. At most four approaches exist per grid point.
    for(let step=0;step<=4*7*5;step++){
      x+=dx;y+=dy;
      if(x<0||x>6||y<0||y>4)break;
      const i=mirrors.findIndex(m=>m[0]===x&&m[1]===y);
      if(i<0)continue;
      lit.add(i);path.push([x,y]);
      [dx,dy]=tilt[i]?[dy,dx]:[-dy,-dx];
    }
    path.push([x,y]);
    return {path,lit,won:x===7&&y===to};
  }
  return {from,to,mirrors,tilt,trace,assist,flip};
}

const css=`
.arc109{--ice:#82fff9;--peach:#ffb773;--muted:#bcbedc;--metal:#464568;color:#f2f5ff;background:linear-gradient(115deg,#191932,#100f26 65%,#231735);padding:clamp(10px,2.5vw,19px);border:1px solid #626489;border-radius:18px;box-shadow:inset 0 2px 0 #a196df42;font:15px/1.5 var(--wj-body,system-ui,sans-serif);text-align:left;outline:0}
.arc109 *{box-sizing:border-box}
.arc109 .a-top,.arc109 .a-pad,.arc109 .a-track{display:flex;align-items:center;gap:10px}
.arc109 .a-name{flex:auto;color:#fff;font-size:clamp(17px,3.6vw,25px);font-weight:750;line-height:1.25;letter-spacing:.03em}
.arc109 .a-logo{font:700 11px/1.5 ui-monospace,monospace;letter-spacing:.18em;color:var(--ice);margin-bottom:2px}
.arc109 .a-logo:before{content:'';display:inline-block;width:5px;height:10px;transform:skew(-22deg);margin:0 20px 0 3px;background:var(--ice);box-shadow:7px 0 #c1acff,14px 0 #ff8cb9}
.arc109 .a-track{justify-content:space-between;color:#e5e1ff;font:600 14px/1.45 ui-monospace,monospace;margin:13px 0 8px;flex-wrap:wrap}
.arc109 .a-steps{display:flex;gap:4px;align-items:center;letter-spacing:.06em}
.arc109 .a-steps i{width:19px;height:5px;background:var(--metal);transform:skew(-25deg)}
.arc109 .a-steps .a-done{background:var(--ice)}
.arc109 .a-steps .a-now{background:var(--peach)}
.arc109 .a-glass{position:relative;aspect-ratio:680/360;width:min(100%,max(320px,170dvh - 475px));margin:auto;background:#0e1025;border-radius:14px;box-shadow:0 0 0 3px #060618,0 0 0 4px var(--metal)}
.arc109 .a-glass svg{display:block;width:100%;height:100%;border-radius:inherit}
.arc109 button[data-arc]{cursor:pointer;touch-action:manipulation;min-height:44px;white-space:normal;line-height:1.2;border-radius:10px;font-size:14px;font-weight:650;background:#2a2947;color:#f1efff;border:1px solid #5a5b82;padding:9px 14px;letter-spacing:0;box-shadow:none}
.arc109 button.a-go[data-arc]{color:#102533;background:var(--ice);border-color:#bdfdf7;flex:1}
.arc109 button.a-rotor[data-arc]{position:absolute;transform:translate(-50%,-50%);border:0;background:transparent;min-width:0;min-height:0;width:max(40px,9.6%);aspect-ratio:1;padding:0;border-radius:50%;outline-offset:-3px;box-shadow:none}
.arc109 button[data-arc]:hover{border-color:var(--ice);box-shadow:inset 0 0 0 2px #adfff440}
.arc109 button[data-arc]:focus-visible{outline:3px solid #ffdb82;outline-offset:1px}
.arc109 button.a-rotor[data-arc]:focus-visible{outline:3px solid #fff3b5!important;box-shadow:none!important}
.arc109 .a-message{font-size:15px;color:#edeaff;margin:13px 0 12px;line-height:1.5;min-height:1.5em}
.arc109[data-lit="1"] .a-message{color:var(--ice);font-weight:650}
.arc109 .a-keys{font-size:12px;color:var(--muted);margin-top:10px;text-align:center}
.arc109 .a-pad{gap:8px;justify-content:space-between}
.arc109 .a-pad button[data-arc]{flex:1}
.arc109 .a-pad button.a-go[data-arc]{flex:1.6}
.arc109 .a-streak{stroke-dasharray:4 18;animation:a109-signal .7s linear 2}
@keyframes a109-signal{to{stroke-dashoffset:-44}}
@media(prefers-reduced-motion:reduce){.arc109 .a-streak{animation:none}}
@media(max-width:460px){.arc109 button[data-arc]{font-size:14px;padding:8px}.arc109 .a-track{font-size:13px}.arc109 .a-steps i{width:11px}.arc109 .a-message{font-size:14px}}
@media(pointer:coarse){.arc109 .a-keys{display:none}}
@media(max-height:500px) and (min-width:520px){
  .arc109{display:grid;grid-template-columns:1fr auto auto;gap:5px 10px;align-items:center;padding:6px 14px}
  .arc109 .a-top{display:contents}
  .arc109 .a-top button{grid-column:3;grid-row:1}
  .arc109 .a-track{grid-column:2;grid-row:1;margin:0;gap:12px;font-size:13px}
  .arc109 .a-name{grid-column:1;grid-row:1;font-size:17px}
  .arc109 .a-glass,.arc109 .a-pad,.arc109 .a-message{grid-column:1/-1}
  .arc109 .a-glass{width:min(100%,max(280px,158dvh - 233px))}
  .arc109 .a-logo,.arc109 .a-keys{display:none}
  .arc109 .a-message{margin:0;font-size:14px}
}
`;

const X=x=>110+66*x+32,Y=y=>52+64*y;
const px=(x,y)=>[Math.max(88,Math.min(592,X(x))),Math.max(10,Math.min(350,Y(y)))];
function cabinet(x,y,second,on){
  const color=second?'#ffacdc':'#8cfff6';
  // CRT bezel with a tiny overhanging marquee, stick and two fire buttons.
  return `<g transform="translate(${x} ${Y(y)})" stroke-linejoin="round">
    <path d="M-32 -39H32L39 -23V20L32 29V44H-32V29L-39 20V-23Z" fill="#1d1c39" stroke="${on?color:'#6e638f'}" stroke-width="2"/>
    <path d="M-27 -32H27" stroke="${color}" stroke-width="4"/>
    <rect x="-32" y="-24" width="64" height="46" rx="10" fill="${on?color:'#0c1021'}" stroke="#050617" stroke-width="3"/>
    <text x="0" y="9" text-anchor="middle" font-size="28" fill="${on?'#171430':'#c2b4e8'}">P${second?2:1}</text>
    <path d="M-25 36H25M-17 35V29" stroke="#b1aede" stroke-width="3"/>
    <circle cx="-17" cy="28" r="4" fill="${color}"/><path d="M7 31H13M18 31H24" stroke="${color}" stroke-width="4"/>
    </g>`;
}
function skyline(){
  let buildings='',stars='';
  for(let i=0;i<26;i++){
    const x=i*27,h=13+(i*41%53);
    buildings+=`<path d="M${x} 360v-${h}h23v${h}" fill="#11112c"/><path d="M${x+3} ${366-h}h15" stroke="#ac92fc" stroke-width="3" stroke-dasharray="3 4" opacity=".34"/>`;
    const sx=(i*173+32)%660+10,sy=(i*89+63)%280+8;
    stars+=`<path d="M${sx-3} ${sy}h6m-3 -3v6" stroke="#e6dcff" stroke-width="1.4" opacity=".${i%5+2}"/>`;
  }
  return `<defs>
    <linearGradient id="a109-night" x2="0" y2="1"><stop stop-color="#11132d"/><stop offset=".62" stop-color="#1b1c44"/><stop offset="1" stop-color="#533863"/></linearGradient>
    <pattern id="a109-grid" width="66" height="64" x="109" y="20" patternUnits="userSpaceOnUse"><path d="M0 64V0H66" stroke="#a897ff" stroke-opacity=".2" stroke-width="2" fill="none"/><circle cx="33" cy="32" r="2.1" fill="#8a89b9" opacity=".55"/></pattern>
    </defs>
    <rect width="680" height="360" fill="url(#a109-night)"/>${stars}${buildings}
    <rect x="109" y="20" width="462" height="320" fill="url(#a109-grid)" stroke="#7a70ae" stroke-opacity=".3" rx="9"/>`;
}
function umbrella(){
  return `<g transform="translate(340 180)" stroke-linejoin="round">
    <path d="M-111 0L-83 -58H83L111 0L83 58H-83Z" fill="#140e31" stroke="#ffe2af" stroke-width="3"/>
    <path d="M-79 38H79" stroke="#90e4f0" stroke-width="3"/>
    <path d="M0 28V-43" stroke="#ffddb5" stroke-width="4"/>
    <path d="M-58 -6V-16H-48V-26H-31V-34H31V-26H48V-16H58V-6H39V-11H12V-6H-12V-11H-39V-6Z" fill="#ffc686"/>
    ${[-24,24].map(x=>`<path transform="translate(${x} 0)" fill="${x<0?'#82fff9':'#ffacdc'}" d="M-7 -3H7V10H-7ZM-9 12H9V30H5V36H-5V30H-9Z"/>`).join('')}
    </g>`;
}
// All markup is local geometry or fixed translations. No player or journal
// text is interpreted as HTML.
function renderBoard(puzzle,result,selected,last){
  const {path,lit,won}=result;
  const line=path.map(p=>px(...p).join(',')).join(' ');
  const mirrors=puzzle.mirrors.map(([x,y],i)=>{
    const tint=lit.has(i)?'#82fff9':'#dcb6ff';
    return `<g transform="translate(${X(x)} ${Y(y)})">
      ${!won&&i===selected?'<circle r="30" stroke="#ffd9a0" stroke-dasharray="8 4" fill="none" stroke-width="2.5"/>':''}
      <circle r="25" fill="#13122f" fill-opacity=".92" stroke="${tint}" stroke-width="2"/>
      <g transform="rotate(${puzzle.tilt[i]?45:-45})" stroke-linecap="round"><path d="M-20 0H20" stroke="${tint}" stroke-width="10" opacity=".5"/><path d="M-19 0H19" stroke="white" stroke-width="5"/></g>
      <rect x="10" y="-30" width="22" height="22" rx="6" fill="${tint}"/><text x="21" y="-13" font-size="18" fill="#170f31" text-anchor="middle">${i+1}</text>
    </g>`;
  }).join('');
  const [endX,endY]=px(...path.at(-1));
  return `<svg viewBox="0 0 680 360" aria-hidden="true" font-family="monospace" font-weight="bold">
    ${skyline()}
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <polyline points="${line}" stroke="#51faff" stroke-width="20" opacity=".12"/>
      <polyline points="${line}" stroke="#56f7ff" stroke-width="8" opacity=".5"/>
      <polyline points="${line}" stroke="#affff8" stroke-width="4"/>
      <polyline class="a-streak" points="${line}" stroke="#fff" stroke-width="4"/>
    </g>
    ${won?'':`<circle cx="${endX}" cy="${endY}" r="7" fill="#ff9d88" stroke="#fff6da" stroke-width="3"/>`}
    ${cabinet(49,puzzle.from,false,true)}${cabinet(631,puzzle.to,true,won)}${mirrors}
    ${last&&won?umbrella():''}
  </svg>`;
}

export function mountArcade(container,{lang,onWin,onExit}){
  const t=(zh,en)=>lang==='en'?en:zh;
  const titles=[t('一束光','First light'),t('绕过空座','An empty seat'),t('伞下两人','Under one umbrella')];
  const hints=[
    t('点按镜片让光转弯，把 P1 的光引到 P2。橙点是光束的尽头。','Tap a mirror to bend P1’s light toward P2. Orange marks the end.'),
    t('先往下走，让光从空座下方绕到屏幕前。','Aim down. Guide the beam under the empty seat.'),
    t('先让光沿着上沿折返。光束可以交叉，只有镜片会让它转弯。','Go back along the top. Beams cross. Only mirrors bend light.')
  ];
  const root=document.createElement('div');
  root.className='arc109';root.tabIndex=-1;
  root.setAttribute('role','group');root.setAttribute('aria-label',t('借光','Borrowed Light'));
  root.innerHTML=`<style>${css}</style>
    <div class="a-top">
      <div class="a-name"><div class="a-logo">G-02 · MIRRORS</div>${t('借光','Borrowed Light')}</div>
      <button type="button" data-arc="exit">${t('退出','Exit')} ×</button>
    </div>
    <div class="a-track"></div>
    <div class="a-glass"></div>
    <div class="a-message" role="status" aria-live="polite"></div>
    <div class="a-pad">
      <button type="button" data-arc="reset">↺　${t('重试本关','Restart')}</button>
      <button type="button" class="a-go" data-arc="assist"></button>
    </div>
    <div class="a-keys">${t('数字键转镜片　·　H 帮一步　·　R 重试　·　Esc 退出','1–6 turn mirrors  ·  H help  ·  R restart  ·  Esc exit')}</div>`;
  container.replaceChildren(root);
  const track=root.querySelector('.a-track'),glass=root.querySelector('.a-glass');
  const message=root.querySelector('.a-message'),go=root.querySelector('.a-go');
  let level=0,puzzle,won=false,selected=0,closed=false;
  function draw(helped=false){
    const result=puzzle.trace(),last=level===stages.length-1;
    won=result.won;
    root.dataset.level=String(level+1);
    root.dataset.lit=won?'1':'0';
    track.innerHTML=`<span>${titles[level]}</span><span class="a-steps">0${level+1} / 03　${stages.map((_,i)=>`<i class="${i<level||i===level&&won?'a-done':i===level?'a-now':''}"></i>`).join('')}</span>`;
    glass.innerHTML=renderBoard(puzzle,result,selected,last);
    if(!won)puzzle.mirrors.forEach(([x,y],i)=>{
      const b=document.createElement('button');
      b.className='a-rotor';b.type='button';b.dataset.arc='mirror'+(i+1);
      b.style.left=X(x)/680*100+'%';b.style.top=Y(y)/360*100+'%';
      b.setAttribute('aria-label',t(
        `镜片 ${i+1}，第 ${y+1} 行，第 ${x+1} 列，${puzzle.tilt[i]?'右下斜':'右上斜'}，${result.lit.has(i)?'已照亮':'未照亮'}。按下旋转。`,
        `Mirror ${i+1}, row ${y+1}, column ${x+1}, sloping ${puzzle.tilt[i]?'down':'up'} to the right, ${result.lit.has(i)?'lit':'dark'}. Press to turn.`));
      glass.append(b);
    });
    message.textContent=won?(last?t('P2 上线了。伞下多了一个人。','P2 is online. There are two people under the umbrella.'):
      t('P2 亮了。下一段线路已经接通。','P2 is lit. The next circuit is ready.')):
      helped?t(`已转动 ${selected+1} 号镜片。沿着光束，看下一面镜子。`,`Turned mirror ${selected+1}. Follow the beam to the next mirror.`):hints[level];
    go.dataset.arc=won?(last?'win':'next'):'assist';
    go.textContent=won?(last?t('回到游戏厅','Back to arcade'):t('下一关  →','Next stage  →')):t('帮我转一步','Help with one turn');
  }
  function start(){
    puzzle=lightPuzzle(level);selected=0;draw();
    root.focus({preventScroll:true});
  }
  function rotate(i){
    if(won||!puzzle.mirrors[i])return;
    selected=i;puzzle.flip(i);draw();
    (won?go:glass.querySelectorAll('button')[i]).focus({preventScroll:true});
  }
  function dispose(){
    closed=true;root.removeEventListener('click',click);root.remove();
  }
  function action(id){
    if(closed)return;
    if(id==='exit'){dispose();onExit();}
    else if(id==='reset')start();
    else if(id==='assist'&&!won){selected=puzzle.assist();draw(true);}
    else if(id==='next'&&won&&level<stages.length-1){level++;start();}
    else if(id==='win'&&won&&level===stages.length-1){dispose();onWin();}
    else if(id?.startsWith('mirror'))rotate(Number(id.slice(6))-1);
  }
  function click(e){action(e.target.closest('button[data-arc]')?.dataset.arc);}
  function key(e){
    if(closed||e.altKey||e.ctrlKey||e.metaKey)return false;
    const k=e.code||e.key;
    let id;
    if(k==='Escape')id='exit';
    else if(k==='KeyR'||/^r$/i.test(k))id='reset';
    else if(k==='KeyH'||/^h$/i.test(k))id='assist';
    else if(/^(Digit|Numpad)?[1-6]$/.test(k))id='mirror'+k.at(-1);
    else if(k==='Enter'||k==='NumpadEnter'||k==='Space'||k===' '){
      id=(e.composedPath?.()[0]??e.target)?.dataset?.arc||(won?go.dataset.arc:'mirror'+(selected+1));
    }else if(!won&&['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(k)){
      const n=puzzle.mirrors.length;
      selected=(selected+(['ArrowRight','ArrowDown'].includes(k)?1:-1)+n)%n;
      draw();glass.querySelectorAll('button')[selected].focus({preventScroll:true});
    }else return false;
    e.preventDefault?.();
    if(!e.repeat&&id)action(id);
    return true;
  }
  root.addEventListener('click',click);start();
  return {key,dispose};
}
