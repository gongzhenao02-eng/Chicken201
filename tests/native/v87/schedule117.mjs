import assert from 'node:assert/strict';
globalThis.window={};
await import('../../../dku-online/src/native/community/schedule.js');
const d='2027-02-01', values=new Map();
const key='dku.hub.roomPlans.v1';
const plan=n=>[{room:'lib-'+n,day:d,start:705,end:775}];
values.set(key,plan(102));values.set(key+'.13',plan(203));
const item=(id,a,b)=>({id,title:'Entry '+id,starts_at:d+'T'+a+':00+08:00',ends_at:d+'T'+b+':00+08:00'});
const guest=[item(40,'09:00','11:00'),item(41,'10:20','10:25'),item(42,'10:25','10:55'),item(43,'11:00','11:30')];
values.set('dku.agenda15.guest',guest);
globalThis.localStorage={getItem:k=>JSON.stringify(values.get(k)??[])};
const target={},visits=[];
const opts={main:{querySelector:k=>k==='.calendar-app'?target:null},dayKey:()=>d,
  shifted:(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10),
  dayLabel:String,namedDay:String,timeLabel:String,esc:String,act:(op,id)=>'data-test="'+op+'/'+id+'"',
  getDate:()=>d,setDate(){},local:()=>[],tasks:()=>[],visit:(...args)=>visits.push(args)};
const app=window.createCampusSchedule(opts);
await app.refresh(false);
assert.deepEqual(app.rooms().map(o=>o.room),['lib-102']);
assert.equal(app.records().length,4);
assert.equal(new Set(app.records().map(o=>o.id)).size,4);
assert.match(target.innerHTML,/Entry 42 · 625–655 · Conflict/);
assert.doesNotMatch(target.innerHTML,/Entry 43 · 660–690 · Conflict/);
app.select('cal-item',app.records()[0].id);
assert.deepEqual(visits,[['journal',{date:d,guest:true}]]);
const remote={plans:[{...item(1,'23:10','23:30'),ends_at:'2027-02-02T00:00:00+08:00'}],
  events:[{...item(1,'23:20','23:55'),ends_at:'2027-02-02T00:10:00+08:00'}, {...item(2,'22:00','23:00'),cancelled:true}]};
let pending;
globalThis.fetch=async path=>({ok:true,json:async()=>path==='/api/me'?{id:13}:remote});
await app.refresh(true);
assert.deepEqual(app.rooms().map(o=>o.room),['lib-203']);
assert.equal(app.records().length,3);
assert.equal(new Set(app.records().map(o=>o.id)).size,3);
assert.equal(app.records()[2].end,10);
globalThis.fetch=()=>new Promise(resolve=>{pending=resolve});
const delayed=app.refresh(true);app.clear();
pending({ok:true,json:async()=>({id:13})});await delayed;
assert.deepEqual(app.records(),[]);assert.deepEqual(app.rooms(),[]);
console.log('PASS offline guest, signed rooms, unique IDs, adjacent/nested intervals, date jump, cancellation, midnight split and stale response.');
