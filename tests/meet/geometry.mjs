// Derive the server AB from the same 75 inspected points and two doors as Web.
// Run with --write following a deliberate change of the AB geometry/protocol.
import g from '../../dku-online/src/native/ab/plan.mjs';
import {stops} from '../../dku-online/src/native/ab/places.mjs';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const path='server/src/main/resources/',pond=JSON.parse(readFileSync(path+'geometry/pond.json'));
const {previous,prior,palette,obstructions,...plan}=g;
// Read the private collision builder without changing the shipped Web module
// or introducing a second copy of the furniture coordinates in Java.
const floorURL=new URL('../../dku-online/src/native/ab/floor.mjs',import.meta.url);
const floorSource=readFileSync(floorURL,'utf8');
const hook=registerHooks({load(url,ctx,next){
 if(url!==floorURL.href)return next(url,ctx);
 return {format:'module',source:floorSource+'\nexport {footprint};',shortCircuit:true};
}});
const {makeFloor,footprint}=await import(floorURL);
hook.deregister();
const floor=makeFloor();
plan.stops=Object.fromEntries(Object.entries(stops).map(([key,p])=>{
 const q=floor.nearest(p.x,p.y,p.k);
 assert.ok(q,key);return [key,[q.x,q.y,q.k]];
}));
assert.equal(Object.keys(plan.stops).length,75);
plan.doors=pond.doors.filter(d=>d.scene==='academic-building').map(d=>d.id);
const hash=createHash('sha256').update(JSON.stringify(plan));
for(const name of ['floor','building','paths'])hash.update(readFileSync('dku-online/src/native/ab/'+name+'.mjs'));
// V117 already shipped the V107 floor refinements with the original v2
// ticket ID. Pin only that exact plan + movement source to the deployed ID.
// Changing any input still requires --write and a coordinated rollout.
const fingerprint=hash.digest('hex');
plan.revision=fingerprint==='9575e773348b1994adc9127816944698bbbbbcc708dce598ffa3d27d89940fcb'
 ? 'c9b832b1f8c1da4b256f0183' : fingerprint.slice(0,24);
// Keep the standalone server's legacy floor intact. Record only the
// replacement and appended collision rows used by the bundled v2 client.
const floorHash=createHash('sha256').update(floorSource)
 .update(readFileSync(new URL('plan.mjs',floorURL))).digest('hex');
const changes=plan.blocks.map((list,k)=>footprint(list,k).flatMap((row,i)=>row===list[i]?[]:[[i,row]]));
const extra=path+'ab-footprints107.json', patch=JSON.stringify({revision:plan.revision,floorHash,changes})+'\n';
const target=path+'ab-meet100.json', body=JSON.stringify(plan)+'\n';
const client='dku-online/src/native/pond.ts', src=readFileSync(client,'utf8');
if(process.argv.includes('--write')){
 writeFileSync(extra,patch);
 writeFileSync(target,body);writeFileSync(client,src.replace(/const abRevision='\w+';/,"const abRevision='"+plan.revision+"';"));
}else{
 assert.ok(readFileSync(extra,'utf8')===patch,'Run node tests/meet/geometry.mjs --write');
 assert.ok(readFileSync(target,'utf8')===body,'Run node tests/meet/geometry.mjs --write');
 assert.ok(src.includes("const abRevision='"+plan.revision+"';"));
}
console.log(plan.revision,plan.doors,plan.stops.room);
