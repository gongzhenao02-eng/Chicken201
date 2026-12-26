// Both drills measure active time only. The meter and the release use the
// same clock. Time spent with the browser tab hidden does not count.
const marks=[.39,.74,.55],periods=[2.4,2.06,1.72];
export function courtDrill(id,random=Math.random){
  const basket=id==='hoops';
  const order=[1,2,3,4];
  if(!basket)for(let i=3;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  const game={
    phase:'ready',score:0,elapsed:0,shots:[],answers:[],order,
    get index(){return Math.max(0,this.shots.length-Number(this.phase==='result'||this.phase==='complete'));},
    get target(){return marks[this.index];},
    get meter(){
      const u=(this.elapsed/periods[this.index])%1;
      return 1-Math.abs(2*u-1);
    },
    get cue(){
      const i=Math.floor(this.elapsed/.9);
      return this.phase==='watch'&&this.elapsed-i*.9<.72?order[i]:0;
    },
    advance(dt){
      if(this.phase!=='aim'&&this.phase!=='watch')return;
      this.elapsed+=Math.max(0,dt);
      if(!basket&&this.elapsed>=3.6)this.phase='recall';
    },
    act(key){
      if(this.phase==='complete')return;
      if(key==='go'){
        if(basket&&(this.phase==='ready'||this.phase==='result')){
          this.elapsed=0;this.phase='aim';
        }else if(basket&&this.phase==='aim'){
          const delta=this.meter-this.target,dist=Math.abs(delta);
          const points=dist<=.037?100:dist<=.085?70:dist<=.14?35:0;
          this.shots.push({points,delta});this.score+=points;
          this.phase=this.shots.length===3?'complete':'result';
        }else if(!basket&&['ready','recall'].includes(this.phase)&&!this.answers.length){
          this.elapsed=0;this.phase='watch';
        }
      }else if(this.phase==='recall'&&/^[1-4]$/.test(key)){
        if(+key===order[this.answers.length])this.score+=100;
        this.answers.push(+key);
        if(this.answers.length===4)this.phase='complete';
      }
    }
  };
  return game;
}

const css=`
:host{display:block;outline:none;color:#f4fbff;background:#0a2036;font:500 15px/1.45 system-ui,sans-serif;--gold:#ffd470;--mint:#8feada;border-radius:17px;overflow:hidden}
*{box-sizing:border-box}
header,.bar,.actions,.scores{display:flex;align-items:center;gap:10px}
header{padding:15px 19px;background:#102d47}
h2{margin:0;font:600 clamp(21px,4vw,30px)/1.14 Georgia,"Songti SC",serif}
small,.guide{color:#aec8d6;display:block;font-size:13px}
header small{color:var(--mint);font-weight:650}
.stats{margin-left:auto;text-align:right;white-space:nowrap}
.stats b{font-size:21px;color:var(--gold);font-variant-numeric:tabular-nums}
button{appearance:none;border:1px solid #819bab99;min-height:44px;cursor:pointer;touch-action:manipulation;padding:7px 13px;font:650 15px/1.3 system-ui;border-radius:10px;background:#10354e;color:#effaff}
button:focus-visible{outline:3px solid white;outline-offset:2px}
button:enabled:hover{filter:brightness(1.13)}
button:active{transform:translateY(1px)}
button:disabled{cursor:default;opacity:.7}
section{padding:14px 19px}
.actions{margin:10px 0}
[data-drill=go]{background:var(--gold);color:#102d47;flex:1}
.bar{justify-content:space-between;padding:0 0 12px;color:var(--mint)}
.scores i{font:650 14px system-ui;min-width:28px;text-align:center;background:#20435a;color:#a5c6cf;border-radius:6px;padding:4px}
.scores .good{color:#163d3b;background:var(--mint)}
.scores .miss{color:#fff1df;background:#924936}
.note{min-height:3em;padding:12px 0 0}
.ground{position:relative;background:#0a6366;border-radius:14px;isolation:isolate;overflow:hidden}
svg{display:block;width:100%;height:clamp(124px,27dvh,220px)}
.gauge{height:24px;margin:12px 7px 0;position:relative;border-radius:7px;background:repeating-linear-gradient(90deg,#5f7487 0 1px,#2b475d 1px 5%);}
.mark{position:absolute;height:100%;width:28%;left:0;transform:translateX(-50%);background:linear-gradient(90deg,#8fc6ac77 20%,#81dfc0 20% 37%,var(--gold) 37% 63%,#81dfc0 63% 80%,#8fc6ac77 80%);border-radius:5px}
.pin{position:absolute;width:5px;top:-5px;bottom:-5px;left:0;transform:translateX(-50%);border-radius:3px;background:white;box-shadow:0 0 0 2px #0a2036}
.court{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:3px;background:#f1fbf1;margin:15px;border:3px solid #f1fbf1}
.court:before{content:"";position:absolute;inset:9%;border:2px solid #effffc99;pointer-events:none;z-index:1}
.court button{min-height:clamp(62px,13vh,106px);border-radius:0;background:#088687;border:0;font:bold 25px system-ui;opacity:1}
.court button:nth-child(n+3){background:#097478}
.court button.hot{background:var(--gold);color:#0b2037}
.court b{position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);background:#10334e;border:2px solid white;color:var(--gold);border-radius:50%;font-size:23px;width:48px;height:48px;display:grid;place-items:center;pointer-events:none}
@media(max-width:450px),(max-height:500px){
 header,section{padding:10px 12px}header,.scores{gap:5px}button{font-size:14px;padding:7px 10px}.guide,small{font-size:12px}.stats b{font-size:18px}.bar{padding-bottom:8px}.note{font-size:14px}
}
@media(max-height:480px){svg{height:84px}.court{margin:6px}.court button{min-height:44px}.court b{width:32px;height:32px;font-size:18px}.note{padding-top:8px;min-height:0}.actions{margin:7px 0}}
`;
const board=`<div class="ground">
<svg viewBox="0 0 560 220" aria-hidden="true">
 <path fill="#0b4e59" d="M0 178H560V220H0Z"/>
 <path d="M0 187H560 M420 177Q369 193 420 210H560 M0 214H560" fill="none" stroke="#bee5d5" stroke-width="2"/>
 <path d="M472 43L511 121V195H458" fill="none" stroke="#c2d6db" stroke-width="12"/>
 <path d="M513 117V189H459" fill="none" stroke="#132f4c" stroke-width="20"/>
 <path d="M465 23V99" stroke="#fff" stroke-width="9"/>
 <path d="M407 80L420 124H443L453 80 M408 80L442 124 M453 80L420 124 M425 80L437 124 M439 80L425 124" stroke="#fff" stroke-width="2" fill="none"/>
 <path stroke="#ff713b" stroke-width="6" d="M404 80H466"/>
 <path d="M100 159Q272 -48 445 48L430 77" stroke="#9ae8d7" fill="none" stroke-dasharray="4 9" stroke-width="3"/>
 <ellipse cx="100" cy="191" rx="26" ry="5" fill="#082b40"/>
 <g class="ball" transform="translate(100 159)" stroke="#412620" stroke-width="2">
  <circle r="15" fill="#ff944e"/>
  <path d="M-15 0H15 M0 -15V15 M-9 -12Q2 0 -9 12 M9 -12Q-2 0 9 12" fill="none"/>
 </g>
</svg></div>
<div class="gauge" aria-hidden="true"><i class="mark"></i><b class="pin"></b></div>`;

export function mountDrill(parent,{id,lang,best=0,onFinish,onClose}){
  const t=(cn,en)=>lang==='en'?en:cn,basket=id==='hoops';
  const name=basket?t('擦板入筐','Off the Glass'):t('回到中场','Back to Base');
  const host=document.createElement('div');
  host.id='drills111';host.lang=lang;host.dataset.id=id;host.tabIndex=-1;
  host.setAttribute('role','group');host.setAttribute('aria-label',name);
  const root=host.attachShadow({mode:'open'});
  const button=(key,label)=>'<button type="button" data-drill="'+key+'">'+label+'</button>';
  root.innerHTML=`<style>${css}</style>
    <header><div><small>${basket?t('篮球 · 定点投篮','Basketball · Bank shots'):t('羽毛球 · 四角步法','Badminton · Four corners')}</small>
    <h2>${name}</h2></div><div class="stats"><b></b><small></small></div>${button('exit',t('退出','Exit')+' ×')}</header>
    <section><div class="bar"><strong></strong><div class="scores"></div></div>
    ${basket?board:'<div class="ground"><div class="court">'+[1,2,3,4].map(n=>button(n,n)).join('')+'<b aria-live="polite"></b></div></div>'}
    <div class="note" role="status"></div>
    <div class="actions">${button('go','')}${button('reset',t('重来','Reset'))}</div>
    <small class="guide">${basket?t('空格 启动或出手 · R 重来 · Esc 退出','Space Start or shoot · R Reset · Esc Exit'):t('空格 看示范 · 1–4 选场角 · R 重来 · Esc 退出','Space Watch · 1–4 Corners · R Reset · Esc Exit')}</small>
    </section>`;
  parent.append(host);
  const el=query=>root.querySelector(query);
  const go=el('[data-drill="go"]'),pin=el('.pin'),mark=el('.mark'),ball=el('.ball');
  const corners=[...root.querySelectorAll('.court button')],center=el('.court b');
  let game=courtDrill(id),high=best,closed=false,raf=0,last=0,currentCue=-1;
  const active=()=>game.phase==='aim'||game.phase==='watch';
  // A bank shot reverses horizontal velocity at the glass. Gravity and
  // vertical velocity continue through contact. The rim is 25 units below.
  let arc;
  function animateShot(shot){
    if(!ball.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const frames=[],short=!shot.points&&shot.delta<0;
    const carry=short?244:345,impact=shot.points?48:short?113:31;
    const drop=impact-159+414;
    for(let i=0;i<=40;i++){
      const t=(short?1.16:1.32)*i/40;
      const x=100+carry*Math.min(t,1)-(short?-29:shot.points?50:282)*Math.max(0,t-1);
      const y=159-414*t+drop*t*t;
      frames.push({transform:'translate('+x+'px,'+y+'px) rotate('+(-530*t)+'deg)'});
    }
    arc=ball.animate(frames,{duration:780,fill:'forwards'});
  }
  function draw(){
    if(basket){
      pin.style.left=game.meter*100+'%';
      mark.style.left=game.target*100+'%';
      if(game.phase==='aim'||game.phase==='ready'){
        if(arc){arc.cancel();arc=null;}
        ball.setAttribute('transform','translate(100 159)');
      }else{
        const shot=game.shots.at(-1);
        ball.setAttribute('transform',shot.points?'translate(430 144)':
          shot.delta<0?'translate(353 170)':'translate(355 127)');
      }
    }else if(currentCue!==game.cue){
      currentCue=game.cue;
      corners.forEach((b,i)=>b.classList.toggle('hot',i+1===currentCue));
      center.textContent=currentCue||'•';
    }
  }
  function render(){
    const {phase,score,answers,shots}=game;
    const done=phase==='complete',aim=phase==='aim',watch=phase==='watch';
    host.dataset.phase=phase;
    el('.stats b').textContent=score+' / '+(basket?300:400);
    el('.stats small').textContent=t('最佳 ','Best ')+high;
    el('.bar strong').textContent=done?t('本轮结束','Round complete'):basket?
      t('投篮 ','Shot ')+(game.index+1)+' / 3':watch?t('记住顺序','Watch closely'):t('四角顺序','Footwork order');
    el('.scores').innerHTML=Array.from({length:basket?3:4},(_,i)=>{
      const value=basket?shots[i]?.points:answers[i];
      if(value===undefined)return '<i>–</i>';
      return '<i class="'+((basket?value>0:value===game.order[i])?'good':'miss')+'">'+value+'</i>';
    }).join('');
    go.disabled=watch||(!basket&&!done&&answers.length>0);
    go.textContent=done?t('再来一轮','Play again'):basket?aim?t('出手','Shoot'):t('启动','Start'):
      watch?t('观察中','Watch'):answers.length?t('选择下一个场角','Pick the next corner'):phase==='recall'?t('再看一次','Watch again'):t('开始示范','Show pattern');
    for(const b of corners)b.disabled=phase!=='recall';
    const shot=shots.at(-1);
    el('.note').textContent=basket?
      (shot&&!aim?(shot.points?t('擦板命中  +','Bank shot  +')+shot.points:shot.delta<0?t('球偏短了。','Short of the rim.'):t('球偏长了。','Too much power.')):
        t('白线进入金色区域时出手。靠近中心得 100 分，绿色区域也计分。','Shoot as the white line crosses gold. The center earns 100 points. Green earns partial credit.')):
      done?t('示范顺序  ','Pattern  ')+game.order.join('  →  '):
      phase==='recall'?t('按刚才的顺序点击四个场角。每次答对得 100 分。','Tap the four corners in order. Each correct step earns 100 points.'):
      t('记住依次亮起的四个场角，等示范结束后按顺序点击。','Remember the four lit corners. Wait until the pattern ends, then repeat it.');
    draw();
  }
  function pause(){cancelAnimationFrame(raf);raf=0;}
  function advance(now){
    const dt=Math.max(0,now-last);last=Math.max(now,last);
    game.advance(dt/1000);
  }
  function tick(now){
    raf=0;
    if(closed||!host.isConnected){dispose();return;}
    if(document.hidden)return;
    advance(now);
    if(!active()){render();return;}
    draw();raf=requestAnimationFrame(tick);
  }
  function resume(){
    if(active()&&!document.hidden&&!raf){last=performance.now();raf=requestAnimationFrame(tick);}
  }
  const visibility=()=>document.hidden?pause():resume();
  function act(action){
    if(closed||!host.isConnected||document.hidden)return;
    if(action==='exit'){dispose();onClose();return;}
    if(action==='reset'||game.phase==='complete'&&action==='go'){
      pause();game=courtDrill(id);render();return;
    }
    const before=game.phase;
    if(before==='complete')return;
    if(before==='aim'&&action==='go')advance(performance.now());
    game.act(action);
    if(!active())pause();
    if(game.phase==='complete')high=Math.max(high,game.score);
    render();resume();
    if(before==='aim'&&action==='go')animateShot(game.shots.at(-1));
    if(game.phase==='complete')onFinish(game.score);
  }
  const click=e=>{
    const action=e.target.closest('button')?.dataset.drill;
    if(action)act(action);
  };
  function key(e){
    if(closed||!host.isConnected||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return false;
    const action={Escape:'exit',KeyR:'reset',Space:'go',Enter:'go'}[e.code]||
      (!basket&&/^(Digit|Numpad)[1-4]$/.test(e.code)?e.code.at(-1):null);
    if(!action)return false;
    if(e.code==='Enter'&&root.activeElement?.tagName==='BUTTON')return false;
    if(!e.repeat)act(action);
    return true;
  }
  function dispose(){
    if(closed)return;
    closed=true;pause();arc?.cancel();
    document.removeEventListener('visibilitychange',visibility);
    root.removeEventListener('click',click);host.remove();
  }
  root.addEventListener('click',click);
  document.addEventListener('visibilitychange',visibility);
  render();host.focus({preventScroll:true});
  return {key,dispose};
}
