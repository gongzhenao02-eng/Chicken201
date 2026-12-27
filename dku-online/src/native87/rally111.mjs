// Side-on serve practice. Lengths are metres, flight time is in seconds.
// The toss is slowed down for input. The same ballistic solution feeds the
// preview, the animation and the score, including the instant of a net hit.
const gravity=9.81, hand=-9.55, tape=2.43, radius=.105;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const targets=[5,7,3.5,8,2.5,6.5];
const peak=[1.24,1.19,1.10,1.02,.94,.86];
const tossHeight=u=>1.43+1.75*(1-(u-1)**2);
const snap=x=>clamp(Math.round(x*2)/2,2,8.5);

export function serve111(aim,timing,target){
  const offset=timing-1,drop=Math.abs(offset)>.44;
  const h=tossHeight(timing);
  // A slightly late swing carries long. Swinging early loses horizontal speed.
  const bias=Math.sign(offset)*Math.max(0,Math.abs(offset)-.075);
  const duration=1.72-(aim-2)*.045;
  const vx=drop?0:(aim-hand)/duration*(1+bias*.59);
  const vy=drop?-1:(radius-tossHeight(1))/duration+gravity*duration*.5;
  const height=t=>h+vy*t-gravity*t*t*.5;
  const down=(y,v)=>(v+Math.sqrt(v*v+2*gravity*(y-radius)))/gravity;
  const end=down(h,vy),cross=vx?-hand/vx:Infinity;
  const block=cross<end&&height(cross)<tape+radius;
  const netY=block?height(cross):0;
  const rebound=block?Math.min(0,vy-gravity*cross)*.32:0;
  const time=block?cross+down(netY,rebound):end;
  function at(t){
    t=clamp(t,0,time);
    if(block&&t>=cross){
      const s=t-cross;
      return {x:-vx*.19*s,y:netY+rebound*s-gravity*s*s*.5};
    }
    return {x:hand+vx*t,y:height(t)};
  }
  const x=at(time).x,d=Math.abs(x-target);
  const fault=drop?'drop':block||x<=0?'net':x>9?'out':'';
  const score=fault?0:d<=.4?100:d<=1.2?65:25;
  return {score,fault,time,x,at};
}

export function sixUp(){
  let index=0,aim=5,phase='ready',elapsed=0,flight=null,hit=0;
  const scores=[];
  function take(u){
    hit=u;flight=serve111(aim,u,targets[index]);phase='flight';elapsed=0;
  }
  return {
    get index(){return index;},get aim(){return aim;},get target(){return targets[index];},
    get phase(){return phase;},get scores(){return scores.slice();},
    get total(){return scores.reduce((a,b)=>a+b,0);},
    get flight(){return flight;},get elapsed(){return elapsed;},
    get u(){return phase==='toss'?elapsed/peak[index]:hit;},
    aimAt(n){if(phase==='ready'&&Number.isFinite(n))aim=snap(n);},
    go(){
      if(phase==='result'){
        ++index;phase='ready';flight=null;elapsed=hit=0;
      }else if(phase==='ready')phase='toss';
      else if(phase==='toss')take(elapsed/peak[index]);
    },
    advance(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      if(phase==='toss'){
        elapsed+=dt;
        if(elapsed>=peak[index]*1.9)take(1.9);
      }else if(phase==='flight'){
        elapsed=Math.min(flight.time,elapsed+dt);
        if(elapsed>=flight.time){
          scores.push(flight.score);
          phase=scores.length===targets.length?'complete':'result';
        }
      }
    }
  };
}

// Bake the hall and court once. Only the serve, contact cue and athlete move.
const W=680,H=238,scale=30,x=m=>340+m*scale,y=m=>202-m*scale;
function stroke(c,color,weight,...points){
  c.strokeStyle=color;c.lineWidth=weight;c.beginPath();
  c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.stroke();
}
function disk(c,color,x,y,r){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function fade(c,top,bottom,a,b){
  const g=c.createLinearGradient(0,top,0,bottom);
  g.addColorStop(0,a);g.addColorStop(1,b);return g;
}
function makeCourt(c){
  const rect=(color,...coords)=>{c.fillStyle=color;c.fillRect(...coords);};
  rect(fade(c,0,200,'#09172d','#254d61'),0,0,W,H);
  const windows=fade(c,36,124,'#23506c','#8ac6c0');
  for(let i=0;i<13;i++){
    const a=6+i*52;
    rect('#10233c',a-2,37,48,89);rect(windows,a,39,44,84);
    rect('#183952',a+21,39,2,84);
    for(const b of [81,104])rect('#244960',a,b,44,2);
    stroke(c,'#77989b66',1,a,39,a+44,39,a+44,123);
  }
  for(let i=-1;i<7;i++){
    const a=i*104-24;
    stroke(c,'#0a1b32',5,a,0,a+52,32,a+104,0);
    stroke(c,'#39536a',1,a,2,a+52,34,a+104,2);
    rect('#11283f',a+20,12,64,7);
    rect('#fff3cc',a+22,17,60,3);
    c.fillStyle=fade(c,20,116,'#fae3a738','#ffffff00');
    c.beginPath();c.moveTo(a+22,20);c.lineTo(a+82,20);c.lineTo(a+142,128);c.lineTo(a-36,128);c.fill();
  }
  rect('#122944',0,31,W,6);rect('#3c5970',0,36,W,1);
  rect('#142940',0,123,W,66);
  for(let i=0;i<4;i++){
    const b=125+i*12;
    for(let j=0;j<39;j++){
      if(j%13===6)continue;
      const a=j*18-7;
      rect(i===1?'#366677':'#23485f',a,b,15,7);
      rect(i===1?'#51869a':'#456c81',a,b,15,1);
      rect('#0f273e',a,b+7,15,4);
    }
  }
  rect('#0c2036',0,171,W,22);rect('#506879',0,171,W,2);
  for(let a=0;a<W;a+=54)rect('#385062',a,174,1,18);
  for(const a of [91,542]){
    c.fillStyle='#0a3d50';c.beginPath();c.moveTo(a,37);c.lineTo(a+48,37);
    c.lineTo(a+48,99);c.lineTo(a+24,111);c.lineTo(a,99);c.fill();
    stroke(c,'#c8a75f',2,a+3,40,a+3,96,a+24,107,a+45,96,a+45,40);
    c.fillStyle='#f4ddb1';c.font='bold 14px Georgia,serif';c.textAlign='center';
    c.fillText('DKU',a+24,67);
    stroke(c,'#82cec3',2,a+16,80,a+24,86,a+32,80);
  }
  rect(fade(c,192,H,'#956a50','#e3ac73'),0,192,W,46);
  for(let a=0;a<45;a++)rect(a%2?'#ffffff0f':'#5b412212',a*16,192,15,46);
  for(const b of [197,205,216,231])rect('#79523959',0,b,W,1);
  rect('#36bdbf66',x(-9),195,540,23);
  for(const m of [-9,-3,0,3,9])rect('#fff8d8',x(m)-1,194,2,25);
  rect('#fff8d8',x(-9),194,540,1);rect('#fff8d8',x(-9),218,540,2);
  for(const m of [1,2,4,5,6,7,8])rect('#fff8d888',x(m)-.5,218,1,6);
  // Net, post pads, white tape and striped antenna.
  const net=y(tape);
  rect('#092441',327,net,15,30);
  for(let a=328;a<343;a+=4)rect('#92b4b8',a,net,1,30);
  for(let b=net;b<net+30;b+=4)rect('#92b4b8',327,b,15,1);
  rect('#fff5cf',327,net-1,15,3);rect('#faf2d8',339,net-24,2,80);
  for(let b=net-24;b<net;b+=6)rect('#e56345',339,b,2,3);
  rect('#092c43',334,net+4,12,72);rect('#1d7279',335,net+4,8,72);
  rect('#79e2ce',335,net+4,8,4);
  rect('#93c9c9',335,198,8,2);
}
function ball(c,cx,cy,angle){
  c.save();c.translate(cx,cy);c.rotate(angle);
  disk(c,'#10283a',0,0,8.7);disk(c,'#fff6c9',0,0,7.7);
  for(let i=0;i<3;i++){
    c.rotate(Math.PI*2/3);
    c.fillStyle=i===0?'#195488':'#e69e2b';
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3,0,-6,-2,-5.6,-4.9);
    c.quadraticCurveTo(-3,-8.8,2,-7.2);c.quadraticCurveTo(-2,-5,0,0);c.fill();
  }
  c.restore();
}
function player(c,lift,swing){
  c.save();c.translate(36,203-lift);
  c.lineCap='round';c.lineJoin='round';
  const skin='#cf825c',jersey='#27abac';
  stroke(c,'#a7644b',5,0,-25,7,-15,5,-3);
  stroke(c,'#fff1d5',5,5,-4,12,-3);
  stroke(c,skin,5,-3,-25,-6,-14,-12,-2);
  stroke(c,'#eaf3da',5,-13,-2,-7,0);
  stroke(c,'#123250',9,-4,-26,-5,-19);
  stroke(c,'#10223d',7,2,-26,5,-20);
  stroke(c,'#14304a',6,-6,-14,-7,-12);
  // Upper body and off hand.
  stroke(c,'#ac6b4e',3.6,4,-40,10,-36,16,-43);
  stroke(c,jersey,12,-2,-31,2,-43);
  stroke(c,'#f2bf63',2,-6,-31,-3,-43);
  stroke(c,'#fff8db',1.5,3,-39,2,-34);
  disk(c,skin,4,-51,6.2);disk(c,'#182437',2,-54,6);
  disk(c,skin,7,-50,3.6);disk(c,'#2e2630',8.2,-50,1);
  stroke(c,'#ffc45d',2,-3,-53,9,-53);
  // Bend the hitting arm behind the shoulder and extend through contact.
  const angle=-2.25+swing*2.3;
  const elbowX=-2+11*Math.cos(angle),elbowY=-43+11*Math.sin(angle);
  const tip=-1.36+swing*1.9;
  stroke(c,'#edb687',4,-2,-43,elbowX,elbowY,elbowX+11*Math.cos(tip),elbowY+11*Math.sin(tip));
  disk(c,'#147d8a',-2,-43,3.6);
  c.restore();
}

const css=`
:host{display:block;width:100%;max-width:680px;margin:auto;color:#f6f1e3;background:#0d2138;font:500 15px/1.45 system-ui,sans-serif;border-radius:16px;overflow:hidden}
*{box-sizing:border-box}
.top,.buttons,.line,.steps{display:flex;align-items:center;gap:8px}
.top,.line,.steps{justify-content:space-between}
.top{padding:13px 18px}
h2{font:italic 700 29px/1 Georgia,serif;margin:0;letter-spacing:-.03em}
small{font-size:12px;color:#a6c7cf;display:block;font-weight:600}
.stats{text-align:right;font:600 16px/1.4 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#ffdb91;margin-left:auto}
button{cursor:pointer;min-height:44px;background:#18364e;color:inherit;border-radius:9px;border:1px solid #5890a24d;font:600 15px/1.3 system-ui;padding:8px 14px;touch-action:manipulation}
button:hover:enabled,button:focus-visible{outline:2px solid #ade9db;outline-offset:-3px}
button:disabled{cursor:default;opacity:.58}
.steps{background:#091929;padding:7px 18px}
.steps span{flex:1;padding:3px 0;text-align:center;font:650 13px/1.35 ui-monospace,monospace;border-top:2px solid #476179;color:#96b2bf}
.steps .now{color:#ffda95;border-color:currentColor}
.steps .saved{color:#80e2d0;border-color:currentColor}
.steps .fault{color:#ffa999;border-color:currentColor}
canvas{display:block;width:100%;height:auto;touch-action:manipulation}
.pad{padding:13px 18px}
.line{font-size:13px;color:#99ded3;font-variant-numeric:tabular-nums}
.goal{color:#ffda95}
.status{display:grid;margin:6px 0 0;min-height:2.9em;line-height:1.45}
.status div{grid-area:1/1}
.reserve{visibility:hidden}
/* The hard stops are three nested solid bands. Avoid a cold gradient
   pipeline on the timed toss. Keep the moving cursor above both bands. */
.track{width:100%;height:7px;margin:9px 0 12px;border-radius:8px;background:#3f6578;position:relative}
.track::before,.track::after{content:"";position:absolute;inset:0 34%;background:#6ebeac}
.track::after{inset:0 42%;background:#ffc45d}
.track i{position:absolute;z-index:1;display:block;width:5px;height:17px;top:-5px;border-radius:3px;background:white;box-shadow:0 0 0 2px #0d2138;left:50%;transform:translateX(-50%)}
.track[hidden]{display:block;opacity:.3}
.track[hidden] i{visibility:hidden}
.buttons button{min-width:48px}
.buttons .go{flex:1;background:#ffcf77;color:#10233a;border-color:transparent;font-weight:750}
.buttons .go:focus-visible,.buttons .go:hover:enabled{outline-color:#12364f}
.guide{text-align:center;margin-top:11px}
@media(max-width:440px){.top,.pad{padding:10px}.steps{padding:7px 10px}.steps,.buttons,.top{gap:5px}button{font-size:14px;padding:7px 9px}.buttons button{min-width:42px}.status{font-size:14px;min-height:4.35em}.stats{font-size:14px}h2{font-size:23px}.guide{font-size:11px}.line{font-size:12px}}
@media(max-height:560px){:host{display:grid;grid-template-columns:minmax(0,1fr) minmax(228px,40%);align-items:center}.top{grid-column:1/-1;padding:4px 10px}.steps{grid-column:1;grid-row:2;padding:4px 8px}canvas{grid-column:1;grid-row:3}.pad{grid-column:2;grid-row:2/4;padding:8px}.guide{display:none}button,.buttons button{min-width:38px;min-height:39px;padding:6px;font-size:13px}.status{font-size:13px;min-height:4.35em;margin:4px 0 0}.line{font-size:12px}h2{font-size:22px}}
@media(max-height:560px) and (max-width:480px){:host{display:block}.status{min-height:2.9em}}
`;

export function mountRally(parent,{lang,best=0,onFinish,onClose}){
  const t=(zh,en)=>lang==='en'?en:zh;
  const host=document.createElement('div');
  host.id='rally111';host.lang=lang==='en'?'en':'zh';host.tabIndex=-1;
  host.setAttribute('role','group');host.setAttribute('aria-label',t('排球 · 六球挑战','Volleyball · Six Up'));
  const root=host.attachShadow({mode:'open'});
  const label=t('六球挑战','Six Up');
  const button=(id,title,cls='')=>'<button type="button" class="'+cls+'" data-rally="'+id+'">'+title+'</button>';
  root.innerHTML=`<style>${css}</style>
    <header class="top"><div><h2>${label}</h2><small>${t('排球 · 发球训练','Volleyball · Serving')}</small></div>
    <div class="stats"><span></span><small></small></div>${button('exit',t('退出','Exit')+' ×')}</header>
    <div class="steps"></div>
    <canvas aria-label="${t('发球场地。点击球网右侧调整落点，也可用下方左右键。','Serve to the right. Choose an aim point on the court or use the arrows below.')}"></canvas>
    <div class="pad">
      <div class="line"><strong class="goal"></strong><strong class="aim"></strong></div>
      <div class="status"><div class="reserve" aria-hidden="true"></div><div class="call" role="status" aria-live="polite"></div></div>
      <div class="track" hidden><i></i></div>
      <div class="buttons">
        ${button('left','←')}${button('right','→')}${button('go','','go')}${button('reset',t('重来','Reset'))}
      </div>
      <small class="guide">${t('← → 瞄准　·　空格 抛球或击球　·　R 重来　·　Esc 退出','← → Aim　·　Space Toss or serve　·　R Reset　·　Esc Exit')}</small>
    </div>`;
  parent.append(host);
  const find=s=>root.querySelector(s),control=id=>find('[data-rally="'+id+'"]');
  const canvas=find('canvas'),c=canvas.getContext('2d'),bg=document.createElement('canvas');
  const steps=find('.steps'),track=find('.track'),timer=find('.track i');
  const go=control('go'),left=control('left'),right=control('right');
  left.setAttribute('aria-label',t('缩短半米','Aim half a metre shorter'));
  right.setAttribute('aria-label',t('加长半米','Aim half a metre farther'));
  const density=clamp(Math.ceil(globalThis.devicePixelRatio||1),1,2);
  for(const item of [canvas,bg]){
    item.width=W*density;item.height=H*density;
    // The court is painted once. In Windows Chromium, rasterising that
    // still on the CPU avoids a cold GPU shader on the first timed toss.
    // Keep the animated foreground on the normal accelerated canvas.
    const still=item===bg&&/Windows/i.test(globalThis.navigator?.userAgent||'');
    item.getContext('2d',still?{willReadFrequently:true}:undefined).scale(density,density);
  }
  makeCourt(bg.getContext('2d'));
  let game=sixUp(),high=Number.isInteger(best)?clamp(best,0,600):0;
  let raf=0,last=0,closed=false;
  const live=()=>!closed&&host.isConnected;
  const active=()=>game.phase==='toss'||game.phase==='flight';

  function draw(){
    const {phase,u,flight,target,aim,elapsed}=game;
    c.drawImage(bg,0,0,W,H);
    const gold='#ffce69',mint='#8bffeb',gx=x(target),ax=x(aim);
    c.save();
    c.fillStyle=fade(c,115,217,'#fbe48900','#fcd1698c');c.fillRect(gx-36,115,72,102);
    c.fillStyle='#ffe0a38a';c.fillRect(gx-36,196,72,21);
    c.fillStyle=gold;c.fillRect(gx-12,196,24,21);
    stroke(c,'#6d4218',2,gx-6,202,gx+6,212);stroke(c,'#6d4218',2,gx-6,212,gx+6,202);
    // An unobscured landing sight and a dotted path for an on-time serve.
    if(!flight){
      const preview=serve111(aim,1,target);
      for(let i=1;i<25;i++){
        const p=preview.at(preview.time*i/25);
        disk(c,'#071627a6',x(p.x),y(p.y),2.7);disk(c,mint,x(p.x),y(p.y),1.65);
      }
      stroke(c,'#0b243b',6,ax-8,228,ax,221,ax+8,228);
      stroke(c,mint,3,ax-8,228,ax,221,ax+8,228);
    }
    const moving=phase==='toss';
    const serve=flight&&flight.fault!=='drop',lift=moving?Math.max(0,1-((u-1)/.52)**2)*29:
      serve?Math.max(0,1-((u-1+elapsed*1.7)/.52)**2)*29:0;
    const swing=moving?.26*Math.min(1,u):serve?Math.min(1,.55+elapsed*2.6):0;
    player(c,lift,swing);
    let px=x(hand),py=y(tossHeight(u));
    if(flight){
      for(let i=6;i>0;i--){
        const p=flight.at(elapsed-i*.025);
        if(phase==='flight')disk(c,'#ffe9b83b',x(p.x),y(p.y),8-i*.95);
      }
      const p=flight.at(elapsed);
      px=x(p.x);py=Math.min(y(p.y),198);
      if(px>W-10){
        px=W-10;stroke(c,gold,3,W-22,182,W-13,189,W-22,196);
      }
    }
    c.fillStyle='#1a1d3266';c.beginPath();c.ellipse(px,205,11,2.4,0,0,Math.PI*2);c.fill();
    ball(c,px,py,moving?u*3:flight?u*3+elapsed*6:0);
    c.restore();
    if(moving)timer.style.left=clamp(u*50,1,99)+'%';
  }
  function update(){
    const {phase,total,index,scores,aim,target,flight}=game;
    const ready=phase==='ready',complete=phase==='complete';
    host.dataset.phase=phase;host.dataset.round=String(index+1);
    find('.stats span').textContent=total+' / 600';
    find('.stats small').textContent=t('最佳 ','Best ')+high;
    steps.replaceChildren();
    for(let i=0;i<targets.length;i++){
      const n=document.createElement('span'),v=scores[i];
      n.className=v!==undefined?(v?'saved':'fault'):i===index?'now':'';
      n.textContent=v!==undefined?'+'+v:'0'+(i+1);
      steps.append(n);
    }
    find('.goal').textContent=t('目标 ','Target ')+target.toFixed(1)+' m';
    find('.aim').textContent=t('瞄准 ','Aim ')+aim.toFixed(1)+' m';
    track.hidden=phase!=='toss';
    canvas.style.cursor=ready?'crosshair':'default';
    go.disabled=phase==='flight';left.disabled=!ready||aim<=2;right.disabled=!ready||aim>=8.5;
    go.textContent={ready:t('抛球','Toss'),toss:t('击球','Serve'),flight:t('飞行中','In flight'),
      result:t('下一球','Next'),complete:t('再来一局','Play again')}[phase];
    let line;
    if(ready)line=t('点击右半场或按 ← → 对准金色目标。抛球后，等白线到金色区中央再击球。',
      'Tap the right court or use ← → to aim at gold. Toss, then serve when the white line reaches the gold centre.');
    else if(phase==='toss')line=t('在最高点击球！白线到金色区中央时按空格或点「击球」。','Serve at the top of the toss. Press Space or tap Serve in the gold centre.');
    else if(phase==='flight')line=t('看球的落点。','Watch the landing.');
    else{
      const result=flight.fault==='drop'?t('错过击球点。','Missed the toss.'):flight.fault==='net'?t('下网了。','Into the net.'):
        flight.fault==='out'?t('出界了。','Long.'):flight.score===100?t('正中目标！','Bullseye!'):
        flight.score===65?t('接近中心。','Close to centre.'):t('界内。','In bounds.');
      const tip=complete?t('六球结束，总分 '+total+' / 600。','Six serves complete. '+total+' / 600.'):
        flight.score===100?t('保持这个节奏。','Keep that rhythm.'):game.u<.925?t('下一球晚一点挥臂。','Swing later next time.'):
        game.u>1.075?t('下一球早一点挥臂。','Swing earlier next time.'):t('下一球让瞄准距离与目标一致。','Match your aim to the target distance.');
      line=result+'  +'+flight.score+'   ·   '+tip;
    }
    // Reserve the instruction height so the Serve button stays under a thumb.
    if(ready)find('.reserve').textContent=line;
    find('.call').textContent=line;
    draw();
  }
  function suspend(){
    if(raf)cancelAnimationFrame(raf);
    raf=last=0;
  }
  function resume(){
    if(!live()||document.hidden||!active()||raf)return;
    last=performance.now();raf=requestAnimationFrame(tick);
  }
  function tick(now){
    raf=0;
    if(!live()){dispose();return;}
    if(document.hidden)return;
    const was=game.phase;
    game.advance(Math.max(0,now-last)/1000);last=now;
    if(was===game.phase)draw();
    else if(game.phase==='complete'){
      high=Math.max(high,game.total);update();onFinish(game.total);
    }else update();
    if(active())raf=requestAnimationFrame(tick);
  }
  const visibility=()=>document.hidden?suspend():resume();
  document.addEventListener('visibilitychange',visibility);
  function dispose(){
    if(closed)return;
    closed=true;suspend();
    document.removeEventListener('visibilitychange',visibility);
    root.removeEventListener('click',click);host.remove();
  }
  function act(id){
    if(!live())return;
    if(id==='exit'){dispose();onClose();return;}
    if(id==='reset'||id==='go'&&game.phase==='complete'){
      suspend();game=sixUp();
    }else if(id==='left'||id==='right'){
      if(game.phase!=='ready')return;
      game.aimAt(game.aim+(id==='left'?-.5:.5));
    }else if(id==='go'&&game.phase!=='flight'){
      // Integrate up to the input event, not merely to the previous frame.
      if(game.phase==='toss'){
        const now=performance.now();game.advance((now-last)/1000);last=now;
      }
      game.go();
    }else return;
    update();resume();
  }
  function click(e){
    if(!live())return;
    const id=e.target.closest('button')?.dataset.rally;
    if(id)act(id);
    else if(e.target===canvas&&game.phase==='ready'){
      const box=canvas.getBoundingClientRect(),m=((e.clientX-box.left)/box.width*W-340)/scale;
      if(m>0){game.aimAt(m);update();}
    }
  }
  root.addEventListener('click',click);
  function key(e){
    if(!live()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return false;
    const id={ArrowLeft:'left',ArrowRight:'right',KeyR:'reset',Escape:'exit',Space:'go',Enter:'go'}[e.code];
    if(!id)return false;
    if(e.repeat&&id!=='left'&&id!=='right')return true;
    if(id==='go'&&root.activeElement?.tagName==='BUTTON'&&e.code==='Enter')return false;
    act(id);return true;
  }
  update();host.focus({preventScroll:true});
  return {dispose,key};
}
