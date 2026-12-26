"""Create an offline student desk in a single HTML file from Campus Lite.

The browser loads no remote fonts or scripts. Navigation to a user-chosen
resource website is still possible. All schedules and drafts are local.
"""
from pathlib import Path
from zipfile import ZipFile
import base64, json, mimetypes, re, sys

out = Path(__file__).resolve().parents[3]/'build/native/release'


def change(text, old, new):
    if old not in text:
        raise ValueError('Re-audit Pocket adapter for ' + old[:64])
    return text.replace(old,new)


def js(value):
    # In particular, protect embedded markup and literal closing script tags.
    return json.dumps(value, ensure_ascii=False, separators=(',',':')).replace('<',r'\u003c')


def pocket(archive, destination):
    with ZipFile(archive) as z:
        def text(key):return z.read(key).decode('utf-8')
        def data(key):
            mime=mimetypes.guess_type(key)[0] or 'image/webp'
            return 'data:'+mime+';base64,'+base64.b64encode(z.read(key)).decode()
        images={name:data('assets/'+file+'.jpg') for name,file in {
          'campus':'campus-wide','avenue':'avenue-desktop','water':'stop-water',
          'community':'stop-community','library':'stop-library','sports':'stop-sports'}.items()}
        images['atlas']=data('native/pack/atlas.png')
        for key in z.namelist():
            if key.startswith('native/gallery/') and key.endswith('.webp'):
                images[Path(key).stem]=data(key)
        html=text('hub/index.html')
        if 'data-lite114' not in html:raise ValueError('Use the Campus Lite archive')
        html=re.sub(r'<script defer [^>]*></script>|<link rel="stylesheet" [^>]*>','',html)
        html=change(html,'<head>','''<head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'self' about:; base-uri 'none'; form-action 'none'">''')
        html=change(html,'</head>','<style>'+text('design/bridge112.css')+text('hub/hub.css')+'''
#pocket-finder {padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none}
#pocket-finder iframe {display:block;border:0;width:100%;height:100%}
body:has(#pocket-finder[open]) {overflow:hidden}
</style></head>''')
        quiz=text('native/finder113.html')
        quiz=change(quiz,'<link rel="stylesheet" href="finder113.css">','<style>'+text('native/finder113.css')+'</style>')
        quiz=change(quiz,'<script defer src="finder113.js"></script>','')
        finder=text('native/finder113.js')
        finder=change(finder,"new URLSearchParams(location.search).get('lang')","parent.Hub.en?'en':'zh'")
        finder=change(finder,"'gallery/court'+n+'.webp'","parent.DKUImages['court'+n]")
        finder=change(finder,"'gallery/'+String(id).padStart(2,'0')+'.webp'","parent.DKUImages[String(id).padStart(2,'0')]")
        finder=change(finder,"'../hub/index.html'+query+'#","'#")
        finder=change(finder,"try{history.replaceState(null,'','?lang='+t('zh','en'));}catch{}","")
        finder+="""
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(!a)return;
 e.preventDefault();parent.pocketNavigate(a.getAttribute('href'));
});
"""
        quiz=change(quiz,'</body>','<script>'+finder+'</script></body>')
        assets={Path(k).name:text(k) for k in z.namelist() if k.startswith('hub/') and
                k.endswith(('.js','.css')) and Path(k).stem not in {'daily116','hub','offline116','worker116','finder113'}}
        atlas=change(assets['atlas114.js'],"script.src='map-data114.js';document.head.append(script);","window.pocketLoad('map-data114.js').then(script.onload,script.onerror);")
        atlas=change(atlas,'../native/pack/atlas.png',"""'+window.DKUImages.atlas+'""")
        assets['atlas114.js']=atlas
        boot=change(text('hub/hub.js'),"'trails','offline116','home'","'trails','home'")
        start=boot.index("    const css=name.endsWith('.css');",boot.index('  function fetchAsset('))
        end=boot.index('  const resourceProfile=',start)
        boot=boot[:start]+'''    const load=window.pocketLoad(name.endsWith('.css')?name:name+'.js');
    requests.set(name,load);return load;
  }
'''+boot[end:]
        prefix="""
(()=>{
  const raw=RAW;
  const images=window.DKUImages={};
  // Keep a single short URL per image so cards don't duplicate base64 strings
  // in HTML. Decode each local asset only on its first use.
  for(const key of Object.keys(raw)){
    Object.defineProperty(images,key,{configurable:true,get(){
      const [meta,bytes]=raw[key].split(',');
      const body=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([body],{type:meta.slice(5,-7)}));
      Object.defineProperty(images,key,{value:url});
      delete raw[key];return url;
    }});
  }
  Object.defineProperty(images,'gate',{get(){return images.avenue;}});
  const source=SOURCES;
  window.pocketLoad=async name=>{
    if(!Object.hasOwn(source,name))throw Error('Missing module '+name);
    const tag=document.createElement(name.endsWith('.css')?'style':'script');
    tag.textContent=source[name];document.head.append(tag);delete source[name];
  };
  const quiz=QUIZ;
  const dialog=document.getElementById('pocket-finder');
  window.pocketNavigate=hash=>{dialog.close();location.hash=hash;};
  dialog.onclose=()=>dialog.replaceChildren();
  document.addEventListener('click',e=>{
    if(!e.target.closest('a[href="#field-notes"]'))return;
    e.preventDefault();
    const view=document.createElement('iframe');
    view.title=Hub.en?'Where on Campus?':'看图猜校园';
    view.srcdoc=quiz;
    dialog.replaceChildren(view);dialog.showModal();view.focus();
  });
})();
"""
        prefix=prefix.replace('SOURCES',js(assets)).replace('QUIZ;',js(quiz)+';').replace('RAW;',js(images)+';')
        scripts=[text('design/bridge112.js'),prefix,boot]
        assert all('</script' not in part.lower() for part in scripts)
        footer='<dialog id="pocket-finder"></dialog>\n'+'\n'.join('<script data-surface="hub">'+part+'</script>' for part in scripts)
        html=change(html,'</body>',footer+'</body>')
        destination.write_text(html,encoding='utf-8')
        print('Pocket',destination.name,len(images),'local images',len(assets),'lazy modules',destination.stat().st_size,'bytes')


if __name__=='__main__':
    pocket(out/'DKU-V118-Campus.zip',Path(sys.argv[1]) if len(sys.argv)>1 else out/'DKU-V118-Pocket.html')
