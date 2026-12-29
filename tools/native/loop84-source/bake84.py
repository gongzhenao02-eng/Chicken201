"""Build shared streamed road geometry, collision cells, search, navigation and boot manifest."""
from places83 import *
import hashlib
from scipy.ndimage import label
web=Path('../native/pack')
def sha(b):return hashlib.sha256(b).hexdigest()
def write_asset(filename,raw):
 (web/filename).write_bytes(raw)
 if filename!='campus.json':s['assets'][filename]=dict(sha256=sha(raw),bytes=len(raw))
def target(item):
 key=item['id'];id='place:'+key;cn=item['cn'];en=item['en'];desc=item['note']
 x,z=item['p'];gx,gy=pixel(x,z)
 item.update(x=round(gx,3),y=round(gy,3))
 if key in ['south-gate','north-gate','west-gate']:return
 kw=' 外卖柜 取餐柜 外卖取餐 locker food pickup delivery' if 'pickup' in key else ' 校车 站点 shuttle bus' if key.endswith('stop')else ''
 search=(cn+' '+en+' 校园环路 campus loop '+kw).lower()
 t=s['targets'].setdefault(id,dict(id=id,kind='PLACE',doors=[],scene='campus',names=[]))
 t.update(cn=cn,title=en,label=en,caption='',summary=desc,keywords=search,search=search,x=round(gx,4),y=round(gy,4),source_url='https://newstatic.dukekunshan.edu.cn/dkumain/wp-content/uploads/mainsite/2023/10/Duke-Kunshan-University-Campus-Map-2023.pdf',source_label='昆山杜克大学校园地图')
 # Survey notes belong to the ring tour. Keep bilingual service guidance
 # for any existing destination while adopting the measured marker position.
 title=s['words'].setdefault('target.'+id+'.title',[cn,en])
 body=s['words'].setdefault('target.'+id+'.body',[desc,'Campus Loop · '+en+'. This model is a reconstruction.'])
 t.update(cn=title[0],title=title[1],label=title[1],summary=body[0])
 s['finder'][:]=[row for row in s['finder'] if row[0]!=id]
 terms=[cn,en.replace(' ','').lower(),'校园环路',*kw.split()]
 s['finder'].append([id,'PLACE','',terms,[*en.lower().split(),*terms],'|'+'|'.join(terms)])
def move():
 instances=s['iris']['campus']
 for n in list(instances):
  if n.startswith('fw49Asphalt'):del instances[n]
 # Retire duplicate drain, curb and utility overlays whose old support
 # surfaces were replaced, including the empty frame above the asphalt.
 for key in ('fw81134','fw81136','fw81137','fw82130'):
  instances.pop(key,None)
 for key in ('fw43Slot','fwGrate'):
  instances[key]=[q for q in instances[key] if not (-345<q[0]<-290 and -150.3<q[2]<-150)]
 # Preserve the planting behind the new edge and seat its roots in soil.
 for q in instances.get('fw81135',[]):
  q[2]=-227.06
  q[1]=-.204
 # Shift each tree with its trunk, limewash and separate root plates.
 shifts={xy:post_position(*xy) for xy in LAMPS}
 # Keep the lowest canopy skirts behind the walking line in the D arcade.
 shifts.update({(x,-227.079):(x,-226.77) for x in (168.45,186.98,198.927)})
 shifts.update({(-320.407,-147.417):(-316.7,-145.25),
                (-329.443,-145.812):(-328.5,-144.7),
                (51.617,-228.052):(51.617,-226.7),
                (62.118,-229.163):(62.118,-226.7)})
 for key,items in instances.items():
  if not (key.startswith(('canopy','fw43Root')) or key in
          ('fwLime','fw50Wash','fwFineTree','fwWhiteLamp','fw69TrackLamp','fw82128')):continue
  for q in items:
   xy=(q[0],q[2])
   if xy in shifts:q[0],q[2]=map(float,shifts[xy])
   elif key.startswith('fw43Root'):
    for (x,z),(u,v) in shifts.items():
     if abs(q[0]-x)<.55 and abs(q[2]-z)<.46:
      q[0],q[2]=round(q[0]+u-x,3),round(q[2]+v-z,3)
      break
 instances['fwZebra']=[q for q in instances['fwZebra'] if q[2]>-222]
 instances['fw63Ring0'][0][2]-=3.79
 # Move associated understory, crowns and trunk washes as a single planting, never remove a grove.
 for n,arr in instances.items():
  if not (n.startswith('canopy') or n in ('fw50Wash','v38Hedge','grass','v41Meadow57Sward','v41Meadow57Sorrel','v41Meadow57Liriope')):continue
  for q in arr:
   x,y,z=q[:3]
   if -376<x<-332 and 2<z<9:q[2]=round(12.82+(x%3.4),3)
   if 362<x<375 and -256<z<-233:q[0]=round(x+6.94,3)
   if abs(x-201)<3 and 216<z<223:q[0]=round(x+4.8,3)
   if abs(x-131)<3.5 and 222<z<226:q[0]=round(x-6.7,3)
   if 140.3<x<152.41 and -240.6<z<-236.9:q[2]=round(z-4.24,3)
   if -335.56<x<-330 and 13.1<z<25.3:q[0]=round(x-3.13,3)
   if 381.5<x<385.8 and 61.4<z<70.2:q[0]=round(x-2.05,3)
def bake():
 import curb84, horizon84, verge84
 move()
 curb84.surface();streetside();build_places()
 horizon84.build()
 iris=Path('iris84.bin')
 iris.replace(web/'iris.bin')
 with (web/'iris.bin').open('rb') as f:
  s['assets']['iris.bin']=dict(sha256=hashlib.file_digest(f,'sha256').hexdigest(),bytes=f.seek(0,2))
 verge84.grow()
 verge84.clear_walk()
 export(Path("loop83.bin"));write_asset('loop83.bin',Path('loop83.bin').read_bytes())
 g=grid.copy()
 # Only the three rebuilt pickup aprons are relieved. No automatic opening of buildings, canals or boundaries.
 def rect(x,z,a,b,w,l,val):
  i,j=np.rint(pixel(x,z)).astype(int);r=int((w+l)*k)+2
  yy,xx=np.mgrid[max(0,j-r):min(j+r+1,g.shape[0]),max(0,i-r):min(i+r+1,g.shape[1])]
  dx,dz=world(xx,yy);dx-=x;dz-=z
  pick=(abs(dx*a+dz*b)<=w)&(abs(-dx*b+dz*a)<=l);g[yy[pick],xx[pick]]=val
 for bounds in [(146.39,-237.75,1,0,5.32,2.11),(-330.59,21.08,.19,.982,3.34,1.81),(384.88,66,0,1,2.7,1.63)]:
  rect(*bounds,1)
 # Two original street trees stood in the extended vehicle lanes. Move their collision to the new verges.
 for x,z,newX in ((201,219.65,205.8),(133,224.9,126.3)):
  rect(x,z,1,0,1.87,2.12,1)
  rect(newX,z,1,0,1.02,1.02,0)
 for x,z in ((-367.1,3.5),(-360.1,5.),(-351.1,4.3),(-344.9,4.7),(-348.6,4.1),(-363,6.3)):
  rect(x,12.82+(x%3.4),1,0,.43,.43,0)
 rect(371.67,-236.45,1,0,1.65,1.65,1)
 rect(378.61,-236.45,1,0,.81,.81,0)
 # Match the five relocated hoops and the set-back trees. Keep the
 # faculty door and the full walking corridor connected.
 rect(-322.14,-145.18,1,0,3.20,.69,0)
 for x,z in ((-316.7,-145.25),(-328.5,-144.7),(51.617,-226.7),(62.118,-226.7)):
  rect(x,z,1,0,.48,.48,0)
 rect(*post_position(106.789,-228.754),1,0,.61,.61,0)
 for data in blocking:rect(*data,0)
 for i in sites: target(i)
 # V82 model collision was already conservative. Keep the old cells outside the surveyed rectangles.
 raw=np.packbits(g.flatten(),bitorder='little').tobytes();write_asset('campus.stand',raw)
 s['scenes']['campus']['sha256']=sha(raw)
 def px(q):return np.round(np.stack(pixel(*q.T),axis=1),4).tolist()
 h,w=g.shape
 route_t=np.linspace(0,L,round(L/.93),endpoint=False)
 route=walk(route_t)
 loop=px(route)
 driveCenter=px(at(route_t,mid(route_t)))
 walk_length=np.linalg.norm(np.diff(route,axis=0,append=route[:1]),axis=1).sum()
 if not .95*L<walk_length<1.05*L:raise ValueError(('invalid walk length',walk_length))
 N,nn=label(g,structure=np.ones((3,3)));start=N[round(s['spawn']['y']),round(s['spawn']['x'])]
 def check(x,y):
  xx,yy=round(x),round(y)
  return 'ok' if start and N[yy,xx]==start else 'blocked' if not g[yy,xx] else 'isolated'
 bad=[i['id'] for i in sites if check(i['x'],i['y'])!='ok']
 entrances=[]
 for door in s['doors']:
  a=door['outside'];entrances.append((door['id'],door['id'] in s['scenes']['campus']['doors'],check(a['x'],a['y'])))
 Path('door84.json').write_text(json.dumps(entrances))
 print('invalid',bad,[f for f in entrances if f[-1]!='ok'],flush=True)
 # Generate sparse shoe-height rows at half-metre resolution. Keep the old site-specific heights authoritative.
 rows={};columns={}
 def lift(x,z,h):
  bucket=columns.setdefault(round(z*2),{})
  u=round(x*2);bucket[u]=max(bucket.get(u,0),int(h))
 # Resolve each half-metre cell once at its actual centre. This avoids
 # leaking the high side of a curb into the asphalt on bends.
 import curb84 as curb
 knots=curb._knots()
 road,_,outer,inner=curb._profile(knots)
 sample=np.arange(0,L,.29)
 p,_,normal=uv(sample)
 points=p[:,None,:]+np.arange(-3.6,5.9,.29)[None,:,None]*normal[:,None,:]
 # Also sample the flared sections outside the historic 3.6 m half-width.
 apron=(sample>=1680)&(sample<=1780)
 outer_strip=p[apron,None,:]+np.arange(-6.35,-3.5,.29)[None,:,None]*normal[apron,None,:]
 pts=np.vstack((points.reshape(-1,2),outer_strip.reshape(-1,2)))
 pts=np.unique(np.rint(pts*2).astype(int),axis=0)*.5
 _,ids=tree.query(pts)
 t=ss[ids];p,h,n=uv(t)
 t=(t+np.sum((pts-p)*h,axis=1))%L
 p,h,n=uv(t)
 d=np.sum((pts-p)*n,axis=1)
 offset=d-np.interp(t,knots,road)
 left=np.interp(t,knots,curb.left_edge(knots))
 side=d<left
 offset=np.where(side,left-d,offset)
 grade=np.where(side,np.interp(t,knots,outer),np.interp(t,knots,inner))
 crown=.070+grade*(curb.CROWN-.070)
 ramp=np.minimum(.55,(garden(t)-edge(t)-STONE)*.46)
 surface=crown+(curb.CROWN-crown)*np.clip((offset-STONE)/ramp,0,1)
 surface=np.where((t>867.7)&(t<991.7)&(d>4.06),.113,surface)
 surface=np.where(offset<.175,curb.ASPHALT,surface)
 for table in tables:
  on=(abs(t-table)<.205)&(offset<-.17)&(d>curb.LEFT+.17)
  surface[on]=np.interp(abs(t[on]-table),[0,.092,.205],[.107,.107,.064])
 inside=(d>=left-STONE)&(d<=garden(t))
 for (x,z),hh in zip(pts[inside],np.rint(surface[inside]*1000)):lift(x,z,hh)
 for row,cols in columns.items():
  strips=[]
  for x,y in sorted(cols.items()):
   if strips and x==strips[-1][1]+1 and y==strips[-1][2]:strips[-1][1]=x
   else:strips.append([x,x,y])
  rows[row]=strips
 info=dict(meters=round(float(L),3),walkMeters=round(float(walk_length),2),path=loop,carriageway=driveCenter,sites=sorted(sites,key=lambda v:v['t']),counts=dict(counts),height=rows,changedCells=int((g!=source_grid).sum()))
 s['loop83']=info
 s['ring49']['supersededBy']='loop83'
 # Keep the NW record unlocated. Reclassify the confirmed placed marker via the official visitor map.
 s['perimeter'][0]['survey83']='Chuanshi Road / northeast of the pitch'
 s['perimeter'][-1]['survey83']='unplaced, no verified fourth public entrance'
 d=json.dumps(s,ensure_ascii=False,separators=(',',':')).encode()
 write_asset('campus.json',d)
 print('84',counts,'cells',info['changedCells'],'walk',info['walkMeters'],flush=True)
 checks={}
 t=np.arange(0,L,.1)
 for name,offset in [('center',0),('driving',mid(t)),('walk',ped(t)),('left',ped(t)-.41),('right',ped(t)+.41)]:
  x,z=at(t,offset).T;gx,gy=np.rint(pixel(x,z)).astype(int)
  checks[name]=dict(samples=len(t),blocked=int(sum(g[gy,gx]==0)),disconnected=int(sum(N[gy,gx]!=start)))
  print(name,checks[name],t[g[gy,gx]==0][:10])
 if bad or any(row[-1]!='ok' for row in entrances) or any(c['disconnected'] or c['blocked'] for c in checks.values()):
  raise ValueError('Broken loop or disconnected entrance')
 Path('stats84.json').write_text(json.dumps(dict(checks=checks,counts=counts,bad=bad,changed=info['changedCells'],walkMeters=info['walkMeters'],meters=info['meters'],entrances=entrances),ensure_ascii=False,indent=2))
if __name__=='__main__':bake()

