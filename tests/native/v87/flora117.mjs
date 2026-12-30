// Node 24. Replay the real campus against the original V117 iris, including
// mixed lenses, winter trees, oblique water, moved layers and skipped uploads.
// Counts measure requested buffer updates, not timings of a physical GPU.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {stripTypeScriptTypes} from 'node:module';
import {fixture} from './verifyregions.mjs';
const base=new URL('../../../dku-online/',import.meta.url);
const T=await import('three');
const {readLibrary}=await import('../../../dku-online/native/geometry85.mjs');
const {warmLeaves117}=await import('../../../dku-online/native/leaf117.mjs');
const file='dku-online/src/native87/iris.ts';
const v117=process.env.DKU_V117||'8e224f85a3a21c978af17ce7d6250207b08e8e93';
const original=execFileSync('git',['show',v117+':'+file],{encoding:'utf8',cwd:base});
const current=readFileSync(new URL('src/native87/iris.ts',base),'utf8');
const {data,original:library}=await fixture();
const fetchAsset=async p=>({ok:true,arrayBuffer:async()=>readFileSync(new URL('native/'+p,base)).buffer});
const prepare=warmLeaves117(fetchAsset);
const make=async source=>{
  const js=stripTypeScriptTypes(source).replace(/from '\.\/([^']+)'/g,
    (_,dep)=>"from '"+new URL('native/'+dep,base).href+"'");
  const {court}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
  const world=new T.Scene(),stars={value:0};
  const draw=await court(world,data,{starry93:stars},await readLibrary(library),prepare);
  draw.bindSurvey({relief:()=>new T.RawShaderMaterial({name:'Relief',side:T.DoubleSide})});
  const batches=draw.courtBatches;
  for(const k of ['fw47Lobby','fw47South','fwLetters','fw47Clamps','fw47Board','fw47Gate','fw47Sill','fw68AB','fw63Island','fw67Academic'])batches[k]?.layers.enable(2);
  const sheets=Object.values(batches).filter(b=>b.material.transparent&&b.name.startsWith('fw'));
  return {world,draw,batches,stars,materials:new Set(sheets.map(b=>b.material)).size,
    bytes:0,ranges:0,main:[],mirror:[]};
};
// Preserve the historical placement and clipping oracle, accounting for
// the 1227 grain filter and the precise local avatar cutout below.
const legacyGrain='            dye*=1.+.29*(noise56(fibres.xy*21.3)-.5);';
const filteredGrain=`          {
            vec2 grain=fibres.xy*21.3;
            float fade=1.-smoothstep(.28,.98,length(fwidth(grain)));
            dye*=1.+.21*fade*(noise56(grain)-.5);
          }`;
assert.equal(original.split(legacyGrain).length,2);
assert.equal(current.split(filteredGrain).length,2);
// These shots use third person, overview and free observation. Retain
// whole trees on avatar shots. Only covered pixels give way in the shader.
const priorCover='if(!sight&&cover>0&&';
assert.equal(original.split(priorCover).length,2);
const expected=original.replace(legacyGrain,filteredGrain)
  .replace(priorCover,"if((s.scene!=='campus'||s.closeup||s.ab?.active())&&!sight&&cover>0&&");
const prev=await make(expected),next=await make(current);
const aperture122=[`        uniform vec4 window122;
        varying vec3 sight122;
`,`          // Project against the avatar, not screen centre. This stays
          // registered when the overhead lens leads or the user zooms.
          sight122=mat3(viewMatrix)*(pos.xyz-window122.xyz);
`,`          if(window122.w>0.&&family41>=1.&&family41<=8.&&sight122.z>-.09){
            // Local clearing with a feathered edge. Keep the trunk and
            // branches beyond the sight line rather than dropping a tree.
            float radius=length(sight122.xy*vec2(1.,.77))/window122.w;
            if(radius<.80)discard;
            if(radius<1.08){
              float stipple=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005838))));
              if(stipple>smoothstep(.80,1.08,radius))discard;
            }
          }
`];
function historicalShader(m,id){
 const body=m[id];
 if(!m.uniforms?.window122||!id.endsWith('Shader'))return body;
 const diff=[aperture122[0],aperture122[id==='vertexShader'?1:2]];
 for(const h of diff)assert.equal(body.split(h).length,2,'changed avatar cutout');
 return body.replace(diff[0],'').replace(diff[1],'');
}
const keys=Object.keys(prev.batches);
assert.deepEqual(Object.keys(next.batches),keys);
for(const k of keys){
  const a=prev.batches[k].material,b=next.batches[k].material;
  for(const id of ['name','transparent','toneMapped','forceSinglePass','side','depthWrite','vertexShader','fragmentShader'])
    assert.equal(a[id],historicalShader(b,id),k+' '+id);
  for(const id of ['cover','cycle','family41','species','botanical','bulb'])assert.equal(a.uniforms?.[id]?.value,b.uniforms?.[id]?.value,k);
}
assert(next.materials<prev.materials);
const [u,v,e,s]=data.anchor,k=data.meterScale;
const poses=data.loop83.path.map(([a,b])=>[(a-u)/k+e,(b-v)/k+s]);
const cam=new T.PerspectiveCamera(48,16/9,.09,770),aim=new T.Vector3(),dir=new T.Vector3();
const mirror=new T.PerspectiveCamera(),frustum=new T.Frustum(),vp=new T.Matrix4();
const state={prefs:{quality:'high'},scene:'campus',fair:true,sight:false};
const weather={scale:1,wind:1,mode:'neutral',air:{clock:0,sky:[0,0],season:1}};
const gpu=new WeakMap();
let matrices=0,reflections=0;
function flush(r,o){
  const attr=o.instanceMatrix;
  let copy=gpu.get(attr);
  if(!copy){copy=new Float32Array(attr.array.length);gpu.set(attr,copy);}
  assert(attr.updateRanges.length<=2);
  let end=0;
  for(const {start,count} of attr.updateRanges){
    assert(start>=end&&count>0&&start+count<=attr.array.length);
    end=start+count;
    r.bytes+=count*4;r.ranges++;
    copy.set(attr.array.subarray(start,end),start);
  }
  attr.clearUpdateRanges();
  const buffer=a=>Buffer.from(a.buffer,a.byteOffset,o.count*64);
  assert(buffer(copy).equals(buffer(attr.array)),o.name+' missing queued update');
}
function compare(a,b,i,secondary){
  assert.equal(a.length,b.length);
  for(let j=0;j<a.length;j++){
    const x=a[j],y=b[j];
    assert.equal(x.name,y.name);assert.equal(x.layers.mask,y.layers.mask);
    assert.equal(x.visible,y.visible);assert.equal(x.count,y.count);
    if(!x.visible)continue;
    for(let p=0;p<x.count*16;p++)assert(Object.is(x.instanceMatrix.array[p],y.instanceMatrix.array[p]),x.name);
    if(i%9>1){flush(prev,x);flush(next,y);}
    if(secondary)reflections+=x.count;else matrices+=x.count;
  }
}
const n=360,runs=Number(process.env.RUNS||1);
assert(Number.isSafeInteger(runs)&&runs>=1);
const reflected=r=>r.world.children.filter(o=>o.name.startsWith('Reflection '));
for(let frame=0;frame<n*runs;frame++){
  const i=frame%n,j=Math.floor(i*poses.length/n);
  const close=i>=180&&i<240,ortho=i%24===5;
  const [x,z]=close?[163+(i-180)*.16,228]:poses[j],[nx,nz]=poses[(j+2)%poses.length];
  const reach=ortho?0:close?5.35:[3,8.2,5.35][i%3];
  cam.fov=close?52:[48,52,32,72][(i>>2)%4];cam.aspect=close?16/9:[16/9,9/16,1,4/3][(i>>3)%4];
  cam.updateProjectionMatrix();
  const ry=ortho?24:reach*Math.tan(cam.fov*Math.PI/360),rx=ortho?42:cam.aspect*ry;
  const angle=ortho?1.1:close?.16:[.008,.15,.24,.32,.1][Math.floor(i/30)%5];
  const yaw=close?.022*(i-210):Math.atan2(x-nx,z-nz)+Math.sin(i/9)*.9+(i%60>55?Math.PI:0);
  aim.set(x,state.sight&&i%11===0?32:1.5,z);
  cam.position.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(ortho?110:reach).add(aim);
  cam.lookAt(aim);cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  mirror.position.copy(cam.position);mirror.position.y*=-1;
  cam.getWorldDirection(dir);dir.y*=-1;
  mirror.lookAt(dir.add(mirror.position));mirror.projectionMatrix.copy(cam.projectionMatrix);
  if(i%4===0)mirror.projectionMatrix.elements[2]+=.24;
  mirror.updateMatrixWorld();
  state.prefs.quality=close?'high':['high','mobile','low','dynamic'][i%4];
  state.fair=i%5!==1;state.sight=!close&&i%6===1;
  weather.air.season=close?1:(i>>2)%4;weather.air.clock=frame;
  weather.air.sky[1]=i%7===0?.34:0;
  weather.mode=close?'neutral':['neutral','night','gold','mist'][i%4];
  weather.scale=!close&&i%4===0?.7:1;
  for(const r of i%2?[prev,next]:[next,prev]){
    r.stars.value=!close&&i%4===1?1:0;
    if(frame===320)r.draw.retire([],new Map([['canopy0',x=>x>80]]));
    if(i%60===56)r.batches.canopy0.layers.enable(2);
    if(i%60===0)r.batches.canopy0.layers.disable(2);
    const t0=performance.now();
    r.draw(state,{},aim,rx,ry,angle,.016,weather,yaw,aim,reach,ortho?null:frustum,i%6<3);
    const t1=performance.now();
    r.draw.reflectTrees(3+i%7,mirror);
    if(i>=30){r.main.push(t1-t0);r.mirror.push(performance.now()-t1);}
  }
  compare(prev.draw.active86,next.draw.active86,i,false);
  compare(reflected(prev),reflected(next),i,true);
}
assert(matrices&&reflections);
assert(next.bytes<=prev.bytes);
const summary=r=>({materials:r.materials,bytes:r.bytes,ranges:r.ranges,
  mainMedianMs:median(r.main),mirrorMedianMs:median(r.mirror)});
function median(a){return +a.sort((x,y)=>x-y)[a.length>>1].toFixed(5);}
console.log('PASS V117 campus, matrix order, materials, mixed lenses, 4 seasons, mirror and skipped uploads',
  {frames:n*runs,matrices,reflections,original:summary(prev),next:summary(next)});
