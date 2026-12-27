// Owner isolation and boot-time NPC clock regression. Test the true source.
import assert from 'node:assert/strict';
import {createRoutines} from '../../../dku-online/src/native/npc-director/src/routines.mjs';

const prefix='dku.npc.life.v1.';
const rows=[{n:{id:'guide-library'},stops:[],newPatrol:()=>({sample:()=>({position:[0,0,0]})})}];
function fixture() {
  const s={pendingSites:true,data:{meterScale:3,scenes:{campus:{}}}};
  const data=new Map();
  for(const owner of ['guest','test'])data.set(prefix+owner,JSON.stringify({
    version:1,minutes:owner==='guest'?862:917,people:{'guide-library':{visits:7,preference:'quiet'}},locations:{}
  }));
  const read=owner=>JSON.parse(data.get(prefix+owner));
  const storage={
    getItem:k=>s.pendingSites?null:data.get(k),
    setItem:(k,v)=>{assert.equal(s.pendingSites,false);data.set(k,v);}
  };
  const life=createRoutines(s,storage,()=>[0,0],()=>false);
  life.restore('guest',rows);
  return {s,life,read};
}
{
  const {s,life,read}=fixture();
  life.advanceTo('08:01');life.advanceTo('08:05');life.advanceTo('25:00');life.save(rows);
  assert.equal(life.clock(),'08:05');
  assert.equal(read('guest').minutes,862);
  s.pendingSites=false;
  life.restore('guest',rows);
  assert.equal(life.clock(),'08:05');
  life.save(rows);
  assert.equal(read('guest').minutes,485);
  assert.deepEqual(read('guest').people['guide-library'],{visits:7,preference:'quiet'});
  life.advanceTo('09:52');life.save(rows);life.restore('guest',rows);
  assert.equal(life.clock(),'09:52');
}
{
  const {s,life,read}=fixture();
  life.advanceTo('00:00');
  s.pendingSites=false;
  life.restore('guest',rows);
  assert.equal(life.clock(),'00:00');life.save(rows);
  assert.equal(read('guest').minutes,0);
}
{
  const {s,life,read}=fixture();
  life.advanceTo('16:30');
  life.restore('test',rows);
  s.pendingSites=false;
  life.restore('test',rows);life.save(rows);
  assert.equal(read('test').minutes,917);
  life.restore('guest',rows);
  assert.equal(life.clock(),'14:22');
}
{
  const {s,life}=fixture();
  life.save(rows);
  s.pendingSites=false;
  life.restore('guest',rows);
  assert.equal(life.clock(),'14:22');
}
{
  const {s,life}=fixture();
  life.advanceTo('08:00'); // An explicit choice that equals the temporary default.
  life.restore('guest',rows);
  s.pendingSites=false;
  life.restore('guest',rows);
  assert.equal(life.clock(),'08:00');
}
console.log('PASS pending NPC time, midnight, owner switch, normal restore and retained conversation history');
