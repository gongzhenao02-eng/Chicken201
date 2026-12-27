// Build a small lossless run table with the exact navigation code the client
// uses. Store no checked-in derivative. Source checkouts retain the live path.
import {makeFloor} from '../../dku-online/src/native/ab/floor.mjs';
import {navigatorFor} from '../../dku-online/src/native/ab/paths.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// The network ticket fingerprints plan + floor + building + paths source.
// Keep those modules byte-identical. Only patch their isolated Web copies
// and prove that removing the optional fast path reproduces every source byte.
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {realpathSync} from 'node:fs';
const file=process.argv[2],building=join(dirname(file),'building.mjs');
const original=name=>fileURLToPath(new URL('../../dku-online/src/native/ab/'+name,import.meta.url));
for(const path of [file,building]){
  const name=path===file?'paths.mjs':'building.mjs',input=original(name);
  assert.notEqual(realpathSync(path),realpathSync(input),'Only bake Web copies');
  assert.deepEqual(readFileSync(path),readFileSync(input),'Refresh AB bake against matching source');
}
const src=readFileSync(file,'utf8'),install=readFileSync(building,'utf8');
function inject(source,key,value){
  assert.equal(source.split(key).length,2,'Review the Web floor bake for '+key);
  return source.replace(key,()=>value);
}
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
const start='export function navigatorFor(field){';
const gate='  a=cache[k]=new Float32Array(N);';
const optIn='graph=navigatorFor(field)';
const indexed=`// Only installAB opts into the index made from this release's makeFloor.
// Unit tests, custom fields and unbuilt sources keep the live calculation.
const floorIndex=${content};
function restorePlane(row){
 const [values,encoded]=row,bytes=atob(encoded);
 const cells=new Float32Array(N),visible=new Float32Array(N);
 let n=0;
 for(let i=0;i<bytes.length;i+=2){
  const run=bytes.charCodeAt(i)|(bytes.charCodeAt(i+1)<<8);
  const [height,publicCell]=values[run&15],end=n+(run>>>4);
  cells.fill(height??NaN,n,end);
  visible.fill(publicCell?height:NaN,n,end);
  n=end;
 }
 if(n!==N)throw Error('Invalid AB floor index');
 return {cells,visible};
}
export function navigatorFor(field,standard=false){`;
const cached=`  if(standard&&floorIndex&&k>=0&&k<3){
   const state=restorePlane(floorIndex[k===0&&!tree?3:k]);
   accessible[k]=state;
   return cache[k]=state.cells;
  }
`+gate;
const enabled='graph=navigatorFor(field,true)';
const optimized=inject(inject(src,start,indexed),gate,cached);
const active=inject(install,optIn,enabled);
assert.equal(inject(inject(optimized,indexed,start),cached,gate),src);
assert.equal(inject(active,enabled,optIn),install);
writeFileSync(file,optimized);
writeFileSync(building,active);
console.log('AB height and public map index',content.length,'bytes');
