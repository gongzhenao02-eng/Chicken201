from survey import *
from PIL import Image
plan=np.asarray(Image.open(root/'site57.png'))
relief=np.asarray(Image.open(root/'relief57.png'))
cfg=data['scenes']['campus']; h,w=cfg['h'],cfg['w']
open_grid=np.unpackbits(np.fromfile(root/'campus.stand',dtype=np.uint8),bitorder='little')[:h*w].reshape(h,w)
u,v,e,s=data['anchor'];scale=data['meterScale']
def field(x,z):return plan[np.int32(768+z*2.5),np.int32(1024+x*2.5)]
def height(x,z):return relief[np.int32(960+z*3),np.int32(1280+x*3)]
def walk(x,z):return open_grid[np.int32(v+.5+(z-s)*scale),np.int32(u+.5+(x-e)*scale)]
if __name__=='__main__':
 print(plan.shape,relief.shape)
 for z in [54,78,87,92,96,100,114,118,124,135,144,150,155,160,165,170,174,181,195,203,212,216,220,224,228]:
  x=np.arange(85,251,.4); g=field(x,z);grass=(g[:,0]>169)&(g[:,1]<90)
  seg=np.where(np.diff(np.r_[False,grass,False]))[0].reshape(-1,2)
  print(z,' '.join('%s-%s'%(round(x[a]),round(x[b-1]))for a,b in seg if b-a>5))
 for n in ['v41Meadow57Sward','v41Meadow57Sorrel','v41Meadow57Liriope','v38Clipped','v38Ground','v38Hedge','fwFineTree','fwLime','fwSedge','bed1','grass']:
  a=plants[n];p,c,i=mesh(n,None);print(n,len(a),a[0],p.min(0).round(2),p.max(0).round(2),len(i))
# Undo only the cells set by the previous run before computing an identical build.
open_grid.ravel()[data.get('exterior87',{}).get('closedCells',[])]=1
def collision(added):
 grid=open_grid.copy()
 for name,pts in added.items():
  if not name.startswith('canopy'):continue
  for x,y,z,k,theta in pts:
   if z>255:continue
   cx=u+(x-e)*scale;cy=v+(z-s)*scale
   radius=.67 if 30<z<85 and 136<x<197 else .46
   for i in range(round(cx)-2,round(cx)+3):
    for j in range(round(cy)-2,round(cy)+3):
     if (cx-i)**2+(cy-j)**2<=(radius*scale)**2:grid[j,i]=0
 # The road on each side of the raised island stays open. Keep the 3.3 m opening under the black beam.
 for x,z,rx,rz in [(-139.6,187.4,4.83,6.38),(69,5.3,.46,.46),(69,9.8,.46,.46)]:
  cx=u+(x-e)*scale;cy=v+(z-s)*scale
  for i in range(round(cx)-15,round(cx)+16):
   for j in range(round(cy)-15,round(cy)+16):
    if ((cx-i)/(rx*scale))**2+((cy-j)/(rz*scale))**2<=1.:grid[j,i]=0
 idx=np.where((grid!=open_grid).ravel())[0]
 return np.packbits(grid,bitorder='little').tobytes(),idx.tolist()
