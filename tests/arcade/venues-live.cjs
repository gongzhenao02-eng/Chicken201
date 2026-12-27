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
    if(s.check&&p.z===-s.check*6&&p.y===0)recoveries++
   }
   if(p.finish)return
   const d=-p.z,i=Math.max(1,Math.min(39,Math.floor(d/6)+1)),k=i%5
   const obj=id=>s.props.find(o=>o[0]===id)
   const gate=k%2?i+1:i,deck=obj('d'+i),low=obj('azure'+i)
   let target=0,jump=false
   if(low)target=low[2]
   else if(!k){
    target=p.x
    if(obj('azure'+(i+1))&&level!==12)target=obj('azure'+(i+1))[2]
    if(d%30>27&&obj('loop'+(i+2)))target=obj('loop'+(i+2))[2]
    if(d%30>27&&obj('gear'+(i+1)))target=obj('gear'+(i+1))[2]
   }else if(level===9){
    const stage=Math.floor(i/10)
    target=(i%2===0?1:-1)*(1.91+.28*stage)*Math.sin((s.courseTick+9)*(.057+.006*stage)+i*.29)
    jump=d%6<2.51&&(k!==1||d%6>.46)
   }else if(level===10)target=obj('loop'+gate)[2]
   else if(level===11)target=obj('wall'+gate+'_1')[2]+obj('wall'+gate+'_-1')[2]
   else if(level===12)target=deck[2]+Math.sign(obj('wind'+i)[8])*.88
   else if(level===13){
    let best=Infinity
    for(let j=0;j<3;j++){
     const x=(j-1)*3.2,delta=Math.abs(p.x-x)
     const safe=obj('live'+i+'_'+j)||(obj('warn'+i+'_'+j)&&6*i-d<2.4&&delta<1.56)
     if(safe&&delta<best){target=x;best=delta}
    }
    jump=d>0&&Math.abs(target-p.x)>1.2
   }else{
    target=deck[2]
    jump=!!obj('gear'+i)&&d%6<2.54&&(k!==1||d%6>.48)
   }
   const x=Math.abs(target-p.x)>.37?Math.sign(target-p.x):0
   a.send('input',{x,z:-1,run:true})
   if(p.ground&&(p.down||jump||s.props.some(h=>h[1]==='bar'&&p.z-h[4]>2&&p.z-h[4]<3.75&&Math.abs(h[2]-p.x)<3.1)))a.send('jump')
  }
  a.ws.on('message',act)
  await until(()=>rows.at(-1)?.players[0].finish||a.snap.level!==level,107000)
  a.ws.off('message',act)
  const p=rows.at(-1).players[0]
  console.log(level+1,p.finish/20,'seconds',falls,'falls',recoveries,'flag returns',gates.join('/'))
  assert(p.finish>0)
  assert.deepEqual(gates,[0,5,10,15,20,25,30,35])
 }finally{
  fs.writeFileSync('build/rush-v85/live/route'+level+'.json',JSON.stringify(rows))
  await Promise.all([a,b].filter(p=>p.ws).map(p=>p.leave()))
 }
}
fs.mkdirSync('build/rush-v85/live',{recursive:true})
const args=process.argv.slice(2).map(Number)
Promise.allSettled((args.length?args:[9,10,11,12,13,14]).map(run)).then(res=>{
 for(const r of res)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
})
