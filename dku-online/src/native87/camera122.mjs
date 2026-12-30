// Presentation only. The original view numbers in saves and the walk intent
// transmitted to Pond stay unchanged. Screenshots, dialogue and interiors
// temporarily own the camera, never the saved outdoor walking preference.
const storageKey='dku.walk-view122';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const viewChoices122=[
 ['first','第一人称','First person','第一','First','M2 16Q16 -3 30 16Q16 35 2 16Z M21 16A5 5 0 1 1 11 16A5 5 0 1 1 21 16'],
 ['follow','第三人称跟随','Third-person follow','跟随','Follow','M11 26V24Q11 18 16 18T21 24V26 M20 11A4 4 0 1 1 12 11A4 4 0 1 1 20 11 M8 5H4V10 M24 5H28V10 M4 22V27H8 M28 22V27H24'],
 ['over','俯视','Overhead','俯视','Above','M3 14L16 6L29 14L16 22Z M4 20L16 27L28 20 M15 14H17']
];
export function viewState122(s,j,steering,center,save){
  const outdoors=()=>s.scene==='campus'&&!s.ab?.active();
  const riding=()=>outdoors()&&s.ride120.mode!=='walk';
  const current=()=>j.view===4?s.eyeLevel?'first':'follow':'over';
  const snapshot=()=>({eye:s.eyeLevel,view:j.view,zoom:j.zoom});
  let walk,campus=outdoors(),ride='',over=0;
  function apply(q){
    s.eyeLevel=q.eye;j.view=q.view;j.zoom=q.zoom;
    if(j.view!==4)over=j.view;
    const o=steering()?.orbit;
    if(o)o.tilt=o.pitch=0;
    center();
  }
  function store(){
    try{
      localStorage.setItem(storageKey,JSON.stringify(walk));
      localStorage.setItem('dku.eye-level',walk.eye?'on':'off');
    }catch{} // Private windows retain in-session controls.
  }
  function restore(){
    ride='';campus=outdoors();walk=snapshot();
    if(!campus){walk.view=4;walk.zoom=1;}
    try{
      const q=JSON.parse(localStorage.getItem(storageKey));
      if(q&&typeof q.eye==='boolean'&&Number.isInteger(q.view)&&q.view>=0&&q.view<=4&&Number.isFinite(q.zoom))
        walk={eye:q.eye,view:q.view,zoom:clamp(q.zoom,.5,4)};
    }catch{}
    if(campus)apply(walk);
  }
  function sync(){
    const now=outdoors();
    if(!now){campus=false;ride='';return;}
    if(!campus){campus=true;apply(walk);}
    const next=riding()?s.ride120.mode:'';
    if(ride===next)return;
    if(!ride){
      walk=snapshot();store(); // Includes the user's wheel or pinch zoom.
    }
    ride=next;
    apply(ride?{eye:false,view:4,zoom:1}:walk);
  }
  function select(mode,preset=0){
    sync();
    const q={eye:mode==='over'?(campus?s.eyeLevel:walk.eye):mode==='first',
             view:mode==='over'?preset:4,zoom:1};
    if(campus)apply(q);
    if(!ride){walk=q;store();}
    save();
  }
  function zoom(){
    if(outdoors()&&!riding()&&!s.closeup&&!s.sight){walk=snapshot();store();}
  }
  function toggle(){
    if(j.view!==4)over=j.view;
    select(j.view===4?'over':s.eyeLevel?'first':'follow',over);
  }
  function cycle(){
    if(j.view===4)select(s.eyeLevel?'follow':'over');
    else if(j.view<3)select('over',j.view+1);
    else select('first');
  }
  restore();
  return {current,select,sync,toggle,cycle,restore,zoom,outdoors,
    preference:()=>campus?current():walk.view===4?walk.eye?'first':'follow':'over'};
}

export function viewBar122(views,L,canvas){
  const lens=document.getElementById('lens'),deck=lens.parentNode;
  const bar=document.createElement('div');
  bar.id='views122';bar.setAttribute('role','group');
  deck.append(bar);
  const buttons=viewChoices122.map(([id,,,,,path],i)=>{
    const b=id==='over'?lens:document.createElement('button');
    b.type='button';b.dataset.lens=id;
    b.setAttribute('aria-keyshortcuts',String(i+1)+(id==='over'?' T F8':''));
    if(b!==lens)b.onclick=()=>{
      if(!deck.hidden&&views.outdoors()){views.select(id);canvas.focus({preventScroll:true});}
    };
    bar.append(b);
    return b;
  });
  let previous='';
  return (show)=>{
    const active=show&&views.outdoors(),lang=L.state.lang,mode=views.current();
    const key=lang+mode+active;
    if(previous===key)return;
    previous=key;bar.classList.toggle('campus',active);
    if(!active){lens.removeAttribute('aria-pressed');return;}
    const zh=lang.startsWith('zh');
    bar.setAttribute('aria-label',L.script(zh?'室外视角':'Campus view'));
    viewChoices122.forEach(([id,cn,en,short,english,path],i)=>{
      const b=buttons[i],label=L.script(zh?cn:en);
      b.setAttribute('aria-pressed',String(mode===id));
      b.title=label+' · '+(i+1);b.setAttribute('aria-label',label);
      if(b.dataset.lang122!==lang||b.lastChild.textContent!==L.script(zh?short:english)){
        b.dataset.lang122=lang;
        b.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25"><path d="'+path+'"/></svg><span></span>';
        b.lastChild.textContent=L.script(zh?short:english);
      }
    });
  };
}

// 20 cm horizontal cells, with individual height bands for stairs, soffits
// and glass. The sparse, deduplicated row index occupies ~2 MB, regardless
// of how many outdoor regions are currently streamed.
export function columns122(raw){
  const v=new DataView(raw);
  if(v.getUint32(0)!==0x43414d31)throw Error('Campus camera geometry version');
  const cols=v.getUint16(4,true),rows=v.getUint16(6,true),n=v.getUint32(8,true);
  const x0=v.getFloat32(12,true),z0=v.getFloat32(16,true);
  const scale=1/v.getFloat32(20,true),low=v.getFloat32(24,true),rise=1/v.getFloat32(28,true);
  const ids=new Uint16Array(raw,32,n),start=32+4*Math.ceil(n/2);
  const index=new Int32Array(cols*rows).fill(-1);
  for(let i=0;i<n;i++)index[ids[i]]=i*32;
  const lookup=new Uint16Array(raw,start,n*32),bits=new Uint32Array(raw,start+n*64);
  function blocked(x,y,z){
    const h=Math.floor((y-low)*rise);
    if(h<0||h>31)return false;
    const u=Math.floor((x-x0)*scale),w=Math.floor((z-z0)*scale);
    if(u<0||w<0||u>=cols*32||w>=rows*32)return false;
    const base=index[(w>>5)*cols+(u>>5)];
    return base>=0&&!!(bits[(lookup[base+(w&31)]<<5)+(u&31)]&(1<<h));
  }
  // Extra side probes anticipate the next corner without letting a
  // distant wall beside the player push the centre eye inside the avatar.
  function sweep(x,y,z,sin,cos,angle,range,soft=true){
    const flat=Math.cos(angle),dy=Math.sin(angle);
    let limit=range;
    function line(lateral,bias){
      const ax=x+lateral*cos,az=z-lateral*sin;
      const ux=sin*flat,uz=cos*flat;
      for(let d=.08;d<limit+.20-bias;d+=.085){
        if(!blocked(ax+ux*d,y+dy*d,az+uz*d))continue;
        let lo=d-.085,hi=d;
        for(let i=0;i<4;i++){
          const m=(lo+hi)*.5;
          if(blocked(ax+ux*m,y+dy*m,az+uz*m))hi=m;
          else lo=m;
        }
        limit=Math.min(limit,Math.max(0,lo-.16+bias));
        break;
      }
    }
    line(0,0);line(.085,.035);line(-.085,.035);
    if(soft&&limit>0)limit=clearance(x,y,z,sin,cos,angle,limit);
    return limit;
  }
  function bounds(x,z,sx,sz,pad){
    const left=Math.max(0,Math.floor((x-x0+Math.min(0,sx)-pad)*scale));
    const right=Math.min(cols*32-1,Math.floor((x-x0+Math.max(0,sx)+pad)*scale));
    const near=Math.max(0,Math.floor((z-z0+Math.min(0,sz)-pad)*scale));
    const far=Math.min(rows*32-1,Math.floor((z-z0+Math.max(0,sz)+pad)*scale));
    return {left,right,near,far};
  }
  // A roof can end above the pivot while the boom is still under it.
  // Limit the lift over the entire arm. Expand the low cells by a linear
  // clearance margin so crossing a 20 cm cell does not change the view in
  // a single frame. Solid walls are handled by the full ray sweeps.
  function headroom(x,y,z,sin,cos,back){
    // Look ahead when the camera is retracted so the headroom does
    // not depend on the last few centimetres of the shortened arm.
    back=Math.max(1.7,back);
    const band=Math.max(0,Math.floor((y-low)*rise));
    let cap=2.79;
    if(band>31)return cap;
    const sx=sin*back,sz=cos*back;
    const edge=Math.SQRT1_2/scale+.11,slope=1.14;
    const pad=edge+(cap-.61)/slope;
    const {left,right,near,far}=bounds(x,z,sx,sz,pad);
    for(let w=near;w<=far;w++){
      const dz=z0+(w+.5)/scale-z;
      for(let u=left;u<=right;u++){
        const base=index[(w>>5)*cols+(u>>5)];
        if(base<0)continue;
        const mask=bits[(lookup[base+(w&31)]<<5)+(u&31)]&(-1<<band);
        if(!mask)continue;
        const h=low+(31-Math.clz32(mask&-mask))/rise-y-.18;
        if(h<.61||h>=cap)continue;
        const dx=x0+(u+.5)/scale-x;
        const d=clamp(dx*sin+dz*cos,0,back);
        const a=dx-d*sin,b=dz-d*cos;
        const gap=Math.max(0,Math.sqrt(a*a+b*b)-edge);
        cap=Math.min(cap,h+gap*slope);
      }
    }
    return cap;
  }
  // Bound the camera's reach by the angular distance to every nearby
  // occupied voxel, not only the narrow ray through the centre pixel.
  // Each voxel contributes continuously as a corner passes the arm.
  function clearance(x,y,z,sin,cos,angle,wanted){
    const flat=Math.cos(angle),vx=sin*flat,vz=cos*flat,vy=Math.sin(angle);
    // Metres. Include half a cell diagonal and the near-plane guard.
    const guard=.36,radius=.30,length=wanted+guard,sx=vx*length,sz=vz*length;
    const grow=1.45,spread=3.72;
    // A voxel at radius r can influence the arm out to a chord of
    // radius+(length-r)/(grow+spread/r). Bound the scan by its maximum.
    const centre=(Math.sqrt(spread*(spread+grow*length))-spread)/grow;
    const pad=radius+(length-centre)/(grow+spread/centre);
    const {left,right,near,far}=bounds(x,z,sx,sz,pad);
    const lo=Math.max(0,Math.floor((y+Math.min(0,vy*length)-pad-low)*rise));
    const hi=Math.min(31,Math.floor((y+Math.max(0,vy*length)+pad-low)*rise));
    if(lo>hi)return wanted;
    const levels=(-1<<lo)&(0xffffffff>>>(31-hi));
    let limit=length;
    for(let w=near;w<=far;w++){
      const dz=z0+(w+.5)/scale-z;
      for(let u=left;u<=right;u++){
        const base=index[(w>>5)*cols+(u>>5)];
        if(base<0)continue;
        let mask=bits[(lookup[base+(w&31)]<<5)+(u&31)]&levels;
        if(!mask)continue;
        const dx=x0+(u+.5)/scale-x;
        const h2=dx*dx+dz*dz;
        if(h2>limit*limit)continue;
        const hdot=dx*vx+dz*vz;
        while(mask){
          const cell=31-Math.clz32(mask&-mask);mask&=mask-1;
          const dy=low+(cell+.5)/rise-y;
          const r2=h2+dy*dy;
          if(r2>limit*limit)continue;
          const r=Math.sqrt(r2);
          if(r<.01)return 0;
          const dot=hdot+vy*dy;
          // Chord from this centre to the viewing ray at equal radius.
          const gap=Math.sqrt(Math.max(0,2*(r2-r*dot)));
          const angleCost=(grow+spread/r)*Math.max(0,gap-Math.min(radius,.72*r));
          limit=Math.min(limit,r+angleCost);
          if(limit<=guard)return 0;
        }
      }
    }
    return limit===length?wanted:limit-guard;
  }
  return {blocked,sweep,headroom,bytes:raw.byteLength+index.byteLength};
}

export async function loadColumns122(art){
  const res=await art('pack/camera122.bin');
  if(!res.ok)throw Error('Camera surfaces '+res.status);
  return columns122(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}


// When backing through a glazed vestibule, track along the clear opening.
// The player may still walk beside the return of the screen. Moving the
// optical pivot (never the walk intent) avoids a 4 m cut to first person.
const passages=new WeakMap();
function vestibules(g){
  if(passages.has(g))return passages.get(g);
  const gaps=[];
  for(const [i,door] of (g.doors||[]).entries()){
    const point=g.entries[i];
    if(!point)continue;
    const {dx,dy}=door;
    if(Math.abs(dx)+Math.abs(dy)!==1)continue;
    const [x,z]=point;
    const glass=[];
    for(const [a,b,c,d,type] of g.f.walls||[]){
      if(type!=='glass'||(a-c)*dx+(b-d)*dy!==0)continue;
      const depth=(x-a)*dx+(z-b)*dy;
      if(depth<.6||depth>5.5)continue;
      const l=(a-x)*dy-(b-z)*dx,r=(c-x)*dy-(d-z)*dx;
      glass.push([depth,Math.min(l,r),Math.max(l,r)]);
    }
    for(const [depth,,left] of glass)for(const [h,right] of glass){
      if(depth!==h||left>-.55||right<.55||right-left<1.8||right-left>5)continue;
      gaps.push({x,z,dx,dy,depth,left,right});
    }
  }
  passages.set(g,gaps);
  return gaps;
}
export function shoulder122(g,aim,sin,cos,wanted,aspect){
  if(!g||g.level||g.f.dome)return;
  const ramp=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
  for(const {x,z,dx,dy,depth,left,right} of vestibules(g)){
    const front=-dx*sin-dy*cos;
    if(front<.66)continue;
    const d=(aim.x-x)*dx+(aim.z-z)*dy+depth;
    const u=(aim.x-x)*dy-(aim.z-z)*dx;
    if(d<-.1||d>2.96||u<left-2.1||u>right+2.1)continue;
    const cross=u+d*(sin*dy-cos*dx)/front;
    // Ease the lens towards the jamb as the shoulders move further
    // sideways. A hard clamp would freeze the parallax on the last metre.
    const slide=t=>t<=0?0:t-.54+.54/(1+t/.54+.5*(t/.54)**2);
    const radius=Math.min(1.24,(right-left)/2);
    const move=slide(left+radius-cross)-slide(cross-right+radius);
    const span=Math.min(1.65,.36*aspect*wanted);
    const weight=ramp((d+.1)/.35)*ramp((2.96-d)/1.74)*ramp((front-.66)/.26);
    const du=clamp(move,-span,span)*weight;
    if(Math.abs(du)<.001)continue;
    // Do not pan the pivot through any jamb or wall on either side.
    for(let i=1;i<=5;i++){
      const t=du*i/5;
      if(!g.test((aim.x+dy*t)*g.k,(aim.z-dx*t)*g.k))return;
    }
    aim.x+=dy*du;aim.z-=dx*du;return;
  }
}

// Slide the eye above the shoulders when the requested angle hits a wall.
// Keep feet in frame and preserve yaw, including when turning in a doorway.
// A second sweep clips the raised position under real projecting roofs.
export function follow122(field,s,focus,sin,cos,angle,wanted,previous,snap,dt){
  const {x,y,z}=focus;
  const probe=(a,d,soft)=>field?field.sweep(x,y,z,sin,cos,a,d,soft):
    fallbackSweep122(s,x,z,sin,cos,a,d);
  const target=probe(angle,wanted,true);
  // Never filter through an obstacle. Only the release has inertia.
  const depth=snap?target:Math.min(target,previous+(target-previous)*(1-Math.exp(-dt*7.5)));
  const t=1-clamp((depth-.12)/3.18,0,1),lift=t*t*(3-2*t);
  let back=depth*Math.cos(angle),up=depth*Math.sin(angle);
  let lead=0;
  if(lift>0){
    // Prefer a short elevated third-person shot to cutting through glass.
    // The arc rises inside the vertical column already cleared by the walk.
    const height=field?.headroom?.(x,y,z,sin,cos,back)??2.79;
    const ceiling=probe(Math.PI/2,height,false);
    up+=lift*Math.min(2.63,Math.max(0,ceiling-up));
    const elevation=Math.atan2(up,back);
    const length=Math.hypot(up,back);
    const room=probe(elevation,length,false);
    if(room<length){back*=room/length;up*=room/length;}
    lead=lift*.23;
  }
  return {depth,back,up,lead,eye:Math.hypot(back,up)<.70};
}
// At a stair return the normal boom may shrink to the width of a step.
// Raise the eye in the same clear column instead of cutting back and forth
// between a face camera and a full-body camera at every quarter turn.
// Sweep again along the new arm to catch the slab and underside above it.
export function landingView122(depth,angle,probe,weight=1){
  const t=clamp((2.83-depth)/2.24,0,1),lift=t*t*(3-2*t)*weight;
  let back=depth*Math.cos(angle);
  const up=depth*Math.sin(angle),height=up+lift*Math.max(0,1.76-up);
  const ratio=x=>{
    const r=Math.hypot(x,height);
    return r>0?clamp(probe(Math.atan2(height,x),r)/r,0,1):0;
  };
  let k=ratio(back);
  // When a padded grid corner limits the last centimetres of travel,
  // retract the horizontal component first. A ceiling must still limit
  // the new arm. Do not cut to the face and back while crossing a seam.
  if(k<.946&&back<.85&&lift>.82){
    const blend=clamp((.946-k)/.52,0,1)*clamp((.85-back)/.55,0,1)*clamp((lift-.82)/.14,0,1);
    back*=1-blend;
    k=ratio(back);
  }
  const lead=.41*lift,drop=.245*lift;
  if(Math.hypot(back,height)*k<.91||height*k<.54&&back*k<.96)return null;
  return {lead,drop,angle:Math.atan2(height*k+drop,back*k+lead),
   reach:Math.hypot(height*k+drop,back*k+lead)};
}
function fallbackSweep122(s,x,z,sin,cos,angle,wanted){
  const [u,v,e,f]=s.data.anchor,k=s.data.meterScale;
  for(let d=.1;d<wanted+.14;d+=.1){
    const b=d*Math.cos(angle);
    if(!s.clear(u+(x+sin*b-e)*k,v+(z+cos*b-f)*k))return Math.max(0,d-.18);
  }
  return wanted;
}

// Use a single stationary screen-space threshold through all layers of an
// orthographic cutaway. A stack of roof, flashing and glazing should feather
// as one surface. The outer radius never exceeds the depth pre-pass guard.
// The central 60% remains completely clear, including hands and board.
export const openingMask122=`
  bool cutPixel122(vec2 projected, float radius){
    vec2 offset122=projected*vec2(1.,.875);
    float d122=dot(offset122,offset122)/(radius*radius);
    if(d122<=.36)return true;
    if(d122>=1.)return false;
    float pixel122=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005838))));
    return pixel122>smoothstep(.36,1.,d122);
  }
`;

// The survey overlays use standard Three materials. Install the same local
// opening as the campus surface program, including on the warm-up proxies.
// Do not globally hide roofs, change their lighting or open distant walls.
export function openRoof122(mat,uniform){
  if(!uniform||mat.userData.roof122)return;
  const base=mat.onBeforeCompile,signature=mat.customProgramCacheKey();
  mat.userData.roof122=true;
  mat.customProgramCacheKey=()=>signature+'|opening122';
  mat.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    shader.uniforms.opening122=uniform;
    shader.vertexShader='varying vec3 survey122;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'survey122=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    shader.fragmentShader='uniform vec4 opening122;varying vec3 survey122;\n'+openingMask122+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
      if(opening122.w>0.&&survey122.y>opening122.y-.774){
        vec3 q=mat3(viewMatrix)*(survey122-opening122.xyz);
        if(q.z>-.035&&cutPixel122(q.xy,opening122.w))discard;
      }`);
  };
}
