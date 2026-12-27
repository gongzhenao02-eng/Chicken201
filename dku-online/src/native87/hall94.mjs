import * as T from 'three';
import {mapTexture} from './public-assets.mjs';
import {sections,westDoor,windowYaw,gallerySeats} from './gallery94.mjs';
import {westPoint,westMaterial,westRoom,westArt,lakeMap} from './annex108.mjs';
import {identities} from './names110.mjs';

import {cornice118,finish118} from './salon118.mjs';
const F=identities.F;

// Single pass for the architecture. Wall washers, skylight and stone highlights
// use the same gallery-space coordinates on every slab. No shadow-map pass.
function plaster(){
  return new T.ShaderMaterial({uniforms:{light94:{value:0},night94:{value:0},observer118:{value:new T.Vector2()}},
    vertexShader:`
      varying vec3 base,vP,N;
      void main(){
        base=instanceColor;
        vec4 p=instanceMatrix*vec4(position,1.);
        vP=p.xyz; N=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 base,vP,N;
      uniform float light94,night94;
      ${finish118}
      void main(){
        float z=-vP.z,x=abs(vP.x),y=vP.y;
        float dz=abs(mod(z-(z>47.?50.:8.)+3.,6.)-3.);
        float ceiling=z<5.?3.2:z<23.?4.6:z<47.?5.2:z<65.?4.6:z<70.?3.5:6.6;
        float wash=exp(-.61*dz*dz-.33*(y-2.37)*(y-2.37));
        float stain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        vec3 lamp=vec3(1.,.825,.556);
        vec3 diffuse=vec3(.51,.534,.61)+lamp*(wash*.89+.18)*(.72+.28*abs(N.x));
        if(z>65.){
          float last=exp(-.061*x*x-.059*pow(abs(y-2.75),2.));
          diffuse=vec3(.49,.59,.83)+lamp*(.22+.69*last)+vec3(.22,.53,1.)*(light94+.15*night94);
        }
        float ao=.56+.44*smoothstep(0.,.72,min(abs(y-ceiling),y));
        vec3 colour=base*diffuse*ao;
        if(y<.018&&N.y>.6){
          vec2 tile=abs(fract(vP.xz/vec2(1.25,1.5))-.5);
          float seam=smoothstep(.492,.5,max(tile.x,tile.y));
          float pool=exp(-.44*dz*dz-1.37*(x-2.1)*(x-2.1));
          float glow=exp(-.17*pow(abs(x-1.56),2.)-.14*pow(abs(z-81.),2.));
          colour=base*(.54+.43*pool+.22*wash)*(1.-.15*seam)+lamp*(.082*pool+.032*glow);
          if(z>70.)colour+=vec3(.015,.052,.14)*glow;
          if(z>40.&&z<49.)colour+=mix(vec3(.23,.19,.12),vec3(.01,.05,.16),night94)*exp(-.22*pow(abs(z-44.-vP.x*.31),2.));
        }
        if(y>ceiling-.05)colour=base*.85;
        colour=finishSalon118(colour,z,x,y,ceiling,wash,lamp);
        colour+=vec3((stain-.5)*.004);
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`});
}

export function hall94(world,s,j,renderer=null){
  const g=s.gallery,root=new T.Group(),loader=new T.TextureLoader();
  const boxes=[],balls=[],m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),scale=new T.Vector3();
  const gold=0xcca465,oak=0x986740,red=0x872f26,ink=0x162c53;
  let built=false,hung=false,disposed=false,windowFace,starWindow,windowFailed,windowPending=false;
  const paint=plaster(),frames=[],pending=new Set(),flares=[];
  let west=null,westPaint,secret,westHung=false;
  let lastX,lastZ,lastQuality,rescan=true;
  const resources=new Set(),residents=[];
  // The easel, lights, gallery labels and seals never belong to a stand-in.
  function person(parent,material,key,x,z,yaw,height,build){
    flush(parent,material);
    const fallback=new T.Group();parent.add(fallback);
    build();flush(fallback,material);
    residents.push({key,position:new T.Vector3(x,0,-z),yaw,height,meshes:[fallback]});
  }
  const keep=a=>{resources.add(a);return a;};
  const angles=new T.Euler(),pigment=new T.Color();
  function solid(set,c,x,y,z,w,h,d,ry=0,rz=0,rx=0){
    q.setFromEuler(angles.set(rx,ry,rz,'YXZ'));
    set.push([m.compose(v.set(x,y,-z),q,scale.set(w,h,d)).clone(),c]);
  }
  const box=(...a)=>solid(boxes,...a),orb=(...a)=>solid(balls,...a);
  const plane=keep(new T.PlaneGeometry(1,1));
  function image(tex,x,y,z,w,h,r=0,parent=root){
    const mat=keep(new T.MeshBasicMaterial({map:tex,toneMapped:false,color:tex?0xffffff:0x37344a}));
    const p=new T.Mesh(plane,mat);p.scale.set(w,h,1);p.position.set(x,y,-z);p.rotation.y=r;parent.add(p);return p;
  }
  // Repaint only the signs on a language change. Keep the existing meshes,
  // canvas textures, high-resolution artwork and lazy west wing intact.
  let language=j.lang;
  const signs=[];
  const local=value=>Array.isArray(value)?value[language==='zh'?0:1]:value;
  function label(text,x,y,z,w,h,r=0,small='',parent=root){
    const el=document.createElement('canvas');
    // A west label spans less than a metre. Keep its backing store small.
    el.width=parent===root?768:480;el.height=parent===root?232:145;
    const ctx=el.getContext('2d');
    if(parent!==root)ctx.scale(.625,.625);
    const tex=keep(new T.CanvasTexture(el));tex.colorSpace=T.SRGBColorSpace;
    function draw(){
      const title=local(text),caption=local(small);
      ctx.fillStyle='#2b2b30';ctx.fillRect(0,0,768,232);
      ctx.strokeStyle='#c79b54';ctx.lineWidth=5;ctx.strokeRect(6,6,756,220);
      ctx.fillStyle='#ffe5ab';ctx.font='bold 64px Georgia,serif';ctx.textAlign='center';
      // Long English titles break at the space nearest the centre.
      const mid=Math.floor(title.length/2),a=title.lastIndexOf(' ',mid),b=title.indexOf(' ',mid);
      const split=a<0||b>=0&&b-mid<mid-a?b:a;
      if(title.length>24&&split>0){
        ctx.font='bold 48px Georgia,serif';
        ctx.fillText(title.slice(0,split),384,caption?70:101,709);
        ctx.fillText(title.slice(split+1),384,caption?126:162,709);
      }else ctx.fillText(title,384,caption?102:137,709);
      if(caption){ctx.font='38px system-ui';ctx.fillStyle='#ded3be';ctx.fillText(caption,384,188,713);}
      tex.needsUpdate=true;
    }
    draw();
    if(Array.isArray(text)||Array.isArray(small))signs.push(draw);
    return image(tex,x,y,z,w,h,r,parent);
  }
  function flush(parent=root,material=paint){
    for(const [items,geo] of [[boxes,new T.BoxGeometry()],[balls,new T.SphereGeometry(.5,12,9)]]){
      keep(geo);if(!items.length)continue;
      const mesh=keep(new T.InstancedMesh(geo,material,items.length));
      items.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,pigment.setHex(c));});
      parent.add(mesh);items.length=0;
    }
  }
  function architecture(){
    built=true;
    const walls=[0xcbb495,0xe6dccb,0x819589,0x70685f,0xc08b63,0x242c43,0x173459];
    const stones=[0xa59580,0xb8a994,0x879291,0x887966,0x83675b,0x344053,0x263b56];
    sections.forEach(([a,b,w,h],i)=>{
      const mid=(a+b)/2;
      box(stones[i],0,-.055,mid,w*2,.11,b-a);
      box(i<5?0xbeb7aa:ink,0,h+.08,mid,2*w,.16,b-a);
      for(const sign of [-1,1]){
        const panels=i===5&&sign===-1?[[a,65.6],[69.4,b]]:[[a,b]];
        for(const [l,r] of panels){
          box(walls[i],sign*(w+.08),h/2,(l+r)/2,.16,h,r-l);
          box(i<5?oak:ink,sign*(w-.032),.092,(l+r)/2,.069,.184,r-l);
          box(gold,sign*(w-.052),.193,(l+r)/2,.048,.016,r-l);
        }
        box(gold,sign*1.33,.009,mid,.032,.007,b-a);
        box(i<5?0x5b5146:0x102542,sign*(w-.72),h-.03,mid,.102,.082,b-a);
        if(i>0){
          const [,,W,H]=sections[i-1],edge=Math.min(w,W);
          if(w!==W)box(walls[i],sign*(edge+Math.abs(W-w)/2),Math.max(H,h)/2,a,Math.abs(W-w)+.01,Math.max(H,h),.17);
          if(h!==H)box(walls[i],sign*edge/2,(H+h)/2,a,edge,Math.abs(h-H),.18);
        }
      }
    });
    box(0x1a335b,0,3.30,84.12,12,6.6,.24);
    // Vestibule through the west wall, preserving the old red columns.
    box(0x866247,-4.43,-.055,67.5,3.46,.11,3.8);
    box(ink,-4.43,3.58,67.5,3.46,.16,3.8);
    for(const side of [-1,1]){
      box(0x204154,-4.43,1.75,67.5+side*1.98,3.46,3.5,.16);
      box(gold,-4.43,.218,67.5+side*1.882,3.46,.057,.035);
      box(0xffdd8a,-4.43,3.414,67.5+side*1.758,3.46,.055,.069);
    }
    label(['西翼   /   WEST WING','WEST WING'],-2.67,3.061,67.5,2.287,.549,Math.PI/2,F.guest+'    ·    W01 — W16');
    label(['←   西翼   /   WEST WING','←   WEST WING'],-1.13,3.32,64.982,1.97,.337,0);
    box(0x584436,0,1.60,-.1,5.4,3.2,.20);
    for(const sign of [-1,1]){
      box(red,sign*.64,1.32,.02,1.27,2.64,.095);
      box(0x354757,sign*.64,1.48,.08,1.07,2.06,.08);
      box(gold,sign*.095,1.18,.16,.044,.44,.06);
      for(const z of [65.14,69.83]){
        box(red,sign*2.45,1.74,z,.50,3.48,.27);
        box(0x3771a9,sign*2.44,1.72,z,.29,3.14,.311);
        box(gold,sign*2.201,1.69,z,.023,3.38,.32);
        box(red,0,3.32,z,5.4,.35,.29);
      }

    }
    label('F     /     15',0,2.91,.06,1.22,.34,Math.PI);
    label(['画框之外',F.main],-2.68,1.81,2.6,1.99,.64,Math.PI/2,F.hall);
    label(['这条走廊，越往里走，天色越晚。','Dusk falls a little deeper with every step.'],2.68,1.69,3.25,2.69,.61,-Math.PI/2);
    box(oak,-2.31,.48,2.73,.57,.96,1.5);box(0xffefdd,-2.32,.99,2.73,.42,.043,.53);
    orb(0x674434,2.31,.31,1.05,.50,.72,.50);
    for(let i=0;i<4;i++)box(i%2?gold:ink,2.24+i*.065,.74,1.12-i*.05,.037,1.08,.037,0,.19-i*.12);
    for(let z=24;z<41;z+=4){
      box(0xfffffa,0,5.15,z,5.62,.077,.94);
      for(const e of [-1,1])box(0x5b564c,0,5.11,z+e*.49,5.72,.12,.044);
    }
    // Slanted display window. Both images are rendered from the same campus camera.
    const r=windowYaw;
    windowFace=image(null,3.89,2.42,44,4.86,2.73,r);
    for(let i=-2;i<=2;i++)box(red,3.81+Math.cos(r)*i*1.21,2.42,44+Math.sin(r)*i*1.21,.08,2.88,.11,r);
    for(const h of [1.02,3.82])box(red,3.81,h,44,4.97,.13,.17,r);
    for(const [x,z,yaw] of gallerySeats)seat(x,z,yaw);
    // The floor rail makes the projecting glass visible at walking height.
    box(red,3.81,.087,44,4.97,.174,.17,r);
    box(gold,3.81,.19,44,4.97,.032,.18,r);
    box(oak,-4.29,.49,44,1.12,.98,1.48);
    for(const sign of [-1,1])box(0xfcebbd,-4.19,1.019,44+sign*.28,.72,.06,.54,0,0,sign*.087);
    label(['展册   /   ALBUM','ALBUM'],-4.95,1.5,44,1.4,.36,Math.PI/2);
    person(root,paint,'hall:F:talk',3.65,81.8,-.98,1.79,painter);
    easel();cornice118(box,sections);flush();world.add(root);
  }
  function seat(x,z,r=0){
    box(oak,x,.51,z,.62,.102,1.62,r);
    for(const sign of [-1,1])box(0x33272a,x-sign*.63*Math.sin(r),.24,z+sign*.63*Math.cos(r),.49,.48,.085,r);
  }
  function painter(){
    // Local figure in a three-quarter pose, looking across the terminal canvas.
    const a=.98,co=Math.cos(a),si=Math.sin(a);
    const part=(fn,c,x,h,z,w,H,d,tilt=0)=>fn(c,3.65+x*co+z*si,h,81.8+z*co-x*si,w,H,d,a,tilt);
    const ell=(...p)=>part(orb,...p),pad=(...p)=>part(box,...p);
    for(const sign of [-1,1]){
      pad(0x22243b,sign*.109,.45,0,.155,.79,.18,-sign*.047);
      ell(0x382625,sign*.12,.081,.064,.18,.152,.34);
    }
    ell(0x295592,0,1.026,0,.63,.913,.401);pad(0xb87739,0,1.138,.164,.235,.49,.082);
    for(let i=0;i<4;i++)ell(gold,.019,.977+i*.094,.22,.031,.031,.023);
    ell(0xe4a470,0,1.595,.017,.357,.425,.36);
    ell(0xbd572d,0,1.456,.114,.337,.263,.259);
    ell(0xf3a86c,0,1.559,.194,.073,.097,.085);
    for(const sign of [-1,1]){
      ell(0x283840,sign*.074,1.635,.174,.032,.032,.036);
      ell(0x234880,sign*.273,1.163,.015,.187,.542,.194,sign*.17);
      ell(0xe4be51,sign*.272,.951,.178,.16,.121,.122);
      ell(0xeaac76,sign*.246,.962,.251,.141,.151,.132);
    }
    ell(0x8b3725,0,1.745,-.046,.42,.28,.42);
    for(let i=0;i<24;i++){
      const n=i*2.4;
      ell(i%3?0xc46232:0x9d4824,.164*Math.cos(n),1.744+.052*Math.sin(n*3)-.088*Math.sin(n),.161*Math.sin(n),.125,.126,.114);
    }
    ell(0xd6ab70,-.206,.959,.351,.57,.046,.421);
    [0x286cd1,0xdaa21e,0xb14531,0x095854,0xf4e8b8].forEach((c,i)=>ell(c,-.41+i*.092,.994,.362+.11*Math.sin(i*.73),.061,.027,.057));
    pad(0xe8bd73,.274,1.153,.305,.022,.50,.02,.13);
  }
  function easel(){
    box(oak,4.6,.76,83.05,.6,.36,.4);
    for(const sign of [-1,1]){
      box(oak,4.48+sign*.32,.89,82.44,.058,1.93,.063,0,sign*.193);
      box(gold,4.47+sign*.433,1.29,82.29,.048,.74,.051);
      box(gold,4.47,1.29+sign*.355,82.29,.89,.048,.051);
    }
  }
  function hang(rows){
    hung=true;
    for(const row of rows){
      if(row.side==='W')continue;
      const end=row.id==='END',side=row.side==='L'?-1:1;
      const w=end?4.6:Math.min(2.82,1.97*row.w/row.h),h=w*row.h/row.w;
      const y=end?2.55:1.55,r=end?0:-side*Math.PI/2;
      function layer(c,dx,dy,extra,a,b,d){
        if(end)box(c,dx,y+dy,84-extra,a,b,d);
        else box(c,side*(3.6-extra),y+dy,row.s-side*dx,d,b,a);
      }
      layer(0x362721,.018,-.04,.016,w+.32,h+.32,.053);
      layer(0x926631,0,0,.065,w+.29,h+.29,.074);
      layer(0xefd39b,0,0,.105,w+.25,h+.25,.039);
      layer(0x664420,0,0,.128,w+.18,h+.18,.023);
      layer(0xead7b7,0,0,.147,w+.137,h+.137,.02);
      layer(0xb78445,0,0,.165,w+.034,h+.034,.017);
      const pic=image(null,end?0:side*3.418,y,end?83.813:row.s,w,h,r);
      label([row.zh,row.en],end?2.99:side*3.56,1.15,end?83.95:row.s-side*(w/2+.689),.76,.235,r,row.id+'   '+row.artist+'   '+row.year);
      frames.push({row,pic,small:null,large:null,failed:false});
      const hLamp=sections.find(v=>row.s<=v[1])[3]-.18;
      layer(0x55483e,0,hLamp-y,.71,.24,.28,.23);
      layer(0xffffed,0,hLamp-y-.154,.71,.183,.053,.173);
    }
    flush();
    const emitter=keep(new T.SphereGeometry(1,6,4));
    for(let i=0;i<2;i++){
      const mat=keep(new T.MeshBasicMaterial({color:i?0x61bcff:0xffce65,toneMapped:false}));
      const lights=keep(new T.InstancedMesh(emitter,mat,126));lights.frustumCulled=false;lights.visible=false;root.add(lights);flares.push(lights);
    }
  }
  function updateWest(x,z){
    // A visitor outside this slab cannot see the west room through both
    // vestibule openings. Do not assemble the annex on arrival at F.
    const visible=z>=52&&z<=82;
    if(!visible){if(west)west.visible=false;return;}
    if(!west){
      west=new T.Group();root.add(west);
      westPaint=keep(westMaterial(T));
    }
    west.visible=true;
    if(!secret||!westHung&&g.catalogue){
      const tools={box,orb,
        person:build=>person(west,westPaint,'hall:F:guest',...westPoint('stella'),Math.PI-.215,1.72,build),
        image:(tex,x,y,z,w,h,r)=>image(tex,x,y,z,w,h,r,west),
        label:(t,x,y,z,w,h,r,small='')=>label(t,x,y,z,w,h,r,small,west)};
      if(!secret)secret=westRoom(tools);
      if(g.catalogue){
        for(const row of g.catalogue)if(row.side==='W')
          frames.push({row,...westArt(row,tools),small:null,large:null,failed:false});
        westHung=true;
      }
      flush(west,westPaint);
    }
    westPaint.uniforms.walker.value.set(x,z);
    westPaint.uniforms.lit.value=g.stellaLit?1:0;
    if(g.stellaLit&&!secret.material.map)assign(secret,keep(lakeMap(T)));
    secret.visible=!!g.stellaLit;
  }
  function distance(f,x,z){
    if(f.row.side==='W')return Math.hypot(x-f.pic.position.x,z+f.pic.position.z);
    return x< -6?Infinity:Math.abs(z-f.row.s);
  }
  function reveal(fx){
    const t=fx?.time||0;
    paint.uniforms.light94.value=fx?Math.sin(t*Math.PI/6):0;
    // Both colours follow the same trail. Evaluate its 126 transforms once
    // while preserving independent instance buffers and disposal ownership.
    const batch=flares[0],accent=flares[1];
    batch.visible=accent.visible=!!fx;
    if(!fx)return;
    for(let i=0;i<batch.count;i++){
      const n=i/125,side=i%2?-1:1,a=n*8*Math.PI+.58*t;
      let x,y,z;
      if(t<1){
        const f=Math.min(t,n)*4;
        x=f<1?-2.42+4.84*f:f<2?2.42:f<3?2.42-(f-2)*4.84:-2.42;
        y=f<1?.616:f<2?.616+(f-1)*3.87:f<3?4.486:4.486-(f-3)*3.87;
        z=83.69;
      }else{
        const u=(t-1)/5;
        x=side*(1.33+.14*Math.sin(a));y=.065+.09*(1+Math.cos(a));z=83-n*u*80;
        if(fx.selection===0&&i<64){x=side*(.38+.92*n+.26*Math.cos(a));z=83.5-n*10;}
        if(fx.selection===1&&i<64){x=side*(2.27+.31*Math.sin(a));z=69.58;y=1.73+1.32*Math.cos(a);}
        if(i%5===0){x=2.65*Math.sin(a);z=80+2.65*Math.cos(a);y=6.1-.5*Math.cos(a+t);}
      }
      const r=.011+.021*(.5+.5*Math.sin(52*n+t*4));
      batch.setMatrixAt(i,m.makeScale(r*1.3,r,r*2).setPosition(x,y,-z));
    }
    accent.instanceMatrix.array.set(batch.instanceMatrix.array);
    batch.instanceMatrix.needsUpdate=true;
    accent.instanceMatrix.needsUpdate=true;
  }
  // WebGL ignores flipY for bitmaps. Bake the same orientation while
  // decoding the original bytes and retain the image for context recovery.
  async function painting(blob){
    const image=await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
    const map=new T.Texture(image);
    map.flipY=false;map.needsUpdate=true;
    map.addEventListener('dispose',()=>image.close());
    return map;
  }
  let uploaded=Promise.resolve();
  function texture(name){
    const decode=renderer&&globalThis.createImageBitmap&&!name.endsWith('-s.webp')?painting:null;
    return mapTexture(loader,'gallery94/'+name,decode).then(tex=>{
      if(disposed){tex.dispose();return null;}
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
    });
  }
  function assign(face,tex){
    const mat=face.material;
    if(!mat.map)mat.needsUpdate=true;
    mat.map=tex;mat.color.set(0xffffff);
  }
  let plaque=null;
  function exterior(){
    const door=s.doors[westDoor];
    const near=s.scene==='campus'&&Math.abs(s.x-door.trigger.x)<73&&Math.abs(s.y-door.trigger.y)<73;
    if(near&&!plaque){
      const [x,z]=s.world(door.sill.x,door.sill.y,'campus');
      plaque=label('F',x-.21,1.53,-z+1.814,.36,.202,-Math.PI/2);
      world.add(plaque);
    }
    if(plaque)plaque.visible=near;
  }
  function update(){
    exterior();
    if(!g.active()){
      if(root.parent){
        world.remove(root);for(const f of frames){drop(f);f.failed=false;}
        // The window material still owns its image when the gallery is
        // detached. Reuse that decoded image, but retry failed loads.
        windowFailed=undefined;rescan=true;
      }
      return;
    }
    if(language!==j.lang){language=j.lang;for(const draw of signs)draw();}
    if(!built)architecture();else if(!root.parent)world.add(root);
    if(!hung&&g.catalogue)hang(g.catalogue);
    const [x,z]=g.position(),stars=!!s.starry93;
    updateWest(x,z);
    paint.uniforms.night94.value=stars?1:0;
    paint.uniforms.observer118.value.set(x,z);
    if(windowFailed!==stars)windowFailed=undefined;
    if(starWindow!==stars&&!windowPending&&windowFailed!==stars){
      windowPending=true;
      texture(stars?'s10.webp':'restore.webp').then(tex=>{
        if(!tex)return;
        if(stars!==!!s.starry93){tex.dispose();return;}
        windowFace.material.map?.dispose();assign(windowFace,tex);starWindow=stars;
      }).catch(()=>{
        if(!disposed&&g.active()&&stars===!!s.starry93){windowFailed=stars;g.assetError();}
      }).finally(()=>windowPending=false);
    }
    if(!hung)return;
    reveal(g.performance);
    // A stationary reader needs no further distance/scheduling scans once
    // the queue has settled. Keep the window, effects and secret live above.
    const quality=s.prefs.quality;
    if(!rescan&&x===lastX&&z===lastZ&&quality===lastQuality)return;
    lastX=x;lastZ=z;lastQuality=quality;rescan=false;
    // Two reads at a time. At most the nearest pair plus the terminal portrait
    // can have resident high-resolution maps, all released when leaving.
    let best=null,cost=Infinity;
    for(const f of frames){
      const dist=distance(f,x,z);
      if(dist>6)drop(f);
      if(f.plaque){
        f.plaque.visible=dist<9;
        f.pic.visible=!!f.small;
        if(!west.visible||x> -2.1&&dist>29)continue;
      }
      if(pending.has(f)||f.failed)continue;
      const wantLarge=dist<(quality==='mobile'?2.7:4.2)&&!f.large;
      if(f.small&&!wantLarge)continue;
      const priority=dist+(f.small?1:0)+(f.row.id==='END'?-19:0);
      if(priority<cost){best=f;cost=priority;}
    }
    if(best&&pending.size<2){
      const f=best,large=!!f.small;pending.add(f);
      rescan=pending.size<2;
      texture(large?f.row.file:f.row.small).then(async tex=>{
        if(!tex)return;
        if(large){
          const live=()=>!disposed&&g.active()&&distance(f,...g.position())<=6;
          if(renderer&&!tex.flipY){
            // Paintings on opposite walls often arrive together. Expose one
            // complete texture per frame, keeping its thumbnail until ready.
            uploaded=uploaded.then(()=>new Promise(resolve=>requestAnimationFrame(resolve))).then(()=>{
              if(live())renderer.initTexture(tex);
            }).catch(()=>{tex.needsUpdate=true;});
            await uploaded;
          }
          if(!live()){tex.dispose();return;}
        }
        if(large)f.large=tex;else f.small=tex;f.pic.visible=true;
        assign(f.pic,tex);
      }).catch(()=>{
        if(!disposed&&g.active()){f.failed=true;g.assetError();}
      }).finally(()=>{pending.delete(f);rescan=true;});
    }
  }
  function drop(f){if(f.large){assign(f.pic,f.small);f.large.dispose();f.large=null;}}
  const painterBounds=new T.Box3(new T.Vector3(3.23,0,-82.13),new T.Vector3(4.01,1.99,-81.42));
  const curatorBounds=new T.Box3(new T.Vector3(-9.361,0,-66.59),new T.Vector3(-8.601,1.94,-65.83));
  const [cx,cz]=westPoint('stella'),[fx,fz]=westPoint('empty');
  const hit=new T.Vector3();
  function pick(ray){
    if(!g.active()||g.modal)return null;
    const [x,z]=g.position();
    if(west?.visible){
      if(Math.hypot(x-cx,z-cz)<=2.6&&ray.ray.intersectBox(curatorBounds,hit))return {gallery:'stella'};
      if(Math.hypot(x-fx,z-fz)<=3.4&&ray.intersectObject(secret,false).length)return {gallery:'empty'};
    }
    for(const f of frames){
      const r=f.row,reach=r.id==='END'?3.2:r.side==='W'?2.6:2.32;
      if(Math.hypot(x-f.pic.position.x,z+f.pic.position.z)>reach)continue;
      if(ray.intersectObject(f.pic,false).length)return {gallery:r};
    }
    if(Math.hypot(x-3.65,z-81.8)<2.45&&ray.ray.intersectBox(painterBounds,hit))return {gallery:'talk'};
    return null;
  }
  function dispose(){
    signs.length=0;
    plaque?.removeFromParent();
    disposed=true;world.remove(root);paint.dispose();
    for(const item of resources)item.dispose();
    for(const f of frames){f.large?.dispose();f.small?.dispose();}
    windowFace?.material.map?.dispose();
  }
  return {update,dispose,pick,residents,program:plaster};
}
