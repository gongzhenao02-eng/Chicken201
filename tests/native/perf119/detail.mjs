// If new surface tags or asset encodings arrive, inspect prop36 and finish26
// before enabling specialization for them. This test uses the actual build.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const url=file=>process.argv[2]?pathToFileURL(resolve(process.argv[2],file)):
  new URL('../../../dku-online/'+file,import.meta.url);
const module=url('native/surface.mjs');
const hook=registerHooks({
  resolve(id,ctx,next){return next(id==='three'?url('vendor/three.module.js').href:id,ctx);},
  load(id,ctx,next){
    if(id!==module.href)return next(id,ctx);
    return {format:'module',source:readFileSync(module,'utf8')+'\nexport {fragmentShader,initialShader};',shortCircuit:true};
  }
});
const {fragmentShader,initialShader}=await import(module);
hook.deregister();
const {entryShader,entryFamilies,knownDistrict,profileRange}=await import(url('native/compile86.mjs'));
const {detailFamilies}=await import(url('native/detail104.mjs'));
const {assets}=JSON.parse(readFileSync(url('native/pack/campus.json')));
const source=entryShader(fragmentShader,false);
const clean=s=>s.replace(/\s/g,'');
const prop=clean(source.match(/float prop36\([^)]*\)\s*\{[\s\S]*?\n\}/)[0]);
const hash=data=>createHash('sha256').update(data).digest('hex');
assert.equal(hash(prop),'03beb9ff62dc4c88873665f228cd9623a8098937f4b5ba3c37ab7b0efe568d9c','Review new prop36 outcomes');
const horizon=readFileSync(url('native/pack/horizon36.bin'));
assert.equal(hash(horizon),assets['horizon36.bin'].sha256);
const glb=gunzipSync(horizon);
const length=glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,length+20));
let points=0;
for(const mesh of doc.meshes)for(const p of mesh.primitives){
  const a=doc.accessors[p.attributes.TEXCOORD_0],v=doc.bufferViews[a.bufferView];
  assert.equal(a.componentType,5126);assert.equal(a.type,'VEC2');
  const offset=28+length+(v.byteOffset||0)+(a.byteOffset||0);
  for(let i=0;i<a.count;i++){
    const kind=glb.readFloatLE(offset+i*(v.byteStride||8));
    assert(kind>=0&&kind<=11&&Number.isInteger(kind),kind);
    points++;
  }
}
for(const m of source.matchAll(/\bprofile\.x\s*=(?!=)\s*([^;]+);/g))assert.equal(clean(m[1]),'28.');
const variants=detailFamilies(source,assets);
assert(variants);
assert.equal(detailFamilies(source,{}),null);
assert.equal(detailFamilies(source.replace('kind=14.;','kind=93.;'),assets),null);
assert.equal(detailFamilies('unrecognized',assets),null);
const raw={
  22:Array.from({length:12},(_,i)=>i),24:[5,10],25:[6],26:[5,6],27:[0],30:[21],
  35:[2],36:[2,32],37:[3],38:[5,9],40:[40,5,10],41:[40,6],
  44:[4,5,6,9],55:[55,9]
};
const same=[23,29,31,32,33,34,39,42,43,49,50,51,52,53,54,56,59];
const programs=new Set();
for(let id=0;id<100;id++){
  const shader=variants.select(id);
  if(id<=62)programs.add(shader);
  else assert.equal(shader,source);
  const profile=new Set([28,...raw[id]||((id<22||same.includes(id))?[id]:[5,11])]);
  // Never eliminate any test for a reachable profile, including any possible
  // value after a later assignment in the lighting and paving code.
  const kind=new Set([...profile,3]);
  for(const [sources,result] of [[[1],[7]],[[29],[5]],[[31,32],[10,5]],[[51,53],[4,10]],[[52],[4]],[[43],[5,0]],[[59],[14]]])
    if(sources.some(v=>profile.has(v)))for(const k of result)kind.add(k);
  if([...profile].some(k=>k<=4))for(const test of ['kind<=4.','profile.x<=3.','profile.x<5.'])
    assert.equal(source.split(test).length,shader.split(test).length,id+' '+test);
  const block=s=>s.slice(s.indexOf('vec3 finish26('),s.indexOf('uniform float starry93'));
  for(const m of block(source).matchAll(/\b(kind|profile\.x)\s*(?:==|!=)\s*(\d+)\.0*(?!\d)/g)){
    if(!(m[1]==='kind'?kind:profile).has(+m[2]))continue;
    assert.equal(block(source).split(m[0]).length,block(shader).split(m[0]).length, id+' '+m[0]);
  }
  // The water branch is evaluated before kind can be changed to 3.
  // Complete constant folding of source104(22.) is valid for a singleton.
  for(const key of ['prop36','courtPaving','paint93','main','pathFinish','material36','finish26']){
    const base=bodyOf(source,key),target=bodyOf(shader,key);
    const values=key==='material36'||key==='finish26'?kind:key==='prop36'?[id]:profile;
    for(const value of values){
      const before=profile.has(value)?value:28;
      const keys={k:value,kind:value,'profile.x':before,'profile26.x':id,'profile36.x':before};
      const normalize=code=>{
        if(key==='finish26'){
          assert((code.match(/kind<=4\./g)||[]).length<=1);
          code=code.replace('kind<=4.',String(before<=4));
        }
        return evaluate(code,id,keys);
      };
      assert.equal(hash(normalize(base)),hash(normalize(target)),id+' '+key+' '+value);
    }
  }
}
assert.equal(programs.size,variants.programs.length);
console.log('Verified',points,'horizon tags and 100 material IDs in',programs.size,'High programs');

// Evaluate every integer tag comparison in both programs with all values
// the V119 asset can supply. After substitution, all other GLSL tokens
// (including floating point lighting, derivatives and samplers) must match.
function bodyOf(text,name){
  const header=new RegExp('\\b(?:void|float|vec3)\\s+'+name+'\\([^)]*\\)\\s*\\{').exec(text);
  assert(header,name);
  const begin=header.index+header[0].length;
  let end=begin,depth=1;
  while(depth&&end<text.length){
    const c=text[end++];
    if(c==='{')depth++;
    if(c==='}')depth--;
  }
  assert(!depth);
  return text.slice(begin,end-1);
}
function truth(x,op,y){
  switch(op){
    case '==':return x===y;
    case '!=':return x!==y;
    case '<=':return x<=y;
    case '>=':return x>=y;
    case '<':return x<y;
    case '>':return x>y;
    default:throw Error(op);
  }
}
function evaluate(text,tag,keys){
  return clean(text.replace(/\bsource104\((\d+)\.\)/g,(_,x)=>tag===+x?'true':'false')
    .replace(/\b(profile26\.x|profile36\.x|profile\.x|k|kind)\s*(==|!=|<=|>=|<|>)\s*(\d+)\.0*(?![\w.])/g,
      (test,key,op,n)=>key in keys?String(truth(keys[key],op,+n)):test));
}
const entry=entryFamilies(initialShader);
assert(entry.programs.length>=2&&knownDistrict(assets)&&!knownDistrict({}));
assert.equal(entry.select(1234),initialShader);
const used=new Set();
let checks=0;
for(let id=0;id<=62;id++){
  const target=entry.select(id);
  used.add(target);
  const rawTags=raw[id]||((id<22||same.includes(id))?[id]:[5,11]);
  const profiles=new Set([28,...rawTags]);
  if(id===22)profiles.add(9);
  assert.deepEqual(profileRange([id]),profiles,'ranges '+id);
  const kinds=new Set(profiles);
  if(profiles.has(1))kinds.add(7);
  const compare=(fn,values)=>{
    const original=bodyOf(initialShader,fn),result=bodyOf(target,fn);
    for(const keys of values){
      const tag=id+' '+fn+' '+JSON.stringify(keys);
      assert.equal(hash(evaluate(result,id,keys)),hash(evaluate(original,id,keys)),tag);
      checks++;
    }
  };
  compare('finish26',[...kinds].map(k=>({k})));
  compare('material36',[...kinds].map(kind=>({kind})));
  for(const name of ['courtPaving','paint93'])compare(name,[...profiles].map(k=>({k})));
  compare('pathFinish',[...profiles].map(kind=>({kind})));
  compare('main',[...profiles].map(k=>({'profile26.x':id,'profile36.x':k})));
  compare('prop36',[{k:id}]);
}
assert.equal(used.size,entry.programs.length);
console.log('Entry equivalent tag predicates in',checks,'function cases and',used.size,'entry programs');
