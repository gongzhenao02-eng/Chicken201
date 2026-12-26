// Build a small lossless run table with the exact navigation code the client
// uses. Store no checked-in derivative. Source checkouts retain the live path.
import {makeFloor} from '../../dku-online/src/native/ab/floor.mjs';
import {navigatorFor} from '../../dku-online/src/native/ab/paths.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const file=process.argv[2],src=readFileSync(file,'utf8');
const target='const floorIndex=null;';
assert.equal(src.split(target).length,2);
const table=[];
for(const [k,tree] of [[0,true],[1,true],[2,true],[0,false]]){
  const field=makeFloor();
  field.eventOn=tree;
  const graph=navigatorFor(field),base=graph.plane(k),connected=graph.publicPlane(k);
  // A run stores the joint value of the height and public reachability.
  // Preserve inaccessible cells with a real slab (behind a closed door).
  const codes=new Map(),values=[],runs=[];
  for(let i=0;i<base.length;){
    const height=base[i],reachable=Number.isFinite(connected[i]);
    if(reachable)assert.equal(height,connected[i]);
    const key=String(height)+'/'+reachable;
    if(!codes.has(key)){
      codes.set(key,values.length);
      values.push([Number.isNaN(height)?null:height,reachable]);
    }
    const start=i++;
    while(i<base.length&&i-start<4095&&Object.is(height,base[i])&&Object.is(connected[start],connected[i]))i++;
    assert(values.length<=16,'Review AB table encoding for new floor heights');
    runs.push(((i-start)<<4)|codes.get(key));
  }
  const bytes=Buffer.alloc(runs.length*2);
  runs.forEach((v,i)=>bytes.writeUInt16LE(v,i*2));
  table.push([values,bytes.toString('base64')]);
}
const content=JSON.stringify(table);
writeFileSync(file,src.replace(target,()=> 'const floorIndex='+content+';'));
console.log('AB height and public map index',content.length,'bytes');
