// Indoor coordinates are drawn from the same floor plans used by ordinary travel.
export const inside121={ab:['academic-annex119',0,2],ib:['innovation-building',0,6],lib:['library',2,8],east:['community-center-e',1,2],west:['community-center-w',0,3],cc:['conference-center',0,6]};
export const outside121={gate:'place:south-gate',north:'place:north-gate',lake:'place:water-pavilion',bridge:'path:willow-bridge',tower:'point:tower'};
export function route121({s,j,dorm,hall,atlas,arena,allowed,land}){
 const k=s.data.meterScale;
 const points=Object.entries(outside121).map(([id,key])=>[id,s.data.targets[key]]);
 function here(){
  if(s.scene==='campus'){
   for(const [id,t] of points)if(t&&Math.hypot(t.x-s.x,t.y-s.y)<=12*k)return id;
   return '';
  }
  if(hall.active())return 'F';
  if(dorm.active())return dorm.letter();
  if(arena.active())return 'gym';
  const g=atlas?.current;
  if(g)for(const [id,[name,floor,i]] of Object.entries(inside121)){
   if(s.scene!==name||g.b.id!==name||g.level!==floor)continue;
   const p=g.poi[i];if(p&&Math.hypot(s.x/k-p[0],s.y/k-p[1])<=4)return id;
  }
  return '';
 }
 function go(id){
  if(!allowed()||s.ab?.active()||hall.modal)return false;
  if(inside121[id]){
   const [scene,level,i]=inside121[id],g=atlas?.floor(scene,level),p=g?.poi[i];
   if(!p)return false;
   if(atlas.relocate(g,p))return true;
   for(let r=.25;r<=2;r+=.25)for(let n=0;n<12;n++){
    const x=p[0]+r*Math.cos(n*Math.PI/6),y=p[1]+r*Math.sin(n*Math.PI/6);
    if(g.test(x*k,y*k)&&atlas.relocate(g,[x,y]))return true;
   }
   return false;
  }
  if(id==='gym'){arena.enter();return arena.active();}
  if(/^[A-H]$/.test(id)){dorm.arrive(id);return here()===id;}
  const t=s.data.targets[outside121[id]];if(!t)return false;
  for(let r=2;r<=10;r+=.5)for(let n=0;n<20;n++){
   const yaw=n*Math.PI/10,x=t.x+r*k*Math.sin(yaw),y=t.y+r*k*Math.cos(yaw);
   if(!s.clear(x,y,'campus'))continue;
   land(x,y,yaw);return true;
  }
  return false;
 }
 return {here,go};
}
