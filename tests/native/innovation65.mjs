// Exercise the IB approaches with the packaged walking grid and movement code.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Motion} from '../../dku-online/native/motion.mjs';

const pack='dku-online/native/pack/';
const data=JSON.parse(readFileSync(pack+'campus.json'));
const move=new Motion(data,Object.fromEntries(['campus','innovation-building'].map(
  name=>[name,readFileSync(pack+name+'.stand')])));
const [u,v,e,b]=data.anchor,k=data.meterScale;
const at=(x,z)=>[u+(x-e)*k,v+(z-b)*k];
const samples=new Map();
for(const [i,n,h] of data.cast.ground)for(let j=0;j<n;j++)samples.set(i+j,h);
const mm=(x,z)=>samples.get(Math.round(x*4)*8192+Math.round(z*4))??4;

for(const name of ['Bridge','West','Glass','Stainless','Soffit','SouthReturn']){
  assert.equal(data.iris.campus['fw65'+name].length,1,name);
}
for(const [x,z,dx,dz] of [
  [-148.25,109.5,0,1],[-157.75,114,1,0],[-140,114,-1,0],
  [-60,115.25,0,1],[-201.5,118.25,0,1],[-204.75,133.75,1,0],[-200.5,139.25,0,-1]
]){
  const levels=[];
  for(let i=0;i<9;i++){
    const a=x+dx*i/4,c=z+dz*i/4;
    assert(move.clear(...at(a,c)),[a,c]);
    levels.push(mm(a,c));
  }
  assert.deepEqual([...new Set(levels)],x===-204.75?[255,335,415,495,575]:[55,185,315,445,575]);
  assert.deepEqual(levels,[...levels].sort((a,b)=>a-b));
}
for(let j=0;j<=36;j++){
  const z=137.5+j*.25;
  assert(move.clear(...at(-202,z)),z);
  assert(Math.abs(mm(-202,z)-(575-520*j/36))<8,z);
}
for(const [x,z] of [[-203.6,123],[-203.6,139],[-201.1,143],[-152,111],[-144,111]]){
  assert(!move.clear(...at(x,z)),[x,z]);
}
for(const [x,z,dx,dz,length] of [
  [-205,114,0,1,35],[-161,113.9,1,0,25],[-201.55,116,0,1,18],
  [-202,148,0,-1,14],[-200.55,148,0,-1,14],[-140,151.25,-1,0,8]
]){
  for(let i=0;i<=length*16;i++){
    const p=[x+dx*i/16,z+dz*i/16];
    assert(move.clear(...at(...p)),p);
    if(i)assert(Math.abs(mm(...p)-mm(p[0]-dx/16,p[1]-dz/16))<=130,p);
  }
}
// Crossing each threshold on foot must still enter the correct room.
for(const no of [9,10,11]){
  const door=data.doors.find(d=>d.no===no);
  const {east,north}=door.outside;
  assert.equal(mm(east,-north),no===9?680:575);
  move.scene='campus';
  move.lock='';
  [move.x,move.y]=at(east+door.dx*6,-north+door.dy*6);
  let entered='';
  for(let frame=0;frame<300&&!entered;frame++){
    entered=move.step(-door.dx,-door.dy,false,k*2);
  }
  assert.equal(entered,door.id);
  assert.equal(move.scene,door.scene);
}
console.log('PASS IB steps, ramp, through routes, barriers and three door crossings');
