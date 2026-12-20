import {art} from './public-assets.mjs';
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';

// Curved paper shadows without a texture read or a second lighting pass.
export function contact(density:number){
  return new T.ShaderMaterial({
    uniforms:{opacity:{value:density}},transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`varying vec2 local;
    void main(){
      local=uv*2.-1.;
      vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,
    fragmentShader:`varying vec2 local;
    uniform float opacity;
    void main(){
      float a=1.-smoothstep(.08,1.,dot(local,local));
      gl_FragColor=vec4(.103,.166,.217,a*opacity);
    }`
  });
}

// Static architecture keeps authored maps and materials. Cache exact world
// bounds once instead of submitting long thin off-screen wings and foliage.
export function architecture(model,bands=[]){
  const blocks=[];
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh)return;
    if(/^canopy/i.test(o.material.name)){o.visible=false;return;}
    // These six soil disks were separate GLB nodes over the visitor apron.
    if(/^Granite inset \| planting bed (1[6-9]|2[01])$/.test(o.userData.name||o.parent?.userData.name||'')){
      o.visible=false;return;
    }
    if(o.isInstancedMesh)return;
    const geom=o.geometry;
    if(!geom.boundingBox)geom.computeBoundingBox();
    const box=geom.boundingBox.clone().applyMatrix4(o.matrixWorld);
    const center=box.getCenter(new T.Vector3()),half=box.getSize(new T.Vector3()).multiplyScalar(.5);
    const name=(o.parent?.userData.name||o.userData.name||o.name).toLowerCase().replaceAll('_',' ');
    const limit=bands.find(([,words])=>words.some(word=>name.includes(word)))?.[0]||0;
    blocks.push([o,center.x,center.y,center.z,half.x,half.y,half.z,box,limit,half.length(),true]);
  });
  return (x,y,z,rx,ry,s,c,sin,cos,frustum=null,eye=null,factor=0)=>{
    if(frustum){
      for(const block of blocks){
        const mesh=block[0];
        if(!frustum.intersectsBox(block[7])){mesh.visible=false;continue;}
        if(factor&&block[8]){
          const limit=block[9]+factor*block[8]+(block[10]?5:-5);
          block[10]=(eye.x-block[1])**2+(eye.y-block[2])**2+(eye.z-block[3])**2<limit*limit;
          mesh.visible=block[10];
        }else mesh.visible=true;
      }
      return;
    }
    // Project each world box onto the camera's right and up axes.
    const u=Math.abs(sin),v=Math.abs(cos);
    for(const [o,a,h,b,w,t,d] of blocks){
      const dx=a-x,dz=b-z;
      o.visible=Math.abs(dx*cos-dz*sin)<=rx+w*v+d*u+.3&&
        Math.abs((h-y)*c-(dx*sin+dz*cos)*s)<=ry+t*c+(w*u+d*v)*s+.3;
    }
  };
}

export async function court(world,data,outdoor){
  const response=await art('pack/iris.bin');
  if(!response.ok)throw Error('iris.bin');
  const lib=(await new GLTFLoader().parseAsync(await response.arrayBuffer(),'')).scene;
  const season={value:new T.Color(0xffffff)},breeze={value:new T.Vector2()};
  function lacquer(leaves,lantern=false,species=0,family41=0){
    return new T.ShaderMaterial({
      vertexColors:true,toneMapped:false,
      uniforms:{...outdoor,family41:{value:family41},species:{value:species},season,botanical:{value:leaves?1:0},bulb:{value:lantern?1:0},breeze:leaves?breeze:{value:new T.Vector2()}},
      vertexShader:`uniform vec3 season;
        uniform vec4 era28,cloud28,cap28,rim28,sun28;
        varying vec2 branchUV;
        uniform float species;
        uniform vec2 breeze;
        uniform float bulb;
        uniform float botanical,family41;
        varying vec3 fibres;
        varying vec3 albedo;
        // DKU_SHARED_GROVE
        void main(){
          branchUV=uv;
          vec3 origin28=instanceMatrix[3].xyz;
          vec3 local=species>.5?fauna28(position,origin28,species):position;
          fibres=vec3(vec2(local.x+.437*local.z,local.y-.347*local.z),botanical);
          if(color.r>color.g)fibres.xy=vec2(fibres.y*.074,fibres.x*.53);
          else fibres.xy*=.093;
          vec4 pos=modelMatrix*instanceMatrix*vec4(local,1.);
          if(breeze.y>.5){
            local+=sway57(local,pos.xyz,origin28,uv,breeze,family41,color.rgb);
            pos=modelMatrix*instanceMatrix*vec4(local,1.);
          }
          vec4 eye=viewMatrix*pos;
          float mist=projectionMatrix[3][3]<.5?.216*smoothstep(42.,206.,-eye.z):0.;
          albedo=foliage28(mix(color.rgb,vec3(.644,.778,.801),mist),pos.xyz-origin28,origin28,botanical,projectionMatrix[3][3]<.5?-eye.z:0.)*season;
          float lit=bulb*smoothstep(.17,.42,color.g)*smoothstep(2.66,2.71,position.y);
          lit*=1.-smoothstep(.35,.93,season.g);
          albedo=mix(albedo,vec3(1.,.709,.331),lit*(1.-mist));
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`varying vec3 albedo;
        uniform float family41;
        varying vec3 fibres;
        varying vec2 branchUV;
        // DKU_SHARED_PROCEDURAL
        void main(){
          vec3 dye=albedo;
          if(branchUV.x>.004){
            float shape=spray57(branchUV,family41);
            if(shape<.0)discard;
            dye*=shape;
          }
          if(fibres.z>.5){
            dye*=1.+.29*(noise56(fibres.xy*21.3)-.5);
          }
          gl_FragColor=vec4(dye,1.);
          #include <colorspace_fragment>
        }`
    });
  }
  const dyes=lacquer(false),leaves=lacquer(true),lights=lacquer(false,true);
  const trees41=Array.from({length:8},(_,i)=>lacquer(true,false,0,i+1));
  function pigment41(key){
    const crown=/^(?:canopy|distant|horizon|ridge)([0-6])$/.exec(key);
    if(crown)return trees41[Number(crown[1])];
    if(key.endsWith('bareOak'))return trees41[4];
    const bare=/^(?:far|ridge)?bare([12346]?)$/.exec(key);
    if(bare)return trees41[Number(bare[1]||4)];
    if(key.endsWith('blossom'))return trees41[7];
    if(/^(?:far|sky)?(?:grass|rushes|bed|shoreIris|v38|v40|v41)/.test(key))return leaves;
    return /lantern$|^cord$/.test(key)?lights:dyes;
  }
  const pets={bird:lacquer(false,false,2),butterfly:lacquer(false,false,1),duck:lacquer(false,false,3)};
  const center28={value:new T.Vector4()};
  const curtain=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    uniforms:{...outdoor,center28},
    vertexShader:`uniform vec4 era28,cloud28,eye28,center28;
      varying float opacity28;
      // DKU_SHARED_RAIN
      void main(){
        vec4 drop=shower28(position.xy,float(gl_InstanceID),vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x));
        gl_Position=projectionMatrix*viewMatrix*vec4(drop.xyz,1.);
        opacity28=drop.w;
      }`,
    fragmentShader:`varying float opacity28;
      void main(){gl_FragColor=vec4(.774,.91,.981,opacity28);}`});
  curtain.forceSinglePass=true;
  const rain=new T.InstancedMesh(new T.PlaneGeometry(1,1),curtain,1430);
  rain.frustumCulled=false;rain.visible=false;world.add(rain);
  const shades=contact(.275),plane=new T.PlaneGeometry(2,2);
  const batches={},m=new T.Matrix4(),sm=new T.Matrix4();
  const volumes={},counts={};
  const widths={posters:1.05,vending:.67,parcel:1.32,rack:1.18,bicycle:.8,bicycleOchre:.8,bicycleGraphite:.8,bicycleSilver:.8,pennant:1.64,lantern:.55,shelf:1.58,planter:.53};
  for(const room of Object.values(data.iris))
    for(const [key,list] of Object.entries(room))counts[key]=Math.max(counts[key]||0,list.length);
  const maxCount=Object.values(counts).reduce((a,b)=>a+b,0);
  counts.blossom=counts.canopy2;
  const winterCrown={canopy1:'bare1',canopy2:'bare2',canopy3:'bare3',canopy4:'bare',canopy6:'bare6'};
  for(const [kind,winter] of Object.entries(winterCrown))counts[winter]=counts[kind]||0;
  const retainedOak=(kind,x,z)=>kind==='canopy4'&&x>225.&&x<267.&&z> -6.1&&z< -5.3;
  counts.bareOak=(data.iris.campus.canopy4||[]).filter(([x,_,z])=>retainedOak('canopy4',x,z)).length;
  function group(key,geom,n,mat){
    const g=new T.InstancedMesh(geom,mat,n);
    g.name=key;
    g.frustumCulled=false;g.count=0;g.visible=false;
    g.instanceMatrix.setUsage(T.DynamicDrawUsage);
    g.userData.slots=[];
    batches[key]=g;world.add(g);
  }
  for(const o of lib.children){
    const key=o.name;
    group(key,o.geometry,counts[key.replace(/^(distant|horizon|ridge)(\d)/,'canopy$2').replace(/^(far|sky|ridge)/,'')]||1,
      pets[key]||pigment41(key));
    o.geometry.computeBoundingSphere();
    volumes[key]=o.geometry.boundingSphere;
    o.material.dispose();
  }
  group('shade',plane,maxCount,shades);
  const halo=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:shades.vertexShader,
    fragmentShader:`varying vec2 local;
      void main(){
        float a=max(0.,1.-dot(local,local));
        gl_FragColor=vec4(1.,.65,.26,.37*a*a*a);
      }`
  });
  group('glow',plane,counts.lantern,halo);
  const petal=new T.InstancedMesh(new T.SphereGeometry(1,5,3),new T.MeshBasicMaterial({toneMapped:false}),64);
  petal.frustumCulled=false;world.add(petal);
  const palettes=[['ffd5c9','f9ada6','efbec0','fff6e6'],['9db852','e1e99b','b3cf7d','f5edaa'],['f4c339','bf5e28','e49333','f7ca65'],['ffffff','d6ecff','fffafa','f2faff']];
  // Static tile bounds include the largest instance's culling margin.
  // Reject an entire tile before testing individual plants and the sightline.
  const options=new URLSearchParams(globalThis.location?.search);
  const patches=new Map();
  for(const [scene,room] of Object.entries(data.iris)){
    const sets=[];
    patches.set(scene,sets);
    const crowns=new Map();
    // Petal litter marks the documented flowering trees. A low fork in
    // a hedge or the AB beds does not imply a flowering magnolia.
    const flowerSites=new Set((room.petals||[]).map(([a,,b])=>a+','+b));
    for(const [name,points] of Object.entries(room))if(name.startsWith('canopy')){
      for(const [x,,z,k] of points)crowns.set(x+','+z,k);
    }
    for(const [kind,points] of Object.entries(room)){
      // The long-jump pit is a proposal (0205–0213). Show it only on request.
      if(kind==='fw60Jump'&&options.get('jumps')!=='on')continue;
      if(kind==='fw55Jump'&&options.get('jumps')!=='high')continue;
      if((kind.startsWith('fw67Event')||kind==='fw67Banner'||kind==='fw55Practice'||kind==='fw55Pitch'||kind==='fwMeet')&&options.get('meet')!=='on')continue;
      if(['fw53Read','fw53Chalk','fw53Grad','fw53Cove','fw53Reeds','fw53Lake','fw53Waters','fw53Span','fw53Trellis'].includes(kind)&&options.get('props')!=='on')continue;
      const tree=kind.startsWith('canopy'),bound=volumes[kind];
      const shore=kind.startsWith('waterRose')||kind==='shoreIris';
      const small=kind.startsWith('v41Meadow57')||['grass','butterfly','petals','ginkgo','v41GrassEdge'].includes(kind);
      const shade=(kind.startsWith('fw55Club')||!shore&&!kind.startsWith('fw')&&!kind.startsWith('v41')&&!['teaHall','atriumTrim','seal','cord','grass','bird','butterfly','duck','rushes','petals','ginkgo'].includes(kind));
      const strip=kind.startsWith('fwPath');
      // Survey geometry can be authored far from its instance origin. Bound
      // both detail levels so the same test works across distance changes.
      let localBox=null;
      if(kind.startsWith('fw')){
        localBox=new T.Box3();
        for(const batch of [batches[kind],batches['far'+kind]]){
          if(!batch)continue;
          if(!batch.geometry.boundingBox)batch.geometry.computeBoundingBox();
          localBox.union(batch.geometry.boundingBox);
        }
      }
      const grid=new Map();
      for(const [a,h,b,k,rot] of points){
        const tile=Math.floor(a/44)+65536*Math.floor(b/44);
        let patch=grid.get(tile);
        if(!patch){
          patch={box:new T.Box3(),radius:0,items:[]};
          grid.set(tile,patch);
        }
        const pose=new T.Matrix4().makeRotationY(rot).scale(strip?new T.Vector3(k,1,1):new T.Vector3(k,k,k));
        // A local aspect change breaks a repeated crown outline. It is
        // baked into each instance once, shared by all four detail levels.
        if(tree){
          const seed=Math.sin(a*.824+b*1.741);
          pose.scale(new T.Vector3(1+.089*seed,1.,1-.106*seed));
          // 3919–28. The narrow, braced evergreens fit the strip
          // between the walk and the recess below the end windows.
          if((kind==='canopy0'||kind==='canopy5')&&a>136.67&&a<158.751&&b> -112.133&&b< -71.44){
            const width=kind==='canopy5'?.848:.61+.041*seed;
            pose.scale(new T.Vector3(width,1.,width*.963));
          }
          // 3582, 3643. Upright evergreen crowns beside the metal screen.
          if(kind==='canopy0'&&a>379.9&&a<380.3&&b> -105&&b< -84)
            pose.scale(new T.Vector3(.613,1.036,.733));
          // Four tall, narrow terrace trees share the well centres.
          if(kind==='canopy4'&&(a===-216.65||a===-206.42)&&(b===-46.65||b===-55.1))
            pose.scale(new T.Vector3(.76,1.08,.76));
        }
        // Match the paint to the wider evergreen trunk while leaving
        // the summer and bare-tree origins at the same ground mark.
        if(kind==='fw50Wash'&&a< -238&&b<.6)
          pose.scale(new T.Vector3(1.166,1.,1.166));
        pose.setPosition(a,h,b);
        // Long bends are not centred on their placement point. Rotate the
        // combined near/far bounds before making either culling decision.
        const box=localBox?.clone().applyMatrix4(pose).expandByScalar(.6);
        const center=box?box.getCenter(new T.Vector3()):bound.center.clone().applyMatrix4(pose);
        const r=(box?box.getSize(new T.Vector3()).length()*.5:bound.radius*(strip?Math.max(1,k):k))+(kind==='bird'?16:kind==='duck'&&Math.abs(b+37)<1?7.6:1.8);
        if(box)patch.box.union(box);
        else patch.box.expandByPoint(center);
        patch.radius=Math.max(patch.radius,box?1.8:r);
        const w=(tree?2.61:kind.startsWith('fw55Club')?2.07:kind.startsWith('bed')?1.62:1.06)*k;
        const shadow=shade?new T.Matrix4().makeRotationX(-Math.PI/2).scale(new T.Vector3(w,w*.84,1)).setPosition(a+.19*w,h+.031,b+.11*w):null;
        const cover=tree?k:(kind==='fwLime'||kind==='fwFineTree'||kind==='fw50Wash'||kind.startsWith('fw69SeatFork'))?(crowns.get(a+','+b)||0):0;
        const bloom=kind==='canopy2'&&flowerSites.has(a+','+b);
        patch.items.push({a,h,b,k,center,r,pose,shadow,cover,box,bloom});
      }
      const tiles=[...grid.values()];
      for(const patch of tiles){
        patch.center=patch.box.getCenter(new T.Vector3());
        patch.radius+=patch.box.getSize(new T.Vector3()).length()*.5+.002;
      }
      sets.push({kind,tiles,tree,shore,small,bound,alternate:batches[tree?kind.replace('canopy','distant'):'far'+kind],
        ridge:tree?batches[kind.replace('canopy','ridge')]:null,horizon:tree?batches[kind.replace('canopy','horizon')]:null});
    }
  }
  const all=Object.values(batches);
  function put(batch,pose){
    const i=batch.count++,cache=batch.userData;
    if(pose!==sm&&cache.slots[i]===pose)return;
    cache.slots[i]=pose;
    batch.setMatrixAt(i,pose);
    if(cache.first===-1)cache.first=i;
    cache.end=i+1;
  }
  let currentLeaves=-1;
  let last='',time=0;
  function draw(s,j,aim,rx,ry,angle,dt,weather,yaw,player,reach=0,frustum=null){
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const {x,y,z}=aim,sa=Math.sin(angle),ca=Math.cos(angle),eco=weather.scale<.8;
    const tint={neutral:0xffffff,mist:0xddeefa,gold:0xffd29b,night:0x8096d0,noon:0xfffaed};
    season.value.setHex(tint[weather.mode]);
    const {air}=weather,rainfall=air.sky[1];
    rain.visible=rainfall>.015&&air.wind>.1&&ry<24;
    if(rain.visible){
      center28.value.set(x,y,z,1);
      rain.count=Math.round(1430*rainfall);
    }
    if(currentLeaves!==air.season){
      currentLeaves=air.season;
      petal.count=[18,9,36,0][currentLeaves];
      {
        for(let i=0;i<64;i++)petal.setColorAt(i,new T.Color('#'+palettes[currentLeaves][i%4]));
        petal.instanceColor.needsUpdate=true;
      }
    }
    petal.visible=!!weather.wind&&s.scene==='campus'&&ry<35&&!s.closeup&&!eco&&rainfall<.2&&currentLeaves!==3;
    if(petal.visible){
      time+=Math.min(dt,.08);
      for(let i=0;i<petal.count;i++){
        const u=time+i*17.32;
        const px=x+(i*3.79%19-9.5)+Math.sin(u*.62)*1.5,py=7-(.68*time+5.41*i)%7,pz=z+(i*6.633%20-10)+Math.cos(.6*u);
        const near=reach>0?T.MathUtils.smoothstep(Math.hypot(x+sin*ca*reach-px,y+sa*reach-py,z+cos*ca*reach-pz),1.25,3.82):1;
        const sz=(.012+.016*(i%6)/5)*near;
        m.makeRotationFromEuler(euler.set(u*.93,Math.sin(u),u*.83)).scale(currentLeaves===3?scale.setScalar(sz*.75):scale.set(sz*1.56,sz*.469,sz*.84));
        m.setPosition(px,py,pz);
        petal.setMatrixAt(i,m);
      }
      petal.instanceMatrix.needsUpdate=true;
    }
    breeze.value.set(air.clock,ry<35?weather.wind:0);
    // A generous guard band lets a camera drift within a cell at no upload cost.
    const full=s.prefs?.quality==='high';
    const key=[s.prefs?.quality,s.sight?.fov,full,s.fair,!!frustum,!!s.sight,s.scene,Math.round(x*2),Math.round(z*2),Math.round(y*2),rx,ry,angle,yaw,Math.round(player.x*2),Math.round(player.z*2),reach,eco,weather.mode,currentLeaves,rainfall>.24].join('/');
    if(last===key)return;
    last=key;
    glow.set(-angle,yaw,0,'YXZ');
    // Use the nearer of the lens and focus for flowers and waterside detail.
    const lensX=reach*sin*ca,lensZ=reach*cos*ca;
    for(const b of all){b.count=0;b.userData.first=-1;}
    for(const {kind,tiles,tree,shore,small,bound,alternate,horizon,ridge} of patches.get(s.scene)||[]){
      if((kind==='fw47Board'||kind==='fw69FairNotice') && !s.fair)continue;
      if(s.fair===false&&(kind.startsWith('fw55Club')||kind==='fw55Commons'||
          kind.startsWith('fw55Pennon')||kind==='fw55Welcome'))continue;
      // The planted rafts and flowers are summer features. Keep the
      // reflecting channel open in the other seasons, including low water.
      if((kind==='fw45Raft'||kind.startsWith('waterRose'))&&currentLeaves!==1)continue;
      if((kind==='fw64Shelf'||kind==='fw69Shoal')&&currentLeaves!==3)continue;
      if(small&&(eco||ry>21)||shore&&(currentLeaves===3||ry>44))continue;
      if(kind==='petals'&&currentLeaves!==0||kind==='ginkgo'&&currentLeaves!==2)continue;
      if(kind==='butterfly'&&(weather.mode==='night'||currentLeaves===3||rainfall>.24))continue;
      if(kind==='bird'&&(weather.mode==='night'||rainfall>.24))continue;
      for(const {center,radius,items} of tiles){
        const u=center.x-x,v=center.z-z,t=center.y-y,along=u*sin+v*cos;
        const depth=reach-t*sa-along*ca;
        if(reach&&(depth< -radius||depth>210+radius))continue;
        const span=reach?Math.max(0,(depth+radius)/reach):1;
        if(Math.abs(u*cos-v*sin)>rx*span+radius||Math.abs(t*ca-along*sa)>ry*span+radius)continue;
        if((small||shore)&&Math.min(u*u+v*v,(u-lensX)**2+(v-lensZ)**2)>((shore?64:17)+radius)**2)continue;
        for(const {a,h,b,k,center:mid,r,pose,shadow,cover,box,bloom} of items){
          const dx=mid.x-x,dz=mid.z-z;
          const depth=dx*sin+dz*cos,dy=mid.y-y;
          const ahead=reach-dy*sa-depth*ca;
          if(reach&&(ahead< -r||ahead>210+r))continue;
          const spread=reach?Math.max(0,(ahead+r)/reach):1;
          if(Math.abs(dx*cos-dz*sin)>rx*spread+r||Math.abs(dy*ca-depth*sa)>ry*spread+r)continue;
          // Reflected buildings can be visible outside the main camera.
          if(box&&frustum&&!batches[kind].layers.isEnabled(2)&&!frustum.intersectsBox(box))continue;
          // Keep foliage between the lens and the player out of the sight line.
          const side=Math.abs((a-player.x)*cos-(b-player.z)*sin);
          const forward=(a-player.x)*sin+(b-player.z)*cos;
          // A scenic camera can look down an entire avenue. Keep its two
          // rows, hiding only stems crossing the centre of the shot.
          const clearance=s.sight ? .65*cover+.32 : 2.46*cover+.48;
          if(cover>0&&!(s.sight&&(h>.46||Math.hypot(a+281.1,b+13.6)<.1))&&side<clearance&&forward>0&&sa*forward<ca*(5.75*cover-player.y)+1.9*cover)continue;
          // Reserve the player's projected head and shoulders even in the
          // portrait lens. A catenary can cross the face several metres away.
          if(forward>-.38&&side<(widths[kind]||0)*k+.85&&widths[kind]&&
            forward*sa<(bound.center.y+bound.radius)*k*ca+.5)continue;
          if(kind==='cord'&&forward>0&&(4.08*k-2.93)*ca<forward*sa)continue;
          let distance2=dx*dx+dz*dz;
          if(reach)distance2=Math.min(distance2,(dx-lensX)**2+(dz-lensZ)**2);
          const lod41=reach?ahead:Math.sqrt(distance2);
          const far=kind==='v41Skirt'&&k<.6?lod41>(eco?6:11):
                    kind.startsWith('fw')?
                      ((!reach&&ry>(eco?20:40))||lod41>(kind==='fwSedge'?(eco?11:23):
                        (kind.startsWith('fw67Sedge')||kind==='fwFluted'||kind==='fw69Toe'||kind.startsWith('fw69BridgeTuft')||kind.startsWith('fw69StandGrass')||kind.startsWith('fw69RearVerge'))?(eco?9:full?24:16):
                        (kind.startsWith('fw69Court')||kind.startsWith('fw69EastBeds')||kind.startsWith('fw69GalleryOak'))&&alternate?(eco?14:full?38:24):
                        kind.startsWith('fwTier')?(eco?17:full?49:32):
                        kind.startsWith('fw42')?(eco?15:full?33:23):
                        kind.startsWith('fw43')?(eco?13:full?28:20):
                        kind.startsWith('fw55Club')?(eco?16:full?36:26):
                        (kind.startsWith('fw44')||kind.startsWith('fw45'))?(eco?21:full?48:34):(eco?36:full?110:62))):
                    tree?((!reach&&ry>(eco?17:29))||distance2>(eco?200:full?824:441)):
                      (ry>(eco?15:21)||distance2>(eco?184:286));
          if(small&&far)continue;
          if(far&&!alternate&&kind.startsWith('fwFine'))continue;
          if(shore&&distance2>4096)continue;
          const skyline=tree&&!full&&(ry>(eco?33:52)||(reach?ahead:Math.sqrt(distance2))>(eco?39:66));
          const shallow=shore&&!full&&(ry>14||(reach?ahead:Math.sqrt(distance2))>(eco?9:16));
          const remote=skyline&&!s.sight&&reach>0&&ahead>(eco?68:105);
          let batch=skyline?(remote?ridge:horizon):
            (shore?shallow:far)&&alternate?alternate:batches[kind];
          if(currentLeaves===0&&bloom)batch=batches[remote?'ridgeblossom':skyline?'skyblossom':far?'farblossom':'blossom'];
          // Dec. IMG 5127–28: pendulous yellow-green leaves persist
          // along this sheltered section. Other leafless trees keep
          // their own winter scaffolds in all the distance bands.
          const creekWillow=kind==='canopy1'&&a< -293&&b>28&&b<170;
          if(currentLeaves===3&&tree&&winterCrown[kind]&&!creekWillow){
            const stem=retainedOak(kind,a,b)?'bareOak':winterCrown[kind];
            batch=batches[(remote||skyline?'ridge':far?'far':'')+stem]||batches[far?'farbare':'bare'];
          }
          put(batch,pose);
          if(kind==='lantern'&&(weather.mode==='gold'||weather.mode==='night')){
            sm.makeRotationFromEuler(glow).scale(scale.setScalar(1.16*k)).setPosition(a+.275*k*sin,h+3.02*k,b+.275*k*cos);
            put(batches.glow,sm);
          }
          if(shadow)put(batches.shade,shadow);
        }
      }
    }
    for(const b of all){
      b.visible=!!b.count;
      const {first,end}=b.userData;
      if(first===-1)continue;
      b.instanceMatrix.clearUpdateRanges();
      b.instanceMatrix.addUpdateRange(16*first,16*(end-first));
      b.instanceMatrix.needsUpdate=true;
    }
  }
  const euler=new T.Euler(),glow=new T.Euler(),scale=new T.Vector3();
  draw.bindSurvey=finishes=>{
    const materials=new Map();
    for(const [key,id] of Object.entries(data.relief36)){
      if(!materials.has(id))materials.set(id,finishes.relief(id));
      const westMesh=key.startsWith('fw69CourtMesh');
      if(westMesh||key.startsWith('fw60Net')||key.startsWith('fw67Wire')||key.startsWith('fw67Scrim')){
        const tennis=westMesh||key.startsWith('fw67'),cloth=key.startsWith('fw67Scrim');
        const axis=key.endsWith('U')?'vec2(.9794,-.2018)':'vec2(.174,.9845)';
        const across=key.endsWith('North'),up=key.endsWith('East');
        const spanCloth=across?'(meshXY.x-250.472)/2.916':up?'(meshXY.x+221.803)*11./35.4':'(meshXY.x+94.655)/3.0458';
        const fenceXY=westMesh?`vec2(dot(p.xz-vec2(-276.045,128.975),${axis})/.9996,p.y)`:tennis&&!across?'p.zy':'p.xy';
        // One transparent quad per end. Filter both diagonal threads in
        // screen space so the green mesh fades smoothly at long range.
        const net=new T.ShaderMaterial({
          transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
          vertexShader:`varying vec2 meshXY;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              meshXY=${fenceXY};
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`varying vec2 meshXY;
            void main(){
              vec2 uv=${tennis?'vec2(meshXY.x+meshXY.y,meshXY.x-meshXY.y)/.092':options.get('net')==='diamond'
                ?'vec2(meshXY.x+meshXY.y*.78,meshXY.x-meshXY.y*.78)/.21'
                :'meshXY/.154'};
              vec2 span=max(fwidth(uv),vec2(.001));
              vec2 d=abs(fract(uv+.5)-.5);
              vec2 w=1.-smoothstep(.032-span*.5,.032+span*.5,d);
              w=mix(w,vec2(.057),smoothstep(.12,.57,span));
              ${cloth?`
              float t=fract(${spanCloth});
              float hem=smoothstep(.43,.50,abs(t-.5));
              float fold=sin(43.*t+1.58*meshXY.y)*(.025+.11*hem);
              float thread=max(w.x,w.y);
              gl_FragColor=vec4(vec3(.054,.159,.138)*(1.+3.82*fold-.219*hem),
                   ${across||up?'.904+.046*thread+.044*hem':'.659+.117*thread+.129*hem'});`
              :westMesh?'gl_FragColor=vec4(.038,.161,.138,.836*max(w.x,w.y)+.058);'
              :'gl_FragColor=vec4(.025,.31,.16,.86*max(w.x,w.y)+.045);'}
            }`
        });
        net.forceSinglePass=true;
        batches[key].material=net;
      }else if(key.startsWith('fw67GuardAtrium')){
        // IB clear opening between masonry wings. Draw the sky once on
        // the uninterrupted outer lite. The inner frames remain 3D.
        const pane=new T.ShaderMaterial({
          transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
          uniforms:{sky:outdoor.cap28,haze:outdoor.rim28},
          vertexShader:`varying vec3 pos;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              pos=p.xyz;
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`varying vec3 pos;uniform vec4 sky,haze;
            void main(){
              vec3 v=normalize(pos-cameraPosition);
              vec3 r=vec3(v.xy,-v.z);
              float elevation=smoothstep(.019,.546,r.y);
              float under=${key==='fw67GuardAtriumCenter'
                ?'smoothstep(11.14,11.36,pos.y+2.296*v.y/max(.15,abs(v.z)))'
                :'smoothstep(15.1,15.95,pos.y+4.18*v.y/max(.15,abs(v.z)))'};
              float cloud=.49+.25*sin(10.*r.x+5.7*r.z+sin(8.*r.y))+.18*sin(23.*r.x+15.*r.y+3.1*r.z);
              vec3 reflected=mix(haze.rgb,sky.rgb,elevation);
              reflected=mix(reflected,vec3(.88,.888,.914)*(1.-sky.w),cloud*.58);
              reflected=mix(vec3(.108,.144,.158),reflected,.46+.35*elevation);
              reflected=mix(reflected,vec3(.129,.119,.113),.83*under);
              float weight=${key==='fw67GuardAtriumCenter'?'.246':'.42'}+.17*elevation+.2*pow(1.-abs(v.z),3.);
              gl_FragColor=vec4(reflected*(1.-.48*sky.w),weight*(1.-.45*sky.w));
            }`
        });
        pane.forceSinglePass=true;
        batches[key].material=pane;
      }else if(key.startsWith('fw67GuardBikes')){
        const shelter=new T.ShaderMaterial({
          transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
          uniforms:{sky:outdoor.cap28,haze:outdoor.rim28},
          vertexShader:`varying vec3 place;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              place=p.xyz;
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`varying vec3 place;uniform vec4 sky,haze;
            void main(){
              vec3 dir=normalize(place-cameraPosition);
              vec3 ray=reflect(dir,normalize(vec3(0.,1.,-.0686)));
              float cosI=abs(dot(dir,normalize(vec3(0.,1.,-.0686))));
              vec3 tint=mix(haze.rgb,sky.rgb,smoothstep(.03,.64,ray.y));
              if(ray.z>.031){
                vec2 panel=place.xy+ray.xy*(-36.08-place.z)/ray.z;
                if(panel.y<18.665 && panel.y>.0 && panel.x>53.62 && panel.x<119.37){
                  float fine=abs(fract((panel.x-64.48)/1.603)-.5);
                  float band=fract((panel.y-4.61)/4.372);
                  vec3 base=vec3(.22,.255,.28)+vec3(.21)*step(band,.336);
                  tint=mix(base,vec3(.55,.546,.504),max(smoothstep(.45,.49,fine),step(87.,panel.x)));
                }
              }
              vec3 sheet=mix(vec3(.317,.391,.399),tint,.51);
              gl_FragColor=vec4(sheet*(1.-.724*sky.w),.266+.328*pow(1.-cosI,3.));
            }`
        });
        shelter.forceSinglePass=true;
        batches[key].material=shelter;
      }else if(key==='fw67Tint'||key.startsWith('fw67Glass')||key.startsWith('fw67Guard')){
        const cover=key==='fw67Tint',cycle=key==='fw67GlassCycle';
        batches[key].material=new T.ShaderMaterial({
          transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
          uniforms:{cover:{value:cover},cycle:{value:cycle},sky:outdoor.cap28},
          vertexShader:`varying float rise;
            void main(){rise=position.y;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
          fragmentShader:`varying float rise;uniform bool cover,cycle;uniform vec4 sky;
            void main(){
              float k=smoothstep(.28,2.33,rise);
              vec3 c=cycle?vec3(.313,.394,.439):(cover?mix(vec3(.029,.181,.212),vec3(.114,.427,.493),k):vec3(.51,.657,.705));
              gl_FragColor=vec4(c*(1.-sky.w*.69),cycle?.681:(cover?.912-.135*k:.225));
            }`
        });
        batches[key].material.forceSinglePass=true;
      }else if(key==='fw59Glass'||key==='fw64Glass'||key==='fw65Glass'){
        const pane=new T.ShaderMaterial({
          transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
          vertexShader:`varying vec3 ray;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              ray=cameraPosition-p.xyz;
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`varying vec3 ray;
            void main(){
              float rim=pow(1.-abs(normalize(ray).z),3.);
              gl_FragColor=vec4(mix(vec3(.29,.44,.43),vec3(.69,.78,.81),rim),.082+.22*rim);
            }`
        });
        pane.forceSinglePass=true;
        batches[key].material=pane;
      }else batches[key].material=materials.get(id);
    }
  };
  draw.retire=(keys,omit)=>{
    const sets=patches.get('campus').filter(p=>!keys.includes(p.kind));
    for(const set of sets){
      if(!omit.has(set.kind))continue;
      for(const tile of set.tiles)tile.items=tile.items.filter(({a,b})=>!omit.get(set.kind)(a,b));
    }
    patches.set('campus',sets);
  };
  draw.courtBatches=batches;
  draw.props=Object.fromEntries(['bicycle','parasol','saffron'].map(k=>[k,batches[k].geometry]));
  return draw;
}
