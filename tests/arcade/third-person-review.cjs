// Local review page. Run from the workspace root after compare.cjs and mixed.cjs.
const fs=require('node:fs')
const voyage=process.argv.includes('--voyage')
const landing=voyage||process.argv.includes("--landing")
const shared=landing||process.argv.includes('--shared')
const root=voyage?'build/voyage/':landing?'build/landing/':shared?'build/shared/':'build/polish/'
const files=new Set()
function src(path){
 fs.accessSync(root+path)
 files.add(path)
 return path
}
function section(game,name,note,shots){
 const bytes=fs.statSync(root+game+'/after/'+game+'.gz').size
 const moments=game==='hop'?[[8.45,'四人轮跳'],[10.75,'踩头滑落'],[15.75,'同时起跳'],[17.8,'十六人同台']]:[[1.4,'穿过舱门'],[3.45,'医疗室'],[6.1,'转向生态舱'],[10.9,'通讯中心'],[14.6,'贴墙转向']]
 const still=src(game+'/comparison.jpg')
 return `<section id="${game}"><header><h2>${name}</h2><span>${bytes.toLocaleString('en-US')} B · gzip</span></header>
 <p>${note}</p>
 <video controls playsinline preload="none" poster="${still}" src="${src(game+'/comparison.mp4')}"></video>
 ${landing?'<div class="moments">'+moments.map(([t,text])=>'<button data-time="'+t+'">'+Math.floor(t)+' 秒 · '+text+'</button>').join('')+'</div>':''}
 <nav><a href="${still}">新旧截图 ↗</a>
 <a href="${src(game+'/after/gameplay.mp4')}">只看新版 ↗</a></nav>
 <div class="shots">${shots.map(([key,label])=>['web','godot'].map(client=>{
  const path=src(game+'/after/'+client+'/'+key+'.png')
  return `<a href="${path}"><img loading="lazy" src="${path}" alt="${label}"><strong>${label}</strong> · ${client==='web'?'Web':'Godot'}</a>`
 }).join('')).join('')}</div></section>`
}
function results(){
 const log=name=>JSON.parse(fs.readFileSync(root+src(name+'.json')))
 const [hop,orbit]=log('weak'),skin=log('skin-check')
 return `<section id="verification"><header><h2>本机测试记录</h2><span>16 个独立 WebSocket 连接</span></header>
 <p>往返约 100 毫秒，每个方向 ±10 毫秒抖动。模拟 2% 分段丢失，遇到丢包时延后一轮往返并保持交付顺序。以下是本机短测结果，未做跨设备长测。</p>
 <div class="shots"><div><strong>跳跳校园 · ${(hop.ms/1000).toFixed(1)} 秒</strong><p>${hop.landings} 次同步落地，重试 ${hop.retries} 次。落稳后最近两人的中心间距为 ${hop.minGap.toFixed(3)} 米。</p></div>
 <div><strong>暗星计划 · ${(orbit.ms/1000).toFixed(1)} 秒</strong><p>16 人连续移动，所有连接保持在线。收帧最少的客户端收到 ${orbit.minFrames} 帧。</p></div></div>
 <p>跳跃回放逐帧检查了 ${skin.tests.toLocaleString('en-US')} 组角色配对。对 ${skin.candidates} 组包围盒相交的姿态进一步检查三角面，检测到 ${skin.clashes} 处角色网格相穿。最小踩头间隙约 ${Math.round(skin.minGap*1000)} 毫米，最低鞋底采样点比平台基准面低 ${Math.round(-skin.minSole*1000)} 毫米。</p>
 <nav><a href="weak.json">弱网原始记录 ↗</a><a href="skin-check.json">蒙皮检测记录 ↗</a></nav></section>`
}
const title=voyage?'星环号与多人跳跃':landing?'原尺寸多人落地与舱室光影':shared?'多人同台与肩后视角':'第三人称实机对比'
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DKU Arcade · ${title}</title>
<style>
*{box-sizing:border-box}body{background:#0d1729;color:#edf2ff;font:16px/1.55 system-ui;margin:0 auto;padding:5vw 4vw;max-width:1480px}
a{color:#7eead7;text-decoration:none}a:hover{text-decoration:underline}small{font-weight:700;letter-spacing:.15em;color:#93ecd8}
h1{font-size:clamp(2.2rem,5vw,4.5rem);letter-spacing:-.05em;line-height:1.1;margin:.3em 0}h2{font-size:2em;margin:0;letter-spacing:-.03em}
header,nav{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
p{color:#c1cce0;max-width:920px}section{padding-top:32px;margin-top:42px;border-top:1px solid #394764}
span{background:#163549;color:#8aefdf;border-radius:22px;padding:5px 16px}
video,img{width:100%;display:block;border-radius:12px;margin:10px 0}video{background:black}
.moments{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 20px}button{font:inherit;color:#dcf9ff;background:#19314a;border:1px solid #355571;border-radius:8px;cursor:pointer;padding:6px 14px}button:hover,button:focus-visible{background:#245666}
.shots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:24px}strong{color:#fff}
@media(max-width:640px){.shots{grid-template-columns:1fr}body{font-size:14px}}
</style>
<small>DKU ONLINE &nbsp; / &nbsp; ARCADE</small>
<h1>${title}</h1>
${voyage?`<nav><a href="#ship">全舰俯瞰</a><a href="#hop">跳跳校园</a><a href="#landing">踩头慢放</a><a href="#orbit">暗星计划</a><a href="#crew">角色预设</a><a href="#verification">测试结果</a></nav>
<section id="ship"><header><h2>星环号科研舰</h2><span>31 舱区 · 44 道舱门 · 16 个任务站</span></header>
<p>展示镜头沿船尾绕行，使用实际游戏场景并关闭距离雾。正常对局仍有舱壁和视野限制。按 G 可以查看全舰地图。</p>
<video controls playsinline muted poster="${src('orbit/after/web/ship-67.png')}" src="${src('orbit/after/ship.mp4')}"></video>
<div class="shots"><a href="${src('orbit/after/web/orbit-map.png')}"><img src="orbit/after/web/orbit-map.png" alt="舱图">展开舱图</a><a href="${src('orbit/after/web/ship-105.png')}"><img src="orbit/after/web/ship-105.png" alt="全舰">推进器与侧翼</a></div>
</section>`:''}
<h2>上版与新版同步对比</h2>
<p>左边为上个版本，右边是新版。两侧使用相同的服务器操作序列，由 Web 客户端逐帧回放，保留游戏界面。视频为无声 60 fps 编码。独立包体积不含校园客户端及共用运行代码。</p>
${shared?`<nav><a href="#hop">01 &nbsp; 跳跳校园 ↓</a><a href="#landing">半速近景 ↓</a><a href="#orbit">02 &nbsp; 暗星计划 ↓</a></nav>
${section('hop','跳跳校园 · Campus Hop','固定等距镜头。第 8.45 秒进入四人房，约第 11.25 秒可以看到踩头滑落。四人轮流落在咖啡杯上，随后共同起跳。第 17.8 秒开始十六人同跳。按住空格或画面蓄力，在绿色区域松开。落地前 200 毫秒可提前按住。',[['hop-group','四人同台'],['hop-full','十六人同台'],['hop-group-flight','一起起跳'],['mixed-hop','双端同房']])}
<section id="landing"><header><h2>从头顶滑到旁边</h2><span>0.5 ×</span></header>
<p>${voyage?'看绿色连帽衫角色碰到前一名玩家的头顶，再滑到其身旁。':'留意绿色角色踩到头盔后如何滑到空位。最先到达的橙色角色保持原位。'}片段取自新版录像，仅做裁切和减速。</p>
<video controls playsinline preload="none" poster="${src('hop/after/web/hop-contact.png')}" src="${src('hop/landing-slow.mp4')}"></video></section>
${section('orbit','暗星计划 · Dark Orbit','六人对局。穿过中央舱门，在医疗室和通讯中心完成校准，最后贴近舱壁转向。按 G 放大舱图，鼠标拖动环视，按 V 切换俯视。',[['orbit-station0','实验室'],['orbit-door','穿过舱门'],['orbit-service','管道检修'],['orbit-power','能源调配'],['orbit-corner','靠墙转向'],['mixed-orbit','双端同房']])}`:`<nav><a href="#orbit">01 &nbsp; 暗星计划 ↓</a><a href="#hop">02 &nbsp; 跳跳校园 ↓</a></nav>
${section('orbit','暗星计划 · Dark Orbit','六人对局从中央实验室出发，经过医疗室、生态舱到达通讯中心，完成两次校准。按 G 放大舱图，拖动环视，按 V 切换俯视。',[['orbit-station0','中央实验室'],['orbit-working','样本分析'],['orbit-fault','故障'],['orbit-meeting','会议投票'],['mixed-orbit','跨端同房']])}
<div class="shots"><a href="${src('orbit/after/web/orbit-map.png')}"><img src="orbit/after/web/orbit-map.png" alt="舱图">小地图展开</a><a href="${src('orbit/after/web/orbit-look.png')}"><img src="orbit/after/web/orbit-look.png" alt="环视">拖动环视</a></div>
${section('hop','跳跳校园 · Campus Hop','先连续跳过九个平台，再进入四人对局。按住空格或画面蓄力，在绿色区间松开。黄色为中心落点。落地前 150 毫秒可提前按住，衔接下一跳。',[['hop-charge','蓄力'],['hop-flight','空中姿态'],['hop-landing4','精准落地'],['mixed-hop','跨端同房']])}
`}
${voyage?`<section id="crew"><header><h2>四款游戏共用的 DKU 人物</h2><span>3 套预设 · 每套 78 根骨骼</span></header>
<p>三套校园预设共 1,099,701 字节，独立于关卡压缩包。舱内的宇航服根据角色编号配色，胸前设备、头盔和供氧背包跟随骨骼运动。</p>
<div class="shots">${['hop-group','orbit-group','rush-group','move-group'].map((shot,i)=>['web','godot'].map(client=>{
 const href=src('crew/after/'+client+'/'+shot+'.png')
 return '<a href="'+href+'"><img loading="lazy" src="'+href+'">'+['跳跳校园','暗星计划','校园大冲关','搬家大作战'][i]+' · '+(client==='web'?'Web':'Godot')+'</a>'
}).join('')).join('')}</div></section>`:''}
${voyage?results():''}
<script>
document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>{
 const video=b.closest('section').querySelector('video')
 document.querySelectorAll('video').forEach(v=>v.pause())
 video.currentTime=Number(b.dataset.time)
 video.play()
})
</script></html>`
fs.writeFileSync(root+'arcade-review.html',html)
console.log(files.size,'linked media files verified')
