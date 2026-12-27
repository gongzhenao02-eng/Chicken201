// Local review page. Run from the workspace root after compare.cjs and mixed.cjs.
const fs=require('node:fs')
const files=new Set()
function src(path){
 fs.accessSync('build/'+path)
 files.add(path)
 return path
}
function section(game,name,note,shots){
 const bytes=fs.statSync('server/src/main/resources/arcade/'+game+'.gz').size
 const still=src(game+'/comparison.jpg')
 return `<section id="${game}"><header><h2>${name}</h2><span>${bytes.toLocaleString('en-US')} B · gzip</span></header>
 <p>${note}</p>
 <video controls playsinline preload="none" poster="${still}" src="${src(game+'/comparison.mp4')}"></video>
 <nav><a href="${still}">Before and after with HUD ↗</a>
 <a href="${src(game+'/after/gameplay.mp4')}">New gameplay only ↗</a></nav>
 <div class="shots">${shots.map(([key,label])=>['web','godot'].map(client=>{
  const path=src(game+'/after/'+client+'/'+key+'.png')
  return `<a href="${path}"><img loading="lazy" src="${path}" alt="${label}"><strong>${label}</strong> · ${client==='web'?'Web':'Godot'}</a>`
 }).join('')).join('')}</div></section>`
}
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DKU Arcade · Gameplay review</title>
<style>
*{box-sizing:border-box}body{background:#0d1729;color:#edf2ff;font:16px/1.55 system-ui;margin:0 auto;padding:5vw 4vw;max-width:1480px}
a{color:#7eead7;text-decoration:none}a:hover{text-decoration:underline}small{font-weight:700;letter-spacing:.15em;color:#93ecd8}
h1{font-size:clamp(2.2rem,5vw,4.5rem);letter-spacing:-.05em;line-height:1.1;margin:.3em 0}h2{font-size:2em;margin:0;letter-spacing:-.03em}
header,nav{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
p{color:#c1cce0;max-width:920px}section{padding-top:32px;margin-top:42px;border-top:1px solid #394764}
span{background:#163549;color:#8aefdf;border-radius:22px;padding:5px 16px}
video,img{width:100%;display:block;border-radius:12px;margin:10px 0}video{background:black}
.shots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:24px}strong{color:#fff}
@media(max-width:640px){.shots{grid-template-columns:1fr}body{font-size:14px}}
</style>
<small>DKU ONLINE &nbsp; / &nbsp; ARCADE</small>
<h1>Gameplay review</h1>
<p>The left and right views replay identical controls on the previous and updated servers. The silent clips show the WebGL scene at 60 encoded frames per second. The stills include each client’s interface. Pack sizes exclude shared code and the campus client.</p>
<nav><a href="#hop">01 &nbsp; Campus Hop ↓</a><a href="#orbit">02 &nbsp; Dark Orbit ↓</a></nav>
${section('hop','Campus Hop · 跳跳校园','Nine solo jumps followed by a four-player run. Hold to charge, then release in the green band. The camera follows the takeoff point until landing.',[['hop-charge','Charge window'],['hop-flight','In flight'],['hop-landing5','Landing'],['mixed-hop','Shared room']])}
${section('orbit','Dark Orbit · 暗星计划','A six-player replay through the central lab, medical bay, greenhouse and communications. The stills show a fault, the reporting beacon and voting.',[['orbit-station0','Central lab'],['orbit-repair','Emergency repair'],['orbit-beacon','Report beacon'],['orbit-meeting','Vote'],['mixed-orbit','Shared room']])}
</html>`
fs.writeFileSync('build/arcade-review.html',html)
console.log(files.size,'linked media files verified')
