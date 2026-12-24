from route83 import *
import scipy.ndimage as nd
from scipy.interpolate import CubicSpline
# Retain a connected walking strip on the campus-facing side.
def design(gr):
 q=np.linspace(0,L,round(L*3),endpoint=False)
 d=np.arange(1.6,6,.08)
 xx,zz=np.rint(pixel(*np.moveaxis(at(q[:,None],d),-1,0))).astype(int)
 safe=gr[zz,xx].astype(bool)
 lim=np.where(safe.all(1),5.9,d[np.argmin(safe,axis=1)])
 # Anticipate obstacles on both ends of a bend, with closed boundary conditions.
 lim=nd.minimum_filter1d(lim,7,mode='wrap')
 lim=np.minimum(5.63,lim-.18)
 for n in range(1,48):
  lim=np.minimum(lim,np.minimum(np.roll(lim,-1),np.roll(lim,1))+.083)
 mid=np.minimum(4.58,lim-.5)
 mid=nd.gaussian_filter1d(mid,4,mode='wrap')
 # Variable width on the constrained sections, retaining the old collision cells.
 width=np.minimum(.91,np.maximum(.44,lim-mid+.02))
 def fit(y):return CubicSpline(np.r_[q,L],np.r_[y,y[0]],bc_type='periodic')
 return fit(mid),fit(width)
grid=stand("original/campus.stand")
ped,spread=design(grid)
def walk(t,r=0):return at(t,ped(t)+r)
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

