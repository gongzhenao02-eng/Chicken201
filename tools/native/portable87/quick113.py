"""Package the bilingual photo walk as a single offline HTML file.

Run after tools/native/build.py --v113 (images come from the Web release).
No game runtime, external scripts, account data or network dependencies.
"""
import json
import base64
from pathlib import Path

root = Path(__file__).resolve().parents[3]
src = root / 'dku-online/src/native87'
gallery = root / 'dku-online/native/gallery'
out = root / 'build/native/release/DKU-V113-Quick-Play.html'
out.parent.mkdir(parents=True, exist_ok=True)
names = [f'{i:02d}' for i in range(1, 21)] + [f'court{i}' for i in range(4)]
images = {f'gallery/{n}.webp': 'data:image/webp;base64,' + base64.b64encode(
    (gallery / f'{n}.webp').read_bytes()).decode() for n in names}
page, css, script = [(src / ('finder113.' + ext)).read_text(encoding='utf-8')
                     for ext in ('html', 'css', 'js')]
# The full campus and trail links have no destination in a one-file build.
page = page.replace('<a id="home" href="index.html">DKU Online</a>', '<span id="home">DKU Online</span>')
page = page.replace('<a id="trail" href="../hub/index.html#trails">校园路线册</a>', '<button id="trail"></button>')
page = page.replace('<link rel="stylesheet" href="finder113.css">', '<style>'+css+'''
dialog{color:var(--ink);background:#faf9f1;border:0;border-radius:10px;width:min(770px,94vw);padding:23px;max-height:88dvh}
dialog::backdrop{background:#062b33bc}
dialog h2{font:700 26px Georgia,serif}
dialog h3{margin:10px 0}
dialog p{margin:12px 0}
#returned{float:right;border:1px solid var(--line);border-radius:24px;padding:6px 15px;color:var(--jade)}
#roll{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(135px,100%),1fr));gap:9px}
#roll button{font-size:13px;text-align:left;line-height:1.4}
#roll img,#large{display:block;width:100%;height:auto;border-radius:4px;margin-bottom:5px}
#roll button[aria-pressed=true]{color:var(--jade);text-decoration:underline;text-underline-offset:4px}
#detail{margin:16px 0 19px}
#detail img{max-height:49vh;object-fit:contain;background:#143b40}
@media(max-width:470px){#roll{grid-template-columns:1fr 1fr}dialog{padding:15px}}
</style>''')
page = page.replace('<script defer src="finder113.js"></script>', '<meta name="theme-color" content="#0e363b">')
script = script.replace('dku.finder113.guest.v1', 'dku.finder113.pocket.v1')
script = script.replace("  $('home').href='index.html'+query;", '')
script = script.replace("  $('trail').href='../hub/index.html'+query+'#trails';", '')
script = script.replace("t('校园路线册','Campus walks')", "t('我的相册','My album')")
script = script.replace("const src='gallery/court'+n+'.webp';", "const src=images['gallery/court'+n+'.webp'];")
script = script.replace("file='gallery/'+String(id).padStart(2,'0')+'.webp';", "file=images['gallery/'+String(id).padStart(2,'0')+'.webp'];")
s = script.index("    const link=document.createElement('a')")
e = script.index('\n  }', s)
script = script[:s]+"""    button('actions',t('查看相册','Open album'),()=>album(id));"""+script[e:]
script = script.replace("if(e.target.closest('#bonus')", "if($('album').open||e.target.closest('#bonus')")
script = script.replace('function draw(){', """
function album(selected){
  const found=books.flatMap((b,i)=>chapters[i][1].slice(0,b.seen));
  $('albumName').textContent=t('我的相册','My album')+'  ·  '+found.length+' / 20';
  $('returned').textContent=t('返回','Back');
  $('detail').hidden=!found.length;
  $('collection').textContent=found.length?t('选择照片查看全景。','Select a photo to revisit the full view.'):t('答对第一题后，你找到的景色就会出现在这里。','Find your first location to add a view to this album.');
  $('roll').replaceChildren();
  function inspect(id){
    $('large').src=images['gallery/'+String(id).padStart(2,'0')+'.webp'];
    $('large').alt=$('locationName').textContent=pair(scenes[id][0]);
    $('observation').textContent=pair(scenes[id][1]);
    for(const el of $('roll').children)el.setAttribute('aria-pressed',String(Number(el.dataset.id)===id));
    $('album').scrollTop=0;
  }
  for(const id of found){
    const b=button('roll',pair(scenes[id][0]),()=>inspect(id));
    b.dataset.id=id;
    const i=new Image();i.alt='';i.loading='lazy';i.src=images['gallery/'+String(id).padStart(2,'0')+'.webp'];b.prepend(i);
  }
  $('album').showModal();
  if(found.length)inspect(selected||found.at(-1));
}
$('returned').onclick=()=>$('album').close();
$('trail').onclick=()=>album();
function draw(){""")
script = script.replace("'use strict';", "'use strict';\nconst images="+json.dumps(images,separators=(',',':'))+";")
assert '</script' not in script.lower()
assert 'index.html' not in script
page = page.replace('</body>', '''<dialog id="album" aria-labelledby="albumName">
<button id="returned"></button><h2 id="albumName"></h2>
<div id="detail"><img id="large" alt=""><h3 id="locationName"></h3><p id="observation"></p></div>
<p id="collection"></p><div id="roll"></div></dialog>
<script>''' + script + '</script></body>')
out.write_text(page, encoding='utf-8')
print(out.name, out.stat().st_size, 'bytes,', len(images), 'WebP images')
