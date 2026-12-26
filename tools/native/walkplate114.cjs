// Produce an offline route atlas from the exact Web stand mask, without a
// renderer, network, geolocation or paths through unwalkable corners.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),pack=path.join(root,'dku-online/native/pack');
const data=JSON.parse(fs.readFileSync(path.join(pack,'campus.json')));
const mask=fs.readFileSync(path.join(pack,'campus.stand'));
const {w,h}=data.scenes.campus,N=w*h;
const [u,v,ex,ez]=data.anchor,k=data.meterScale;
const standing=new Uint8Array(N);
for(let i=0;i<N;i++)standing[i]=(mask[i>>3]>>(i&7))&1;
const xx=i=>i%w,yy=i=>Math.floor(i/w);
// Flood from the actual south spawn first. Some map landmarks lie inside a
// fenced area; use the closest connected public-side tile and expose the gap.
const connected=new Uint8Array(N);
{
 const pending=new Int32Array(N),seed=Math.round(data.spawn.x)+Math.round(data.spawn.y)*w;
 assert(standing[seed]);let a=0,b=1;connected[seed]=1;pending[0]=seed;
 function put(i){if(standing[i]&&!connected[i]){connected[i]=1;pending[b++]=i;}}
 while(a<b){
  const i=pending[a++],x=i%w;
  if(x)put(i-1);if(x<w-1)put(i+1);put(i-w);put(i+w);
 }
}
function nearest(x,y){
  let d=Infinity,goal;
  for(let a=Math.round(x)-100;a<=x+100;a++)for(let b=Math.round(y)-100;b<=y+100;b++){
    const n=a+w*b,r=(a-x)**2+(b-y)**2;
    if(a>=0&&b>=0&&a<w&&b<h&&connected[n]&&r<d){goal=n;d=r;}
  }
  if(!Number.isFinite(d))throw Error('No campus path at '+x+','+y);
  return goal;
}
// Four-way flood, followed by exact supercover line simplification. All
// intermediate centres and both side cells at a diagonal corner must be clear.
function visible(i,j){
  const dx=Math.abs(xx(i)-xx(j)),dy=Math.abs(yy(i)-yy(j));
  const sx=Math.sign(xx(j)-xx(i)),sy=Math.sign(yy(j)-yy(i))*w;
  let nx=1,ny=1;
  while(i!==j){
    const d=nx*dy-ny*dx;
    if(!d&&(!standing[i+sx]||!standing[i+sy]))return false;
    if(d>=0){i+=sy;ny+=2;}
    if(d<=0){i+=sx;nx+=2;}
    if(!standing[i])return false;
  }
  return true;
}
const project=i=>[Math.round(850+2*((xx(i)-u)/k+ex)),Math.round(560+2*((yy(i)-v)/k+ez))];
const xyNames={
 'academic-building':'学术楼 AB','administration-building':'行政楼','community-center-e':'社区中心东侧 CCTE','community-center-w':'社区中心西侧 CCTW',
 'conference-center':'会议中心','duke-kunshan-observatory':'天文台','duke-kunshan-square':'昆杜广场','employee-center-courtyard':'员工中心庭院',
 'faculty-residence-quad':'教师公寓庭院','food-pickup-locker':'北侧宿舍外卖柜','graduate-student-center':'研究生中心','innovation-building':'创新楼 IB',
 'library':'图书馆 LIB','north-gate':'北门','outdoor-basketball-court':'室外篮球场','residence-hall':'学生公寓','service-building':'服务楼',
 'soccer-field':'足球场','south-gate':'南门','sports-complex':'体育馆 SC','tennis-courts':'网球场',
 'undergraduate-student-residence-courtyard':'本科生宿舍庭院','visitor-center':'访客中心','water-pavilion':'湖心亭','west-gate':'西门',
 'whu-duke-research-institute':'武大杜克研究院','west-pickup':'西门外卖柜','north-stop':'本科生宿舍站','stair-north':'网球场玻璃梯亭',
 'pitch-ramp':'球场东侧坡道','east-pickup':'员工中心外卖柜','east-stop':'员工中心站','south-stop':'南门站','res-stop':'学生公寓站',
 'north-park':'北环停车区','ib-bend':'创新楼南侧','brook-walk':'西溪步道','sw-turn':'西南弯道','service-turn':'服务楼弯道','east-corner':'东南弯道'
};
const pts=[],aliases={},nodes=[],paths={},fronts={};
const lexicon=JSON.parse(fs.readFileSync(path.join(root,'shared/language/targets.json')));
function add(id,title,english,x,y,group){
 const s=nearest(x,y),[a,b]=project(s);
 assert(a>=0&&a<1700&&b>=0&&b<1120,id);
 const gap=Math.round(Math.hypot(xx(s)-x,yy(s)-y)/k);
 if(gap>1)console.log('Using nearest connected stop',id,gap,'m');
 let code=nodes.indexOf(s);if(code===-1){code=nodes.length;nodes.push(s);}
 pts.push([id,title,english,a,b,group,code,gap]);
}
for(const [name,zh] of Object.entries(xyNames)){
 const t=data.targets['place:'+name];
 add(t.id,zh,t.title,t.x,t.y,0);
}
for(const t of Object.values(data.targets)){
 if(t.kind==='CLUB'&&t.scene==='campus'&&t.directory&&t.id.startsWith('club:')){
   const [cn,en]=lexicon[t.id].title;
   assert(/[\u4e00-\u9fff]/.test(cn)&&!/[\u4e00-\u9fff]/.test(en));
   add(t.id,cn,en,t.x,t.y,1);
 }
}
// Finder's bridges are individual destinations, not detached illustrations.
for(const [id,zh,en] of [
 ['point:lake','湖边观察点','Lakeside viewpoint'],['point:tower','地标塔观察点','Landmark tower viewpoint'],
 ['path:willow-bridge','西溪木桥','West creek footbridge'],['path:willow-walk','柳岸栈道','Willow boardwalk'],
 ['path:teahouse','湖心亭东桥','Pavilion east bridge'],['path:ib-rail','水廊栏杆','Waterside rail']
]){
 const t=data.targets[id];assert(t.scene==='campus');
 add(id,zh,en,t.x,t.y,0);
}
// Follow the same courtyard order and front doors as installResidences.
// Names refer to the game. Retired doors resolve to the replacement.
const halls=['银杏邮局','深海水族馆','时光电影院','颠倒钟楼','午夜食堂','世界艺术长廊','霓虹游戏厅','云端车站'];
const names=['Amberleaf Post','Tideglass Aquarium','Afterimage Cinema','Meridian Tower','Last Light Kitchen','Nocturne Gallery','Neon Switch Arcade','Cloudline Station'];
for(const d of data.doors){
 if(!d.active){
  assert(data.doors.some(v=>v.id===d.replacement&&v.active));
  aliases[d.id]=d.replacement;continue;
 }
 const m=/^door:undergraduate-student-residence-courtyard-(i|ii|iii|iv)-(north|south|east|west)-/.exec(d.id);
 let [zh,en]=lexicon[d.id].title;
 if(m){
  const n=2*['i','ii','iii','iv'].indexOf(m[1])+(['north','west'].includes(m[2])?1:0);
  const letter='ABCDEFGH'[n],front=['north','south'].includes(m[2]);
  if(front)fronts[letter]=d.id;
  zh='15'+letter+' '+halls[n]+(front?' · 正门':' · 侧门');
  en='15'+letter+' '+names[n]+(front?' · Main':' · Side');
 }
 add(d.id,zh,en,d.outside.x,d.outside.y,2);
}
assert.equal(Object.keys(fronts).length,8);
for(const t of Object.values(data.targets))if(t.id.startsWith('study:lib-'))aliases[t.id]='place:library';
const q=new Int32Array(N),par=new Int32Array(N);
let tests=0;
for(let origin=0;origin<nodes.length;origin++){
  const start=nodes[origin];
  par.fill(-1);q[0]=start;par[start]=start;let head=0,end=1;
  function visit(n,i){if(standing[n]&&par[n]===-1){par[n]=i;q[end++]=n;}}
  while(head<end){
    const i=q[head++],x=i%w;
    if(x>0)visit(i-1,i);
    if(x<w-1)visit(i+1,i);
    visit(i-w,i);visit(i+w,i);
  }
  for(let dest=origin+1;dest<nodes.length;dest++){
    const stop=nodes[dest];
    if(par[stop]===-1)throw Error('Unreachable '+pts[origin][0]+' to '+pts[dest][0]);
    const raw=[stop];
    while(raw.at(-1)!==start)raw.push(par[raw.at(-1)]);
    raw.reverse();
    const out=[start];let length=0;
    for(let a=0;a<raw.length-1;){
      let b=a+1;
      // Use a bounded set of look-ahead probes, then refine the last gap.
      while(b+12<raw.length&&visible(raw[a],raw[b+12]))b+=12;
      while(b+1<raw.length&&visible(raw[a],raw[b+1]))b++;
      assert(visible(raw[a],raw[b]));tests++;
      length+=Math.hypot(xx(raw[a])-xx(raw[b]),yy(raw[a])-yy(raw[b]));
      out.push(raw[b]);a=b;
    }
    paths[origin+'-'+dest]=[Math.round(length/k),...out.flatMap(project)];
  }
}
// Reproduce a text-only directory for search without eagerly parsing routes.
const labels=pts.filter(p=>p[5]!==1).map(p=>p.slice(0,3));
const index=path.resolve(process.argv[3]||path.join(root,'build/native/places114.js'));
fs.mkdirSync(path.dirname(index),{recursive:true});
fs.writeFileSync(index,'window.DKUPlaces114='+JSON.stringify(labels).replaceAll('<','\\u003c').replaceAll('],[','],\n[')+';\n');
const target=path.resolve(process.argv[2]||path.join(root,'build/native/map-data114.js'));
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.writeFileSync(target,'window.DKUAtlas114='+JSON.stringify({pts,paths,aliases,fronts}).replaceAll('],"','],\n"').replaceAll('<','\\u003c')+';\n');
console.log('PASS',pts.length,'places incl',pts.filter(p=>p[5]===1).length,'clubs and',pts.filter(p=>p[5]===2).length,'entrances,',Object.keys(paths).length,'path pairs,',tests,'fully checked walking segments,',fs.statSync(target).size,'bytes.');
