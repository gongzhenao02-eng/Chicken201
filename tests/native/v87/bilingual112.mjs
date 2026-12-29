// Compare the client-rendered labels with the release map, scene by scene.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {rooms112} from '../../../dku-online/native/hallways107.mjs';
import {find} from '../../../dku-online/design/finder.js';
const read=name=>readFileSync(new URL('../../../dku-online/'+name,import.meta.url),'utf-8');
const data=JSON.parse(read('native/pack/campus.json'));
const window={};
vm.runInNewContext(read('design/words.js'),{window});
const catalog=window.CampusWords;
let count=0,rooms=0,doors=0,clubs=0;
for(const [key,pair] of Object.entries(catalog)){
 assert.equal(pair.length,2,key);
 assert(pair.every(label=>typeof label==='string'&&label.trim().length>0),key);
 assert.equal(JSON.stringify(data.words[key]),JSON.stringify(pair),key);
 if(/^target\.club:.*\.title$/.test(key)){
  const id=key.slice(7,-6);
  assert.match(pair[0],/\p{Script=Han}/u,id);
  assert.doesNotMatch(pair[1],/\p{Script=Han}/u,id);
  for(const name of pair)assert(find(data.finder,name).some(item=>item.id===id),name);
  clubs++;
 }
 count++;
}
assert.equal(clubs,46);
for(const [key,scene] of Object.entries(data.scenes)){
 if(['campus','academic-building'].includes(key))continue;
 for(const {name} of scene.rooms){
  assert(rooms112[name],key+' '+name);
  assert.doesNotMatch(rooms112[name],/\p{Script=Han}/u);
  rooms++;
 }
 for(const id of scene.doors){
  if(!data.doors.find(d=>d.id===id)?.active)continue;
  assert.doesNotMatch(catalog['target.'+id+'.title'][1],/\p{Script=Han}/u);
  doors++;
 }
}
assert.equal(Object.keys(rooms112).length,53);
assert(rooms>0&&doors>0);
assert.equal(read('native/design/words.js'),read('design/words.js'));
for(const site of ['hub/index.html','forum/index.html','native/community.html','native/lab/index.html','native/npc-director/editor.html']){
 assert.match(read(site),/bridge112\.js/,site);
}
for(const site of ['social.html','rooms.html','campus-space.html','profile.html']){
 assert.match(read(site),/social-hub\.js" data-app="(explore|messages|profile)"/,site);
}
console.log('PASS bilingual catalog',count,'pairs,',clubs,'clubs searchable by both titles,',rooms,'room labels and',doors,'active exits');
