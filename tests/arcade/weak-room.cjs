// Local WebSocket harness. Delay both directions, preserve TCP ordering and
// represent a lost segment by withholding its delivery for a retransmission RTT.
const {Peer,until,delay}=require('./network.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
let seed=41981,stats
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function pipe(){
 let deadline=0
 const queue=[]
 function deliver(){
  const now=performance.now()
  while(queue.length&&queue[0].due<=now){
   const {sample,time,fn}=queue.shift()
   sample.delays?.push(now-time)
   fn()
  }
  if(queue.length)setTimeout(deliver,Math.max(1,Math.ceil(queue[0].due-now)))
 }
 return (bytes,fn)=>{
  const now=performance.now(),sample=stats
  let wait=40+20*random(),retry=false
  for(let i=0;i<bytes;i+=1400){
   sample.segments++
   if(random()<.02){sample.lost++;retry=true}
  }
  deadline=Math.max(deadline,now+wait+(retry?100:0))
  queue.push({due:deadline,time:now,sample,fn})
  if(queue.length===1)setTimeout(deliver,Math.ceil(deadline-now))
 }
}
class Client extends Peer{
 async connect(game,code){
  this.up=pipe()
  const room=await super.join(game,code,game==='hop'?2:0)
  const run=stats,sampleDone=()=>run.finished
  const stream=pipe(),socket=this.ws,receive=socket.listeners('message')[0]
  socket.off('message',receive)
  socket.on('message',buf=>stream(buf.length,()=>{
   if(this.ws!==socket||sampleDone())return
   const prev=this.snap
   receive(buf)
   if(this.snap.phase!=='play')return
   if(prev?.phase==='play')assert(this.snap.tick>=prev.tick,'out of order '+prev.tick+' -> '+this.snap.tick)
   assert.equal(this.snap.players.length,16)
   const me=this.snap.players.find(p=>p.id===this.id)
   assert(Number.isFinite(me.x)&&Number.isFinite(me.z))
   if(game==='orbit'&&prev?.phase==='play'){
    const b=prev.players.find(p=>p.id===this.id)
    if(Math.hypot(b.x-me.x,b.z-me.z)>.001)this.moved=true
   }
  }))
  return room
 }
 send(op,extra={}){
  this.up(JSON.stringify({op,...extra}).length,()=>super.send(op,extra))
 }
}
const team=Array.from({length:16},()=>new Client()),host=team[0],results=[]
async function test(game){
 stats={game,players:16,segments:0,lost:0,delays:[]}
 const code=await host.connect(game)
 await Promise.all(team.slice(1).map(async p=>{await p.connect(game,code);p.send('ready')}))
 await until(()=>host.snap.players.length===16&&host.snap.players.slice(1).every(p=>p.ready))
 host.send('start')
 await until(()=>team.every(p=>p.snap.phase==='play'))
 const start=Date.now()
 if(game==='hop'){
  stats.landings=0;stats.retries=0;stats.minGap=Infinity
  for(let i=1;i<=7;i++){
   for(let attempt=0;attempt<4;attempt++){
    const jumpers=team.filter(p=>p.snap.step<i)
    if(!jumpers.length)break
    if(attempt)stats.retries+=jumpers.length
    for(const p of jumpers)p.send('press')
    await delay((jumpers[0].snap.center-1)*50)
    for(const p of jumpers)p.send('release')
    await delay(1700)
   }
   await until(()=>team.every(p=>p.snap.step===i&&p.snap.players.every(t=>!t.air)))
   const coords=p=>p.snap.players.map(t=>[t.id,t.x,t.y,t.z])
   for(const p of team)assert.deepEqual(coords(p),coords(host))
   for(const a of host.snap.players)for(const b of host.snap.players)if(a!==b)
    stats.minGap=Math.min(stats.minGap,Math.hypot(a.x-b.x,a.z-b.z))
   assert(stats.minGap>1.11)
   stats.landings+=16
   console.log(game,i,stats.landings)
  }
 }else{
  for(let i=0;i<600;i++){
   team.forEach((p,k)=>{
    const a=k*Math.PI/8+Math.floor(i/38)*Math.PI*.52
    p.send('input',{x:Math.sin(a),z:Math.cos(a)})
   })
   await delay(50)
  }
  assert(team.every(p=>p.moved))
 }
 stats.ms=Date.now()-start
 stats.minFrames=Math.min(...team.map(p=>p.frames))
 assert(team.every(p=>p.ws.readyState===1&&p.snap.phase==='play'))
 stats.finished=true
 stats.delays.sort((a,b)=>a-b)
 stats.p95OneWay=Math.round(stats.delays[Math.floor(stats.delays.length*.95)])
 delete stats.delays
 results.push({...stats})
 console.log(stats)
}
;(async()=>{
 for(let i=0;i<16;i++){
  try{await team[i].auth(i+1)}
  catch(e){
   if(!e.message.includes('429'))throw e
   console.log('Waiting for registration window',i)
   await delay(62000)
   await team[i].auth(i+1)
  }
 }
 for(const game of ['hop','orbit']){
  try{await test(game)}finally{
   stats.finished=true
   await Promise.all(team.filter(p=>p.ws?.readyState===1).map(p=>p.leave()))
   await delay(320)
  }
 }
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(results,null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
