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
// The shared promenade is drawn on the original navigation raster. The
// Web survey adds the H porch, visitor centre, new furniture and fence
// returns. Align the affected straightaways once, before the first frame.
// Key by the authored endpoints so another lane cannot inherit a fix when
// the list is reordered. Units here are raster cells, as in promenade.py.
const corridors122=new Map([
 // [original start and extent, [new start, deviation from south in degrees, optional run]]
 ['1278/1170/54',[1278,1168,0,48]], // keep the bike inside the south gate
 ['1256/945/100',[1256,940]],['1192/774/100',[1202,774]], // square, library
 ['777/596/33',[779,593]],['796/583/52',[801,579]], // AB facade
 ['609/1013/52',[605,1019]],['593/1016/63',[593,1022]], // IB
 ['1095/268/52',[1104,272]],['1095/271/52',[1095,281]], // H court and canopy
 ['1693/151/52',[1696,151]],['1690/127/100',[1690,125]], // north gate
 ['1361/991/52',[1361,993]],['1361/988/52',[1361,980]], // visitor centre
 ['191/636/100',[211,640,-12]], // clear both west gate rails
 ['337/900/75',[341,894,-9]],['340/917/71',[345,916,12]] // basketball nets
]);
export function lanePlan122(lanes){
 return lanes.map(lane=>{
   if(lane.loop)return lane;
   const correction=corridors122.get(lane.x+'/'+lane.y+'/'+lane.length);
   if(!correction)return lane;
   const [x,y,degrees=0,length=lane.length]=correction;
   const angle=degrees*Math.PI/180;
   return {...lane,x,y,length,dx:angle?Math.sin(angle):lane.dx,dy:angle?Math.cos(angle):lane.dy};
 });
}

// Three keys an alpha-hashed fabric by both vertex layout and skinning.
// On the first distant cyclist both links can otherwise block one frame.
// Borrow the authored RGBA layout during the existing cast preview. Pin
// only two materials, never the mesh, its skeleton or a live actor.
export function fadeDyes122(T,dye){
 const pins=[];
 function create(){
   const m=dye.clone();
   m.alphaHash=true;
   m.onBeforeCompile=dye.onBeforeCompile;
   return m;
 }
 function preview(group,geometry){
   // Separate materials keep both currentPrograms visible to compileAsync
   // and reflectBindings. The compile-only group never joins the scene.
   if(!pins.length)pins.push(create(),create());
   group.add(new T.SkinnedMesh(geometry,pins[0]),new T.Mesh(geometry,pins[1]));
 }
 function dispose(){
   for(const m of pins)m.dispose();
   pins.length=0;
 }
 return {create,preview,dispose};
}

// Prime the driver's input layouts on the initial campus frame. Keep
// skinning detached so it cannot cancel the off-screen translation.
// The temporary skeletons own only their joint buffers and textures.
export function actorPass122(T,fades,src,bike,body,cloth){
 const group=new T.Group();
 fades.preview(group,src.geometry);
 const [rider,gear]=group.children;
 if(bike)gear.geometry=bike;
 const student=new T.SkinnedMesh(body.geometry,cloth);
 group.add(student);
 for(const [mesh,model]of [[rider,src],[student,body]]){
   mesh.bindMode=T.DetachedBindMode;
   mesh.bind(model.skeleton.clone(),model.bindMatrix);
 }
 for(const mesh of group.children)mesh.frustumCulled=false;
 group.position.y=-1e5;
 return {group,dispose(){
   group.removeFromParent();
   for(const mesh of group.children)mesh.skeleton?.dispose();
   group.clear();
 }};
}

// Lane identity is a property of the authoring record, never of the
// current animation. In particular an athlete resting between laps keeps
// the same hair, build, clothing and bag when they resume running.
export function laneLook122(i,lane){
 const pool=lane?.role==='r'?runners:walkers;
 return pool[i%pool.length];
}

// Hosts stay with their room. The original guide director remains the
// authority for schedules, conversations and state changes.
export function nearbyPeople120(s,cast,T){
 const attached=new WeakMap(),shortlist=[],bounds=new T.Sphere(new T.Vector3(),1.55);
 function offer(owner,key,look,position,yaw,height,meshes,rank,movement,focus,prop){
   let item=attached.get(owner);
   if(!item||item.n.id!==key||item.n.cast!==look){
     item={n:{id:key,cast:look},position,meshes,height,prop};
     attached.set(owner,item);
   }
   item.yaw=yaw;item.focus=focus;item.movement=movement;item.rank=rank;
   shortlist.push(item);
   return item;
 }
 function compare(a,b){return a.rank-b.rank;}
 return function select(x,z,frustum,hosts){
   shortlist.length=0;
   const small=['mobile','low'].includes(s.prefs?.quality)||globalThis.navigator?.connection?.saveData;
   const radius=small?14:23;
   const inView=p=>{
     bounds.center.copy(p);bounds.center.y+=.92;
     return !frustum||frustum.intersectsSphere(bounds);
   };
   for(const a of hosts||[]){
     const {position:p}=a,d=Math.hypot(p.x-x,p.z-z);
     // These belong to the currently displayed floor (one or two people).
     // A court can be seen end to end. Distance may release fine geometry,
     // but dropping the actor here would uncover a different static outfit.
     const turn=d<4.2?Math.atan2(x-p.x,z-p.z):a.yaw;
     const rec=offer(a,a.key,outfit120(a.key),p,turn,a.height,a.meshes,d-5,null,d<2.5,a.prop);
     rec.visible=inView(p);rec.d=d;rec.resident122=true;
   }
   for(const [key,o] of cast.people){
     if(o.cat||o.enhanced||o.ride)continue;
     const lane=key.startsWith('ambient/'),i=lane?Number(key.slice(8)):0;
     const look=lane?laneLook122(i,s.data?.lanes?.[i]):outfit120(key);
     if(!look)continue;
     const p=o.pivot.position,d=Math.hypot(p.x-x,p.z-z),focus=key===s.focus;
     if(!focus&&d>(lane?72:63))continue;
     const motion=lane&&(o.last==='walk'||o.last==='run')?o.last:null;
     const gear=s.data.cast.people[o.id]?.style?.[7];
     const prop=lane?'':s.data.targets[key]?.idle||
       (gear==='PHONE'?'phone':['BOOK','NOTES','LAPTOP','PORTFOLIO','TABLET'].includes(gear)?'read':'');
     const prior=attached.get(o);
     const rec=offer(o,key,look,p,o.pivot.rotation.y,1.72*o.pivot.scale.y,
       prior?.meshes||[o.mesh],(focus?-100:d)+(lane?3:0)-(prior?.detail?2.3:0),motion,focus,prop);
     // Share Cast's draw boundary with its fitted replacement. Applying a
     // second, smaller frustum sphere here could expose the stand-in at
     // the side of the screen even with the preview already decoded.
     rec.visible=o.pivot.visible;rec.d=d;rec.lane=lane;
     rec.fade=o.fade122??1;
     rec.owner=o;
   }
   shortlist.sort(compare);
   // Only fine geometry and the frequency of pose sampling are budgeted.
   // Every other visible person keeps their own compact skinned outfit.
   let slots=small?3:6;
   for(const rec of shortlist){
     const limit=(rec.lane?.69:1)*radius+(rec.detail?3.4:0);
     rec.detail=!!(rec.focus||(slots>0&&rec.visible&&rec.d<limit&&inView(rec.position)));
     if(rec.detail)slots--;
   }
   return shortlist;
 };
}
