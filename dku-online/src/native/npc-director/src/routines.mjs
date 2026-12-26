import {cleanFacts,fields} from './memory.mjs';
import {createCrowd} from './crowd.mjs';
import {segment,crossing,secondsPerMinute} from './journey.mjs';
// The simulation owns map coordinates. Rendering consumes metres, as for a patrol.
const pad = n => String(n).padStart(2,'0');
const label = minutes => pad(Math.floor(minutes/60)%24)+':'+pad(Math.floor(minutes)%60);
export function routineAt(n,time) {
  const rows=n.profile?.schedule??[];
  const index=rows.findLastIndex(row=>row.at<=time);
  return {now:rows.at(index),next:rows[(index+1)%rows.length]};
}

export function createRoutines(s,storage,coordinate,supportsScene=scene=>scene!=='academic-building'&&Object.hasOwn(s.data.scenes,scene)) {
  let plans=0,pendingClock=null;
  const crowd=createCrowd(s,coordinate);
  let minutes=480,planner,elapsed=0,key,people=new Map(),locations={};
  let minute=-1,display;
  function clock(){
    if(minute!==Math.floor(minutes)){minute=Math.floor(minutes);display=label(minute);}
    return display;
  }
  const enabled=r=>r.n.profile?.memory!==false;
  const memory=r=>enabled(r)?people.get(r.n.id)??{}:{};
  function restore(owner,rows) {
    crowd.reset();
    key='dku.npc.life.v1.'+owner;
    people=new Map();locations={};minutes=480;elapsed=0;
    try {
      const data=JSON.parse(storage?.getItem(key)||'null');
      if(data?.version===1 && Number.isFinite(data.minutes)&&data.minutes>=0){
        minutes=data.minutes%1440;
        for(const [id,p] of Object.entries(data.people??{})){
          if(!Number.isSafeInteger(p?.visits)||p.visits<1)continue;
          const last=typeof p.scene==='string'&&Object.hasOwn(s.data.scenes,p.scene)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)?{scene:p.scene,time:p.time}:{};
          people.set(id,{visits:p.visits,...last,...cleanFacts(p)});
        }
        locations=data.locations??{};
      }
    }catch{}
    // The timetable can be used on the boot screen while the terrain and
    // saved positions are still loading. Only replay an explicit clock edit
    // for its own profile, leaving the normal journal write guard in place.
    if(pendingClock?.key===key)minutes=pendingClock.minutes;
    if(!s.pendingSites||pendingClock?.key!==key)pendingClock=null;
    for(const row of rows){
      row.path=row.newPatrol();row.frame=row.path.sample();
      restorePosition(row);
    }
  }
  function restorePosition(r) {
    if(!r.stops.length)return;
    const p=locations[r.n.id];
    const valid=p&&typeof p.scene==='string'&&supportsScene(p.scene)
      &&Number.isFinite(p.x)&&Number.isFinite(p.y)&&s.clear(p.x,p.y,p.scene);
    r.route=null;r.retry=0;r.stop=null;r.checkedAt=null;r.checkAfter=0;r.waitTime=0;
    if(valid)setPosition(r,p.scene,p.x,p.y);
    else {r.scene=r.home.scene;r.frame={position:[...r.home.position],heading:0,moving:false};}
  }
  function save(rows) {
    if(s.pendingSites)return false;
    const records=new Map(),positions=new Map();
    for(const r of rows){
      if(enabled(r)&&people.has(r.n.id))records.set(r.n.id,memory(r));
      if(r.stops.length){
        const [x,y]=coordinate(r.frame.position,r.scene);
        positions.set(r.n.id,{scene:r.scene,x,y});
      }
    }
    locations=Object.fromEntries(positions);
    try{
      if(!storage)return false;
      storage.setItem(key,JSON.stringify({version:1,minutes,people:Object.fromEntries(records),locations}));
      return true;
    }catch{return false;}
  }
  function remember(r,first,facts) {
    if(!enabled(r))return;
    const before=memory(r);
    people.set(r.n.id,{...before,...cleanFacts(typeof facts==='string'?{preference:facts}:facts),
      visits:(before.visits||0)+(first||!before.visits?1:0),scene:r.scene,time:clock()});
  }
  function editMemory(id,action){
    const item=people.get(id);
    if(action==='clear')people.delete(id);
    else if(item&&fields.includes(action))delete item[action];
  }
  function setPosition(r,scene,x,y,heading=r.frame.heading,moving=false){
    const [u,v]=s.world(x,y,scene);
    r.scene=scene;
    r.frame={position:[u,0,v],heading,moving};
  }
  function plan(r,goal) {
    const route=segment(s,planner,{x:r.cx,y:r.cy,scene:r.scene},r.spot??goal);
    if(route)route.goal=goal;
    return route;
  }
  function advance(r,dt,stop) {
    if(!planner)return;
    const goal=stop.destination==='home'?r.home.map:stop.destination;
    if(r.stop!==stop){r.stop=stop;r.retry=0;crowd.release(r.n.id);r.spot=crowd.reserve(r,goal);r.route=null;}
    r.retry=Math.max(0,(r.retry||0)-dt);
    if(!goal||r.retry)return;
    if(r.route?.goal!==goal){
      if(!plans)return;
      plans--;
      r.route=plan(r,goal);
      if(!r.route){r.retry=15;r.frame.moving=false;return;}
    }
    const route=r.route;
    if(route.done)return;
    if(route.detour){
      route.elapsed=(route.elapsed??0)+dt;
      if(route.elapsed>=3){
        const distance=route.lastX===undefined?Infinity:Math.hypot(r.cx-route.lastX,r.cy-route.lastY);
        if(distance<.25*s.data.meterScale){r.route=null;r.frame.moving=false;return;}
        route.lastX=r.cx;route.lastY=r.cy;route.elapsed=0;
      }
    }
    let budget=dt*(stop.speed??r.n.movement?.speed??1.15)*s.data.meterScale;
    // crowd.begin projected this frame before the first routine advanced.
    let x=r.cx,y=r.cy;
    // At most a quarter tile between collision probes, even on slow devices.
    while(budget>0&&route.index<route.points.length){
      const [tx,ty]=route.points[route.index],dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
      if(d<.0001){route.index++;r.waitTime=0;continue;}
      const step=Math.min(d,budget,.25);
      let u=x+dx*step/d,v=y+dy*step/d;
      const hit=crowd.blocker(r,u,v);
      if(hit||!s.clear(u,v,r.scene)){
        if(route.index+1<route.points.length&&d<1.25*s.data.meterScale){
          // Pass a contested intermediate waypoint only if the rejoin segment is clear.
          const [a,b]=route.points[route.index+1],length=Math.hypot(a-x,b-y);
          const count=Math.ceil(length/.22);
          let clear=true;
          for(let i=1;i<=count;i++){
            if(!s.clear(x+(a-x)*i/count,y+(b-y)*i/count,r.scene)){clear=false;break;}
          }
          if(clear){route.index++;route.detour=true;continue;}
        }
        // A shared activity can occupy a small group of places around its pin.
        if(hit&&!route.door&&r.scene===goal.scene&&
           ((goal!==r.home.map&&hit.route?.done&&hit.route.goal.scene===goal.scene&&
             Math.hypot(hit.route.goal.x-goal.x,hit.route.goal.y-goal.y)<.65*s.data.meterScale&&
             Math.hypot(x-goal.x,y-goal.y)<2.25*s.data.meterScale&&
             [.2,.4,.6,.8].every(t=>s.clear(x+(goal.x-x)*t,y+(goal.y-y)*t,r.scene)))||
            (goal===r.home.map&&r.n.movement?.mode==='stay'&&Math.hypot(x-goal.x,y-goal.y)<.4*s.data.meterScale))){
          route.done=true;r.frame.moving=false;route.parked=true;return;
        }
        if(!hit){r.route=null;r.frame.moving=false;if(!route.detour)r.retry=10;return;}
        if(hit&&(!hit.frame.moving||r.waitTime>.7)&&crowd.bypass(r,route)){r.waitTime=0;continue;}
        r.waitTime=(r.waitTime??0)+dt;
        const side=crowd.steer(r,step,dx/d,dy/d,hit);
        if(!side){r.waiting=true;r.frame.moving=false;return;}
        [u,v]=side;route.detour=true;
      }
      setPosition(r,r.scene,u,v,Math.atan2(u-x,v-y),true);
      x=u;y=v;crowd.put(r,x,y);
      budget-=step;
    }
    if(route.index<route.points.length)return;
    r.frame.moving=false;
    if(!route.door){
      route.done=true;
      if(goal===r.home.map)r.path=r.newPatrol();
      return;
    }
    const door=route.door,dest=crossing(door,r.scene),scene=dest.scene;
    if(door.active!==false&&s.clear(dest.x,dest.y,scene)){
      const landing=crowd.enter(r,door,dest);
      if(!landing){r.waiting=true;return;}
      setPosition(r,scene,landing.x,landing.y);
      crowd.put(r,landing.x,landing.y);
    }else r.retry=10;
    r.route=null;
  }
  function tick(rows,dt){
    plans=2;crowd.begin(rows,dt);
    minutes+=dt/secondsPerMinute;elapsed+=dt;
    const time=clock();
    for(const r of rows){
      if(!r.stops.length)continue;
      if(r.checkedAt!==time){
        r.target=r.stops.findLast(p=>p.at<=time)??r.stops.at(-1);
        r.checkedAt=time;
      }
      advance(r,dt,r.target);
    }
    if(elapsed>=30){elapsed=0;save(rows);}
  }
  return {clock,restore,restorePosition,remember,memory,editMemory,save,tick,
    release:crowd.release,
    patrol:(r,p)=>crowd.patrol(r,p),
    canPatrol:r=>!r.stops.length||!planner||(r.route?.done&&!r.route.parked&&r.route.goal===r.home.map),
    setPlanner(value){planner=value;},
    advanceTo(time){
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return;
      const [h,m]=time.split(':').map(Number);
      if(time!==clock())minutes=h*60+m;
      if(s.pendingSites)pendingClock={key,minutes};
    }};
}
