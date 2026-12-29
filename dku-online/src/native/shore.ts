import {art} from './public-assets.mjs';
// The optional visual layer has no portals, spawns or network state.
export async function shoreline(T,loader,world,model,data,outdoor,skySource=''){
  if(!data.shore||!globalThis.DecompressionStream)return ()=>{};
  const extra=await art('pack/shore.bin');
  if(!extra.ok)throw Error('Shore layer missing');
  const packed=await extra.arrayBuffer();
  if(crypto.subtle){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',packed)),b=>b.toString(16).padStart(2,'0')).join('');
    if(hash!==data.assets['shore.bin'].sha256)throw Error('Shore layer checksum');
  }
  const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes=await new Response(stream).arrayBuffer();
  if(bytes.byteLength!==data.shore.raw)throw Error('Short exterior layer');
  const {scene}=await loader.parseAsync(bytes,'');
  const retire=[];
  model.traverse(o=>{
    if(data.shore.replace.includes(o.userData.name||o.name.replaceAll('_',' ')))retire.push(o);
  });
  if(retire.length!==data.shore.replace.length)throw Error('Pavilion name mismatch');
  const zones=[];
  let pool=null;
  const jet=`uniform vec4 era28,cap28,touch33;
    varying vec3 jetPos;
    // DKU_SHARED_JET
  `;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    if(o.name.startsWith('Lotus_')||o.name.startsWith('Marigold')){o.visible=false;return;}
    if(o.name==='Pool'||o.name==='Fountain'||o.name==='Spray'){
      const {x,z,sx,sz}=data.sportsPool;
      const water=o.name==='Pool';
      o.scale.set(water?sx:1,1,water?sz:1);
      o.position.set(x-371.95*o.scale.x,0,z+.32*o.scale.z);
      if(water)pool=o;
    }
    if(o.name==='Zinc'||o.name==='Seams'||o.name==='Canopy')o.material=new T.ShaderMaterial({
      uniforms:outdoor,vertexColors:true,side:T.DoubleSide,toneMapped:false,
      vertexShader:`varying vec3 stain,beam33,face33;
        void main(){
          stain=color.rgb;beam33=(modelMatrix*vec4(position,1.)).xyz;
          face33=mat3(modelMatrix)*normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(beam33,1.);
        }`,
      fragmentShader:`varying vec3 stain,beam33,face33;
        uniform vec4 sun28,rim28,cap28,cloud28;
        // DKU_SHARED_EAVE
        void main(){gl_FragColor=vec4(frame33(stain,normalize(face33),beam33),1.);}`
    });
    if(o.name==='PavilionGlass')o.material=new T.ShaderMaterial({
      uniforms:outdoor,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
      vertexShader:`varying vec3 panel33,facing33;
        void main(){
          panel33=(modelMatrix*vec4(position,1.)).xyz;
          facing33=mat3(modelMatrix)*normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(panel33,1.);
        }`,
      fragmentShader:`varying vec3 panel33,facing33;
        uniform vec4 eye28,rim28,cap28,sun28,cloud28;
        // DKU_SHARED_GLASS
        ${skySource}
        void main(){
          gl_FragColor=pavilion33(panel33,facing33);
          ${skySource?`
            if(starry93>.5){
              vec3 ray=reflect(normalize(panel33-cameraPosition),normalize(facing33));
              gl_FragColor.rgb=mix(gl_FragColor.rgb,skyPaint93(ray),.11+.59*smoothstep(-.14,.24,ray.y));
              gl_FragColor.rgb+=vec3(.31,.134,.017)*(1.-smoothstep(.6,4.7,panel33.y));
              gl_FragColor.a=min(.92,gl_FragColor.a+.224);
            }
          `:''}
        }`
    });
    if(o.name==='Spray')o.material=new T.ShaderMaterial({
      uniforms:outdoor,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
      vertexShader:jet+`void main(){
        jetPos=fountain33(position);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(jetPos,1.);
      }`,
      fragmentShader:jet+`void main(){gl_FragColor=spray33(jetPos);}`
    });
    o.geometry.computeBoundingSphere();
    o.updateMatrixWorld();
    const {center,radius}=o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);
    const limit=/^(Canopy|PavilionGlass|Zinc|NorthCourt|SouthCourt)$/.test(o.name)?1000:/^(Lotus|Marigold|Seams)/.test(o.name)?58:135;
    zones.push({o,center,radius,limit});
  });
  // Remove retired meshes before the source culler takes its snapshot.
  for(const o of retire)o.removeFromParent();
  scene.name='Waterfront';
  world.add(scene);
  const update=(point,visible,eco,winter)=>{
    scene.visible=visible;
    if(!visible)return;
    for(const {o,center,radius,limit} of zones){
      // O17 in the evening, 3664 during the day. Wind is zero for
      // quiet/eco modes. The interactive pulse remains independent.
      if(o.name==='Spray' && (outdoor.touch33.value.w<.5 || outdoor.touch33.value.z>=6)
         && (outdoor.cap28.value.w<.5 || outdoor.era28.value.w<.01 || eco)){
        o.visible=false;
        continue;
      }
      o.visible=!(winter&&o.name.startsWith('Marigold'))&&point.distanceToSquared(center)<(radius+limit*(eco?.64:1))**2;
    }
  };
  update.legacyDome=zones.filter(({o})=>o.name==='Observatory'||o.name==='Meridian').map(({o})=>o);
  update.pool=pool;
  update.finish41=zones.filter(({o})=>data.shore.finish41[o.name]).map(({o})=>[o,data.shore.finish41[o.name]]);
  return update;
}
