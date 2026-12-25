// The simulation owns map coordinates. Rendering consumes metres, as for a patrol.
const digits=value=>String(value).padStart(2,'0');
export function routineAt(n,time) {
  const rows=n.profile?.schedule??[];
  const index=rows.findLastIndex(row=>row.at<=time);
  return {now:rows.at(index),next:rows[(index+1)%rows.length]};
}

export function createRoutines(s,storage,coordinate,supportsScene) {
  let minutes=480,planner,elapsed=0,key,people=new Map(),locations={},lastMinute=-1,stamp,plans=0;
  function clock(){
    const t=Math.floor(minutes)%1440;
    if(lastMinute!==t){lastMinute=t;stamp=digits(Math.floor(t/60))+':'+digits(t%60);}
    return stamp;
  }
  const enabled=r=>r.n.profile?.memory!==false;
  const memory=r=>enabled(r)?people.get(r.n.id)??{}:{};
  function restore(owner,rows) {
    key='dku.npc.life.v1.'+owner;
    people=new Map();locations={};minutes=480;elapsed=0;
    try {
      const raw=storage?.getItem(key)??(owner==='guest'?storage?.getItem('dku.npc.life.v1.'):null);
      const data=JSON.parse(raw||'null');
      if(data?.version===1 && Number.isFinite(data.minutes)&&data.minutes>=0){
        minutes=data.minutes%1440;
        for(const [id,p] of Object.entries(data.people??{})){
          if(!Number.isSafeInteger(p?.visits)||p.visits<1)continue;
          people.set(id,{visits:p.visits,preference:['quiet','group'].includes(p.preference)?p.preference:null});
        }
        locations=data.locations??{};
      }
    }catch{}
    for(const row of rows) restorePosition(row);
  }
  function restorePosition(r) {
    if(!r.stops.length)return;
    const p=locations[r.n.id];
    const valid=p&&supportsScene(p.scene)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&s.clear(p.x,p.y,p.scene);
    r.route=null;r.retry=0;r.stop=null;r.checkedAt=null;
    if(valid)setPosition(r,p.scene,p.x,p.y);
    else {r.scene=r.home.scene;r.frame={position:[...r.home.position],heading:0,moving:false};}
  }
  function save(rows) {
    // The boot menu can request a save before the final walk mask and the
    // owner's saved positions have been read. Leave the journal untouched.
    if(s.pendingSites)return;
    const records=new Map(),positions=new Map();
    for(const r of rows){
      if(enabled(r)&&people.has(r.n.id))records.set(r.n.id,memory(r));
      if(r.stops.length){
        const [x,y]=coordinate(r.frame.position,r.scene);
        positions.set(r.n.id,{scene:r.scene,x,y});
      }
    }
    locations=Object.fromEntries(positions);
    try{storage?.setItem(key,JSON.stringify({version:1,minutes,people:Object.fromEntries(records),locations}));}catch{}
  }
  function remember(r,first,preference) {
    if(!enabled(r))return;
    const before=memory(r);
    people.set(r.n.id,{visits:(before.visits||0)+(first?1:0),preference:preference||before.preference});
  }
  function setPosition(r,scene,x,y,heading=r.frame.heading,moving=false){
    const [u,v]=s.world(x,y,scene);
    r.scene=scene;
    r.frame={position:[u,0,v],heading,moving};
  }
  function plan(r,goal) {
    const scene=r.scene;
    const [x,y]=coordinate(r.frame.position,scene);
    if(scene===goal.scene&&Math.hypot(x-goal.x,y-goal.y)<.001)
      return {goal,points:[],index:0};
    if(!plans)return;
    plans--;
    const here={scene,x,y,clear:(a,b)=>s.clear(a,b,scene),data:s.data,grids:s.grids,doors:s.doors};
    const path=planner.plan(here,goal);
    if(!path)return null;
    const door=path.transfers.length?s.doors[path.transfers[0]]:null;
    const target=door?(scene==='campus'?door.trigger:door.inside):goal;
    const points=path.points.slice(1);
    points.push([target.x,target.y]);
    return {goal,points,door,index:0};
  }
  function advance(r,dt,stop) {
    if(!planner)return;
    const goal=stop.destination==='home'?r.home.map:stop.destination;
    if(r.stop!==stop){r.stop=stop;r.retry=0;}
    r.retry=Math.max(0,(r.retry||0)-dt);
    if(!goal||r.retry)return;
    if(r.route?.goal!==goal){
      // A time jump may dispatch every guide at once. Keep the planner
      // bounded, queuing only the latest goal without moving on a stale path.
      r.route=plan(r,goal);
      if(!r.route){r.retry=r.route===null?15:0;r.frame.moving=false;return;}
    }
    const route=r.route;
    if(route.done)return;
    let budget=dt*(stop.speed??r.n.movement?.speed??1.15)*s.data.meterScale;
    let [x,y]=coordinate(r.frame.position,r.scene);
    // At most a quarter tile between collision probes, even on slow devices.
    while(budget>0&&route.index<route.points.length){
      const [tx,ty]=route.points[route.index],dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
      if(d<.0001){route.index++;continue;}
      const step=Math.min(d,budget,.25);
      x+=dx*step/d;y+=dy*step/d;
      if(!s.clear(x,y,r.scene)){r.route=null;r.retry=10;r.frame.moving=false;return;}
      setPosition(r,r.scene,x,y,Math.atan2(dx,dy),true);
      budget-=step;
    }
    if(route.index<route.points.length)return;
    r.frame.moving=false;
    if(!route.door){
      route.done=true;
      if(goal===r.home.map)r.path=r.newPatrol();
      return;
    }
    const outside=r.scene==='campus',door=route.door;
    const dest=outside?door.inside:door.outside,scene=outside?door.scene:'campus';
    if(door.active!==false&&s.clear(dest.x,dest.y,scene))setPosition(r,scene,dest.x,dest.y);
    else r.retry=10;
    r.route=null;
  }
  function tick(rows,dt){
    minutes+=dt/5;elapsed+=dt;plans=2;
    const time=clock();
    for(const r of rows){
      if(!r.stops.length)continue;
      const stop=r.stop&&r.checkedAt===time?r.stop:r.stops.findLast(p=>p.at<=time)??r.stops.at(-1);
      r.checkedAt=time;
      advance(r,dt,stop);
    }
    if(elapsed>=30){elapsed=0;save(rows);}
  }
  return {clock,restore,restorePosition,remember,memory,save,tick,
    canPatrol:r=>!r.stops.length||!planner||(r.route?.done&&r.route.goal===r.home.map),
    setPlanner(value){planner=value;},
    advanceTo(time){
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return;
      const [h,m]=time.split(':').map(Number);
      minutes=h*60+m;
    }};
}
