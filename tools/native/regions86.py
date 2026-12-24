"""Reversible regional partition of the unmodified campus props GLB.
Pass split/join/verify followed by an optional pack path. 'split' leaves the input alone; 'join' checks the
original SHA-256 before restoring the file used by the modelling tools.
"""
import gzip,json,struct,sys,math,hashlib
from collections import defaultdict
from pathlib import Path
here=Path(__file__).resolve()
web=here.parents[1] if here.parent.name=='performance86' else here.parents[2]/'dku-online'
pack=Path(sys.argv[2]) if __name__=='__main__' and len(sys.argv)>2 else web/'native/pack'
source=pack/'iris.bin'
index=pack/'iris86.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def split():
 data=source.read_bytes()
 campus=json.loads((pack/'campus.json').read_text())
 assert sha(data)==campus['assets']['iris.bin']['sha256']
 header=28+struct.unpack_from('<I',data,12)[0]
 doc=json.loads(data[20:header-8])
 rooms=campus['iris']
 views=doc['bufferViews'];acc=doc['accessors']
 assert len(doc['meshes'])==len(doc['nodes']) and doc['scenes'][0]['nodes']==list(range(len(doc['nodes'])))
 keys=[];cells=defaultdict(list);which=defaultdict(set);locs=[];spans={}
 for i,node in enumerate(doc['nodes']):
  k=node['name'];m=doc['meshes'][node['mesh']]
  assert k==m['name'] and len(m['primitives'])==1 and node['mesh']==i
  p=m['primitives'][0]
  attrs=p['attributes']
  assert set(attrs) in ({'POSITION','COLOR_0'},{'POSITION','COLOR_0','TEXCOORD_0'})
  aid=[attrs['POSITION'],attrs['COLOR_0'],p['indices']]+([attrs['TEXCOORD_0']] if 'TEXCOORD_0' in attrs else [])
  assert all(acc[t]['type']==a and acc[t]['componentType']==c and not acc[t].get('byteOffset') for t,(a,c) in zip(aid,[('VEC3',5126),('VEC4',5121),('SCALAR',5123),('VEC2',5126)]))
  a=acc[aid[0]]
  assert 'min'in a and 'max'in a and acc[aid[1]]['normalized']
  name=k[3:] if k.startswith('farfw') else k
  where=rooms['campus'].get(name,[])
  cell=None
  # Shared models, alternate appearances, mirror layers, user-facing signs,
  # animated assets and the east wing with a per-triangle query stay resident.
  if k.startswith('fw') and len(where)==1 and k in campus['relief36'] and not any(name in r for b,r in rooms.items() if b!='campus') and not k.startswith(('fw47','fw62East','fw68AB','fw63Island','fw67Academic','fwLetters','fwMirror','fwPath','fw60Net','fw69CourtMesh','fw67Wire','fw67Scrim')):
   x,y,z,s,rot=where[0];lo=a['min'];hi=a['max'];cx=(lo[0]+hi[0])*.5;cz=(lo[2]+hi[2])*.5
   X=x+(cx*math.cos(rot)+cz*math.sin(rot))*s;Z=z+(-cx*math.sin(rot)+cz*math.cos(rot))*s
   r=math.dist(lo,hi)*.5*abs(s)+4
   if r<94:
    cell=(math.floor(X/100),math.floor(Z/100))
    cells[cell].append((X,Z,r))
  keys.append(cell)
  for t in aid:
   v=views[acc[t]['bufferView']]
   assert 'byteStride' not in v and v['buffer']==0
   span=(v['byteOffset'],v['byteLength']);spans[acc[t]['bufferView']]=span;which[span].add(cell)
 assert len(spans)==len(views)
 groups=[None]+sorted(cells)
 ids={k:i for i,k in enumerate(groups)}
 paths=[bytearray(data[:header])]+[bytearray() for _ in groups[1:]]
 table={};stop=0;gaps=[]
 for off,size in sorted(which):
  assert off>=stop
  if off>stop:
   pad=data[header+stop:header+off]
   if pad.strip(b'\x00'):gaps.append([stop,len(paths[0]),len(pad)]);paths[0]+=pad
  owner=which[off,size];g=ids[next(iter(owner))]if len(owner)==1 else 0
  paths[g].extend(bytes((-len(paths[g]))%4))
  table[off,size]=[g,len(paths[g])]
  paths[g]+=data[header+off:header+off+size]
  stop=off+size
 assert header+stop==len(data)
 manifest={'version':1,'length':len(data),'sha256':sha(data),'header':header,'slots':[table[spans[i]] for i in range(len(views))],'nodes':[ids[k]for k in keys],'gaps':gaps,'chunks':[]}
 for i,k in enumerate(groups):
  name=f'iris86-{i:02d}.bin';(pack/name).write_bytes(paths[i])
  item={'file':name,'bytes':len(paths[i]),'sha256':sha(paths[i])}
  if k is not None:
   item['bounds']=[math.floor(min(t[j]-t[2] for t in cells[k])) for j in (0,1)]+[math.ceil(max(t[j]+t[2] for t in cells[k])) for j in (0,1)]
  manifest['chunks'].append(item)
 index.write_text(json.dumps(manifest,separators=(',',':')))
 print('zones',len(cells),'resident',keys.count(None),'core',len(paths[0]),'all',sum(map(len,paths)),'largest',max(map(len,paths[1:])))
 print('reversible',reassemble()==data)
def reassemble():
 m=json.loads(index.read_text())
 src=[]
 for c in m['chunks']:
  b=(pack/c['file']).read_bytes()
  if c.get('encoding')=='gzip':
   assert len(b)==c['wireBytes']
   b=gzip.decompress(b)
  assert len(b)==c['bytes']and sha(b)==c['sha256']
  src.append(b)
 off=m['header']
 out=bytearray(m['length']);out[:off]=src[0][:off]
 doc=json.loads(out[20:off-8])
 for (i,k),v in zip(m['slots'],doc['bufferViews']):
  size=v['byteLength'];pos=off+v['byteOffset']
  out[pos:pos+size]=src[i][k:k+size]
 for pos,k,size in m['gaps']:out[off+pos:off+pos+size]=src[0][k:k+size]
 assert sha(out)==m['sha256']
 return out
if __name__=='__main__':
 cmd=sys.argv[1]
 if cmd=='split':split()
 elif cmd=='join':
  out=reassemble()
  if source.exists() and sha(source.read_bytes())!=sha(out):raise SystemExit('Existing iris.bin differs, back it up first.')
  if not source.exists():source.write_bytes(out)
  print(len(out),sha(out))
 elif cmd=='verify':print(sha(reassemble()))
 else:raise SystemExit('Use split / join / verify')
