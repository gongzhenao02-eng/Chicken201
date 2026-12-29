// Dimensions come from the existing Academic Building plan. Coordinates are
// world metres. Neither this module nor the gait solver mutates navigation.
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export function stairStrip(paths,x,z,floor){
  for(const f of paths||[]){
    if(Math.abs(z-f.z)>f.width*.5||Math.abs(treadHeight(f,x)-floor)>.38)continue;
    const u=(x-f.path[0][0])*f.dir, length=(f.path[3][0]-f.path[0][0])*f.dir;
    if(u>-.64&&u<length+.64)return f;
  }
  return null;
}
export function treadHeight(f,x){
  const [[start,h0],[p,h1],[q],[end,h2]]=f.path,d=f.dir;
  if((x-start)*d<0)return h0;
  if((x-p)*d<0)return h0+(h1-h0)*(1+Math.floor((x-start)*d/f.depth))/f.count+.002;
  if((x-q)*d<0)return h1;
  if((x-end)*d<0)return h1+(h2-h1)*(1+Math.floor((x-q)*d/f.depth))/f.count+.002;
  return h2;
}
function centre(f,x){
  const [[start],[p],[q],[end]]=f.path,d=f.dir;
  // Quantize the middle of the outsole, not the ankle. Leave both edges of
  // the tread clear. Permit an ordinary continuous stride across the landing.
  for(const [a,b] of [[start,p],[q,end]]){
    const u=(x-a)*d/f.depth;
    if(u>=0&&u<f.count)return a+d*f.depth*(Math.floor(u+.000001)+.5);
    if(u>-.5&&u<0)return a-d*f.depth*.5;
    if(u>=f.count&&u<f.count+.5)return b+d*f.depth*.5;
  }
  return x;
}

export function planTread(f,origin,scale,ax,hx,q,gait){
  const forward=hx>0?1:-1;
  const amount=ease((Math.abs(hx)-.65)/.32);
  // Bias toward the low edge of each tread. The toe bends at heel lift and
  // a taller avatar may have a sole longer than the available tread width.
  const shift=.05*hx*scale+f.dir*(.013+Math.max(0,scale-1)*.153);
  if(!gait||!amount)return {x:ax,clearance:0};
  // Two rises per brisk step. The stride clock advances by post-collision
  // distance, so these world-space endpoints remain stable during stance.
  const stride=4*f.depth*forward;
  const start=origin.x+(.26-q)*stride;
  const a=centre(f,start),b=centre(f,start+stride);
  const h=treadHeight(f,a),end=treadHeight(f,b);
  // q wraps to the next foothold just before full contact at .955. Lift
  // before crossing an uphill riser, and clear it before dropping downhill.
  const t=Math.min(1,Math.max(0,(q-.505)/.45));
  const floor=h+(end-h)*(end>h?ease(t/(end-h<.22?.41:.61)):ease((t-.4)/.6));
  const progress=end>h?ease((t-.163)/.837):end<h?ease(t/.902):ease(t);
  const x=a+(b-a)*progress-shift;
  const clearance=(floor-origin.y+.135*Math.sin(Math.PI*t))/scale;
  return {x:ax+(x-ax)*amount,clearance,amount,t};
}
