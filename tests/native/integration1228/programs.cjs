'use strict';
// Check the shader domains against the compiled scene, including compressed
// Distant vertex attributes. The browser pair test in coverage.cjs checks RGB.
const dir=require('node:path'),fs=require('node:fs'),{registerHooks}=require('node:module');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {gunzipSync}=require('node:zlib'),{createHash}=require('node:crypto');
const [site]=process.argv.slice(2);
const url=f=>pathToFileURL(dir.resolve(site,f)).href;
function distant(facets){
  const glb=gunzipSync(fs.readFileSync(dir.resolve(site,'native/pack/horizon36.bin')));
  const n=glb.readUInt32LE(12);
  const doc=JSON.parse(glb.subarray(20,20+n));
  function array(id){
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
    assert(!v.byteStride);
    const type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
    const count=a.count*(a.type==='VEC2'?2:1);
    return new type(glb.buffer,glb.byteOffset+28+n+(v.byteOffset||0)+(a.byteOffset||0),count);
  }
  const seen=new Set();
  let faces=0;
  for(const mesh of doc.meshes)for(const p of mesh.primitives){
    const uv=array(p.attributes.TEXCOORD_0),idx=array(p.indices);
    for(let i=0;i<idx.length;i+=3){
      const k=uv[idx[i]*2];
      assert(k===uv[idx[i+1]*2]&&k===uv[idx[i+2]*2]&&facets.includes(k));
      seen.add(k);
      faces++;
    }
  }
  return {groups:doc.meshes.length,faces,tags:Array.from(seen).sort((a,b)=>a-b)};
}
(async()=>{
  const src=url('native/surface.mjs');
  const hook=registerHooks({
    resolve(id,ctx,next){return next(id==='three'?url('vendor/three.module.js'):id,ctx)},
    load(id,ctx,next){
      if(id!==src)return next(id,ctx);
      const q=next(id,ctx);
      return {...q,source:q.source+'\nexport {calibratedShader,siteShader,envelopeShader,firstShader,mobileShader,sportShader};'};
    }
  });
  const {calibratedShader:base,siteShader:siteCode,envelopeShader:glassCode,mobileShader,firstShader,sportShader}=await import(src);
  // If additional layers are ever sampled by the entry programs, recheck
  // the cold-camera gate in view.ts before extending the palette tests.
  for(const program of [firstShader,mobileShader]){
    assert.equal((program.match(/texture\(waterImage92/g)||[]).length,1);
    assert(program.includes('waterMode92.x>2.5 && waterMode92.x<5.5'));
    assert(!/waterMode92\.x==[679]/.test(program));
  }
  assert(!sportShader.includes('texture(waterImage92'));
  assert(siteCode.includes('waterMode92.x==6.'));
  for(const n of [7,9])assert(glassCode.includes('waterMode92.x=='+n+'.'));
  const {arrivalPrograms,palettePrograms,profileKinds,pavingPrograms}=await import(url('native/palette105.mjs'));
  hook.deregister();
  const {finishes}=JSON.parse(fs.readFileSync(dir.resolve(site,'native/pack/campus.json')));
  const all=Array.from(new Set(finishes.map(r=>r[1])));
  const far=distant(all);
  const start=performance.now(),rows=palettePrograms(base,finishes);
  console.log('Preparation (Node)',(performance.now()-start).toFixed(3),'ms',far);
  assert(rows);
  assert.equal(rows.size,63);
  for(let i=0;i<=62;i++)assert(rows.has(i));
  const sizes=Array.from(new Set(rows.values()),s=>s.length);
  console.log(sizes);
  if(process.argv[3]){
    const spec=Array.from(new Set(rows.values()),shader=>({
      tags:[...rows].filter(([tag,value])=>value===shader&&value!==base(tag)).map(([tag])=>tag),shader
    })).filter(row=>row.tags.length);
    fs.writeFileSync(process.argv[3],JSON.stringify(spec));
  }
  // The mapping and every change to kind in the GLSL source are a contract.
  // Review new assignments, new call sites or local shadowing before a release.
  for(const shader of [siteCode,glassCode]){
    const parts=shader.match(/float prop36\([^{}]+\)\s*\{[^]*?\n\}/);
    assert(parts);
    const shape=parts[0].replace(/\s+/g,'');
    const key=createHash('sha256').update(shape).digest('hex');
    assert.equal(key,'03beb9ff62dc4c88873665f228cd9623a8098937f4b5ba3c37ab7b0efe568d9c','Review profileKinds against prop36');
    const writes=shader.split('\n').map(l=>l.trim()).filter(l=>/\b(?:profile(?:36)?\.x|kind|k)\s*[-+/*]?=(?!=)/.test(l));
    assert.deepEqual(Array.from(new Set(writes)),[
      'float k=float(j);','float k=(r+1.)*(r+1.)*.125;',
      'float k=.566+.114*noise56(.462*p.xz)+.074*noise56(floor(tile));',
      'if(k==1. && p.y>1.35)k=7.;','float k=profile.x;','float k=profile26.x;',
      'profile.x=28.;','if(profile26.x==22.){profile36.x=floor(base26.x+.5);dye=swatch36;}',
      'profile36.x=prop36(dye,profile26.x);'
    ],'Check all material-kind assignments');
    // Confirm every face of the old opaque / glass split is still covered.
    assert(shader.includes('if(k==1. && p.y>1.35)k=7.;'));
  }
  assert.deepEqual(profileKinds(22,all),all);
  for(const k of [0,1,2,9,11,15,18,21,23,29,31,33,34,39,42,43,49,50,51,52,53,54,56,59])
    assert.deepEqual(profileKinds(k,all),[k]);
  for(const [k,vals] of Object.entries({
    24:[5,10],25:[6],26:[5,6],27:[0],28:[5,11],30:[21],35:[2],36:[2,32],
    37:[3],38:[5,9],40:[5,10,40],41:[6,40],44:[4,5,6,9],55:[9,55],
    57:[5,11],58:[5,11],60:[5,11],61:[5,11],62:[5,11]
  }))assert.deepEqual(profileKinds(Number(k),all),vals);
  for(const kind of [null,'4',1.2,63,-2]){
    assert.equal(palettePrograms(base,[['unknown',kind]]),null);
    assert.equal(arrivalPrograms(firstShader,[['unknown',kind]]),null);
    assert.equal(pavingPrograms(mobileShader,[['unknown',kind]]),null);
  }
  assert.equal(arrivalPrograms(firstShader+' ',finishes),null);
  const arrival=arrivalPrograms(firstShader,finishes);
  assert.equal(arrival.size,64);
  assert.equal(new Set(arrival.values()).size,2);
  for(let k=-1;k<=62;k++){
    const shader=arrival.get(k);
    assert.equal(shader===arrival.get(1),[1,2,22,35,36].includes(k));
    assert.equal(shader.match(/\bdiscard\b/g).length,firstShader.match(/\bdiscard\b/g).length);
    assert.equal(shader.match(/texture\w*\(/g).length,firstShader.match(/texture\w*\(/g).length);
    assert(shader.includes('c=stadium31(c,p.xz,span,g,g.zyx);'));
  }
  assert.equal(pavingPrograms(mobileShader+' ',finishes),null);
  const paving=pavingPrograms(mobileShader,finishes);
  assert.equal(paving.size,63);
  assert.equal(new Set(paving.values()).size,4);
  for(let k=0;k<=62;k++){
    const shader=paving.get(k);
    assert.equal(shader.match(/\bdiscard\b/g).length,mobileShader.match(/\bdiscard\b/g).length);
    assert.equal(shader.match(/texture\w*\(/g).length,mobileShader.match(/texture\w*\(/g).length);
    assert(shader.includes('pathFinish(result,coord26,profile36.x)'));
  }
  assert.equal(palettePrograms(k=>k,finishes),null);
  assert.equal(palettePrograms(k=>base(k).replace('profile.x=28.;','profile.x=27.;'),finishes),null);
  for(const [k,shader] of rows){
    assert(shader.includes('c=facade92(dye,p,n,span)')===base(k).includes('c=facade92(dye,p,n,span)'));
    assert.equal(shader.match(/\bdiscard\b/g).length,base(k).match(/\bdiscard\b/g).length);
    assert.equal(shader.match(/texture\w*\(/g).length,base(k).match(/texture\w*\(/g).length);
  }
  console.log('Material and distant model contracts passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
