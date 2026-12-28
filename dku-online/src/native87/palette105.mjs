// The original exterior programs shade every kind of ground and architecture.
// On Windows ANGLE it pays to specialise the large uniform-driven branches.
// Preserve the source of colour, normals, samples, cutaways, fog and lighting.
// No kind is inferred from a material name or from the current camera.
const groups=[
  [1,2,35],                               // lawns, entry paths
  [0,3,4,11,13,16,23,27,28,37,42,60,61,62],
  [5,6,24,25,26,40,41,59],               // masonry
  [9],                                    // vision glass
  [22,38,44,55],                          // distant and mixed facades
  [7,8,10,12,14,15,17,18,19,20,21,29,30,31,32,33,34,36,39,43,45,46,47,48,49,50,51,52,53,54,56,57,58]
];

// Supersets of prop36's results, including both sides of every pigment test.
// distance36.py encodes one palette index per triangle for the Distant rows.
// The inout paving functions can additionally set profile.x to 28.
// Only opaque92 changes a raised patch of lawn (1) to a canopy (7).
export function profileKinds(k,distant){
  if(k<22)return [k];
  if(k===22)return distant;
  if(k===24||k===40)return k===24?[5,10]:[5,10,40];
  if(k===25)return [6];
  if(k===26)return [5,6];
  if(k===27)return [0];
  if(k===30)return [21];
  if(k===35)return [2];
  if(k===36)return [2,32];
  if(k===37)return [3];
  if(k===38)return [5,9];
  if(k===41)return [6,40];
  if(k===44)return [4,5,6,9];
  if(k===55)return [9,55];
  if(k===23||k===29||k>=31&&k<=34||k===39||k===42||k===43||k>=49&&k<=56||k===59)return [k];
  return [5,11];
}

// Fold a direct comparison only when *every* value in the domain agrees.
// Do not rewrite fractional thresholds, expressions, other fields, or a
// similarly named local in a different function. Use no JS code evaluation.
function narrow(body,key,allowed){
  const test=new RegExp('(^|[^\\w.])('+key.replace('.','\\.')+'\\s*(==|!=|>=|<=|>|<)\\s*(\\d+)\\.0*)(?![\\w.])','g');
  return body.replace(test,(text,prefix,expr,op,value)=>{
    const v=Number(value);
    const yes=x=>op==='=='?x===v:op==='!='?x!==v:op==='<'?x<v:op==='>'?x>v:op==='>='?x>=v:x<=v;
    return allowed.every(yes)?prefix+'true':allowed.some(yes)?text:prefix+'false';
  });
}

export function specialise(source,tags,distant,full=false){
  const profile=Array.from(new Set([28,...tags.flatMap(k=>profileKinds(k,distant))]));
  const opaque=profile.includes(1)?[...profile,7]:profile;
  const scopes={
    prop36:{k:tags},material36:{kind:opaque},cladding92:{kind:opaque},
    paint93:{k:profile},boardWear:{k:tags},pathFinish:{kind:profile},
    main:{'profile26.x':tags,'profile36.x':profile},
    finish26:{k:profile},opaque92:{k:opaque},northPaving:{k:tags}
  };
  // Retain the original flow around derivative-based paving edges.
  if(!tags.includes(1)&&!tags.includes(24))scopes.courtPaving={k:profile,'profile26.x':tags,'profile.x':profile};
  // On the full shader, removing both neighbouring cases changes
  // implicit derivatives at seams on 38 and 54. Keep both, and keep the
  // lighter entry shader intact. See the paired paving camera sweep.
  if(!tags.includes(38)&&!tags.includes(54))scopes.entryPaving={k:tags};
  else if(full)scopes.entryPaving={k:[...tags,1,62]};
  if(!tags.includes(1))scopes.surveyedFlags={k:tags,'profile.x':profile};
  // entryShader has already stripped comments and resolved conditionals.
  const header=/\b(?:vec[234]|float|void)\s+(\w+)\s*\([^{};]*\)\s*\{/g;
  let start=0,result='',match;
  while((match=header.exec(source))){
    const fields=scopes[match[1]];
    if(!fields)continue;
    let end=header.lastIndex,depth=1;
    while(end<source.length&&depth){
      if(source[end]==='{')depth++;
      if(source[end]==='}')depth--;
      end++;
    }
    if(depth)return source;
    let block=source.slice(header.lastIndex,end);
    for(const [key,range] of Object.entries(fields))block=narrow(block,key,range);
    result+=source.slice(start,header.lastIndex)+block;
    start=header.lastIndex=end;
  }
  return result+source.slice(start);
}

// This optimisation depends on where material kinds are assigned, not just
// GLSL syntax. On any source drift use the original two exterior programs
// until the contracts in tests/native/integration1228/material.cjs have been reviewed.
// The north field stripe only modulates grass in the existing turf branch.
// It leaves prop36, all kind assignments and the envelope source unchanged.
// These signatures detect accidental edits. Asset integrity stays with the
// normal release manifest.
function revision(text){
  let stamp=0;
  for(let i=0;i<text.length;i++)stamp=(Math.imul(stamp,31)+text.charCodeAt(i))|0;
  return stamp>>>0;
}

function distantKinds(finishes){
  const distant=Array.from(new Set(finishes.map(r=>r[1])));
  return distant.length&&distant.every(k=>Number.isInteger(k)&&k>=-1&&k<=62)?distant:null;
}

export function palettePrograms(base,finishes){
  if(revision(base(1))!==547244286||revision(base(9))!==1642504856)return null;
  const distant=distantKinds(finishes);
  if(!distant)return null;
  const shaders=new Map();
  for(const group of groups){
    const source=base(group[0]);
    if(group.some(k=>base(k)!==source))return null;
    const program=specialise(source,group,distant,true);
    for(const k of group)shaders.set(k,program);
  }
  return shaders;
}

// Low, mobile and starry sky share a different set of path/field
// branches. Keep that split independent of the full exterior palette.
const paving=[
  [1,3,4,11,13,16,23,42,60,61], // surveyed flags and grounds
  [24,26,28,31,62],             // courts, stairs and paths
  [38,54]                       // retain the original entry-paving branches
];
paving.push(Array.from({length:63},(_,i)=>i).filter(k=>!paving.some(g=>g.includes(k))));

export function pavingPrograms(source,finishes){
  if(revision(source)!==3531955257)return null;
  const distant=distantKinds(finishes);
  if(!distant)return null;
  const shaders=new Map();
  for(const group of paving){
    const program=specialise(source,group,distant);
    for(const k of group)shaders.set(k,program);
  }
  return shaders;
}

// Only the tags that can enter the turf / track branch need its code.
// Include the entire distant palette and both alternatives for tag 36.
export function arrivalPrograms(source,finishes){
  if(revision(source)!==1074525975)return null;
  const distant=distantKinds(finishes);
  if(!distant)return null;
  const tags=Array.from({length:64},(_,i)=>i-1);
  const turf=k=>profileKinds(k,distant).some(v=>v===1||v===2);
  const shaders=new Map();
  for(const group of [tags.filter(turf),tags.filter(k=>!turf(k))]){
    const shader=specialise(source,group,distant);
    for(const k of group)shaders.set(k,shader);
  }
  return shaders;
}
