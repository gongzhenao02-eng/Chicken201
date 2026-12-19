import {buildings} from './buildings.mjs';
import {createChicken201Host} from './chicken201.mjs';
import {createNpcSystem,mountNpcSystem} from '../src/npc-system.mjs';
import {createCastDefaults} from '../src/cast-defaults.mjs';
export function bindCampusNpc({motion, mark, showDialogue, hideDialogue, setMovementEnabled, locale, cast=[], overrides={}, storage}){
 const bridge=createChicken201Host({motion,mark,locale});
 const defaults=createCastDefaults(buildings,cast);
 const system=createNpcSystem({buildings,defaults,storage,storageKey:'dku-npc-character-edition-v1'});if(Object.keys(overrides).length)system.importEdits(overrides);
 const dialogue=mountNpcSystem({showDialogue,hideDialogue,setMovementEnabled,setWaypoint:p=>bridge.markDestination(p.id)},system);
 return {
  system,
  placements:()=>buildings.flatMap(b=>{
   const explicit=system.resolve(b.id).anchor;
   const p=explicit&&motion.scene==='campus'?{scene:'campus',anchor:explicit}:bridge.placement(b.id);
   return p?[{id:b.id,cast:system.resolve(b.id).cast,...p}]:[];
  }),
  getNearby(radius=3){
   const p=bridge.playerPosition();if(!p||!Number.isFinite(radius)||radius<0)return [];
   return this.placements().map(n=>({...n,distance:Math.hypot(...n.anchor.map((v,i)=>v-p[i]))})).filter(n=>n.distance<=radius).sort((a,b)=>a.distance-b.distance);
  },
  arrivalReminder:(id)=>system.arrivalReminder(id,bridge.getLocale()),
  talk:(id,intent)=>dialogue.talk(id,intent,bridge.getLocale()),
  mark:(id)=>dialogue.mark(id,bridge.getLocale()),
  close:()=>dialogue.close()
 };
}
