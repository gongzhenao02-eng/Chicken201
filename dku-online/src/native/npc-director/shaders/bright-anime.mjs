import * as T from 'three';

export const PROFILE_ID='dku-bright-anime-v1';
// Shadow / soft middle / light. Nearest sampling keeps the bands distinct.
// Scene fill is still needed; the ramp is not a substitute for illumination.
export const PROFILE=Object.freeze({id:PROFILE_ID,bands:Object.freeze([166,213,255]), key:2.10, sky:2.45, fill:.95});
const makeRamp=()=>{
 const t=new T.DataTexture(new Uint8Array(PROFILE.bands),PROFILE.bands.length,1,T.RedFormat);
 t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
 return t;
};
const preserved=['map','alphaMap','alphaTest','alphaHash','opacity','transparent','side','shadowSide','vertexColors','visible','depthTest','depthWrite','depthFunc','colorWrite','fog','wireframe','dithering','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','premultipliedAlpha','blending','blendSrc','blendDst','blendEquation','blendSrcAlpha','blendDstAlpha','blendEquationAlpha','aoMap','aoMapIntensity','lightMap','lightMapIntensity','emissiveMap','emissiveIntensity'];
export function applyBrightAnime(root){
 if(!root?.traverse)throw new TypeError('Expected a Three.js actor root');
 const ramp=makeRamp(), bySource=new Map(), restore=[];
 let meshCount=0,materialCount=0,on=true,disposed=false;
 const convert=(m)=>{
  if(!m?.isMeshStandardMaterial && !m?.isMeshPhysicalMaterial)return m;
  if(bySource.has(m))return bySource.get(m);
  const toon=new T.MeshToonMaterial();
  for(const key of preserved)if(key in m&&key in toon)toon[key]=m[key];
  if(m.color)toon.color.copy(m.color);
  if(m.emissive)toon.emissive.copy(m.emissive);
  if(m.blendColor)toon.blendColor.copy(m.blendColor);
  if('blendAlpha' in m)toon.blendAlpha=m.blendAlpha;
  toon.gradientMap=ramp;
  // Let the original color and cutouts carry the design; this avoids
  // noisy baked normal specular and keeps the style stable across engines.
  toon.name=(m.name||'Character material')+' · DKU Bright Anime';
  toon.userData={...m.userData,dkuShader:PROFILE_ID};
  toon.needsUpdate=true;
  bySource.set(m,toon);materialCount++;return toon;
 };
 root.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   const original=o.material;
   const toon=Array.isArray(original)?original.map(convert):convert(original);
   if(Array.isArray(original)?original.some((m,i)=>m!==toon[i]):original!==toon){
     restore.push({o,original,toon});o.material=toon;meshCount++;
   }
 });
 return {
   profile:PROFILE_ID,meshCount,materialCount,
   get enabled(){return on&&!disposed},
   setEnabled(value){
     if(disposed)return;on=!!value;
     for(const {o,original,toon} of restore)o.material=on?toon:original;
   },
   dispose(){
     if(disposed)return;this.setEnabled(false);disposed=true;
     for(const m of bySource.values())m.dispose();ramp.dispose();
   }
 };
}
