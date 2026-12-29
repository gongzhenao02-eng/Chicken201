// Exact reduced rationals. The only inputs are the four small integers on the
// cabinet. Combining two tiles consumes them both, even with repeated values.
const ops=['+','−','×','÷'];
function tile(n,d=1,expr=String(n)){
 if(!d)return null;
 if(d<0){n=-n;d=-d;}
 let a=Math.abs(n),b=d;while(b)[a,b]=[b,a%b];
 return {n:n/a,d:d/a,expr};
}
export const deal=nums=>nums.map(n=>tile(n));
export const value=t=>String(t.n)+(t.d===1?'':'/'+t.d);
export const won=hand=>hand.length===1&&hand[0].n===24*hand[0].d;
export function combine(hand,i,op,j){
 const a=hand[i],b=hand[j];
 if(i===j||!a||!b||!ops.includes(op))return null;
 const left=a.n*b.d,right=b.n*a.d,den=a.d*b.d;
 const [n,d]=op==='+'?[left+right,den]:op==='−'?[left-right,den]:op==='×'?[a.n*b.n,den]:[left,right];
 const c=tile(n,d,'('+a.expr+' '+op+' '+b.expr+')');
 return c?[...hand.filter((_,k)=>k!==i&&k!==j),c]:null;
}
// Search only on hint request. Each move is indexed into the *current* hand.
export function solve(hand,integersOnly=false){
 const dead=new Set();
 function visit(h){
  if(h.length===1)return won(h)?[]:null;
  const key=h.map(value).sort().join('|');if(dead.has(key))return null;
  for(let i=0;i<h.length;i++)for(let j=0;j<h.length;j++)if(i!==j)for(const op of ops){
   if((op==='+'||op==='×')&&j<i)continue;
   const next=combine(h,i,op,j);if(!next||integersOnly&&next.at(-1).d!==1)continue;
   const rest=visit(next);
   if(rest)return [[i,op,j],...rest];
  }
  dead.add(key);return null;
 }
 return visit(hand);
}
// 01–15 require a non-integer intermediate. 16–24 allow several approaches.
export const challenges=[
 [7,3,3,7],[1,4,5,6],[8,3,8,3],[1,5,5,5],[4,3,6,1],[7,4,7,4],
 [2,11,11,2],[5,7,11,5],[6,1,8,6],[2,7,7,10],[5,12,2,3],[11,7,5,7],
 [10,2,5,5],[12,1,8,12],[4,10,2,10],[7,5,3,13],[7,2,7,1],[10,8,1,3],
 [9,5,4,12],[1,3,6,9],[5,6,7,8],[2,5,7,11],[3,5,8,13],[13,7,4,11]
];
export function mount24(root,{lang,mask=0,onSolve,onExit,onWin,story=false}){
 const t=(cn,en)=>lang==='zh'?cn:en;
 const add=(el,tag,txt,cls='')=>{
  const v=document.createElement(tag);v.className=cls;v.textContent=txt;el.append(v);return v;
 };
 add(root,'style',css);
 const ui=add(root,'div','','cab24');
 const two=i=>String(i+1).padStart(2,'0');
 const clear=i=>!!(mask&(1<<i));
 const first=()=>challenges.findIndex((_,i)=>!clear(i));
 let stage,history,selected,op,msg,picker=false,dead=false,error='';
 const hand=()=>history.at(-1);
 const disc=t('按顺序点数字、运算符、另一个数字。每个数只用一次，结果要恰好为 24。','Pick a tile, an operator, then a second tile. Use all four once to make exactly 24.');
 function reset(i){
  picker=false;stage=i;history=[deal(challenges[i])];selected=-1;op='';msg='';draw();
 }
 function press(k){
  if(dead||picker||won(hand()))return;
  const h=hand();msg='';
  if(k==='undo'){
   if(selected<0&&history.length>1)history.pop();
   selected=-1;op='';
  }else if(k==='hint'){
   const path=solve(h);op='';selected=-1;
   if(path?.length){
    const [i,s,j]=path[0];selected=i;op=s;
    msg=t('试试这一步　','Try this move   ')+value(h[i])+' '+s+' '+value(h[j]);
   }else msg=t('这条路走不通了，撤销一步再看看。','No way to 24 from here. Undo a step.');
  }else if(ops.includes(k)){
   if(selected<0)msg=t('先选一个数字。','Pick a number first.');else op=k;
  }else if(h[k]){
   if(k===selected){selected=-1;op='';}
   else if(selected<0||!op)selected=k;
   else {
    const next=combine(h,selected,op,k);
    if(!next)msg=t('除数不能为零，请换一个数。','Cannot divide by zero. Choose another tile.');
    else{
     history.push(next);selected=-1;op='';
     if(won(next)){
      const result=onSolve(stage);
      if(result!==false)mask|=1<<stage;
      if(typeof result==='string')error=result;
      if(result===false)error=t('手记已满，本次未记录。','Journal full. This solve was not saved.');
     }
    }
   }
  }
  draw();
 }
 function btn(parent,id,label,fn,cls=''){
  const b=add(parent,'button',label,cls);b.type='button';b.dataset.t24=id;
  b.onclick=()=>{if(!dead&&ui.contains(b))fn();};return b;
 }
 function draw(){
  ui.replaceChildren();ui.dataset.stage=stage+1;
  const h=hand(),yes=won(h),count=challenges.filter((_,i)=>clear(i)).length;
  const top=add(ui,'div','','strip');
  add(top,'strong','G–00   /   '+t('24 点','MAKE 24'));
  btn(top,'pick',picker?t('返回本局','Resume'):t('选关 ','Levels ')+count+' / 24',()=>{picker=!picker;draw();});
  btn(top,'exit',t('离开','Exit')+'  ×',onExit);
  if(error)add(ui,'div',error,'warning');
  if(picker){
   for(const [lo,hi,title] of [[0,2,t('邵棋的两道题','Kit’s two challenges')],[2,15,t('分数进阶','Fraction lab')],[15,24,t('自由挑战','Freestyle')]]){
    add(ui,'h3',title);
    const grid=add(ui,'div','','grid');
    for(let i=lo;i<hi;i++)btn(grid,'level'+i,(clear(i)?'✓ ':'')+two(i)+'   ·   '+challenges[i].join(' '),()=>reset(i),clear(i)?'done':'');
   }
   return;
  }
  const screen=add(ui,'div','','crt');
  add(screen,'div','STAGE  '+two(stage)+'   /   '+(stage<2?'STORY':stage<15?'FRACTIONS':'FREESTYLE'),'tag');
  const title=add(screen,'div',yes?'24':challenges[stage].join('   '),'neon');
  if(yes)title.classList.add('won');
  const eq=add(screen,'div',yes?h[0].expr.slice(1,-1)+' = 24':selected>=0?value(h[selected])+'  '+(op||'…')+'  ?':history.length>1?h.at(-1).expr+' = '+value(h.at(-1)):t('允许分数与负数','Fractions and negatives allowed'),'equation');
  eq.setAttribute('aria-live','polite');
  if(yes){
   add(ui,'p',count===24?t('全 24 题已解开。','All 24 solved.'):stage<2&&(mask&3)===3?t('两题都亮了。','Both challenges lit.'):t('这一题解开了。','Stage clear.'),'info');
   if(story&&(mask&3)===3)btn(ui,'win',t('翻开二号机灯片','Reveal the second panel'),onWin,'go');
   else btn(ui,'next',first()<0?t('回到选关','Level select'):t('下一题','Next stage')+'   →',()=>{if(first()<0){picker=true;draw();}else reset(first());},'go');
   btn(ui,'reset',t('再试一种解法','Try another solution'),()=>reset(stage),'again');return;
  }
  const row=add(ui,'div','','tiles');
  h.forEach((x,i)=>{
   const b=btn(row,'tile'+i,value(x),()=>press(i),'num');
   b.setAttribute('aria-pressed',String(i===selected));
   b.title=x.expr;b.setAttribute('aria-label',(i+1)+' · '+x.expr+' = '+value(x));
   add(b,'small',String(i+1).padStart(2,'0'));
  });
  const operations=add(ui,'div','','ops');
  ops.forEach((k,i)=>{
   const b=btn(operations,'op'+i,k,()=>press(k));b.setAttribute('aria-pressed',String(k===op));
  });
  const line=add(ui,'p',msg||(h.length===1?t('这次得到 ','You got ')+value(h[0])+t('，可以撤销后再试。','. Undo and try again.'):disc),'info');
  line.setAttribute('role','status');
  const nav=add(ui,'div','','nav');
  btn(nav,'undo',t('撤销','Undo'),()=>press('undo')).disabled=history.length===1&&selected<0;
  btn(nav,'reset',t('重来','Reset'),()=>reset(stage));
  btn(nav,'hint',t('提示一步','Hint'),()=>press('hint'));
  add(ui,'div',t('键盘  1–4 选位置   + − * /  运算   Z 撤销   H 提示','Keys  1–4 tile positions   + − * /   Z undo   H hint'),'keys');
 }
 function key(e){
  if(e.code==='Tab'||dead)return false;
  if(e.repeat)return true;
  if(e.code==='Escape'){if(picker){picker=false;draw();}else onExit();return true;}
  if(picker)return false;
  if(yesFocus(e))return false;
  if(won(hand())&&e.code==='Enter'){ui.querySelector('.go').click();return true;}
  if(e.code==='KeyR')reset(stage);
  else if(e.code==='KeyH')press('hint');
  else if(['KeyZ','Backspace'].includes(e.code))press('undo');
  else if(/^[1-4]$/.test(e.key))press(Number(e.key)-1);
  else if(['+','-','*','/','='].includes(e.key))press(({'+':'+','=':'+','-':'−','*':'×','/':'÷'})[e.key]);
  else return false;
  return true;
 }
 function yesFocus(e){return (e.code==='Enter'||e.code==='Space')&&e.composedPath?.()[0]?.tagName==='BUTTON';}
 reset(story&&(mask&3)===3?0:Math.max(0,first()));
 return {key,dispose(){dead=true;root.replaceChildren();}};
}
const css=`
.cab24{font:500 15px/1.4 system-ui,sans-serif;color:#dfeefa;background:radial-gradient(ellipse at 85% 0,#432460,transparent 52%),#120f26;padding:clamp(12px,4vw,27px);border:1px solid #8664b2;border-radius:18px;box-shadow:inset 0 0 32px #6b45d21c}
.cab24 *{box-sizing:border-box}
.cab24 .strip,.cab24 .nav,.cab24 .tiles,.cab24 .ops{display:flex;gap:9px;align-items:stretch}
.cab24 .strip{align-items:center;gap:6px}
.cab24 strong{font:bold clamp(14px,4vw,21px)/1.25 monospace;letter-spacing:1px;color:#fff2ab;margin-right:auto}
.cab24 button{background:#282441;color:#f7edff;border-radius:10px;border:1px solid #64537f;min-height:44px;min-width:0;padding:7px 9px;font:600 14px/1.3 system-ui;cursor:pointer;touch-action:manipulation;transition:filter .12s,transform .12s}
.cab24 button:hover{filter:brightness(1.3)}
.cab24 button:active{transform:translateY(2px)}
.cab24 button:focus-visible{outline:3px solid #ffdb82;outline-offset:1px}
.cab24 button:disabled{opacity:.42;cursor:default}
.cab24 .crt{text-align:center;border-radius:15px;margin:15px 0;box-shadow:0 3px #563777,inset 0 0 28px #07091b;border:2px solid #544371;padding:14px 4px;background:repeating-linear-gradient(0,#0615289c 0 2px,#13152d70 2px 4px),radial-gradient(ellipse at center,#174457,#080b1c)}
.cab24 .tag,.cab24 .keys{font:600 12px/1.5 monospace;letter-spacing:1px;color:#d1b5f8;text-align:center}
.cab24 .neon{font:bold clamp(30px,8vw,56px)/1.3 monospace;white-space:pre;color:#89fff2;text-shadow:0 0 23px #07e1ed96}
.cab24 .won{color:#fff2b3;text-shadow:0 0 28px #ff5c9e}
.cab24 .equation{font:600 clamp(14px,4vw,20px)/1.4 monospace;color:#ffbddd}
.cab24 .num{position:relative;flex:1;padding:13px 0 8px;min-height:78px;font:650 clamp(18px,5vw,32px)/1 monospace;overflow-wrap:anywhere;background:linear-gradient(#2c304e,#20243f);color:#92fff7;border-color:#38848e;box-shadow:0 4px #13495b}
.cab24 small{position:absolute;top:5px;left:6px;font:12px monospace;opacity:.8}
.cab24 .ops{margin-top:16px}
.cab24 .ops button{flex:1;font:700 24px monospace;color:#ffb4d4;background:#452342;box-shadow:0 3px #762553;border-color:#ad4a79}
.cab24 button[aria-pressed=true],.cab24 .go{background:#78f4e0;color:#0f2137;box-shadow:0 0 20px #71fff54d;border-color:#fff}
.cab24 .ops button[aria-pressed=true]{background:#ff81b4}
.cab24 .info{min-height:2.75em;text-align:center;color:#eee4ff;margin:16px auto 6px;font-size:15px}
.cab24 .nav button{flex:1}
.cab24 .keys{margin:12px auto 0;font-size:11px;letter-spacing:.25px}
.cab24 .go,.cab24 .again{display:block;min-width:64%;margin:12px auto}
.cab24 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:6px}
.cab24 .grid button{font:600 13px monospace;padding:6px 2px}
.cab24 .done{color:#80f2d1}
.cab24 h3{margin:16px 0 6px;font-size:14px;color:#fac0dc}
.cab24 .warning{color:#ffca92}
@media(max-width:440px){.cab24 .strip button{font-size:12px;padding:6px}.cab24 .tiles,.cab24 .ops{gap:6px}.cab24 .neon{font-size:clamp(24px,7vw,30px)}}
@media(max-height:550px){.cab24 .keys{display:none}.cab24 .crt{margin:6px 0;padding:3px}.cab24 .neon{font-size:26px}.cab24 .num{min-height:54px}.cab24 .info{min-height:0;margin:10px auto}.cab24 .ops{margin-top:9px}}
`;
