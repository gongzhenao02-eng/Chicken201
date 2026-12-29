// Derive the server AB from the same 75 inspected points and two doors as Web.
// Run with --write following a deliberate change of the AB geometry/protocol.
import g from '../../dku-online/src/native/ab/plan.mjs';
import {stops} from '../../dku-online/src/native/ab/places.mjs';
import {makeFloor} from '../../dku-online/src/native/ab/floor.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const path='server/src/main/resources/',pond=JSON.parse(readFileSync(path+'geometry/pond.json'));
const {previous,prior,palette,obstructions,...plan}=g;
const floor=makeFloor();
plan.stops=Object.fromEntries(Object.entries(stops).map(([key,p])=>{
 const q=floor.nearest(p.x,p.y,p.k);
 assert.ok(q,key);return [key,[q.x,q.y,q.k]];
}));
assert.equal(Object.keys(plan.stops).length,75);
plan.doors=pond.doors.filter(d=>d.scene==='academic-building').map(d=>d.id);
const hash=createHash('sha256').update(JSON.stringify(plan));
for(const name of ['floor','building','paths'])hash.update(readFileSync('dku-online/src/native/ab/'+name+'.mjs'));
plan.revision=hash.digest('hex').slice(0,24);
const target=path+'ab-meet100.json', body=JSON.stringify(plan)+'\n';
const client='dku-online/src/native/pond.ts', src=readFileSync(client,'utf8');
if(process.argv.includes('--write')){
 writeFileSync(target,body);writeFileSync(client,src.replace(/const abRevision='\w+';/,"const abRevision='"+plan.revision+"';"));
}else{
 assert.ok(readFileSync(target,'utf8')===body,'Run node tests/meet/geometry.mjs --write');
 assert.ok(src.includes("const abRevision='"+plan.revision+"';"));
}
console.log(plan.revision,plan.doors,plan.stops.room);
