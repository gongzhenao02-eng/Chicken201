export const size=128,layers=12;
export const pixelHash='7067a09c02d4ba2f93ef47dd540536944cd7fe984431bf83db95703fe0abb3f5';
const length=size*size*layers*2;

// The original deterministic branch brush is both the offline source and
// the recovery path for older caches. In a browser yield between arms.
export async function paintLeaves117(cooperative=false){
  let deadline=cooperative?performance.now()+3:Infinity;
  const pixels=new Uint8Array(length);
  let state=1787201;
  function rnd(){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return state/4294967296;
  }
  for(let layer=0;layer<layers;layer++){
    const start=size*size*layer;
    const narrow=layer>=4&&layer<8, fork=layer>=8;
    const count=narrow?42:fork?28:34;
    function blade(x,y,angle,r,w,shade){
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const a=Math.abs(r*dx)+Math.abs(w*dy),b=Math.abs(r*dy)+Math.abs(w*dx);
      const hi=Math.min(size-2,y+b),end=Math.min(size-2,x+a);
      for(let j=Math.max(1,Math.ceil(y-b));j<=hi;j++){
        for(let i=Math.max(1,Math.ceil(x-a));i<=end;i++){
          const v=((i-x)*dx+(j-y)*dy)/r;
          const h=((i-x)*dy-(j-y)*dx)/w;
          const lobe=fork?.089*Math.sin(16*v):0;
          if(v*v+h*h>1.+lobe)continue;
          const id=2*(start+j*size+i);
          const intensity=shade*(1.+.09*v+.113*h+.19*(1.-Math.min(1.,Math.abs(h)*6.)));
          pixels[id]=Math.min(255,Math.round(intensity*161));
          pixels[id+1]=255;
        }
      }
    }
    for(let arm=0;arm<count;arm++){
      if(cooperative&&performance.now()>=deadline){
        if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
        else await new Promise(done=>setTimeout(done,0));
        deadline=performance.now()+3;
      }
      const phase=arm*2.39996323+layer*.187+.26*rnd();
      const dx=Math.cos(phase),dy=Math.sin(phase);
      const reach=(arm<count*.6?37:17)+(arm<count*.6?19:24)*rnd();
      const branch=.52+.52*rnd()+Math.sin(4.38*phase)*.083;
      const bend=16*(rnd()-.5);
      blade(64+dx*reach*.44,64+dy*reach*.44,phase,reach*.49,.77,.476);
      for(let j=0;j<10;j++){
        const t=(j+.9)/10;
        const side=j%2===0?1:-1;
        const spread=(.86-t*.58)*side*(5.+rnd()*7)+t*t*bend;
        const x=64+dx*t*reach-dy*spread;
        const y=64+dy*t*reach+dx*spread;
        const angle=(narrow?-1.57+.36*dx:phase)+side*(.38+.91*rnd());
        const shade=branch*(.723+.366*t+.307*rnd());
        blade(x,y,angle,(narrow?6.6:4.1)+2.93*rnd(),
              (narrow?1.21:fork?3.77:2.36)+1.821*rnd(),shade);
        blade(x+4.1*side*dx,y+3.66*dy,angle-.71,3.51+2.47*rnd(),
              narrow?1.1:1.813+.529*rnd(),shade*1.077);
      }
    }
  }
  return pixels;
}

// The web, installed and file:// clients share the same small compressed
// asset. Decode into a fixed-size buffer and check the source pixels before
// uploading them. A missing or partially updated asset is recoverable.
export async function readLeaves117(art){
  if(!globalThis.DecompressionStream)return null;
  try{
    const response=await art('pack/leaf-mask117.bin');
    if(!response.ok)return null;
    const stream=new Blob([await response.arrayBuffer()]).stream()
      .pipeThrough(new DecompressionStream('gzip'));
    const reader=stream.getReader(),pixels=new Uint8Array(length);
    let cursor=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(cursor+value.length>length){await reader.cancel();return null;}
      pixels.set(value,cursor);cursor+=value.length;
    }
    if(cursor!==length)return null;
    if(globalThis.crypto?.subtle){
      const digest=await crypto.subtle.digest('SHA-256',pixels);
      const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      if(hash!==pixelHash)return null;
    }
    return pixels;
  }catch{return null;}
}

// Start with the geometry. A slow or disconnected request must never gate
// the first frame indefinitely. Consume the result at the material stage.
export function warmLeaves117(art){
  const flight=readLeaves117(art);
  return async()=>{
    let timer;
    const timeout=new Promise(done=>{timer=setTimeout(done,24,null);});
    const pixels=await Promise.race([flight,timeout]);
    clearTimeout(timer);
    return pixels??paintLeaves117(true);
  };
}
