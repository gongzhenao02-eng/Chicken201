import {identities} from './names110.mjs';
import {roomStory101,renderRoom101} from './story101.mjs';

// A journal story. It never changes the physical dorms, the player position,
// the world theme or the painter's answer. One bounded entry per journal.
const westDoor='door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3';
const entry=/^platform94\/([01-]{5}-[01-]{2})\/([0-7])\/([01])$/;
const titles=[
 ['银杏邮局',identities.A.hall,'退回了七次的信',identities.A.main,'银杏叶','Ginkgo'],
 ['深海水族馆',identities.B.hall,'请勿敲击玻璃',identities.B.main,'鲸鱼','Whale'],
 ['时光电影院',identities.C.hall,'请把第九排留着',identities.C.main,'胶片','Film'],
 ['颠倒钟楼',identities.D.hall,'十一秒的近路',identities.D.main,'怀表','Watch'],
 ['午夜食堂',identities.E.hall,'两碗面，一张桌',identities.E.main,'小汤碗','Bowl'],
 ['世界艺术长廊',identities.F.hall,'画框之外',identities.F.main,'星星','Star'],
 ['霓虹游戏厅',identities.G.hall,'请松开二号手柄',identities.G.main,'手柄','Gamepad'],
 ['云端车站',identities.H.hall,'有人买了一张半的票',identities.H.main,'车票','Ticket']
];
// Narration, prompt, two actions and the remembered detail for each choice.
const chapters=[
 [
  ['老邵把一张退件单放上灯箱。七个退件戳，收件人只有四个字。','Felix lays a letter on the light box. Seven returns. Addressed to “the one on the right.”'],
  ['两半银杏叶对齐了。方字写着“下回给你也做一个”，圆字把句号画成了太阳。信该寄去哪儿？','A leaf comes together. “I’ll make you one too.” Someone turned the full stop into a sun. Where should it go?'],
  ['相片背面','Behind the photo','下一张空椅子','The next empty chair'],
  ['相纸上多了一道折痕，里面夹着回信。','A reply hides in a new fold in the print.','靠窗的椅背上夹着一只退件袋。','A mailbag hangs on the chair by the window.']
 ],[
  ['阿潜指指鲸鱼下面。第三道光掠过时，倒扣的搪瓷杯晃了晃。','The diver points below the whale. An enamel mug trembles on the third flash.'],
  ['水面静下来，第三块木板倒映着一双鞋。鞋边那一圈波纹又折回来了。怎么回它？','A pair of shoes appears on plank three. A little ripple circles back. How will you answer?'],
  ['两短一长','Two short, one long','多敲一下','One more tap'],
  ['小圆圈亮了三次，在下一块木板旁等你。','The ripple flashes three times and waits one plank ahead.','鱼群游错了方向。小圆圈也走错一步，又折了回来。','The shoal turns the wrong way. So does the ripple. It comes back.']
 ],[
  ['第九排座垫下藏着一张代用票。孟姐拉出手摇胶片，“我们差点把男二号裁掉。”','You find a spare ticket in row nine. “We nearly cropped out our second lead,” says the projectionist.'],
  ['第十七格。帆布包还在往前晃，伞已经折返。一枚白箭头从右边探出来，戳了他两下。','Frame 17. The bag still swings forward, but the umbrella turns back. A little arrow nudges him twice.'],
  ['保留宽画面','Keep the wide frame','先窄后宽','Reveal the right edge'],
  ['纸套留住整段栏杆，也留住了右下角的指针。','The whole rail and the little pointer stay in the print.','纸套盖住了右边，往右一拉，第二个人才出现。','Pull the sleeve to the right to find the second person.']
 ],[
  ['钟表匠剪掉了两段等待。快了十一秒，过桥的人却只剩一个。','The watchmaker cut two pauses. The crossing is eleven seconds faster, but one person is missing.'],
  ['第三块木板四秒，栏杆旁七秒。白光赶上了他。你想把十一秒还给哪里？','Four seconds on plank three. Seven by the rail. The light catches up. Where should he wait?'],
  ['第三块木板','Plank three','桥尽头','The far end'],
  ['他蹲在桥中间系鞋带，听见脚步才站起来。','He ties his shoes in the middle of the bridge until he hears you.','他跑回来接你。灯下的影子，一次短，一次长。','He runs back for you, passing the same lamp twice.']
 ],[
  ['梅姨端出两碗面，“坐里面吧。外面那个位置，胳膊肘得留点地方。”','“Sit inside,” says June. “Leave a little elbow room on the other side.”'],
  ['餐巾纸上有一行圆字，“我就说了一句手酸，他把我的活儿给改没了。”梅姨又送来一个荷包蛋。','On the napkin, “I said my hand hurt. He patched my whole job away.” June brings one fried egg.'],
  ['放进右边的碗','In the right bowl','另外拿一只碟子','On a separate plate'],
  ['小满把蛋切成两半，精确地把更大的那半拨回左边。','Molly splits the egg and carefully slides the bigger half back to the left.','两双筷子在碟子上方撞了一下。橘猫在桌下等得特别有把握。','Chopsticks collide above the plate. The cat below looks very confident.']
 ],null,[
  ['小唐插好 G-00 的电源。黄伞自动跟着人走。挡雨率 100%，二号玩家参与次数 0。','Dex powers up G-00. Automatic umbrella. Dry score 100%. Player two inputs 0.'],
  ['你把伞往旁边挪，角色第一次转过头。把哪一种接管键带上桥？','He looks back when you move the umbrella. Which control will you take to the bridge?'],
  ['按住才跟随','Follow while held','碰一下就接管','Tap to take over'],
  ['松开手，两个人就能分头逛了。','Let go and the two can walk apart.','碰一下伞面，箭头就能自己走。','Touch the canopy to move the pointer independently.']
 ],[
  ['小纪翻遍了票夹。“坐车的是两个。车票上只有一个名字，还带了一个小箭头。”','“Two passengers,” Silas says. “One name on the ticket, and a little arrow.”'],
  ['杯底的湿痕圈住半张票。“有人坐，请勿收走。”把它夹在哪一边？','A damp circle on the tray frames half a ticket. “Seat taken.” Where should it go?'],
  ['靠窗','Window','过道','Aisle'],
  ['箭头在雾窗上画了一颗小太阳，抹开一块玻璃，指给你看桥。','The arrow draws a sun in the mist and clears a little window onto the bridge.','箭头钻进前一节车厢，带回来一只写着“请勿敲击玻璃”的搪瓷杯。','The arrow returns from the next carriage with a mug marked “Please do not tap.”']
 ]
];
const stars=[
 ['湖心亭的水里，星光拼成了一把伞。','A canopy of stars floats beside the pavilion.'],
 ['AB 的玻璃里，先映出了两个人。','Two figures appear in the glass of AB.'],
 ['回宿舍的路上，脚灯亮成两列，一列走，一列等。','Two rows of lights lead home. One walks, one waits.']
];
const css=`
#platform94{display:block;width:100%;box-sizing:border-box;background:#f8f1df;color:#163c44;padding:clamp(12px,3vw,24px);border:1px solid #dccda8;border-radius:13px;font:15px/1.65 system-ui;overflow-wrap:anywhere}
#platform94 h2{color:#143841;font:700 clamp(21px,4vw,30px)/1.35 Georgia,serif;margin:6px 0 12px}
#platform94 p{color:inherit;margin:11px 0;line-height:1.7}
#platform94 small{display:block;color:#736033;font-size:12px;font-weight:650;letter-spacing:.055em}
#platform94 button{display:block;text-align:left;line-height:1.45;min-height:44px;width:100%;border-radius:9px;white-space:normal;margin:7px 0;padding:10px 13px;color:#fef8eb;background:#174853;border:1px solid #174853;font:600 14px/1.45 system-ui;box-shadow:none}
#platform94 button.secondary{color:#15434a;background:#fffaf0;border-color:#b8ac86}
#platform94 button:focus-visible{outline:3px solid #b56c12;outline-offset:2px}
#platform94 button:hover{filter:brightness(1.09);border-color:#bd7514}
#platform94 .doors{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:8px;margin:16px 0}
#platform94 .doors button{margin:0;min-height:78px;padding:11px}
#platform94 .doors small{font-size:12px;line-height:1.5;margin:5px 0 0;letter-spacing:0}
#platform94 .doors .stamped{background:#d5e9d9;color:#15483a;border-color:#8fae8f}
#platform94 .doors .stamped small{color:#275b4d}
#platform94 .film{background:#fffaf0;border:6px solid #fffaf0;border-bottom-width:10px;box-shadow:0 3px 12px #4b351329;margin:10px 0}
#platform94 .film img{width:100%;height:auto;aspect-ratio:5/2;display:block;max-height:240px;object-fit:contain;background:#172f45;border-radius:0}
#platform94 .film small{margin-top:7px;text-align:center}
#platform94 .ticket{border-top:1px dashed #b4a276;border-bottom:1px dashed #b4a276;padding:12px 0;color:#774606}
#platform94 input[type=range]{display:block;width:100%;height:36px;margin-inline:0;accent-color:#975413;cursor:ew-resize}
#platform94 .pair{display:flex;gap:7px;align-items:stretch}
#platform94 .pair button{text-align:center;margin:3px 0;flex:1}
`;
// Original paper-cut photograph. Only local numeric pose values enter SVG.
function photo(count,people=1,offset=0,cursor=4,hand=false){
 const dots=Array.from({length:46},(_,i)=>`<path d="M${i*101%560} ${i*79%163}l-4 9" stroke="#e8fdff" opacity=".32"/>`).join('');
 const lamps=Array.from({length:10},(_,i)=>`<path fill="#ffdb77" d="M${i*53+11} ${89+i%3*5}h${i%2?12:7}v4h-8z"/>`).join('');
 const rails=Array.from({length:13},(_,i)=>`<path d="M${i*46} 129v54" stroke="#211f2e" stroke-width="6"/>`).join('');
 const person=(x,c)=>`<g transform="translate(${x},0)"><path d="M-8 146l-4 32m18-30 4 30" stroke="#162536" stroke-width="9"/><path d="M-17 151l5-33q11-13 24 0l7 33z" fill="${c}"/><circle cy="104" r="12" fill="#ce8d60"/><path d="M-13 105a14 15 0 1 1 26-3l-8-4-8 9-5-4-3 8" fill="#151f2a"/><path d="M-10 122h18l5 22h-27z" fill="#713c3d" stroke="#d3a277" stroke-width="2"/></g>`;
 const x=170+cursor*29;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 216"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#122742"/><stop offset=".55" stop-color="#487c8a"/><stop offset="1" stop-color="#1e3941"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h540v216H0z"/><circle cx="425" cy="45" r="23" fill="#f2dd99"/><path d="M0 105V54l34-16 34 16v21h37V43h44v40h146V60h28v23h94V70h63V43l60-18v80" fill="#294153"/>${lamps}<path d="M0 109H540v107H0z" fill="#3e7181"/><path d="M389 115h68m-60 7h55m-32 6h16M4 120h72m290 84h63M62 198h63" stroke="#f5d788" stroke-width="3"/>${dots}${rails}<path d="M0 131H540M0 151H540" stroke="#583d39" stroke-width="6"/><path d="M0 173H540v18H0z" fill="#845844"/><path d="M0 174H540" stroke="#e7b87e" stroke-width="4"/>${person(244+offset,'#699dae')}${people>=2?person(290,'#c46141'):''}${people>=3?person(201,'#91aa65'):''}<g transform="translate(${hand?x:people>1?262:295+offset},0)"><path d="M0 70v47q-4 17-18 6" stroke="#ffdf83" stroke-width="4" fill="none"/><path d="M-73 83C-67 27 67 27 73 83Q50 72 32 83Q0 71-32 83Q-50 72-73 83" fill="#f8c344"/><path d="M-32 83Q-27 48 0 41Q28 48 32 83Q0 71-32 83" fill="#ffdf78"/><path d="M-72 82Q-50 73-32 82Q-27 48 0 41Q-60 42-72 82" fill="#d88925"/>${count>=3?'<path d="M26 56l22 7" stroke="#fff4d2" stroke-width="6"/>':''}</g>${count?('<path transform="translate('+x+' 148)" d="M0 0l4 23 6-7 7 9 4-3-6-9 8-1z" fill="#fff8d4" stroke="#263341" stroke-width="2"/>'):''}</svg>`;
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function read(j){
 const match=j.progress.find(v=>entry.test(v))?.match(entry);
 const slots=(match?.[1]||'--------').split('');
 const star=j.progress.find(v=>/^gallery94\/[012]\/\d{4}-\d{2}-\d{2}\/[01]$/.test(v));
 if(star)slots[5]=star.split('/')[1];
 return {slots,count:slots.filter(v=>v!=='-').length,endings:Number(match?.[2]||0),delivered:match?.[3]==='1'};
}
function el(parent,tag,text='',cls=''){
 const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node;
}
export function platform94({s,j,relay,save,say,toast,button,body,show,stop,walk,walkDorm}){
 const room=roomStory101({j,say,save,toast,show,stop,read});
 const pick=(a,i=0)=>say(a[i],a[i+1]);
 function write(state){
  const slots=state.slots.slice();slots[5]='-';
  const next='platform94/'+slots.join('')+'/'+state.endings+'/'+Number(state.delivered);
  const i=j.progress.findIndex(v=>entry.test(v));
  if(i<0&&j.progress.length>=500){toast(say('手记已满，暂时无法盖章。','Your journal is full.'));return false;}
  if(i<0)j.progress.push(next);else j.progress[i]=next;
  save();return true;
 }
 function offer(){
  const {count}=read(j);
  button(say('往右一点 · 第零站台','A Little to the Right · Platform Zero')+'    '+count+' / 8',()=>show('platform94'),true);
 }
 function render(){
  const root=el(body,'section');root.id='platform94';
  const owner=j.progress;
  const valid=()=>owner===j.progress&&root.isConnected;
  function action(parent,id,text,fn,soft=false){
   const a=el(parent,'button',text,soft?'secondary':'');a.dataset.story=id;a.type='button';
   a.onclick=()=>{if(valid()&&a.isConnected)fn();};return a;
  }
  const act=(...args)=>action(root,...args);
  const note=(text,cls='')=>el(root,'p',text,cls);
  const back=()=>act('index',say('← 回到八扇门','← All eight doors'),home,true);
  function page(kicker,title){
   const again=root.childElementCount>0;
   root.replaceChildren();el(root,'style',css);el(root,'small',kicker);
   const heading=el(root,'h2',title);heading.tabIndex=-1;
   if(again){heading.focus({preventScroll:true});root.closest('dialog')?.scrollTo(0,0);}
  }
  function film(caption,...args){
   const frame=el(root,'div','','film'),img=el(frame,'img');
   img.alt=say('雨中的西溪木桥，一把偏向右边的黄伞。','A yellow umbrella leans right on the bridge in the rain.');
   img.src=photo(...args);el(frame,'small',caption);return img;
  }
  function slider(id,label,min,max,value,change){
   const input=el(root,'input');input.type='range';input.min=min;input.max=max;input.step=1;input.value=value;
   input.dataset.story=id;input.setAttribute('aria-label',label);
   input.oninput=()=>{if(valid()&&input.isConnected)change(Number(input.value));};
   return input;
  }
  function remembered(id,state){
   const n=Number(state.slots[id]);
   return id===5?pick(stars[n]):pick(chapters[id][3],2*n);
  }
  function home(){
   const st=read(j),n=st.count;
   page('DKU 0.1     /     '+say('第一季 · 互动手记','SEASON 01 · JOURNAL'),say('往右一点','A Little to the Right'));
   relay?.banner(root);
   film(n?say('我们第一次一起过桥','Our first crossing together'):say('西溪木桥 · 23:59','Xixi Bridge · 23:59'),n);
   note(n?say('“往右一点。我又没拍进去。” 两行笔迹，都写在相纸背面。','“A little to the right. I missed the picture again.” Two hands wrote on the back.'):
    say('八扇门，顺序由你决定。拿到第一枚故事章，翻开那张没人认领的照片。','Open the doors in any order. Your first stamp brings an unclaimed photograph.'));
   if(n)act('album',say('翻看照片','Turn the photo over')+'  ·  '+n+' / 8',album,true);
   if(n===8&&s.scene==='campus'&&walkDorm)act('walkH',say('步行到 H 栋 · 云端车站','Walk to H · '+identities.H.hall),()=>walkDorm('H'));
   if(n===8)act('depart',say('00:00　H 栋 · 第零站台','00:00   H · Platform Zero'),train);
   if(n===8&&st.endings)act('ninth',say('试试第九栋楼的门','Test the ninth door'),()=>ninth(0),true);
   if(n===8&&st.endings)act('replay',say('拿旧票再走一次','Return with the old ticket'),()=>bridge(),true);
   const grid=el(root,'div','','doors');
   titles.forEach((t,i)=>{
    const letter='ABCDEFGH'[i],done=st.slots[i]!=='-';
    const a=action(grid,letter,letter+'　'+pick(t),()=>chapter(i),true);
    if(done)a.className='stamped';
    el(a,'small',done?'✓ '+pick(t,4)+say('章 · 回看',' · Replay'):pick(t,2));
   });
   el(root,'small',say('故事中的人物与往事均为虚构。F 栋的星星章由长廊画家亲自留下。','Fictional characters and events. Only the gallery painter can grant the star.'));
  }
  function album(){
   const st=read(j),n=st.count;
   page('01   /   23:59',say('收件人 · 右边那位','To the one on the right'));
   const img=film(say('方字 “我们第一次一起过桥”','Block letters · “Our first crossing together”'),n);
   note(say('黄伞伸得笔直。左肩湿透了，右边却空着。你抹去一滴水，书包旁的小箭头戳了他一下。','His left shoulder is soaked. You wipe away a drop. The empty space on the right pokes his bag.'));
   if(n>=3)act('light',say('把照片对着光','Hold it to the light'),()=>{
    img.style.filter='brightness(1.45) sepia(.25)';
    img.nextElementSibling.textContent=say('白胶布下透出四个字 “请勿居中”','Under the tape · DO NOT CENTER');
   },true);
   if(n>=5){
    note(say('把胶片往回拖。留意右边的白点。','Rewind the film. Watch the white dot.'));
    let rewinds=0,low=false;
    slider('rewind',say('倒片','Rewind'),0,8,8,v=>{
     if(v<2&&!low){low=true;rewinds++;}if(v>5)low=false;
     img.src=photo(n,1,(v-8)*10,rewinds>1?5:4);
    });
   }
   if(n===7)act('missing',say('看看票角缺哪一个孔','Inspect the missing punch'),()=>chapter(st.slots.indexOf('-')));
   if(n===8)act('depart',say('去 H 栋登车','Board at H'),train);
   if(n===8&&st.endings){
    film(say('底片 02 · 本地玩家 2 已加入','Negative 02 · Local player 2 joined'),8,2);
    for(let i=0;i<3;i++)if(st.endings&(1<<i))act('memory'+i,'0'+(i+1)+'　'+pick(endTitles[i]),()=>ending(i),true);
   }
   back();
  }
  function offerChoices(i,task,fromRoom=false){
    const t=titles[i],ch=chapters[i];
    task.replaceChildren();el(task,'p',pick(ch[1]));
    for(let n=0;n<2;n++)action(task,'choose'+n,pick(ch[2],n*2),()=>{
     const current=read(j),fresh=current.slots[i]==='-';
     if(fresh){current.slots[i]=String(n);if(!write(current))return;}
     task.replaceChildren();
     el(task,'p',fresh?'✓ '+pick(t,4)+say('章已盖好',' stamp received'):say('回看 · 最初的选择仍保留','Replay · Your first choice is preserved'),'ticket');
     el(task,'p',pick(ch[3],n*2));
     if(fromRoom&&fresh&&read(j).count===1)action(task,'album',say('查看那张旧照片','Inspect the old photograph'),album,true);
     if(read(j).count===8)action(task,'depart',say('登上第零站台','Go to Platform Zero'),train);
    },n===1);
   }
  function chapter(i){
   const st=read(j),done=st.slots[i]!=='-',t=titles[i],ch=chapters[i];
   page('ABCDEFGH'[i]+'  /  '+pick(t),pick(t,2));
   if(done){
    note('✓ '+pick(t,4)+say('章 · 你第一次的选择',' · Your first choice'),'ticket');
    note(remembered(i,st));
   }
   if(i!==5&&s.scene==='campus'&&walkDorm){
    const letter='ABCDEFGH'[i];
    act('walk'+letter,say('步行到 '+letter+' 栋 · '+pick(t),'Walk to '+letter+' · '+pick(t)),()=>walkDorm(letter));
   }
   if(i===5){
    note(say('从三院 F 栋正门或原西门进入艺术长廊。沿铜线走到终厅，与《星月夜》右边的画家交谈。','Use the F front door or the west entrance of Court III. Follow the brass line and speak to the painter beside The Starry Night.'));
    if(s.scene==='campus')act('west',say('步行至 F 栋正门','Walk to the F front door'),()=>walkDorm?walkDorm('F'):walk(s.gallery?.door||westDoor));
    else act('leave',say('收起手记，回到当前场景','Close the book and return to the scene'),stop);
    back();return;
   }
   if(i===4&&st.slots[0]==='1')note(remembered(0,st),'ticket');
   note(pick(ch[0]));
   const task=el(root,'div');
   const choose=()=>offerChoices(i,task);
   if(done)action(task,'another',say('试试另一种回答','Try the other answer'),choose,true);
   else if(i===0||i===2){
    const a=i===0,goal=a?4:17,min=a?0:12,max=a?8:21;
    let value=min;
    const hint=el(task,'p','', 'ticket');
    const align=v=>{
     value=v;
     hint.textContent=(a?say('灯箱 · ','Light box · '):say('第 ','Frame '))+v+(a?'':say(' 格',''))+
      (v===goal?say('　✓ 对齐了','   ✓ Aligned'):v<goal?say('　往右一点 →','   A little right →'):say('　← 往左一点','   ← A little left'));
    };
    align(min);
    task.append(slider('align',pick(t),min,max,min,align));
    action(task,'check',a?say('合上两半银杏叶','Match the leaf halves'):say('拉开画幅','Widen the frame'),()=>{
     if(value===goal)choose();else toast(hint.textContent);
    });
   }else{
    const steps={
     1:[['转开左侧水闸','Turn the left valve'],['转开中闸','Turn the center valve'],['转开右侧水闸','Turn the right valve']],
     3:[['第三块木板　+ 4 秒','Plank three   + 4 s'],['沿栏杆折返　+ 7 秒','Return by the rail   + 7 s']],
     4:[['端起两碗面','Lift the two bowls'],['把一碗挪到教材上，露出鼠标垫','Move one bowl onto the textbooks']],
     6:[['打完自动跟随的一局','Play one automated round'],['抬起拨片，往右挪伞','Flip the switch and move the umbrella']],
     7:[['走进 01 车厢','Step into carriage 01'],['放平桌板，放上纸杯','Open the tray and put down the cup']]
    }[i];
    let index=0;
    const a=action(task,'inspect',pick(steps[0]),()=>{
     if(++index===steps.length)choose();else a.textContent=pick(steps[index]);
    });
   }
   back();
  }
  function train(){
   const st=read(j);if(st.count!==8)return home();
   page('00:00   /   DKU 0.1',say('第零站台','Platform Zero'));
   note(say('列车长把八枚孔对着光看了一遍，一枚也没剪。“有什么想带的，画在窗上吧。”','The conductor holds up the eight punches. “Draw whatever you want to bring on the window.”'));
   note(remembered(7,st),'ticket');
   for(const [i,choice] of [['sun',['画一颗小太阳','Draw a sun']],['leaf',['画一片银杏叶','Draw a leaf']]])
    act(i,pick(choice),()=>{
     page('23:59   /   JAVA 2D',say('第一次过桥','The first crossing'));
     note(remembered(5,st));
     note(say('楼房折成薄片，路灯缩成四颗像素。车窗另一面是一台电脑。两只碗挤着一张桌子。','Buildings fold flat. The lamp becomes four pixels. Beyond the glass, a computer and two bowls share one table.'));
     film(i==='sun'?'☼　23:59':'❧　23:59',8);
     note(say('阿屿　“只有一个小人。你先玩？”','Theo   “Only one character. You go first?”'));
     note(say('小满　“给我鼠标。你管走，我管伞。看见那个白箭头了吗？我站那儿呢。”','Molly   “Give me the mouse. You walk, I’ll hold the umbrella. See that white arrow? That’s me.”'));
     act('shutter',say('把鼠标移到快门上','Move the mouse to the shutter'),bridge);
     back();
    },i==='leaf');
   back();
  }
  function bridge(){
   const st=read(j);if(st.count!==8)return home();
   page('G-00   /   02',say('这次，谁来走路？','Who gets to walk this time?'));
   const img=film(say('自动跟随 · 二号玩家参与次数 0','Auto-follow · Player two inputs 0'),8,1,0,5);
   note(say('按快门时，伞跟着指针跑了。阿屿连夜改成自动跟随。小满看了好一会儿。','When she clicked the shutter the umbrella went with the cursor. Theo fixed it overnight. Molly watches the auto-follow patch.'));
   note(say('“我说手酸的时候，想的是你替我撑一会儿。等我把面吃完，再把伞给我。”','“When I said my hand hurt, I meant hold it for a bit. Give it back when I finish my noodles.”'));
   const tip=note(remembered(6,st),'ticket');tip.setAttribute('aria-live','polite');
   const controls=el(root,'div');
   action(controls,'take',st.slots[6]==='0'?say('松开跟随键','Release follow'):say('碰一下伞面','Touch the umbrella'),()=>{
    controls.replaceChildren();
    let pos=5,hand=true,shoe=false;
    const turn=action(controls,'hand','',()=>{hand=!hand;paint();},true);
    function paint(){
     img.src=photo(8,1,0,pos,hand);
     turn.textContent=hand?say('把伞递给阿屿','Pass the umbrella to Theo'):say('把伞接回来','Take the umbrella back');
     img.nextElementSibling.textContent=say('木板 ','Plank ')+pos+' / 6';
     tip.textContent=!hand?say('阿屿拿着伞。接回来，试试往回走。','Theo has the umbrella. Take it back to walk independently.'):
      pos===3?say('一只鞋落在木板上。再往左迈一步。','One shoe lands. Take one more step left.'):
      pos===4?remembered(1,st):pos===6?remembered(3,st):say('把白箭头移到第三块木板。','Move the pointer to plank three.');
    }
    function move(delta){
     if(!hand){paint();return;}
     pos=Math.min(6,Math.max(1,pos+delta));
     if(pos===3)shoe=true;
     if(shoe&&pos===2){
      page('DKU 0.1   /   02',say('本地玩家 2 已加入','Local player 2 joined'));
      film(say('第二只鞋落了地。','The second shoe lands.'),8,2);
      note(remembered(3,st));
      note(say('阿屿　“你走反了。”　小满　“我知道。刚学会。”','Theo   “Wrong way.”    Molly   “I know. I just learned how.”'));
      act('far',say('一起走到桥的另一头','Cross the bridge together'),far);
      back();return;
     }
     paint();
    }
    const pair=el(controls,'div','','pair');
    action(pair,'left',say('← 往左','← Left'),()=>move(-1));
    action(pair,'right',say('往右 →','Right →'),()=>move(1));
    paint();
   });
   back();
  }
  const endTitles=[['摄影师也过来','Join the picture'],['顺路','On the way'],['汤还热着','Still warm']];
  function far(){
   page('00:00    /    03',say('桥的另一头','At the far end'));
   const stops=[
    ['栏杆上架着一台旧相机。','An old camera rests on the rail.','按下十秒自拍','Set the ten-second timer'],
    ['第二盏灯亮了。前面的小路拐了个弯。','The second lamp lights a bend in the path.','沿灯走回去','Follow the lights'],
    ['餐车的窗推开一条缝，飘出荷包蛋的香气。','The food cart window opens. You smell fried eggs.','把伞靠在餐车边','Rest the umbrella by the cart']
   ];
   let index=0;
   const place=note('','ticket'),use=act('use','',()=>ending(index));
   const pair=el(root,'div','','pair');
   function turn(d){
    index=(index+d+3)%3;
    place.textContent=pick(stops[index]);use.textContent=pick(stops[index],2);
   }
   action(pair,'previous',say('← 往回走','← Walk back'),()=>turn(-1),true);
   action(pair,'next',say('再走几步 →','A few steps →'),()=>turn(1),true);
   turn(0);back();
  }
  function ending(i){
   const st=read(j);if(st.count!==8)return home();
   if(!(st.endings&(1<<i))){st.endings|=1<<i;if(!write(st))return;}
   page('0'+(i+1)+'    /    '+say('旧票可重乘','KEEP YOUR TICKET'),pick(endTitles[i]));
   if(i===0){
    const img=film(say('“你跑什么？十秒够长的。”','“Why run? Ten seconds is plenty.”'),8,3);
    note(remembered(2,st));
    if(st.slots[2]==='1'){
     img.style.clipPath='inset(0 45% 0 0)';
     const sleeve=act('sleeve',say('往右拉开纸套','Slide the sleeve open'),()=>{img.style.clipPath='none';sleeve.remove();});
    }
    note(say('你跑进画面。伞还是那么小，三个人的外侧肩膀都湿了一点。','You run into frame. The umbrella is still small. Everyone has a wet shoulder.'));
   }else if(i===1){
    note(remembered(5,st),'ticket');
    note(say('小满　“不是说顺路吗？怎么又回到桥上了？”','Molly   “On the way? Then why are we back at the bridge?”'));
    note(say('阿屿　“嗯。现在从这儿走，确实顺路了。”','Theo   “Well, from here it really is on the way.”'));
   }else{
    note(remembered(4,st),'ticket');
    note(say('梅姨把墙钟拨快了一分钟。食堂第一次显示 00:00。“我能下班了吗？”她从口袋里掏出一只手柄。','June advances the clock one minute. Midnight at last. “Can I go home now?” She takes a controller out of her pocket.'));
   }
   act('ninth',say('门牌 0.1 · 缺一个人试门','Door 0.1 · Tester wanted'),()=>ninth(0));
   act('again',say('用旧票回桥头','Return with your ticket'),far,true);
   act('album',say('回看底片','Review negatives'),album,true);
   back();
  }
  function ninth(index){
   const st=read(j);if(!st.endings||st.count!==8)return home();
   page('0.1    /    09',say('第九栋楼','The ninth building'));
   const steps=[
    ['开发者把门往外挪了两个像素。“你一直站在门口，我一直以为门有问题。”','The developer shifts the door two pixels. “You stood there so long I thought the door was broken.”','走到门外','Step outside'],
    ['门关上，屋里黑了。两秒后又亮起来。方格纸多了一行字，“一个人出门，另一个人还在屋里”。','The room goes dark. Two seconds later the light returns. A note reads “One person left. Someone else is still inside.”','隔窗挥手','Wave through the window'],
    ['这次他出门，你留下。桌上弹出一个对话框，“最后一名玩家已离开，是否关闭？”','This time he goes outside. A prompt reads “Last player left. Shut down?”','我还在','I’m still here'],
    ['屋里还有一人。信上的方字终于显出来了。“下回给你也做一个小人。你想走哪边，自己挑。”','One player remains. The letter reads “I’ll make you a character too. Then you can go whichever way you like.”','把收件人改成“小满”','Address the letter to Molly']
   ];
   if(index<steps.length){
    if(index===3)note(remembered(0,st),'ticket');
    note(pick(steps[index]));act('door'+index,pick(steps[index],2),()=>ninth(index+1));
   }else{
    if(!st.delivered){st.delivered=true;if(!write(st))return;}
    note(say('已送达　／　小满','Delivered   /   Molly'),'ticket');
    note(say('窗外的纸条写着“忘给外面装把手了，能帮我开下门吗？”你拉开门。两把椅子，两个人，屋里的灯还亮着。','A note at the window. “Forgot the outside handle. Let me in?” You open the door. Two chairs, two people. The light stays on.'));
   }
   back();
  }
  const request=room.take();
  if(request){
   const {letter,point}=request,i='ABCDEFGH'.indexOf(letter);
   renderRoom101({letter,point,room,relay,secrets:s.dorm?.secrets,say,pick,action,el,page,root,photo,stop,slider,chapter:[titles[i],chapters[i]],home,train,
    choose:parent=>offerChoices(i,el(parent,'div'),true)});
  }else home();
 }
 return {render,offer,relay,open:room.open,status:room.status,label:room.label};
}
