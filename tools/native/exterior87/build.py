"""Bake re-runnable video-survey layers into the existing shared GLB and scene manifest."""
import json,struct,hashlib,importlib,sys
import numpy as np
from pathlib import Path
from mesh83 import groups
from survey import root
base=Path(__file__).resolve().parent
keys=['nodes','meshes','accessors','bufferViews']
def get_source():
 raw=(root/'loop83.bin').read_bytes()
 assert raw[:4]==b'glTF' and len(raw)==struct.unpack_from('<I',raw,8)[0]
 size=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+size]);buf=bytearray(raw[28+size:])
 prev=j['asset'].setdefault('extras',{}).get('video87')
 if prev:
  for name in keys:del j[name][prev[name]:]
  del j['scenes'][0]['nodes'][prev['scene']:]
  del buf[prev['offset']:]
 else:
  j['asset']['extras']['video87']={**{k:len(j[k]) for k in keys},'scene':len(j['scenes'][0]['nodes']),'offset':len(buf)}
 # Shorten only the old scenic hedge that would otherwise cross the top deck and canal.
 for node in j['meshes']:
  if not node['name'].startswith('H'):continue
  for surf in node['primitives']:
   a=j['accessors'][surf['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']]
   p=np.frombuffer(buf,dtype='<f4',count=a['count']*3,offset=v['byteOffset']).reshape(-1,3)
   x,y,z=p.T
   front=(abs(x-166.13)<27.2)&(z>262)&(z<301)&(y>.2)&(y<3.)
   bank=(abs(x-166.13)<155)&(z>282.6+np.maximum(0,abs(x-166)-28)*.085)&(z<312.)&(y>.2)&(y<3.)
   p[front|bank,1]=-.265
   a.update(min=p.min(0).tolist(),max=p.max(0).tolist())
 return j,buf

def bake(j,buf):
 def acc(a,typ,component,norm=False,pos=False):
  n=len(j['bufferViews']);j['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes))
  buf.extend(a.tobytes());buf.extend(bytes(-len(buf)%4))
  k=dict(bufferView=n,componentType=component,count=len(a),type=typ)
  if norm:k['normalized']=True
  if pos:k.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  j['accessors'].append(k);return len(j['accessors'])-1
 total=0
 for (tag,mat),rows in sorted(groups.items()):
  assert mat in (0,2)
  xyz,col,ids=zip(*rows);p=np.asarray(xyz,dtype='<f4');a=p.mean(1)
  assert np.isfinite(p).all() and p.shape[1:]==(4,3)
  # Keep adjacent faces together to make the existing 96-triangle clipping ranges effective.
  idx=np.lexsort((a[:,2],np.floor(a[:,0]/6)));p=p[idx]
  normal=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);norms=np.linalg.norm(normal,axis=1)
  if min(norms)<1.e-9:raise ValueError((tag,p[norms.argmin()]))
  normal/=norms[:,None]
  normals=np.repeat(normal,4,axis=0)
  sm=np.repeat(np.asarray(ids)[idx]==-84,4)
  if np.any(sm):
   pts,inv=np.unique(p.reshape(-1,3)[sm],axis=0,return_inverse=True)
   average=np.zeros_like(pts);np.add.at(average,inv.ravel(),normals[sm])
   average/=np.maximum(np.linalg.norm(average,axis=1,keepdims=True),.000001)
   normals[sm]=average[inv.ravel()]
  color=np.repeat(np.asarray(col,dtype=np.uint8)[idx],4,axis=0)
  # Keep the first triangle when a three-corner cap is represented by a repeated last point.
  ids=np.arange(len(p))[:,None]*4+[0,1,2,0,2,3]
  ar=np.cross(p[:,2]-p[:,0],p[:,3]-p[:,0]);mask=np.column_stack((np.ones(len(p),bool),np.linalg.norm(ar,axis=1)>1e-9))
  ids=ids.reshape(-1,2,3)[mask].ravel();total+=len(ids)//3
  # Merge identically shaded vertices; leave the normal splits on hard corners.
  v=np.column_stack((p.reshape(-1,3),normals,color))
  v,inv=np.unique(v,axis=0,return_inverse=True);ids=inv.ravel()[ids]
  small=len(v)<65535
  at=dict(POSITION=acc(v[:,:3].astype('<f4'),'VEC3',5126,pos=True),NORMAL=acc(v[:,3:6].astype('<f4'),'VEC3',5126),COLOR_0=acc(v[:,6:].astype('u1'),'VEC4',5121,True))
  seq=acc(ids.astype('<u2' if small else '<u4'),'SCALAR',5123 if small else 5125)
  name=tag+'_V87_'+str(mat)
  j['scenes'][0]['nodes'].append(len(j['nodes']))
  j['nodes'].append(dict(name=name,mesh=len(j['meshes'])))
  j['meshes'].append(dict(name=name,primitives=[dict(attributes=at,indices=seq,material=mat)]))
 j['buffers'][0]['byteLength']=len(buf)
 raw=json.dumps(j,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4)
 b=struct.pack('<4sIIII',b'glTF',2,28+len(buf)+len(raw),len(raw),0x4e4f534a)+raw+struct.pack('<I4s',len(buf),b'BIN\0')+buf
 (root/'loop83.bin').write_bytes(b)
 return dict(sha256=hashlib.sha256(b).hexdigest(),bytes=len(b)),total

def refresh(pack,asset,added,info,native=False):
 f=pack/'campus.json';s=json.loads(f.read_bytes())
 s['sourceAssets86' if native else 'assets']['loop83.bin']=asset
 table=s['iris']['campus']
 old=s.pop('exterior87',{})
 for name,rows in old.get('plantings',{}).items():
  assert table[name][-len(rows):]==rows
  del table[name][-len(rows):]
 for name,rows in added.items():
  if rows:table[name].extend(rows)
 from spatial import collision
 grid,cells=collision(added)
 assert len(grid)==s['assets']['campus.stand']['bytes']
 check=hashlib.sha256(grid).hexdigest()
 s['exterior87']=dict(**info,plantings=added,closedCells=cells)
 (pack/'campus.stand').write_bytes(grid)
 s['assets']['campus.stand']['sha256']=check
 s['scenes']['campus']['sha256']=check
 print('Blocked trunk cells',len(cells),check[:12])
 f.write_text(json.dumps(s,separators=(',',':'),ensure_ascii=False))
if __name__=='__main__':
 names=['grove87','terrace87','sports87','axis87','banks87']
 j,buf=get_source();parts={};added={}
 for name in names:
  if '--partial' in sys.argv and (not (base/(name+'.py')).is_file() or 'def build(' not in (base/(name+'.py')).read_text()): continue
  n=sum(map(len,groups.values()));m=importlib.import_module(name);result=m.build()
  if name=='grove87':added=result
  parts[name]=sum(map(len,groups.values()))-n
 asset,total=bake(j,buf);info=dict(frames=3129,patchFaces=parts,triangles=total,tiles=len(groups),instances={n:len(a)for n,a in added.items()})
 print(asset,info)
 (base/'metrics.json').write_text(json.dumps(info,indent=2))
 refresh(root,asset,added,info)
 for x in sys.argv[1:]:
  if not x.startswith('--'):refresh(Path(x).resolve()/'pack',asset,added,info,True)
