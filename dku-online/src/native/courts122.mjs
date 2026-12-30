// The red, diagonal porches face the *courts*, not the streets. Survey
// frame (east,south,yaw,span) follows fronts51.CANTILEVERS. The last two
// numbers locate the actual pair of leaves in fronts51.lobby / courts67.lounge.
const survey={
  A:[213.25,-94.26,-2.76,7.5,0,-2.584],
  B:[221.46,-115.03,-.32,9,-.36,-2.946],
  C:[225.0995,-176.8035,-2.736738,7.04,0,-2.584],
  D:[210.66,-202.65,-.32,7.3,.095,-2.946],
  E:[81.53,-88.93,2.68,8.4,0,-2.584],
  F:[71.83,-110.1305,.436588,7.74,0,-2.584],
  G:[81.5595,-167.598,2.729203,8.21,0,-2.584],
  H:[84.39,-192.73,.44,7.7,.18,-2.946]
};

export function courts(data){
  const [a,b,e,f]=data.anchor,k=data.meterScale;
  return Object.entries(survey).map(([letter,[east,south,t,span,offset,leaf]])=>{
    const nx=Math.sin(t),nz=Math.cos(t);
    const cx=a+(east-e)*k,cy=b+(south-f)*k;
    const at=(u,d)=>({x:cx+(u*nz+d*nx)*k,y:cy+(d*nz-u*nx)*k});
    const local=(x,y)=>[((x-cx)*nz-(y-cy)*nx)/k,((x-cx)*nx+(y-cy)*nz)/k];
    return {letter,nx,nz,span,leaf,offset,at,local,cx,cy,
      ...at(offset,leaf+1.04),point:at(offset,leaf+2.56),half:1.03*k};
  });
}

// Bake once with the other solo solids and navigation seams. Close the
// glass returns as far as the old solid wall, including raster diagonals.
// Leave the through path under each projecting canopy and the door mat open.
export function courtSolids(data,block){
  for(const bay of courts(data)){
    const radius=Math.ceil(11*data.meterScale);
    for(let y=Math.round(bay.cy)-radius;y<=bay.cy+radius;y++)
      for(let x=Math.round(bay.cx)-radius;x<=bay.cx+radius;x++){
        const [u,d]=bay.local(x,y);
        const glass=Math.abs(u)<=bay.span/2+.37&&d<bay.leaf+.46&&d>=-9.45;
        const foot=Math.hypot(Math.abs(u)-(bay.span/2-.89),d+.837)<.62;
        if(glass||foot)block(x,y);
      }
  }
}

// A save in a former glass pocket must return to the daylight side, even
// if the closest free cell behind the wall belongs to another lane.
export function courtRecovery(data,save,clear){
  for(const bay of courts(data)){
    const [u,d]=bay.local(save.x,save.y);
    if(Math.abs(u)>bay.span/2+.38||d< -9.46||d>bay.leaf+.47)continue;
    // Start on the same centreline as an ordinary exit. The nearest open
    // pixel can leave an old first-person save facing the fixed pane next
    // to the handle. Test the whole strip, including both sides of the mat.
    const open=p=>clear(Math.round(p.x),Math.round(p.y));
    if([1.15,1.52,2.06,2.56,3.1,3.7].every(z=>open(bay.at(bay.offset,bay.leaf+z)))){
      Object.assign(save,bay.point);
      if(typeof save.last==='string')save.last='';
      if(typeof save.lock==='string')save.lock='';
      return true;
    }
    let best=Infinity,landing=null;
    for(let i=-8;i<=8;i++)for(const depth of [1.34,1.84,2.56,3.5,4.3]){
      const p=bay.at(i*.32,bay.leaf+depth);
      const dd=(p.x-save.x)**2+(p.y-save.y)**2;
      if(dd<best&&clear(Math.round(p.x),Math.round(p.y))){best=dd;landing={x:Math.round(p.x),y:Math.round(p.y)};}
    }
    if(landing){Object.assign(save,landing);return true;}
  }
  return false;
}
