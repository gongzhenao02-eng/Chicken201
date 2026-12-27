// Loopback only. Two authenticated peers per track. The driver reads the
// server broadcast, then sends only directional inputs and jump presses.
const {Peer,origin,until}=require('./network.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
async function run(level){
 const a=new Peer(),b=new Peer(),rows=[],gates=[]
 let last=-1,falls=0,recoveries=0
 try{
  await a.auth(1);await b.auth(2)
  const code=await a.join('rush','',0,'private',level)
  await b.join('rush',code)
  b.send('ready');await until(()=>a.snap.players[1]?.ready)
  a.send('start');await until(()=>a.snap.phase==='play')
  function act(){
   const s=a.snap
   if(s.phase!=='play'||s.tick===last||s.level!==level)return
   last=s.tick
   const p=s.players.find(q=>q.id===s.uid)
   if(!p||rows.at(-1)?.players[0].finish)return
   rows.push(s)
   if(s.check!==gates.at(-1))gates.push(s.check)
   if((p.respawns||0)>falls){
    falls=p.respawns
    const flag=s.props.find(o=>o[0]==='road'+s.check)
    const anchor=s.check?flag.slice(2,5):[rows[0].players[0].x,rows[0].players[0].y,rows[0].players[0].z]
    if(p.node===s.check&&Math.hypot(p.x-anchor[0],p.y-anchor[1],p.z-anchor[2])<.03)recoveries++
   }
   if(p.finish)return
   const road=i=>s.props.find(o=>o[0]==='road'+i)
   const node=p.node,r=road(node),n=road(Math.min(40,node+1))
   const v=-(p.x-r[2])*Math.sin(r[8])-(p.z-r[4])*Math.cos(r[8])
   const offset=level===18?(Math.floor(node/3)%2===0?-.78:.78):0
   const ex=n[2]+offset*Math.cos(n[8])-p.x,ez=n[4]-offset*Math.sin(n[8])-p.z
   const error=ex*Math.cos(s.bearing)-ez*Math.sin(s.bearing)
   const x=Math.abs(error)<.51?0:Math.sign(error)
   const jump=v>(node===0?.35:-.15)&&v<2.74&&node<40
   a.send('input',{x,z:-1,run:true})
   if(p.ground&&(p.down||jump))a.send('jump')
  }
  a.ws.on('message',act)
  await until(()=>rows.at(-1)?.players[0].finish||a.snap.level!==level,107000)
  a.ws.off('message',act)
  const p=rows.at(-1).players[0]
  console.log(level+1,p.finish/20,'seconds',falls,'falls',recoveries,'flag returns',gates.join('/'))
  assert(p.finish>0)
  assert.equal(falls,recoveries)
  assert.deepEqual(gates,[0,5,10,15,20,25,30,35])
 }finally{
  fs.writeFileSync('build/rush-v86/live/route'+level+'.json',JSON.stringify(rows))
  await Promise.all([a,b].filter(p=>p.ws).map(p=>p.leave()))
 }
}
fs.mkdirSync('build/rush-v86/live',{recursive:true})
const args=process.argv.slice(2).map(Number)
Promise.allSettled((args.length?args:[15,16,17,18,19,20]).map(run)).then(res=>{
 for(const r of res)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
})
