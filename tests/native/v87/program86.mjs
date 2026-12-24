import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {entryShader} from '../../../dku-online/native/compile86.mjs';
const src=readFileSync(new URL('../../../dku-online/native/surface.mjs',import.meta.url),'utf8');
const get=name=>src.split('const '+name+'=`')[1].split('`;')[0];
const shared=get('shared');
const fragment=get('fragmentShader').replace('${shared}',()=>shared);
const arrival=fragment.replace(shared,()=>shared.slice(0,shared.indexOf('vec3 finish26('))+get('arrivalSurface'));
for(const [before,sports] of [[arrival,false],[fragment,true]]){
 const pruned=entryShader(before,sports);
 assert(pruned.includes('void main()'));
 assert(!pruned.includes('SPORTS_WINDOW'));
 assert(pruned.includes('vec3 finish26(')!==sports);
 assert(pruned.includes('#define DKU_DETAIL_OCTAVES'));
 assert(pruned.length<before.length*.9);
 const names=new Set(Array.from(before.matchAll(/(?:vec[234]|mat[234]|float|int|bool|void)\s+(\w+)\s*\([^;{}]*\)\s*\{/g),a=>a[1]));
 for(const [,name] of pruned.matchAll(/\b(\w+)\s*\(/g)){
   if(names.has(name))assert(new RegExp('(?:vec[234]|mat[234]|float|int|bool|void)\\s+'+name+'\\s*\\(').test(pruned),name);
 }
 console.log(sports?'SC window':'arrival',before.length,pruned.length);
}
