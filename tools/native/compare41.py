"""Assemble a local review from intact PNGs captured by landscape_album.gd."""
import argparse
import base64
import html
from pathlib import Path
import struct

views=[
    ('avenue','天文台步道','夏日','沿中轴看小块石砖、两侧收边和树根下的种植圈。'),
    ('grove','北池花台','夏日','桥面的石材、排水带和抬高的树池共用日光。花带之间留出了通道。'),
    ('street','宿舍北路','夏日','近看路缘和嵌入地面的篦子。远处树带与楼影是艺术化补景。'),
    ('lawn','白云草坪','夏日','浅色曲面装置与草地相接，长椅落在石板上。'),
    ('lake','水上亭','夏日','观察檐口倒影与近岸水面。'),
    ('red','宿舍门厅','夏日','从相邻入口下方看立柱、门前铺装和门槛。'),
    ('autumn-gold','银杏道','秋 · 日落','银杏叶转金黄，远处的常绿树保留绿色。'),
    ('winter','天文台步道','冬日','落叶枝条、草地和石材分别响应季节。'),
    ('play-spawn-hud','南门出发','玩家 · 界面开启','出生点朝向校园。灯笼、花带和公告栏沿步道排列。'),
    ('play-hud','步行去天文台','玩家 · 界面开启','游戏视角保留角色、操作按钮与小地图。'),
    ('play-autumn-gold','秋日步道','玩家 · 日落','观察人物比例、脚下光圈与步道的关系。'),
    ('play-pond','北池过桥','玩家 · 夏日','从桥上看树池和水岸。'),
    ('play-red','宿舍门前','玩家 · 夏日','雨棚下的立柱分列门外两侧，门前留有通道。'),
    ('redcourt','宿舍庭院','夏日','上层外挑的红框玻璃体与底层通道。'),
    ('wet-rain','雨中步道','夏 · 小雨','低角度看砖缝和湿润路面的反光。'),
    ('grove-night','北池花台','夏 · 夜间','观察灯光、水面和沿岸的建筑轮廓。'),
]
parser=argparse.ArgumentParser()
parser.add_argument('out',type=Path)
parser.add_argument('baseline',type=Path)
parser.add_argument('current',type=Path,nargs='+')
parser.add_argument('--revision',required=True)
args=parser.parse_args()
def photo(file):
    raw=file.read_bytes()
    assert raw[:8]==b'\x89PNG\r\n\x1a\n'
    w,h=struct.unpack('>II',raw[16:24])
    assert w*5==h*8
    return (w,h),'data:image/png;base64,'+base64.b64encode(raw).decode()
slides=[]
items=[]
for label,title,time,caption in views:
    key=label+'-high.png'
    paths=[p/key for p in args.current if (p/key).is_file()]
    assert len(paths)<=1,key
    if not paths:continue
    size,now=photo(paths[0])
    old=args.baseline/key
    before=''
    if old.is_file():
        before_size,uri=photo(old)
        assert before_size==size
        before=f'<img class="before" src="{uri}" alt="V40 · {title}" loading="lazy"><span class="a">V40</span>'
    i=len(slides)
    slides.append(f"""<section data-title="{title}" data-caption="{caption}" data-time="{time}" data-compare="{int(bool(before))}" {"hidden" if i else ""}>
<img src="{now}" alt="V41 · {title}" loading="{'lazy' if i else 'eager'}">{before}<span class="b">V41</span>
</section>""")
    items.append(f'<button type="button" data-index="{i}"><em>{i+1:02d}</em>{title}<small>{time}</small></button>')
assert len(slides)>=8
page="""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DKU Online · V41 校园实机对照</title>
<style>
:root{color-scheme:light;--ink:#143b37;--paper:#f5f4ee;--grey:#586e66;--line:#c9d2cc;--pos:45%}
*{box-sizing:border-box}body{max-width:1510px;margin:0 auto;padding:24px 3vw 18px;background:var(--paper);font:15px/1.55 system-ui,"PingFang SC",sans-serif;color:var(--ink)}
header,.bar,.modes,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{padding-bottom:16px;border-bottom:1px solid var(--line)}
.brand{font:600 22px Georgia,serif;letter-spacing:-.3px}header small{letter-spacing:.12em;font:12px ui-monospace,monospace;color:var(--grey)}
h1{font:600 clamp(20px,2vw,30px)/1.3 "Songti SC",serif;margin:0}h1 small{font:13px system-ui;color:var(--grey);padding-left:14px}
.bar{padding:22px 0 18px;flex-wrap:wrap}
main{display:grid;grid-template-columns:minmax(0,1fr) 246px;gap:24px}
button{background:none;font:inherit;color:inherit;border:1px solid var(--line);border-radius:6px;padding:8px 13px;cursor:pointer}button:hover{background:#e2ebe7}button:focus-visible,input:focus-visible{outline:3px solid #d78935;outline-offset:2px}
button[aria-pressed=true],button.current{background:var(--ink);border-color:var(--ink);color:white}
.modes{gap:6px;font-size:14px}.screen{position:relative;aspect-ratio:8/5;overflow:hidden;border-radius:9px;background:#1c3934;isolation:isolate}
section,section img,section .before,.split,input{position:absolute;inset:0;width:100%;height:100%;margin:0}section img{object-fit:contain;user-select:none}
.before{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
.a,.b{position:absolute;top:15px;background:#142b29cf;color:#fff;border-radius:4px;padding:4px 11px;font:600 13px/1.5 system-ui}.a{left:15px}.b{right:15px}
.split{left:var(--pos);width:2px;background:white;box-shadow:0 0 4px #0005;pointer-events:none}
.split:after{content:'‹  ›';position:absolute;top:50%;left:1px;transform:translate(-50%,-50%);background:#fffffff2;font:bold 21px/38px Georgia;text-align:center;width:38px;border-radius:50%;white-space:pre;box-shadow:0 1px 9px #0003}
input{opacity:0;cursor:ew-resize;touch-action:pan-y}.screen:focus-within{outline:3px solid #d78935;outline-offset:3px}
nav{align-self:start;overflow:auto;flex-direction:column;justify-content:flex-start;gap:4px;max-height:min(55vw,740px);padding-right:4px}
nav button{width:100%;white-space:nowrap;text-align:left;border-color:transparent;border-radius:5px;padding:12px;font-size:15px}
nav small{float:right;opacity:.78;font-size:12px;padding-top:3px}em{font:italic 15px Georgia;color:#b37a38;margin-right:13px}.current em{color:#f8ca83}
figure{margin:0;min-width:0}figcaption{padding:12px 1px;display:flex;align-items:center;gap:16px;justify-content:space-between}#caption{margin:0}.keys{display:flex;gap:7px}.keys button{font-size:18px;padding:5px 12px}
footer{border-top:1px solid var(--line);padding:14px 0;color:var(--grey);font-size:12px;flex-wrap:wrap}code{font:11px ui-monospace,monospace}
@media(max-width:850px){main{display:flex;flex-direction:column;gap:2px}nav{flex-direction:row;overflow:auto;width:100%;margin:0 0 20px;max-height:none}nav button{width:auto;padding:10px 14px}nav small{display:block;float:none}header small{letter-spacing:0;font-size:10px}.modes button{font-size:12px;padding:8px 10px}figcaption{font-size:13px}body{padding-top:15px}}
</style></head><body>
<header><strong class="brand">DKU Online</strong><small>V41 &nbsp; / &nbsp; GODOT 4.8</small></header>
<div class="bar"><h1><span id="title"></span><small id="time"></small></h1>
<div class="modes"><button data-mode="0">V41 原图</button><button data-mode="1">拖动对比</button><button data-mode="2">V40 原图</button></div></div>
<main><figure>
<div class="screen">@SLIDES@<div class="split"></div><input type="range" min="0" max="100" value="45" aria-label="调整 V40 和 V41 的分界线"></div>
<figcaption><p id="caption" aria-live="polite"></p><div class="keys"><button aria-label="上一景" id="prev">←</button><button aria-label="下一景" id="next">→</button></div></figcaption>
</figure><nav aria-label="场景">@ITEMS@</nav></main>
<footer><div>Godot 游戏引擎直接截帧 · 高清档 · 对比图使用相同机位和季节 · 其余画面为 V41 单图</div><code>@REV@</code></footer>
<script>
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const views=all('section'),choices=all('nav button'),modes=all('.modes button'),range=$('input');
let idx=0,requested=1;
function move(value){
  document.documentElement.style.setProperty('--pos',value+'%');
  const left=views[idx].querySelector('.a');
  if(left)left.hidden=value<12;
  views[idx].querySelector('.b').hidden=value>88;
}
function paint(){
  const dual=views[idx].dataset.compare==='1',mode=dual?requested:0;
  modes.forEach((b,n)=>{b.hidden=!dual&&n!==0;b.setAttribute('aria-pressed',String(n===mode))});
  range.hidden=$('.split').hidden=mode!==1;
  move(mode===1?Number(range.value):mode===2?100:0);
}
function select(n){
  idx=(n+views.length)%views.length;
  views.forEach((el,i)=>el.hidden=i!==idx);
  choices.forEach((b,i)=>{b.classList.toggle('current',i===idx);b.setAttribute('aria-pressed',String(i===idx))});
  const data=views[idx].dataset;
  for(const k of ['title','time','caption'])$('#'+k).textContent=data[k];
  paint();
}
range.addEventListener('input',()=>move(Number(range.value)));
choices.forEach((b,n)=>b.onclick=()=>select(n));
modes.forEach((b,n)=>b.onclick=()=>{requested=n;paint()});
$('#prev').onclick=()=>select(idx-1);$('#next').onclick=()=>select(idx+1);
document.addEventListener('keydown',e=>{if(e.target===range)return;if(e.key==='ArrowRight')select(idx+1);if(e.key==='ArrowLeft')select(idx-1)});
select(0);
</script></body></html>"""
args.out.write_text(page.replace('@SLIDES@',''.join(slides)).replace('@ITEMS@',''.join(items))
                    .replace('@REV@',html.escape(args.revision)),encoding='utf-8')
print('PNG views',len(slides),'comparable',sum('class="before"' in s for s in slides))
