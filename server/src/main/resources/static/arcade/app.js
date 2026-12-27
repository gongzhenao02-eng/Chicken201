import {cover,subtitles} from './covers.js'
import {install,status,erase} from './storage.js'
import {sound,saveResult,stat} from './feedback.js'
document.addEventListener('click',e=>{if(e.target.closest('button'))sound('tap')})
import {mission,instruments} from './mission.js'
const $=id=>document.getElementById(id)
const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value}
function element(tag,content,action){
 const node=document.createElement(tag);node.textContent=content
 if(action)node.onclick=()=>attempt(action)
 return node
}
let account,games=[],selected,pending,abort,ws,stage,pack,snapshot,generation=0,recovery=0,toastTimer
let registering=false,lastPanel='',lastChat='',keys=new Set()
const input={x:0,z:0,run:false}
function message(value){
 const toast=$('toast');clearTimeout(toastTimer)
 ;(document.querySelector('dialog[open]')||document.body).append(toast)
 toast.hidden=false;toast.textContent=value
 toastTimer=setTimeout(()=>toast.hidden=true,3500)
}
async function attempt(fn){try{await fn()}catch(e){if(e.name!=='AbortError')message(e.message)}}
async function api(path,body){
 const form=body instanceof URLSearchParams
 const r=await fetch(path,{method:body?'POST':'GET',cache:'no-store',headers:body?{'X-CSRF-TOKEN':account.csrf,'Content-Type':form?'application/x-www-form-urlencoded':'application/json'}:{},body:form?body:JSON.stringify(body)})
 if(!r.ok)throw Error(({401:'请检查登录状态或账号密码',403:'没有权限，请重新登录',404:'房间已关闭',409:'房间已满、已锁定或资源需要更新',429:'请求过于频繁，请稍后再试'})[r.status]||'操作失败，请检查输入后重试')
 return r.status===204||path==='/login'?null:r.json()
}
async function identity(){
 account=await api('/api/me')
 text('identity',account.id?account.profile.nickname+' · 退出':'登录 / 注册')
}
$('identity').onclick=()=>attempt(async()=>{
 if(account?.id){await api('/logout',new URLSearchParams());await identity();await refresh();return}
 $('auth').showModal()
})
for(const e of document.querySelectorAll('.close'))e.onclick=()=>e.closest('dialog').close()
$('switch').onclick=()=>{
 registering=!registering;$('nick').hidden=!registering;$('nick').required=registering
 text('authTitle',registering?'创建校园账号':'登录校园账号')
 text('submit',registering?'注册并登录':'登录');text('switch',registering?'已有账号，返回登录':'注册新账号')
 $('login').password.placeholder=registering?'密码至少 10 个字符':'密码'
}
$('login').onsubmit=e=>{
 e.preventDefault()
 attempt(async()=>{
  const body=Object.fromEntries(new FormData(e.target))
  if(registering)await api('/api/register',body)
  await api('/login',new URLSearchParams({username:body.username,password:body.password}))
  await identity();$('auth').close();e.target.reset();await refresh()
  const fn=pending;pending=null;if(fn)await fn()
 })
}
function signed(fn){
 if(account?.id)return attempt(fn)
 pending=fn;$('auth').showModal()
}
function choose(g){
 selected=g;text('title',g.title);text('tip',g.tip)
 for(let [key,arr] of [['mode',g.modes],['level',g.levels]]){
  $(key).replaceChildren(...arr.map((s,i)=>new Option(s,i)))
  $(key).parentNode.hidden=arr.length===1
 }
 const race=g.id==='rush'
 $('create').classList.toggle('rushDialog',race)
 $('challengeSet').hidden=!race
 $('courseArt').hidden=!race
 $('courseArt').replaceChildren()
 $('level').onchange=null
 if(race){
  const gallery=$('courseArt'),quick=$('challengeSet')
  const filter=active=>{
   quick.setAttribute('aria-pressed',String(active))
   quick.textContent=active?'全部赛道 · '+g.levels.length:'立体赛道 · 6 关'
   Array.from(gallery.children).forEach((n,i)=>n.hidden=active&&i<15)
   gallery.scrollTop=0
  }
  quick.onclick=()=>{
   const active=quick.getAttribute('aria-pressed')!=='true'
   filter(active)
   $('level').value=active?'15':'0'
   mark()
  }
  const mark=()=>Array.from(gallery.children).forEach((n,i)=>n.setAttribute('aria-pressed',String(i===+$('level').value)))
  g.levels.forEach((name,i)=>{
   const option=element('button','',()=>{$('level').value=i;mark()})
   option.type='button'
   const art=document.createElement('img')
   art.alt='';art.src='rush-'+i+'.webp'
   option.append(art,element('span',name));gallery.append(option)
  })
  $('level').onchange=()=>{
   if(+$('level').value<15)filter(false)
   mark()
   gallery.children[+$('level').value]?.scrollIntoView({block:'nearest'})
  }
  filter(false);mark()
 }
 $('access').options.length=2
 if(account.role==='DEVELOPER')$('access').add(new Option('官方公开活动','event'))
 $('create').showModal()
}
function size(n){return (n/1024).toFixed(1)+' KiB'}
async function refresh(){
 const catalog=await api('/api/arcade/catalog');games=catalog.games
 const cards=await Promise.all(games.map(async g=>{
  const rec=await status(g)
  const card=element('article','');card.className='game';card.id='card-'+g.id
  const img=element('button','',()=>signed(()=>choose(g)));img.className='cover'
  img.innerHTML=cover(g.id);img.setAttribute('aria-label',g.title)
  img.append(element('span',g.min+'–16 人'))
  if(g.id==='rush')img.append(element('strong','主打'))
  const copy=element('div','');copy.className='copy'
  const play=element('button',rec?'开始游戏 →':'下载并玩 · '+size(g.bytes),()=>signed(()=>choose(g)))
  play.className='dark'
  const meta=element('div','');meta.className='sub'
  meta.append(element('span',g.online+' 人在线'))
  if(rec)meta.append(element('button','移除 '+size(rec.bytes),async()=>{await erase(g);await refresh();message('已移除 '+g.title)}))
  else meta.append(element('span','按需加载'))
  copy.append(element('h3',g.title),element('p',subtitles[g.id]),play,meta)
  const best=stat(account?.id,g.id)
  if(best){const tag=element('div',best.badge+'　·　'+best.rounds+' 局　/　最佳 '+best.best+' 分');tag.className='sub';copy.append(tag)}
  card.append(img,copy);return card
 }))
 $('games').replaceChildren(...cards)
 const rooms=catalog.rooms.map(r=>{
  const row=element('div','');row.className='row';const g=games.find(g=>g.id===r.game)
  row.append(element('b',g.title),element('span',(r.access==='event'?'官方活动 · ':'')+g.modes[r.mode]+' / '+g.levels[r.level]),element('span',r.count+' / '+r.max+' 人'),element('button',r.phase==='play'?'进行中 · 加入':'加入房间 →',()=>join(r.code)))
  return row
 })
 text('count',rooms.length)
 if(!rooms.length){let empty=element('p','暂时没有公开房间，选一款游戏来开第一局吧。');empty.className='empty';rooms.push(empty)}
 $('rooms').replaceChildren(...rooms)
}
function join(code){
 signed(async()=>{
  const room=await api('/api/arcade/rooms/'+encodeURIComponent(code))
  await enter(games.find(g=>g.id===room.game),{code})
 })
}
$('settings').onsubmit=e=>{
 e.preventDefault();$('create').close()
 attempt(()=>enter(selected,{game:selected.id,mode:+$('mode').value,level:+$('level').value,access:$('access').value}))
}
$('refresh').onclick=()=>attempt(refresh)
$('invite').onsubmit=e=>{e.preventDefault();join($('code').value.trim().toLowerCase())}
$('cancel').onclick=()=>abort?.abort()
$('progress').oncancel=()=>abort?.abort()
async function enter(g,opts){
 const epoch=++generation
 abort=new AbortController();$('progress').showModal()
 try{
  const [content,{Stage}]=await Promise.all([install(g,abort.signal),import('./scene.js')])
  abort.signal.throwIfAborted()
  stage??=new Stage($('world'),$('tags'));pack=content
  await stage.loadPresets(abort.signal)
  if(epoch!==generation||abort.signal.aborted)return
  await connect(epoch,{...opts,hash:g.hash})
 }finally{$('progress').close()}
}
async function connect(epoch,opts){
 const a=await api('/api/arcade/ticket',opts)
 if(epoch!==generation)return
 const socket=ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/arcade/ws')
 let last=Date.now()
 socket.onopen=()=>socket.send(JSON.stringify({ticket:a.ticket}))
 const watch=setInterval(()=>{if(Date.now()-last>5500)socket.close()},1200)
 socket.onmessage=e=>{
  if(epoch!==generation||socket!==ws)return
  last=Date.now();recovery=0
  const state=JSON.parse(e.data)
  const effect=state.players.find(p=>p.id===state.uid)?.fx
  if(effect&&effect!==snapshot?.players.find(p=>p.id===state.uid)?.fx)sound('hit')
  if(state.console?.ready&&!snapshot?.console?.ready)sound('tap')
  snapshot=state;$('home').hidden=true;$('play').hidden=false
  update(state)
 }
 socket.onclose=()=>{
  clearInterval(watch)
  if(socket===ws)holder=null
  if(epoch!==generation)return
  if(!recovery)recovery=Date.now()
  text('notice','连接中断，正在重连…')
  const retry=async()=>{
   if(epoch!==generation)return
   if(Date.now()-recovery>28500){exit();message('重连超时，请重新加入');return}
   try{await connect(epoch,{code:a.code,hash:opts.hash})}catch{setTimeout(retry,1300)}
  }
  setTimeout(retry,650)
 }
}
function send(op,data={}){
 if(op==='jump'||op==='release')sound('jump')
 if(ws?.readyState===1)ws.send(JSON.stringify({op,...data}))
}
function exit(){
 grip=null;holder=null;generation++;recovery=0;send('leave');ws?.close();ws=null;keys.clear();controls();stage?.clear()
 lastPanel=lastChat='';pack=snapshot=null;$('play').hidden=true;$('home').hidden=false
 history.replaceState({},'',location.pathname);attempt(refresh)
}
$('leave').onclick=$('change').onclick=exit
$('quality').onclick=()=>{stage.quality(!stage.low);text('quality',stage.low?'流畅':'精细')}
$('share').onclick=()=>attempt(async()=>{
 await navigator.clipboard.writeText(location.origin+location.pathname+'?room='+snapshot.code);message('已复制邀请链接')
})
$('ready').onclick=()=>send(snapshot.host===snapshot.uid?'start':'ready')
$('chat').onsubmit=e=>{e.preventDefault();send('say',{text:$('line').value});$('line').value=''}
function update(s){
 const me=s.players.find(a=>a.id===s.uid),host=s.uid===s.host
 const lobby=['result','lobby'].includes(s.phase),waiting=me.waiting,meeting=s.phase==='meeting'&&!me.out&&!waiting
 $('lobby').hidden=!(lobby||waiting);$('meeting').hidden=!meeting
 const racing=s.game==='rush'&&!lobby&&!waiting
 $('play').classList.toggle('race',s.game==='rush')
 $('play').classList.toggle('raceLobby',s.game==='rush'&&!racing)
 $('play').classList.toggle('settled',s.game==='rush'&&s.phase==='result')
 const meter=$('raceProgress')
 meter.hidden=!racing||s.level===5||me.out
 if(!meter.hidden){
  const part=me.finish?1:Math.max(0,Math.min(1,(2+(me.meters??-me.z))/(s.span+1)))
  meter.firstElementChild.style.width=part*100+'%'
  meter.lastElementChild.textContent=me.finish?'已冲线':Math.floor(part*100)+'% · 检查点 '+(s.check/5)+' / '+s.gates+(s.loops!=null?' · 环 '+s.loops+'/'+(s.level===10?16:2):'')
 }
 text('stage',racing?pack.scenes[s.level].name+'　·　'+(s.express?(s.express>0?'高路 →':'← 高路'):s.players.length+' 人'):pack.title+'　/　'+pack.scenes[s.level].name+'　·　'+s.players.length+' 人')
 text('clock',lobby?pack.modes[s.mode]:s.left<0?'∞':Math.floor(s.left/60)+':'+String(s.left%60).padStart(2,'0'))
 text('tutorial',pack.tip)
 text('notice',s.notice||(me.practice?'练习中 · 下一轮计分':me.out?'本轮已出局，等待下一轮':s.phase==='play'&&s.turn?'轮到 '+s.players.find(a=>a.id===s.turn)?.name:''))
 $('viewMode').hidden=s.game!=='orbit'||lobby||meeting||waiting
 text('viewMode',stage?.overhead?'俯视 V':'第三人称 V')
 instruments(s,me,pack)
 let score=''
  if(!lobby&&!waiting){
  if(s.game==='orbit'){
   score=me.out?'已出局':meeting?'':mission(pack,s,me)
  }else{
   score=(s.game==='rush'?'第 '+s.round+' / 3 轮 · ':'')+me.score+' 分'
   if(s.game==='hop')score=me.score+' 分   ·   '+s.step+' 跳'+(me.streak?'   /   连中 '+me.streak:'')
   if(s.game==='move'||s.game==='rush'&&s.mode===2)score+=' · 第 '+(me.team+1)+' 队'
   if(s.game==='move')score+='\n已送达 '+s.deliveries+' / 5'
   if(!racing&&s.players.length>1)score+='\n'+[...s.players].sort((a,b)=>b.score-a.score).slice(0,5).map(p=>p.name+'  '+p.score+(p.finish?' ✓':'')).join('\n')
  }
 }
 text('score',score)
 const key=JSON.stringify([s.phase,s.host,s.voted,s.players.map(a=>[a.id,a.ready,a.online,a.out,a.waiting,a.score])])
 if(lobby||waiting){
  text('roomCode','房间 '+s.code+'　/　'+s.min+'–'+s.max+' 人')
  text('headline',s.phase==='result'?s.result:waiting?'本局已开始 · 等待下一局':s.game==='rush'?pack.scenes[s.level].name+'　准备出发':'准备出发')
  $('ready').hidden=waiting&&!lobby&&!host
  text('ready',host?s.phase==='result'?'再来一局':'开始游戏':me.ready?'取消准备':'准备')
  if(key!==lastPanel){
   const seats=s.game==='rush'&&s.phase==='result'?[...s.players].sort((a,b)=>b.score-a.score):s.players
   $('seats').replaceChildren(...seats.map(p=>element('div',(p.id===s.host?'★ ':'')+p.name+' · '+(!p.online?'离线':s.phase==='result'?(p.bad?'潜伏者 ':p.score+' 分 ')+(p.ready?'✓':''):p.waiting?'等待':p.ready||p.id===s.host?'已准备':'未准备'))))
   if(s.phase==='result')saveResult(s,me)
  }
 }
 if(meeting){
  if(key!==lastPanel){
   $('votes').replaceChildren(...[...s.players.filter(a=>!a.out&&!a.waiting),{id:0,name:'弃票'}].map(a=>{
    const node=element('button',a.name+(a.online===false?' · 离线':''),()=>send('vote',{id:a.id}));node.disabled=s.voted;return node
   }))
  }
  const lines=s.chat.join('\n')
  if(lines!==lastChat){lastChat=lines;text('messages',lines);$('messages').scrollTop=$('messages').scrollHeight}
 }
 lastPanel=key
}
let holder=null
function hold(id){
 if(holder!==null||pack?.id!=='hop'||snapshot?.phase!=='play'||snapshot.turn&&snapshot.turn!==snapshot.uid)return false
 holder=id;send('press');return true
}
function endHold(id,op='release'){
 if(holder!==null&&holder===id){holder=null;send(op)}
}
let grip=null,moveYaw=0
$('viewMode').onclick=()=>{
 if(!stage)return
 stage.overhead=!stage.overhead;stage.chase.reset();moveYaw=0;controls()
 text('viewMode',stage.overhead?'俯视 V':'第三人称 V')
}
const op={KeyR:'report',KeyE:'use',KeyQ:'sabotage',KeyM:'meeting',KeyF:'dive'}
function toggleMap(){
 const grid=$('deckGrid')
 if($('stationMap').hidden)return
 const open=$('stationMap').classList.toggle('large')
 grid.setAttribute('aria-expanded',String(open))
 text('mapKey',open?'● 自己　✓ 已完成　! 故障　·　Ｇ 收起':'舱图　·　点击放大 Ｇ')
}
$('deckGrid').onclick=toggleMap
$('contextAction').onclick=()=>send($('contextAction').dataset.op)
$('terminal').onclick=()=>send('use')
function controls(){
 const x=+keys.has('KeyD')-keys.has('KeyA'),z=+keys.has('KeyS')-keys.has('KeyW')
 if(!input.x&&!input.z||grip!==null)moveYaw=stage?.chase.yaw||0
 if(stage?.overhead||pack?.id!=='orbit')moveYaw=0
 input.x=x*Math.cos(moveYaw)+z*Math.sin(moveYaw)
 input.z=z*Math.cos(moveYaw)-x*Math.sin(moveYaw)
 input.run=keys.has('ShiftLeft')||keys.has('ShiftRight')
}
addEventListener('keydown',e=>{
 if(snapshot?.phase!=='play'||e.repeat)return
 if(e.code==='KeyV'&&!$('viewMode').hidden)$('viewMode').click()
 if(e.code==='KeyG'||e.code==='Escape'&&$('stationMap').classList.contains('large'))toggleMap()
 else if(e.code==='Escape'&&snapshot.console)send('cancel')
 if(e.code==='Escape')endHold(holder,'cancel')
 if(e.code==='Space'){e.preventDefault();pack.id==='hop'?hold('key'):send('jump')}
 if(op[e.code])send(op[e.code])
 keys.add(e.code);controls()
})
addEventListener('keyup',e=>{keys.delete(e.code);controls();if(e.code==='Space')endHold('key')})
addEventListener('blur',()=>{keys.clear();controls();endHold(holder,'cancel')})
$('world').oncontextmenu=e=>e.preventDefault()
$('world').onpointerdown=e=>{
 if(snapshot?.phase!=='play')return
 if(!stage.overhead&&pack.id==='orbit')grip=e.pointerId
 else if(e.button!==0||!hold(e.pointerId))return
 $('world').setPointerCapture(e.pointerId)
}
$('world').onpointermove=e=>{
 if(grip===e.pointerId&&stage){stage.chase.drag(e.movementX,e.movementY);controls()}
}
function lift(e,op){
 if(e.pointerId===grip)grip=null
 endHold(e.pointerId,op)
}
$('world').onpointerup=e=>lift(e,'release')
$('world').onpointercancel=$('world').onlostpointercapture=e=>lift(e,'cancel')
$('world').onwheel=e=>{if(stage)stage.zoom=Math.min(1.52,Math.max(.61,(stage.zoom||1)+Math.sign(e.deltaY)*.09))}
setInterval(()=>{if(snapshot?.phase==='play')send('input',input)},50)
// WebSocket frames do not refresh the servlet session's last HTTP access.
setInterval(async()=>{
 const epoch=generation
 if(!snapshot||ws?.readyState!==1)return
 try{
  const user=await api('/api/me')
  if(epoch!==generation)return
  if(user.id!==snapshot.uid){exit();await identity();message('校园账号已变更，请重新登录');return}
  account=user
 }catch{/* Connection watchdog handles temporary transport outages. */}
},60000)
setInterval(()=>{if(!snapshot&&!document.querySelector('dialog[open]'))attempt(refresh)},12000)
let previous=0
function frame(t){
 if(snapshot&&pack){
  try{stage.draw(pack,snapshot,Math.min(.1,(t-previous)/1000),t/1000,input)}
  catch(e){console.error(e);exit();message('场景加载异常，请刷新重试')}
 }
 previous=t;requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
attempt(async()=>{
 await identity();await refresh()
 const code=new URLSearchParams(location.search).get('room')
 if(code)join(code)
})
