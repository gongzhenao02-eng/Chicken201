from pathlib import Path
import base64,gzip,hashlib,json,mimetypes,shutil,os
from concurrent.futures import ThreadPoolExecutor
src=Path("../native")
dest=Path("portable/native")
dest.mkdir(exist_ok=True,parents=True)
parts=dest/'data'
parts.mkdir(exist_ok=True)
CHUNK=4*1024*1024
def make(file):
 rel=file.relative_to(src).as_posix()
 typ={'glb':'model/gltf-binary','bin':'application/octet-stream','stand':'application/octet-stream'}.get(file.suffix[1:],mimetypes.guess_type(str(file))[0] or 'application/octet-stream')
 keys=[]
 with open(file,'rb') as f:
  while (raw:=f.read(CHUNK)):
   compressed=gzip.compress(raw,compresslevel=6,mtime=0)
   zipped=len(compressed)<len(raw)-20
   data=compressed if zipped else raw
   key=('z' if zipped else 'b')+hashlib.sha256(data).hexdigest()[:24]
   keys.append(key)
   path=parts/(key+'.js')
   if not path.is_file():path.write_bytes(b'window.DKU82.receive("'+key.encode()+b'","'+base64.b64encode(data)+b'");\n')
 return (rel,[file.stat().st_size,typ,keys])
def package():
 files=[src/'../assets/dku-campus-geometry.glb',src/'ab/academic.glb',src/'ab/grounds.jpg',src/'starry93.webp']
 files.extend(sorted((src/'gallery94').glob('*')))
 for d in ['pack','npc-director/assets']:
  for file in sorted((src/d).rglob('*')):
   if not file.is_file() or file.name=="iris.bin":continue
   if file.suffix in {'.bin','.json','.stand','.glb'} or file.stem in {'magnolia','site57','relief57'}:
    files.append(file)
   else:
    destfile=dest/file.relative_to(src)
    destfile.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(file,destfile)
 for folder in ['design','gallery','community','tablet','score118']:
  shutil.copytree(src/folder,dest/folder,dirs_exist_ok=True)
 for name in ['style.css','npc-director/portraits.webp','lab/style.css','ab/welcome.jpg','ab/guide.css','ab/LICENSE-flag-icons.txt']:
  out=dest/name
  out.parent.mkdir(exist_ok=True,parents=True)
  shutil.copyfile(src/name,out)
 for file in (src/'../vendor').glob('*LICENSE*'):
  shutil.copyfile(file,dest/file.name)
 with ThreadPoolExecutor(max_workers=4) as pool:
  manifest=dict(pool.map(make,files))
 (dest/'files.js').write_text("window.DKU82Files="+json.dumps(manifest,ensure_ascii=True,separators=(',',':'))+";\n")
 print(len(manifest),'resources',len(list(parts.iterdir())),'pieces')
if __name__=='__main__':package()
