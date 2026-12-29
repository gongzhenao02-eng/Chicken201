import json,struct,gzip,sys
from pathlib import Path
def read(path,raw=False):
 f=open(path,'rb');key=f.read(2);f.seek(0)
 if key==b'\x1f\x8b':f=gzip.GzipFile(fileobj=f)
 if f.read(4)!=b'glTF':return {},None
 f.read(8);n=struct.unpack('<I',f.read(4))[0];f.read(4);j=json.loads(f.read(n));f.read(8)
 return j,(f.read() if raw else None)
if __name__=='__main__':
 for p in ['../native/pack/'+x+'.bin' for x in ('iris','shore','landmarks','horizon36','panes46')]+['websrc/assets/dku-campus-geometry.glb']:
  j,_=read(p)
  if not j:continue
  print(p,len(j['nodes']),len(j['meshes']),len(j.get('materials',[])),j.get('extensionsUsed'))
  with open(Path(p).stem+'-nodes.txt','w') as out:
   for i,x in enumerate(j['nodes']):
    m=j['meshes'][x['mesh']] if 'mesh' in x else {}
    print(i,x.get('name'),m.get('name'),str(x.get('translation',''))[:77],','.join(str(j.get('materials',[])[prim['material']].get('name')) if 'material' in prim else '' for prim in m.get('primitives',[]))[:95],file=out)
  with open(Path(p).stem+'-mats.txt','w') as out:
   for i,x in enumerate(j.get('materials',[])):print(i,x.get('name'),file=out)

