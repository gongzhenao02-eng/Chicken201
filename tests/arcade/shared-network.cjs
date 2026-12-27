// Disposable Arcade test service. Verify a shared landing over two independent WebSockets.
const {Peer,until}=require('./network.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const a=new Peer(),b=new Peer(),peers=[a,b]
 try{
  await a.auth(1);await b.auth(2)
  const room=await a.join('hop','',2)
  await b.join('hop',room)
  b.send('ready')
  await until(()=>a.snap.players[1]?.ready)
  a.send('start')
  await until(()=>peers.every(p=>p.snap.phase==='play'))
  for(const p of peers){
   p.send('press')
   await until(()=>p.snap.power>=p.snap.center)
   p.send('release')
   if(p===b)await until(()=>peers.every(s=>s.snap.players.some(t=>t.id===p.id&&t.slide!=null)))
   await until(()=>p.snap.step===1)
  }
  await until(()=>peers.every(p=>p.snap.players.every(t=>t.score>0&&!t.air)))
  const coords=p=>p.snap.players.map(t=>[t.x,t.y,t.z])
  assert.deepEqual(coords(a),coords(b))
  const [p,q]=a.snap.players
  assert(Math.hypot(p.x-q.x,p.z-q.z)>.84)
  console.log('PASS shared head contact and separate landing over sockets',coords(a))
 }finally{await Promise.all(peers.filter(p=>p.ws?.readyState===1).map(p=>p.leave()))}
})().catch(e=>{console.error(e);process.exitCode=1})
