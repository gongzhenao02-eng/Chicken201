// Disposable local Spring database only. NODE_PATH can provide ws or Playwright.
const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto')
let WS
try{WS=require('ws')}catch{WS=require(require.resolve('playwright-core').replace('index.js','lib/utilsBundle.js')).ws}
const origin=process.env.ARCADE_URL||'http://127.0.0.1:8126'
const delay=t=>new Promise(r=>setTimeout(r,t))
async function until(fn,timeout=6000){
 const end=Date.now()+timeout
 while(!fn()){if(Date.now()>end)throw Error('Timed out '+fn);await delay(40)}
}
class Peer{
 async request(path,body,status){
  let form=body instanceof URLSearchParams
  const r=await fetch(origin+path,{signal:AbortSignal.timeout(10000),method:body?'POST':'GET',headers:{cookie:this.cookie||'','X-CSRF-TOKEN':this.csrf||'','Content-Type':form?'application/x-www-form-urlencoded':'application/json'},body:form?body:JSON.stringify(body)})
  this.cookie=r.headers.get('set-cookie')?.split(';')[0]||this.cookie
  if(status){assert.equal(r.status,status);return}
  let data=await r.text()
  if(!r.ok)throw Error(path+' '+r.status+' '+data.slice(0,100))
  return data?JSON.parse(data):null
 }
 async auth(i){
  const a={username:'game_'+randomUUID().slice(0,12),nickname:'Rider '+i,password:randomUUID()}
  this.csrf=(await this.request('/api/me')).csrf
  await this.request('/api/register',a)
  await this.request('/login',new URLSearchParams(a))
  let me=await this.request('/api/me');this.csrf=me.csrf;this.id=me.id;return a
 }
 async join(game,code='',mode=0,access='private',level=0){
  let g=(await this.request('/api/arcade/catalog')).games.find(g=>g.id===game)
  const a=await this.request('/api/arcade/ticket',{code,game,mode,access,level,hash:g.hash})
  this.snap=null;this.frames=0
  const ws=this.ws=new WS(origin.replace('http','ws')+'/api/arcade/ws',{origin})
  ws.on('open',()=>ws.send(JSON.stringify({ticket:a.ticket})))
  ws.on('message',b=>{this.snap=JSON.parse(b);this.frames++})
  ws.on('error',e=>{console.error(e.message)})
  await until(()=>this.snap)
  return a.code
 }
 send(op,extra={}){if(this.ws.readyState===1)this.ws.send(JSON.stringify({op,...extra}))}
 async leave(){this.send('leave');await until(()=>this.ws.readyState===3)}
}
async function run(){
 const count=Number(process.env.PLAYERS||16),time=Number(process.env.SECONDS||10)
 let players=Array.from({length:count},()=>new Peer())
 const host=players[0]
 host.csrf=(await host.request('/api/me')).csrf
 await host.request('/api/arcade/ticket',{},401)
 for(let i=0;i<count;i++){
  // Existing campus login and registration share a 30 requests/minute limit.
  if(i&&i%14===0)await delay(61000)
  await players[i].auth(i)
 }
 const code=await host.join('rush')
 assert(!(await host.request('/api/arcade/catalog')).rooms.some(r=>r.code===code))
 await Promise.all(players.slice(1).map(async p=>{await p.join('rush',code);p.send('ready')}))
 await until(()=>host.snap.players.length===count&&host.snap.players.slice(1).every(p=>p.ready))
 host.send('start')
 await until(()=>players.every(p=>p.snap.phase==='play'))
 console.log('Match started',count,code)
 let t=Date.now(),i=0,runs=0,last='play',check=t+60000
 while(Date.now()-t<time*1000){
  if(Date.now()>=check){
   await Promise.all(players.map(async p=>{const user=await p.request('/api/me');assert.equal(user.id,p.id);p.csrf=user.csrf}))
   check=Date.now()+60000
  }
  const s=host.snap
  if(last!==s.phase){
   if(s.phase==='result'){runs++;players.slice(1).forEach(p=>p.send('ready'))}
   last=s.phase
  }
  if(s.phase==='result'&&s.players.slice(1).every(p=>p.ready))host.send('start')
  for(let p of players){
   assert.equal(p.ws.readyState,1)
   if(Math.random()>.02)p.send('input',{x:Math.sin(i/12+p.id)*.17,z:-1,run:true})
   if(i%17===0)p.send('jump')
  }
  if(++i%600===0)console.log('seconds',Math.round((Date.now()-t)/1000),'settlements',runs,players.map(p=>p.frames))
  await delay(50)
 }
 assert(players.every(p=>p.frames>time*8))
 console.log('PASS',count,'peers',time,'seconds',runs,'settlements',players.map(p=>p.frames))
 const second=players[1];second.ws.terminate();await delay(300)
 await second.join('rush',code)
 assert.equal(second.snap.players.length,count)
 await host.leave()
 await until(()=>second.snap.host!==host.id)
 await Promise.all(players.slice(1).map(p=>p.leave()))
 console.log('PASS reconnect, host transfer')
}
if(require.main===module)run().catch(e=>{console.error(e);process.exit(1)})
module.exports={Peer,until,delay,origin}
