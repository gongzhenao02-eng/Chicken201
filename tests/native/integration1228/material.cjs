'use strict';
// Check the shader domains against the compiled scene, including compressed
// Distant vertex attributes. The browser pair test in coverage.cjs checks RGB.
const dir=require('node:path'),fs=require('node:fs'),{registerHooks}=require('node:module');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {gunzipSync}=require('node:zlib'),{createHash}=require('node:crypto');
const [site]=process.argv.slice(2);
if(!site)throw Error('Expected a Web root containing native/ and vendor/. Use --verify for integrated C/D.');
const verify=process.argv.includes('--verify');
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
      return {...q,source:q.source+'\nexport {calibratedShader,siteShader,envelopeShader,firstShader,mobileShader,sportShader,fragmentShader,arrivalProgram};'};
    }
  });
  const {calibratedShader:base,siteShader:siteCode,envelopeShader:glassCode,mobileShader,firstShader,sportShader,fragmentShader,arrivalProgram}=await import(src);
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
  hook.deregister();
  const {finishes}=JSON.parse(fs.readFileSync(dir.resolve(site,'native/pack/campus.json')));
  const all=Array.from(new Set(finishes.map(r=>r[1])));
  assert(all.length&&all.every(k=>Number.isInteger(k)&&k>=-1&&k<=62),'Unknown material tags');
  const far=distant(all);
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

  // The modelling patch has meaningful branches in the full program. The
  // compiled incoming and calibrated variants deliberately prune whole calls.
  const compact=shader=>shader.replace(/\s+/g,'');
  const markers={
    dryEntrance:'poolBox=coord26.x<basinEast92.x-.001?',
    ibPanels:'vec2panel=(p.xy+vec2(149.177,-4.19))',
    enamel:'floatsatin=noise56(q*vec2(4.2,1.17))',
    court:'abs(p.x+276.045)<31.',
    entry:'c=entryLight(c,p,n,span)',
    lake:'floatglimmer=(.46*wave.x+.54*wave.y)',
    road:'width=3.36;u=p.z-133.79;rise=.08;',
    asphalt:'p.x<-243.&&p.x>-278.&&p.z>-176.14'
  };
  const markersOf=shader=>Object.entries(markers).filter(([,v])=>compact(shader).includes(v)).map(([k])=>k);
  const found=markersOf(fragmentShader+arrivalProgram);
  assert.deepEqual(found,Object.keys(markers),'Full or calibrated shader has lost modeled surfaces');
  const names={site:siteCode,envelope:glassCode,paving:mobileShader,arrival:firstShader};
  const revision=shader=>{
    let stamp=0;
    for(let i=0;i<shader.length;i++)stamp=(Math.imul(stamp,31)+shader.charCodeAt(i))|0;
    return stamp>>>0;
  };
  const metadata=Object.fromEntries(Object.entries(names).map(([name,s])=>[name,{
    length:s.length,revision:revision(s),sha256:createHash('sha256').update(s).digest('hex'),contains:markersOf(s)
  }]));
  console.log(JSON.stringify({mode:verify?'integrated':'candidate',far,tags:all,metadata},null,2));
  if(!verify){
    console.log('Candidate only. No files changed. Check every branch before updating pinned revisions and running --verify.');
    return;
  }
  // Independently confirm that no specialised program dropped symbols in
  // any of the modelled branches. The full 53b451c test is run afterwards.
  // The screen-space feather is the only intended change to these programs.
  // Strip its two complete insertions and require a byte match to 3dbd10c
  // across every path, including the minified arrival and sports programs.
  const original={
    site:'2aa5d1381832e974fcef40b141918f51408c431368ab874d66f07c0702bc3813',
    envelope:'bdf9d11ed8bcee69495dff7ed548827f6944c7605b8dbb3b4db5b8ab5c1afca2',
    arrival:'2b8556e3852246b5ab2b6a78c02e047a9e1f9059c0af514e4ea4ef8c42545619',
    paving:'d6e84a14f29f5feee2ec13b46c092cc2b2a5f17099a6bb74488c4cc7396cdf49',
    sport:'1439e65296440cd460ade9999ab1297e7963eb64fa0f686267ec0b3d997c14c0'
  };
  for(const [name,body] of Object.entries({...names,sport:sportShader})){
    const plain=body
      .replace(/^ *bool cutPixel122\(vec2 projected, float radius\)\{[^{}]*\}\n/m,'')
      .replace(/^ *if\(depthJade==0\. && sight\.z>-.035 && campus_eye26\.w>0\. &&\n *!cutPixel122\(sight\.xy,campus_eye26\.w\)\)sight\.z=-1\.;\n/m,'');
    assert.equal(createHash('sha256').update(plain).digest('hex'),original[name],name+' exterior contract');
  }
  console.log('PASS byte-for-byte Web118 shader bodies outside the cutaway, all five paths.');
  const lib=await import(url('native/palette105.mjs'));
  const full=lib.palettePrograms(base,finishes);
  const light=lib.pavingPrograms(mobileShader,finishes);
  const arrival=lib.arrivalPrograms?.(firstShader,finishes);
  for(const [mapping,get,count] of [[full,base,63],[light,()=>mobileShader,63],[arrival,()=>firstShader,64]]){
    assert(mapping,'A specialised family fell back to a general program');
    assert.equal(mapping.size,count);
    for(const [k,shader] of mapping)assert.deepEqual(markersOf(shader),markersOf(get(k)),'Lost model code for tag '+k);
  }
  require('node:child_process').execFileSync(process.execPath,[dir.join(__dirname,'programs.cjs'),site],{stdio:'inherit'});
  console.log('Integrated signatures and branch markers checked. GPU image comparison is still required.');
})().catch(e=>{console.error(e);process.exitCode=1});
