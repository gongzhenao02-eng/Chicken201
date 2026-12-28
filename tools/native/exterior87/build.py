"""Bake re-runnable video-survey layers into the existing shared GLB and scene manifest."""
import json,struct,hashlib,importlib,sys
import numpy as np
import aerial
from pathlib import Path
from mesh83 import groups,SMOOTH,DOWNLIGHT,READING_LIGHT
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

def lamp_field(p,markers,color,lamps):
 # Opaque LoopStone always writes alpha=1. Use the spare vertex byte for
 # local night fill. No extra textures, per-frame lights or shadow maps.
 low,high=p.min((0,1)),p.max((0,1))
 nearby=[(x,y,z,power) for x,y,z,power in lamps
         if low[1]<4.28 and low[0]-5<x<high[0]+5 and low[2]-5<z<high[2]+5]
 if not nearby:return
 x,y,z=p.reshape(-1,3).T
 weight=np.zeros_like(x)
 for u,h,v,power in nearby:
  mask=(y<4.28)&(abs(x-u)<5)&(abs(z-v)<5)
  if not np.any(mask):continue
  r2=(x[mask]-u)**2+(z[mask]-v)**2
  # The long diffusers cast broader pools than the little entry spots.
  pool=power*np.maximum(0.,1-r2/25.)**2
  weight[mask]=np.maximum(weight[mask],pool)
 weight[np.repeat(np.isin(markers,[DOWNLIGHT,READING_LIGHT]),4)]=1.
 color[:,3]=np.rint((1-weight)*255)

def bake(j,buf):
 def acc(a,typ,component,norm=False,pos=False):
  n=len(j['bufferViews']);j['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes))
  buf.extend(a.tobytes());buf.extend(bytes(-len(buf)%4))
  k=dict(bufferView=n,componentType=component,count=len(a),type=typ)
  if norm:k['normalized']=True
  if pos:k.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  j['accessors'].append(k);return len(j['accessors'])-1
 lamps=[(*np.mean(quad,axis=0),.79 if marker==READING_LIGHT else .37)
        for rows in groups.values() for quad,_,marker in rows
        if marker in (DOWNLIGHT,READING_LIGHT)]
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
  markers=np.asarray(ids)[idx]
  sm=np.repeat(markers==SMOOTH,4)
  if np.any(sm):
   pts,inv=np.unique(p.reshape(-1,3)[sm],axis=0,return_inverse=True)
   average=np.zeros_like(pts);np.add.at(average,inv.ravel(),normals[sm])
   average/=np.maximum(np.linalg.norm(average,axis=1,keepdims=True),.000001)
   normals[sm]=average[inv.ravel()]
  color=np.asarray(col,dtype=np.uint8)[idx].reshape(-1,4)
  if not mat:lamp_field(p,markers,color,lamps)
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
 added={name:[row.copy() for row in rows] for name,rows in added.items()}
 old=s.pop('exterior87',{})
 for name,rows in old.get('plantings',{}).items():
  assert table[name][-len(rows):]==rows
  del table[name][-len(rows):]
 aerial.register(table)
 from north_walk import register as north_walk
 from residence_court import register as residence_court
 from east_court import register as east_court
 from residence_entries import register as residence_entries
 north_walk(s)
 residence_court(s)
 east_court(s)
 residence_entries(s)
 from planting_edges import clear_meadow
 clear_meadow(s)
 # These two non-interactive frames sat in the middle of the bare
 # forecourt. The adjacent place and story triggers remain unchanged.
 boxes=s['scenes']['campus']['boxes']
 for shade in ('173e4a','264947','bc9b65','536a63'):
  boxes[shade][:]=[row for row in boxes[shade] if (row[0],row[2]) not in
                  ((179.9847,144.992),(174.7223,149.2976))]
 for name,rows in added.items():
  if rows:table[name].extend(rows)
 aerial.riverside(table)
 # F325–383. Match heights to the camera ray through each crown,
 # retaining shorter saplings, stations, bracing and trunk collars.
 for name in ('canopy0','canopy3','fwLime','fwFineTree','fw50Wash','ginkgo'):
  for row in table[name]:
   x,_,z,k,_=row
   if 209.<x<260. and 161.31<z<178.51:
    if k>1.29:row[3]=round(1.024+.084*(x%3.4),4)
    if abs(x-212.004)<.05:row[3]=round(k*1.098,4)
    if abs(x-224.068)<.05:row[3]=round(k*1.216,4)
    if abs(x-218.829)<.05:row[3]=round(k*1.511,4)
   # The trees at the bend already carry their absolute heights.
   # Only the smaller tree at the eastern tip needs the size correction.
   if 112.<x<114. and 163.15<z<163.72:row[3]=round(k*1.264,4)
 from spatial import collision
 grid,cells,opened=collision(added,table)
 aerial.recovery(s,cells)
 assert len(grid)==s['assets']['campus.stand']['bytes']
 check=hashlib.sha256(grid).hexdigest()
 s['exterior87']=dict(**info,plantings=added,closedCells=cells,openedCells=opened)
 (pack/'campus.stand').write_bytes(grid)
 s['assets']['campus.stand']['sha256']=check
 s['scenes']['campus']['sha256']=check
 print('Closed and opened stand cells',len(cells),len(opened),check[:12])
 f.write_text(json.dumps(s,separators=(',',':'),ensure_ascii=False))
if __name__=='__main__':
 names=['grove87','terrace87','sports87','axis87','banks87','aerial','fronts','west',
        'academic1227','east1227','homes1227','quad1227','grounds1227','north_walk','residence_court','east_court',
        'residence_entries']
 j,buf=get_source();parts={};added={}
 for name in names:
  if '--partial' in sys.argv and (not (base/(name+'.py')).is_file() or 'def build(' not in (base/(name+'.py')).read_text()): continue
  n=sum(map(len,groups.values()));m=importlib.import_module(name);result=m.build()
  if name=='grove87':added=result
  parts[name]=sum(map(len,groups.values()))-n
 asset,total=bake(j,buf);info=dict(frames=3129,flightFrames=1450,patchFaces=parts,triangles=total,tiles=len(groups),instances={n:len(a)for n,a in added.items()})
 print(asset,info)
 (base/'metrics.json').write_text(json.dumps(info,indent=2))
 refresh(root,asset,added,info)
 for x in sys.argv[1:]:
  if not x.startswith('--'):refresh(Path(x).resolve()/'pack',asset,added,info,True)
