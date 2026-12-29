import {identities} from './names110.mjs';

// One roll of film runs from the afternoon to the following morning.
// Each exposure has a physical mechanism. Pure string states make hints
// deterministic; no solving, drawing or listeners run on world frames.
const halls='ABCDEFGH';
export const shots={
 A:{at:'15:10',who:'程禾',colors:['#54270f','#ffcd7b'],title:['倒着投递','Return to sender'],
  guide:['把信件排成 1 到 5。点一封信，把它和左边所有的信一起翻转顺序。','Sort the mail from 1 to 5. Choose an envelope to reverse the stack from the left through that envelope.'],
  line:['架相机的地方正好挡着邮槽。我给来寄信的人鞠了八次躬，洗出来一看，像在谢幕。','The tripod blocked the mail slot. I bowed eight times to let people past. In the print I look like I’m taking a curtain call.'],
  start:'53142',goal:s=>s==='12345',n:5,
  step:(s,i)=>[...s.slice(0,i+1)].reverse().join('')+s.slice(i+1)},
 B:{at:'16:40',who:'池安',colors:['#053449','#82f3ed'],title:['水线','Waterline'],
  guide:['在大罐里量出 4 升水。两罐可以装满、倒空或互相倒水。倒到一罐空了或另一罐满了才停。','Measure 4 L in the large tank. Fill, empty or pour until one tank is empty or the other is full.'],
  line:['我想跟鱼合照。相机倒数到一，它钻进石头底下。倒是玻璃上那一排围观的人，个个都笑得很清楚。','I wanted a photo with the fish. At one on the countdown it hid under a rock. Every face in the glass behind me was grinning.'],
  start:'00',goal:s=>s[0]==='4',n:6,
  step(s,i){
   const [a,b]=[...s].map(Number),x=Math.min(a,3-b),y=Math.min(b,5-a);
   return [[5,b],[a,3],[a-x,b+x],[a+y,b-y],[0,b],[a,0]][i].join('');
  }},
 C:{at:'20:35',who:'闻遥',colors:['#501730','#ffbba5'],title:['散场灯','House lights'],
  guide:['点亮九盏灯。每个开关都会切换自己和上、下、左、右的灯。','Light all nine lamps. A switch toggles itself and its immediate neighbors above, below, left and right.'],
  line:['放映完我把灯逐排打开。有两个人还在最后一排坐着，把刚才没听清的那句台词各演了一遍。','I brought the lights up row by row. Two people stayed behind, each acting out a different version of the line they’d missed.'],
  start:'010100011',goal:s=>!s.includes('0'),n:9,
  step:(s,i)=>[...s].map((v,k)=>Math.abs(i%3-k%3)+Math.abs(Math.floor(i/3)-Math.floor(k/3))<=1?1-v:v).join('')},
 D:{at:'17:55',who:'郁青',colors:['#382d56','#ffda89'],title:['倒走的黄昏','Rewinding dusk'],
  guide:['每格两小时。两只钟都要指向 6 点。齿轮相连，转动一只也会拨动另一只。','Each tick is two hours. Set both dials to six. Their gears turn together, but in different ratios.'],
  line:['快门一响，太阳就沉下去了。那天我第一次在观测表上用铅笔写了两行，一行是时间，一行是天的颜色。','The sun went down with the click. For the first time I put two rows in my log, one for the time and one for the color of the sky.'],
  start:'25',goal:s=>s==='33',n:2,
  step:(s,i)=>String((+s[0]+(i?2:1))%6)+((+s[1]+(i?5:2))%6)},
 E:{at:'23:48',who:'岑雨',colors:['#582526','#ffbf83'],title:['夜班餐票','Supper for the late shift'],
  guide:['凭餐票挑三碗面，正好用掉 23 格。两碗加辣。再点一次可以退回。','Choose three bowls for exactly 23 meal stamps. Two should be spicy. Tap again to remove a bowl.'],
  line:['我把麦克风搁在空椅上。三个人吃面的声音里混着一声很轻的“谢谢”。我把耳机递给了掌勺的阿姨。','I put the mic on an empty chair. Beneath the sound of three people eating I caught a quiet “thank you.” I handed the cook my headphones.'],
  start:'000000',goal:s=>meal(s).join(',')==='3,23,2',n:6,
  step:(s,i)=>s[i]==='0'&&meal(s)[0]===3?s:s.slice(0,i)+(1-s[i])+s.slice(i+1)},
 F:{at:'19:12',who:'Stella',colors:['#102844','#f6d584'],title:['纸上的湖','A lake on paper'],
  guide:['点空格旁的画片，把夜景从左到右拼成 1、2、3、4、5，右下留空。','Slide tiles next to the gap to restore the landscape. Read 1 to 5 in rows, with the gap at bottom right.'],
  line:['速写簿上缺的一角被人撕去折了只小船。它留在窗台上，船舷上还连着我画的那条岸。','Someone made a boat from the torn corner of my sketchbook. I found it on the sill. My shoreline was still there, running along the hull.'],
  start:'350214',goal:s=>s==='123450',n:6,
  step(s,i){
   const k=s.indexOf('0'),a=[...s];
   if(Math.abs(i%3-k%3)+Math.abs((i>2)-(k>2))!==1)return s;
   [a[k],a[i]]=[a[i],a[k]];return a.join('');
  }},
 G:{at:'21:22',who:'邵棋',colors:['#28134d','#75f3d5'],title:['同屏异步','Split controls'],
  guide:['让两个玩家同时站上星格。左右相反，上下同步。碰墙时，只有被挡住的人停下。','Get both players onto the star. Left and right are mirrored, up and down shared. A wall stops just the player it blocks.'],
  line:['我和二号玩家终于挤进同一个像素。合照里只剩一个人。我们又开了一局，好好地、肩并肩地输了一次。','We finally squeezed into one pixel. Only one of us showed up in the picture. We played one more round and lost, properly, shoulder to shoulder.'],
  start:'ox',goal:s=>s==='hh',n:4,
  step:(s,i)=>[...s].map((v,k)=>{
   const p=parseInt(v,36),q=p+[-7,7,k?1:-1,k?-1:1][i];
   return wall[q]==='.'&&Math.abs(p%7-q%7)<=1?q.toString(36):v;
  }).join('')},
 H:{at:'00:17',who:'梁禾',colors:['#133942','#dfeebb'],title:['最后一班环线','The last local'],
  guide:['从 1 站出发，沿线点击下一站。每站只经停一次，最后到 7 站。走进死路可以撤回。','Start at 1. Follow a line to the next stop, visiting each station once. End at 7. Undo a move if you get stuck.'],
  line:['拉开车窗把相机递回去，才发现还剩一格。我问司机能不能等十秒。他关掉车灯，自己也跑了下来。','I slid open the window and handed back the camera. One exposure left. I asked for ten seconds. The driver switched off the lights and ran down to join us.'],
  start:'1',goal:s=>s.length===7&&s.endsWith('7'),n:7,
  step:(s,i)=>!s.includes(i+1)&&edges.some(e=>e.includes(s.at(-1))&&e.includes(i+1))?s+(i+1):s}
};
const edges=['12','13','23','24','35','45','46','56','57','67'];
const wall=['..#....','.#..##.','..#....','.#..#..','....#..'].join('');
const price=[4,6,7,8,9,11],hot=[0,1,1,0,1,0];
const meal=s=>[price.map(()=>1),price,hot].map(list=>list.reduce((v,n,i)=>v+n*s[i],0));
export const timeline=[...halls].sort((a,b)=>((+shots[a].at.replace(':','')+1200)%2400)-((+shots[b].at.replace(':','')+1200)%2400)).join('');
export function hint113(a,start){
 const {n,step,goal}=shots[a],q=[[start,-1]],seen=new Set([start]);
 // Finite search, run only on an explicit hint request. The largest board
 // (two players on 27 passable squares) has fewer than 1,000 states.
 for(let k=0;k<q.length;k++){
  const [s,first]=q[k];
  if(goal(s))return first;
  for(let i=0;i<n;i++){
   const next=step(s,i);
   if(!seen.has(next)){seen.add(next);q.push([next,k?first:i]);}
  }
 }
 return -1;
}
const prefix='ninth113/';
export function read113(rows){
 const raw=rows.find(s=>s.startsWith(prefix)),m=/^ninth113\/([0-9a-f]{2})\/([0-3])$/.exec(raw||'');
 const bits=m?parseInt(m[1],16):0;
 return {bits,end:bits===255?Number(m[2]):0};
}
const bit=a=>1<<halls.indexOf(a);
export function mark113(rows,a,ending=0){
 const {bits,end}=read113(rows),idx=rows.findIndex(s=>s.startsWith(prefix));
 if(a&&(!Object.hasOwn(shots,a)||ending)||!a&&(![1,2].includes(ending)||bits!==255))return false;
 // Keep the final journal slot available for the existing stamp route.
 if(idx<0&&(rows.length>=500||rows.length===499&&!rows.some(x=>x.startsWith('platform94/'))))return false;
 const n=bits|(a?bit(a):0);
 rows[idx<0?rows.length:idx]=prefix+n.toString(16).padStart(2,'0')+'/'+(end|ending);
 return true;
}

const svg=(v,art)=>'<svg aria-hidden="true" viewBox="'+v+'" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>';
const tile=(parent,name,text='',cls='')=>{
 const el=document.createElement(name);el.textContent=text;el.className=cls;parent.append(el);return el;
};
function action(parent,id,label,run,cls=''){
 const b=tile(parent,'button',label,cls);b.type='button';b.dataset.ninth=id;
 b.onclick=e=>{e.stopPropagation();if(b.isConnected)run();};return b;
}
const label=(x,y,s,c='#fff4cc',r=16)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="monospace" font-weight="700" font-size="'+r+'" fill="'+c+'">'+s+'</text>';
const group=(x,y,v)=>'<g transform="translate('+x+' '+y+')">'+v+'</g>';
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const lake='<rect width="300" height="200" fill="#1c2d53"/><circle cx="154" cy="51" r="35" fill="#fed490"/><path d="M0 85L56 57L140 89L260 40L300 84V200H0Z" fill="#316582"/><path d="M0 66L100 108L231 76L300 48V200H0Z" fill="#15394f"/><path d="M0 112H300V200H0Z" fill="#287a87"/><path d="M0 121Q47 99 90 115T190 115T300 120M0 168Q47 145 90 166T190 162T300 165" fill="none" stroke="#82d3cc" stroke-width="4"/><path d="M140 118H167M130 132H188M116 147H201M128 163H176M88 178H170M130 193H198" fill="none" stroke="#fbd292" stroke-width="6"/><path d="M0 200V172L66 141L90 148L140 200M300 200V110L217 200" fill="#0c2337"/>';
// A paper-cut contact print. The pictures and lettering come only from
// this module's fixed artwork and the eight original character names.
function print(a){
 const i=halls.indexOf(a),[ink,foil]=shots[a].colors;
 const hair=[
 'M21 61C10 15 77 10 72 63L50 40Z',
 'M19 75V49C19 12 70 16 71 48L72 75L56 42L31 45Z',
 'M15 51Q29 10 70 29L76 50L50 39L27 51Z',
 'M19 55L12 32L27 35L23 20L36 29L43 16L65 29L73 54L53 41Z',
 'M13 81Q9 16 48 23Q83 20 76 83L57 45L28 43Z',
 'M11 90Q4 28 40 22Q81 11 78 91L56 38L23 51Z',
 'M20 50Q9 31 38 24Q67 16 77 43L49 35L32 53L31 45Z',
 'M18 51Q20 29 36 24Q57 13 73 44L53 35L50 45L43 40Z'
 ][i];
 return '<rect width="90" height="127" fill="'+ink+'"/><path d="M0 0H90V28L0 80Z" fill="'+foil+'" opacity=".17"/><circle cx="'+(i%2?12:76)+'" cy="16" r="12" fill="'+foil+'"/>'+
 '<path d="'+hair+'" fill="#121828"/><path d="M37 59V77L45 92L55 76V60" fill="#d69572"/><ellipse cx="45" cy="49" rx="20" ry="24" fill="#ffcda7"/><path d="'+hair+'" fill="#121828"/>'+
 '<g fill="#251e2a"><circle cx="37" cy="53" r="1.65"/><circle cx="53" cy="53" r="1.65"/></g><path d="M41 62Q46 '+(64+i%4)+' 50 61" fill="none" stroke="#8a3843" stroke-width="1.7"/>'+
 (i===2||i===6?'<path d="M29 49H43V57H29ZM47 49H61V57H47ZM43 53H47" fill="none" stroke="#19203b" stroke-width="1.7"/>':'')+
 '<path d="M5 127Q4 79 35 77L45 88L56 77Q87 82 85 127" fill="'+foil+'"/><path d="M40 127L43 89L14 110M45 91L73 108L84 127H48" fill="'+ink+'" opacity=".28"/><path d="M0 111Q30 '+(i%2?88:134)+' 90 111" stroke="#fff0bb" stroke-width="3.5" fill="none"/>';
}
function display(parent,a,s,t,step,suggest){
 const stage=tile(parent,'div','','stage');
 const draw=(framing,art)=>{const screen=tile(stage,'div','','picture');screen.innerHTML=svg(framing,art);};
 const buttons=cols=>{const w=tile(stage,'div','','buttons');w.style.setProperty('--n',cols);return w;};
 const press=(w,i,txt,on=false)=>{
  const b=step(w,i,txt);
  if(on)b.classList.add('on');
  if(i===suggest)b.classList.add('tip');
  return b;
 };
 if(a==='A'){
  const w=buttons(5);
  [...s].forEach((x,i)=>{
   const b=press(w,i,x);b.classList.add('mail');
   b.disabled=!i;
  });
 }else if(a==='B'){
  draw('0 0 420 150',[...s].map((v,i)=>{
   const n=i?3:5,x=20+(i*210);
   return group(x,0,'<rect x="9" y="'+(128-v*22)+'" width="135" height="'+(v*22)+'" fill="#279aa9"/><path d="M8 '+(128-n*22)+'V128H145V'+(128-n*22)+'" stroke="#adefff" stroke-width="3" fill="none"/>'+repeat(n,k=>'<path d="M8 '+(128-k*22)+'h21" stroke="#e2ffff" stroke-width="2"/>')+label(81,107,v+' / '+n+'L','#ffffff',20));
  }).join(''));
  const w=buttons(2);
  [t('装满大罐','Fill 5 L'),t('装满小罐','Fill 3 L'),'5 L → 3 L','3 L → 5 L',t('倒空大罐','Empty 5 L'),t('倒空小罐','Empty 3 L')].forEach((v,i)=>press(w,i,v));
 }else if(a==='C'){
  const w=buttons(3);w.classList.add('compact');
  [...s].forEach((v,i)=>press(w,i,v==='1'?'●':'○',v==='1').setAttribute('aria-label',t('灯 ','Lamp ')+(i+1)+(v==='1'?t(' 已亮',' on'):t(' 已灭',' off'))));
 }else if(a==='D'){
  draw('0 0 368 158',[...s].map((v,i)=>group(91+186*i,79,'<circle r="76" fill="#20182d" stroke="#f5c479" stroke-width="2"/>'+repeat(6,k=>label(58*Math.sin(k*Math.PI/3),6-58*Math.cos(k*Math.PI/3),k*2||12))+'<path d="M0 8V-45M-7 -35L0 -46L7 -35" fill="none" stroke="#ff998c" stroke-width="5" transform="rotate('+v*60+')"/><circle r="5" fill="#ffee99"/>')).join(''));
  const w=buttons(2);
  ['+1  /  +2','+2  /  −1'].forEach((x,i)=>press(w,i,x));
 }else if(a==='E'){
  const [n,cost,chili]=meal(s);
  tile(stage,'div',t(n+' 碗　'+cost+' 格　'+chili+' 辣',n+' bowls　'+cost+' stamps　'+chili+' spicy'),'status');
  const w=buttons(3);
  t(['清汤','香辣笋','酸辣','菌菇','麻辣','葱油'],['Broth','Bamboo','Sour','Mushroom','Chili','Scallion']).forEach((x,i)=>{
   const b=press(w,i,x,!!+s[i]);
   tile(b,'small',price[i]+(hot[i]?t(' · 辣',' · hot'):''));
   b.setAttribute('aria-pressed',String(!!+s[i]));
  });
 }else if(a==='F'){
  const w=buttons(3);w.classList.add('compact','lake');
  [...s].forEach((v,i)=>{
   const b=press(w,i,''),k=+v-1;
   if(k>=0)b.innerHTML=svg((k%3*100)+' '+Math.floor(k/3)*100+' 100 100',lake)+ '<b>'+v+'</b>';
   b.setAttribute('aria-label',v==='0'?t('空','Gap'):t('画片 ','Tile ')+v);
  });
 }else if(a==='G'){
  const pos=[...s].map(v=>parseInt(v,36));
  draw('0 0 280 200',repeat(35,i=>group(i%7*40,Math.floor(i/7)*40,
   '<rect x="2" y="2" width="36" height="36" rx="4" fill="'+(wall[i]==='#'?'#835eac':'#140f2e')+'"/>'+
   (i===17?'<path d="M20 2L25 13L37 15L28 24L30 36L20 30L9 36L12 24L3 15L15 13Z" fill="#f9d87f"/>':'')+
   (pos.includes(i)?label(20,27,pos[0]===pos[1]?'12':pos.indexOf(i)+1,i===17?'#181331':pos[0]===i?'#89fae4':'#ff8aca',21):''))));
  const w=buttons(4);
  ['↑','↓','←','→'].forEach((x,i)=>press(w,i,x).classList.add('arrow'));
 }else{
  const nodes=[[26,73],[120,23],[120,123],[229,23],[229,123],[330,23],[330,123]];
  const loc=v=>nodes[+v-1].join(' ');
  draw('0 0 360 146',edges.map(e=>'<path d="M'+loc(e[0])+'L'+loc(e[1])+'" stroke="#b2dddc" stroke-width="2"/>').join('')+
   '<path d="M'+[...s].map(loc).join('L')+'" fill="none" stroke="#ffaa61" stroke-width="6"/>'+
   nodes.map(([x,y],i)=>group(x,y,'<circle r="17" fill="'+(s.includes(i+1)?'#ffcf73':'#224859')+'" stroke="#fff3cb" stroke-width="2"/>'+label(0,6,i+1,s.includes(i+1)?'#21333c':'#fff4db'))).join(''));
  const w=buttons(6);for(let i=1;i<7;i++)press(w,i,i+1);
  tile(stage,'small',[...s].join(' → '),'status');
 }
}

const sessions=new WeakMap();
const count=bits=>[...halls].filter(a=>bits&bit(a)).length;
const name113=(t,bits)=>t('第九张合照','The Ninth Frame')+'  '+count(bits)+'/8';
export function ninthButton(menu,container,a,host){
 const {j}=host,owner=j.progress,zh=j.lang==='zh';
 const say=(cn,en)=>zh?cn:en;
 const trigger=action(menu,'open',name113(say,read113(owner).bits),()=>{
  if(j.progress!==owner)return;
  const kept=Array.from(container.childNodes);
  const wrap=document.createElement('div');
  container.replaceChildren(wrap);
  const root=wrap.attachShadow({mode:'open'});
  tile(root,'style',style);
  let session=sessions.get(owner);
  if(!session){session={history:{},unsaved:false,order:''};sessions.set(owner,session);}
  const history=session.history[a]??=[shots[a].start],p=shots[a];
  let chinese=zh,screen=read113(owner).bits&bit(a)?'photo':'play',selected=a,notice='',suggest=-1;
  const t=(cn,en)=>chinese?cn:en;
  const exit=()=>{
   if(!wrap.isConnected)return;
   container.replaceChildren(...kept);trigger.textContent=name113(say,read113(owner).bits);
   trigger.focus({preventScroll:true});trigger.scrollIntoView({block:'nearest'});
  };
  const goto=(mode,id=a)=>{
   notice='';screen=mode;selected=id;suggest=-1;paint();
  };
  const write=(letter,choice)=>{
   if(!mark113(owner,letter,choice)){
    notice=t('手记已满，进度暂时保留在这次尝试中。','Journal full. Your move is held in this attempt.');return false;
   }
   try{session.unsaved=host.save()===false;}catch{session.unsaved=true;}
   return true;
  };
  const undo=()=>{if(history.length>1)history.pop();goto('play');};
  function move(i){
   if(screen!=='play')return;
   const s=history.at(-1),next=p.step(s,i);
   if(next===s||p.goal(s))return;
   if(history.length>200)history.shift();
   history.push(next);goto('play');
  }
  function help(){
   suggest=hint113(a,history.at(-1));
   notice=suggest<0?t('这里走不通。请撤回一步。','Dead end. Undo one move.'):t('试试带虚线的那一步。','Try the button with a dashed outline.');
   paint('hint');
  }
  function snap(){
   if(!p.goal(history.at(-1)))return;
   if(write(a,0))goto('photo');else paint();
  }
  function outcome(k){
   if(session.order!==timeline)return;
   if(write('',k))goto(k===1?'gallery':'mail');else paint();
  }
  function expose(b){
   if(session.order.includes(b))return;
   if(timeline[session.order.length]!==b){
    notice=t('底片的时间接不上，找下一张。','That exposure is out of sequence. Find the next time.');
    paint('stamp'+b);return;
   }
   session.order+=b;goto(session.order===timeline?'choose':'order');
  }
  const app=tile(root,'div','','app');app.tabIndex=-1;
  app.style.setProperty('--ink',p.colors[0]);app.style.setProperty('--light',p.colors[1]);
  // Listen only on this instance. Replacing the menu discards all controls.
  wrap.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.keyCode===229)return;
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();if(!e.repeat)exit();return;}
   if(e.key==='Tab')return;
   if(e.repeat){e.preventDefault();return;}
   if(screen!=='play')return;
   if(e.code==='KeyZ')undo();
   else if(e.code==='KeyH'&&!p.goal(history.at(-1)))help();
   else if(/^Digit[1-9]$/.test(e.code)&&Number(e.key)<=p.n)move(Number(e.key)-1);
   else if(a==='G'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))
    move(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code));
   else return;
   e.preventDefault();
  });
  function paint(focus){
   if(!wrap.isConnected||j.progress!==owner)return;
   const {bits,end}=read113(owner);
   app.replaceChildren();app.lang=chinese?'zh-CN':'en';app.dataset.screen=screen;
   const top=tile(app,'div','','top');
   tile(top,'strong',name113(t,bits));
   action(top,'lang',t('English','ZH'),()=>{chinese=!chinese;notice='';paint('lang');});
   action(top,'back',t('返回导览','Back to map'),exit);
   const heading=txt=>tile(app,'h3',txt);
   const flow=()=>tile(app,'div','','flow');
   const book=parent=>action(parent,'book',t('整卷底片','Contact sheet'),()=>goto('book'));
   const begin=parent=>action(parent,'order',t('按时间冲印','Develop in order'),()=>{session.order='';goto('order');},'main');
   if(screen==='play'){
    const s=history.at(-1),won=p.goal(s);
    heading(a+'  /  '+t(...p.title));
    tile(app,'p',t(...p.guide));
    display(app,a,s,t,(w,i,txt)=>{
     const b=action(w,'step'+i,txt,()=>move(i));
     b.disabled=won||p.step(s,i)===s;
     return b;
    },suggest);
    if(a==='H'&&!won&&!notice&&hint113(a,s)===-1)
     tile(app,'small',t('这条线路无法走遍七站。撤回一步，再换一条线。','This path misses a stop. Undo a move and try another line.'));
    const row=flow();
    if(won)action(row,'snap',t('显影这张底片','Develop this frame'),snap,'main');
    else action(row,'hint',t('提示 H','Hint H'),help);
    action(row,'undo',t('撤回 Z','Undo Z'),undo).disabled=history.length===1;
    action(row,'reset',t('重来','Start over'),()=>{history.splice(0,history.length,p.start);goto('play');});
    book(row);
   }else if(screen==='photo'){
    const b=selected,d=shots[b];
    const card=tile(app,'div','','photo'),image=tile(card,'div');
    image.innerHTML=svg('0 0 90 127',print(b));
    const text=tile(card,'div');
    tile(text,'small',b+'  /  '+d.at+'  /  '+t(d.who,identities[b].guest));
    tile(text,'p',t(...d.line));
    const row=flow();book(row);
    if(bits===255)begin(row);
    else{
     const next=[...timeline].find(k=>!(bits&bit(k)));
     tile(app,'p',t('下一张可以去 '+next+' 栋，也可以任选一栋。进入后按 M 找到「第九张合照」。','Next try Hall '+next+' or any unprinted hall. Enter and press M to open The Ninth Frame.'));
    }
    if(a===b)action(row,'again',t('重玩','Replay'),()=>{history.splice(0,history.length,p.start);goto('play');});
   }else if(screen==='book'||screen==='order'){
    const order=screen==='order';
    heading(order?t('从下午三点到次日凌晨','From 3 pm to the next morning'):t('八个人，一卷胶片','Eight friends, one roll'));
    tile(app,'p',order?t('按拍摄顺序点选底片。跨过午夜，最后一张才会显影。','Pick the frames in time order. The last shot came after midnight.'):
     t('整整一学期，八个人都没能约到同一天拍合照。他们把一台相机从下午传到凌晨。每栋楼留下一张底片。','All term they tried to schedule a group photo. Instead, eight friends passed one camera around until after midnight. Each hall holds a frame.'));
    const sheet=tile(app,'div','','sheet');
    for(const b of halls){
     const found=bits&bit(b),done=order&&session.order.includes(b);
     const el=action(sheet,'stamp'+b,'',()=>order?expose(b):goto('photo',b));
     el.disabled=!found||done;
     el.innerHTML=found?svg('0 0 90 127',print(b)):'';
     if(!found)tile(el,'b',b);
     tile(el,'small',(done?'✓ ':found?b+' ':'')+(found?shots[b].at:'···'));
    }
    if(order)tile(app,'small',[...session.order].join(' → ')||t('选最早的一张','Earliest first'));
    const row=flow();
    if(order){
     action(row,'orderUndo',t('撤回','Undo'),()=>{session.order=session.order.slice(0,-1);goto('order');}).disabled=!session.order;
     book(row);
    }else{
     action(row,'current',t('本栋机关','This puzzle'),()=>goto('play'));
     if(bits===255)begin(row);
     if(end&1)action(row,'ending1',t('展墙版','Wall print'),()=>goto('gallery'));
     if(end&2)action(row,'ending2',t('邮寄版','Mail print'),()=>goto('mail'));
    }
   }else{
    const choose=screen==='choose',wallPrint=screen==='gallery';
    heading(choose?t('第九张，留给谁？','Who gets the ninth frame?'):wallPrint?t('玻璃里的第九个人','A ninth face in the glass'):t('邮局收到八封回信','Eight replies at the post office'));
    const image=tile(app,'div','','print');
    image.innerHTML=svg('0 0 720 127',[...timeline].map((b,i)=>group(i*90,0,print(b))).join(''));
    tile(app,'p',choose?t('八条断线拼成了一条亮线。第九张里，司机和八个人都在。相机的背带落在前景，刚好接上那条线。','Eight loose ends join into one bright line. On the last exposure the driver and all eight friends fit. The camera strap in the foreground picks up the line.'):
     wallPrint?t('Stella 把他们八个人的试片装进同一个画框，最后那张合照寄给了司机。西翼从此多了一面亮玻璃，每个停下来看照片的人，都会站进他们中间。','Stella framed all eight proofs and sent the last photo to the driver. The glass in the west wing catches the face of anyone who stops to look.'):
     t('程禾把合照洗了九份。司机那封最先送到。其余八个人把各自照片的背面写满，再寄回了邮局。这回他们约好了周三一起吃面。','Linnea made nine copies. The driver got his first. The eight friends wrote on the backs of theirs and mailed them to the post office. They finally settled on Wednesday for noodles.'));
    const row=flow();
    if(choose){
     action(row,'wall',t('把试片挂在西翼','Frame the proofs'),()=>outcome(1),'main');
     action(row,'post',t('把合照寄给每个人','Send everyone a print'),()=>outcome(2));
    }else{
     if(session.order===timeline)action(row,'alternate',t('试试另一种结局','Try the other ending'),()=>goto('choose'));
     book(row);
    }
   }
   if(notice)tile(app,'p',notice,'warning').setAttribute('role','status');
   if(session.unsaved){
    tile(app,'p',t('暂存于本次游戏。','Saved for this session only.'),'warning');
    action(app,'retry',t('重试保存','Retry save'),()=>{try{session.unsaved=host.save()===false;}catch{}paint();});
   }
   (focus&&root.querySelector('[data-ninth="'+focus+'"]')||app).focus({preventScroll:true});
   if(!focus)wrap.scrollIntoView({block:'nearest'});
  }
  paint();
 });
 return trigger;
}


const style=String.raw`
:host{display:block;min-width:0;width:100%;container-type:inline-size}
*{box-sizing:border-box}
.app{display:block;outline:none;color:#fef7e7;padding:clamp(12px,3cqw,23px);background:linear-gradient(153deg,var(--ink),#0e1725 89%);border-radius:14px;letter-spacing:normal;font:15px/1.53 system-ui,sans-serif;text-align:left;overflow-wrap:anywhere}
.app h3{margin:12px 0 5px;font:600 clamp(19px,4cqw,27px)/1.3 Georgia,"Songti SC",serif;color:var(--light)}
.top,.flow{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.top{padding-bottom:10px;border-bottom:1px solid #ffffff40;font-size:14px}
.top strong{margin-right:auto;color:var(--light)}
.top button{min-height:35px;padding:5px 11px}
.flow{margin-top:13px}
p{font-size:15px;margin:7px 0 12px;color:#fcf7ed}
small{display:block;font:650 13px/1.45 system-ui;color:var(--light)}
button{cursor:pointer;min-width:0;min-height:42px;color:white;font:600 14px/1.35 system-ui;white-space:normal;overflow-wrap:anywhere;padding:8px 11px;background:#ffffff13;border:1px solid #ffffff63;border-radius:9px;touch-action:manipulation}
button:is(:hover,:focus-visible):enabled{background:#ffffff33}
button:focus-visible,button.tip{outline:3px solid var(--light);outline-offset:2px}
button.tip{outline-style:dashed}
button:disabled{opacity:.48;cursor:default}
button.main,button.on,button.main:hover,button.on:hover{background:var(--light);color:#14212d}
button.on small{color:#14212d}
button.main:hover,button.on:hover{filter:brightness(1.15)}
.warning{color:#ffdfa7}
.stage{padding:14px;background:#07102264;border:1px solid #ffffff14;border-radius:10px}
.status{text-align:center;padding:6px 0;font-size:15px}
.buttons,.sheet{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px}
.buttons button{padding:8px 4px}
.compact{max-width:286px;margin:auto}
.compact button,.arrow{font-size:22px}
.lake{gap:4px}
.lake button{padding:0;aspect-ratio:1;position:relative;overflow:hidden}
.lake b{position:absolute;left:0;top:0;font:700 14px monospace;border-radius:0 0 6px 0;padding:4px 8px;background:#0009;color:white}
.buttons .mail{min-height:86px;font:600 23px Georgia;background:linear-gradient(32deg,transparent 61%,#fac677 62%,transparent 64%),linear-gradient(-32deg,transparent 61%,#fac677 62%,transparent 64%),#633b27}
.picture{max-width:412px;max-height:215px;margin:0 auto 11px}
svg{display:block;width:100%;height:auto}
.picture svg{max-height:215px}
.photo{display:grid;grid-template-columns:minmax(64px,21%) 1fr;gap:16px;margin:18px 0;align-items:center}
.photo p{font:500 clamp(16px,3.2cqw,19px)/1.65 Georgia,"Songti SC",serif;margin:6px 0}
.photo svg,.print{border:5px solid #fff3d7}
.print{margin:18px 0}
.sheet{--n:8;margin-bottom:12px}
.sheet button{padding:2px;min-height:97px;border-radius:5px;overflow:hidden}
.sheet b{font:24px/2 Georgia}
.sheet small{padding:3px 0;font-size:12px}
@container(max-width:545px){.sheet{--n:4}.buttons button{font-size:13px}.buttons button.arrow{font-size:21px}.stage{padding:9px}.photo{gap:10px;align-items:start}.top strong{flex:1 0 100%}button{padding:7px}}
`;
