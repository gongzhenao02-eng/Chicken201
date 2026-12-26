import {identities} from './names110.mjs';
import {letters109} from './letters109.mjs';
import {echoes109} from './echoes109.mjs';
import {journal109,halls} from './journal109.mjs';
import {mount24} from './twentyfour109.mjs';
import {mountArcade} from './arcade109.mjs';
import {mountObject} from './objects109.mjs';
import {print109} from './prints109.mjs';
import {token109} from './tokens109.mjs';
import {stellaLit} from './stella108.mjs';

export const stories={...letters109,...echoes109};
const palette={
 A:['#673916','#ffdc9d'],B:['#073953','#8defe6'],C:['#642239','#ffbe9a'],D:['#393345','#ffe6a6'],
 E:['#742b15','#ffc58e'],G:['#271652','#82ffeb'],H:['#1e474b','#ffdd95']
};
const art=a=>'ABCD'.includes(a)?print109(a):token109(a);
const element=(parent,tag,text='',cls='')=>{
 const v=document.createElement(tag);v.textContent=text;v.className=cls;parent.append(v);return v;
};
function theme(el,a){
 el.style.setProperty('--ink',palette[a][0]);el.style.setProperty('--foil',palette[a][1]);
}
export function pages(d,c){
 return c<0?d.intro:[...d.intro,...d.replies[c],...d.after];
}
export function reply(d,c){
 return [d.ending[0],d.callbacks[c],...d.ending.slice(1)];
}
export function objective(a,st){
 if(st.phase===6)return '';
 if(!st.phase||st.phase===5)return 'guest';
 return stories[a].order[Math.min(2,st.phase-1)];
}
export function createSecrets(host,letter,visit){
 const {j,say:t,save,stop,show,story}=host;
 const {read,update}=journal109(j,save);
 const tr=pair=>t(...pair),name=a=>tr(stories[a].name),goal=a=>objective(a,read()[a]);
 const lit=a=>!!read()[a]&&read()[a].phase>=5;
 const count=()=>[...halls].filter(lit).length+Number(stellaLit(j));
 const label=(a,p)=>p==='guest'?name(a):story.label(a,p);
 const matches=a=>a===letter()&&Object.hasOwn(stories,a);
 const clue=(a,st)=>{
  const d=stories[a],n=st.phase;
  if(!n)return st.page?t('对话停在第 '+(st.page+1)+' 页。','Bookmark on page '+(st.page+1)+'.'):
   tr(d.role)+t('在星形标记下等你。',' · Look for the star marker.');
  if(n<4)return tr(d.clues[n-1]);
  if(n===4)return a==='G'?t('在 G-00 解开 24 点的前两题。','Solve the first two Make 24 stages on G-00.'):
   t('回到','Return to ')+label(a,d.order[2])+t('，打开最后的机关。',' to examine the last object.');
  return n===5?t('把你的发现告诉'+name(a)+'。','Bring your discovery to '+name(a)+'.'):tr(d.reward)+'  ✓';
 };
 function hint(a){
  const st=read()[a];if(!st.phase&&!st.page||st.phase===6)return '';
  return '✦  '+name(a)+'   ·   '+label(a,goal(a))+'    /    M';
 }
 let request,box,shadow,panel,game,a,d,mode,index,report='',go=null,choose=null;
 function button(parent,id,txt,fn,cls=''){
  const el=element(parent,'button',txt,cls),owner=j.progress;el.type='button';el.dataset.secret=id;
  el.onclick=()=>{if(el.isConnected&&owner===j.progress)fn();};return el;
 }
 const ready=()=>!!box?.isConnected&&request?.owner===j.progress&&matches(a);
 const focus=()=>box?.focus({preventScroll:true});
 function dispose(){game?.dispose();game=null;go=choose=null;box=panel=shadow=request=null;}
 function begin(hall,kind,at=0){
  if(!matches(hall))return;
  request={hall,kind,at,owner:j.progress};report='';show('secrets109');
 }
 function meet(hall){
  const st=read()[hall];
  if(!st.phase)return begin(hall,'intro',st.page);
  if(st.phase<5)return begin(hall,'hint');
  begin(hall,'ending',st.phase===5?st.reply:0);
 }
 function banner(parent,hall){
  const st=read()[hall],data=stories[hall],p=goal(hall);
  const part=element(parent,'div','','secrets109');theme(part,hall);
  element(part,'strong','✦   '+name(hall)+'    /    '+tr(data.title));
  element(part,'p',clue(hall,st));
  if(p)button(part,'visit',t('前往  ·  ','Go to  ·  ')+label(hall,p),()=>visit(hall,p));
  else button(part,'return',t('回访  ·  ','Revisit ')+name(hall),()=>visit(hall,'guest'));
  button(part,'shelf',t('纪念册  ','Album  ')+count()+' / 8',()=>begin(hall,'shelf'));
  if(hall==='G')machines(part,'both');
 }
 function machines(parent,p){
  if(p!=='left')button(parent,'math',t('G-00  ·  24 点','G-00  ·  Make 24')+((read().mask&3)===3?'  ✓':''),()=>begin('G','math'));
  if(p!=='right')button(parent,'light',t('G-02  ·  借光','G-02  ·  Borrowed Light')+(read().light?'  ✓':''),()=>begin('G','light'));
 }
 // A clue can only be taken in the original object panel reached by its
 // distance and line-of-sight check. Rereading a journal never collects it.
 function offer(parent,hall,p){
  if(!matches(hall))return;
  const st=read()[hall],n=stories[hall].order.indexOf(p);
  if(n>=0&&st.phase>0){
   if(n===st.phase-1){
    button(parent,'inspect','✦  '+name(hall)+t('  ·  查看线索  ','  ·  Inspect  ')+(n+1)+' / 3',()=>{
     if(!matches(hall)||read()[hall].phase!==n+1)return;
     const res=update({[hall]:{...st,phase:n+2}});
     if(res==='full')return host.toast(problem(res));
     begin(hall,'trace',n);report=res;warning();
    });
   }else if(n===2&&st.phase===4)button(parent,'object','✦  '+tr(stories[hall].title),()=>begin(hall,'object'));
   else if(n<st.phase-1)button(parent,'review',t('重看线索  ','Read clue  ')+(n+1),()=>begin(hall,'trace',n));
   else element(parent,'p',name(hall)+'  ·  '+clue(hall,st),'caption');
  }
  if(hall==='G'&&(p==='left'||p==='right'))machines(parent,p);
 }
 function problem(r){
  return r==='full'?t('手记已满，暂时无法记录。','Journal full. Progress cannot be recorded.'):
   t('暂存于本次游戏，请重试保存。','Only saved in this session. Retry saving.');
 }
 function warning(){
  if(!panel||!report||report==='ok')return;
  const msg=element(panel,'div',problem(report),'error');msg.setAttribute('role','alert');
  if(report==='unsaved')button(msg,'retry',t('重试保存','Retry'),()=>{if(save()){msg.remove();report='ok';}});
 }
 function put(change){
  report=update({[a]:{...read()[a],...change}});
  if(report==='full'){warning();return false;}
  return true;
 }
 function render(body){
  if(!request||request.owner!==j.progress||!matches(request.hall))return;
  a=request.hall;d=stories[a];
  element(body,'style',layout);
  box=element(body,'div');box.id='secrets109';box.tabIndex=-1;
  shadow=box.attachShadow({mode:'open'});
  element(shadow,'style',style);panel=element(shadow,'div');theme(panel,a);
  paint(request.kind,request.at);
 }
 function gameView(){
  const done=()=>{if(ready()&&read()[a].phase===4&&put({phase:5}))paint('prize');};
  const lang=j.lang,opts={a,lang,onExit:stop,onWin:done};
  if(mode==='light'){
   game=mountArcade(panel,{...opts,onWin:()=>{
    if(!ready())return;
    report=update({light:true});paint('beam');
   }});return;
  }
  if(mode==='object'&&a!=='G'){game=mountObject(panel,opts);return;}
  const story=read().G.phase===4;
  if(story&&(read().mask&3)===3)return done();
  game=mount24(panel,{...opts,mask:read().mask,story,onSolve:n=>{
   if(!ready())return false;
   report=update({mask:read().mask|(1<<n)});
   return report==='ok'?true:report==='full'?false:problem(report);
  }});
 }
 function paint(kind,page=0){
  game?.dispose();game=null;go=choose=null;mode=kind;index=page;
  // A locale change repaints the dialog, including non-persistent clue and replay pages.
  request.kind=kind;request.at=page;
  panel.replaceChildren();box.dataset.kind=kind;box.dataset.page=String(page+1);box.dataset.hall=a;
  box.dataset.speaking=String(['intro','ending','replay','hint'].includes(kind));
  panel.className='';box.parentElement.scrollTop=0;focus();
  if(['object','math','light'].includes(kind))return gameView();
  const st=read()[a],reading=kind==='intro',ending=kind==='ending',replay=kind==='replay';
  const trace=kind==='trace',prize=kind==='prize',shelf=kind==='shelf';
  const lines=reading||replay?pages(d,st.choice):ending?reply(d,st.choice):prize?d.reveal:null;
  panel.className='paper';
  const sky=element(panel,'div','','sky');
  const meta=element(sky,'div','DKU    /    '+a+'    ✦    '+(shelf?'ALBUM':trace?'0'+(page+1)+'   /   03':ending?t('回信','REPLY'):tr(d.role)),'meta');
  if(host.changeLanguage)button(meta,'language',t('English','ZH'),host.changeLanguage,'language');
  element(sky,'h2',shelf?t('八扇窗','Eight Windows'):prize?tr(d.reward):tr(d.title));
  if(!shelf)element(sky,'span',name(a)+(lines?'     ·     '+(page+1)+' / '+(reading?16:lines.length):''),'by');
  const content=element(panel,'div','','inside');
  const text=x=>element(content,'p',x,'words').setAttribute('aria-live','polite');
  const note=x=>element(content,'div',x,'note');
  const footer=()=>element(content,'div','','nav');
  const exit=nav=>button(nav,'close',t('回到大厅','Back to hall'),stop);
  const inspect=()=>paint('object');
  const target=()=>visit(a,goal(a));
  const advance=(nav,caption,fn)=>{go=fn;button(nav,'next',caption,fn,'primary');};
  if(shelf){
   const n=count();
   note(n+' / 8   ·   '+(n===8?t('八扇窗全亮了。把这本册子举起来，窗户恰好拼成一节亮着灯的晚班车。','All eight windows are lit. Lift the album and they form a late train.'):t('每扇窗里，住着一段回信。','Each window holds a letter.')));
   const rail=element(content,'div','','rail'+(n===8?' complete':''));
   for(const id of 'ABCDEFGH'){
    const f=id==='F',found=f?stellaLit(j):lit(id);
    element(rail,'span',id,found?'on':'');
   }
   const grid=element(content,'div','','album');
   for(const id of 'ABCDEFGH'){
    const f=id==='F',found=f?stellaLit(j):lit(id);
    const entry=element(grid,'div','','print');
    if(!f&&found){const img=element(entry,'img');img.src=art(id);img.alt=tr(stories[id].reward);}
    element(entry,'strong',id+'  ·  '+(f?identities.F.guest:name(id)));
    element(entry,'small',found?(f?t('对岸  ·  回 F 栋西翼看原画',identities.F.prize+' · F west wing'):tr(stories[id].reward)):f?t('西翼 · 红门之间向左','West wing · turn left between the doors'):tr(stories[id].title));
    if(!f&&read()[id].phase===6)element(entry,'p',tr(stories[id].callbacks[read()[id].choice]));
   }
   exit(footer());return;
  }
  if(kind==='beam'){
   text(t('最后一面镜子转过去，二号机终于亮了。伞下的两道人影，正朝相反的方向挪出半步。','The last mirror turns. P2 lights up. Beneath the umbrella, each figure takes half a step in a different direction.'));
   const nav=footer();button(nav,'again',t('再玩一局','Play again'),()=>paint('light'));exit(nav);
  }else if(trace){
   text(tr(d.discoveries[page]));note(clue(a,st));
   const nav=footer();exit(nav);
   if(page===2&&st.phase===4)advance(nav,a==='G'?t('启动 24 点','Play Make 24'):t('仔细看看','Examine'),inspect);
  }else if(kind==='hint'){
   text(clue(a,st));
   d.discoveries.slice(0,st.phase-1).forEach((x,i)=>note('0'+(i+1)+'   '+tr(x)));
   const nav=footer();button(nav,'replay',t('重读','Read again'),()=>paint('replay'));exit(nav);
   advance(nav,t('前往线索处','Go to clue'),target);
  }else{
   if(prize){
    const img=element(content,'img');img.alt=tr(d.reward);img.src=art(a);
   }
   if((reading||replay)&&page===6)note(t('你说　','You said   ')+tr(d.choices[st.choice]));
   text(tr(lines[page]));
   const ask=reading&&page===5&&st.choice===-1;
   if(ask){
    choose=i=>{if(ready()&&st.choice<0&&d.choices[i]&&put({choice:i,page:6}))paint('intro',6);};
    d.choices.forEach((v,i)=>button(content,'choice'+i,(i+1)+'    '+tr(v),()=>choose(i),'answer'));
   }
   const last=page===lines.length-1;
   if(last&&(prize||reading&&!ask))note(clue(a,st));
   if(last&&ending)note(t('已收录  ·  ','In your album  ·  ')+tr(d.reward));
   const nav=footer();
   if(page)button(nav,'prev',t('上一页','Back'),()=>paint(kind,page-1));
   if(last&&ending)button(nav,'replay',t('重读初遇','Read again'),()=>paint('replay'));
   exit(nav);
   if(!last)advance(nav,t('继续  →','Next  →'),()=>{
    if(reading&&st.phase===0&&!put({page:page+1,phase:page===14?1:0}))return;
    if(ending&&st.phase===5&&!put({reply:page+1,phase:page===3?6:5}))return;
    paint(kind,page+1);
   });
   else if(!ask&&last&&replay)button(nav,'return',t('返回','Return'),()=>paint(st.phase>=5?'ending':'hint'));
  }
  warning();
 }
 function key(e){
  if(!ready()||e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.code==='Tab')return false;
  if(game)return game.key(e);
  if(e.code==='Escape'){stop();return true;}
  if(e.repeat)return true;
  if((e.code==='Enter'||e.code==='Space')&&shadow.activeElement?.tagName==='BUTTON')return false;
  if(/^(Digit|Numpad)[123]$/.test(e.code))choose?.(+e.code.at(-1)-1);
  else if(e.code==='ArrowLeft')panel.querySelector('[data-secret=prev]')?.click();
  else if(['Space','ArrowRight','Enter','Key'+host.s.prefs.bind].includes(e.code))go?.();
  else return false;
  return true;
 }
 return {name,lit,hint,goal,meet,banner,offer,render,dispose,focus,key,
  get speaking(){return !!box&&['intro','ending','replay','hint'].includes(mode);}};
}
const layout=`
dialog[aria-labelledby=heading][data-page=secrets109][open]:not(.wc-native){display:block;width:min(720px,94vw);height:fit-content;min-height:0;max-height:92dvh;margin:auto;padding:0;border:none;border-radius:18px;background:transparent;overflow:auto}
dialog[aria-labelledby=heading][data-page=secrets109][open]:not(.wc-native):has(#secrets109[data-speaking=true]){margin:auto auto 2.5dvh;max-height:58dvh}
dialog[aria-labelledby=heading][data-page=secrets109][open]:not(.wc-native):has(#secrets109[data-speaking=true])::backdrop{background:linear-gradient(transparent 34%,#07122169);backdrop-filter:none}
@media(min-width:740px) and (min-aspect-ratio:23/20){
 dialog[aria-labelledby=heading][data-page=secrets109][open]:not(.wc-native):has(#secrets109[data-speaking=true]){width:min(510px,51vw);max-height:92dvh;margin:auto max(3.5vw,26px) auto auto}
 dialog[aria-labelledby=heading][data-page=secrets109][open]:not(.wc-native):has(#secrets109[data-speaking=true])::backdrop{background:linear-gradient(90deg,transparent 32%,#07122170)}
}
dialog[data-page=secrets109]:not(.wc-native)>header{display:none}
dialog[data-page=secrets109]:not(.wc-native)>article{display:block;padding:0;max-height:inherit;overflow:auto;scrollbar-width:thin}
#secrets109{outline:0;width:100%}
`;
const style=`
:host{display:block;line-height:1.5;--paper:#fff9ec}
*{box-sizing:border-box}
.paper{background:var(--paper);border-radius:18px;overflow:hidden;color:#1b2a32}
.sky{display:grid;grid-template-columns:minmax(0,1fr) auto;overflow-wrap:anywhere;align-items:end;gap:8px 15px;color:var(--paper);padding:24px clamp(18px,5vw,36px);background:radial-gradient(circle at 85% 110%,#ffffff20 0 18%,transparent 18.2% 24%,#ffffff0a 24.2% 31%,transparent 31.2%),var(--ink)}
.meta{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--foil);letter-spacing:.1em;font:600 13px/1.6 system-ui;white-space:pre-wrap}
h2{font:600 clamp(22px,4vw,29px)/1.22 Georgia,"Songti SC",serif;letter-spacing:.02em;margin:0}
.by{font:600 15px/1.5 system-ui;white-space:pre-wrap;color:var(--foil)}
.inside{padding:clamp(18px,5vw,36px)}
.words{min-height:4.5em;font:500 clamp(17px,3.6vw,21px)/1.8 Georgia,"Songti SC",serif;margin:0 0 20px;letter-spacing:.025em}
.note,.error{font:500 15px/1.65 system-ui;padding:11px 16px;background:#4330130a;border-left:3px solid var(--ink);margin:0 0 14px}
.error{color:#9d330d}
.nav{border-top:1px solid #39352a25;display:flex;flex-wrap:wrap;gap:8px;padding-top:14px;justify-content:flex-end}
.paper button{border:1px solid #46390e33;cursor:pointer;font:600 15px/1.4 system-ui;padding:10px 16px;background:transparent;color:var(--ink);min-height:44px;border-radius:9px;touch-action:manipulation;white-space:pre-wrap}
.paper button:hover,.paper button:focus-visible{outline:2px solid var(--ink);outline-offset:1px}
.paper button.primary{color:white;background:var(--ink)}
.paper button.answer{display:block;width:100%;text-align:left;margin:0 0 12px}
.paper img{display:block;width:100%;aspect-ratio:5/2;border-radius:10px;margin:0 0 14px}
.album{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:14px}
.print{border-radius:12px;padding:12px;background:#f4ead7;align-content:center}
.print small,.print strong{display:block}
.print p{font-size:14px;margin:8px 0 0}
.rail{display:flex;gap:5px;padding:12px 12px 18px;background:#273c4a;margin-bottom:16px;border-radius:12px}
.rail span{color:#94aab8;flex:1;border:1px solid #607989;background:#172d3a;border-radius:8px;text-align:center;padding:5px 0}
.rail .on{background:#ffe4a7;color:#512a17;box-shadow:0 0 12px #ffba5d66}
.rail.complete{border-bottom:5px double #ffc363}
@media(max-width:739px),(max-aspect-ratio:23/20){
 :host([data-speaking=true]) .inside{padding:14px 16px}
 :host([data-speaking=true]) .words{margin:0 0 12px;font-size:17px;line-height:1.58;min-height:0}
 :host([data-speaking=true]) .sky{grid-template-columns:1fr;gap:4px;padding:12px 16px}
 :host([data-speaking=true]) .sky h2{font-size:19px}
 :host([data-speaking=true]) .by{font-size:13px}
 :host([data-speaking=true]) .answer{margin-bottom:7px}
}
@media(max-width:500px){.sky{grid-template-columns:1fr;padding:16px 18px;gap:5px}.album{grid-template-columns:1fr}.paper button{font-size:14px;padding:8px 12px}.nav{gap:6px}.words{min-height:0}}
.paper .meta .language{font:650 13px/1.3 system-ui;color:var(--paper);border:1px solid #ffffff63;padding:6px 12px;min-height:34px;flex:none}
`;
