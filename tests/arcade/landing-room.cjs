// Run against a fresh, disposable test DB. Respect the campus auth rate limit.
const {Peer,until,delay}=require('./network.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const players=Array.from({length:16},()=>new Peer()),host=players[0]
 try{
  for(let i=0;i<players.length;i++){
   if(i===4)await delay(61000)
   await players[i].auth(i+1)
  }
  const code=await host.join('hop','',2)
  await Promise.all(players.slice(1).map(async p=>{await p.join('hop',code);p.send('ready')}))
  await until(()=>host.snap.players.length===16&&host.snap.players.slice(1).every(p=>p.ready))
  host.send('start')
  await until(()=>players.every(p=>p.snap.phase==='play'))
  const coords=p=>p.snap.players.map(t=>[t.id,t.x,t.y,t.z])
  for(let step=1;step<=5;step++){
   const center=host.snap.center
   for(const p of players)p.send('press')
   await until(()=>host.snap.power>=center)
   for(const p of players)p.send('release')
   await until(()=>players.every(p=>p.snap.step===step&&!p.snap.players.some(t=>t.air)))
   const expected=coords(host)
   for(const p of players){
    assert.deepEqual(coords(p),expected)
    assert(!('scale' in p.snap))
   }
   let gap=Infinity
   for(const [id,x,y,z] of expected){
    assert.equal(y,0)
    for(const [oid,u,,v] of expected)if(id!==oid)gap=Math.min(gap,Math.hypot(x-u,z-v))
   }
   assert(gap>1.11)
   console.log('PASS WebSockets',players.length,'platform',step,'min separation',gap)
  }
 }finally{await Promise.all(players.filter(p=>p.ws?.readyState===1).map(p=>p.leave()))}
})().catch(e=>{console.error(e);process.exitCode=1})
