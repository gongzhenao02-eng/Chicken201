"""Inspect the streamed Web meshes at their actual placement. Array columns are x,y,z."""
import numpy as np,json,functools
from pathlib import Path
root=Path(__file__).resolve().parent.parent/'native'/'pack'
data=json.loads((root/'campus.json').read_bytes())
plants=data['iris']['campus']
regions=json.loads((root/'iris86.json').read_bytes())
@functools.lru_cache(8)
def chunk(i):
 return (root/regions['chunks'][i]['file']).read_bytes()
doc=json.loads(chunk(0)[20:regions['header']-8])
nodes={n['name']:n for n in doc['nodes']}
def arr(i):
 a=doc['accessors'][i];page,off=regions['slots'][a['bufferView']]
 k={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
 return np.frombuffer(chunk(page),dtype={5126:'<f4',5123:'<u2',5121:'u1'}[a['componentType']],count=a['count']*k,offset=off).reshape(-1,k)
def mesh(name,idx=0):
 m=doc['meshes'][nodes[name]['mesh']]['primitives'][0];att=m['attributes'];p=arr(att['POSITION']).astype(float)
 if idx is not None:
  x,y,z,s,r=plants[name][idx][:5];p*=s;p[:,[0,2]]=p[:,[0,2]]@np.array([[np.cos(r),-np.sin(r)],[np.sin(r),np.cos(r)]])
  p+=[x,y,z]
 return p,arr(att['COLOR_0']),arr(m['indices']).reshape(-1,3)
