// No browser needed. Exercise search without loading meshes or collision
// masks, then check material slots and light channels on the actual floors.
import assert from 'node:assert/strict';
import {buildings119} from '../../../dku-online/src/native87/atlas119.mjs';
import {planIndex119,search119} from '../../../dku-online/src/native87/map119.mjs';
import {prepare} from '../../../dku-online/src/native87/footprint119.mjs';
import {field119,structure119} from '../../../dku-online/src/native87/interiors119.mjs';
const rows=planIndex119(buildings119);
assert.equal(rows.length,333);
for(const row of rows)for(const text of row.names){
 assert(search119(rows,text).includes(row),text);
}
for(const [q,code,floor,token] of [
 ['ＩＢ－１０４６','IB',1,'1046'],['AB2204','AB',2,'2204'],['Blue Room','AB',2,'2202'],
 ['LIB 2101A','LIB',2,'游戏创研坊'],['Game Studio','LIB',2,'2101A'],['LIB2101B','LIB',2,'影音'],
 ['LIB 2120','LIB',2,'公共打印点'],['LIB2022','LIB',2,'公共打印点'],
 ['LIB 3015','LIB',3,'茶室'],['茶室','LIB',3,'3015'],['CCT E3110','CCTE',3,'3110'],
 ['W3001','CCTW',3,'3001'],['蓝厅 C','AB',2,'2206'],
 ['AB2A33','AB',2,'2A33'],['CCT E4115','CCTE',4,'4115'],['IB3019','IB',3,'3019'],
 ['临湖健身房','CC',2,'临湖健身房'],['LIB4113','LIB',4,'4113']
]){
 const row=search119(rows,q)[0];
 assert.equal(row?.b.code,code,q);assert.equal(row.level+1,floor);
 assert(row.names[0].includes(token),q);
}
for(const query of ['公共打印','Public printer']){
 const printers=search119(rows,query).filter(r=>r.b.code==='LIB'&&r.level===1);
 assert.deepEqual(printers.map(r=>r.names[0].slice(0,4)).sort(),['2022','2120']);
}
assert.equal(search119(rows,'Game Studio').length,1);
for(const q of ['',' --- ','xxxx9977','LIB1131'])assert.equal(search119(rows,q).length,0);
const records=[];
for(const b of buildings119)for(const [i,f] of b.floors.entries()){
 const g=prepare(b,i,2.0902826968889388),items=[];
 let labels=0;
 structure119(g,(x,y,z,w,d,h,c,a=0,r=0,pitch=0,roll=0)=>{
  assert([x,y,z,w,d,h,c,a,r,pitch,roll].every(Number.isFinite));
  assert(Math.min(w,d,h)>0);
  assert(Number.isInteger(r)&&r>=0&&r<=13,'unexpected material '+r);
  items.push([x,y,z,w,d,h,c,a,r,pitch,roll]);
 },(x,y,z,w,pair,angle=0)=>{
  assert([x,y,z,w,angle].every(Number.isFinite)&&w>0);
  assert(pair.length>=2&&pair.every(t=>typeof t==='string'&&t.length>0));
  labels++;
 });
 assert(labels*56<=4096);
 const field=field119(g,items);
 assert.equal(field.byteLength,512*384*4);
 if(!f.dome){
  const active=[0,0,0,0];
  for(let j=0;j<field.length;j++)if(field[j])active[j%4]++;
  assert(active[0]&&active[2]&&active[3]);
 }
 const count=items.length+labels;
 if(b.code==='LIB'&&i===2)assert(count<10500,'library stack budget');
 records.push([b.code,i+1,count,labels]);
}
console.log('PASS',rows.length,'places in two languages,',records.length,'floor fields');
console.log('Building, floor, box instances, bilingual signs');
console.log(records.map(r=>r.join(', ')).join('\n'));
