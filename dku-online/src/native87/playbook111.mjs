import {bindSpiral122,readSpiral122} from './spiral122.mjs';
import {boundsFor} from './nets111.mjs';

import {poolBounds} from './natatorium111.mjs';
import {gymBounds} from './gym111.mjs';
export const sports='sports-complex';
export const venue=['综合体育馆','DKU Sports Complex'];
// Solo court space is rotated 180° from the campus. X points west and Z north. The spot is where a visitor stands, the
// anchor is the object to approach. All three exits use actual campus doors.
export const stations=[
 {id:'volley',label:['潮汐主场 · 排球','Tide Court · Volleyball'],name:'Ivy Park',role:['二传手','Setter'],game:['六球挑战','Six Up'],max:600,
  at:[17.15,37.55],spot:[18.1,39.58,-.065],color:0x117d86,
  script:[
   ['我们每次合练都从一颗坏球开始。上学期第一场，开局我把球发到了记录台。','We start every practice with a bad serve. First match last term, I sent mine straight to the scorer’s table.'],
   ['我在底线站了很久。隔壁场的 Miles 把球滚回来，说还有五个。','I stood on that line for a long time. Miles rolled the ball back from the next court and said I had five left.'],
   ['所以我给你六个球。先选落点，抛球，再在最高点附近击球。打完一轮，把计分板上的第一格留给自己。','You get six, too. Pick a landing zone, toss, then hit near the top of the arc. Finish the set and one panel on that board is yours.']],
  reply:['发丢的那颗，我后来在球上签了名。去找 Miles，他会解释那排歪歪扭扭的字。','I signed the ball I missed with. Ask Miles about the crooked handwriting.']},
 {id:'hoops',label:['东翼 · 主篮球场','East Arena · Basketball'],name:'Miles Shaw',role:['控球后卫','Point guard'],game:['擦板入筐','Off the Glass'],max:300,
  at:[68.7,34.85],spot:[69.4,37.15,-.148],color:0x154ca3,
  script:[
   ['Ivy 的排球第一次飞过来时，我正蹲在篮架后面换鞋带。球停在脚边，上面写着“归还”。','I was behind the hoop fixing a lace when Ivy’s volleyball rolled against my foot. Someone had written “Return” on it.'],
   ['我顺手加了四个字，“到手里”。球偏偏是圆的，写到最后一个字都快绕到背面去了。','I added “to a person.” Ever tried writing on a ball? By the last letter I was practically on the other side.'],
   ['今天借你这块场地。看好每一球的出手区，连续投三次。打完记得去西翼问问 Nora，她把球还给了谁。','Take the floor. Watch the release zone and take three shots. Then ask Nora in the west wing who got that ball.']],
  reply:['我以为这句话够清楚了。Nora 说，你还得知道收球的人站在哪儿。','I thought that note was clear enough. Nora pointed out you still have to know where the other person is standing.']},
 {id:'flight',level:4,label:['西翼 · 羽毛球场','West Hall · Badminton'],name:'Nora Wells',role:['双打队员','Doubles player'],game:['回到中场','Back to Base'],max:400,
  at:[158.1,34.55],spot:[157.55,36.72,.224],color:0xbe5824,
  script:[
   ['下雨那天，三支队伍都挤进了体育馆。我们把西边第三片场地让给了没带搭档的人。','The rain pushed three teams indoors. We gave the third court to people who came without a partner.'],
   ['一个刚进校的同学抱着那颗排球，沿着边线走了两趟。我问她找谁，她说她想打球，又不知道找谁。','A first-year walked the sideline twice with that volleyball. I asked who she was looking for. She said she wanted to play but didn’t know anyone.'],
   ['我把另一支拍子递给她。现在换你来。记住我的四个落点，按顺序把脚步跑对。','I handed her my spare racket. Your turn. Watch the four landings and retrace them in order.']],
  reply:['她后来成了我的双打搭档。今晚第三片场也空着，给下一个一个人来的人。','She became my doubles partner. Court three is free again tonight for the next person who comes alone.']},
 {id:'desk',label:['场馆服务台','Reception'],at:[203.3,11.45],spot:[203.3,14.82,0]},
 {id:'kit',label:['器材借用区','Equipment desk'],at:[202.1,38.3],spot:[202.1,35.05,Math.PI]},
 {id:'meet',label:['课前集合区','Team meeting point'],at:[9.6,11.45],spot:[9.6,14.84,0]}
];
export const stairs={id:'stairs',label:['中央旋梯','Spiral staircase'],spot:[92.1,37.11,.112]};
export const stops=[
 {id:'main',label:['入口攀岩墙','Climbing atrium'],spot:[98.5,40.35,-.058]},stairs,
 {id:'arc',label:['主篮球馆','Basketball arena'],spot:[73.08,39.6,.64]},
 {id:'pool',label:['八泳道恒温泳池','Eight-lane pool'],spot:[147,27.8,-1.57]},
 {id:'cafe',label:['中庭咖啡区','Atrium café'],spot:[106.5,37.5,-1.57]},
 {id:'changing',label:['泳池更衣廊','Pool changing corridor'],spot:[127,25.6,0]},
 {id:'multi',label:['多功能球场','Multipurpose courts'],spot:[34.7,42,0]},
 ...stations.slice(0,2),
 {id:'table',level:4,label:['乒乓球区','Table tennis'],spot:[48.4,39.14,.315]},
 {id:'squash',level:2,label:['壁球室','Squash courts'],spot:[80.5,22.8,.215]},
 {id:'dance',level:2,label:['舞蹈室','Dance studio'],spot:[117,22.6,0]},
 {id:'dojo',level:2,label:['武道馆','Dojo'],spot:[106,42,0]},
 {id:'yoga',level:2,label:['瑜伽室','Yoga studio'],spot:[125,42,0]},
 {id:'track',level:3,label:['双道室内跑道','Indoor running track'],spot:[94,43,1.57]},
 {id:'rail',level:3,label:['球场上空','Arena overlook'],spot:[63,41.3,.05]},
 {id:'row',level:3,label:['划船训练','Rowing'],spot:[144,21.6,0]},
 {id:'spin',level:3,label:['动感单车','Indoor cycling'],spot:[170,23.4,0]},
 {id:'lift',level:3,label:['力量训练','Free weights'],spot:[145,42.2,0]},
 {id:'stretch',level:3,label:['功能训练区','Functional training'],spot:[170,42,0]},
 {id:'line',level:4,label:['六片羽毛球场','Six badminton courts'],spot:[146.3,39.3,.657]},
 stations[2],...stations.slice(3)
];
export const limits=[null,null,[68,147,4,47],[16,187,4,47],[23,185,5,46],[178,191,28,41]];
export const ninth={id:'seam',spot:[181.5,35.35,-Math.PI/2],label:['触碰铜线','Touch the brass inlay']};
export const inside={id:'ninth',level:5,spot:[179.6,35.35,-Math.PI/2]};
export const balcony=[45.7,81,11.7,39.3];
const staircase=[86,96,25,35];
// The pool service spine, café and two arena dividers share their footprints
// with the instanced mesh. Leave the central east–west crossing unobstructed.
export const groundFit=[
 ...[42,83.7].flatMap(x=>[['divider',x,13,.35,16],['divider',x,37,.35,12]]),
 ...[9,31].flatMap(z=>[
  ['wall',118,z+6,.28,12],['wall',128,z===9?9:43,20,.28],
  ['wall',121.5,z===9?21:31,7,.28],['wall',133.5,z===9?21:31,9,.28],
  ['lockers',127.5,z===9?9.6:42.4,17,.81],
  ['lockers',123,z+6,6,.92],['lockers',132.5,z+6,6,.92]
 ]),
 ['bar',111.7,38.5,1.28,6],['bar',110.6,41.25,1.1,1.8],['bar',110.6,35.75,1.1,1.8],
 ...[39.3,43.7].flatMap(z=>[100.9,105.3].map(x=>['table',x,z,2.05,1.42]))
];
export function footprints(level){
 const nets=boundsFor(level);
 const extras=[null,
  [[51.5,72.5,8.5,14.5],[96.8,111.2,16.2,21.75],...poolBounds,
   ...groundFit.map(([,x,z,w,d])=>[x-w/2,x+w/2,z-d/2,z+d/2]),
   [183.32,183.68,9,43],[138,183.5,8.8,9.2],[138,183.5,42.8,43.2],[137.8,138.2,9,22],[137.8,138.2,31,43]],
  [],[balcony],[],[[187.2,189,33.7,36.9],[180,189,28,29.5],[180,189,39.5,41]]
 ];
 const players=stations.slice(0,3).filter(p=>(p.level||1)===level).map(({at:[x,z]})=>[x-.28,x+.28,z-.22,z+.22]);
 return [...(level<5?[staircase]:[]),...extras[level],...nets,...players,...gymBounds(level)];
}
const mark=/^field111\/(\d{1,3})\/(\d{1,3})\/(\d{1,3})\/([0-7])\/([01])$/;
export function readCard(j){
 const row=j.progress.find(x=>mark.test(x));
 if(row){
  const p=row.match(mark).slice(1).map(Number);
  if(p.slice(0,3).every((v,i)=>v<=stations[i].max&&(!v||(p[3]&(1<<i))))&&(!p[4]||p[3]===7))
   return {records:p.slice(0,3),mask:p[3],letter:p[4]};
 }
 return {records:[0,0,0],mask:0,letter:0};
}
export function writeCard(j,index,score=0){
 const c=readCard(j);
 if(index===3){
  if(c.mask!==7)return false;
  c.letter=1;
 }else{
  if(!Number.isInteger(index)||index<0||index>2||!Number.isInteger(score)||score<0||score>stations[index].max)return false;
  c.mask|=1<<index;c.records[index]=Math.max(score,c.records[index]);
 }
 const record=['field111',...c.records,c.mask,c.letter].join('/');
 const i=j.progress.findIndex(x=>mark.test(x));
 if(i<0&&j.progress.length>=500)return false;
 if(i<0)j.progress.push(record);else j.progress[i]=record;
 return true;
}
// Do not bake the solo obstacles into the shared navigation or server assets.
// A copy of the verified bit mask is used by walking, path checks and camera.
export function installCourt(s){
 const info=s.data.scenes[sports],raw=s.grids[sports],k=s.data.meterScale;
 const {w,h}=info,grids=[raw],layouts=[];
 for(let n=1;n<=5;n++){
  const grid=new Uint8Array(raw),fence=limits[n];
  if(fence){
   const [a,b,c,d]=fence;
   for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    if(x/k>a+.32&&x/k<b-.32&&z/k>c+.32&&z/k<d-.32)continue;
    const i=z*w+x;grid[i>>3]&=~(1<<(i&7));
   }
  }
  for(const [l,r,t,b] of footprints(n))
   for(let z=Math.ceil((t-.36)*k);z<=(b+.36)*k;z++)
    for(let x=Math.ceil((l-.36)*k);x<=(r+.36)*k;x++){
     const i=z*w+x;grid[i>>3]&=~(1<<(i&7));
    }
  grids[n]=grid;layouts[n]={level:n};
 }
 const test=(mask,x,z)=>{
  const a=Math.round(x),b=Math.round(z),i=b*w+a;
  return a>=0&&b>=0&&a<w&&b<h&&!!(mask[i>>3]&(1<<(i&7)));
 };
 // The campus graph and guides always use 1F. The local directory can also
 // preview a route on the current upper floor without changing the scene.
 // Allocate the queue once, only when a guide actually visits this building.
 let parent,queue;
 function guidePath(from,target,floor=1){
  const mask=grids[floor];
  if(!test(mask,from.x,from.y)||!test(mask,target.x,target.y))return null;
  const start=Math.round(from.y)*w+Math.round(from.x),end=Math.round(target.y)*w+Math.round(target.x);
  if(start===end)return [[target.x,target.y]];
  parent??=new Int32Array(w*h);
  queue??=new Int32Array(w*h);
  parent.fill(-1);parent[start]=start;queue[0]=start;
  let tail=1;
  function offer(i,previous){
   if(parent[i]!==-1||!(mask[i>>3]&(1<<(i&7))))return;
   parent[i]=previous;queue[tail++]=i;
  }
  for(let head=0;head<tail&&parent[end]<0;head++){
   const i=queue[head],x=i%w;
   if(x>0)offer(i-1,i);
   if(x<w-1)offer(i+1,i);
   if(i>=w)offer(i-w,i);
   if(i+w<w*h)offer(i+w,i);
  }
  if(parent[end]<0)return null;
  // Keep the ends and each turn. Diagonals across equipment are forbidden.
  const points=[];
  let direction=0;
  for(let i=end;i!==start;i=parent[i]){
   const delta=i-parent[i];
   if(delta!==direction)points.push([i%w,Math.floor(i/w)]);
   direction=delta;
  }
  if(!Number.isInteger(from.x)||!Number.isInteger(from.y))points.push([start%w,Math.floor(start/w)]);
  points.reverse();
  if(!Number.isInteger(target.x)||!Number.isInteger(target.y))points.push([target.x,target.y]);
  return points;
 }
 const floorMark=/^fieldLevel111\/[2-5]$/;
 const saved=v=>v.scene===sports&&Array.isArray(v.progress)?Number(v.progress.find(x=>floorMark.test(x))?.slice(-1))||1:1;
 // Validate imported journals independently of which floor is on screen.
 function valid(v){return !!readSpiral122(v,k)||test(raw,v.x,v.y);}
 function migrate(v){
  if(readSpiral122(v,k))return;
  const grid=grids[saved(v)];
  if(v.scene!==sports||!info.doors.includes(v.last)||!Number.isFinite(v.x+v.y)||!valid(v)||test(grid,v.x,v.y))return;
  let dist=Infinity,xx,zz;
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
   const q=(x-v.x)**2+(z-v.y)**2;
   if(q<dist&&test(grid,x,z)){xx=x;zz=z;dist=q;}
  }
  if(isFinite(dist)){v.x=xx;v.y=zz;}
 }
 let level=1,solo=true;
 // The original game and saves use west-positive court coordinates. The
 // campus has east-positive X, so an entrance changes basis as well as room.
 // Motion reads the source normal before crossing and the destination normal
 // after setting scene. Keep the campus graph and authoritative doors intact.
 const outer=info.doors.map(key=>s.doors[key]);
 const local=outer.map(d=>{
  const opposite=outer.find(p=>p.dx===-d.dx&&p.dy===-d.dy);
  const inside=opposite?.inside||{x:113.5*k,y:4*k,east:113.5,north:-4};
  return {...d,inside:{...inside},
   get dx(){return solo&&s.scene===sports?-d.dx:d.dx;},
   get dy(){return solo&&s.scene===sports?-d.dy:d.dy;}
  };
 });
 function setDoors(){for(const d of solo?local:outer)s.doors[d.id]=d;}
 function changeLevel(n){
  level=n;s.grids[sports]=solo?grids[n]:raw;
 }
 const active=()=>solo&&s.scene===sports;
 const stair=bindSpiral122(s,k,changeLevel,()=>level,active);
 function select(n){stair.reset();changeLevel(n);}
 function restore(j){migrate(j);select(saved(j));stair.restore(j);}
 function stamp(j){
  const n=active()?level:1,i=j.progress.findIndex(x=>floorMark.test(x)||x.startsWith('fieldStair122/'));
  const token=active()&&stair.mark()||(n!==1?'fieldLevel111/'+n:'');
  if(!token){if(i>=0)j.progress.splice(i,1);}
  else if(i>=0)j.progress[i]=token;
  else if(j.progress.length<500)j.progress.push(token);
 }
 function setSolo(on){
  if(on===solo)return;
  solo=on;setDoors();select(1);
  if(on)migrate(s);
 }
 setDoors();select(1);
 return s.field111={raw,get spiral(){return stair.current;},advanceSpiral:stair.advance,spiralBoom:stair.boom,bindSpiral:stair.bind,guideFloor:grids[1],guidePath,active,valid,select,restore,setSolo,stamp,get layout(){return active()?layouts[level]:null;},get level(){return level;}};
}
