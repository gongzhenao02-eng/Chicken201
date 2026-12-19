import {buildings} from './buildings.mjs';

/** Pure read-only bridge. mapPin is a destination label, never a collision-safe NPC placement. */
export function createChicken201Host({motion, mark, open, locale=()=> 'en'}) {
 if(motion?.data?.schemaVersion!==2 || !Number.isFinite(motion.data.meterScale) || typeof motion.world!=='function' || typeof motion.clear!=='function') throw Error('Chicken201 native V55 world hooks unavailable');
 const k=motion.data.meterScale;
 const catalog=new Map(buildings.map(b=>[b.id,b]));
 const target=id=>motion.data.targets[id];
 const floor=scene=>motion.data.scenes[scene]?.floor??0;
 function point(x,y,scene){const [wx,wz]=motion.world(x,y,scene);return [wx,floor(scene),wz];}
 // Only the host may claim that a route was actually displayed.
 function guide(id){if(!target(id)||typeof mark!=='function')return false;return mark(id)!==false;}
 function doors(id){return (target(id)?.doors??catalog.get(id)?.navigation.doorIds??[]).map(d=>motion.doors[d]).filter(Boolean);}
 // First choose a lateral public-side position, not the door threshold or building center.
 function placement(id){
   if(motion.scene!=='campus'||!catalog.has(id))return null;
   for(const d of doors(id)){
     if(!d.outside||!Number.isFinite(d.dx+d.dy)||!motion.clear(d.outside.x,d.outside.y,'campus'))continue;
     for(const side of [-1,1])for(const meters of [2.4,3.2,4]){
       const x=d.outside.x-d.dy*side*meters*k,y=d.outside.y+d.dx*side*meters*k;
       if([0,.25,.5,.75,1].every(f=>motion.clear(d.outside.x+(x-d.outside.x)*f,d.outside.y+(y-d.outside.y)*f,'campus')))
         return {scene:'campus',anchor:point(x,y,'campus'),mapPoint:[x,y],doorId:d.id};
     }
   }
   return null; // plaza/terrain placements require authored points and path review
 }
 function playerPosition(){if(motion.scene!=='campus')return null;return point(motion.x,motion.y,motion.scene);}
 return {guide,markDestination:guide,placement,playerPosition,getPosition:playerPosition,getLocale:locale,open:(id)=>!!target(id)&&typeof open==='function'&&open(id)!==false};
}
