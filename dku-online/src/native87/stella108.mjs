import {identities} from './names110.mjs';

const F=identities.F;
// One v2 journal entry covers the bookmark, first answer and all three traces.
// No timers, real-world time, network or Starry Night unlock are required.
const first=[
 ['你刚才过红门的时候，有没有回头？我第一次来这儿，直走到了最里面。做了两个月的值班生，才发现那两扇门之间还有一条路。','Did you look back at the red doors? I walked straight to the end the first time. It took two months of working here to notice the turn between them.'],
 ['我是 Stella。别急着把展册交给我，今天我也在找一幅画。你要是愿意，帮我看一眼这本速写簿。','I’m Stella. Keep the catalogue for a minute. I’m looking for a picture myself today. Would you take a look at my sketchbook?'],
 ['最后这页，你看得出画的是哪儿吗？纸上有两个小洞。拿起来，对着亮的地方。对，就是那样。','Can you place this last sketch? There are two pinholes in the paper. Hold it up to the light. Yes, like that.'],
 ['上学期有个晚上，我从图书馆出来，忽然想知道，从湖对面能不能看见我平时坐的那盏灯。为了这么件小事，我绕了半个校园。','One evening last term, leaving the library, I wondered if I could see the lamp at my usual desk from across the lake. I walked halfway round campus to find out.'],
 ['走到主廊那扇红窗前，玻璃上全是我的脸。我拿袖子擦了半天。后来才知道，终厅里那位画家一直在旁边看。','At the red window in the main hall all I could see was my face. I kept wiping the glass with my sleeve. Only later did I learn the painter had been watching the whole time.'],
 ['把额头抵到玻璃上，倒是看见了。左边那盏是我的。可我明明走的时候关了灯，旁边怎么还亮着一盏？换成你，会怎么办？','With my forehead against the glass I could finally see. The lamp on the left was mine. I knew I’d switched it off. So why was the next one still on? What would you have done?']
];
const replies=[
 ['回去看看谁还在。','Go back and see who’s there.'],
 ['留一盏灯，等对面回应。','Leave a light on in answer.'],
 ['先把两盏灯画下来。','Draw both lights first.']
];
const branch=[
 [
  ['我真回去了。过桥才发现，伞还在窗台上。等我跑回那张桌子，桌边只有一把被推得很齐的椅子。','I did go back. Halfway across the bridge I remembered my umbrella was still on the sill. I ran to the desk, but all I found was a chair tucked neatly away.'],
  ['桌上压着张小票，背面写着「雨停了，伞在老地方」。字很淡，我认了半天，才想起来那是我自己的字。','There was a receipt on the desk. On the back someone had written, “Rain’s stopped. Umbrella in the usual place.” It took me a while to recognise my own faded handwriting.'],
  ['所以后来再有人问我，为什么总绕远路，我就说，我在找一把伞。这个解释每个人都能接受。','Now when people ask about the long way home, I say I’m looking for an umbrella. Everyone accepts that explanation.']
 ],
 [
  ['我也想过。把手机电筒打开，用手指盖住一半，闪了两下。窗上留下两枚指纹，像一对很小的月亮。','I tried that. I covered half my phone light with a finger and flashed it twice. Two fingerprints on the glass, like a pair of tiny moons.'],
  ['那边过了好久才暗下去。我正准备走，两盏灯又一起亮了。整栋楼只有那两盏，隔着湖，像是有人忽然睁了眼。','It was a long time before it went dark over there. Just as I was leaving, both lamps came on. The only two in the building. Like someone opening their eyes.'],
  ['第二天我特意去看了那排灯的开关。两盏共用一个。知道这个以后，我反倒更想知道，是谁走过去按的。','I checked the switches the next day. Both lamps share one. That only made me more curious about who had walked over to press it.']
 ],
 [
  ['那天我只带了支铅笔。要画一盏亮着的灯，得先把旁边的楼、树和水一点点涂黑。','I only had a pencil that night. To draw one lit window I had to shade in the building, the trees and the water around it.'],
  ['等我涂到第二盏，天快亮了。纸上的那块白，慢慢和天成了一个颜色。我一不留神就把它也涂掉了。','By the second window, dawn was close. The white of the paper slowly turned the colour of the sky. I shaded right over it by mistake.'],
  ['我拿装订展册的大头针，在画上扎了两下。举到窗前的时候，我第一次觉得，这张画可以带走了。','I took a pin from the catalogue binding and made two holes. When I held the page to the window, for the first time it felt like a picture I could take home.']
 ]
];
const last=[
 ['后来我把这页纸借给了那位画家。还回来时，背面多了一行字，「要是忘了那晚的事，就照着回去的路再走一次。」','I lent the page to the painter. When it came back there was a line on the back. “If you forget that night, take the same way home.”'],
 ['他记得比我清楚，连天气都记得。那一晚在他的画里，被拆成了三个时刻。','He remembers it better than I do. Even the weather. He’s split that one night into three moments, scattered through the gallery.'],
 ['头一个在主廊。天已经黑了，岸上的灯一盏一盏，落到河里就被拉得很长。画的下沿，有两个人一起往前走。','The first is back in the main hall. It’s dark. Each lamp on the bank trails a long thread of light into the river. Two people walk together at the lower edge.'],
 ['然后雨来了。回到西翼，有人低着头跑过一座木桥。你凑近看，雨线是斜的，简直能听见木屐踩在桥面上的声音。','Then it rains. Back in this wing people are hurrying over a wooden bridge. Come close. The rain slants so sharply you can almost hear the clatter of wooden sandals.'],
 ['最后天放晴。太阳还没露面，山却先红了。远处的云，像谁在一张蓝纸上慢慢撕开的白边。','Finally it clears. The sun is still out of sight but the mountain is already red. The clouds look like the torn edges of a sheet of blue paper.'],
 ['要亲自站到那三幅画前，照这个顺序，一幅一幅地看。展册里的缩印太小，透不过光。看完以后，去西翼最深处看看那个空框。','Stand in front of each picture and look, in that order. The little copies in the catalogue let no light through. Then try the empty frame at the far end of the west wing.'],
 ['还有一件事。要是你也看见了那两盏灯，回来告诉我一声。上次有人看见的时候，我已经交班了。','One more thing. If you see those two lights, come back and tell me. The last time someone saw them, my shift was already over.']
];
const clues=[
 ['主廊，河边的两个人。别把天上的旋涡当成水里的灯影。','Two walkers by the river in the main hall. Look for lamplight on water, not a swirl in the sky.'],
 ['回到西翼，找一场斜着下的急雨。桥上有人正赶路。','Back in the west wing, look for a sudden slanting shower. Somebody is hurrying over a bridge.'],
 ['雨过天晴，红山先醒。那座山的轮廓，占去了大半幅画。','After the shower a red mountain wakes up first. Its outline fills most of the print.'],
 ['三段路都走完了。西翼尽头有个空画框，靠近一点，朝里面看。','All three moments are here. At the far end of the west wing, step close and look into the empty frame.'],
 ['去西翼入口找 Stella。她还在等你讲那两盏灯的事。','Stella is waiting by the entrance to the wing. Tell her about the lights.'],
 ['《对岸》已点亮。你随时都可以回去看它。',F.prize+' is lit. You can visit it whenever you like.']
];
const endings=[
 ['你说得对，应该回去看看。昨天我又跑了一趟，这次有人在。她往旁边挪了一把椅子，还没等我开口，就问我，伞找到了吗？','You were right about going back. Yesterday I tried again. Someone was there. She pulled out a chair and, before I could speak, asked if I’d found my umbrella.'],
 ['你说要留一盏灯回应。今天交班前，我也把这边的灯留下了。你看，两扇窗正好在水里挨着。','You said to leave a light on in answer. I’ve left ours on at the end of my shift. Look how close the two windows are in the water.'],
 ['听你的，我又画了一次。这回我先画了那两个洞，再慢慢把剩下的校园补上去。你站的位置，我用铅笔点了一下。','I took your advice and drew it again. This time I started with the two pinholes, then filled in the rest of campus. I put a pencil dot where you were standing.']
];
const traceIds=['R09','W06','W05'];
const pages=first.length+branch[0].length+last.length;
const mark=/^stella108\/([0-9]|1[0-5])\/([012-])\/([0-6])$/;
// Phases 0 reading, 1..3 looking for a picture, 4 empty frame, 5 return, 6 concluded.
function read(j){
  const row=j.progress.find(a=>mark.test(a)),m=row?.match(mark);
  if(!m)return {row:null,page:0,choice:-1,phase:0};
  const page=+m[1],choice=m[2]==='-'?-1:+m[2],phase=+m[3];
  if(((phase||page>=first.length)&&choice===-1)||(phase&&page!==pages-1))return {row,page:0,choice:-1,phase:0};
  return {row,page,choice,phase};
}
export const stellaLit=j=>read(j).phase>=5;
export function stellaStory({s,j,t,open,close,make,btn,localeButton,panel,save,room}){
  const tr=row=>t(row[0],row[1]);
  const title=()=>t('留灯的人',F.tale);
  const heading=()=>kind==='frame'?t('对岸',F.prize):F.guest;
  let state,lines=[],page=0,kind='',failed=false,full=false;
  function write(st){
    const value=['stella108',st.page,st.choice<0?'-':st.choice,st.phase].join('/');
    const at=j.progress.indexOf(st.row);
    full=at<0&&!room();
    if(full)return false;
    if(at<0)j.progress.push(value);else j.progress[at]=value;
    st.row=value;failed=!save();return true;
  }
  function control(parent,id,label,fn,primary=false){
    const b=btn(parent,label,fn,primary?'primary':'');b.setAttribute('data-stella',id);return b;
  }
  function book(){
    return state.choice<0?first:[...first,...branch[state.choice],...last];
  }
  function show(k,rows,start=0){
    kind=k;lines=rows;page=start;
    open('stella',heading());
    draw();
  }
  function begin(){
    state=read(j);full=false;
    if(!state.phase)return show('read',book(),state.page);
    if(state.phase>=5)return show('ending',[
      ['你回来了。先别告诉我画了什么。那两盏灯，在水里是不是比在楼上靠得更近？','You came back. Before you tell me what was in the picture, were the lights closer together in the water than in the windows?'],
      endings[state.choice],
      ['其实那张纸的背面还有一句话。我一直把它压在装订线下面，今天才舍得拆开。','There was another line on the back of the sketch. It was folded into the binding. I finally let myself unpick the thread today.'],
      ['「你站在窗前的那几分钟，对岸的人，也终于知道该把你画在哪儿了。」','“In those few minutes you stood at the window, someone across the lake finally knew where to put you in the picture.”'],
      ['我明天还是这个点值班。你要是路过，就来坐一会儿。窗台上那把伞，你也可以拿走。','I’m on the same shift tomorrow. Stop by if you’re passing. You can take the umbrella on the sill, too.']
    ]);
    show('hint',[
      ['我把速写簿折在这里了。你看，前面找到的几页都还在，走错路也不用从头来。','Here’s where I folded the page. You still have everything you found. A wrong turn won’t send you back to the beginning.'],
      clues[state.phase-1]
    ]);
  }
  function frame(){
    state=read(j);full=false;
    if(state.phase===4){state.phase=5;write(state);}
    if(state.phase>=5)return show('frame',[
      ['纸面浮出一座桥。对岸的楼上，有两扇相邻的窗，暖色的光穿过针孔，一直落到水里。','A bridge surfaces on the paper. On the opposite bank, warm light from two neighbouring windows passes through the pinholes and reaches the lake.'],
      ['铅笔写的落款很轻。「对岸，给那晚替我留灯的人。—— Stella」','A faint pencil inscription. “'+F.prize+', for whoever left the light on for me that night. — Stella”']
    ]);
    show('frame',[
      ['框里只有一张厚纸，上面有两个挨得很近的针孔。纸背透出一行字母，S T E L L A。','Two pinholes in a sheet of heavy paper. Letters show through from the back. S T E L L A.'],
      state.phase?clues[state.phase-1]:['西翼入口，拿着速写簿的女孩正朝这边看。','The woman with the sketchbook by the west entrance is looking this way.']
    ]);
  }
  function draw(){
    panel.replaceChildren();panel.scrollTop=0;
    const reading=kind==='read',ask=reading&&page===first.length-1&&state.choice<0;
    const end=page===lines.length-1,frame=kind==='frame';
    panel.setAttribute('data-scene','stella-'+kind);panel.setAttribute('data-page',String(page+1));
    const head=make('div',panel,'','byline');
    panel.setAttribute('aria-label',heading());
    make('h2',head,heading());
    const chapter=frame?(state.phase>=5?t('隐藏画作','Hidden picture'):t('空框','Empty frame')):kind==='ending'?t('回信','Reply'):kind==='hint'?t('折角','Bookmark'):title();
    make('small',head,chapter+'　'+(page+1)+' / '+(reading?pages:lines.length));
    localeButton?.(head);
    if(reading&&page===first.length&&state.choice>=0)make('small',panel,t('你说　','You said  ')+tr(replies[state.choice]),'memory');
    make('p',panel,tr(lines[page]),'lines').setAttribute('aria-live','polite');
    if(ask){
      const group=make('div',panel,'','choices');
      replies.forEach((r,i)=>control(group,'choice'+i,(i+1)+'  '+tr(r),()=>choose(i)));
    }
    if(end&&kind==='frame'&&state.phase>=5)make('small',panel,tr(clues[state.phase-1]),'memory');
    if(end&&kind==='ending')make('small',panel,t('展册留念  ·  两盏灯','Keepsake  ·  Two Lights'),'memory');
    if(full)make('small',panel,t('手记已满，无法记录这段对话。请清理后再试。','Your journal is full. Free up space and try again.'),'warning');
    if(failed){
      const retry=make('div',panel,'','badge warning');
      make('small',retry,t('本次记录尚未保存。','Changes are only in memory.'));
      control(retry,'retry',t('重试保存','Retry save'),()=>{failed=!save();draw();});
    }
    const nav=make('footer',panel);
    if(page>0)control(nav,'prev',t('上一页','Back'),()=>turn(-1));
    if(end&&(kind==='hint'||kind==='ending'))control(nav,'reread',t('重读那晚','Read again'),()=>show('replay',book()));
    control(nav,'later',end&&!ask?t('回到画廊','Back to gallery'):t('稍后再来','Later'),close);
    if(!end)control(nav,'next',s.prefs.bind+'  ·  '+t('继续','Next'),()=>turn(1),true);
    panel.focus({preventScroll:true});
  }
  function choose(i){
    if(kind!=='read'||page!==first.length-1||state.choice>=0||!replies[i])return;
    const next={...state,choice:i,page:page+1};
    if(write(next)){state=next;lines=book();page++;}
    draw();
  }
  function turn(step){
    const nextPage=page+step;
    if(nextPage<0)return;
    if(nextPage>=lines.length){
      if(kind!=='read'||state.choice>=0)close();
      return;
    }
    if(kind==='read'){
      const next={...state,page:nextPage,phase:nextPage===pages-1?1:0};
      if(state.phase===1){page=nextPage;draw();return;}
      if(!write(next)){draw();return;}
      state=next;
    }else if(kind==='ending'&&state.phase===5&&nextPage===lines.length-1){
      state.phase=6;write(state);
    }
    page=nextPage;draw();
  }
  function key(e){
    if(e.repeat||e.shiftKey)return;
    if(/^(Digit|Numpad)[123]$/.test(e.code))choose(Number(e.code.at(-1))-1);
    else if(e.code==='ArrowLeft')turn(-1);
    else if(['ArrowRight','Enter','Space','Key'+s.prefs.bind].includes(e.code))turn(1);
  }
  function trace(id){
    const st=read(j);
    if(st.phase<1||st.phase>3||id!==traceIds[st.phase-1])return;
    const n=st.phase++;
    if(!write(st))return;
    const line=make('div',panel,'','trace108');
    const label=make('strong',line),hint=make('small',line);
    function translate(){
      label.textContent='✧  '+n+' / 3　'+t(['河灯','桥雨','初晴'][n-1],['River lights','Bridge in rain','Clearing sky'][n-1]);
      hint.textContent=tr(clues[n])+(failed?t(' · 尚未保存',' · Not saved'):'');
    }
    translate();
    return translate;
  }
  function note(parent){
    const st=read(j);
    const box=make('div',parent,'','trace108');
    make('strong',box,F.guest+'　·　'+title()+(st.phase?'　'+Math.min(3,st.phase-1)+' / 3':''));
    make('small',box,st.phase?tr(clues[st.phase-1]):st.row?t('速写簿折在第 '+(st.page+1)+' 页。回西翼找 Stella 继续。','Bookmark on page '+(st.page+1)+'. Return to Stella in the west wing.'):t('红门之间向左转，拿速写簿的值班生就在那里。','Turn left between the red doors. Look for the curator with the sketchbook.'));
    if(st.phase===6)make('small',box,t('纪念卡  ·  两盏灯　','Keepsake  ·  Two Lights　')+tr(endings[st.choice]));
  }
  return {begin,frame,key,trace,note,refresh:draw,get shot(){return kind==='frame'?'frame':'curator';},reset(){failed=full=false;state=null;}};
}
