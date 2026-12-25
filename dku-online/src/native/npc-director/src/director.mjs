// Portable, data-only NPC scripts. No expressions, code, or external URL actions.
const GESTURES=['greet','guide','info','reminder'];
const key=/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,71}$/;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function checkedId(v,label){if(typeof v!=='string'||!key.test(v))throw Error(label+': use an ID of 1–72 letters, digits, dots, colons, hyphens or underscores.');return v;}
function array(v,max,label,min=0){if(!Array.isArray(v)||v.length<min||v.length>max)throw Error(label+': expected '+min+'–'+max+' entries.');return v;}
function requireUnique(v,label){if(new Set(v.map(x=>x.id)).size!==v.length)throw Error(label+': duplicate IDs.');return v;}
function pair(v,limit,label,required=true){
 if(typeof v==='string')v={en:v};
 if(v!=null&&!record(v))throw Error(label+': expected text or {en, zh}.');
 const out={en:'',zh:''};
 for(const l of ['en','zh']){
  if(v?.[l]==null)continue;
  if(typeof v[l]!=='string'||v[l].length>limit)throw Error(label+': text must be at most '+limit+' characters.');
  out[l]=v[l].trim();
 }
 if(required&&!out.en&&!out.zh)throw Error(label+': enter text in at least one language.');
 return out;
}
export function normalizeConversations(input){
 return requireUnique(array(input,20,'Conversations').map(c=>{
  if(!record(c))throw Error('Invalid conversation.');
  const id=checkedId(c.id,'Conversation ID'),where='Conversation '+id;
  const title=pair(c.title,70,where+' title'),start=checkedId(c.start,where+' start node');
  const nodes=requireUnique(array(c.nodes,80,where+' nodes',1).map(n=>{
   if(!record(n))throw Error(where+': invalid node.');
   const id=checkedId(n.id,where+' node ID'),at=where+' / '+id;
   if(n.gesture!=null&&!GESTURES.includes(n.gesture))throw Error(at+': unknown gesture.');
   return {id,say:pair(n.say,1200,at+' NPC line'),hint:pair(n.hint,88,at+' bubble',false),gesture:n.gesture??'info',
    choices:array(n.choices??[],8,at+' choices').map((choice,i)=>{
     const name=at+' choice '+(i+1);
     if(!record(choice)||!Object.hasOwn(choice,'next'))throw Error(name+': specify next node ID, or null to end.');
     return {label:pair(choice.label,70,name+' label'),next:choice.next===null?null:checkedId(choice.next,name+' next')};
    })
   };
  }),where+' nodes');
  const byId=new Map(nodes.map(n=>[n.id,n]));
  if(!byId.has(start))throw Error(where+': missing start node '+start+'.');
  for(const n of nodes)for(const ch of n.choices)if(ch.next!==null&&!byId.has(ch.next))throw Error(where+' / '+n.id+': missing next node '+ch.next+'.');
  const reachable=new Set(),todo=[start];while(todo.length){const k=todo.pop();if(reachable.has(k))continue;reachable.add(k);for(const ch of byId.get(k).choices)if(ch.next!==null)todo.push(ch.next);}
  if(reachable.size!==nodes.length)throw Error(where+': unreachable node '+nodes.find(n=>!reachable.has(n.id)).id+'.');
  return {id,title,start,nodes};
 }), 'Conversations');
}
export function createConversation(conversation,profile){
 const byId=new Map(conversation.nodes.map(n=>[n.id,n]));
 // Enrich the standard tour without mutating the imported script or saved choices.
 const hello=byId.get('hello'),about=byId.get('about');
 const topics=profile?.replies?.filter(r=>r.label).slice(0,6)??[];
 if(conversation.id==='campus-help'&&hello?.choices[2]?.next==='tip'&&about?.choices.length<8&&
    profile?.topic&&profile.interests&&topics.length&&!conversation.nodes.some(n=>n.id.startsWith('personal'))){
  const choices=hello.choices.slice();
  byId.set('about',{...about,choices:[...about.choices,choices[2]]});
  choices[2]={label:profile.topic,next:'personal'};
  byId.set('hello',{...hello,choices});
  const back={label:{en:'Back',zh:'返回'},next:'hello'};
  const more={label:{en:'More',zh:'再聊聊'},next:'personal'};
  const questions=topics.map(({label,say},i)=>{
   const id='personal-'+i;
   byId.set(id,{id,say,gesture:'info',hint:{},choices:[more,back]});
   return {label,next:id};
  });
  byId.set('personal',{id:'personal',say:profile.interests,gesture:'info',hint:{},choices:[...questions,back]});
 }
 const history=[];
 let at=byId.get(conversation.start)??null;
 return {
  current:()=>at,canBack:()=>history.length>0,
  previous(){if(history.length)at=history.pop();return at;},
  choose(i){
   if(!Number.isInteger(i)||!at?.choices[i])throw Error('Choose one of the current replies.');
   const {next}=at.choices[i];
   if(next!==null){history.push(at);if(history.length>64)history.shift();}
   at=next===null?null:byId.get(next);return at;
  },
  close(){at=null;history.length=0;}
 };
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function number(v,low,high,label){if(typeof v!=='number'||!Number.isFinite(v)||v<low||v>high)throw Error(label+': expected a number from '+low+' to '+high+'.');return v;}
function point(v,label){if(!Array.isArray(v)||v.length!==3)throw Error(label+': expected [x, y, z].');return v.map(n=>number(n,-100000,100000,label));}
export function normalizeMovement(v){
 if(!record(v)||!['stay','roam','wander'].includes(v.mode))throw Error('Movement mode must be stay, roam or wander.');
 const home=point(v.home,'Home');
 const waypoints=array(v.waypoints??[],32,'Waypoints').map((p,i)=>point(p,'Waypoint '+(i+1)));
 if(v.mode!=='roam'&&waypoints.length)throw Error('Only roam uses waypoints.');
 if(v.mode==='roam'&&!waypoints.some(p=>distance(p,home)>.01))throw Error('Roam needs a waypoint at least 1 cm from home.');
 if(v.loop!=null&&typeof v.loop!=='boolean')throw Error('Movement loop must be true or false.');
 return {mode:v.mode,home,waypoints,radius:number(v.radius??3,.25,50,'Wander radius'),speed:number(v.speed??1.15,.1,6,'Walking speed'),pause:number(v.pause??1,0,60,'Pause'),loop:v.loop??true};
}
export function createMovement(settings,seed='npc',allowSegment=()=>true){
 const m=normalizeMovement(settings);
 let rng=2166136261;for(const c of String(seed))rng=Math.imul(rng^c.codePointAt(0),16777619);
 const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const path=m.waypoints.filter((p,i)=>distance(p,i===0?m.home:m.waypoints[i-1])>.01);
 const patrol=[...path];if(m.loop&&path.length&&distance(path.at(-1),m.home)>.01)patrol.push(m.home);
 let pos=[...m.home],time=m.pause,next=null,index=0,moving=false,heading=0;
 function target(){
  if(m.mode==='stay')return null;
  if(m.mode==='roam'){if(index>=patrol.length&&!m.loop)return null;return patrol[(index++)%patrol.length]??null;}
  const angle=rand()*Math.PI*2,r=m.radius*(.42+.58*Math.sqrt(rand()));
  return [m.home[0]+Math.cos(angle)*r,m.home[1],m.home[2]+Math.sin(angle)*r];
 }
 return {sample(dt=0,paused=false,canMove=null){
  moving=false;let remaining=Number.isFinite(dt)&&!paused?Math.min(.1,Math.max(0,dt)):0;
  for(let i=0;i<40&&remaining>1e-8;i++){
   if(time>0){const step=Math.min(time,remaining);time-=step;remaining-=step;if(remaining<=1e-8)break;}
   if(!next){next=target();if(next&&!allowSegment(pos,next)){next=null;time=Math.max(m.pause,.35);break;}}if(!next)break;
   const d=distance(next,pos),x=next[0]-pos[0],z=next[2]-pos[2];
   if(d<1e-8){next=null;time=m.pause;continue;}
   const step=Math.min(d,m.speed*remaining),frac=step/d;
   if(Math.hypot(x,z)>1e-8)heading=Math.atan2(x,z);
   const candidate=pos.map((v,j)=>v+(next[j]-v)*frac);
   if(canMove&&!canMove(candidate))break;
   pos=candidate;
   remaining-=step/m.speed;moving=step>1e-8;
   if(d-step<1e-8){pos=[...next];next=null;time=m.pause;if(time>0)moving=false;}
  }
  return {position:[...pos],moving,heading};
 }};
}
export function routeProjection(m){
 const vectors=m.mode==='roam'?[m.home,...m.waypoints]:[m.home];
 let r=.25;for(const p of vectors)r=Math.max(r,Math.hypot(p[0]-m.home[0],p[2]-m.home[2]));
 if(m.mode==='wander')r=Math.max(r,m.radius);
 return {r,project:p=>[(p[0]-m.home[0])/r,(p[2]-m.home[2])/r]};
}
