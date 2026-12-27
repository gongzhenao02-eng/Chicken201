import {map,terminal} from './deck.js'
const $=id=>document.getElementById(id)
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
export function mission(pack,s,me){
 const grid=$('deckGrid'),stations=pack.stations
 map(grid,pack,s,me)
 const spy=s.role==='潜伏者'
 const ally=spy?s.players.filter(p=>p.id!==me.id&&s.allies?.includes(p.id)).map(p=>p.name):[]
 text('mission',spy?'Q 破坏 '+(s.sabotage?s.sabotage+'s':'就绪')+'   F 淘汰 '+(s.cool?s.cool+'s':'就绪')+(ally.length?'\n同伴 '+ally.join('、'):''):'M 会议  '+(s.meetingCool?s.meetingCool+'s':s.meetings+' 次'))
 let action=s.report?'R  报告失联信标':s.work||''
 if(!action&&s.target&&s.alarm!==s.near)action='F  淘汰 · '+(s.players.find(p=>p.id===s.target)?.name||'')
 if(!action&&s.near>=0){
  const label=stations[s.near][0]
  action=s.near===s.alarm?'E  紧急维修 · '+label:s.tasks.includes(s.near)?'✓  '+label:spy?label:'E  启动终端 · '+label
 }
 if(!action&&s.target)action='F  淘汰 · '+(s.players.find(p=>p.id===s.target)?.name||'')
 if(!action&&s.bodies?.length)action='靠近失联信标后按 R 报告'
 text('contextAction',action)
 $('contextAction').dataset.op=s.report?'report':action.startsWith('F')?'dive':'use'
 $('contextAction').disabled=!s.report&&!action.startsWith('F')&&s.near<0
 $('contextAction').hidden=!action||!!s.console&&!s.report
 $('terminal').hidden=!s.console||!!s.report
 if(!$('terminal').hidden){
  terminal($('terminal'),s,pack)
  text('tutorial','点击面板或按 E 操作  ·  Esc 取消')
 }
 return s.role+'  ·  '+s.pass+'/'+s.passes+' 轮   ·   '+s.tasks.length+'/'+stations.length+' 站'
}
export function instruments(s,me,pack){
 const lobby=s.phase!=='play'||me.waiting
 const hop=s.game==='hop',orbit=s.game==='orbit'
 $('play').classList.toggle('hop',hop)
 $('play').classList.toggle('orbit',orbit)
 $('stationMap').hidden=!orbit||lobby||me.out
 $('contextAction').hidden=true
 $('terminal').hidden=true
 if($('stationMap').hidden&&$('stationMap').classList.contains('large')){
  $('stationMap').classList.remove('large')
  $('deckGrid').setAttribute('aria-expanded','false')
  text('mapKey','舱图　·　点击放大 Ｇ')
 }
 if(orbit){
  text('tutorial',me.out?'等待本局结束':'WASD 移动  ·  拖动环视  ·  E 终端  ·  R 报告  ·  M 会议'+(s.role==='潜伏者'?'  ·  Q 破坏  ·  F 淘汰':''))
  if(s.alarm>=0&&!lobby)text('notice','⚠ '+pack.stations[s.alarm][0]+' 故障   ·   '+s.danger+' 秒')
  if(s.phase==='meeting')text('ballot',(s.reason||'')+'   ·   已投 '+s.votes+' / '+s.voters+'   ·   '+s.left+'s')
 }
 $('power').hidden=!hop||lobby||!!s.turn&&s.turn!==s.uid
 if(!$('power').hidden&&s.band){
  const [lo,hi]=s.band,ok=s.power>=lo&&s.power<=hi
  const bar=$('track')
  bar.firstChild.style.left=(lo-.5)/.3+'%'
  bar.firstChild.style.width=(Math.min(30,hi+.5)-lo+.5)/.3+'%'
  bar.children[1].style.left=(s.center||15)/.3+'%'
  bar.lastChild.style.left=s.power/.3+'%'
  bar.classList.toggle('on',ok)
  text('jumpPlan',s.destination+'   ·   '+(me.queued?'已衔接下一跳':me.slide!=null?'滑向空位':me.air?'飞跃中':me.pose==='down'?'调整站位':!s.power?'按住蓄力':ok?Math.abs(s.power-s.center)<1?'正中 · 松开！':'松开起跳':s.power<lo?'继续蓄力':'蓄力过头'))
 }
}
