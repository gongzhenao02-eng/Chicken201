// No WebGL, account or network required. Run from the repository root.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stops121 as stops} from '../../../dku-online/src/native87/welcome121-content.mjs';
import {photo121} from '../../../dku-online/src/native87/welcome121-art.mjs';
import {inside121,outside121} from '../../../dku-online/src/native87/welcome121-route.mjs';
import {reel121} from '../../../dku-online/src/native87/welcome121-entry.mjs';
import {empty121,pack121,read121,persist121,stage121,logs121,sequence121} from '../../../dku-online/src/native87/welcome121-journal.mjs';

const ids=stops.map(t=>t.id);
assert.deepEqual(ids,['gate','ab','ib','lib','east','west','cc','gym','lake','bridge','tower','north',...'ABCDEFGH']);
for(const t of stops){
 for(const pair of [t.place,t.title,t.rumor,t.scene,t.question,t.hint,t.finding,t.after,t.token,...t.options]){
  assert.equal(pair.length,2);
  assert.ok(pair.every(v=>typeof v==='string'&&v.trim().length));
 }
 assert.equal(t.options.length,3);
 assert.ok(t.options[t.correct]);
 const plates=[0,1,2].map(frame=>photo121(t.id,frame));
 assert.equal(new Set(plates).size,3);
 assert.ok(plates.every(p=>p.startsWith('data:image/svg+xml')));
}
assert.equal(new Set(sequence121.map(a=>a[0])).size,6);
assert.deepEqual(logs121.map(r=>r[0]),['01','04','11','23','37','38','56','57']);
assert.equal(reel121.length,7);
assert.deepEqual(new Set(ids.slice(0,12)),new Set([...Object.keys(inside121),...Object.keys(outside121),'gym']));
const rows=['platform94/4','floor119/lib','mystery120/saved','encounters120/day'];
const baseline=rows.slice();
const v=empty121();assert.equal(stage121(v),0);
for(const [n,patch] of [{faces:7},{sites:4095},{sorted:1},{sites:1048575},{shots:127},{signal:1},{logs:8,end:1,again:1048575}].entries()){
 Object.assign(v,patch);assert.equal(stage121(v),n+1);
 assert.ok(persist121(rows,v,()=>true));assert.deepEqual(read121(rows),v);
 assert.deepEqual(rows.slice(0,-1),baseline);
 assert.ok(pack121(v).length<512);
 assert.equal(rows.length,baseline.length+1);
}
const before=rows.slice();
for(const save of [()=>false,()=>{throw Error('quota');}]){
 assert.equal(persist121(rows,{...v,end:3},save),false);assert.deepEqual(rows,before);
}
const full=Array(499).fill('old');
assert.equal(persist121(full,v,()=>true),false);
assert.equal(full.length,499);
for(const bad of ['','welcome121/1/corrupt',pack121({...empty121(),end:3}),pack121({...v,logs:9})])assert.deepEqual(read121([bad]),empty121());
if(fs.existsSync('dku-online/native/pack/campus.json')){
 const {targets}=JSON.parse(fs.readFileSync('dku-online/native/pack/campus.json'));
 for(const id of Object.values(outside121))assert.ok(Number.isFinite(targets[id]?.x)&&Number.isFinite(targets[id]?.y),id);
 for(const [photo] of reel121)assert.ok(fs.existsSync('dku-online/native/gallery/'+photo+'.webp'));
}
console.log('Orientation OK · 20 sites, 60 plates, 7 chapters, transfer points, validation and rollback');
