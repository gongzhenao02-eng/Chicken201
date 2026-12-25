import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {entryShader} from '../../../dku-online/native/compile86.mjs';
const src=readFileSync(new URL('../../../dku-online/native/surface.mjs',import.meta.url),'utf8');
const get=name=>src.split('const '+name+'=`')[1].split('`;')[0];
const shared=get('shared');
const sun=readFileSync(new URL('../../../dku-online/native/daylight.mjs',import.meta.url),'utf8');
const shadows=sun.split('const shadows92=`')[1].split('`;')[0];
const fragment=get('fragmentShader').replace('${shadows92}',()=>shadows).replace('${shared}',()=>shared);
const arrival=fragment.replace(shared,()=>shared.slice(0,shared.indexOf('vec3 finish26('))+get('arrivalSurface'));
const programs=[
 ['all',arrival,false,false,null],
 ['first',arrival,false,true,null],
 ['site',arrival,false,false,'SITE'],
 ['facade',arrival,false,false,'ENVELOPE'],
 ['SC window',fragment,true,false,null],
];
for(const [label,before,sports,first,group] of programs){
 const pruned=entryShader(before,sports,first,group);
 assert(!pruned.includes('DKU_FIRST92')&&!pruned.includes('92_BEGIN'));
 assert(!pruned.includes('${'));
 assert.equal(pruned.includes('vec3 stadium31('),!sports&&group!=='ENVELOPE',label);
 assert.equal(pruned.includes('vec3 waterFlight92('),!sports&&!first&&group!=='ENVELOPE',label);
 assert.equal(pruned.includes('vec3 facade92('),!sports&&!first&&group!=='SITE',label);
 if(!sports&&!first){
   assert(pruned.includes('float projected92('));
   assert(pruned.includes('vec3 localReflection92('));
 }
 if(first){
   assert(pruned.length<39000,'expensive first frame');
   // Compare decoded occlusion, not the nearest quantised height code.
   assert(pruned.includes('float projected92(')&&pruned.includes('projected92(p,.29)'));
   assert(!pruned.includes('shadeHeight92(ivec2(pt)'));
   assert(pruned.includes('turf92(q,span,g)'));
   assert(pruned.includes('paver41(k==23.?uv.yx*.5+vec2(0.,1.5):q'));
 }
 assert(pruned.includes('void main()'));
 assert(!pruned.includes('SPORTS_WINDOW'));
 assert(pruned.includes('vec3 finish26(')!==sports);
 assert(pruned.includes('#define DKU_DETAIL_OCTAVES'));
 assert(pruned.length<before.length*.9);
 const names=new Set(Array.from(before.matchAll(/(?:vec[234]|mat[234]|float|int|bool|void)\s+(\w+)\s*\([^;{}]*\)\s*\{/g),a=>a[1]));
 for(const [,name] of pruned.matchAll(/\b(\w+)\s*\(/g)){
   if(names.has(name))assert(new RegExp('(?:vec[234]|mat[234]|float|int|bool|void)\\s+'+name+'\\s*\\(').test(pruned),name);
 }
 console.log(label,before.length,pruned.length);
}
