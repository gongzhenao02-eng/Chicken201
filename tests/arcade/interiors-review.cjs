// Run after all film and validation scripts. Self-contained relative links,
// no network requests. Build/interiors contains QA assets, never part of packs.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict')
const path=require('node:path'),crypto=require('node:crypto')
const root=process.env.ARCADE_REVIEW_ROOT||'build/interiors'
const read=file=>fs.readFileSync(path.join(root,file))
const data=file=>JSON.parse(read(file))
const num=n=>n.toLocaleString('en-US')
const tidal=process.argv.includes('--tidal')
const shipyard=tidal||process.argv.includes('--shipyard')
const network=tidal?'network.json':shipyard?'network-final.json':'soak.json'
const soak=data(network),feet=data('skin-check.json'),orbit=data('orbit/sole.json')
const [hop,ship]=['hop','orbit'].map(id=>soak.rooms.find(r=>r.game===id))
const preview=process.argv.includes('--preview')
if(!preview){
 assert.equal(soak.status,'passed')
 for(const r of [hop,ship]){
  const required=shipyard&&!tidal?150000:1800000
  assert(soak.targetMs>=required&&r.playMs>=soak.targetMs&&r.players===16&&r.settlements.every(e=>e.confirmed===16))
  assert.equal(r.missingSeats+r.dropouts+r.stalls+r.duplicateSettlements,0)
 }
}
const files=new Set([network,'skin-check.json','orbit/sole.json','hop/clearance.log','orbit/clearance.log'])
const ref=name=>{files.add(name);return name}
const wave=shipyard&&fs.existsSync(path.join(root,'wave-check.json'))?data(ref('wave-check.json')):null
if(wave&&!preview){
 assert.equal(wave.clashes,0)
 assert(wave.padClearance>=0&&wave.maxPadGap<.01)
}
const scene=JSON.parse(zlib.gunzipSync(read('orbit/after/orbit.gz'))).scenes[0]
let passages='',contactChecks=''
if(tidal){
 const chapters=data(ref('orbit/after/passages/chapters.json'))
 const mixed=data(ref('mixed-check.json'))
 const lag=data(ref('downlink-check.json'))
 const {maxHold,coalesced}=lag.downlink
 assert(lag.clashes===0&&lag.padClearance>=0&&lag.minGap>=0&&coalesced>0)
 const standard=[feet,wave,mixed]
 const count=key=>num(standard.reduce((n,row)=>n+row[key],0))
 const rates=[20,40,60,120].map(fps=>{
  const file=fps===60?'mixed-check.json':ref('mixed-'+fps+'.json')
  const row=data(file)
  assert.equal(fps,row.fps)
  assert.equal(row.clashes,0)
  assert(row.minGap>=0&&row.fixtureGap>=0&&row.padClearance>=0)
  return `<a href="${file}">${fps} FPS · ${num(row.tests)} 对</a>`
 })
 const names=['机库运载器','转运检修架','应急救生舱','舰桥星球推演台']
 const buttons=chapters.map(({start,route,distance})=>{
  const {a,b}=scene.routes[route]
  return `<button data-at="${start/20}">${scene.cells[a][2]} → ${scene.cells[b][2]}　${distance.toFixed(1)} m</button>`
 })
 const cards=names.map((name,i)=>{
  const path=ref('orbit/after/web/annex-'+i+'.jpg')
  return `<a href="${path}" target="_blank"><figure><img src="${path}" alt="${name}"><figcaption>${name}</figcaption></figure></a>`
 })
 passages=`<section id="routes"><div class="head"><h2>星环号 · 七条新通道</h2><a href="${ref('orbit/layout.png')}" target="_blank">对照前后两版平面图 ↗</a></div>
 <p>各段从起点舱室出发。下方按钮可跳到对应的实跑画面，右侧黄点跟随服务端坐标。距离按角色实际行程计算，转角处的路线会稍微切弯。</p>
 <div class="links">${buttons.join('')}</div>
 <video controls preload="metadata" playsinline src="${ref('orbit/passages.mp4')}" poster="${ref('orbit/route-cover.jpg')}"></video>
 <div class="cabins">${cards.join('')}</div></section>`
 contactChecks=`<h3>多人接触与鞋底间距</h3>
 <p>正常游玩、分批落地和 15 局混合出发，按每秒 60 帧合计检查 ${count('tests')} 对人物姿态。${count('candidates')} 对进入三角形检测，${count('clashes')} 对相交。在 ${count('headChecks')} 个踩头样本中，Web 鞋底与头顶的高度差为 ${(1000*Math.min(...standard.map(r=>r.minGap))).toFixed(2)}–${(1000*Math.max(...standard.map(r=>r.maxHeadGap))).toFixed(2)} 毫米。以下各帧率重放同一组混合出发指令，单独统计。</p>
 <div class="refs">${rates.join('')}</div>
 <p>另将同一组操作按模拟下行延迟重放，保留最新收到的位置。共 ${coalesced} 个中间快照在绘制前被后续更新覆盖。最长一次连续 ${maxHold} 帧沿用同一个快照，约 ${Math.round(maxHold*1000/lag.fps)} 毫秒。在 ${num(lag.tests)} 对人物姿态中，${lag.candidates} 对需要精查，发现 ${lag.clashes} 对模型相交。鞋底距平台最近 ${(lag.padClearance*1000).toFixed(2)} 毫米。<a href="downlink-check.json">查看下行延迟回放数据</a></p>
 <div class="refs"><a href="${ref('hop/wave-clearance.log')}">Godot 分批落地</a><a href="${ref('hop/mixed-clearance.log')}">Godot 混合出发</a><a href="${ref('orbit/chase.log')}">Godot 三档镜头</a></div>`
}
const rooms=scene.cells.map(([x,z,name,id,hue,abbr],i)=>{
 const polygon=scene.polygons?.[i]||[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([a,b])=>{
  const X=x+a*5,Z=z+b*5,k=scene.cuts.find(c=>c[0]===X&&c[1]===Z&&c[2]===a&&c[3]===b)
  if(!k)return [[X,Z]]
  const pair=[[X-a*k[4],Z],[X,Z-b*k[4]]]
  return a*b===1?pair.reverse():pair
 })
 const area=Math.abs(polygon.reduce((s,[x,z],k)=>{const [u,v]=polygon[(k+1)%polygon.length];return s+x*v-z*u},0)/2)
 const svg=`<g data-room="${i}" data-area="${area.toFixed(2)}" role="button" tabindex="0" aria-label="${name}" style="--c:#${hue}"><title>${name}</title><polygon points="${polygon.map(p=>p.join(',')).join(' ')}"/><text x="${x}" y="${z+1}">${abbr}</text></g>`
 for(const v of ['before','after'])ref('orbit/'+v+'/web/bay-'+i+'.jpg')
 return {name,svg}
})
const walls=scene.segments?scene.segments.map(([x,z,u,v,w])=>`<path d="M${x},${z} L${u},${v}" stroke-width="${w}" stroke-linecap="round" stroke="#a2bdd5" pointer-events="none"/>`).join(''):scene.walls.map(([x,z,w,d])=>`<rect x="${x-w/2}" y="${z-d/2}" width="${w}" height="${d}" fill="#a2bdd5" pointer-events="none"/>`).join('')
const stats={packs:{},sharedModels:0,webModuleGzip:0,otherCovers:0}
for(const id of ['orbit','hop']){
 const sizes={}
 for(const v of ['before','after']){
  const b=read(id+'/'+v+'/'+id+'.gz')
  sizes[v]=b.length
  if(v==='after')assert.equal(crypto.createHash('sha256').update(b).digest('hex'),soak.packs.find(p=>p.id===id).hash)
 }
 stats.packs[id]=sizes
}
const folder='server/src/main/resources/static/arcade/'
for(const file of fs.readdirSync(folder)){
 const b=fs.readFileSync(folder+file)
 if(file.endsWith('.glb.gz'))stats.sharedModels+=b.length
 else if(file.endsWith('.webp'))stats.otherCovers+=b.length
 else stats.webModuleGzip+=zlib.gzipSync(b,{level:9}).length
}
fs.writeFileSync(root+'/bytes.json',JSON.stringify(stats,null,2));files.add('bytes.json')
const titles={orbit:'暗星计划',hop:'跳跳校园'}
const chapters={
 orbit:[[0,'实验室集合'],[1.62,'穿过舱门'],[3.76,'医疗室校准'],[6.5,'进入生态舱'],[12.3,'通讯中心']],
 hop:[[0,'单人蓄力'],[8.5,'四人轮跳'],[10.75,'踩头与侧滑'],[15.75,'同步起跳'],[17.8,'十六人同台']]
}
function game(id){
 const size=stats.packs[id]
 const links=[['comparison','左右对比'],['after/gameplay','新版'],['before/gameplay','旧版'],['detail','动作近景 · ½ 倍速']]
 if(id==='orbit')links.push(['interiors','舱室巡览'],['flyover','全舰对比'],['after/ship','新版鸟瞰'])
 else{
  if(shipyard)links.push(['waves','多人踩头 · ½ 倍速'])
  links.push(['landing-slow','落地慢放'])
 }
 return `<section id="${id}" class="film">
 <div class="head"><h2>${titles[id]}</h2><span>独立包　${num(size.before)} → <b>${num(size.after)} B</b></span></div>
 <div class="links">${links.map(([file,label],k)=>`<a ${k?'':'class="on"'} href="${ref(id+'/'+file+'.mp4')}">${label}</a>`).join('')}</div>
 <video controls playsinline preload="metadata" poster="${ref(id+'/comparison.jpg')}" src="${id}/comparison.mp4"></video>
 <div class="row"><div class="chapters">${chapters[id].map(([t,label])=>`<button data-time="${t}">${label}</button>`).join('')}</div><a class="download" download href="${id}/comparison.mp4">保存当前视频 ↓</a></div>
 </section>`
}
const realShots=[['orbit-station0','实验室'],['orbit-door','医疗室'],['orbit-garden','生态舱'],['orbit-power','能源舱'],['hop-flight','腾空'],['hop-contact','踩头'],['hop-slide','滑落'],['hop-full','同台']]
if(tidal)for(const [game,name] of [['orbit','暗星计划'],['hop','跳跳校园']]){
 const log=read(ref(game+'/full.log')).toString()
 assert(log.includes('received 16 players')&&log.includes('PASS Web ↔ Godot '+game))
 realShots.push(['mixed-'+game,name+' · 16 人',game])
}
const deviceButtons=realShots.map(([id,title,game=id.split('-')[0]])=>{
 for(const v of ['web','godot'])ref(game+'/after/'+v+'/'+id+'.png')
 return `<button data-game="${game}" data-shot="${id}">${title}</button>`
})
const playing=soak.status!=='passed'
const report=[ship,hop].map(r=>`<tr><td>${titles[r.game]}</td><td>${r.players}</td><td>${(r.playMs/60000).toFixed(2)} 分</td><td>${num(r.frames)}</td><td>${r.settlements.length} 局</td><td>${r.dropouts} / ${r.stalls} / ${r.duplicateSettlements}</td><td>${r.downlink.p95ms} ms</td></tr>`).join('')
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DKU Arcade · 星环号与云上校园</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark;scroll-behavior:smooth;--ice:#7de9d0;--line:#273749;--muted:#a2b2c5}
body{background:#080f1b;color:#f1f6fa;font:15px/1.8 "Segoe UI","Microsoft YaHei",sans-serif;margin:0 auto;width:min(1440px,94vw);padding-bottom:7vw}
nav,.head,.row,.links,.chapters{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
nav{border-bottom:1px solid var(--line);padding:15px 0;gap:22px}nav strong{margin-right:auto;letter-spacing:3px}
a,button{color:var(--ice);text-decoration:none;font:inherit;cursor:pointer}
a:hover,button:hover{color:#fff}header{padding:3vw 0 0}
h1,h2,h3,p{margin:0}h1{font-size:clamp(26px,3.6vw,54px);line-height:1.45;letter-spacing:.02em}
h2{font-size:clamp(22px,2vw,30px)}p,span,small{color:var(--muted)}b,strong{color:var(--ice)}
section{padding:2.2vw 0 2.8vw;border-bottom:1px solid var(--line)}
.head,.row{justify-content:space-between}.head{margin-bottom:12px}
.links{margin:10px 0 16px;gap:6px}.links a,button{border:1px solid var(--line);background:#101f30;padding:4px 14px;border-radius:8px;color:#d7e8fa;font-size:14px}
.links .on,button.on{background:var(--ice);border-color:var(--ice);color:#051827}
video{width:100%;display:block;max-height:74vh;background:#050913;border-radius:10px;margin-bottom:12px}
img{display:block;width:100%;border-radius:8px;background:#0c1827;aspect-ratio:16/9;object-fit:contain}
.deck{display:grid;grid-template-columns:minmax(240px,32%) 1fr;align-items:center;gap:22px}svg{width:100%;overflow:visible}
svg g{cursor:pointer}polygon{stroke:none;fill:color-mix(in srgb,var(--c),#101b2b 83%)}
g:hover polygon,g:focus polygon,g.on polygon{fill:var(--c)}text{font-size:2.86px;fill:#e1edf9;text-anchor:middle}
g:hover text,g.on text,g:focus text{fill:#081723;font-weight:bold}
figure{margin:0;position:relative}figcaption{position:absolute;top:8px;left:8px;color:white;padding:1px 9px;background:#091523ce;border-radius:4px;font-size:13px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pair a{display:block}
.cabins{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:10px}
#routes button.on{color:#0c1925;background:var(--ice)}
#routes video{aspect-ratio:1600/648}
section{scroll-margin-top:1em}#report h3{margin-top:1.5em}
.table{overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;margin:18px 0;white-space:nowrap}
th,td{padding:9px;text-align:left;border-bottom:1px solid var(--line)}th{color:var(--muted);font-weight:normal}
p{max-width:96ch;margin-top:10px}.refs{display:flex;gap:16px;flex-wrap:wrap;margin-top:15px}
@media(max-width:850px){.pair{grid-template-columns:1fr}.deck{grid-template-columns:1fr}svg{max-height:45vh}section{padding:24px 0}nav{gap:10px}.links a,button{font-size:13px;padding:3px 7px}}
</style>
<nav><strong>DKU ARCADE</strong><a href="${ref('highlights.mp4')}">▶ ${tidal?'60':shipyard?'45':'41'} 秒精选</a><a href="#orbit">暗星计划</a><a href="#hop">跳跳校园</a>${tidal?'<a href="#routes">走廊实跑</a>':''}<a href="#deck">舱室图鉴</a><a href="#devices">双端截图</a><a href="#report">实测记录</a></nav>
<header><h1>${tidal?'星环号新走廊与多人跳跃':shipyard?'星环号改舱与多人落地':'星环号与云上校园'}</h1><p>两段主视频左侧为上一版，右侧为本次版本。相同操作指令驱动服务端，由实际 Web 客户端绘制，每秒 60 帧，无声。近景和舱室巡览使用检查机位。</p></header>
${game('orbit')}${game('hop')}${passages}
<section id="deck"><div class="head"><h2>星环号 · 31 个舱区</h2><span>选择舱区切换新旧版照片，点击照片查看原图</span></div>
${tidal?'<p>通讯中心、仓储区、右舷机库和联络廊的设备移了位置，对应的新版照片调整了机位。</p>':''}
<div class="deck"><svg viewBox="-40 -40 80 80" aria-label="星环号甲板图">${rooms.map(r=>r.svg).join('')}${walls}</svg>
<div><h3 id="where"></h3><div class="pair">${['旧版','新版'].map(s=>`<figure><a target="_blank"><img alt="${s}舱室"></a><figcaption>${s}</figcaption></figure>`).join('')}</div>
<div class="refs"><a href="${ref('orbit/interiors.jpg')}">医疗室、生态舱与${shipyard?'仓储区':'机库'}</a><a href="${ref('orbit/engines.jpg')}">${shipyard?'维修区':'气闸'}与引擎</a><a href="${ref('orbit/flyover.jpg')}">全舰轮廓</a><a href="${ref('orbit/after/web/orbit-map.png')}">游戏小地图</a></div></div></div></section>
<section id="devices"><h2>新版双端实机</h2>
${tidal?`<p>两组满房截图来自单独的跨端测试。每间房各有一个 Web 客户端、一个 Godot 客户端和 14 个测试连接。两端的截图时间和视角不同。</p>
<div class="refs"><a href="orbit/full.log">暗星计划满房记录</a><a href="hop/full.log">跳跳校园满房记录</a></div>`:''}
<div class="links">${deviceButtons.join('')}</div>
<div class="pair">${['Web','Godot'].map(s=>`<figure><a target="_blank"><img alt="${s} 实机"></a><figcaption>${s}</figcaption></figure>`).join('')}</div></section>
<section id="report"><div class="head"><h2>弱网联机实测</h2><b>${playing?'采集中':shipyard&&!tidal?'每款 16 人 · 150 秒短测':'两间房均完成 30 分钟'}</b></div>
<p>同机 Spring Boot 服务，每间房 16 个独立账号和 WebSocket 连接。客户端测试程序模拟 100 毫秒往返延迟、单向 ±10 毫秒抖动，每个 1,400 字节分段有 2% 概率增加一次重传等待。只在全员在局时计时。下行 P95 为模拟队列延迟。真实公网和多设备体验仍需另测。</p>
<div class="table"><table><thead><tr><th>游戏</th><th>人数</th><th>有效时间</th><th>收到的快照</th><th>全员确认结算</th><th>掉线 / 停滞 / 重复结算</th><th>下行 P95</th></tr></thead><tbody>${report}</tbody></table></div>
<p>跳跳校园记录 ${num(hop.landings)} 次落地、${hop.headSlides} 次踩头滑落和 ${hop.failedJumps} 次跳跃失足。暗星计划每名测试角色至少移动了 ${num(ship.minTravelM)} 米。</p>
${contactChecks}
<p>动作检查独立于联机测试。${tidal?'':`Web 回放抽查 ${num(feet.tests)} 对人物，${feet.candidates} 对进入三角形检测，检测到 ${feet.clashes} 对相交。`}两端在 12 种平台复测 ${feet.platformChecks} 组站位，Web 最小鞋底净空为 ${(1000*feet.fixtureGap).toFixed(2)} 毫米。飞船回放逐帧检查了 ${num(orbit.count)} 个鞋部顶点样本。结果仅限这批关卡、回放和模型。</p>
${wave?(tidal?'<a href="wave-check.json">16 人分批落地与两组 4 人踩头记录</a>':`<p><a href="wave-check.json">分批落地与踩头回放的独立检查</a>涵盖 16 人分批跳跃和两组 4 人场景。共检查 ${num(wave.tests)} 对人物姿态，其中 ${wave.candidates} 对进入三角形检测，发现 ${wave.clashes} 对相交。落地时鞋底距平台表面最小 ${(1000*wave.padClearance).toFixed(2)} 毫米。</p>`):''}
<p>共用的三套 DKU 预设模型合计 ${num(stats.sharedModels)} 字节。Web 小游戏目录内的脚本、样式和页面单文件 gzip 估算共 ${num(stats.webModuleGzip)} 字节。独立包与弱网测试使用相同文件。影片、截图和测试记录均未计入下载包。</p>
<div class="refs"><a href="${network}">弱网记录</a><a href="skin-check.json">Web 鞋底与碰撞</a><a href="hop/clearance.log">Godot 鞋底</a><a href="orbit/sole.json">Web 跑步</a><a href="orbit/clearance.log">Godot 跑步</a><a href="bytes.json">体积明细</a> </div></section>
<script>
const routeVideo=document.querySelector('#routes video')
if(routeVideo){
 const stops=[...document.querySelectorAll('#routes button')]
 for(const button of stops)button.onclick=()=>{
  routeVideo.currentTime=Number(button.dataset.at)
  routeVideo.play().catch(()=>{})
 }
 routeVideo.ontimeupdate=()=>{
  const active=stops.findLast(b=>Number(b.dataset.at)<=routeVideo.currentTime)
  stops.forEach(b=>b.classList.toggle('on',b===active))
 }
 routeVideo.onplay=()=>document.querySelectorAll('.film video').forEach(v=>v.pause())
}
for(const film of document.querySelectorAll('.film')){
 const video=film.querySelector('video'),links=film.querySelectorAll('.links a'),save=film.querySelector('.download')
 function pick(k,play){
  const path=links[k].href
  for(const l of links)l.classList.toggle('on',l.href===path)
  if(video.src!==path){video.removeAttribute('poster');video.src=path}
  save.href=path
  if(play)video.play().catch(()=>{})
 }
 links.forEach((a,k)=>a.onclick=e=>{e.preventDefault();pick(k,true)})
 film.querySelectorAll('button').forEach(b=>b.onclick=()=>{pick(0,false);video.currentTime=Number(b.dataset.time);video.play().catch(()=>{})})
 video.onplay=()=>document.querySelectorAll('video').forEach(v=>{if(v!==video)v.pause()})
}
function choose(section,selector,start,paths){
 const items=document.querySelectorAll(section+' '+selector)
 items.forEach((item,i)=>{
  item.onclick=()=>{
   items.forEach(el=>el.classList.toggle('on',item===el))
   const files=paths(item,i)
   document.querySelectorAll(section+' img').forEach((img,k)=>img.parentNode.href=img.src=files[k])
  }
  if(section==='#deck')item.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();item.onclick()}}
 })
 items[start].onclick()
}
choose('#deck','g',3,(g,i)=>{
 document.querySelector('#where').textContent=g.getAttribute('aria-label')+'　'+g.dataset.area+' m²'
 return ['before','after'].map(v=>'orbit/'+v+'/web/bay-'+i+'.jpg')
})
choose('#devices','button',${tidal?8:1},b=>['web','godot'].map(v=>b.dataset.game+'/after/'+v+'/'+b.dataset.shot+'.png'))
</script></html>`
const missing=[...files].filter(name=>!fs.existsSync(root+'/'+name)||!fs.statSync(root+'/'+name).size)
console.log('Review assets',files.size,'missing',missing)
if(!preview)assert.deepEqual(missing,[])
fs.writeFileSync(root+'/arcade-review.html',html)
fs.writeFileSync(root+'/review-files.json',JSON.stringify(['arcade-review.html',...files],null,2))
