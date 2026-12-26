// One image per turn. Works from file: without fetch, a renderer, or a login.
(()=>{
'use strict';
const scenes=[null,
  [["湖心亭", "Water Pavilion"], ["沿着屋檐数四道弧，水面上还藏着四道。", "Follow four curves across the roof, then find their twins in the water."], "place:water-pavilion", 55, 40, ["屋檐向下弯，倒影向上弯。", "The arches bend one way, their reflections the other."]],
  [["临水花阶", "Terrace in bloom"], ["石阶一层一层落进水里。走到岸边，找一片卷起的荷叶。", "Steps slip into the lake. Look for a lotus leaf curled at the rim."], "point:lake", 32, 80, ["台阶在这里走进水里。", "The steps disappear into the water."]],
  [["西岸窗格", "West shore"], ["隔湖看会议中心，先找横向的檐，再看竖向的窗。", "Across the lake, read the long eaves and the rhythm of the window bays."], "place:conference-center", 61, 41, ["隔着湖，看一整排客房的窗。", "A long row of guest rooms faces you across the lake."]],
  [["学术楼东廊", "Academic Building"], ["蓝旗是入口的路标。沿柱廊走，就能回到湖边。", "The blue banners mark the approach. Follow the arcade back toward the lake."], "door:academic-building-east-fnyrvj", 26, 25, ["从这道玻璃幕墙后面出来，下一站很可能是另一节课。", "Behind this glass wall, a class is about to let out."]],
  [["创新楼", "Innovation Building"], ["拐过砖墙，把中庭的光留在画面中央。", "Round the brick corner and let the light of the atrium fill the frame."], "place:innovation-building", 38, 40, ["找砖红色转角和嵌在墙里的细窗。", "Look for the brick corner and its thin strips of windows."]],
  [["天文台", "Observatory"], ["圆形小径围着银色穹顶。沿弧线走，天际线也跟着转。", "Walk the ring around the silver dome to watch the skyline turn."], "place:duke-kunshan-observatory", 52, 61, ["这里的屋顶会为一小片天空打开。", "This roof opens to a narrow strip of sky."]],
  [["南门初见", "South Gate"], ["把草坪两侧的树排成两列，沿着这条绿线进校园。", "Line up the rows of trees and follow the green axis into campus."], "place:south-gate", 48, 72, ["你刚刚进校，正沿中轴线向北看。", "You just arrived and are looking north along the main axis."]],
  [["课间塔影", "Between classes"], ["从南往北看，塔把草坪分成了远近两层。", "Look north. The tower divides the lawn into a foreground and a distance."], "point:tower", 47, 71, ["这根银色地标把天际线一分为二。", "A silver landmark cuts the skyline in two."]],
  [["草坪与林荫", "The long lawn"], ["穿过两幢楼之间的树影，草坪把南门一直引向校园中心。", "From above, trace the two lines of trees linking the gate to the heart of campus."], "place:duke-kunshan-square", 47, 68, ["两排树给一整片绿地画了边框。", "Two rows of trees frame a rectangle of grass."]],
  [["图书馆", "Library"], ["隔着一层树叶，看看书架、玻璃和窗外的光。", "Watch the fins, shelves and reflections fall into alignment through the leaves."], "place:library", 57, 55, ["门后还有一排排和窗格一样整齐的书架。", "Shelves behind the doors echo the grid of the windows."]],
  [["行政楼西侧", "West portico"], ["看浅色竖片之间的影子。傍晚，它们会在门前拉长。", "Look between the pale fins. At dusk their shadows reach across the entrance."], "door:administration-building-west-1cx3a7m", 42, 67, ["向西的浅色竖片会在下午投下长影。", "These west-facing fins cast long afternoon shadows."]],
  [["社区中心", "Community Center"], ["把视线从桥下的水移到连廊，找一条下课后的近路。", "Look up from the water to the bridge. Which way would you take after class?"], "door:community-center-e-south-2mh8w3", 66, 28, ["东西两侧的楼之间有一条空中近路。", "An elevated shortcut links two wings over the water."]],
  [["体育馆水庭", "The fountain court"], ["池沿的斜线在四角交汇，背后是体育馆的横向遮阳板。", "Diagonal stone dividers frame the water beneath the horizontal sunshades."], "door:sports-complex-east-rib0o7", 63, 77, ["从这里看喷泉，身后是运动场馆。", "These jets mark the entrance to an indoor sports venue."]],
  [["跑道终弯", "The last bend"], ["看清弯道，再回到场边。按 Z，给自己计一圈。", "Trace the curve from above. Back at the track, press Z to time a lap."], "place:soccer-field", 80, 59, ["你在看台这边，终点以前还剩最后一道弯。", "From the stands, trace the final curve before the finish."]],
  [["北门远眺", "Looking back"], ["在校园边缘回头，红色跑道成了最醒目的路标。", "From the edge of campus, the red track is the easiest landmark to pick out."], "place:north-gate", 68, 66, ["你站在校园北缘，整个弯道尽收眼底。", "From the northern edge of campus, the whole bend comes into view."]],
  [["宿舍归灯", "Windows at dusk"], ["一天走到这里。天暗下来，窗户变成一格一格的小灯。", "End the day here. As the sky darkens, the windows turn into squares of light."], "place:undergraduate-student-residence-courtyard", 66, 32, ["晚自习结束后，这一格格窗户才开始亮。", "After evening study, these rooms begin to light up."]],
  [["西溪木桥", "West creek footbridge"], ["沿木板走上七级台阶，在桥顶听一会儿流水。", "Climb seven steps and pause above the creek."], "path:willow-bridge", 52, 69, ["穿过桥头第一盏灯，数完七级台阶就是桥顶。", "Count seven steps past the first lamp to reach the crest."]],
  [["柳岸栈道", "Willow boardwalk"], ["木栏跟着河道转弯。穿过树影，桥就在前面。", "Round the bend beneath the trees to find the footbridge."], "path:willow-walk", 42, 81, ["这条木路绕着水走，桥还在下一个弯。", "The path hugs the bank. The bridge is still a bend away."]],
  [["湖心亭东桥", "Pavilion east bridge"], ["沿桥向西看，石栏在亭子东端转弯。", "Look west along the bridge to the turn in the low stone rail."], "path:teahouse", 68, 67, ["从亭子往东走，收起的遮阳伞排在水边。", "Walk east from the pavilion to the row of closed parasols."]],
  [["水廊栏杆", "Waterside rail"], ["越过水边的花，看木色檐底和一排圆柱。", "Look past the flowers to the timber soffit above the columns."], "path:ib-rail", 61, 56, ["沿着临水的细栏杆看，头顶的檐底是木色的。", "Follow the slim handrail beneath a timber-lined overhang."]],
];
const chapters=[
  [['进校的第一眼','First impressions'],[7,8,9,14,15]],
  [['沿湖走一圈','Around the lake'],[1,2,3,19,20]],
  [['下课以后','After class'],[4,5,10,11,12]],
  [['夜归路上','The way home'],[13,16,17,18,6]]
];
const $=id=>document.getElementById(id),key='dku.finder113.guest.v1';
const initial=new URLSearchParams(location.search).get('lang');
let lang=initial?(initial==='en'?1:0):Number(!navigator.language.startsWith('zh')),local=true;
const t=(a,b)=>lang?b:a,pair=a=>a[lang];
const blank=()=>({at:0,points:0,wrong:[],hint:false,shown:false,done:false,best:0,seen:0,run:0});
const books=chapters.map(blank);
let book=0;
const limit=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
try{
  const old=JSON.parse(localStorage.getItem(key)||'{}')||{};
  book=limit(old.book,3);
  books.forEach((b,i)=>{
    const s=old.books?.[i];if(!s)return;
    b.at=limit(s.at,4);b.best=limit(s.best,5);b.seen=limit(s.seen,5);b.run=limit(s.run,999);
    b.shown=s.shown===true;b.hint=s.hint===true;b.done=s.done===true&&b.shown&&b.at===4;
    b.points=limit(s.points,b.at+Number(b.shown));
    if(Array.isArray(s.wrong))b.wrong=[...new Set(s.wrong.filter(n=>chapters[i][1].includes(n)&&n!==chapters[i][1][b.at]))];
  });
}catch{local=false;}
function persist(){
  if(local)try{localStorage.setItem(key,JSON.stringify({book,books}));}catch{local=false;}
  $('save').textContent=local?t('进度保存在此浏览器，同一设备上的玩家共享。','Progress is shared in this browser on this device.'):t('无法写入本地存储，进度仅在本页保留。','Storage unavailable. Progress lasts until this page closes.');
}
function button(id,label,fn,css=''){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.className=css;
  b.onclick=fn;$(id).append(b);return b;
}
function change(n){
  book=n;draw();$('question').focus({preventScroll:true});
}
// Unlock only once all views have been found. No comparison images or
// event handlers are created on the first visit to the guessing game.
let seasonA=2,seasonB=3,split=50;
function exhibition(seen){
  const bonus=$('bonus');
  bonus.hidden=seen!==20;
  if(bonus.hidden)return;
  const captions=[['春日','Spring'],['盛夏','Summer'],['金秋','Autumn'],['冬日','Winter']];
  const notes=[
    ['树梢泛着新绿，枝叶间还能看见窗格。','Young leaves leave gaps in the canopy. Look through them for the windows.'],
    ['绿荫最浓的时候，喷泉的白色水线格外清楚。','The deep green canopy brings out the white water jets.'],
    ['金色的树冠在水面留下另一排树。','Follow the gold along the pool to find a second row of trees.'],
    ['树叶落尽，枝条之间露出体育馆的横向遮阳板。','Bare branches reveal the horizontal sunshades of the sports complex.']
  ];
  $('prize').textContent=t('隐藏取景点已解锁','Bonus view unlocked');
  $('bonusTitle').textContent=t('同一座水庭，四个季节','Four seasons at the fountain court');
  $('compareHelp').textContent=t('左右各选一个季节，拖动滑块或按方向键比较同一处景色。','Pick two seasons. Drag the slider or use the arrow keys to compare the same view.');
  const slider=$('split');
  slider.setAttribute('aria-label',t('左侧画面比例','Left image share'));
  slider.oninput=()=>{
    split=Number(slider.value);$('comparison').style.setProperty('--pos',split+'%');
    slider.setAttribute('aria-valuetext',pair(captions[seasonA])+' '+split+'%, '+pair(captions[seasonB])+' '+(100-split)+'%');
  };
  function repaint(){
    ['before','after'].forEach((side,i)=>{
      const n=i?seasonB:seasonA,im=$(side),list=$(side+'Select');
      const src='gallery/court'+n+'.webp';
      if(im.getAttribute('src')!==src)im.src=src;
      im.alt=pair(captions[n])+' · '+pair(notes[n]);
      list.value=String(n);$(side+'Note').textContent=pair(notes[n]);
    });
    slider.oninput();
  }
  ['before','after'].forEach((side,i)=>{
    const select=$(side+'Select');
    $(side+'Label').textContent=i?t('右侧','Right'):t('左侧','Left');
    select.replaceChildren(...captions.map((label,k)=>new Option(pair(label),k)));
    select.onchange=()=>{
      const n=Number(select.value);
      if(i){if(n===seasonA)seasonA=seasonB;seasonB=n;}
      else{if(n===seasonB)seasonB=seasonA;seasonA=n;}
      repaint();
    };
  });
  repaint();
}
function draw(){
  const b=books[book],list=chapters[book][1],id=list[b.at],scene=scenes[id],solved=b.shown;
  const [title,note,place,x,y,hint]=scene;
  const seen=books.reduce((n,v)=>n+v.seen,0),score=books.reduce((n,v)=>n+v.best,0);
  document.documentElement.lang=t('zh-CN','en');
  $('title').textContent=t('看图猜校园','Where on Campus?');
  document.title=$('title').textContent+' · DKU Online';
  $('kicker').textContent=t('校园取景手册','Campus field notes');
  $('total').textContent=t('已看全景 '+seen+' / 20 · 最佳 '+score+' 分','Views '+seen+' / 20 · Best '+score+' pts');
  $('lang').textContent=t('English','中文');
  $('trail').textContent=t('校园路线册','Campus walks');
  const query='?lang='+t('zh','en');
  $('home').href='index.html'+query;
  $('trail').href='../hub/index.html'+query+'#trails';
  $('help').textContent=t('首答正确且未用提示得 1 分。按 1–3 选择，H 提示，Enter 继续。','One point for a first try without a hint. Choose 1–3, H for a hint, Enter to continue.');
  for(const c of ['books','choices','actions','result'])$(c).replaceChildren();
  $('books').setAttribute('aria-label',t('章节','Chapters'));
  chapters.forEach(([name],n)=>{
    const tab=button('books',(books[n].seen===5?'✓ ':'0'+(n+1)+' ')+pair(name),()=>change(n));
    tab.setAttribute('aria-pressed',String(book===n));
  });
  const img=$('frame'),file='gallery/'+String(id).padStart(2,'0')+'.webp';
  if(img.getAttribute('src')!==file)img.src=file;
  img.style.setProperty('--x',x+'%');img.style.setProperty('--y',y+'%');
  img.classList.toggle('reveal',solved);
  img.style.setProperty('--zoom',solved?'1':b.hint?'1.45':'2.55');
  img.alt=solved?pair(title):t('场景局部。','Scene detail. ')+pair(hint);
  $('caption').textContent=solved?pair(title):t('取景框 ','View ')+String(id).padStart(2,'0');
  $('index').textContent=pair(chapters[book][0])+'   /   '+(b.at+1)+' ⁄ 5';
  $('question').textContent=solved?(!b.wrong.length&&!b.hint?t('一眼认出，+1 分','First try, +1'):t('找到了！','You found it!')):t('这是校园里的哪里？','Where was this taken?');
  $('tip').textContent=solved?pair(note):[b.wrong.length?t('再试一次。','Try again. '):'',b.hint?pair(hint):t('从画面里找一处能认出地点的细节。','Which detail gives this spot away?')].join('');
  const choices=[list[(b.at+1+b.run%2)%5],list[(b.at+3+b.run%2)%5]];
  choices.splice((id*7+book+b.at+b.run)%3,0,id);
  choices.forEach((n,i)=>{
    const correct=n===id,miss=b.wrong.includes(n);
    const btn=button('choices',pair(scenes[n][0]),()=>{
      if(correct){
        if(!b.wrong.length&&!b.hint)b.points++;
        b.shown=true;b.seen=Math.max(b.seen,b.at+1);
        if(b.at===4){b.best=Math.max(b.best,b.points);b.done=true;}
      }else b.wrong.push(n);
      draw();(document.querySelector('#actions .next')||document.querySelector('#choices button:enabled'))?.focus({preventScroll:true});
    },solved&&correct?'yes':miss?'no':'');
    btn.disabled=solved||miss;
    const badge=document.createElement('span');badge.textContent=solved&&correct?'✓':miss?'×':'0'+(i+1);btn.prepend(badge);
  });
  $('result').hidden=!b.done;
  if(!solved){
    const h=button('actions',t('提示 · H','Hint · H'),()=>{b.hint=true;draw();});
    h.disabled=b.hint;h.id='hint';
  }else{
    if(!b.done)button('actions',t('下一张 →','Next view →'),()=>{b.at++;b.hint=b.shown=false;b.wrong=[];change(book);},'next');
    else{
      const n=(book+1)%chapters.length;
      const line=document.createElement('h2');
      line.textContent=t('本章 '+b.points+' / 5 分，最佳 '+b.best+' 分','Chapter score '+b.points+' / 5 · Best '+b.best);
      $('result').append(line);
      const end=document.createElement('p');
      end.textContent=seen===20?t('二十处风景都找到了。往下看，水庭的四季已解锁。','All twenty views found. Scroll down to see four seasons at the fountain court.'):t('还剩 '+(20-seen)+' 张全景，全部找齐可解锁四季水庭。',(20-seen)+' more views to unlock the seasonal gallery.');
      $('result').append(end);
      button('result',t('重玩本章','Replay chapter'),()=>{
        books[book]={...blank(),run:(b.run+1)%1000,seen:b.seen,best:b.best};change(book);
      });
      button('actions',t('下一章 · ','Next · ')+pair(chapters[n][0]),()=>change(n),'next');
    }
    const link=document.createElement('a');link.href='index.html'+query+'&target='+encodeURIComponent(place);
    link.textContent=t('在 3D 校园中前往此处 ↗','Visit this spot in 3D ↗');$('actions').append(link);
  }
  exhibition(seen);persist();
}
$('lang').onclick=()=>{lang=1-lang;try{history.replaceState(null,'','?lang='+t('zh','en'));}catch{}draw();};
document.addEventListener('keydown',e=>{
  if(e.target.closest('#bonus')||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
  let b;
  if(/^[123]$/.test(e.key))b=$('choices').children[Number(e.key)-1];
  if(e.key.toLowerCase()==='h')b=$('hint');
  if(e.key==='Enter'&&!e.target.closest('a,button:not(.next)'))b=document.querySelector('#actions .next');
  if(b&&!b.disabled){e.preventDefault();b.click();}
});
draw();
})();
