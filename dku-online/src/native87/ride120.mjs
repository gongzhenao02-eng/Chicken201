// Local controls only. The multiplayer protocol still owns its two pace bits.
// Speeds and accelerations are SI units, Motion.step consumes grid units/s.
export const vehicles={
  walk:{pace:1.86,fast:4.56,accel:24,drag:36,brake:44},
  board:{pace:4,fast:6,boost:6.65,accel:7.7,drag:7.2,brake:18.5,turn:9.6},
  bike:{pace:5.8,fast:8.7,boost:10.5,accel:5.95,drag:8.2,brake:21,turn:5.05,rear:-.44,front:.62},
  scooter:{pace:4.65,fast:7.25,boost:8.9,accel:10.4,drag:12.8,brake:24,turn:6.85,rear:-.43,front:.47}
};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const signed=x=>Math.atan2(Math.sin(x),Math.cos(x));
const BRAKE=1,BOOST=2,HALT=4; // same queued buttons as JUMP/DASH/HALT

// The shoreline rows already leave gaps at crossings. The IB opening has a
// straight retaining edge, including the tips rounded off by the raster mask.
function land(s,x,y){
  if(!s.clear(x,y,'campus')||s.travel.platform(x,y,'campus')>0)return false;
  const [east,south]=s.world(x,y,'campus'),pool=s.data.sportsPool;
  if(south>93&&south<109.5&&east> -190.2&&east< -74&&(east< -152.2||east> -144.6))return false;
  if(pool&&Math.abs(east-pool.x)<pool.rx&&Math.abs(south-pool.z)<pool.rz)return false;
  const row=s.data.banks?.[Math.round(south)];
  if(row)for(let i=0;i<row.length;i+=2)if(east>=row[i]-.5&&east<row[i+1]-.5)return false;
  return true;
}

export function installRide120(s){
  const t=s.travel,k=s.data.meterScale,hz=s.data.motion.hz;
  let vehicle='',online=false,walkingOnly=false,holding=false,brake=0,boost=0;
  function room(spec,x,y,yaw){
    // The standing mask is already expanded by a pedestrian radius. Sample
    // both wheel contacts as well as the rider and the middle of each tube.
    const dx=Math.sin(yaw)*k,dz=Math.cos(yaw)*k;
    return land(s,x,y)&&land(s,x+dx*spec.front,y+dz*spec.front)&&
      land(s,x+dx*spec.rear,y+dz*spec.rear)&&
      land(s,x+dx*spec.front*.5,y+dz*spec.front*.5)&&land(s,x+dx*spec.rear*.5,y+dz*spec.rear*.5);
  }
  function change(next,yaw=Math.atan2(s.facing[0],s.facing[1])){
    t.stop();s.running=false;
    s.stroll=next==='walk';
    vehicle=next==='bike'||next==='scooter'?next:'';
    api.yaw=yaw;holding=false;
    api.steer=api.distance=api.pedals=brake=boost=0;
  }
  function select(next,facing=s.facing){
    if(!['walk','board','bike','scooter'].includes(next))return 'blocked';
    if(next==='walk'){change(next);return '';}
    if(!online&&s.scene!=='campus')return 'indoor';
    if(next==='board'){
      if(!online&&(walkingOnly||s.seatTarget||s.closeup))return 'blocked';
      if(!online&&t.vertical)return 'air';
      change(next,Math.atan2(facing[0],facing[1]));return '';
    }
    if(online)return 'online';
    if(t.vertical||t.height>t.floor+.01)return 'air';
    if(walkingOnly||s.seatTarget||s.closeup)return 'blocked';
    const yaw=Math.atan2(facing[0],facing[1]);
    if(!room(vehicles[next],s.x,s.y,yaw))return 'blocked';
    change(next,yaw);
    return '';
  }
  function sync(linked,forcedWalk=false){
    online=linked;walkingOnly=forcedWalk;
    if((vehicle&&(linked||forcedWalk||s.stroll))||(!s.stroll&&!linked&&s.scene!=='campus'))change('walk');
  }
  // Travel owns the jump, buffered landing and portal path. This controller
  // supplies only the horizontal SI velocity for a solo free-roam board.
  function driveBoard(x,z,run,bits){
    const c=vehicles.board,len=Math.hypot(x,z),power=Math.min(1,len);
    const speed=Math.min(c.boost,Math.hypot(t.vx,t.vz));
    const diff=power?signed(Math.atan2(x,z)-api.yaw):0;
    const airborne=t.vertical!==0,reverse=Math.abs(diff)>2.3&&speed>.55;
    if((bits&BOOST)&&!t.cooldown&&power&&!airborne&&!reverse){
      t.dash=t.config.dashTicks;t.cooldown=t.config.cooldown;
    }
    if(reverse)t.dash=0;
    // A kick can sharpen a straight run, never propel a backwards turn
    // or accelerate the rider once the wheels have left the ground.
    const arc=c.turn*(1.3-.48*clamp(speed/c.fast,0,1))*(airborne?.34:1)/hz;
    const delta=reverse?0:speed<.55&&power&&!airborne?diff:clamp(diff,-arc,arc);
    api.yaw+=delta;
    const bend=1-.37*clamp(Math.abs(diff-delta)/1.65,0,1);
    const target=reverse?0:t.dash?c.boost:(run?c.fast:c.pace)*power*bend;
    const slow=reverse?c.brake:power?9.6:c.drag;
    const v=airborne?speed:speed+clamp(target-speed,-slow/hz,(t.dash?18:c.accel)/hz);
    t.vx=v<1.e-6?0:Math.sin(api.yaw)*v;t.vz=v<1.e-6?0:Math.cos(api.yaw)*v;
    if(Math.abs(t.vx)<1.e-8)t.vx=0;
    if(Math.abs(t.vz)<1.e-8)t.vz=0;
    api.steer+=(clamp(delta*hz*.048,-.25,.25)-api.steer)*.32;
    holding=reverse;
  }
  function step(x,z,run,bits,held=false){
    if(s.scene!=='campus'&&!s.stroll&&!online)change('walk');
    if(!api.mounted){
      const board=api.localBoard,ox=s.x,oy=s.y;
      const event=t.step(s,x,z,run,bits,s.stroll);
      if(board&&!event){
        const metres=Math.hypot(s.x-ox,s.y-oy)/k;
        api.distance+=metres;
        if(!holding&&!t.vertical&&(x||z))api.pedals+=metres;
        if(!metres)s.running=false;
      }
      if(event&&s.scene!=='campus'&&!s.stroll&&!online)change('walk');
      return event;
    }
    const c=vehicles[vehicle],length=Math.hypot(x,z),power=Math.min(1,length);
    if(t.cooldown>0)t.cooldown--;
    if(t.land>0)t.land--;
    holding=held&&!(bits&HALT);
    if(bits&HALT){t.stop();brake=boost=api.steer=0;s.running=false;return '';}
    if(!t.moving)boost=0;
    if(bits&BRAKE){brake=Math.ceil(hz*.52);boost=0;}
    // Keep tap braking for touch and keyboard. A held keyboard brake
    // suppresses throttle and boost even after the tap timer runs out.
    if(held){brake=Math.max(1,brake);boost=0;}
    if(bits&BOOST&&power&&!brake&&!t.cooldown){boost=Math.ceil(hz*.52);t.cooldown=t.config.cooldown;}
    const speed=Math.hypot(t.vx,t.vz);
    const diff=length?signed(Math.atan2(x,z)-api.yaw):0;
    // Tight U-turns shed speed before turning. At rest either vehicle can
    // pivot under its rider, even when the previous heading faced a wall.
    const turn=c.turn*(1.93-1.22*clamp(speed/c.fast,0,1))/hz;
    const delta=clamp(diff,-turn,turn),yaw=api.yaw+delta;
    const bend=clamp(Math.cos(diff-delta),0,1);
    const target=brake?0:power*(boost?c.boost:run?c.fast:c.pace)*bend;
    const slow=brake||bend<.35?c.brake:c.drag;
    const v=!target&&speed<=slow/hz+1e-7?0:speed+clamp(target-speed,-slow/hz,(boost?c.accel*2:c.accel)/hz);
    if(boost>0)boost--;
    if(brake>0)brake--;
    const dx=Math.sin(yaw),dz=Math.cos(yaw),ox=s.x,oy=s.y;
    const nx=ox+dx*v*k/hz,ny=oy+dz*v*k/hz;
    api.steer+=(clamp(delta*hz*.075,-.24,.24)-api.steer)*.23;
    if(!room(c,nx,ny,yaw)||!land(s,nx,oy)){
      // A wheel reaches the jamb before the pedestrian crossing plane.
      // Let the regular doorway code guide the final approach on foot.
      const hint=!held&&length&&s.doorHint();
      if(hint&&Math.abs(signed(hint.yaw+Math.PI-Math.atan2(x,z)))<.86){
        change('walk');return t.step(s,x,z,false,0,true);
      }
      t.stop();s.running=false;boost=0;
      if(delta&&room(c,ox,oy,yaw)){
        api.yaw=yaw;s.facing=[dx,dz];
      }
      return '';
    }
    api.yaw=yaw;s.facing=[dx,dz];
    if(!v){t.stop();s.running=false;return '';}
    const event=s.step(dx,dz,run||!!boost,v*k);
    if(event){change('walk');return event;}
    const mx=(s.x-ox)/k,mz=(s.y-oy)/k,metres=Math.hypot(mx,mz);
    t.vx=mx*hz;t.vz=mz*hz;
    api.distance+=metres;
    if(power&&!brake)api.pedals+=metres;
    return '';
  }
  const api={
    // The renderer may interpolate between two collision-resolved ticks.
    // A yaw on that arc must also fit BOTH wheels, e.g. at a doorway.
    fits(x,y,yaw){return api.mounted&&room(vehicles[vehicle],x,y,yaw);},
    select,sync,step,yaw:0,distance:0,pedals:0,steer:0,
    get mode(){return s.stroll?'walk':vehicle||'board';},
    get mounted(){return !!vehicle&&!s.stroll&&s.scene==='campus'&&!online;},
    get onFoot(){return s.stroll&&!online&&!walkingOnly;},
    get localBoard(){return !s.stroll&&!vehicle&&!walkingOnly&&!online&&s.scene==='campus';},
    walkSpec:vehicles.walk,driveBoard,
    get braking(){return holding||brake>0;},
    get boosting(){return api.localBoard?!!t.dash:boost>0;}
  };
  s.ride120=api;
  return api;
}
