"""Offline V41/V42 engine comparison, with separate optional survey photos."""
import argparse
import base64
import html
import json
from pathlib import Path
import struct

# The review can be built with the saved survey previews. Source photographs
# never enter campus.json, the Web bundle, or the Godot export.
VIEWS=[
 ('bank','湖滨步道','湖西','灰白石板随斜墙转向，排水缝靠近湖边。沿墙一侧保留树池、长椅和灯杆。',4046),
 ('gallerywalk','临湖坐凳','湖西','木条靠背、侧扶手与树池分开放置，标牌设在靠近花境的一侧。',4052),
 ('terracelip','临水花台','湖西','花台和一体式木坐面沿立面展开，通往入口的缺口留空。',4065),
 ('crossing','长条石转角','湖西','深浅相间的石带连接树阵。角落两段突出的旧路缘已收平。',4074),
 ('waterhall','创新楼檐廊','创新楼','看木色顶板、不锈钢圆柱以及灰色地砖的分缝。',4091),
 ('innovation','创新路车架','创新楼','弯管车架沿绿篱排开，留出小砖步道。部分空位保留，枝头有红果。',4098),
 ('approach','林荫步道','创新楼','树列和灯杆顺着弯道后退。小砖和路侧草地之间有较深的收边。',4111),
 ('arcade42','白色廊架','庭院','连续横梁、细索和两侧绿篱围出步道，坐凳嵌入一侧种植池。',4146),
 ('baffle','交错石格','庭院','近处保留斜向预制构件和暗缝，尽端以种植池收口。',4150),
 ('railcourt','桥栏与石墙','庭院','参照入口实拍构造斜面石墙、菱形格、河石和水平栏杆。位置依现有场地推定。',4139),
 ('play-lake42-hud','沿湖步行','玩家视角','保留角色、操作栏和小地图。',4045),
 ('play-ib42-hud','经过创新路','玩家视角','看人物、座椅、车架与步道的相对尺度。',4105),
 ('play-study42','走入庭院','玩家视角','廊下行走时的梁柱、坐面和树冠关系。',4151),
 ('lakeside42-autumn-gold','金色湖岸','秋日傍晚','在秋色和低角度日光下，观察常绿灌木与落叶乔木的差异。',4053),
 ('west42-rain','檐下听雨','夏季小雨','雨天的地表亮度和檐下阴影。',4092),
 ('trellis-night','月色长廊','夏夜','看夜色里的灯头、白色框架与步道。',4151),
]
def uri(data,kind):
    return 'data:image/'+kind+';base64,'+base64.b64encode(data).decode('ascii')

def build(args):
    slides=[]
    photos={}
    def still(label,dirs):
        paths=[x/(label+'-high.png') for x in dirs if (x/(label+'-high.png')).exists()]
        if not paths:return None,None
        assert len(paths)==1,label
        data=paths[0].read_bytes()
        assert data.startswith(b'\x89PNG\r\n\x1a\n')
        size=struct.unpack('>II',data[16:24])
        assert size[0]*5==size[1]*8
        return uri(data,'png'),size
    for label,title,district,summary,photo in VIEWS:
        after,size=still(label,args.now)
        before,bs=still(label,args.old)
        if not after:continue
        if before:assert size==bs
        key='IMG_'+str(photo)
        if args.photos and key not in photos:
            files=list(args.photos.glob('*-'+key+'.jpg'))
            assert len(files)==1,key
            photos[key]=uri(files[0].read_bytes(),'jpeg')
        slides.append(dict(title=title,district=district,caption=summary,photo=key,before=before,after=after))
    assert slides and len(slides)>=10
    data=json.dumps(dict(slides=slides,photos=photos),ensure_ascii=False,separators=(',',':'))
    args.output.write_text(PAGE.replace('@DATA@',data).replace('@REVISION@',html.escape(args.revision)),encoding='utf-8')
    print(len(slides),'views,',sum(bool(s['before']) for s in slides),'same camera comparisons,',len(photos),'references')

PAGE=r"""<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DKU Online · 水岸漫步 42</title>
<style>
:root{color-scheme:light;--ink:#183934;--paper:#f5f4ee;--sub:#586b67;--line:#c7d0ca;--pos:45%}
*{box-sizing:border-box}body{margin:0 auto;padding:20px clamp(15px,3.7vw,60px);max-width:1580px;background:var(--paper);color:var(--ink);font:15px/1.58 system-ui,"PingFang SC","Microsoft Yahei",sans-serif}
header,.top,.menu,.credit,.bar,footer,.caption{display:flex;align-items:center;justify-content:space-between;gap:10px}header{border-bottom:1px solid var(--line);padding:0 0 14px}
.brand{font:600 22px/1.2 Georgia,serif}small{font-size:12px;color:var(--sub)}.edition{letter-spacing:.11em;font:12px ui-monospace,monospace}
.top{margin:22px 0 17px;flex-wrap:wrap}h1{font:600 clamp(22px,2.33vw,34px)/1.25 "Songti SC",serif;margin:0}#area{font:14px system-ui;margin-left:14px;color:var(--sub)}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:26px}
button,input{font:inherit;color:inherit}button{padding:8px 14px;cursor:pointer;border:1px solid var(--line);border-radius:7px;background:transparent}
button:hover{background:#e8ede7}button:focus-visible,input:focus-visible{outline:3px solid #bf6919;outline-offset:2px}button[aria-pressed=true]{background:#173e36;color:#fff;border-color:#173e36}button:disabled{opacity:.35;cursor:default}
button[hidden],img[hidden],.split[hidden],div[hidden],input[hidden]{display:none}
.menu{gap:5px;font-size:14px}.screen{position:relative;width:100%;aspect-ratio:8 / 5;background:#294b44;border-radius:7px;overflow:hidden;isolation:isolate}
.screen img,.split,input{position:absolute;inset:0;width:100%;height:100%;margin:0;user-select:none}.screen img{object-fit:contain}#old{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
.split{width:2px;left:var(--pos);background:#fff;box-shadow:0 0 5px #0006;pointer-events:none}.split:after{content:"‹  ›";position:absolute;top:50%;transform:translate(-50%,-50%);border-radius:50%;font:600 23px/40px Georgia;text-align:center;background:white;width:40px;white-space:pre;box-shadow:0 2px 8px #0004}
input{opacity:0;cursor:ew-resize;touch-action:pan-y}.screen:focus-within{outline:3px solid #a96023;outline-offset:3px}
.tag{position:absolute;top:12px;padding:4px 10px;border-radius:4px;color:white;background:#102b28ce;font:600 14px/1.6 system-ui}#tagA{left:13px}#tagB{right:13px}
figure{margin:0;min-width:0}.bar{margin-top:11px;flex-wrap:wrap}.bar span{font:13px ui-monospace,monospace}.bar button{font-size:18px;line-height:1.2;padding:7px 12px}
.caption{min-height:75px;gap:22px}.caption p{margin:0;max-width:740px}.credit{flex:0 0 auto;text-align:left;padding:5px 12px 5px 6px;background:#e8ece5}.credit img{width:48px;height:48px;object-fit:cover;border-radius:4px}.credit small{display:block}
aside{align-self:start;min-width:0}nav{display:flex;flex-direction:column;gap:3px;overflow:auto;max-height:min(52vw,766px);padding-right:4px}nav button{text-align:left;display:flex;align-items:center;border-color:transparent;font-size:15px;min-height:39px;gap:14px;white-space:nowrap;padding:9px 11px}nav button b{font:13px ui-monospace,monospace;opacity:.67}nav button small{margin-left:auto;color:inherit;opacity:.73;font-size:11px}
footer{border-top:1px solid var(--line);margin:17px 0;padding:12px 0;flex-wrap:wrap;font-size:12px;color:var(--sub)}
dialog{border:1px solid var(--line);padding:16px;background:var(--paper);color:var(--ink);border-radius:10px;max-width:min(780px,94vw)}dialog::backdrop{background:#091916cd}dialog img{display:block;max-height:72vh;max-width:100%;margin:10px auto;object-fit:contain}.code{font:11px ui-monospace,monospace}
@media(max-width:900px){.layout{display:flex;flex-direction:column;gap:8px}aside,nav{width:100%}nav{flex-direction:row;padding:0 0 8px}nav button{border-color:var(--line)}.caption{margin:16px 0}.bar{margin:13px 0 3px}#area{font-size:13px}.top{margin:15px 0}header .brand{font-size:19px}.edition{font-size:10px}}
@media(max-width:530px){.menu{width:100%}.menu button{flex:1;padding:8px 5px}.caption{align-items:start;flex-direction:column;gap:10px}.tag{font-size:11px;top:8px;padding:4px 6px}.credit{width:100%;justify-content:flex-start}.split:after{font-size:18px;line-height:30px;width:30px}.brand{letter-spacing:-.03em}}
</style></head>
<body><header><div class="brand">DKU Online</div><small class="edition">水岸漫步 &nbsp; / &nbsp; 42</small></header>
<div class="top"><h1><span id="name"></span><span id="area"></span></h1>
<div class="menu"><button>V42 原图</button><button>拖动对比</button><button>V41 原图</button></div></div>
<main class="layout"><figure><div class="screen">
<img id="latest" alt="V42 游戏截图"><img id="old" alt="V41 游戏截图">
<div class="tag" id="tagA">V41</div><div class="tag" id="tagB">V42</div><div class="split"></div>
<input min="0" max="100" value="45" type="range" aria-label="拖动比较两个版本"></div>
<div class="bar"><span id="counter"></span><div><button id="prev" aria-label="上一张">←</button> <button id="next" aria-label="下一张">→</button></div></div>
<figcaption class="caption"><p id="note" aria-live="polite"></p><button class="credit" id="credit"><img alt="" id="mini"><span>查看实拍参考<small id="identifier"></small></span></button></figcaption></figure>
<aside><nav aria-label="选择机位"></nav></aside></main>
<footer><span>Godot 4.8 引擎直接截帧 · 两版本对比使用相同机位。实拍图用于核对构件与材料，拍摄角度和季节有差异。</span><span class="code">@REVISION@</span></footer>
<dialog id="proof"><div class="bar"><strong id="filename"></strong><button id="close">关闭</button></div>
<img id="source" alt="现场照片预览"><small>现场照片仅作参考。景物的位置、尺寸与树种按照片和校园模型估算。</small></dialog>
<script id="records" type="application/json">@DATA@</script>
<script>
const $=s=>document.querySelector(s),data=JSON.parse($('#records').textContent),all=data.slides,tabs=[...document.querySelectorAll('.menu button')],range=$('input')
let current=0,requested=1
const pad=n=>String(n).padStart(2,'0')
const cells=all.map((s,i)=>{
  const el=document.createElement('button')
  el.innerHTML='<b>'+pad(i+1)+'</b>'+s.title+'<small>'+(s.before?'对比':'V42')+'</small>'
  el.onclick=()=>select(i)
  $('nav').append(el)
  return el
})
function shift(value){
  document.documentElement.style.setProperty('--pos',value+'%')
  $('#tagA').hidden=value<11
  $('#tagB').hidden=value>89
}
function mode(){
  const dual=!!all[current].before
  const m=dual?requested:0
  tabs.forEach((button,i)=>{button.disabled=!dual&&i!==0;button.setAttribute('aria-pressed',String(i===m))})
  $('.split').hidden=range.hidden=m!==1
  $('#old').hidden=m===0
  shift(m===0?0:m===2?100:+range.value)
}
function select(i){
  current=(i+all.length)%all.length
  const s=all[current],img=data.photos[s.photo]
  $('#latest').src=s.after
  if(s.before)$('#old').src=s.before
  $('#name').textContent=s.title
  $('#area').textContent=s.district
  $('#counter').textContent=pad(current+1)+' / '+pad(all.length)+'  ·  '+(s.before?'同机位对照':'V42 单图')
  $('#note').textContent=s.caption
  $('#credit').hidden=!img
  if(img){$('#mini').src=img;$('#identifier').textContent=s.photo}
  cells.forEach((el,n)=>el.setAttribute('aria-pressed',String(n===current)))
  const nav=$('nav'),el=cells[current],a=nav.getBoundingClientRect(),b=el.getBoundingClientRect()
  if(b.bottom>a.bottom||b.top<a.top)nav.scrollTop+=b.top-a.top-8
  if(b.left<a.left||b.right>a.right)nav.scrollLeft+=b.left-a.left-8
  mode()
}
$('#credit').onclick=()=>{
  const s=all[current]
  $('#filename').textContent='实拍参考 · '+s.photo
  $('#source').src=data.photos[s.photo]
  $('#proof').showModal()
}
$('#close').onclick=()=>$('#proof').close()
tabs.forEach((b,i)=>b.onclick=()=>{requested=i;mode()})
range.oninput=()=>shift(+range.value)
$('#prev').onclick=()=>select(current-1)
$('#next').onclick=()=>select(current+1)
document.addEventListener('keydown',e=>{
  if($('#proof').open||e.target===range)return
  if(e.key==='ArrowLeft')select(current-1)
  if(e.key==='ArrowRight')select(current+1)
})
select(0)
</script></body></html>"""

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--old',nargs='+',required=True,type=Path)
    parser.add_argument('--now',nargs='+',required=True,type=Path)
    parser.add_argument('--photos',type=Path)
    parser.add_argument('--revision',required=True)
    build(parser.parse_args())
