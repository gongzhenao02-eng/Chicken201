import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {studioMasks} from '../../dku-online/src/native/npc-director/src/studio-routes.mjs';
const bytes=[new Uint8Array([0xf0,0x7f]),new Uint8Array([0xcc])];
const scenes={};
for(const [i,part] of bytes.entries()){
 scenes['room'+i]={w:7,h:part.length,sha256:createHash('sha256').update(part).digest('hex')};
}
const packed=Uint8Array.from([...bytes[0],...bytes[1]]);
for(const mode of ['valid','mixed','absent','short','invalid']){
 const files=[];
 let joined=mode==='absent'?null:packed.slice();
 if(mode==='mixed'||mode==='invalid')joined[0]^=1;
 if(mode==='short')joined=joined.slice(1);
 const read=async name=>{
  files.push(name);
  return new Response(mode==='invalid'?new Uint8Array([0,0]):bytes[+name[4]]);
 };
 const load=studioMasks(scenes,read,joined?.buffer);
 if(mode==='invalid')await assert.rejects(load,/Invalid walk mask for room0/);
 else assert.deepEqual(Object.values(await load),bytes);
 assert.deepEqual(files,mode==='valid'?[]:mode==='absent'||mode==='short'?['room0.stand','room1.stand']:['room0.stand']);
}
console.log('PASS Studio walk mask reuse, selective repair, legacy fallback and rejection of mismatched data');
