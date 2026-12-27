// ARCADE_URL must be an isolated, disposable local service. Two private rooms,
// 32 independent authenticated WebSockets. Example: node tests/arcade/soak.cjs
const {Peer,delay,until,origin}=require('./network.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const now=()=>performance.now()
const count=16
let seed=91231
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}

// Simulate 50±10 ms each way. A lost 1400-byte segment incurs one extra
// retransmission RTT. Order is preserved by the single queue for each stream.
// TCP and WebSocket handshakes use normal loopback, not this impairment model.
function link(stats,stopped,fail){
 const queue=[]
 let deadline=0
 function flush(){
  if(stopped())return
  const t=now()
  while(queue.length&&queue[0].due<=t){
   const {sent,deliver}=queue.shift()
   stats.messages++
   stats.hist[Math.min(1000,Math.round(t-sent))]++
   try{deliver()}catch(e){fail(e);return}
  }
  if(queue.length)setTimeout(flush,Math.max(1,Math.ceil(queue[0].due-now())))
 }
 return (bytes,deliver)=>{
  let lost=false
  for(let i=0;i<bytes;i+=1400){
   stats.segments++
   if(random()<.02){lost=true;stats.lost++}
  }
  const sent=now()
  deadline=Math.max(deadline,sent+40+20*random()+(lost?100:0))
  queue.push({sent,due:deadline,deliver})
  if(queue.length===1)setTimeout(flush,Math.ceil(deadline-sent))
 }
}
function traffic(){return {segments:0,lost:0,messages:0,hist:new Uint32Array(1001)}}
function summary({segments,lost,messages,hist}){
 let n=0
 const p95=hist.findIndex(v=>(n+=v)>=messages*.95)
 return {segments,lost,messages,p95ms:p95}
}

class Room{
 constructor(game,peers){
  this.game=game
  this.peers=peers
  this.up=traffic();this.down=traffic()
  this.ids=new Set(peers.map(p=>p.id))
  this.results=new Map()
  this.signatures=new Map()
  this.errors=[]
  this.score={playMs:0,roundsStarted:0,dropouts:0,reconnects:0,stalls:0,
   staleFrames:0,missingSeats:0,duplicateSettlements:0,
   frames:0,sharedTicks:0,shortestStandingGap:null,headSlides:0,landings:0,
   waves:0,contacts:0,failedJumps:0,maxFrameGapMs:0}
  this.visited=new Set()
  this.peers.forEach((p,i)=>Object.assign(p,{index:i,distance:0,received:0}))
 }
 fail(e){
  if(!this.errors.length)console.error(this.game,e)
  if(this.errors.length<10)this.errors.push(e.message)
 }
 async connect(p){
  const code=await p.join(this.game,this.code||'',this.game==='hop'?2:0)
  this.code=code
  const ws=p.ws,receive=ws.listeners('message')[0]
  const dead=()=>this.stopped||ws!==p.ws||ws.readyState!==1
  const up=link(this.up,dead,e=>this.fail(e)),down=link(this.down,dead,e=>this.fail(e))
  p.sendNet=(op,data={})=>{
   if(dead())return
   const msg=JSON.stringify({op,...data})
   up(Buffer.byteLength(msg),()=>ws.send(msg))
  }
  p.lastFrame=now()
  ws.off('message',receive)
  ws.on('message',buf=>down(buf.length,()=>{
   const prev=p.snap
   receive(buf)
   const s=p.snap,t=now()
   p.received++
   this.score.frames++
   this.score.maxFrameGapMs=Math.max(this.score.maxFrameGapMs,Math.round(t-p.lastFrame))
   p.lastFrame=t
   if(s.tick<=prev.tick){this.score.staleFrames++;throw Error('Non-increasing tick '+s.tick)}
   if(!this.started)return
   if(s.players.length!==count||!s.players.every(row=>this.ids.has(row.id))){
    this.score.missingSeats++
    throw Error('Membership changed')
   }
   if(s.phase==='result'){
    assert(s.matchId&&s.result,'Missing settlement')
    const signature=JSON.stringify([s.result,s.players.map(row=>[row.id,row.score])])
    if(!p.settlementId)p.settlementId=s.matchId
    assert.equal(s.matchId,p.settlementId,'Settlement changed in same round')
    if(!this.results.has(s.matchId)){
     this.results.set(s.matchId,{signature,round:this.score.roundsStarted,firstTick:s.tick})
    }
    const observed=this.results.get(s.matchId)
    // Queued result frames can still arrive while the next round starts.
    // Retain the old round number until this client actually sees play.
    if(observed.round!==p.round){
     this.score.duplicateSettlements++
     throw Error('Reused settlement ID')
    }
    assert.equal(observed.signature,signature,'Players disagree on result')
    return
   }
   if(s.phase!=='play')return
   p.round=this.score.roundsStarted
   p.settlementId=null
   const me=s.players.find(row=>row.id===p.id)
   assert(Number.isFinite(me.x)&&Number.isFinite(me.y)&&Number.isFinite(me.z))
   assert(me.online&&!me.waiting,'Seat not active')
   if(this.game==='orbit'){
    if(prev.phase==='play'){
     const old=prev.players.find(row=>row.id===p.id)
     p.distance+=Math.hypot(me.x-old.x,me.z-old.z)
    }
    this.visited.add(Math.round(me.x/10)+','+Math.round(me.z/10))
   }else this.checkHop(p,prev,s,me)
  }))
 }
 checkHop(p,prev,s,me){
  if(prev.phase==='play'){
   const other=prev.players[p.index]
   // Join order is not guaranteed. Check our row by ID.
   const old=other.id===p.id?other:prev.players.find(row=>row.id===p.id)
   const diff=s.step-prev.step
   assert(diff===0||diff===1,'Unexpected hop progress')
   this.score.landings+=diff
   if(me.slide!=null&&old.slide==null)this.score.headSlides++
   if(me.contact&&!old.contact)this.score.contacts++
   if(me.pose==='down'&&old.pose!=='down')this.score.failedJumps++
  }
  // Only compare identical simulation ticks, accounting for different delays.
  const signature=JSON.stringify(s.players.map(t=>[t.id,t.x,t.y,t.z,t.air,t.score]))
  let ref=this.signatures.get(s.tick)
  if(!ref){
   ref={signature,seen:0}
   this.signatures.set(s.tick,ref)
   if(this.signatures.size>120)this.signatures.delete(this.signatures.keys().next().value)
   for(let i=0;i<count;i++){
    const a=s.players[i]
    if(a.air)continue
    for(let j=0;j<i;j++){
     const b=s.players[j]
     if(b.air)continue
     const d=Math.hypot(a.x-b.x,a.z-b.z)
     this.score.shortestStandingGap=Math.min(d,this.score.shortestStandingGap??Infinity)
     assert(d>1.11,'Standing overlap at '+s.tick)
    }
   }
  }
  assert.equal(signature,ref.signature,'Hop snapshot mismatch at tick '+s.tick)
  if(++ref.seen===count)this.score.sharedTicks++
 }
 async init(){
  await this.connect(this.peers[0])
  await Promise.all(this.peers.slice(1).map(p=>this.connect(p)))
  await until(()=>this.peers.every(p=>p.snap.players.length===count),15000)
 }
 async start(){
  const host=this.peers.find(p=>p.id===this.peers[0].snap.host)
  const others=this.peers.filter(p=>p!==host)
  others.forEach(p=>p.sendNet('ready'))
  await until(()=>host.snap.players.every(row=>row.ready||row.id===host.id),15000)
  this.score.roundsStarted++
  host.sendNet('start')
  await until(()=>this.peers.every(p=>p.snap.phase==='play'),15000)
  this.started=true
  this.startTime=now()
  this.last=this.startTime
  this.nextWave=0;this.roundWave=0
  for(const p of this.peers){p.release=0;p.press=0;p.round=this.score.roundsStarted}
 }
 async recover(p){
  if(p.recovering)return
  this.score.dropouts++
  p.recovering=true
  const since=now()
  for(;;){
   try{
    await this.connect(p)
    assert.equal(p.snap.players.length,count)
    this.score.reconnects++;p.recovering=false
    return
   }catch(e){
    if(now()-since>18000)throw e
    await delay(450)
   }
  }
 }
 async step(){
  const t=now()
  if(this.errors.length)throw Error(this.errors[0])
  for(const p of this.peers){
   if(t-p.lastFrame>4500&&p.ws.readyState===1){this.score.stalls++;p.ws.terminate()}
   if(p.ws.readyState!==1){await this.recover(p);this.last=now();return}
  }
  if(this.peers.every(p=>p.snap.phase==='result')){
   const id=this.peers[0].snap.matchId
   assert(this.peers.every(p=>p.settlementId===id),'Result ID mismatch')
   assert.equal(this.results.size,this.score.roundsStarted,'Missing or duplicate settlement')
   this.results.get(id).confirmed=count
   await this.start()
   return
  }
  if(this.peers.every(p=>p.snap.phase==='play')){
   this.score.playMs+=t-this.last
   if(this.game==='orbit'){
    this.peers.forEach((p,i)=>{
     const a=i*Math.PI/8+Math.floor((t-this.startTime)/2600)*Math.PI*(.28+.05*(i%6))
     p.sendNet('input',{x:Math.sin(a),z:Math.cos(a)})
    })
   }else{
    if(t>=this.nextWave){
     this.score.waves++;this.roundWave++
     // Mix near-simultaneous waves and arrivals on a newly occupied pad.
     const stagger=this.roundWave%4===0
     let end=t
     const lowest=Math.min(...this.peers.map(p=>p.snap.step))
     for(const p of this.peers){
      if(p.snap.step!==lowest)continue
      p.press=t+(stagger?(p.index?1000+60*p.index:0):0)
      p.release=p.press+50*(p.snap.center-1)
      end=Math.max(end,p.release)
     }
     this.nextWave=end+1450
    }
    for(const p of this.peers){
     if(p.press&&t>=p.press){p.sendNet('press');p.press=0}
     if(p.release&&t>=p.release){p.sendNet('release');p.release=0}
    }
   }
  }
  this.last=t
 }
 report(){
  return {game:this.game,players:count,...this.score,playMs:Math.floor(this.score.playMs),
   minReceived:Math.min(...this.peers.map(p=>p.received)),
   minTravelM:this.game==='orbit'?Math.floor(Math.min(...this.peers.map(p=>p.distance))):undefined,
   visitedGridCells:this.visited.size||undefined,
   uplink:summary(this.up),downlink:summary(this.down),
   settlements:[...this.results].map(([id,{round,firstTick,confirmed}])=>({id,round,firstTick,confirmed})),
   errors:this.errors}
 }
}

async function run(clients,seconds=1800,file='build/interiors/soak.json'){
 assert(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname),'Use a local disposable service')
 assert(Number.isFinite(seconds)&&seconds>0)
 fs.mkdirSync(path.dirname(file),{recursive:true})
 const rooms=[],meta={targetMs:seconds*1000,origin,simulatedRttMs:100,jitterMsPerDirection:10,segmentLoss:0.02,segmentBytes:1400,seed}
 function save(status){
  const data={...meta,updated:new Date().toISOString(),status,rooms:rooms.map(r=>r.report())}
  fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2))
  fs.renameSync(file+'.tmp',file)
 }
 try{
  if(!clients){
   clients=[]
   while(clients.length<2*count){
    meta.registered=clients.length;save('registering')
    const p=new Peer()
    try{await p.auth(clients.length+1);clients.push(p)}
    catch(e){
     if(!e.message.includes('429'))throw e
     console.log('Waiting for local auth rate limit',clients.length)
     await delay(61500)
    }
   }
  }
  assert.equal(new Set(clients.map(p=>p.id)).size,2*count)
  meta.registered=clients.length
  meta.packs=(await clients[0].request('/api/arcade/catalog')).games.filter(g=>['orbit','hop'].includes(g.id)).map(({id,hash,bytes,seconds})=>({id,hash,bytes,seconds}))
  rooms.push(new Room('hop',clients.slice(0,count)),new Room('orbit',clients.slice(count)))
  await Promise.all(rooms.map(r=>r.init()))
  await Promise.all(rooms.map(r=>r.start()))
  meta.started=new Date().toISOString()
  let checkpoint=0,keepAlive=now()+110000,log=0,next=now()
  while(rooms.some(r=>r.score.playMs<meta.targetMs||r.peers.some(p=>p.snap?.phase!=='play'))){
   await Promise.all(rooms.map(r=>r.step()))
   const t=now()
   if(t>=keepAlive){
    keepAlive=t+110000
    await Promise.all(clients.map(async p=>{
     const user=await p.request('/api/me')
     assert.equal(user.id,p.id)
     p.csrf=user.csrf
    }))
   }
   if(t>=checkpoint){save('running');checkpoint=t+10000}
   if(t>=log){
    console.log(new Date().toISOString(),rooms.map(r=>[r.game,Math.floor(r.score.playMs/1000),r.results.size,r.score.frames]))
    log=t+60000
   }
   next=Math.max(next+50,t)
   await delay(Math.max(1,next-now()))
  }
  for(const r of rooms){
   assert(!r.errors.length)
   assert(r.peers.every(p=>p.ws.readyState===1&&p.received>seconds*8),'Insufficient socket coverage')
   assert.equal(r.score.roundsStarted,r.results.size+1)
   assert([...r.results.values()].every(v=>v.confirmed===count))
   assert.equal(r.score.dropouts,r.score.reconnects)
   if(seconds>=10){
    if(r.game==='hop')assert(r.score.landings>=count&&r.score.sharedTicks>0)
    else assert(r.peers.every(p=>p.distance>0))
   }
  }
  save(rooms.some(r=>r.score.dropouts)?'recovered':'passed')
  console.log('Completed',file)
 }catch(e){
  meta.error=e.message;save('failed');throw e
 }finally{
  for(const r of rooms)r.stopped=true
  await Promise.allSettled(rooms.flatMap(r=>r.peers.filter(p=>p.ws?.readyState===1).map(async p=>{
   try{await p.leave()}finally{if(p.ws.readyState!==3)p.ws.terminate()}
  })))
 }
}
module.exports={run}
if(require.main===module)run(undefined,Number(process.argv[2]||1800),process.argv[3]).catch(e=>{console.error(e);process.exitCode=1})
