// Exterior thresholds, in campus metres. The profile is shared by the
// rendering mesh and the soles, including the tapered ends of the aprons.
// Stationing follows court47, approaches47, innovation65 and districts50.
const runs=[
  // centre X, width, [Z, elevation] in walking order
  [-73.226,9.30,[[78.16,.041],[79.38,.004]]],
  [-80.50,1.788,[[80.75,.047],[81.51,.004]]],
  [-149.547,11.86,[[157.47,.045],[161.572,.045],[162.32,.004]]],
  [-59.93,2.646,[[113.68,.004],[114.236,.069],[115.375,.069]]],
  [-59.93,2.382,[[124.375,.055],[124.92,.004]]],
  [-202.125,2,[[146.625,.055],[147.17,.004]]],
  // IMG_4991. Seven courses from the east recess to the walk.
  [-55.047,3.723,[[147.916,.059],[149.596,.059]]],
  // Close the open face below the long slot drain. The original arcade
  // supplies the rest of the walking surface at 77 mm.
  [-104,71.976,[[112.20,.004],[112.7765,.077]]]
];
const sat=t=>Math.max(0,Math.min(1,t));
const blend=t=>sat(t)**2*(3-2*sat(t));

// The old 25 cm interpolation sometimes straddled two risers. Keep the
// eased contact zone inside the nosing, leaving the tread itself flat.
function steps(d,top,rise,going,count,lip){
  const station=(d-lip)/going;
  const n=Math.round(station);
  const down=n+blend(.5+(station-n)*going/.042);
  return top-rise*Math.max(0,Math.min(count,down));
}

export function approachLevel(x,z){
  if(x< -205 || x> -53 || z< -32 || z>171.25)return;
  // R42 stops at the start of the curved loop height field.
  if(z>168.6 && z<171.25 && Math.abs(x+148.842)<3.0)return .077;
  // The east pool walk sits on the original AB plaza, below the slim
  // transverse grates. Do not bounce the camera over individual slats.
  if(z>=-8.805 && z<=70.8 && x>=-58.81 && x< -56.5)return .022;
  if(z>=78){
    for(const [axis,width,profile] of runs){
      if(Math.abs(x-axis)>width*.5 || z<profile[0][0])continue;
      for(let i=1;i<profile.length;i++){
        const [end,b]=profile[i];
        if(z>end)continue;
        const [start,a]=profile[i-1];
        return a+(b-a)*(z-start)/(end-start);
      }
    }
  }
  if(z<0){
    if(x< -59.16 || x> -53.56)return;
    if(z>=-31.79 && z< -26.55)return .64-.60*(x+59.16)/5.6;
    if(z>=-26.55 && z< -17.317)return steps(x+59.16,.64,.15,1.4,4,.025);
  }else if(z>=72 && z<84){
    if(Math.abs(x+80.50)<.894 && z>=74.5 && z<=80.75)return .64-.593*(z-74.5)/6.25;
    if(Math.abs(x+73.226)<4.49 && z>75.3 && z<=78.16)return steps(z-75.36,.64,.15,.7,4,.025);
    if(z>78.16 && z<83.4 && x>=-80.2 && x< -68.45)return .004;
    if(Math.abs(x+80.5)<.89 && z>81.51)return .004;
  }else if(z>=112 && z<125){
    if(Math.abs(z-113.625)<=2.5){
      const d=x< -148?-156.125-x:x+141.625;
      if(d>=0 && d<=1.55)return steps(d,.575,.13,.5,4,.037);
    }
    if(z>=112.7765 && z<116.1755 && Math.abs(x+104)<35.988)return .077;
    if(Math.abs(x+59.93)<1.191){
      if(z>=115.375 && z<116.92)return steps(116.875-z,.575,.13,.5,4,.037);
      if(z>=116.92 && z<=119.375)return Math.abs(z-118.377)<.402 && Math.abs(x+59.93)<1.022?.595:.575;
      if(z>119.375 && z<=124.375)return .575-.104*(z-119.375);
    }
    if(Math.abs(x+201.55)<1.27 && z>118.33 && z<119.93)return steps(119.875-z,.575,.13,.5,4,.037);
  }else if(z>=131 && z<147){
    if(Math.abs(z-133.79)<1.68 && x> -204.94 && x< -203.08)
      return x< -204.68?.004:steps(-203.125-x,.575,.13,.5,4,.037);
    if(Math.abs(x+200.25)<.875 && z>137.58 && z<139.17)return steps(z-137.625,.575,.13,.5,4,.037);
  }else if(z>=149.39 && z<=157.47){
    if(Math.abs(z-150.805)<1.395 && x>=-143.59 && x<=-141.7)
      return x> -142.03?.004:steps(x+143.59,.68,.125,.375,5,.037);
    if(Math.abs(x+149.547)<5.95){
      if(z>=154.73)return steps(z-154.77,.68,.106,.45,6,.046);
      return Math.abs(x+149.547)<4.797 && Math.abs(z-151.384)<.84?.696:.671;
    }
  }
}

export function installApproaches(T,model,finishes){
  const material=finishes.relief(62);
  for(const [axis,width,profile] of runs){
    const p=[],c=[],indices=[];
    function quad(a,b,d,e,value){
      const i=p.length/3;
      p.push(...a,...b,...d,...e);
      indices.push(i,i+1,i+2,i,i+2,i+3);
      for(let j=0;j<4;j++)c.push(value,value,value);
    }
    const left=axis-width/2,right=axis+width/2;
    const foot=([x,,z])=>[x,-.012,z];
    for(let i=1;i<profile.length;i++){
      const [z,h]=profile[i-1],[end,y]=profile[i];
      const a=[left,h,z],b=[left,y,end],d=[right,y,end],e=[right,h,z];
      quad(a,b,d,e,.36);
      quad(a,foot(a),foot(b),b,.174);
      quad(d,foot(d),foot(e),e,.174);
      if(i===1)quad(e,foot(e),foot(a),a,.184);
      if(i===profile.length-1)quad(b,foot(b),foot(d),d,.184);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    mesh.name='Entrance apron '+axis+' / '+profile[0][0];
    model.add(mesh);
  }
}
