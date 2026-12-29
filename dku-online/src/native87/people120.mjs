// Visual roles only. These keys are existing target IDs, not new interactables.
// Keep outfits stable across languages, weather changes, reordering and reloads.
const staff={
 academic_1:'hoodie-and-jeans','ccte-reception':'campus-event',ccte_1:'music',
 'cctw-services':'cardigan-and-tote',community_west_1:'terra',conference_1:'vintage-denim',
 delivery_1:'rain-shell-and-backpack',employee_1:'smart-casual',field_1:'varsity-jacket',
 'innovation-project':'maker',innovation_1:'minimalist-tailoring',innovation_2:'layered-techwear',
 lake_1:'sirocco',landmark_1:'sweater-and-wide-leg-pants','library-it':'lin',
 'library-librarian':'denim-jacket',library_1:'jade',library_2:'cozy-knitwear',
 residence_1:'mina',security_1:'varsity-jacket',security_west:'minimalist-tailoring',
 'south-guard':'layered-techwear',sports_1:'table-tennis',wdr_1:'quill'
};
const indoor={
 Academic_Building_565_0:'denim-jacket',Academic_Building_565_1:'hoodie-and-jeans',
 Administration_Building_1336_0:'smart-casual',Community_Center_E_1170_1:'campus-jacket',
 Community_Center_W_1008_0:'mina',Conference_Center_251_0:'minimalist-tailoring',
 Conference_Center_251_1:'campus-event',Duke_Kunshan_Observatory_292_0:'sirocco',
 Employee_Center_Courtyard_II_1462_0:'sol',Employee_Center_Courtyard_I_1461_0:'terra',
 Faculty_Residence_Quad_155_0:'cardigan-and-tote',Faculty_Residence_Quad_193_0:'quill',
 Graduate_Student_Center_860_0:'lin',Innovation_Building_424_1:'smart-casual',
 Residence_Hall_315_0:'campus-jacket',Residence_Hall_315_1:'music',
 Service_Building_II_858_0:'maker',Service_Building_I_621_0:'campus-event',
 Sports_Complex_1364_0:'campus-jacket',Sports_Complex_1364_1:'graphic-streetwear',
 Undergraduate_Student_Residence_Courtyard_III_990_0:'jade',
 Undergraduate_Student_Residence_Courtyard_III_990_1:'cozy-knitwear',
 Undergraduate_Student_Residence_Courtyard_II_1240_0:'campus-jacket',
 Undergraduate_Student_Residence_Courtyard_II_1240_1:'echo',
 Undergraduate_Student_Residence_Courtyard_IV_1013_0:'mina',
 Undergraduate_Student_Residence_Courtyard_IV_1013_1:'sweater-and-wide-leg-pants',
 Undergraduate_Student_Residence_Courtyard_I_1246_0:'vintage-denim',
 Undergraduate_Student_Residence_Courtyard_I_1246_1:'hoodie-and-jeans',
 Visitor_Center_1335_0:'campus-event','WHU-DUKE_Research_Institute_859_0':'minimalist-tailoring',
 Water_Pavilion_446_0:'lin'
};
const clubs={
 'a-cappella':'music',acg:'gemini-4-hydrogen','acoustic-guitar':'sweater-and-wide-leg-pants',
 ai:'gpt-6-2-astra','animal-protection':'longcat',astronomy:'astra',badminton:'graphic-streetwear',
 bakery:'cozy-knitwear',ballet:'minimax','board-game':'hoodie-and-jeans',
 'computer-science':'codex',consulting:'minimalist-tailoring',cooking:'mina',
 'curtain-call':'claude-fable-5-2','digital-illustration':'lin','fantasy-athletics':'grok',
 fencing:'gemini-4-carbon',finance:'smart-casual','folk-music':'jade',football:'varsity-jacket',
 glorys:'cardigan-and-tote','hand-x-hand':'maker',heart:'quill',ios:'kimi',jazz:'vintage-denim',
 kendo:'glm',kunqu:'claude-opus-5-5','medic-mindset':'terra','muddy-water':'rain-shell-and-backpack',
 'original-music':'music','peer-for-you':'campus-event','physics-journal':'gpt-6-2-sol-short-skirt',
 piano:'gemma-white-hair','pop-music':'seed',reach:'campus-jacket',running:'nacre',
 skating:'sirocco',stock:'layered-techwear','street-dance':'oversized-tee-and-cargos',
 swimming:'echo','table-tennis':'table-tennis',taichi:'denim-jacket',tennis:'sol',
 volleyball:'mimo',wildlife:'rain-shell-and-backpack',youngsters:'graphic-streetwear'
};
const halls={
 A:['astra','lin'],B:['layered-techwear','nacre'],C:['smart-casual','music'],
 D:['minimalist-tailoring','sol'],E:['mina','cardigan-and-tote'],F:['sirocco','quill'],
 G:['maker','graphic-streetwear'],H:['rain-shell-and-backpack','terra']
};
const athletes={volley:'table-tennis',hoops:'varsity-jacket',flight:'echo'};
const walkers=['cardigan-and-tote','denim-jacket','hoodie-and-jeans','cozy-knitwear','campus-jacket',
 'oversized-tee-and-cargos','vintage-denim','rain-shell-and-backpack','music','lin','terra','jade'];
const runners=['table-tennis','nacre','graphic-streetwear','varsity-jacket','echo'];
export function outfit120(id){
 if(id.startsWith('npc:indoor_'))return indoor[id.slice(11)];
 if(id.startsWith('npc:'))return staff[id.slice(4)];
 if(id.startsWith('club:'))return clubs[id.slice(5)];
 if(id.startsWith('court:'))return athletes[id.slice(6)];
 if(id.startsWith('hall:'))return halls[id[5]]?.[id.endsWith(':guest')?1:0];
}
function outfitFor(key,o){
 if(!key.startsWith('ambient/'))return outfit120(key);
 const pool=o.last==='run'||o.last==='stretchUp'?runners:walkers;
 return pool[Number(key.slice(8))%pool.length];
}

// Hosts travel with the room that owns their fallback meshes. The director
// never sees them, so a visual change cannot reset a schedule or quest.
export function nearbyPeople120(s,cast,T){
 const attached=new WeakMap(),shortlist=[],bounds=new T.Sphere(new T.Vector3(),1.32);
 function offer(owner,key,look,position,yaw,height,meshes,rank,movement,focus,prop){
   let item=attached.get(owner);
   if(!item||item.n.id!==key||item.n.cast!==look){
     item={n:{id:key,cast:look},position,meshes,height,prop};
     attached.set(owner,item);
   }
   item.yaw=yaw;item.focus=focus;item.movement=movement;item.rank=rank;
   shortlist.push(item);
 }
 function compare(a,b){return a.rank-b.rank;}
 return function select(x,z,frustum,hosts){
   shortlist.length=0;
   const small=['mobile','low'].includes(s.prefs?.quality)||globalThis.navigator?.connection?.saveData;
   const radius=small?14:23;
   for(const a of hosts||[]){
     const {position:p}=a,d=Math.hypot(p.x-x,p.z-z);
     if(d>radius+6)continue;
     bounds.center.copy(p);bounds.center.y+=.92;
     if(d>6&&a.meshes[0]?.visible&&frustum&&!frustum.intersectsSphere(bounds))continue;
     const turn=d<4.2?Math.atan2(x-p.x,z-p.z):a.yaw;
     offer(a,a.key,outfit120(a.key),p,turn,a.height,a.meshes,d-5,null,d<2.5,a.prop);
   }
   for(const [key,o] of cast.people){
     if(!o.pivot.visible||o.cat||o.enhanced||o.ride||o.rain)continue;
     const look=outfitFor(key,o);if(!look)continue;
     const p=o.pivot.position,d=Math.hypot(p.x-x,p.z-z),focus=key===s.focus;
     const lane=key.startsWith('ambient/');
     if(!focus){
       const warm=o.mesh.visible===false;
       if(d>(lane?radius*.69:radius)+(warm?3:0))continue;
       bounds.center.copy(p);bounds.center.y+=.92;
       if(!warm&&d>4&&frustum&&!frustum.intersectsSphere(bounds))continue;
     }
     const motion=lane&&(o.last==='walk'||o.last==='run')?o.last:null;
     const gear=s.data.cast.people[o.id]?.style?.[7];
     const prop=lane?'':s.data.targets[key]?.idle||
       (gear==='PHONE'?'phone':['BOOK','NOTES','LAPTOP','PORTFOLIO','TABLET'].includes(gear)?'read':'');
     offer(o,key,look,p,o.pivot.rotation.y,1.72*o.pivot.scale.y,
       attached.get(o)?.meshes||[o.mesh],(focus?-100:d)+(lane?5:0)-(o.mesh.visible?0:1.8),motion,focus,prop);
   }
   shortlist.sort(compare);
   shortlist.length=Math.min(shortlist.length,small?3:6);
   return shortlist;
 };
}
