// Short non-musical clicks, fabric swishes and impacts; no audio assets to install.
let audio
export function sound(kind){
 try{
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  const length=kind==='jump'?.19:kind==='hit'?.16:.054
  const data=audio.createBuffer(1,Math.floor(length*22050),22050),ch=data.getChannelData(0)
  let x=0
  for(let i=0;i<ch.length;i++){
   const t=i/22050,k=t/length
   x=x*.72+(Math.random()-.5)*.28
   ch[i]=(kind==='jump'?x*Math.sin(Math.PI*k)*.42:(x+.19*Math.sin(t*(kind==='hit'?796:2310)))*Math.exp(-7*k))
  }
  const player=audio.createBufferSource()
  player.buffer=data;player.connect(audio.destination);player.start()
 }catch{/* Browsers may disable sound until a user gesture. */}
}
export function saveResult(state,me){
 if(!state.matchId||me.waiting||me.practice)return
 const key='dku-arcade.stats.'+state.uid+'.'+state.game
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}')
  if(data.last===state.matchId)return
  data.last=state.matchId;data.rounds=(data.rounds||0)+1
  data.best=Math.max(data.best||0,me.score)
  data.badge=data.rounds>=10?'常驻选手':data.rounds>=3?'三局热身':'首次完赛'
  localStorage.setItem(key,JSON.stringify(data))
 }catch{}
}
export function stat(uid,id){
 try{return JSON.parse(localStorage.getItem('dku-arcade.stats.'+uid+'.'+id)||'null')}catch{return null}
}
