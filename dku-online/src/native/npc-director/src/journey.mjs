// The same single-scene segment is used for validation and live movement.
// After a door crossing the planner starts again on the destination floor.
export function segment(s,planner,from,goal){
 const {x,y,scene}=from;
 if(scene===goal.scene&&Math.hypot(x-goal.x,y-goal.y)<.001)
  return {goal,points:[],index:0};
 const here={scene,x,y,clear:(a,b)=>s.clear(a,b,scene),data:s.data,grids:s.grids,doors:s.doors};
 const path=planner.plan(here,goal);
 if(!path)return null;
 const door=path.transfers.length?s.doors[path.transfers[0]]:null;
 if(path.transfers.length&&(!door||door.active===false))return null;
 const target=door?(scene==='campus'?door.trigger:door.inside):goal;
 if(scene==='sports-complex'&&s.field111?.guidePath){
  const points=s.field111.guidePath(from,target);
  return points?{goal,points,door,index:0}:null;
 }
 const points=path.points.slice(1);
 points.push([target.x,target.y]);
 return {goal,points,door,index:0};
}
export function crossing(door,scene){
 const outside=scene==='campus',dest=outside?door.inside:door.outside;
 return {scene:outside?door.scene:'campus',x:dest.x,y:dest.y};
}
export const secondsPerMinute=5;
const minutes=at=>Number(at.slice(0,2))*60+Number(at.slice(3));
export function routeInspector(s,planner){
 const cache=new Map();
 function measure(start,goal){
  const key=JSON.stringify([start.scene,start.x,start.y,goal.scene,goal.x,goal.y]);
  if(cache.has(key))return cache.get(key);
  let from=start,distance=0;
  const crossed=new Set();
  for(;;){
   const route=segment(s,planner,from,goal);
   if(!route)throw Error('No walkable route to '+goal.scene+'.');
   let {x,y}=from;
   for(const [u,v] of route.points){
    const length=Math.hypot(u-x,v-y),steps=Math.ceil(length/.25);
    for(let i=1;i<=steps;i++){
     if(!s.clear(x+(u-x)*i/steps,y+(v-y)*i/steps,from.scene))
      throw Error('Blocked path in '+from.scene+' near '+Math.round(u)+', '+Math.round(v)+'.');
    }
    distance+=length;x=u;y=v;
   }
   if(!route.door)break;
   const key=from.scene+'/'+route.door.id;
   if(crossed.has(key))throw Error('Route loops at '+route.door.id+'.');
   crossed.add(key);
   from=crossing(route.door,from.scene);
   if(!s.clear(from.x,from.y,from.scene))throw Error('Blocked door '+route.door.id+'.');
  }
  const result={meters:distance/s.data.meterScale,doors:crossed.size};
  if(cache.size>=512)cache.delete(cache.keys().next().value);
  cache.set(key,result);
  return result;
 }
 return function inspect(n,home,baseSpeed){
  const stops=(n.profile?.schedule??[]).filter(p=>p.destination);
  const start=stops.findLast(stop=>stop.at<='08:00')??stops.at(-1);
  const at=i=>stops[(i+stops.length)%stops.length];
  const goal=stop=>stop.destination==='home'?home:stop.destination;
  return stops.map((stop,i)=>{
   const next=at(i+1),prev=at(i-1);
   const speed=stop.speed??baseSpeed??1.15;
   const available=((minutes(next.at)-minutes(stop.at)+1440)%1440||1440)*secondsPerMinute;
   try{
    const journey=measure(goal(prev),goal(stop));
    // A freshly created guide also has to be able to leave their home.
    const entry=stop===start?measure(home,goal(stop)):journey;
    const seconds=trip=>trip.meters/speed+trip.doors*.15;
    const required=Math.max(seconds(journey),seconds(entry));
    if(required>available+.001)throw Error('Trip needs '+Math.ceil(required/secondsPerMinute)+' campus minutes before '+next.at+
      '. Allow more time or increase the travel speed.');
    return {at:stop.at,...journey,minutes:Math.ceil(seconds(journey)/secondsPerMinute)};
   }catch(error){throw Error(n.id+' '+stop.at+' → '+goal(stop).scene+'. '+error.message);}
  });
 };
}
