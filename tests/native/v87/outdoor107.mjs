// Run on the assembled Web pack. Compare the offline overlay with the same
// landmarks and unmodified server grid, not with a synthetic map.
import {Motion} from '../../../dku-online/native/motion.mjs';
import {terrain} from '../../../dku-online/native/site.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const read=f=>readFileSync(new URL('../../../dku-online/native/pack/'+f,import.meta.url));
const data=JSON.parse(read('campus.json')),mask=read('campus.stand'),raw=gunzipSync(read('landmarks.bin'));
const model=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12))).scenes[0].extras;
const s=new Motion(data,{campus:mask}),before=terrain(s,model,()=>{}),after=terrain(s,model);
s.terrain=after;s.grids.campus=after.bits;
const [u,v,e,f]=data.anchor,w=data.scenes.campus.w,k=data.meterScale;
const at=(x,z)=>[u+(x-e)*k,v+(z-f)*k];
const open=(x,y)=>{const i=Math.round(y)*w+Math.round(x);return !!(before.bits[i>>3]&(1<<(i&7)));};
let trees=0,fixtures=0,cells=0;
for(const [name,items] of Object.entries(data.iris.campus)){
  const tree=/^canopy[0-6]$/.test(name);
  if(!tree&&!/^(fw42(Column|Light|Lock|Guard|Litter|Sofa|Planter)|fwWhiteLamp|fw69(College|Track)Lamp|fwHydrant|bench|bicycle)$/.test(name))continue;
  for(const [x,,z] of items){
    const [a,b]=at(x,z);
    if(!open(a,b))continue;
    if(s.clear(a,b)){
      assert.equal(name,'canopy4');
      assert.deepEqual([Math.round(a),Math.round(b)],[913,559]);
    }else if(tree)trees++;else fixtures++;
  }
}
for(const [x,,z] of data.iris.campus.fw42Trellis){
  assert(s.clear(...at(x,z)),'walk under the lintel');
  for(const d of [-1.944,1.944])assert(!s.clear(...at(x,z+d)),'solid post');
}
// Existing islands are intentional. No previously connected area may be
// split, including tiny gaps behind furniture where a save might land.
const size=w*data.scenes.campus.h,queue=new Int32Array(size);
function regions(bits){
  const labels=new Uint16Array(size),steps=[-w,-1,1,w];
  let count=0;
  for(let p=0;p<size;p++){
    if(labels[p]||!(bits[p>>3]&(1<<(p&7))))continue;
    labels[p]=++count;queue[0]=p;
    let n=1;
    for(let i=0;i<n;i++){
      const a=queue[i];
      for(const d of steps){
        const b=a+d;
        if(b<0||b>=size||labels[b]||!(bits[b>>3]&(1<<(b&7))))continue;
        if((d===1&&b%w===0)||(d===-1&&a%w===0))continue;
        labels[b]=count;queue[n++]=b;
      }
    }
  }
  return {labels,count};
}
const prior=regions(before.bits),now=regions(after.bits);
const surviving=new Map();
for(let i=0;i<size;i++)if(now.labels[i]){
  const id=prior.labels[i];
  if(!surviving.has(id))surviving.set(id,now.labels[i]);
  else if(surviving.get(id)!==now.labels[i])assert.fail('Stranded cell '+i);
}
assert.equal(now.count,prior.count);
for(let j=0;j<mask.length;j++){
  let changed=before.bits[j]^after.bits[j];
  while(changed){
    const m=changed&-changed,i=j*8+31-Math.clz32(m),x=i%w,y=Math.floor(i/w);
    assert(open(x,y)&&!s.clear(x,y));
    assert.equal(s.clear(x,y,'campus',true),!!(mask[j]&m));
    const save={x,y,scene:'campus'};
    after.relocate(save);
    assert(s.clear(save.x,save.y));
    assert.equal(now.labels[save.y*w+save.x],surviving.get(prior.labels[i]));
    cells++;changed-=m;
  }
}
for(let i=0;i<data.nav.ports.length;i++)assert.deepEqual(after.graph.ports[i],data.nav.ports[i]);
assert(trees>1200&&fixtures>40&&cells>3500);
assert.deepEqual(read('campus.stand'),mask);
console.log('PASS outdoor collision delta, saved positions, authoritative mask, pergola clearances',{trees,fixtures,cells,regions:now.count});
