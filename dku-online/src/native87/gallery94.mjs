import {ninthButton} from './ninth113.mjs';
import {annexClear,inAnnex,westPoint} from './annex108.mjs';
import {stellaLit,stellaStory} from './stella108.mjs';
import {art} from './public-assets.mjs';
import {identities} from './names110.mjs';

const F=identities.F;
export const galleryScene='gallery-15f';
export const westDoor='door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3';
export const sections=[[0,5,2.7,3.2],[5,23,3.6,4.6],[23,41,3.6,5.2],[41,47,5,5.2],[47,65,3.6,4.6],[65,70,2.7,3.5],[70,84,6,6.6]];
const segment=z=>sections.find(row=>z<=row[1])||sections[6];
function wasClear(x,z){
  if(!Number.isFinite(x+z)||z<.25||z>83.37)return false;
  const half=Math.min(segment(z+.29)[2],segment(z-.29)[2]);
  if(Math.abs(x)>half-.46)return false;
  if(z<4.1&&Math.abs(x)>1.84||z>41&&z<47&&(x< -3.39||x>3.59))return false;
  if((Math.abs(z-53)<1.8||Math.abs(z-59)<1.8)&&Math.abs(x)>2.53)return false;
  if(z>79.7&&x< -4.65||z>82.04&&x>2.76)return false;
  return (x-3.65)**2+(z-81.8)**2>.42;
}

// Metres, in hall space. The two chairs are parallel to the display; their
// legs, bases and contacts rotate around the same anchor as the seat.
export const windowYaw=-Math.PI/2+.436;
export const gallerySeats=[
  ...[-3.11,3.11].flatMap(x=>[[x,53,0],[x,59,0]]),
  ...[42.86,45.12].map(z=>[3.32+(44-z)*Math.tan(.436),z,.436]),
  [4.85,83.04,0]
];
const fixtures=[
  [-2.31,2.73,.57,1.5,0,1.03],[2.31,1.05,.51,.51,0,1.34],
  [-4.29,44,1.12,1.48,0,1.09],[3.84,44,4.97,.23,windowYaw,3.91],
  ...[65.14,69.83].flatMap(z=>[-2.45,2.45].map(x=>[x,z,.52,.32,0,3.48])),
  ...gallerySeats.map(([x,z,yaw])=>[x,z,.62,1.62,yaw,.57]),
  [4.475,82.34,.96,.32,0,1.91],[4.6,83.05,.6,.4,0,.95]
].map(([x,z,w,d,yaw,top])=>({x,z,w:w/2,d:d/2,c:Math.cos(yaw),s:Math.sin(yaw),range:(w+d)/2,top}));
function hallContact(x,z,pad,y){
  for(let i=0;i<fixtures.length;i++){
    const f=fixtures[i],v=z-f.z;
    if(Math.abs(v)>f.range+pad||y>f.top+pad)continue;
    const u=x-f.x;
    const a=Math.max(0,Math.abs(u*f.c+v*f.s)-f.w),b=Math.max(0,Math.abs(v*f.c-u*f.s)-f.d);
    if(a*a+b*b<=pad*pad)return true;
  }
  return y<=1.91+pad&&(x-3.65)**2+(z-81.8)**2<=(.39+pad)**2;
}
export function clearHall(x,z){
  if(!Number.isFinite(x+z)||z<.25||z>83.37)return false;
  if(inAnnex(x,z))return annexClear(x,z,.26,0);
  const half=Math.min(segment(z+.35)[2],segment(z-.35)[2]);
  return Math.abs(x)<=half-.46&&!hallContact(x,z,.26,0);
}

const award=/^gallery94\/([012])\/(\d{4}-\d{2}-\d{2})\/([01])$/;
export function reward(j){return j.progress.find(v=>award.test(v))?.match(award);}
const story={
  "first": [
    ["你走过来的时候，有没有发现，天已经黑了？我在这里站久了，得看进来的人，在第几幅画前把脚步放慢，才知道外面是什么时候。","Did you notice it grew dark as you walked? I’ve stood here so long I tell the time by watching where people slow down."],
    ["傍晚，大家爱在那扇红窗边坐一会儿。有次一个学生坐到天黑，走之前，拿袖口把玻璃上自己的倒影擦了擦。那当然擦不掉。","At dusk people sit by the red window. One student stayed until dark. Before leaving, she tried to wipe her reflection off the glass with her sleeve. Of course it wouldn’t come off."],
    ["她说，想看清对岸还有哪间教室亮着灯。我后来才想起来，教室里的人望过来，大概也只能看见自己的脸。","She wanted to see which classroom across the lake still had a light on. Only later did I think that anyone looking back from there would probably see their own face, too."],
    ["看见我旁边那个空画框了吗？我试过把两扇窗都画进去。画到最后，隔在中间的那片水，倒比两边的楼都亮。","See that empty frame beside me? I tried to paint both windows in it. By the time I was done, the water between them was brighter than either building."],
    ["那幅画还差最后一笔。我想借你熟悉的地方，试一试这点黄。要是能把这片夜空带回学校，你想先把它放在哪儿？","That painting still needs one last stroke. I’d like to try this bit of yellow somewhere you know well. If you could take this sky back to campus, where would you put it first?"]
  ],
  "returning": [
    ["那天的夜空，你后来放在哪儿了？我一直记得你的第一句话。","Where did you put that night sky in the end? I still remember your first answer."],
    ["你走以后，我把画往右挪了一点。白天能看见一排窗，到了夜里，窗玻璃里刚好能映出站在这里的人。","After you left, I moved the painting a little to the right. In daylight you can see a row of windows. At night the glass catches the person standing right here."],
    ["我在调色板上还留了一点黄。今天，你愿意陪我再试一个地方吗？","I’ve kept a little yellow on the palette. Would you try another place with me tonight?"]
  ],
  "answers": [
    ["放在湖心亭的水里。","In the water by the lake pavilion."],
    ["放在 AB 的玻璃上。","On the windows of AB."],
    ["放在回宿舍的路上。","On the walk back to my dorm."]
  ],
  "reply": [
    [
      ["湖心亭。那儿的水面很少有一整分钟是平的。笔刚落下去，一阵风就替我改了主意。","The lake pavilion. The water there hardly holds still for a whole minute. As soon as I put my brush down, the wind changes my mind for me."],
      ["你回去路过那幅《罗讷河上的星夜》，可以看一眼岸边的灯。水把它们拉得很长，一直铺到那对散步的人脚下。","On your way back, look at the lamps in Starry Night Over the Rhône. The river stretches them into long paths, almost to the feet of the couple out for a walk."],
      ["好。让每一颗星星，都有两个住处。天上那颗留着辨方向，水里这一颗，就让它跟着你走。","Good. Then every star will have two homes. Keep the one in the sky to find your way. Let the one in the water walk with you."]
    ],
    [
      ["AB 的玻璃？那我得少用一点黄。教室里已经亮着灯了，添得太多，连黑板上的字都看不清。","The windows of AB? I’ll go easy on the yellow. The classroom lights are already on. Too much more and you couldn’t read the board."],
      ["我把这一点放在窗角，靠近最后一排。写到一半抬起头的人，能先看见它。","I’ll put a little in the corner, near the back row. Whoever looks up halfway through a sentence will see it first."],
      ["那就让最后一间亮着灯的教室，也有一扇朝向银河的窗。至于还没写完的那句，等一等也无妨。","Then even the last classroom with the lights on will have a window onto the Milky Way. The rest of that sentence can wait a little."]
    ],
    [
      ["回宿舍的路。画这段路，我得先知道你习惯走哪一边。靠水的那边风大，靠楼的那边能听见有人在练琴。","The walk home. I’d have to know which side you take. It’s windy by the water. Close to the buildings you can hear someone practising the piano."],
      ["有一晚我听见同一个小节弹了七遍。第八遍没响。我在楼下站了一会儿，才发觉自己竟然在等。","One night I heard the same bar seven times. There was no eighth. I stood outside for a little while before I realised I was waiting for it."],
      ["那我把星星放低一点。你走慢些。说不定，走到转角时，就能听见下一小节了。","I’ll hang the stars a little lower. Take your time. By the time you turn the corner, you might hear the next bar."]
    ]
  ]
};
const make=(tag,parent,text='',cls='')=>{
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
};
const style=`
#beyond94{position:fixed;inset:0;z-index:79;pointer-events:none;color:#fff6df;font:15px/1.55 system-ui;letter-spacing:.01em;--brass:#ecc57c}
#beyond94 [hidden]{display:none!important}
#beyond94 button,#beyond94 section{pointer-events:auto;color:inherit;font:inherit;border:1px solid #e2c58f66;background:#0e1c31f7;border-radius:9px}
#beyond94 button{padding:9px 15px;min-height:42px;cursor:pointer;max-width:100%;touch-action:manipulation}
#beyond94 button:hover,#beyond94 button:focus-visible{background:#283951;border-color:var(--brass)}
#beyond94 h2{color:var(--brass);font:600 clamp(18px,2.6vw,27px) Georgia,serif;margin:0 0 8px}
#beyond94 p{margin:5px 0 12px}
#beyond94 small{display:block;color:#dfcba6;font-size:13px}
#beyond94 nav,#beyond94 footer{display:flex;gap:7px;flex-wrap:wrap}
#beyond94 nav{position:absolute;top:12%;right:3%;justify-content:flex-end}
#beyond94 .target{position:absolute;bottom:16%;left:50%;transform:translateX(-50%);width:max-content;max-width:92vw;white-space:normal;text-wrap:balance;background:#131e30eb;color:#ffde9d}
#beyond94 .reticle{position:absolute;left:50%;top:50%;width:5px;height:5px;box-shadow:0 1px 3px #000;border:1px solid #fffe;border-radius:50%}
#beyond94 section{padding:clamp(14px,2vw,28px);position:absolute;bottom:4%;left:50%;transform:translateX(-50%);width:min(790px,92vw);max-height:89dvh;overflow:auto;box-sizing:border-box;box-shadow:0 12px 64px #0005}
#beyond94 .story{width:min(710px,94vw);max-height:92dvh;bottom:max(3dvh,env(safe-area-inset-bottom));padding:clamp(14px,2.2vw,25px);background:linear-gradient(110deg,#101c30fa,#16293ef7);border:1px solid #dfbe8359;overscroll-behavior:contain;display:block}
#beyond94 .story .byline,#beyond94 .story .badge{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
#beyond94 .locale110{font:650 13px/1.3 system-ui;color:#ffe1a7;min-height:34px;padding:6px 12px}
#beyond94 .story h2{font-size:clamp(18px,2.1vw,23px);margin:0;color:#ffe1a7}
#beyond94 .story .lines{font:500 clamp(16px,1.75vw,19px)/1.72 Georgia,'Songti SC','Noto Serif CJK SC',serif;letter-spacing:.025em;color:#fff8e8;margin:14px 0 17px}
#beyond94 .story .memory{color:#a6c7df;margin-top:12px}
#beyond94 .story .choices{display:grid;gap:5px;grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:15px}
#beyond94 .story .choices button{padding:10px;text-align:left;line-height:1.45;color:#ffe4a4;border-color:#dbba7861;white-space:normal}
#beyond94 .story .badge{border-top:1px solid #e7c79644;color:#ffda91;padding-top:12px}
#beyond94 .story .badge button{padding:6px 11px;min-height:36px;font-size:14px}
#beyond94 .story .warning small,#beyond94 .story .warning,#beyond94 .story .last{color:#ffdab3;margin:6px 0}
#beyond94 .story footer{margin:14px 0 0;padding:0;background:none;display:flex;gap:7px;align-items:center;justify-content:flex-start}
#beyond94 .story button.primary{margin-left:auto;background:#f4d18d;color:#142134;border-color:#ffe9be}
#beyond94 .story button:focus-visible{outline:2px solid #f4d18d;outline-offset:2px}
@media(max-width:620px){#beyond94 .story .choices{grid-template-columns:1fr}#beyond94 .story .lines{margin:12px 0;line-height:1.6}#beyond94 .story footer button{padding:8px;min-height:44px}#beyond94 .story .choices button{min-height:44px;padding:7px 10px}}
@media(max-height:520px){#beyond94 .story{padding:10px 13px}#beyond94 .story .lines{margin:8px 0;font-size:15px;line-height:1.4}#beyond94 .story footer{margin-top:8px}}
#beyond94 .story[data-scene^="stella"]{border-color:#e0b583;background:linear-gradient(118deg,#281f31fa,#13283efc 76%);box-shadow:0 8px 55px #070b20a8}
#beyond94 .story[data-scene^="stella"] h2{font:italic 600 27px Georgia,serif;letter-spacing:.045em}
#beyond94 .story[data-scene^="stella"] .byline{padding-bottom:8px;border-bottom:1px solid #ecc57c44}
#beyond94 .trace108{border-left:3px solid #d5aa74;background:#ecce9910;padding:10px 14px;margin:12px 0;color:#ffdfa1}
#beyond94 .trace108 small{color:#e0e8f4;line-height:1.65}
#beyond94 .wing108{display:grid;grid-template-columns:repeat(auto-fit,minmax(154px,1fr));gap:6px;margin:7px 0 14px}
#beyond94 .wing108 button{text-align:left;line-height:1.4;min-width:0}
#beyond94 .wing108 small{color:#aabecf;margin-top:3px}
#beyond94 button[data-stella="travel"]{color:#142134;background:#f4d18d}
#beyond94 .lens{width:min(1140px,96vw);padding:16px 22px}
#beyond94 .stage{display:grid;place-items:center;height:52dvh;overflow:hidden;touch-action:none;cursor:grab;background:#081224}
#beyond94 .stage img{max-width:100%;max-height:52dvh;user-select:none;pointer-events:none}
#beyond94 .track{height:8px;background:#756344;margin:22px 5px 11px;border-radius:4px}
#beyond94 .dot{position:relative;top:-5px;display:block;width:16px;height:16px;border-radius:50%;background:#ffda88;box-shadow:0 0 14px #ffad39}
@media(max-width:720px){#beyond94 nav{top:14%;gap:4px}#beyond94 button{font-size:13px;padding:7px 10px}#beyond94 .stage,#beyond94 .stage img{max-height:36dvh}#beyond94 .target{bottom:24%}}
@media(prefers-reduced-motion:no-preference){#beyond94 section{animation:reveal94 .22s ease-out}@keyframes reveal94{from{opacity:0}}}`;

export function installGallery(s){
  const k=s.data.meterScale,active=()=>s.scene===galleryScene;
  const entryId=()=>active()&&s.last===s.dorm?.fronts?.F?.id?s.last:westDoor;
  let host,root,panel,nav,target,reticle,mode='',focus=null,selection=0,nearText='',refreshArt,time=0;
  const touch=matchMedia('(pointer:coarse)');
  let unsaved=false,skyFailed=false,stella;
  let catalogue=null,loading=null,fail=false,viewer=null,revision=0,lastNav='',first=false;
  const t=(a,b)=>host.j.lang==='zh'?a:b;
  const painterName=()=>F.keeper+'  ·  '+t('守夜的画家','The Night Painter');
  const owned=()=>reward(host.j);
  const position=()=>[s.x/k,-s.y/k];
  const state={active,wasClear,door:westDoor,scene:galleryScene,position,valid:(x,y)=>clearHall(x/k,-y/k),
    get modal(){return !!mode;},get catalogue(){return catalogue;},get performance(){return mode==='reveal'&&time<6?{selection,time}:null;},
    get stellaShot(){return mode==='stella'?stella.shot:'';},
    get stellaLit(){return !!host&&stellaLit(host.j);},get owned(){return !!owned();},boom,enter,advance,bind,frame,handle,key,toggle,close,assetError,
    pick(value){if(value&&active()&&!mode){focus=value;interact();}},
    disable(){if(s.starry93)change(false);},
    restore(){
      close();stella?.reset();unsaved=skyFailed=false;s.starry93=owned()?.[3]==='1';
      if(!active())return;
      const [x,z]=position();
      let yaw=0;
      if(inAnnex(x,z)){
        if(Math.hypot(x+9,z-66.1)<=2.6)yaw=Math.atan2(x+9,66.1-z);
        else if(x< -54.5)yaw=Math.PI/2;
        else if(z<65.3||z>69.7)yaw=z<67.5?Math.PI:0;
        else yaw=Math.PI/2;
      }else if(z>5&&z<65&&Math.abs(x)>1.3)yaw=x<0?Math.PI/2:-Math.PI/2;
      face(yaw);
    }
  };
  s.gallery=state;
  function btn(parent,text,fn,cls=''){
    const b=make('button',parent,text,cls);b.type='button';b.onclick=e=>{e.stopPropagation();if(b.isConnected)fn();};return b;
  }
  function localeButton(parent){
    if(host.changeLanguage)return btn(parent,t('English','ZH'),host.changeLanguage,'locale110');
  }
  function bind(h){
    host=h;const sheet=make('style',document.head,style);
    root=make('div',document.body);root.id='beyond94';root.hidden=true;
    nav=make('nav',root);reticle=make('i',root,'','reticle');
    target=btn(root,'',interact,'target');panel=make('section',root);
    panel.setAttribute('role','dialog');panel.tabIndex=-1;
    panel.hidden=nav.hidden=target.hidden=true;
    stella=stellaStory({s,j:h.j,t,open,close,make,btn,localeButton,panel,save:saveProgress,room:reserveAward});
    state.restore();
  }
  function load(){
    if(catalogue||loading||fail)return;
    loading=art('gallery94/catalog.json').then(res=>res.json()).then(rows=>{
      if(rows?.length!==35||new Set(rows.map(p=>p.id)).size!==35||
        rows.filter(p=>p.side==='W').length!==16||
        !rows.every(p=>p.w>0&&p.h>0&&/^[0-9]{2}\.webp$/.test(p.file)&&p.small===p.file.replace('.webp','-s.webp')&&
          (p.side==='W'?/^W(0[1-9]|1[0-6])$/.test(p.id):/^([LR]0[1-9]|END)$/.test(p.id))))throw Error();
      catalogue=rows;
    }).catch(()=>{fail=true;assetError();}).finally(()=>loading=null);
  }
  function assetError(reason){
    if(reason==='theme'){
      skyFailed=true;change(false);
      host.toast(t('夜空暂未载入，解锁已保留。请重试。','Sky unavailable. Your unlock remains. Please retry.'));
    }else host.toast(t('画面资源暂不可用，请重试','Artwork unavailable. Please retry.'));
  }
  function face(yaw){
    Object.assign(host.steering.orbit,{goal:yaw,yaw,tilt:0,pitch:0});
    s.facing=[-Math.sin(yaw),-Math.cos(yaw)];s.loopJump=true;
  }
  function move(z,yaw,id=entryId(),x=0){
    host.clear();s.travel.reset();s.scene=galleryScene;s.x=x*k;s.y=-z*k;s.lock=s.last=id;
    s.portal=false;focus=null;face(yaw);
  }
  function enter(id=westDoor){
    if(id!==westDoor&&id!==s.dorm?.fronts?.F?.id)return '';
    s.returnVia=null;fail=false;load();move(3.35,0,id);host.j.marker='';s.path=[];
    if(!host.j.quiet&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      host.canvas.animate?.([{opacity:.28},{opacity:1}],{duration:360});
    return id;
  }
  function exit(){
    return leave(false);
  }
  function leave(commons){
    const id=entryId(),door=s.doors[id],landing=s.landing(door),p=commons?door.inside:landing.point;
    const scene=commons?door.scene:'campus';
    if(!s.clear(p.x,p.y,scene)){assetError();return '';}
    close();
    Object.assign(s,{scene,x:p.x,y:p.y,last:id,lock:id,portal:false});
    if(!commons)s.returnVia=null;
    s.travel.reset();face(commons?Math.atan2(door.dx,door.dy):Math.atan2(-landing.nx,-landing.nz));host.save();return id;
  }
  function advance(dx,dy){
    if(mode)return '';
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(.12*k)));
    dx/=n;dy/=n;
    for(let i=0;i<n;i++){
      if(s.y+dy>=-.52*k&&Math.abs(s.x)<1.12*k&&dy>0)return exit();
      if(state.valid(s.x+dx,s.y))s.x+=dx;
      if(state.valid(s.x,s.y+dy))s.y+=dy;
    }
    return '';
  }
  function boom(a,sin,cos,angle,length){
    const m=Math.cos(angle),v=Math.sin(angle);
    for(let d=.1;d<=length;d+=.1){
      const z=-a.z-d*cos*m,x=a.x+d*sin*m,seg=segment(z),h=a.y+d*v;
      if(inAnnex(x,z)){
        if(h<.21||!annexClear(x,z,.09,h))return d-.1;
        continue;
      }
      if(h<.21||h>seg[3]-.23||Math.abs(x)>seg[2]-.29||z<.25||z>83.67||hallContact(x,z,.09,h))return d-.1;
    }
    return length;
  }
  function close(){
    mode='';viewer=refreshArt=null;revision++;focus=null;lastNav='';
    if(panel){panel.hidden=true;panel.replaceChildren();host.clear();host.canvas.focus({preventScroll:true});}
  }
  function open(next,heading){
    close();host.clear();mode=next;panel.className=next==='art'?'lens':['talk','reveal','stella'].includes(next)?'story':'';
    panel.hidden=false;nav.hidden=target.hidden=reticle.hidden=true;
    panel.setAttribute('data-scene',next);panel.setAttribute('data-page','');
    const title=make('h2',panel,heading);panel.setAttribute('aria-label',heading);panel.focus({preventScroll:true});
    return title;
  }
  function saveProgress(){
    try{unsaved=host.save()===false;}catch{unsaved=true;}
    return !unsaved;
  }
  function change(on){
    const row=owned();if(!row)return false;
    s.starry93=on;
    const value=row[0].slice(0,-1)+Number(on);
    host.j.progress[host.j.progress.indexOf(row[0])]=value;
    if(on)skyFailed=false;
    saveProgress();
    if(mode==='reveal')paint();
    return true;
  }
  const switchKey=()=>s.prefs.bind==='X'?'Shift+X':'X';
  const skyLabel=()=>s.starry93?t('已开启 · '+switchKey()+' 恢复原光影','On · '+switchKey()+' restores the light'):
      t('已解锁 · '+switchKey()+' 开启星月夜','Unlocked · '+switchKey()+' turns on Starry Night');
  function toggle(){
    if(!mode&&change(!s.starry93))host.toast(unsaved?t('仅本次生效，进度未保存','This change could not be saved'):s.starry93?t('星月夜','Starry Night'):t('已恢复原光影','Lighting restored'));
  }
  // The v2 journal allows 500 entries. At capacity pack only our own artwork
  // IDs, leaving bookmarks, NPC tasks and chapter choices untouched.
  function viewed(id){
    const prefix='gallery94/views/';
    return host.j.progress.some(v=>v==='gallery94/'+id||v.startsWith(prefix)&&v.slice(prefix.length).split(',').includes(id));
  }
  function reserveAward(limit=500){
    const rows=host.j.progress;
    if(rows.length<limit)return true;
    const valid=/^([LR]0[1-9]|W(?:0[1-9]|1[0-6])|END)$/;
    const ids=new Set(),keep=[];
    for(const r of rows){
      const values=r.startsWith('gallery94/views/')?r.slice(16).split(','):r.startsWith('gallery94/')?[r.slice(10)]:[];
      if(!values.length||!values.every(id=>valid.test(id)))keep.push(r);
      else for(const id of values)ids.add(id);
    }
    if(ids.size&&keep.length+1<rows.length)rows.splice(0,rows.length,...keep,'gallery94/views/'+[...ids].join(','));
    return rows.length<limit;
  }
  function album(){
    open('map',F.hall+'  ·  '+t('画框之外',F.main)+'   /   15F');
    const [x,z]=position(),west=inAnnex(x,z);
    make('small',panel,(entryId()===westDoor?t('西门','West door'):t('北正门','North entrance'))+
      t('　 ·　 白昼　　 ·　 风和水　　 ·　 休息窗　　 ·　 黄昏　　 ·　 终厅','  ·  Daylight  ·  Wind & Water  ·  Window  ·  Dusk  ·  Final hall'));
    const bar=make('div',panel,'','track');make('i',bar,'','dot').style.left=((west?-x/58:z/84)*98)+'%';
    if(west)make('p',panel,t('西翼  ·  由红门向西 ','West wing  ·  From the red doors  ')+(-x).toFixed(1)+t(' 米　·　16 幅作品',' m   ·   16 works'));
    else make('p',panel,t('当前位置 ','You are ')+z.toFixed(1)+t(' 米　·　斜窗 44 米　·　终厅 70–84 米',' m in   ·   Window 44 m   ·   Final hall 70–84 m'));
    const menu=make('footer',panel);btn(menu,t('继续参观','Keep walking'),close);localeButton(menu);
    function visit(x,z,yaw){
      if(!clearHall(x,z))return;
      close();move(z,yaw,entryId(),x);saveProgress();
    }
    btn(menu,t('西翼 · 找 Stella','West wing · Find Stella'),()=>visit(-8.08,68.15,Math.PI-.085)).setAttribute('data-stella','travel');
    ninthButton(menu,panel,'F',host);
    if(west)btn(menu,t('回到红门','Red doors'),()=>visit(0,67.5,Math.PI)).setAttribute('data-stella','crossing');
    if(west||z>=70)btn(menu,t('回到门厅','Back to foyer'),()=>{close();move(3.35,Math.PI);host.save();});
    btn(menu,t('回到校园','Return to campus'),exit);
    btn(menu,t('进入公共大厅','Enter shared lobby'),()=>leave(true));
    stella.note(panel);
    host.relay?.banner(panel,'F',close);
    if(fail)btn(menu,t('重新载入','Retry'),()=>{fail=false;load();close();});
    const r=owned();
    if(r){
      const a=story.answers[+r[1]];
      make('h2',panel,t('纪念卡 · 画框之外',F.main+' · Keepsake'));
      make('small',panel,r[2]+'   ·   '+t(a[0],a[1]));make('p',panel,trans(story.reply[+r[1]][2]));
      make('small',panel,skyLabel());
      btn(menu,s.starry93?t('恢复原光影','Restore lighting'):t('开启星月夜','Turn on Starry Night'),()=>{change(!s.starry93);album();});
      if(unsaved)make('small',panel,t('更改尚未保存','Changes not yet saved'));
    }else if(!west&&z>=70){
      make('p',panel,t('终画右侧是守夜的画家 '+F.keeper+'。靠近后面向他，按 ','Approach '+F.keeper+', the painter to the right of the last painting, and press ')+s.prefs.bind+t(' 交谈。',' to talk.'));
    }
    const seen=catalogue?.filter(p=>viewed(p.id))||[];
    const westRows=catalogue?.filter(p=>p.side==='W')||[];
    if(westRows.length){
      const count=westRows.filter(p=>viewed(p.id)).length;
      make('h2',panel,t('西翼  ·  十六扇窗','West wing  ·  Sixteen Windows')+'　'+count+' / 16');
      make('small',panel,t('点选作品可直接前往展位。站在画前，按 '+s.prefs.bind+' 端详。','Select a work to visit its wall. Press '+s.prefs.bind+' to inspect it.'));
      const wall=make('div',panel,'','wing108');
      for(const row of westRows){
        const [u,v]=westPoint(row.id);
        const item=btn(wall,row.id+'  '+t(row.zh,row.en)+(viewed(row.id)?'  ✓':''),()=>visit(u,v<67.5?v+1.72:v-1.72,v<67.5?Math.PI:0));
        item.setAttribute('data-work',row.id);
        make('small',item,t(row.author,row.artist)+' · '+row.year);
      }
    }
    if(seen.length)make('p',panel,t('私人手记','Private notes')+'  '+seen.length+' / 35'+(seen.filter(p=>p.side!=='W'&&p.id!=='END').length===18?'   ✧ 15F':''));
    const list=make('footer',panel);
    for(const p of seen)btn(list,t(p.zh,p.en),()=>inspect(p,true));
  }
  function inspect(p,fromAlbum=false){
    const id='gallery94/'+p.id;
    const heading=()=>p.id+'    '+t(p.zh+'   /   '+p.en,p.en);
    const title=open('art',heading());
    const key=revision,stage=make('div',panel,'','stage'),im=make('img',stage);
    let error,refreshTrace;
    function unavailable(){
      if(revision===key){error=make('p',stage);refreshArt();}
    }
    art('gallery94/'+p.file).then(r=>{if(!r.ok)throw Error();return r.blob();}).then(blob=>{
      if(revision!==key)return;
      const url=URL.createObjectURL(blob);
      im.onerror=()=>{URL.revokeObjectURL(url);unavailable();};
      im.onload=()=>{
        URL.revokeObjectURL(url);
        if(revision!==key||fromAlbum||!active())return;
        if(!viewed(p.id)&&reserveAward(494)){host.j.progress.push(id);saveProgress();}
        refreshTrace=stella.trace(p.id);
      };
      im.src=url;
    }).catch(unavailable);
    const credit=make('small',panel),hint=make('p',panel);
    let scale=1,x=0,y=0,drag;
    viewer=(ds,dx=0,dy=0)=>{
      scale=Math.min(6,Math.max(1,scale+ds));
      const lim=(n,v)=>Math.min(n*(scale-1)*.5,Math.max(-n*(scale-1)*.5,v));
      x=lim(im.width,x+dx);y=lim(im.height,y+dy);im.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    };
    stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
    stage.onpointermove=e=>{if(drag){viewer(0,e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY];}};
    stage.onlostpointercapture=()=>drag=null;
    stage.onwheel=e=>{e.preventDefault();viewer(-Math.sign(e.deltaY)*.4);};
    const foot=make('footer',panel);
    const less=btn(foot,'−',()=>viewer(-.5)),more=btn(foot,'＋',()=>viewer(.5));
    const reset=btn(foot,'',()=>viewer(-10)),back=btn(foot,'',fromAlbum?album:close);
    const language=localeButton(foot);
    // Language changes must not reload the image, reset a zoom, or advance a clue.
    refreshArt=()=>{
      title.textContent=heading();panel.setAttribute('aria-label',title.textContent);
      if(language)language.textContent=t('English','ZH');
      im.alt=t(p.zh,p.en);
      credit.textContent=t(p.author+'   /   '+p.artist,p.artist)+'   ·   '+p.year+'   ·   '+p.museum+(p.id==='END'?t('  ·  放大展示','  ·  Enlarged'):'');
      hint.textContent=t(p.hint,p.hintEn);
      less.setAttribute('aria-label',t('缩小','Zoom out'));more.setAttribute('aria-label',t('放大','Zoom in'));
      reset.textContent=t('复位','Reset');back.textContent=t('返回','Back');
      if(error)error.textContent=t('加载失败，请关闭重试','Artwork unavailable. Close and retry.');
      refreshTrace?.();
    };
    refreshArt();
  }
  // Page turns belong to the player. Only the light animation has a clock.
  let page=0,journalFull=false,intro=story.first;
  function control(parent,id,text,fn,primary=false){
    const b=btn(parent,text,fn,primary?'primary':'');
    b.setAttribute('data-painter',id);return b;
  }
  const trans=row=>t(row[0],row[1]);
  function speak(){
    first=!owned();intro=first?story.first:story.returning;
    page=0;journalFull=false;
    open('talk',painterName());
    paint();
  }
  function turn(to){
    const length=(mode==='talk'?intro:story.reply[selection]).length;
    if(!Number.isInteger(to)||to<0||to>=length||to===page)return;
    page=to;paint();
  }
  function question(){return mode==='talk'&&page===intro.length-1;}
  function paint(){
    const reply=mode==='reveal',text=reply?story.reply[selection]:intro;
    const row=owned(),asked=question();
    panel.replaceChildren();panel.scrollTop=0;
    panel.setAttribute('data-scene',reply?'reply':asked?'question':'story');
    const head=make('div',panel,'','byline');
    panel.setAttribute('aria-label',painterName());
    make('h2',head,painterName());
    make('small',head,(reply?t('回声','Reply'):first?t('初遇','First visit'):t('重逢','Reunion'))+'   '+(page+1)+' / '+text.length);
    localeButton(head);
    if(reply||(!first&&page===0)){
      const choice=reply?selection:Number(row[1]);
      make('small',panel,(reply?t('你说　','You said  '):t('第一次的回答　','Your first answer  '))+trans(story.answers[choice]),'memory');
    }
    const paragraph=make('p',panel,trans(text[page]),'lines');
    paragraph.setAttribute('aria-live','polite');
    if(asked){
      const choices=make('div',panel,'','choices');
      story.answers.forEach((a,i)=>control(choices,'reply'+(i+1),(i+1)+'   '+trans(a),()=>choose(i)));
    }
    if(reply){
      const badge=make('div',panel,'','badge');
      make('strong',badge,first?t('已解锁 · 星月夜','Starry Night unlocked'):t('星月夜','Starry Night'));
      make('small',badge,skyLabel());
      control(badge,'toggle',s.starry93?t('恢复原光影','Restore lighting'):t('开启星月夜','Turn on'),()=>change(!s.starry93));
      if(page===text.length-1)make('small',panel,t('回头看看。','Look back.'),'last');
      if(skyFailed)make('p',panel,t('夜空暂未载入。解锁已保留，可以再试一次。','The sky could not load. Your unlock remains available. Try turning it on again.'),'warning');
    }
    if(journalFull)make('p',panel,t('手记已满，暂时无法记录回答。请整理手记后重试。','The journal is full. Free up space and try again.'),'warning');
    if(unsaved){
      const retry=make('div',panel,'','badge warning');
      make('small',retry,t('当前进度仅本次有效。请检查浏览器存储后重试。','This progress is only available in this session. Check browser storage and retry.'));
      control(retry,'retry',t('重试保存','Retry save'),()=>{saveProgress();paint();});
    }
    if(!reply&&page===0&&host.relay)
      control(panel,'relay',host.relay.label('F'),()=>{close();host.relay.talk('F');});
    const footer=make('footer',panel);
    if(page>0)control(footer,'prev',t('上一页','Back'),()=>turn(page-1));
    if(!reply){
      control(footer,'later',t('稍后再来','Later'),close);
      if(!asked)control(footer,'answers',t('直接回答','Go to choices'),()=>turn(intro.length-1));
    }else{
      control(footer,'finish',t('回到画廊','Back to gallery'),finish);
      control(footer,'exit',t('回到校园','Return to campus'),exit);
    }
    if(page<text.length-1)control(footer,'next',s.prefs.bind+'  ·  '+t('继续','Next'),()=>turn(page+1),true);
    panel.focus({preventScroll:true});
  }
  function choose(i){
    if(!question()||!Number.isInteger(i)||i<0||i>2)return;
    selection=i;time=0;first=!owned();
    if(first){
      if(!reserveAward()){
        journalFull=true;
        paint();return;
      }
      const d=new Date();
      const date=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
      host.j.progress.push('gallery94/'+i+'/'+date+'/1');
      change(true);
    }
    page=0;journalFull=false;
    open('reveal',painterName());
    if(host.j.quiet||matchMedia('(prefers-reduced-motion: reduce)').matches)time=6;
    paint();
  }
  function finish(){
    if(mode!=='reveal')return;
    close();
    host.toast(unsaved?t('本次解锁尚未保存。','Progress has not been saved.'):t('星月夜 · ','Starry Night · ')+skyLabel());
  }
  function find(x,z,yaw){
    let winner=null,score=.51;
    const point=(a,b,r,value)=>{
      const dx=a-x,dz=b-z,d=Math.hypot(dx,dz);
      if(d>r)return;
      const dot=(dz*Math.cos(yaw)-dx*Math.sin(yaw))/Math.max(.01,d);
      if(dot>score){score=dot;winner=value;}
    };
    for(const p of catalogue||[]){
      if(p.side==='W'){
        if(x< -6)point(...westPoint(p.id),2.6,p);
        continue;
      }
      if(Math.abs(z-p.s)>3)continue;
      point(p.side==='L'?-3.49:p.side==='R'?3.49:0,p.s,p.id==='END'?3.15:2.26,p);
    }
    if(x< -6){
      point(...westPoint('stella'),2.6,'stella');
      point(...westPoint('empty'),3.4,'empty');
    }
    point(3.65,81.8,2.45,'talk');point(-4.6,44,2.5,'book');point(0,0,2.5,'exit');
    return winner;
  }
  function interact(){
    if(mode)return;
    if(focus==='stella'){stella.begin();return;}
    if(focus==='empty'){stella.frame();return;}
    if(focus==='talk')speak();else if(focus==='book')album();else if(focus==='exit')exit();else if(focus)inspect(focus);
  }
  function handle(k){
    if(!active())return false;
    if(k==='interact'){
      focus=find(...position(),host.steering.orbit.yaw);
      if(!focus&&!inAnnex(...position())&&position()[1]>=70)host.toast(t('朝向终画右侧的画家 '+F.keeper+'，再走近一点。','Face '+F.keeper+' to the right of the canvas and move closer.'));
      interact();return true;
    }
    if(k==='map'){if(!mode)album();return true;}
    return ['lookouts','reset','scene','pond'].includes(k);
  }
  function key(e){
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.keyCode===229)return false;
    if(!mode)return false;
    if(e.code==='Tab')return false;
    if(e.target?.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return !!e.repeat;
    if(e.code==='Escape'||mode==='map'&&e.code==='KeyM'){if(!e.repeat)mode==='reveal'?finish():close();}
    else if(mode==='stella')stella.key(e);
    else if(mode==='talk'||mode==='reveal'){
      if(e.repeat)return true;
      if(mode==='reveal'&&e.code==='KeyX'&&(s.prefs.bind==='X'?e.shiftKey:!e.shiftKey)){
        change(!s.starry93);return true;
      }
      if(e.shiftKey)return true;
      if(question()&&/^(Digit|Numpad)[123]$/.test(e.code))choose(Number(e.code.slice(-1))-1);
      else if(e.code==='ArrowLeft')turn(page-1);
      else if(e.code==='End'&&mode==='talk')turn(intro.length-1);
      else if(['ArrowRight','Space','Enter','Key'+s.prefs.bind].includes(e.code))turn(page+1);
    }
    else if(viewer){
      const delta={ArrowRight:[0,-35,0],ArrowLeft:[0,35,0],ArrowUp:[0,0,35],ArrowDown:[0,0,-35],Equal:[.5],Minus:[-.5],Digit0:[-10]}[e.code];
      if(delta)viewer(...delta);
    }
    return true;
  }
  function frame(dt,visible){
    if(!active()&&mode)close();
    if(mode==='reveal'&&!document.hidden&&time<6)time=Math.min(6,time+dt);
    const hall=active();
    if(!hall&&!touch.matches){if(!root.hidden)root.hidden=true;return;}
    const show=hall||!!owned();
    const hide=!show||!visible&&!mode;if(root.hidden!==hide)root.hidden=hide;
    if(hide)return;
    if(root.lang!==host.j.lang){
      root.lang=host.j.lang;
      nav.setAttribute('aria-label',t('画廊导览',F.hall));
      if(mode==='map')album();
      else if(mode==='stella')stella.refresh();
      else if(mode==='talk'||mode==='reveal')paint();
      else if(mode==='art')refreshArt();
    }
    if(hall)load();
    const [x,z]=position();
    const west=hall&&inAnnex(x,z);
    const id=[hall,!!owned(),s.starry93,host.j.lang,z>=70,mode,fail,west].join('/');
    if(lastNav!==id){
      nav.replaceChildren();lastNav=id;
      if(hall)btn(nav,west?t('西翼 · 展册','West · Map'):t('15F · 展册','15F · Map'),album);
      if(owned())btn(nav,s.starry93?t('原光影','Restore'):t('星月夜','Starry Night'),toggle);
      if(hall&&(west||z>=70||fail))btn(nav,t('回到校园','Campus'),exit);
    }
    if(nav.hidden!==!!mode)nav.hidden=!!mode;
    if(reticle.hidden!==(!!mode||!hall))reticle.hidden=!!mode||!hall;
    let pointVisible=false;
    if(hall&&!mode){
      focus=find(x,z,host.steering.orbit.yaw);
      if(focus){
        const label=s.prefs.bind+'  ·  '+(
          focus==='stella'?t('与 '+F.guest+' 交谈','Talk to '+F.guest):
          focus==='empty'?(state.stellaLit?t('对岸',F.prize):t('查看空画框','Look inside the empty frame')):
          focus==='talk'?t('和画家 '+F.keeper+' 说话','Talk to '+F.keeper+', the painter'):
          focus==='book'?t('翻开展册','Open album'):
          focus==='exit'?t('回到校园','Return to campus'):
          t('端详  ','Inspect  ')+t(focus.zh,focus.en));
        if(label!==nearText)target.textContent=nearText=label;
        pointVisible=true;
      }
    }
    if(target.hidden===pointVisible)target.hidden=!pointVisible;
  }
  return state;
}
