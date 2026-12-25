import fs from 'node:fs';
import {createNpcAuthoring} from '../../dku-online/src/native/npc-director/src/authoring.mjs';
import {buildingInfo} from '../../dku-online/src/native/npc-director/src/campus-lines.mjs';
import {buildings} from '../../dku-online/src/native/npc-director/integration/buildings.mjs';
import {normalizeMovement,normalizeConversations} from '../../dku-online/src/native/npc-director/src/director.mjs';
const dir=process.argv[2],out=process.argv[3],data=JSON.parse(fs.readFileSync(dir+'/campus.json')),grid=fs.readFileSync(dir+'/campus.stand');
const [u,v,e,s]=data.anchor,k=data.meterScale,w=data.scenes.campus.w,h=data.scenes.campus.h;
const world=([x,y])=>[(x-u)/k+e,0,(y-v)/k+s];
const d=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
function bit(x,y){if(x<0||y<0||x>w-1||y>h-1||x>data.bounds[0]||y>data.bounds[1])return false;const p=Math.round(y)*w+Math.round(x);return !!(grid[p>>3]&(1<<(p&7)));}
function clear(x,y){const r=k*.33;return [[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>bit(x+a,y+b));}
function segment(a,b){const n=Math.max(1,Math.ceil(d(a,b)/(.1*k)));for(let i=0;i<=n;i++){const f=i/n;if(!clear(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f))return false;}return true;}
const anchors=[
 ...data.doors.filter(x=>x.active!==false).map(x=>[x.trigger.x,x.trigger.y,3.3]),
 ...Object.values(data.targets).filter(t=>t.scene==='campus'&&['NPC','CAT','SEAT','FACILITY','POINT'].includes(t.kind)).map(t=>[t.x,t.y,2.7]),
 ...Object.values(data.moments||{}).filter(t=>t.scene==='campus').map(t=>[t.x,t.y,2.3]),
 ...(data.commons55?.clubs||[]).map(t=>[t.x,t.y,3.7])
].filter(a=>a.every(Number.isFinite));
const rooms=['academic-building','library','innovation-building','sports-complex','south-gate'];
const baseLooks=[
 ['cozy-knitwear','Mei','小梅'],['hoodie-and-jeans','Rui','小睿'],['cardigan-and-tote','Lin','小林'],['sweater-and-wide-leg-pants','Yun','小云'],
 ['gpt-6-2-astra','Qiao','小乔'],['varsity-jacket','Jun','小俊'],['denim-jacket','Sam','小山'],['rain-shell-and-backpack','Ren','小任'],
 ['oversized-tee-and-cargos','Ning','小宁'],['vintage-denim','Tao','小陶'],['layered-techwear','Xiao','小晓'],['cozy-knitwear','Luo','小罗']
];
const pair=(en,zh)=>({en,zh}), choice=(en,zh,next)=>({label:pair(en,zh),next});
const back=choice('Back to the first question','返回','hello'),leave=choice('Thanks, see you!','谢谢，回头见！',null);
const made=[];
for(const [i,b] of buildings.entries()){
 const {x,y}=data.targets[b.id]??{};if(!Number.isFinite(x+y))throw Error(b.id+' has no map target');
 const slug=b.id.slice(6),isGate=slug==='south-gate';
 const origin=isGate?[data.spawn.x,data.spawn.y]:[x,y];
 const options=[];
 for(const meters of [2.9,3.8,5.1,6.8,8.9,11.5,14.5,19])for(let t=0;t<32;t++){
  const a=(t/32)*2*Math.PI;const p=[origin[0]+k*meters*Math.sin(a),origin[1]-k*meters*Math.cos(a)];
  if(!clear(...p)||anchors.some(([ax,ay,r])=>d(p,[ax,ay])<k*r))continue;
  if(clear(...origin)&&!segment(origin,p))continue;
  options.push(p);
 }
 if(!options.length)throw Error('No walkable placement at '+b.id);
 let p=options[0],movement={mode:'stay',home:world(p)};
 if(!isGate&&i%3!==0){
  for(const candidate of options){
   const r=1.65*k, ring=Array.from({length:16},(_,j)=>{const a=j/16*2*Math.PI;return [candidate[0]+r*Math.cos(a),candidate[1]+r*Math.sin(a)];});
   if(ring.some(q=>!segment(candidate,q)||anchors.some(([x,y,R])=>d(q,[x,y])<k*(R-.7))))continue;
   if(i%3===1&&(!segment(ring[1],ring[5])||!segment(ring[5],ring[9])))continue;
   p=candidate;movement=i%3===1?{mode:'roam',home:world(p),waypoints:[world(ring[1]),world(ring[5]),world(ring[9])],pause:1.2,speed:.95,loop:true}:{mode:'wander',home:world(p),radius:1.6,pause:1.4,speed:.85};
   break;
  }
 }
 anchors.push([p[0],p[1],3.4]);
 const [cast,en,zh]=isGate?baseLooks[0]:baseLooks[(i+2)%baseLooks.length], info=buildingInfo[slug]||['You can find this stop on your campus map.','可以在校园地图上找到这个地点。'];
 const note=isGate?pair('If you’re new here, pick a nearby stop from the map. You can turn on a walking route without moving your character automatically.','刚来校园的话，可以在地图上选一个附近的地点。标记路线不会自动移动角色。'):pair('If you’re meeting someone, share a specific meeting spot. The building marker won’t tell them which room you’re in.','和别人见面时，最好发一个具体集合点。楼栋标记不会显示你在哪个房间。');
 const nodes=[
  {id:'hello',say:pair(isGate?'Hey! First time here? I can help you find your way.':'Hey! Looking for something around '+b.en+'?',isGate?'你好！第一次来吗？我可以帮你认认路。':'你好！想了解'+b.zh+'附近吗？'),hint:pair('Need a hand?','需要帮忙吗？'),gesture:'greet',choices:[choice('What’s here?','这里有什么？','about'),choice('Show me the way','怎么走？','route'),choice('Any tips?','有小提示吗？','tip'),leave]},
  {id:'about',say:pair(...info),hint:pair('Good to know','这里有个小提示'),gesture:'info',choices:[back,choice('Show me the way','怎么走？','route')]},
  {id:'route',say:pair('I can mark '+b.en+' on your map. Follow the route from where you are.','可以在地图上标出'+b.zh+'，从你现在的位置跟着路线走就行。'),hint:pair('Open your map','看看地图'),gesture:'guide',choices:[back,leave]},
  {id:'tip',say:note,hint:pair('Quick tip','小提醒'),gesture:'reminder',choices:[back,leave]}
 ];
 const id='guide-'+slug;
 made.push({id,place:b.id,scene:'campus',cast,name:pair(en,zh),role:pair(isGate?'Welcome guide':'Campus guide',isGate?'迎新向导':'校园向导'),movement:normalizeMovement(movement),conversations:normalizeConversations([{id:'campus-help',title:pair('Ask about this stop','聊聊这个地点'),start:'hello',nodes}]),lines:[]});
}
const cards=JSON.parse(fs.readFileSync('shared/campus/npc/characters.json','utf8'));
const cast=JSON.parse(fs.readFileSync('asset-packs/43 character and animation pack/cast.json','utf8'));
const editor=createNpcAuthoring({buildings,cast,defaults:made,validateNpc(n){
 for(const {destination:p} of n.profile?.schedule??[]){
  if(!p||p==='home')continue;
  const area=Object.hasOwn(data.scenes,p.scene)&&data.scenes[p.scene];
  if(!area||p.x<0||p.x>=area.w||p.y<0||p.y>=area.h)throw Error(n.id+' invalid scene or position');
  const bits=fs.readFileSync(dir+'/'+p.scene+'.stand'),i=Math.round(p.y)*area.w+Math.round(p.x);
  if(!(bits[i>>3] & (1<<(i&7))))throw Error(n.id+' schedule crosses a blocked destination');
 }
}});
editor.import(cards);
const roster=new Map(made.map(n=>[n.id,n]));
for(const n of editor.export().npcs)roster.set(n.id,n);
fs.writeFileSync(out,JSON.stringify({version:2,npcs:[...roster.values()]},null,2)+'\n');
console.log(made.length+' walk-mask-checked NPC homes:',Object.fromEntries(['stay','roam','wander'].map(m=>[m,made.filter(n=>n.movement.mode===m).length])));
