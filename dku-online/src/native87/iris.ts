import {size as leafSize,layers as leafLayers,warmLeaves117} from './leaf117.mjs';
import {skySource93} from './starry93.mjs';
import {waterOffset} from './waterways.mjs';
import {sluices,sluiceDrop} from './ib-pools.mjs';
import {compactIndices88} from './region-codec88.mjs';
import {art} from './public-assets.mjs';
import {classify,sectorIndex} from './visibility82.mjs';
import {dirtyRange94} from './blocks85.mjs';
import * as T from 'three';
import {readLibrary} from './geometry85.mjs';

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

// These GLB roots contain the old canopies replaced by the seasonal batches.
// A hidden mesh still participates in the scene's matrix traversal. Only detach
// a whole grove if every drawable in it really is an obsolete canopy.
export function removeLegacyGroves(model){
  for(const root of [...model.children]){
    if(!root.userData.name?.endsWith('campus tree instances'))continue;
    let obsolete=true;
    root.traverse(o=>{
      if(o.geometry&&(!o.isMesh||o.isInstancedMesh||!/^canopy/i.test(o.material?.name)))obsolete=false;
    });
    if(obsolete)root.removeFromParent();
  }
}

// Static architecture keeps authored maps and materials. Cache exact world
// bounds once instead of submitting long thin off-screen wings and foliage.
export function architecture(model,bands=[]){
  const blocks=[],extent=new T.Box3();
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
    extent.union(box);
    blocks.push([o,center.x,center.y,center.z,half.x,half.y,half.z,box,limit,half.length(),true]);
  });
  // Authoring order crosses the same campus block many times. Cull fixed
  // architecture in spatial cells, separating long roads from small props.
  // Only the visibility bit changes here. Parent LOD and draw order remain
  // the responsibility of districts() and campusBatches().
  const groups=new Map();
  for(const block of blocks){
    const side=block[4]>22||block[6]>22?96:32;
    const key=side+':'+Math.floor(block[1]/side)+':'+Math.floor(block[3]/side);
    let cell=groups.get(key);
    if(!cell){cell={box:new T.Box3(),rows:[]};groups.set(key,cell);}
    cell.box.union(block[7]);cell.rows.push(block);
  }
  const cells=[...groups.values()];
  // Same arithmetic order as Three's Frustum.intersectsBox. Double precision
  // is required when a screen edge runs exactly along a facade.
  const extents=new Float64Array(blocks.length*6);
  let cursor=0;
  for(const cell of cells){
    cell.first=cursor;
    for(const block of cell.rows){
      const box=block[7];
      box.min.toArray(extents,cursor);box.max.toArray(extents,cursor+3);
      cursor+=6;
    }
  }
  const previous=new T.Frustum(),guarded=new T.Frustum(),origin=new T.Vector3();
  const margin=4;
  let priorFactor=-1;
  // A cached rejection remains safe only if no point in the campus could
  // have gained more signed distance than our guard on any clip plane.
  // The maximum of this linear difference is at a corner of the extent.
  // This also catches zoom, FOV and aspect changes with a stationary eye.
  function reusable(frustum){
    const {min,max}=extent;
    for(let i=0;i<6;i++){
      const a=frustum.planes[i],b=previous.planes[i];
      const dx=a.normal.x-b.normal.x,dy=a.normal.y-b.normal.y,dz=a.normal.z-b.normal.z;
      if(a.constant-b.constant+dx*(dx>0?max.x:min.x)+dy*(dy>0?max.y:min.y)+
         dz*(dz>0?max.z:min.z)>margin)return false;
    }
    return true;
  }
  return (x,y,z,rx,ry,s,c,sin,cos,frustum=null,eye=null,factor=0)=>{
    if(frustum){
      if(priorFactor===factor&&(!factor||origin.distanceToSquared(eye)<.49)&&reusable(frustum))return;
      previous.copy(frustum);priorFactor=factor;
      if(eye)origin.copy(eye);
      guarded.copy(frustum);
      for(const plane of guarded.planes)plane.constant+=margin;
      for(let i=0;i<cells.length;i++){
        const cell=cells[i],{box,rows,first}=cell;
        // Every child extent belongs to the exact world-space union above.
        // Test only those planes crossing its parent cell. Preserve the
        // original double-precision dot products at every cut.
        const clipping=clipMask(box,guarded.planes,true);
        if(clipping<0){
          // Only this culler owns these static mesh flags. Parent LOD
          // still updates independently. Don't rewrite entire blocks
          // which were already outside the previous guarded frustum.
          if(!cell.hidden){
            for(let j=0;j<rows.length;j++)rows[j][0].visible=false;
            cell.hidden=true;
          }
          continue;
        }
        cell.hidden=false;
        for(let j=0,p=first;j<rows.length;j++,p+=6){
          const block=rows[j],mesh=block[0];
          if(clipping&&itemMask(extents,p,guarded.planes,clipping,false)<0){mesh.visible=false;continue;}
          if(factor&&block[8]){
            const limit=block[9]+factor*block[8]+(block[10]?5:-5);
            block[10]=(eye.x-block[1])**2+(eye.y-block[2])**2+(eye.z-block[3])**2<limit*limit;
            mesh.visible=block[10];
          }else mesh.visible=true;
        }
      }
      return;
    }
    priorFactor=-1;
    for(const cell of cells)cell.hidden=false;
    // Project each world box onto the camera's right and up axes.
    const u=Math.abs(sin),v=Math.abs(cos);
    for(const [o,a,h,b,w,t,d] of blocks){
      const dx=a-x,dz=b-z;
      o.visible=Math.abs(dx*cos-dz*sin)<=rx+w*v+d*u+.3&&
        Math.abs((h-y)*c-(dx*sin+dz*cos)*s)<=ry+t*c+(w*u+d*v)*s+.3;
    }
  };
}

// The survey exporter also targets single-sided renderers. Its quads and
// leaf clusters often contain the very same three indices in reverse order.
// The opaque relief shader draws both sides and derives its normals from
// screen derivatives. Keep the last face, retaining the original depth order.
// Never weld positions or touch the packed model, glass, or shared geometry.
export function compactRelief(batches,decoded=null){
  const unique=new Set(),shared=new Set();
  for(const {geometry} of batches){
    if(unique.has(geometry))shared.add(geometry);
    unique.add(geometry);
  }
  let scratch=new Uint16Array(0);
  for(const {geometry:g,material:m} of batches){
    if(m.name!=='Relief'||!m.isRawShaderMaterial||m.side!==T.DoubleSide||m.transparent||
       !m.depthWrite||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity||shared.has(g))continue;
    const ix=g.index?.array;
    if(!(ix instanceof Uint16Array)||ix.length<6)continue;
    let reduced;
    // Geometry sharing, material and draw-range checks above remain the
    // authority, even when the worker has prepared a candidate index.
    if(decoded?.has(g))reduced=decoded.get(g);
    else{
      if(scratch.length<ix.length)scratch=new Uint16Array(ix.length);
      reduced=compactIndices88(ix,scratch);
    }
    if(reduced)g.setIndex(new T.BufferAttribute(reduced,1));
  }
}

// The east return makes an L. Its enclosing box includes empty sky
// behind the whole south front when looking north under the bridge.
// Bin whole triangles once at load, leaving the single draw batch intact.
export function eastWingBounds(geometry,pose){
  const position=geometry.getAttribute('position'),ids=geometry.index;
  const front=new T.Box3(),side=new T.Box3();
  const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3();
  const n=ids?ids.count:position.count;
  for(let i=0;i<n;i+=3){
    p.fromBufferAttribute(position,ids?ids.getX(i):i);
    q.fromBufferAttribute(position,ids?ids.getX(i+1):i+1);
    r.fromBufferAttribute(position,ids?ids.getX(i+2):i+2);
    // One metre behind the local facade axis. The choice only affects
    // the fit, since even a straddling triangle stays entirely in one box.
    const box=Math.min(p.z,q.z,r.z)<-1?side:front;
    box.expandByPoint(p).expandByPoint(q).expandByPoint(r);
  }
  if(front.isEmpty()||side.isEmpty())return null;
  return [front,side].map(box=>box.applyMatrix4(pose).expandByScalar(.6));
}

// Thin leaf cards were exported for one-sided renderers as two copies of
// the same triangle, with opposite winding. Fold only exact index pairs:
// identical vertex indices also guarantee identical UVs and wind motion.
// Keep closed stems one-sided. Reject a whole mesh if its exporter shares
// vertices between those two classes, so the flag never interpolates.
function leafCards(g,material,variants){
  const ix=g.index?.array;
  if(!material.uniforms?.botanical?.value||!(ix instanceof Uint16Array)||
     material.side!==T.FrontSide||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity)return material;
  const flags=new Uint8Array(g.attributes.position.count);
  const paired=new Uint8Array(ix.length/3);
  let count=0;
  for(let i=0;i<ix.length;i+=3){
    if(paired[i/3])continue;
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    // Exporter emits the backs after a triangle, a quad or a 4-face spray.
    for(let step=3;step<=12&&i+step<ix.length;step*=2){
      const j=i+step;
      if(paired[j/3])continue;
      if((a===ix[j]&&b===ix[j+2]&&c===ix[j+1])||
         (a===ix[j+2]&&b===ix[j+1]&&c===ix[j])){
        paired[i/3]=1;paired[j/3]=2;
        flags[a]=flags[b]=flags[c]=255;
        count++;
        break;
      }
    }
  }
  if(!count)return material;
  const reduced=new Uint16Array(ix.length-3*count);
  for(let i=0,n=0;i<ix.length;i+=3){
    if(paired[i/3]===1)continue;
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    if(!paired[i/3]&&(flags[a]||flags[b]||flags[c]))return material;
    reduced[n++]=a;reduced[n++]=b;reduced[n++]=c;
  }
  g.setIndex(new T.BufferAttribute(reduced,1));
  // Feed exactly 0/1 through normalized bytes. The unnormalized U8
  // conversion could request a second vertex executable on first use.
  g.setAttribute('leafCard',new T.BufferAttribute(flags,1,true));
  if(!variants.has(material)){
    // Keep the existing shared weather uniforms. The same shader program
    // serves every species; no additional pass or per-frame CPU packing.
    const variant=new T.ShaderMaterial({
      uniforms:material.uniforms,vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,
      vertexColors:true,toneMapped:false,side:T.DoubleSide,defines:{DKU_LEAF_CARDS:1}
    });
    variants.set(material,variant);
  }
  return variants.get(material);
}

// A rotated grove's axis-aligned union can cover a much wider area than
// the selected tree and its shadow. Work in the batch's own coordinates.
// Keep triangles intact, grouping whole triangles by height. Each box
// covers all three vertices plus the greatest displacement allowed by
// sway57 at wind=2.3. Non-botanical relief meshes never use that shader.
function silhouette(batch){
  const g=batch.geometry,plant=batch.material.uniforms?.botanical?.value;
  if(!plant&&batch.material.name!=='Relief')return null;
  const box=g.boundingBox;
  if(!box)return null;
  if(!plant)return [box];
  const family=batch.material.uniforms.family41.value,n=family?4:1;
  const p=g.attributes.position,uv=g.attributes.uv,indices=g.index;
  const step=n/Math.max(.001,box.max.y-box.min.y);
  const tiers=Array.from({length:n},()=>new T.Box3());
  const v=new T.Vector3(),count=indices?.count??p.count;
  let tip=0;
  for(let i=0;i<count;i+=3){
    const a=indices?indices.getX(i):i,b=indices?indices.getX(i+1):i+1,c=indices?indices.getX(i+2):i+2;
    const y=(p.getY(a)+p.getY(b)+p.getY(c))/3;
    const tier=tiers[Math.max(0,Math.min(n-1,Math.floor((y-box.min.y)*step)))];
    tier.expandByPoint(v.fromBufferAttribute(p,a));
    tier.expandByPoint(v.fromBufferAttribute(p,b));
    tier.expandByPoint(v.fromBufferAttribute(p,c));
  }
  if(uv)for(let i=0;i<uv.count;i++)if(uv.getX(i)>.004)tip=Math.max(tip,Math.abs(uv.getY(i)));
  const scale=2.3*(family===2?1.32:family===7?.65:1),anchor=family?1:.39;
  const pad=new T.Vector3(.044*anchor*1.28+.023*tip,.018*tip,.018*anchor+.014*tip)
    .multiplyScalar(scale).addScalar(.002);
  return tiers.filter(t=>!t.isEmpty()).map(t=>t.expandByVector(pad));
}

// Check the positive corner of each box against the padded planes. At
// the edge of the screen, retain only planes that actually cut this box
// for the tighter silhouette pass. -1 means fully outside, 0 fully kept.
function clipMask(box,planes,boundary){
  const {min,max}=box;
  let mask=0;
  for(let i=0;i<6;i++){
    const p=planes[i],{x,y,z}=p.normal;
    const a=x<0?min.x:max.x,b=y<0?min.y:max.y,c=z<0?min.z:max.z;
    if(a*x+b*y+c*z+p.constant<0)return -1;
    if(boundary&&x*(x<0?max.x:min.x)+y*(y<0?max.y:min.y)+z*(z<0?max.z:min.z)+p.constant<0)
      mask|=1<<i;
  }
  return mask;
}

// Store the same padded extrema in tile order. After a tile passes, a
// child only needs the planes that intersect its parent. Preserve the
// original arithmetic and bit order for the silhouette and shadow tests.
function itemMask(bounds,i,planes,clipping,boundary){
  let mask=0;
  for(let bits=clipping;bits;bits&=bits-1){
    const k=31-Math.clz32(bits&-bits);
    const p=planes[k],{x,y,z}=p.normal;
    if(x*bounds[i+(x<0?0:3)]+y*bounds[i+(y<0?1:4)]+
       z*bounds[i+(z<0?2:5)]+p.constant<0)return -1;
    if(boundary&&x*bounds[i+(x<0?3:0)]+y*bounds[i+(y<0?4:1)]+
       z*bounds[i+(z<0?5:2)]+p.constant<0)mask|=1<<k;
  }
  return mask;
}

// All library transforms are yaw + scale (shade billboards are different).
// Reject a layer only if the entire oriented box lies outside a clip plane.
// No inverses or scratch matrices are needed, even with nonuniform scaling.
function inLens(tiers,pose,planes,mask){
  const m=pose.elements;
  let alive=(1<<tiers.length)-1;
  while(mask){
    const i=31-Math.clz32(mask&-mask);
    mask&=mask-1;
    const p=planes[i],n=p.normal;
    const d=n.x*m[12]+n.y*m[13]+n.z*m[14]+p.constant;
    const x=n.x*m[0]+n.z*m[2],y=n.y*m[5],z=n.x*m[8]+n.z*m[10];
    for(let k=0;k<tiers.length;k++){
      if(!(alive&(1<<k)))continue;
      const {min,max}=tiers[k];
      if(d+x*(x<0?min.x:max.x)+y*(y<0?min.y:max.y)+z*(z<0?min.z:max.z)<-.005)alive&=~(1<<k);
    }
    if(!alive)return false;
  }
  return true;
}
function shadowInLens(pose,planes,mask){
  const m=pose.elements;
  while(mask){
    const i=31-Math.clz32(mask&-mask);
    mask&=mask-1;
    const p=planes[i],n=p.normal;
    if(n.x*m[12]+n.y*m[13]+n.z*m[14]+p.constant+
      Math.abs(n.x*m[0]+n.z*m[2])+Math.abs(n.x*m[4]+n.z*m[6])<-.005)return false;
  }
  return true;
}

// Sample the authored shoots once. Use their instance matrices again after
// visibility tests, so glints follow the actual tilted and scaled crowns.
function shootTips93(geometry,tree){
  const p=geometry?.attributes.position;
  if(!p?.count)return null;
  const tips=[];
  const uv=geometry.attributes.uv;
  // Prefer the outer shoot in each sector. Interior samples would trap
  // most of the sparks below opaque layers of the same crown.
  const outer=new Int32Array(32).fill(-1);
  const radii=new Float32Array(32);
  for(let i=0;i<384;i++){
    const v=Math.floor(p.count*((i*.618034)%1)),y=p.getY(v);
    if(y<(tree?2.1:.1)||tree&&uv&&uv.getX(v)>.004&&uv.getY(v)<.6)continue;
    const x=p.getX(v),z=p.getZ(v),r=x*x+z*z;
    const sector=Math.floor(16+Math.atan2(z,x)*16/Math.PI)&31;
    if(r>radii[sector]){radii[sector]=r;outer[sector]=v;}
  }
  const spread=tree?1.09:1.02;
  for(let i=0;i<32;i++){
    const v=outer[i*13&31];
    if(v>=0)tips.push(p.getX(v)*spread,p.getY(v)+(tree?.16:.12),p.getZ(v)*spread);
  }
  return tips.length?tips:null;
}

// A single depth-tested layer. Only a visibility rebuild can change the
// anchors. Wind, twinkle and the alternating gold / blue halos run on GPU.
function fireflies93(world,breeze){
  const geometry=new T.BufferGeometry();
  const anchors=new T.BufferAttribute(new Float32Array(288*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',anchors);
  const viewport=new T.Vector4(),height93={value:720};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{breeze,height93},
    vertexShader:`uniform vec2 breeze;
      uniform float height93;
      varying vec3 tint93;
      varying vec2 light93;
      void main(){
        float seed=fract(dot(position,vec3(.573,.319,.837)));
        float t=breeze.y>.0?breeze.x:0.;
        float phase=seed*37. + t*(.71+.53*seed);
        float flare=smoothstep(-.24,.99,sin(phase*1.47));
        vec3 p=position+vec3(.17*sin(phase),.14*sin(phase*1.27),.13*cos(phase));
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float d=projectionMatrix[3][3]<.5?-eye.z:10.;
        float fade=smoothstep(.9,2.1,d)*(1.-smoothstep(18.,31.,d));
        float px=height93*projectionMatrix[1][1]*.5/max(1.,gl_Position.w);
        gl_PointSize=clamp(px*(.18+.13*seed+.24*flare),5.,38.);
        light93=vec2(fade*(.28+.7*flare),flare);
        tint93=seed<.71?vec3(1.,.69,.23):vec3(.23,.84,1.);
      }`,
    fragmentShader:`varying vec3 tint93;
      varying vec2 light93;
      void main(){
        vec2 v=abs(gl_PointCoord*2.-1.);
        float r=dot(v,v);
        float halo=max(0.,1.-r);
        float core=1.-smoothstep(.002,.047,r);
        float rays=1.-smoothstep(.012,.093,2.7*v.x*v.y+.095*v.x+.074*v.y);
        float glow=.23*halo*halo*halo+core+.89*rays*light93.y;
        gl_FragColor=vec4(mix(tint93,vec3(1.,.97,.79),core*.59),glow*light93.x);
      }`
  });
  const sparks=new T.Points(geometry,material);
  sparks.name='Fireflies93';
  sparks.frustumCulled=false;
  sparks.visible=false;
  sparks.onBeforeRender=renderer=>{height93.value=renderer.getCurrentViewport(viewport).w;};
  world.add(sparks);
  const point=new T.Vector3();
  const plants=new Map();
  return {
    register(base,alternate,tree){
      if(!base||plants.has(base))return;
      const tips=shootTips93(base.geometry,tree);
      if(!tips)return;
      const plant={tips,tree};
      plants.set(base,plant);
      if(alternate)plants.set(alternate,plant);
    },
    update(enabled,active,level,ex,ez){
      if(!enabled){sparks.visible=false;return;}
      let count=0;
      const limit=96*(level+1);
      // Read the final slots only, after the frustum and plant silhouette
      // checks. No new work in the per-instance visibility loop.
      for(const batch of active){
        const plant=plants.get(batch);
        if(!plant)continue;
        const {tips,tree}=plant,available=tips.length/3;
        const slots=batch.userData.slots;
        for(let k=0;k<batch.count&&count<limit;k++){
          const pose=slots[k],x=pose.elements[12],z=pose.elements[14];
          const d2=(x-ex)**2+(z-ez)**2;
          if(d2>961)continue;
          let i=Math.floor(Math.abs(x*127+z*213))%available;
          const n=Math.min(available,limit-count,tree?(d2<324?4+level*2:3):d2<169?2:1);
          for(let j=0;j<n;j++){
            point.fromArray(tips,i*3).applyMatrix4(pose);
            point.toArray(anchors.array,count++*3);
            i=(i+1)%available;
          }
        }
      }
      sparks.visible=count>0;
      if(!count)return;
      geometry.setDrawRange(0,count);
      anchors.clearUpdateRanges();
      anchors.addUpdateRange(0,count*3);
      anchors.needsUpdate=true;
    }
  };
}

// Premultiplied pigment and coverage for the crossed clusters on the
// existing branch tips. The same two-channel mip chain serves every
// season, instance, reflection camera and level of detail. Light direction,
// wind and species colour still come from the world-space vertex shader.
function leafMasks92(pixels){
  const size=leafSize,layers=leafLayers;
  const mask=new T.DataArrayTexture(pixels,size,size,layers);
  mask.format=T.RGFormat;
  mask.unpackAlignment=1;
  mask.magFilter=T.LinearFilter;
  mask.minFilter=T.LinearMipmapLinearFilter;
  mask.generateMipmaps=true;
  mask.needsUpdate=true;
  return mask;
}

// A mirror often sees the opposite bank. It may not use the main camera's
// selection or its visibility history. Group the immutable tile bounds across
// species, then recover their original traversal order with a reusable bitset.
// The loose tile test (including its Y distance) remains exactly the V117
// test. Rebuild when placements are retired, not when light or wind changes.
function mirrorIndex117(sets){
  const rows=[],zones=new Map();
  for(const {kind,tree,tiles} of sets){
    if(!tree)continue;
    const distant=kind.replace('canopy','distant'),far=kind.replace('canopy','horizon');
    for(const tile of tiles){
      if(!tile.items.length)continue;
      const {x,z}=tile.center,sector=Math.floor(x/88)+65536*Math.floor(z/88);
      let zone=zones.get(sector);
      if(!zone){zone={box:new T.Box3(),ids:[]};zones.set(sector,zone);}
      zone.box.union(tile.box);
      zone.ids.push(rows.length);
      rows.push({tile,distant,far});
    }
  }
  const cells=[...zones.values()],bits=new Uint32Array(Math.ceil(rows.length/32));
  function select(eye,lens){
    bits.fill(0);
    for(let i=0;i<cells.length;i++){
      const c=cells[i];
      if(c.box.distanceToPoint(eye)>126||!lens.intersectsBox(c.box))continue;
      const ids=c.ids;
      for(let j=0;j<ids.length;j++)bits[ids[j]>>>5]|=1<<(ids[j]&31);
    }
    return bits;
  }
  return {rows,select};
}

// A few trees entering or leaving either edge of the view can leave most of
// a stable instance buffer unchanged. At most two uploads, and only split
// when avoiding a substantial transfer. If the last draw was gated by the
// streaming barrier, dirtyRange94 unions all pending edits before submission.
function publishPoses117(batch){
  const {first,end,gapStart,gapEnd}=batch.userData;
  if(first===-1)return;
  const attr=batch.instanceMatrix;
  if(gapEnd-gapStart>=32&&!attr.updateRanges.length){
    attr.addUpdateRange(16*first,16*(gapStart-first));
    attr.addUpdateRange(16*gapEnd,16*(end-gapEnd));
    attr.needsUpdate=true;
  }else dirtyRange94(attr,16*first,16*(end-first));
}

export async function court(world,data,outdoor,prepared=null,leavesReady=warmLeaves117(art)){
  const response=prepared?null:await art('pack/iris.bin');
  if(!prepared&&!response.ok)throw Error('iris.bin');
  const lib=prepared?await prepared:await readLibrary(await response.arrayBuffer(),data.assets?.['iris.bin']?.bytes);
  const season={value:new T.Color(0xffffff)},breeze={value:new T.Vector2()};
  const starry93=outdoor.starry93||{value:0};
  // Tree dyes are fixed per family, not per vertex. Reuse one leaf shader
  // for all seasonal crowns without the family-by-family tint switches.
  const white=new T.Vector3(1,1,1);
  const insideDye=new T.Vector3(.897,.945,1.066);
  const middleDye=new T.Vector3(.907,.954,.981);
  const wax=[white,new T.Vector3(.842,.954,.938),new T.Vector3(.88,1.015,.93),white,
    new T.Vector3(1.138,1.059,.79),white,new T.Vector3(.722,.877,.868),new T.Vector3(.761,.898,.944),white];
  const masks92={value:leafMasks92(await leavesReady())};
  const window122={value:new T.Vector4()};
  function lacquer(leaves,lantern=false,species=0,family41=0){
    return new T.ShaderMaterial({
      vertexColors:true,toneMapped:false,
      uniforms:{...outdoor,starry93,masks92,window122,
        interior86:{value:family41===4||family41===5?insideDye:family41===2?new T.Vector3(.94,1.025,1.06):white},
        mantle86:{value:family41===1||family41===6?middleDye:white},wax86:{value:wax[family41]||white},
        family41:{value:family41},species:{value:species},season,botanical:{value:leaves?1:0},bulb:{value:lantern?1:0},breeze:leaves?breeze:{value:new T.Vector2()}},
      vertexShader:`uniform vec3 season,interior86,mantle86,wax86;
        uniform vec4 era28,cloud28,cap28,rim28,sun28;
        uniform highp sampler2DArray casters92;
        uniform vec4 slope92;
        uniform float pixel92;
        varying vec2 branchUV;
        uniform vec2 breeze;
        uniform float family41,starry93;
        varying vec2 glint93;
        varying vec4 crown94;
        #ifdef DKU_LEAF_CARDS
          attribute float leafCard;
          const float botanical=1.;
        #else
          uniform float botanical,bulb,species;
        #endif
        varying vec3 fibres;
        varying vec3 albedo;
        uniform vec4 window122;
        varying vec3 sight122;
// DKU_SHARED_GROVE
        void main(){
          branchUV=uv;
          if(family41==4.&&uv.x>=32.&&uv.x<63.&&era28.y!=2.){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
          }
          vec3 origin28=instanceMatrix[3].xyz;
          #ifdef DKU_LEAF_CARDS
            vec3 local=position;
          #else
            vec3 local=species>.5?fauna28(position,origin28,species):position;
          #endif
          fibres=vec3(vec2(local.x+.437*local.z,local.y-.347*local.z),botanical);
          #ifdef DKU_LEAF_CARDS
            fibres.z+=leafCard;
          #endif
          if(color.r>color.g)fibres.xy=vec2(fibres.y*.074,fibres.x*.53);
          else fibres.xy*=.093;
          // These batches live at world identity throughout their lifetime.
          vec4 pos=instanceMatrix*vec4(local,1.);
          // Sample before wind displacement. Paint stays attached to the mesh.
          crown94=vec4(pos.xyz,0.);
          // Project against the avatar, not screen centre. This stays
          // registered when the overhead lens leads or the user zooms.
          sight122=mat3(viewMatrix)*(pos.xyz-window122.xyz);
          if(breeze.y>.5){
            local+=sway57(local,pos.xyz,origin28,uv,breeze,family41,color.rgb);
            pos=instanceMatrix*vec4(local,1.);
          }
          vec4 eye=viewMatrix*pos;
          float mist=starry93>.5&&projectionMatrix[3][3]<.5?.216*smoothstep(42.,206.,-eye.z):projectionMatrix[3][3]<.5?.009*smoothstep(116.,416.,-eye.z):0.;
          glint93=vec2(0.);
          // Survey batches also contain the stone rim and metal trim. Select
          // green pigment only, without applying wind to the surrounding slab.
          bool border94=family41==10.&&color.g>max(color.r*1.075,color.b*1.17);
          if(starry93>.5&&(botanical>.5||family41==9.||border94)){
            // Sweep across all levels of detail in world metres. The
            // original pigment distinguishes bark, petals and foliage.
            bool flower=!border94&&(family41>=8.||family41==0.)&&(color.r>.41||color.b>.37);
            bool blade=uv.x>.004||color.g>max(color.r*.88,color.b*1.07);
            bool low=family41==0.||family41>=9.;
            float lift=low?smoothstep(.01,.68,local.y):smoothstep(1.3,5.9,local.y);
            float seed=fract(dot(origin28.xz,vec2(.371,.119)));
            crown94.w=flower?3.:blade?2.:1.;
            // Keep a consistent field across leaf cards, instanced bushes,
            // crown proxies and the low poly ridge silhouettes.
            crown94.xyz+=vec3(seed*6.,seed*2.,seed*3.);
            float phase=dot(pos.xyz,vec3(.89,1.74,.51))-(breeze.y>.0?breeze.x*1.18:0.);
            float wave=smoothstep(.54,1.,sin(phase));
            float edge=smoothstep(-1.7,1.6,dot(pos.xz-origin28.xz,vec2(-.76,.65)));
            float light=(.13+.48*lift+.39*edge)*(.57+.43*lift);
            float pigment=clamp(dot(color.rgb,vec3(.68,2.65,.67)),.11,1.);
            vec3 dusk=vec3(.003,.009,.039);
            vec3 jade=mix(vec3(.009,.079,.259),vec3(.012,.237,.236),seed);
            if(family41==2.)jade=vec3(.012,.186,.215);
            if(family41==4.)jade=mix(jade,vec3(.477,.266,.041),.21+.63*lift);
            vec3 c=dusk+jade*pigment*light;
            if(blade||flower){
              float shine=light*(.22+.78*pigment)*wave;
              c+=mix(vec3(.034,.189,.228),vec3(.62,.327,.044),step(.78,seed))*shine;
              if(flower)c=dusk+color.rgb*vec3(.83,.61,.97)*(.38+light)+vec3(.18,.067,.102)*lift;
              float near93=projectionMatrix[3][3]<.5?1.-smoothstep(6.,18.,-eye.z):1.;
              glint93=vec2(near93*light,near93*shine);
            }else c=dusk+color.rgb*vec3(.126,.274,.61)+vec3(.012,.033,.064)*edge*lift;
            albedo=mix(c,vec3(.018,.054,.156),mist*3.54);
          }else{
            albedo=foliage28(mix(color.rgb,vec3(.644,.778,.801),mist),pos.xyz-origin28,origin28,botanical,projectionMatrix[3][3]<.5?-eye.z:0.)*season;
            // One integer fetch per plant vertex. Camera-independent
            // directional shade, including the colonnade and roof returns.
            if(botanical>.5&&slope92.w>.01&&eye.z> -235.){
              ivec2 size92=textureSize(casters92,0).xy;
              vec2 sample92=(pos.xz-pos.y*slope92.xy)*pixel92+.5*vec2(size92);
              ivec2 cell=clamp(ivec2(sample92),ivec2(0),size92-1);
              float h=floor(255.*texelFetch(casters92,ivec3(cell,int(slope92.z)),0).r+.5);
              float density=floor((h-201.)/18.);
              float block=h>200.?(.138+.16*density)*smoothstep(.58,2.41,(h-200.-density*18.)*.75-pos.y)
                :smoothstep(.35,1.54,h*(1./5.5)-pos.y);
              float strength=block*slope92.w*(1.-.86*cloud28.x)*(1.-smoothstep(175.,235.,-eye.z));
              albedo*=vec3(1.)-vec3(.813,.776,.683)*strength;
            }
          }
          #ifndef DKU_LEAF_CARDS
          float lit=bulb*smoothstep(.17,.42,color.g)*smoothstep(2.66,2.71,position.y);
          lit*=1.-smoothstep(.35,.93,season.g);
          albedo=mix(albedo,vec3(1.,.709,.331),lit*(1.-mist));
          #endif
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`varying vec3 albedo;
        uniform vec4 window122;
        varying vec3 sight122;
        uniform float family41,starry93;
        varying vec2 glint93;
        varying vec4 crown94;
        varying vec3 fibres;
        varying vec2 branchUV;
        uniform sampler2D astral93;
        uniform float starClock93;
        vec3 oil94(vec3 prev){
          vec3 p=crown94.xyz;
          bool petal=crown94.w>2.55, wood=crown94.w<1.42;
          vec2 q=vec2(p.x+.67*p.z,p.y-.41*p.z);
          if(family41>=9.||family41==0.)q=vec2(p.x-.58*p.y,p.z+p.y)*1.95;
          // Wind around a different centre for each penumbra. Evaluate the
          // orientation once at each brush cell, then stroke along its tangent.
          vec2 c=fract(q*.243+.5)-.5;
          float a=2.93*exp(-6.1*dot(c,c));
          vec2 w=q*.243-c+mat2(cos(a),sin(a),-sin(a),cos(a))*c;
          vec3 imp=texture2D(astral93,.11+.77*fract(w*.189)).rgb;
          float luma=clamp(imp.b*.78+imp.g*.65+imp.r*.42,0.,1.);
          float body=smoothstep(.018,.39,prev.g+.44*prev.r+.33*prev.b);
          vec3 ink=mix(vec3(.006,.014,.099),vec3(.018,.112,.502),luma);
          vec3 turquoise=mix(vec3(.019,.22,.55),vec3(.061,.66,.63),luma);
          vec3 color=mix(ink,turquoise,body*.88)*(.5+.62*body);
          vec2 flow=w*vec2(18.,54.);
          flow.y+=.8*sin(flow.x*1.25)+.37*sin(flow.x*3.1);
          flow.x+=fract(floor(flow.y)*.618034);
          vec2 d=fract(flow)-.5;
          float grain=fract(dot(floor(flow),vec2(.61803,.38131)));
          vec2 ext=fwidth(flow);
          float dash=(1.-smoothstep(.04,.23,d.x*d.x+2.9*d.y*d.y))*(1.-smoothstep(.36,1.31,ext.y));
          float line=(.28+.72*grain)*dash;
          float spark=smoothstep(.78,.99,grain)*(.71+.29*cos(starClock93*.92+q.x*1.41));
          float gold=clamp(smoothstep(.1,.61,imp.r-imp.b*.43)+spark+.35*step(.21,prev.r-prev.b),0.,1.);
          vec3 accent=mix(vec3(.14,.53,.79),vec3(1.,.66,.081),gold);
          color+=accent*(line*(.21+body*.65)+gold*(.06+.26*body));
          if(wood)color=prev*.67+color*.24;
          if(petal)color=mix(color,mix(vec3(.33,.16,.64),vec3(1.,.63,.121),body),.53)+accent*(.17+line);
          return mix(color,prev,.21)+prev*vec3(.21,.17,.13);
        }
        uniform highp sampler2DArray masks92;
        // DKU_SHARED_PROCEDURAL
        void main(){
          #ifdef DKU_LEAF_CARDS
            if(!gl_FrontFacing&&fibres.z<1.5)discard;
          #endif
          if(window122.w>0.&&family41>=1.&&family41<=8.&&sight122.z>-.09){
            // Local clearing with a feathered edge. Keep the trunk and
            // branches beyond the sight line rather than dropping a tree.
            float radius=length(sight122.xy*vec2(1.,.77))/window122.w;
            if(radius<.80)discard;
            if(radius<1.08){
              float stipple=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005838))));
              if(stipple>smoothstep(.80,1.08,radius))discard;
            }
          }
          // Reject empty card area before the painted detail work.
          vec3 dye=albedo;
          float shape94=1.,seam94=0.;
          if(branchUV.x>63.){
            float layer=floor(branchUV.x)-64.;
            if(family41==2.||family41==7.)layer+=4.;
            if(family41==4.||family41==5.)layer+=8.;
            vec2 q=vec2(fract(branchUV.x),branchUV.y);
            vec2 tuft=texture(masks92,vec3(q,layer)).rg;
            if(tuft.g<.391)discard;
            dye*=1.597*tuft.r/max(.426,tuft.g);
          }else if(branchUV.x>.004){
            float shape=spray57(branchUV,family41);
            // Adjacent discarded texels have a negative shape. Take the
            // derivative before discard for a thin, screen-space gold seam.
            float seam=starry93>.5?smoothstep(.86,1.87,fwidth(shape)):0.;
            if(shape<.0)discard;
            shape94=shape;seam94=seam;
          }
          if(starry93>.5&&crown94.w>.5)dye=oil94(albedo);
          if(branchUV.x>.004){
            float shape=shape94,seam=seam94;
            dye*=shape;
            // Keep the central vein on the curved rachis used by spray57.
            // Only the brightest edges catch gold as the breeze passes.
            if(glint93.x>.001){
              float t=branchUV.y,key=fract(floor(branchUV.x)*.618034);
              float stem=abs((fract(branchUV.x)-.5)*2.04-.092*sin(4.6*t+key*6.28)*t);
              float vein=1.-smoothstep(.006,.041,stem);
              float rim=(seam*.64+smoothstep(1.14,1.31,shape)*.46)*smoothstep(.16,.71,t);
              dye+=vec3(.021,.297,.306)*vein*(glint93.x*.41+glint93.y);
              dye+=vec3(.94,.513,.086)*rim*(glint93.x*.09+glint93.y*1.43);
            }
          }
          #ifndef DKU_LEAF_CARDS
          if(fibres.z>.5)
          #endif
          {
            vec2 grain=fibres.xy*21.3;
            float fade=1.-smoothstep(.28,.98,length(fwidth(grain)));
            dye*=1.+.21*fade*(noise56(grain)-.5);
          }
          #ifndef DKU_LEAF_CARDS
          if(family41<.5 && fibres.z>.5 && branchUV.x<.004){
            // The low border has no UV sprays. Keep the veins on the
            // stem as well as on the distant folded leaves.
            vec2 blade92=fibres.xy*177.;
            float fade92=1.-smoothstep(.24,1.16,length(fwidth(blade92)));
            if(fade92>.01){
              vec2 cell92=fract(blade92)-.5;
              float bud92=1.-smoothstep(.087,.246,dot(cell92,cell92));
              float fleck92=noise56(blade92*1.68)-.5;
              dye*=1.+fade92*(.556*fleck92+.295*(bud92-.36));
            }
          }
          #endif
          gl_FragColor=vec4(dye,1.);
          #include <colorspace_fragment>
        }`
    });
  }
  const dyes=lacquer(false),leaves=lacquer(true),lights=lacquer(false,true),lotus=lacquer(false,false,0,9);
  const trees41=Array.from({length:8},(_,i)=>lacquer(true,false,0,i+1));
  const borderPlants94=lacquer(false,false,0,10);
  function pigment41(key){
    if(/^(?:far)?(?:planter|fw.*(?:Fluted|Bed|Hedge|Shrub|Plant|Sedge|Wells|Border|Bush|Reeds|Meadow|BrookRow|BrookTips|Garden|Grass|81107))/.test(key))return borderPlants94;
    const crown=/^(?:canopy|distant|horizon|ridge)([0-6])$/.exec(key);
    if(crown)return trees41[Number(crown[1])];
    if(key.endsWith('bareOak'))return trees41[4];
    const bare=/^(?:far|ridge)?bare([12346]?)$/.exec(key);
    if(bare)return trees41[Number(bare[1]||4)];
    if(key.endsWith('blossom'))return trees41[7];
    if(/^(?:far)?waterRose/.test(key))return lotus;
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
  const fireflies=fireflies93(world,breeze);
  const shades=contact(.275),plane=new T.PlaneGeometry(2,2);
  const batches={},m=new T.Matrix4(),sm=new T.Matrix4();
  const volumes={},counts={};
  const widths={posters:1.05,vending:.67,parcel:1.32,rack:1.18,bicycle:.8,bicycleOchre:.8,bicycleGraphite:.8,bicycleSilver:.8,pennant:1.64,lantern:.55,shelf:1.58,planter:.53};
  for(const room of Object.values(data.iris))
    for(const [key,list] of Object.entries(room))counts[key]=Math.max(counts[key]||0,list.length);
  const maxCount=Object.values(counts).reduce((a,b)=>a+b,0);
  const treeCapacity=Object.entries(counts).reduce((n,[name,count])=>n+(name.startsWith('canopy')?count:0),0);
  counts.blossom=counts.canopy2;
  const winterCrown={canopy1:'bare1',canopy2:'bare2',canopy3:'bare3',canopy4:'bare',canopy6:'bare6'};
  for(const [kind,winter] of Object.entries(winterCrown))counts[winter]=counts[kind]||0;
  const retainedOak=(kind,x,z)=>kind==='canopy4'&&x>225.&&x<267.&&z> -6.1&&z< -5.3;
  counts.bareOak=(data.iris.campus.canopy4||[]).filter(([x,_,z])=>retainedOak('canopy4',x,z)).length;
  // Culling writes the active set. Keep neighbouring library entries in
  // small identity-only pages, so a renderer skips pages with no visible
  // props. Scene traversal still reaches every resource during disposal.
  let page=null;
  function group(key,geom,n,mat){
    const g=new T.InstancedMesh(geom,mat,n);
    g.name=key;
    // Root-level immutable transforms. Per-instance matrices still stream.
    g.matrixAutoUpdate=false;
    g.matrixWorldAutoUpdate=false;
    g.frustumCulled=false;g.count=0;g.visible=false;
    g.instanceMatrix.setUsage(T.DynamicDrawUsage);
    g.userData.slots=[];
    // Only these large batches have interchangeable drawing order. Keep
    // authored order for transparent panes, signs and other survey props.
    if(key==='shade'||/^(canopy|distant|horizon|ridge)/.test(key)){
      const Slot=n<=65535?Uint16Array:Uint32Array;
      const index=new Slot(key==='shade'?maxCount:treeCapacity);
      g.userData.stable={index,seen:new Uint32Array(n),waiting:[]};
    }
    if(!page||page.children.length===16){
      page=new T.Group();
      page.visible=false;page.layers.enableAll();
      page.matrixAutoUpdate=page.matrixWorldAutoUpdate=false;
      // Both the page and all its batches remain at world identity. Only
      // instanceMatrix changes, separately uploaded by WebGLObjects.
      page.updateMatrixWorld=()=>{};
      world.add(page);
    }
    batches[key]=g;page.add(g);
  }
  const variants=new Map();
  for(const o of lib.children){
    const key=o.name;
    const slots=counts[key.replace(/^(distant|horizon|ridge)(\d)/,'canopy$2').replace(/^(far|sky|ridge)/,'')]||1;
    group(key,o.geometry,slots,leafCards(o.geometry,pets[key]||pigment41(key),variants));
    // Field placement and culling already use the union of the precise
    // accessor boxes. For a single instance the sort centre is identical.
    // Avoid two full CPU walks over millions of static survey vertices.
    if(slots===1&&/^(far)?fw/.test(key)&&o.geometry.boundingBox){
      o.geometry.boundingSphere=o.geometry.boundingBox.getBoundingSphere(new T.Sphere());
      o.geometry.boundingSphere.radius+=.0001; // cover decimal accessor rounding
    }else o.geometry.computeBoundingSphere();
    volumes[key]=o.geometry.boundingSphere;
    o.material?.dispose();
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
  petal.instanceMatrix.setUsage(T.DynamicDrawUsage);
  petal.frustumCulled=false;world.add(petal);
  const palettes=[['ffd5c9','f9ada6','efbec0','fff6e6'],['9db852','e1e99b','b3cf7d','f5edaa'],['f4c339','bf5e28','e49333','f7ca65'],['ffffff','d6ecff','fffafa','f2faff']];
  // Static tile bounds include the largest instance's culling margin.
  // Reject an entire tile before testing individual plants and the sightline.
  const options=new URLSearchParams(globalThis.location?.search);
  const patches=new Map(),indices=new Map();
  for(const [scene,room] of Object.entries(data.iris)){
    const sets=[];
    patches.set(scene,sets);
    const crowns=new Map();
    let shadeId=0,treeId=0;
    // Petal litter marks the documented flowering trees. A low fork in
    // a hedge or the AB beds does not imply a flowering magnolia.
    const flowerSites=new Set((room.petals||[]).map(([a,,b])=>a+','+b));
    for(const [name,points] of Object.entries(room))if(name.startsWith('canopy')){
      for(const [x,,z,k] of points)crowns.set(x+','+z,k);
    }
    for(const [kind,points] of Object.entries(room)){
      // Continuous graded IB aprons replace two overlapping thin panels.
      if(kind==='fw81080'||kind==='fw81083')continue;
      // The long-jump pit is a proposal (0205–0213). Show it only on request.
      if(kind==='fw60Jump'&&options.get('jumps')!=='on')continue;
      if(kind==='fw55Jump'&&options.get('jumps')!=='high')continue;
      if((kind.startsWith('fw67Event')||kind==='fw67Banner'||kind==='fw55Practice'||kind==='fw55Pitch'||kind==='fwMeet')&&options.get('meet')!=='on')continue;
      if(['fw53Read','fw53Chalk','fw53Grad','fw53Cove','fw53Reeds','fw53Lake','fw53Waters','fw53Span','fw53Trellis'].includes(kind)&&options.get('props')!=='on')continue;
      const tree=kind.startsWith('canopy'),bound=volumes[kind];
      const shore=kind.startsWith('waterRose')||kind==='shoreIris';
      const small=kind.startsWith('v41Meadow57')||['grass','butterfly','petals','ginkgo','v41GrassEdge'].includes(kind);
      const scooter=kind.startsWith('fwScoot');
      const shade=(scooter||kind.startsWith('fw55Club')||!shore&&!kind.startsWith('fw')&&!kind.startsWith('v41')&&!['teaHall','atriumTrim','seal','cord','grass','bird','butterfly','duck','rushes','petals','ginkgo'].includes(kind));
      const strip=kind.startsWith('fwPath');
      // Survey geometry can be authored far from its instance origin. Bound
      // both detail levels so the same test works across distance changes.
      let localBox=null,wing=null;
      if(kind.startsWith('fw')){
        localBox=new T.Box3();
        for(const batch of [batches[kind],batches['far'+kind]]){
          if(!batch)continue;
          if(!batch.geometry.boundingBox)batch.geometry.computeBoundingBox();
          localBox.union(batch.geometry.boundingBox);
        }
      }
      // Do not change the authored distance tests. The old sphere around
      // a tree is large enough to admit entire off-screen rows on wide
      // lenses. Bound the union of seasonal silhouettes and all LODs.
      let plantBox=null;
      if(!localBox&&batches[kind]?.material.uniforms?.botanical?.value){
        plantBox=new T.Box3();
        const keys=[kind,'far'+kind];
        if(tree){
          for(const level of ['distant','horizon','ridge'])keys.push(kind.replace('canopy',level));
          const winter=winterCrown[kind];
          if(winter)for(const prefix of ['','far','ridge'])keys.push(prefix+winter,prefix+'bare');
          if(kind==='canopy4')keys.push('bareOak','farbareOak','ridgebareOak');
          if(kind==='canopy2')keys.push('blossom','farblossom','skyblossom','ridgeblossom');
        }
        for(const k of keys){
          const geom=batches[k]?.geometry;
          if(!geom)continue;
          if(!geom.boundingBox)geom.computeBoundingBox();
          plantBox.union(geom.boundingBox);
        }
        // sway57 can add at most 2.3 * 1.32 * (.044 * 1.28 + .023)
        // local metres per axis. Expand before applying the instance scale.
        plantBox.expandByScalar(.32);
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
          // F035/353: upright deciduous stand west of the axis and the
          // compact conifer belt beyond the south entrance.
          if(kind==='canopy3'&&a>87&&a<130&&b>93&&b<146)
            pose.scale(new T.Vector3(.516,.909,.538));
          if(kind==='canopy5'&&a>111&&a<128&&b>214&&b<224)
            pose.scale(new T.Vector3(.734,1.441+.094*seed,.695));
          if(kind==='canopy0'&&b>260&&b<290&&Math.abs(a-160.62)>20)
            pose.scale(new T.Vector3(.914,1.072,.957));
          // Shorter, less regular open crowns outside the double court.
          if((kind==='canopy3'||kind==='canopy4')&&a< -279.&&a> -306.&&b>99.&&b<154.)
            pose.scale(new T.Vector3(.76+.09*seed,.931+.112*seed,.773));
          // Four tall, narrow terrace trees share the well centres.
          if(kind==='canopy4'&&(a===-216.65||a===-206.42)&&(b===-46.65||b===-55.1))
            pose.scale(new T.Vector3(.76,1.08,.76));
        }
        // The shrubs around the grove form short, low clumps on either
        // side of the diagonal path. The tree wells stay open.
        if(kind==='v38Clipped'&&a>108&&a<130&&b>99&&b<146)
          pose.scale(new T.Vector3(1.17,.857,1.036));
        // Match the paint to the wider evergreen trunk while leaving
        // the summer and bare-tree origins at the same ground mark.
        if(kind==='fw50Wash'&&a< -238&&b<.6)
          pose.scale(new T.Vector3(1.166,1.,1.166));
        pose.setPosition(a,h+(sluices.has(kind)?-sluiceDrop:waterOffset(kind,a,b)),b);
        // Long bends are not centred on their placement point. Rotate the
        // combined near/far bounds before making either culling decision.
        if(kind==='fw62East'&&points.length===1&&!batches['far'+kind]){
          wing=eastWingBounds(batches[kind].geometry,pose);
        }
        const box=localBox?.clone().applyMatrix4(pose).expandByScalar(.6);
        const center=box?box.getCenter(new T.Vector3()):bound.center.clone().applyMatrix4(pose);
        const r=(box?box.getSize(new T.Vector3()).length()*.5:bound.radius*(strip?Math.max(1,k):k))+(kind==='bird'?16:kind==='duck'&&Math.abs(b+37)<1?7.6:1.8);
        if(box)patch.box.union(box);
        else patch.box.expandByPoint(center);
        patch.radius=Math.max(patch.radius,box?1.8:r);
        const w=(tree?2.61:kind.startsWith('fw55Club')?2.07:kind.startsWith('bed')?1.62:1.06)*k;
        // Keep the contact ellipse under the wheels even on the
        // diagonal racks. It shares the existing ground shadow draw.
        const shadow=scooter?new T.Matrix4().makeRotationY(rot)
          .multiply(sm.makeRotationX(-Math.PI/2)).scale(new T.Vector3(.478*k,1.21*k,1))
          .setPosition(a,h+.008,b):shade?new T.Matrix4().makeRotationX(-Math.PI/2)
          .scale(new T.Vector3(w,w*.84,1)).setPosition(a+.19*w,h+.031,b+.11*w):null;
        // Fallback winter meshes can receive multiple species. Give each tree a
        // unique ID within its scene. A shadow has a separate index.
        if(tree)pose.placement88=treeId++;
        if(shadow)shadow.placement88=shadeId++;
        const cover=tree?k:(kind==='fwLime'||kind==='fwFineTree'||kind==='fw50Wash'||kind.startsWith('fw69SeatFork'))?(crowns.get(a+','+b)||0):0;
        const bloom=kind==='canopy2'&&flowerSites.has(a+','+b);
        const clip=plantBox?plantBox.clone().applyMatrix4(pose):box;
        if(plantBox&&shadow){
          // The coarse box must contain both the plant and its shadow.
          clip.min.x=Math.min(clip.min.x,a-.81*w);clip.max.x=Math.max(clip.max.x,a+1.19*w);
          clip.min.z=Math.min(clip.min.z,b-.73*w);clip.max.z=Math.max(clip.max.z,b+.95*w);
          clip.min.y=Math.min(clip.min.y,h);clip.max.y=Math.max(clip.max.y,h+.04);
        }
        // The autumn exceptions depend only on the species and planting
        // coordinates. Main and reflected cameras share this schedule.
        const crown=tree?crownSchedule(kind,a,b):null;
        // These dimensions are fixed by the source planting. Keep the two
        // original scales so the exact LOD boundaries survive preset changes.
        const smallScale=tree&&k<1.15?Math.max(.71,.35+.565*k):1;
        const bankScale=tree&&k>1.37&&(b>216||a< -302&&b>86)
          ?Math.min(2.066,.786+.584*k):smallScale;
        patch.items.push({a,h,b,k,center,r,pose,shadow,cover,box:clip,bloom,crown,smallScale,bankScale});
      }
      const tiles=[...grid.values()];
      for(const patch of tiles){
        // For a dense planting use the union of the actual padded crown
        // and shade bounds. A tile wholly inside the lens needs no repeated
        // six-plane checks. Leave mixed or tiny groups to the item path.
        if(patch.items.length>=5&&patch.items.every(item=>item.box)){
          patch.clip=new T.Box3();
          for(const item of patch.items)patch.clip.union(item.box);
        }
        patch.center=patch.box.getCenter(new T.Vector3());
        patch.radius+=patch.box.getSize(new T.Vector3()).length()*.5+.002;
      }
      const alternate=batches[tree?kind.replace('canopy','distant'):'far'+kind];
      if(tree||shore||/^(bed|v38Hedge|v38Clipped|v40Azalea)/.test(kind))
        fireflies.register(batches[kind],alternate,tree);
      sets.push({kind,tiles,tree,shore,small,bound,wing,alternate,rule:classify(kind,!!alternate),
        // Only the major stone/glass envelopes are legible outside the
        // pedestrian band. Keep the hardware, decals and shrubs local.
        // F060..125. At 520-630 m these four existing assemblies
        // form the silhouette of the entire dining hall against glass.
        dining:/^fw(?:62South|67WestShade|69WestShadeReturn|69DiningCorner)$/.test(kind),
        elevation:/^fw(?:47(?:Community|South)|48(?:East|West|North|Grid|Loggia|Quay)|49(?:WestWing|Turn|Canal|NorthGlass|LibraryBay|NorthCourt)|50Innovation|52Graduate|56(?:Academic|Innovation)|62(?:East|South|Link|West|Service|Bay15)|63(?:Admin|Library)|66(?:Lab|Lecture|WestEnd|Atrium|EastRecess)|67NorthWing|68(?:AB|Arrival|Reading)|69(?:CornerAD|DiningCorner|EastReturn|EastEnds|ShortWing)|79Hall|92Estate)/.test(kind),
        fixed:!tree&&!shore&&!small&&!alternate&&!/^fw(Fine|8[12])/.test(kind)&&kind!=='lantern',
        batch:batches[kind],width:widths[kind]||0,
        ridge:tree?batches[kind.replace('canopy','ridge')]:null,horizon:tree?batches[kind.replace('canopy','horizon')]:null});
    }
    indices.set(scene,spatialIndex(sets));
  }
  // The broad phase can admit several thousand tiles during a quick pan.
  // Keep numeric rejection tests sequential and avoid following matrix,
  // material and instance references for the large majority outside the lens.
  // Rebuild only when a placement is retired, never while steering the camera.
  function spatialIndex(sets){
    const index=sectorIndex(sets);
    const entries=index.entries;
    let n=0,boxes=0;
    for(const {tile} of entries){
      n+=tile.items.length;
      // A tile belongs to just one kind, so all or none have clip boxes.
      if(tile.items[0]?.box)boxes+=tile.items.length;
      if(tile.clip)boxes++;
    }
    const clips=new Float64Array(boxes*6);
    // Preserve double precision at the same lens and distance thresholds.
    const bounds=new Float64Array(entries.length*4);
    const points=new Float64Array(n*4);
    let offset=0,clipOffset=0;
    for(let i=0;i<entries.length;i++){
      const {center,radius,items}=entries[i].tile;
      const p=i*4;
      bounds[p]=center.x;bounds[p+1]=center.y;bounds[p+2]=center.z;bounds[p+3]=radius;
      // Interleave each dense tile's padded union box with its children.
      // The whole index is rebuilt when the planting changes.
      const box=entries[i].tile.clip;
      entries[i].tileOffset=box?clipOffset:-1;
      if(box){
        box.min.toArray(clips,clipOffset);
        box.max.toArray(clips,clipOffset+3);
        clipOffset+=6;
      }
      entries[i].offset=offset;
      entries[i].clipOffset=items[0]?.box?clipOffset:-1;
      for(const item of items){
        if(item.box){
          item.box.min.toArray(clips,clipOffset);
          item.box.max.toArray(clips,clipOffset+3);
          clipOffset+=6;
        }
        const c=item.center;
        points[offset++]=c.x;points[offset++]=c.y;points[offset++]=c.z;points[offset++]=item.r;
      }
    }
    // Reflections use only canopy groups. Rebuild this list together
    // with the main index when a landmark retires any original planting.
    const trees=mirrorIndex117(sets);
    // Keep the full reflection margin only on surfaces that can actually
    // appear in the court mirror. Evaluate the original sphere-based
    // sector mask at the ordinary field of view for everything else.
    // Consecutive tile intervals preserve author order without sorting.
    let start=0;
    const groups=sets.map(g=>{
      const row={layer:g.batch.layers,first:start,end:start+g.tiles.length};
      start=row.end;
      return row;
    });
    function addMirror(bits){
      for(let i=0;i<groups.length;i++){
        const g=groups[i];
        if(g.layer.isEnabled(2))
          for(let j=g.first;j<g.end;j++)bits[j>>>5]|=1<<(j&31);
      }
    }
    // Reflector layers are assigned by view after the survey is bound.
    // Preserve the wider selection for secondary cameras and for the
    // tree LOD history. Three derives the transparent sort centre from
    // the first visible set of instances. Preserve that set for blended
    // glass and netting. A replacement index rebuilds this bitset too.
    let mask=null;
    function extendedTiles(){
      if(mask)return mask;
      mask=new Uint32Array(Math.ceil(entries.length/32));
      const shared=b=>b.layers.mask!==1||b.material.transparent||!b.material.depthWrite;
      for(let i=0;i<entries.length;i++){
        const {batch,alternate,tree}=entries[i].group;
        if(tree||shared(batch)||alternate&&shared(alternate))
          mask[i>>>5]|=1<<(i&31);
      }
      return mask;
    }
    return {...index,bounds,points,clips,trees,addMirror,extendedTiles};
  }
  const active=[],empty=spatialIndex([]);
  let revision=0;
  // A small rotation can move distant crowns across a screen-depth
  // threshold twice. Keep the richer band on retreat, without postponing
  // a closer replacement. Use immutable placement IDs, never draw slots.
  const crownSeen=new Uint32Array(treeCapacity),crownBand=new Uint8Array(treeCapacity);
  function write(batch,cache,i,pose){
    cache.slots[i]=pose;
    batch.setMatrixAt(i,pose);
    // All writers visit slot indices in increasing order.
    if(cache.first===-1){cache.first=i;cache.gapStart=cache.gapEnd=0;}
    else if(i-cache.end>cache.gapEnd-cache.gapStart){
      cache.gapStart=cache.end;cache.gapEnd=i;
    }
    cache.end=i+1;
  }
  function put(batch,pose){
    const i=batch.count++,cache=batch.userData;
    if(i===0){active.push(batch);cache.first=-1;}
    const stable=cache.stable;
    if(stable){
      // One-based slot hints cost no hashing or per-frame map churn. Verify
      // identity in case an old slot was reused, truncated or in another scene.
      const slot=stable.index[pose.placement88]-1;
      if(slot<0||cache.slots[slot]!==pose)stable.waiting.push(pose);
      else stable.seen[slot]=revision;
    }else if(pose===sm||cache.slots[i]!==pose)write(batch,cache,i,pose);
  }
  function submit(batch,pose,shadow,mask,lens){
    const tiers=batch.userData.tiers;
    if(!mask||!tiers||inLens(tiers,pose,lens.planes,mask))put(batch,pose);
    if(shadow&&(!mask||shadowInLens(shadow,lens.planes,mask)))put(batches.shade,shadow);
  }
  // A tree entering or leaving at the front of the list must not shift
  // every later instance. Keep occupied slots, filling holes with newcomers
  // and any survivors from beyond the shorter draw range.
  function compact(batch,cache){
    const {slots,stable:{index,seen,waiting}}=cache,n=batch.count;
    if(n===slots.length&&!waiting.length)return;
    for(let i=n;i<slots.length;i++){
      if(seen[i]===revision)waiting.push(slots[i]);
    }
    slots.length=n;
    for(let i=0,k=0;k<waiting.length;i++){
      if(seen[i]===revision)continue;
      const pose=waiting[k++];
      index[pose.placement88]=i+1;
      write(batch,cache,i,pose);
    }
    waiting.length=0;
  }
  let currentLeaves=-1;
  let last=null,time=0;
  const guarded=new T.Frustum(),firstLens=new T.Frustum(),forwardAxis=new T.Vector3();
  const heights=[14,15,17,20,21,29,33,40,44,52];
  const tint={neutral:0xffffff,mist:0xddeefa,gold:0xffd29b,night:0x8096d0,noon:0xfffaed};
  function draw(s,j,aim,rx,ry,angle,dt,weather,yaw,player,reach=0,frustum=null,allowReflection=true,eyeSlope=0){
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const {x,y,z}=aim,sa=Math.sin(angle),ca=Math.cos(angle),eco=weather.scale<.8;
    const frameAvatar=s.scene==='campus'&&!s.sight&&!s.closeup&&!s.ab?.active()&&!eyeSlope;
    window122.value.set(player.x,player.y-.28,player.z,frameAvatar?(reach?1.57:Math.min(3.6,1.47+.13*ry)):0);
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
      petal.instanceMatrix.clearUpdateRanges();
      petal.instanceMatrix.addUpdateRange(0,16*petal.count);
      petal.instanceMatrix.needsUpdate=true;
    }
    breeze.value.set(air.clock,ry<35?weather.wind:0);
    const full=s.prefs?.quality==='high';
    const lensX=reach*sin*ca,lensZ=reach*cos*ca;
    const ex=x+lensX,ey=y+reach*sa,ez=z+lensZ;
    // Compare the actual eye and lens with the last *rebuilt* set. Rounded
    // aim cells can miss a moving eye when the camera boom shortens.
    const sx=reach?rx/reach:rx,sy=reach?ry/reach:ry;
    const ux=eyeSlope?eyeSlope*rx/ry:sx,uy=eyeSlope||sy;
    const tolerance=reach?.004:.12;
    let band=0;
    while(band<heights.length&&ry>heights[band])band++;
    // Old single-room planters, bookcases and banners use a different
    // floor origin. Retain those placements only on the original layout.
    const scene=s.atlas119?.active()?'':s.scene;
    const {fair}=s,mode=weather.mode,sight=!!s.sight,wet=rainfall>.24;
    const shimmer=starry93.value>.5&&scene==='campus'&&!s.closeup&&ry<35;
    if(last&&last.shimmer===shimmer&&last.full===full&&last.fair===fair&&last.scene===scene&&last.sight===sight&&
       last.clipped===!!frustum&&last.perspective===!!reach&&last.allowReflection===allowReflection&&
       last.eco===eco&&last.mode===mode&&last.wet===wet&&last.leaves===currentLeaves&&last.band===band&&
       Math.abs(yaw-last.yaw)+Math.abs(angle-last.angle)<.014&&
       Math.abs(ux-last.sx)<tolerance&&Math.abs(uy-last.sy)<tolerance&&!!eyeSlope===last.eye&&
       (ex-last.ex)**2+(ey-last.ey)**2+(ez-last.ez)**2<.16&&
       (x-last.x)**2+(y-last.y)**2+(z-last.z)**2<.16&&
       (player.x-last.px)**2+(player.y-last.py)**2+(player.z-last.pz)**2<.16)return;
    // Continuous first-person travel is sensitive to LOD oscillation.
    // Orbit, survey and mirror modes preserve the authored distance policy.
    const continuing=eyeSlope&&last?.eye&&reach&&!sight&&!s.closeup&&last.perspective&&!last.sight&&scene===last.scene&&
      currentLeaves===last.leaves&&full===last.full&&eco===last.eco&&
      shimmer===last.shimmer&&mode===last.mode&&wet===last.wet&&
      (ex-last.ex)**2+(ey-last.ey)**2+(ez-last.ez)**2<16;
    last={full,fair,scene,sight,shimmer,clipped:!!frustum,perspective:!!reach,allowReflection,
      eco,mode,wet,leaves:currentLeaves,band,x,y,z,ex,ey,ez,sx:ux,sy:uy,angle,yaw,
      px:player.x,py:player.y,pz:player.z,eye:!!eyeSlope};
    glow.set(-angle,yaw,0,'YXZ');
    // Pad for eye movement in metres, then for rotation proportional to
    // distance. Padding the half-width at the focus by 4.5 m used to admit
    // an extra 168 m on each side at a depth of 200 m with a 5.35 m boom.
    const drift=reach?.014*Math.hypot(1,sx+.004,sy+.004):0;
    const slope=reach?(drift+.004)/Math.max(.01,1-drift):.015;
    const margin=reach?.42*(1+slope):.54+slope*(rx+ry);
    if(frustum){
      // Guard the final box test too, without changing the caller's planes.
      guarded.copy(frustum);
      forwardAxis.set(-sin*ca,-sa,-cos*ca);
      const dot=forwardAxis.x*ex+forwardAxis.y*ey+forwardAxis.z*ez;
      for(const p of guarded.planes){
        p.normal.addScaledVector(forwardAxis,slope);
        p.constant+=margin-slope*dot;
      }
    }
    let guard=slope,baseMargin=margin;
    if(eyeSlope&&frustum){
      firstLens.copy(frustum);
      // The first-person aim is just 1 mm from the camera. Its 1.6 m
      // animation scale is not a near-plane size. Use the genuine lens
      // for the guarded frustum without changing LOD or weather scales.
      const delta=.014*Math.hypot(1,ux+.004,uy+.004);
      guard=(delta+.004)/Math.max(.01,1-delta);
      baseMargin=.42*(1+guard);
      const offset=baseMargin-guard*(forwardAxis.x*ex+forwardAxis.y*ey+forwardAxis.z*ez);
      for(const p of firstLens.planes){
        p.normal.addScaledVector(forwardAxis,guard);
        p.constant+=offset;
      }
    }
    revision++;
    for(const b of active){b.count=0;b.visible=false;b.parent.visible=false;}
    active.length=0;
    const level=eco?0:full?2:1,nearDetail=eco?16:full?38:25;
    const index=indices.get(scene)||empty;
    const pad=allowReflection?4.5:0;
    const maxRX=rx+pad,maxRY=ry+pad;
    // Trees form an important mid-distance silhouette when the camera
    // is above the roofs. Only the coarsest crowns are admitted farther
    // away. Keep the existing pedestrian, low and map limits.
    const treeRange=sight&&!eco&&reach&&ey>19?Math.min(856,210+(ey-19)*9.1):210;
    // The stand-alone ceramic frames in front of the main court
    // are visible from F004 and F035 (up to 406 m). Hiding just
    // these batches leaves a blank sheet of glass behind them.
    const frontRange=Math.min(483,treeRange);
    const mainX=eyeSlope?ux*reach:rx,mainY=eyeSlope?uy*reach:ry;
    const extended=eyeSlope?index.extendedTiles():null;
    const bits=index.select(x,y,z,sin,cos,sa,ca,mainX,mainY,reach,baseMargin,guard,treeRange);
    if(allowReflection)index.addMirror(bits);
    const {bounds,points,clips}=index;
    for(let page=0;page<bits.length;page++){
      const wide=extended?extended[page]:0;
      let mask=bits[page]|wide;
      while(mask){
        const i=(page<<5)+31-Math.clz32(mask&-mask);
        mask&=mask-1;
        const p=i*4;
        const u=bounds[p]-x,v=bounds[p+2]-z,t=bounds[p+1]-y,radius=bounds[p+3],along=u*sin+v*cos;
        const depth=reach-t*sa-along*ca;
        const front=eyeSlope&&!(wide&(1<<(i&31)));
        const padRadius=front?baseMargin:margin,tilt=front?guard:slope;
        const extent=radius+padRadius+tilt*(Math.abs(depth)+radius);
        // treeRange is the maximum of all three authored limits. Do the
        // numeric rejects first, before touching an off-camera group.
        if(reach&&(depth< -extent||depth>treeRange+radius))continue;
        const span=reach?(depth+extent)/reach:1;
        const right=Math.abs(u*cos-v*sin),up=Math.abs(t*ca-along*sa);
        if(right>(front?mainX:maxRX)*span+extent||up>(front?mainY:maxRY)*span+extent)continue;
        const entry=index.entries[i],group=entry.group;
        const farLimit=group.tree||group.dining?treeRange:group.elevation?frontRange:210;
        if(reach&&depth>farLimit+radius)continue;
        const reflected=allowReflection&&group.batch.layers.isEnabled(2);
        const clip=front?firstLens:guarded;
        const viewRX=front?mainX:reflected?maxRX:rx,viewRY=front?mainY:reflected?maxRY:ry;
        if(allowReflection&&!reflected&&(right>rx*span+extent||up>ry*span+extent))continue;
        const {kind,tree,shore,small,bound,wing,alternate,horizon,ridge,rule,batch:base,width}=group;
        if((small||shore||rule.shortRange)&&Math.min(u*u+v*v,(u-lensX)**2+(v-lensZ)**2)>
            ((shore?64:small?17:nearDetail)+radius)**2)continue;
        // Dense rows of facade details have no far mesh. Their original
        // distance limit rejects whole tiles when even the closest instance
        // centre is too far. Only boundary tiles need individual checks.
        const fineLimit=rule.fine?rule.limits[level]:Infinity;
        if(rule.fine&&(reach?depth>fineLimit+radius:
            ry>(eco?20:40)||u*u+v*v>(fineLimit+radius)**2))continue;
        if(rule.fairOnly&&!fair||rule.event&&fair===false)continue;
        if(rule.summer&&currentLeaves!==1||rule.winter&&currentLeaves!==3)continue;
        if(small&&(eco||ry>21)||shore&&(currentLeaves===3||ry>44))continue;
        if(kind==='petals'&&currentLeaves!==0||kind==='ginkgo'&&currentLeaves!==2)continue;
        if(kind==='butterfly'&&(mode==='night'||currentLeaves===3||wet))continue;
        if(kind==='bird'&&(mode==='night'||wet))continue;
        if(wing&&frustum&&!reflected&&!clip.intersectsBox(wing[0])&&!clip.intersectsBox(wing[1]))continue;
        const items=entry.tile.items;
        let clipping=frustum&&!reflected?63:0;
        if(clipping&&entry.tileOffset>=0){
          clipping=itemMask(clips,entry.tileOffset,clip.planes,63,true);
          if(clipping<0)continue;
        }
        const treeCheck=eyeSlope&&tree&&entry.clipOffset>=0&&!reflected;
        const crownPlanes=treeCheck?(entry.tileOffset>=0?itemMask(clips,entry.tileOffset,firstLens.planes,63,true):63):0;
        for(let q=0,kp=entry.offset;q<items.length;q++,kp+=4){
          const dx=points[kp]-x,dz=points[kp+2]-z,dy=points[kp+1]-y,r=points[kp+3];
          const depth=dx*sin+dz*cos;
          const ahead=reach-dy*sa-depth*ca;
          if(reach&&ahead>fineLimit)continue;
          const size=r+padRadius+tilt*(Math.abs(ahead)+r);
          if(reach&&(ahead< -size||ahead>farLimit+r))continue;
          const spread=reach?(ahead+size)/reach:1;
          const right=Math.abs(dx*cos-dz*sin),up=Math.abs(dy*ca-depth*sa);
          if(right>viewRX*spread+size||up>viewRY*spread+size)continue;
          // Reflected objects can be visible outside the main lens.
          let outside=0;
          if(clipping){
            const boundary=front?right>ux*ahead||up>uy*ahead:right>sx*ahead||up>sy*ahead;
            outside=entry.clipOffset<0?(boundary?63:0):
              itemMask(clips,entry.clipOffset+6*q,clip.planes,clipping,boundary);
            if(outside<0)continue;
          }
          const {a,h,b,k,pose,shadow,cover,bloom,crown}=items[q];
          if(cover>0||width||kind==='cord'){
            // Keep foliage between the lens and the player out of the sight line.
            const side=Math.abs((a-player.x)*cos-(b-player.z)*sin);
            const forward=(a-player.x)*sin+(b-player.z)*cos;
            // Player-follow cameras suppress intervening crowns.
            // A free observation point has no avatar to uncover:
            // keep the avenues intact, including their staked trunks.
            if(!frameAvatar&&!sight&&cover>0&&side<2.46*cover+.48&&forward>0&&
              sa*forward<ca*(5.75*cover-player.y)+1.9*cover)continue;
            // Reserve the player's projected head and shoulders even in the
            // portrait lens. A catenary can cross the face several metres away.
            if(width&&forward>-.38&&side<width*k+.85&&
              forward*sa<(bound.center.y+bound.radius)*k*ca+.5)continue;
            if(kind==='cord'&&forward>0&&(4.08*k-2.93)*ca<forward*sa)continue;
          }
          if(group.fixed&&!bloom){
            submit(base,pose,shadow,outside,clip);
            continue;
          }
          if(rule.field&&reach&&!rule.shortRange){
            const batch=alternate&&ahead>rule.limits[level]?alternate:base;
            submit(batch,pose,shadow,outside,clip);
            continue;
          }
          let distance2=dx*dx+dz*dz;
          if(reach)distance2=Math.min(distance2,(dx-lensX)**2+(dz-lensZ)**2);
          if(rule.shortRange&&distance2>(nearDetail+r)**2)continue;
          if(kind==='v38Ground'&&distance2>(eco?361:full?1600:900))continue;
          // Small saplings have a smaller screen footprint than the big riverside
          // crowns. Do not keep a full crown beyond the point where its leaves
          // collapse into one pixel. Keep a conservative lower bound for zoom.
          // The high banks frame the opening approach. A 14 m crown
          // projects to >80 pixels there, even at over 100 m. Spend
          // silhouette detail only on those large, directly visible trees.
          const crownScale87=eco?items[q].smallScale:items[q].bankScale;
          const lod41=reach?ahead:Math.sqrt(distance2);
          let far;
          if(rule.field)far=(!reach&&ry>(eco?20:40))||lod41>rule.limits[level];
          else if(tree)far=(!reach&&ry>(eco?17:29))||distance2>(eco?200:full?824:441)*crownScale87*crownScale87;
          else if(kind==='v41Skirt'&&k<.6)far=lod41>(eco?6:11);
          else far=(!reach&&ry>(eco?15:21))||distance2>(eco?184:286);
          if(far&&(small||rule.fine))continue;
          if(shore&&distance2>4096)continue;
          // The long, open V84 avenues can expose hundreds of further crowns.
          // Use the existing second and third silhouettes beyond the foreground.
          let skyline=false,remote=false;
          if(tree&&reach){
            const id=pose.placement88;
            const previous=continuing&&crownSeen[id]===revision-1?crownBand[id]:2;
            skyline=ahead>(eco?39:full?82:63)*crownScale87*(previous===0?1.06:1);
            remote=skyline&&ahead>(eco?68:full?144:105)*crownScale87*(previous<2?1.06:1);
            crownSeen[id]=revision;
            crownBand[id]=remote?2:skyline?1:0;
          }else if(tree)skyline=!full&&(ry>(eco?33:52)||lod41>(eco?39:66));
          const shallow=shore&&!full&&(ry>14||(reach?ahead:Math.sqrt(distance2))>(eco?9:16));
          let batch=skyline?(remote?ridge:horizon):
            (shore?shallow:far)&&alternate?alternate:base;
          if(currentLeaves===0&&bloom)batch=batches[remote?'ridgeblossom':skyline?'skyblossom':far?'farblossom':'blossom'];
          const stem=bareCrown(crown);
          if(stem){
            batch=batches[(remote||skyline?'ridge':far?'far':'')+stem]||batches[far?'farbare':'bare'];
          }
          // Crown hysteresis is keyed to the previous observation of a
          // placement. Update it before the stricter lens test, even for a
          // crown just outside the screen. Keep all seasonal silhouettes.
          if(treeCheck){
            if(crownPlanes<0)continue;
            const mask=crownPlanes&&itemMask(clips,entry.clipOffset+6*q,firstLens.planes,crownPlanes,right>ux*ahead||up>uy*ahead);
            if(mask>=0)submit(batch,pose,shadow,mask,firstLens);
          }else submit(batch,pose,shadow,outside,clip);
          if(kind==='lantern'&&(weather.mode==='gold'||weather.mode==='night')){
            sm.makeRotationFromEuler(glow).scale(scale.setScalar(1.16*k)).setPosition(a+.275*k*sin,h+3.02*k,b+.275*k*cos);
            put(batches.glow,sm);
          }
        }
      }
    }
    for(const b of active){
      b.visible=b.parent.visible=true;
      if(b.userData.stable)compact(b,b.userData);
      publishPoses117(b);
    }
    fireflies.update(shimmer,active,level,ex,ez);
  }
  const euler=new T.Euler(),glow=new T.Euler(),scale=new T.Vector3();
  function bareCrown(crown){
    return crown&&currentLeaves>=crown.from?crown.stem:null;
  }
  function crownSchedule(kind,a,b){
    if(!winterCrown[kind])return null;
    // Dec. IMG 5127–28: pendulous yellow-green leaves persist
    // along this sheltered section. Other leafless trees keep
    // their own winter scaffolds in all the distance bands.
    const creekWillow=kind==='canopy1'&&a< -293&&b>28&&b<170;
    // F1178–1227. The two rows of deciduous saplings on the
    // sculpture walk lose their crowns before the sheltered west.
    const sportsWalk=(kind==='canopy3'||kind==='canopy4')&&(
      a>300.1&&a<375.1&&b> -6.7&&b< -5.27||
      a>292.1&&a<361.1&&b>18.26&&b<20.32||
      a>355.13&&a<361.1&&b>28.02&&b<30.716);
    // F266–320. The maples lose their crowns at different dates.
    // A staggered line of sparse orange tips reveals the path and net.
    const southRow=kind==='canopy3'&&a> -302.6&&a< -237.1&&b>86.2&&b<162.4&&
      (a< -270?Math.cos(.97*b-.59*a)<.369:Math.cos(b-.72*a)<-.27);
    const labRow=kind==='canopy4'&&a> -176.&&a< -125.&&b>159.7&&b<168.;
    const lateAutumn=sportsWalk||southRow||labRow||kind==='canopy3'&&(
      a>87&&a<130&&b>93&&b<146 ||
      a< -128&&a> -174&&b>159&&b<167 ||
      a< -166&&a> -203&&b> -92&&b< -90 ||
      a>151&&a<169&&b>274&&b<283&&a>155);
    if(creekWillow)return null;
    return {stem:retainedOak(kind,a,b)?'bareOak':winterCrown[kind],from:lateAutumn?2:3};
  }
  // The view across a wall can be behind the camera. For horizontal
  // pools a reflected tree may also have left through the top edge.
  // Reuse the original poses, species, seasons, materials and meshes.
  // Only the small instance lists belong to the secondary lens.
  const reflected=new Map(),mirrorVolume=new T.Frustum(),mirrorMatrix=new T.Matrix4();
  const mirrorEye=new T.Vector3(),mirrorLens=new T.Matrix4();
  let mirrorTrees=null,mirrorSeason=-1;
  function readyToReflect(input){
    return input&&!input.geometry.userData.waiting86&&input.geometry.attributes.position;
  }
  function reflectionBatch(key,layer){
    const input=batches[key];
    if(!readyToReflect(input)){
      // Retry this pose when a streamed tree arrives, even at a still eye.
      mirrorTrees=null;
      return;
    }
    let batch=reflected.get(key);
    if(!batch){
      batch=new T.InstancedMesh(input.geometry,input.material,input.instanceMatrix.count);
      batch.name='Reflection '+key;
      batch.matrixAutoUpdate=batch.matrixWorldAutoUpdate=batch.frustumCulled=false;
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.count=0;
      batch.userData.slots=[];batch.userData.first=-1;
      reflected.set(key,batch);
      world.add(batch);
    }
    batch.layers.set(layer);
    return batch;
  }
  draw.reflectTrees=(layer,camera)=>{
    const eye=camera.position,trees=indices.get('campus').trees;
    mirrorMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    // Animated water and changing light still need a render. The static
    // instance list depends on the eye, the full oblique lens, the season
    // and the current set of plantings. Do not reuse a missing batch.
    if(mirrorTrees===trees&&mirrorSeason===currentLeaves&&mirrorEye.equals(eye)&&mirrorLens.equals(mirrorMatrix)){
      let valid=true;
      for(const [key,batch] of reflected){
        if(!batch.visible)continue;
        if(!readyToReflect(batches[key])){valid=false;break;}
        batch.layers.set(layer);
      }
      if(valid)return;
    }
    mirrorSeason=currentLeaves;mirrorTrees=trees;
    mirrorEye.copy(eye);mirrorLens.copy(mirrorMatrix);
    mirrorVolume.setFromProjectionMatrix(mirrorMatrix);
    for(const batch of reflected.values()){
      batch.visible=false;batch.count=0;
      batch.userData.first=-1;
    }
    const mirrorBits=trees.select(eye,mirrorVolume);
    for(let page=0;page<mirrorBits.length;page++){
      for(let bits=mirrorBits[page];bits;bits&=bits-1){
        const {tile,distant,far}=trees.rows[(page<<5)+31-Math.clz32(bits&-bits)];
        if(tile.box.distanceToPoint(eye)>126||!mirrorVolume.intersectsBox(tile.box))continue;
        for(const {a,b,pose,bloom,box,crown} of tile.items){
          const dist=(a-eye.x)**2+(b-eye.z)**2;
          if(dist>14400||box&&!mirrorVolume.intersectsBox(box))continue;
          const stem=bareCrown(crown);
          const key=stem?(dist>2304?'ridge':'far')+stem:
            currentLeaves===0&&bloom?(dist>2304?'skyblossom':'farblossom'):
            dist>2304?far:distant;
          const batch=reflectionBatch(key,layer);
          if(batch&&batch.count<batch.instanceMatrix.count){
            const slot=batch.count++,cache=batch.userData;
            // Poses are immutable. Camera motion and season changes
            // invalidate only those slots whose identity actually changed.
            if(cache.slots[slot]!==pose)write(batch,cache,slot,pose);
          }
        }
      }
    }
    for(const b of reflected.values()){
      if(!b.count)continue;
      b.visible=true;
      publishPoses117(b);
    }
  };
  draw.bindSurvey=finishes=>{
    // Keep these shared materials local to a single world's sky uniforms.
    // Each key represents the full program, raster state and constant inputs.
    // Transparent meshes keep their own authored order and geometry.
    const sheets=new Map();
    const materials=new Map();
    for(const [key,id] of Object.entries(data.relief36)){
      // Survey materials replace the provisional lacquer. Two meshes can
      // share a finish ID while only one contains planted borders.
      const planted=batches[key].material===borderPlants94;
      const slot=planted?~id:id;
      if(!materials.has(slot))materials.set(slot,finishes.relief(id,0,planted));
      const westMesh=key.startsWith('fw69CourtMesh');
      if(westMesh||key.startsWith('fw60Net')||key.startsWith('fw67Wire')||key.startsWith('fw67Scrim')){
        const tennis=westMesh||key.startsWith('fw67'),cloth=key.startsWith('fw67Scrim');
        const axis=key.endsWith('U')?'vec2(.9794,-.2018)':'vec2(.174,.9845)';
        const across=key.endsWith('North'),up=key.endsWith('East');
        const spanCloth=across?'(meshXY.x-250.472)/2.916':up?'(meshXY.x+221.803)*11./35.4':'(meshXY.x+94.655)/3.0458';
        const fenceXY=westMesh?`vec2(dot(p.xz-vec2(-276.045,128.975),${axis})/.9996,p.y)`:tennis&&!across?'p.zy':'p.xy';
        const program='net/'+fenceXY+'/'+(cloth?'cloth/'+spanCloth+'/'+(across||up):westMesh?'west':tennis?'tennis':'standard');
        if(sheets.has(program)){batches[key].material=sheets.get(program);continue;}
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
              :tennis?'gl_FragColor=vec4(.025,.31,.16,.86*max(w.x,w.y)+.045);'
              :'gl_FragColor=vec4(.053,.101,.083,.764*max(w.x,w.y)+.017);'}
            }`
        });
        net.forceSinglePass=true;
        batches[key].material=net;
        net.userData.affine120=true;
        sheets.set(program,net);
      }else if(key.startsWith('fw67GuardAtrium')){
        // The IB light wells (087 / 5019 / 4979) have a second set of
        // mullions behind one uninterrupted outer sheet. Community east
        // (072) has four independent lights and a much shallower portico.
        const east=key==='fw67GuardAtriumCenter';
        const program='atrium/'+east;
        if(sheets.has(program)){batches[key].material=sheets.get(program);continue;}
        const pane=new T.ShaderMaterial({
          transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
          uniforms:{...outdoor,sky:outdoor.cap28,haze:outdoor.rim28},
          vertexShader:`varying vec3 pos;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              pos=p.xyz;
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`varying vec3 pos;uniform vec4 sky,haze;
            ${skySource93}
            // DKU_SHARED_ATRIUM
            void main(){
              gl_FragColor=atriumPane78(pos,cameraPosition,sky,haze,${east?'true':'false'});
              if(starry93>.5){
                vec3 dir=normalize(pos-cameraPosition);
                vec3 r=reflect(dir,normalize(cross(dFdx(pos),dFdy(pos))));
                gl_FragColor.rgb=mix(gl_FragColor.rgb,skyPaint93(r),.48*smoothstep(-.07,.28,r.y));
              }
            }`
        });
        pane.forceSinglePass=true;
        batches[key].material=pane;
        pane.userData.affine120=true;
        sheets.set(program,pane);
      }else if(key.startsWith('fw67GuardBikes')){
        if(sheets.has('shelter')){batches[key].material=sheets.get('shelter');continue;}
        const shelter=new T.ShaderMaterial({
          transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
          uniforms:{...outdoor,sky:outdoor.cap28,haze:outdoor.rim28},
          vertexShader:`varying vec3 place;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              place=p.xyz;
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`varying vec3 place;uniform vec4 sky,haze;
            ${skySource93}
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
              if(starry93>.5)tint=skyPaint93(ray)*3.3;
              vec3 sheet=mix(vec3(.317,.391,.399),tint,.51);
              gl_FragColor=vec4(sheet*(1.-.724*sky.w),.266+.328*pow(1.-cosI,3.));
            }`
        });
        shelter.forceSinglePass=true;
        batches[key].material=shelter;
        shelter.userData.affine120=true;
        sheets.set('shelter',shelter);
      }else if(key==='fw59Glass'||key==='fw64Glass'||key==='fw65Glass'||
               key==='fw67GuardAB'||key==='fw67GuardService'||key==='fw67GuardSportsRamp'||key==='fw67GuardHall'){
        // Clear guardrails run on both axes and also turn at landings.
        // Use the actual triangle normal, not the world Z direction.
        // The survey guards already contain reverse triangles and
        // the hotel rails are thin closed boxes. Blend only one face.
        const singleSheet=key==='fw59Glass'||key==='fw65Glass';
        const program='guard/'+singleSheet;
        if(sheets.has(program)){batches[key].material=sheets.get(program);continue;}
        const pane=new T.ShaderMaterial({
          transparent:true,depthWrite:false,side:singleSheet?T.DoubleSide:T.FrontSide,toneMapped:false,
          uniforms:{...outdoor,sky:outdoor.cap28,haze:outdoor.rim28},
          vertexShader:`varying vec3 ray;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              ray=p.xyz-cameraPosition;
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`varying vec3 ray;uniform vec4 sky,haze;
            ${skySource93}
            void main(){
              vec3 normal72=cross(dFdx(ray),dFdy(ray));
              normal72*=inversesqrt(max(1.e-22,dot(normal72,normal72)));
              vec3 view72=normalize(ray);
              vec3 r=reflect(view72,normal72);
              float rim=pow(1.-clamp(abs(dot(view72,normal72)),0.,1.),4.);
              vec3 above=mix(haze.rgb,sky.rgb,smoothstep(.01,.7,r.y));
              if(starry93>.5)above=skyPaint93(r);
              vec3 below=vec3(.184,.287,.286)*(1.-.74*sky.w);
              vec3 glass=mix(below,above,smoothstep(-.22,.21,r.y));
              gl_FragColor=vec4(glass*vec3(.79,.97,.95),.071+.361*rim);
            }`
        });
        pane.forceSinglePass=true;
        batches[key].material=pane;
        pane.userData.affine120=true;
        sheets.set(program,pane);
      }else if(key==='fw67Tint'||key.startsWith('fw67Glass')||key.startsWith('fw67Guard')){
        const cover=key==='fw67Tint',cycle=key==='fw67GlassCycle';
        const program='tint/'+cover+'/'+cycle;
        if(sheets.has(program)){batches[key].material=sheets.get(program);continue;}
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
        batches[key].material.userData.affine120=true;
        sheets.set(program,batches[key].material);
      }else if(key==='fw82110'||key==='farfw82110'){
        // Grate and oversized arc overlay share the same streamed batch.
        batches[key].material=finishes.relief(id,2);
      }else if(key==='fw82073'){
        // D108 shares the draw with dry apron D109. Give this batch the
        // normal stone profile and mark only its upper clips for the drop.
        batches[key].material=finishes.relief(id,-1);
      }else batches[key].material=materials.get(slot);
    }
    compactRelief(Object.values(batches),lib.stream?.earlyIndices);
    lib.stream?.bind(batches,compactRelief);
    for(const batch of Object.values(batches)){
      const {geometry:g}=batch;
      if(batch.name!=='shade'&&batch.instanceMatrix.count>1&&g?.boundingBox)
        batch.userData.tiers=silhouette(batch);
    }
  };
  draw.retire=(keys,omit)=>{
    last=null;
    const sets=patches.get('campus').filter(p=>!keys.includes(p.kind));
    for(const set of sets){
      if(!omit.has(set.kind))continue;
      for(const tile of set.tiles)tile.items=tile.items.filter(({a,b})=>!omit.get(set.kind)(a,b));
    }
    patches.set('campus',sets);
    indices.set('campus',spatialIndex(sets));
  };
  draw.disposeMasks92=()=>masks92.value.dispose();
  draw.stream=lib.stream;
  draw.active86=active;
  draw.courtBatches=batches;
  draw.props=Object.fromEntries(['bicycle','parasol','saffron'].map(k=>[k,batches[k].geometry]));
  return draw;
}
