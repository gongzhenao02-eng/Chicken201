from route83 import *
import scipy.ndimage as nd
from scipy.interpolate import CubicSpline
STONE=.321
# Retired poles, legacy tree buffers and the four lamp bases being repositioned.
# Use surveyed seeds instead of hard-coded component IDs. A merged or enlarged
# footprint is never cleared without review. No generic opening of small islands.
RETIRED=((55,-230,6),(86,-230,6),(117,-230,6),(173,-230,3),
         (213,-230,4),(241,-230,3),(62,-229,49),(73,-230,27),
         (-320,-147,48),(-273.5,-148.9,46),(-249.3,-146.2,49),
         (106.79,-228.75,6),(283.79,-228.75,6),(-287.05,-148.29,7))
# Stationary lamps occupy the furnishing strip, never the vehicle envelope.
FIXED=((159.417,-229.31,2),(186.831,-229.31,2),
       (203.926,-229.31,2),(245.248,-229.31,2))
LAMPS=((70.789,-228.780),(106.789,-228.754),(283.793,-228.752),(-287.047,-148.294))

def corridor_layers(source):
 labels,_=nd.label(source==0,structure=np.ones((3,3)))
 sizes=np.bincount(labels.ravel())
 def footprints(records):
  ids=[]
  for x,z,size in records:
   i,j=np.rint(pixel(x,z)).astype(int)
   ident=labels[j,i]
   if not ident or sizes[ident]!=size:
    raise ValueError(('survey footprint changed',x,z,size,sizes[ident]))
   ids.append(ident)
  return np.isin(labels,ids)
 walkable=source.copy()
 walkable[footprints(RETIRED)]=1
 structural=walkable.copy()
 structural[footprints(FIXED)]=1
 return walkable,structural

def design(gr):
 # Fit one periodic envelope around permanent buildings and planters. Limit
 # changes to 7 cm/m and ease both ends so tiny raster steps never reach paint.
 q=np.linspace(0,L,round(L*10),endpoint=False)
 d=np.arange(1.6,5.65,.05)
 xx,zz=np.rint(pixel(*np.moveaxis(at(q[:,None],d),-1,0))).astype(int)
 safe=gr[zz,xx].astype(bool)
 limit=np.where(safe.all(1),5.49,d[np.argmin(safe,axis=1)]-.065)
 # The brick walk along the north arcade ends flush at z=-227.898.
 limit=np.where((q>=859)&(q<=1000),5.24,limit)
 limit=nd.minimum_filter1d(limit,59,mode='wrap')
 step=.07*L/len(q)
 # Periodic distance transform with an absolute-value cost, two linear scans.
 a=np.tile(limit,3)
 def forward(y):
  x=step*np.arange(len(y))
  return np.minimum.accumulate(y-x)+x
 eased=forward(forward(a)[::-1])[::-1][len(q):2*len(q)]
 # The legacy grid includes a body buffer. Keep the full buffer for
 # walking; fit the outer paver into up to 14 cm of the setback.
 margin=.14*np.clip((5.24-eased)/1.6,0,1)
 far=nd.gaussian_filter1d(np.maximum(2.66,eased+margin),28,mode='wrap')
 # Accommodate small width changes on the garden side. Move the vehicle edge
 # only for a sustained pinch. Reserve at least 4.22 m of usable asphalt.
 right=np.clip(3.12-.87*np.maximum(0.,5.24-far),1.11,3.12)
 right=nd.gaussian_filter1d(right,24,mode='wrap')
 half=(far-right-STONE)*.5
 # Through line may be off-centre in the furnishing strip. Keep the ±41 cm
 # probes past standing lights while retaining clearance to the planted edge.
 shift=np.clip(np.minimum((q-841)/18,(1018-q)/18),0,1)
 shift=shift**2*(3-2*shift)
 # Bias the line away from planters at the tightest corners.
 center=far-half+.39*shift-.075*np.clip((1.49-2*half)/.21,0,1)
 def fit(y):return CubicSpline(np.r_[q,L],np.r_[y,y[0]],bc_type='periodic')
 return fit(center),fit(half),fit(right),fit(far)

source_grid=stand("original/campus.stand")
grid,structural=corridor_layers(source_grid)
ped,spread,edge,garden=design(structural)
def walk(t,r=0):return at(t,ped(t)+r)
def post_position(x,z):
 t,_=station(x,z)
 d=garden(t)+.82 if x==106.789 else edge(t)+STONE+.17
 return tuple(np.round(at(t,d),3))
for x,z in LAMPS:
 x,z=post_position(x,z)
 a,b=np.rint(pixel(x,z)).astype(int)
 jj,ii=np.mgrid[b-2:b+3,a-2:a+3]
 dx,dz=world(ii,jj)
 mask=(abs(dx-x)<.32)&(abs(dz-z)<.32)
 grid[jj[mask],ii[mask]]=0
if __name__=='__main__':
 print('width',np.percentile(ped(ss),[0,2,5,10,30,50,90,100]))
 for r in [0,.27,-.27,.41,-.41]:
  x,z=walk(ss,r).T;xx,zz=np.rint(pixel(x,z)).astype(int)
  bad=grid[zz,xx]==0;print(r,bad.sum(),ss[bad][:15])
 for t1 in range(0,2200,200):
  a=ss[(ss>=t1)&(ss<t1+200)]
  print(t1,'%.2f'%min(ped(a)),len(a[ped(a)<3.6])/5)
 print('tree locations')
 for k,a in s['iris']['campus'].items():
  if not a or not (k.startswith('canopy')or k in ['v38Hedge','fwLime','fwFineTree','fwWhiteLamp','fw50Wash']):continue
  vals,idx=tree.query(np.array(a)[:,[0,2]]);print(k,len(a),sum(vals<2.9),sum(vals<4.9))
 print('links')
 for x,z in [(147,-233),(-328,-6),(-324,12),(-296,91),(-366,-118),(-225,-154),(390,-49),(390,63),(390,90),(390,14),(-46,-155),(138,158),(199,158),(-238,204),(-164,175),(78,161)]:print(x,z,np.round(station(x,z),1))

