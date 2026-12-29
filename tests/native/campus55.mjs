// Use the shipping scripts and binary grids, including assisted movement.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {terrain} from '../../dku-online/native/site.mjs';
import {Motion} from '../../dku-online/native/motion.mjs';
const pack='dku-online/native/pack/';
const d=JSON.parse(readFileSync(pack+'campus.json'));
const grids=Object.fromEntries(Object.keys(d.scenes).map(key=>[key,readFileSync(pack+key+'.stand')]));
const glb=gunzipSync(readFileSync(pack+'landmarks.bin'));
const sites=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).scenes[0].extras;
const upgraded=new Motion(d,{...grids});
upgraded.terrain=terrain(upgraded,sites);
upgraded.grids.campus=upgraded.terrain.bits;
for(const move of [new Motion(d,grids),upgraded]){
  const k=d.meterScale, {clubs,passages}=d.commons55;
  assert.equal(new Set(clubs.map(o=>o.id)).size,14);
  for(const booth of clubs){
    assert.equal(d.targets[booth.id].kind,'CLUB');
    for(const offset of [-1,0,1]){
      move.x=booth.x;move.y=booth.y+offset*k;
      assert(move.clear(move.x,move.y),booth.id);
      assert.equal(move.nearest(),booth.id);
    }
  }
  for(const cat of Object.values(d.targets).filter(t=>t.kind==='CAT')){
    Object.assign(move,{x:cat.x,y:cat.y});
    assert(move.clear(move.x,move.y),cat.id);
    assert.equal(move.nearest(),cat.id);
  }
  const [u,v,e,s]=d.anchor;
  for(const east of [-31.23,-20.95]){
    move.x=u+(east-e)*k;
    move.y=v+(-47.71-s)*k;
    assert(!move.clear(move.x,move.y));
    move.fair=false;
    assert(move.clear(move.x,move.y));
    assert(!move.clear(move.x,move.y,'campus',true));
    assert(!move.canOpenFair());
    Object.assign(move,{x:clubs[0].x,y:clubs[0].y});
    assert(move.canOpenFair());
    assert.notEqual(move.nearest(),clubs[0].id);
    move.fair=true;
  }
  assert.equal(passages.length,2);
  for(const p of passages){
    const entry=move.doors[p.id];
    const reset=()=>Object.assign(move,{x:p.point.x,y:p.point.y,scene:'campus',lock:''});
    for(const [net,assist] of [[false,true],[true,false]]){
      reset();
      for(let i=0;i<4;i++)move.step(-p.nx,-p.nz,false,0,net,assist);
      assert.equal(move.scene,'campus');
    }
    reset();
    assert(move.clear(move.x,move.y));
    for(let i=0;i<10&&move.scene==='campus';i++)move.step(-p.nx,-p.nz);
    assert.equal(move.scene,entry.scene,p.id);
    for(let i=0;i<4;i++)move.step(-entry.dx,-entry.dy);
    for(let i=0;i<10&&move.scene!=='campus';i++)move.step(entry.dx,entry.dy);
    assert.equal(move.scene,'campus',p.id);
    assert(Math.hypot(move.x-p.point.x,move.y-p.point.y)<.01,p.id);
  }
}
console.log('PASS Web: 42 club positions, 4 cat prompts, 2 round trips, network/guide isolation (base and landmarks)');
