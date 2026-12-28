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
open_grid.ravel()[data.get('exterior87',{}).get('openedCells',[])]=0
def collision(added,table):
 from flight import threshold,field_access,GROVE_POST,GROVE_BOARD,GROVE_BENCH,GROVE_YAW
 grid=open_grid.copy()
 from field_entries import approaches
 approaches(grid,data['anchor'],scale)
 # Remove only the old isolated bench, bed and post footprints. The
 # original tower buffers (x=160.1..171.7) and steps remain authoritative.
 for x0,x1,z0,z1 in ((138.57,159.21,140.62,147.87),(173.45,191.73,140.62,149.81)):
  grid[round(v+(z0-s)*scale):round(v+(z1-s)*scale)+1,
       round(u+(x0-e)*scale):round(u+(x1-e)*scale)+1]=1
 threshold(grid,data['anchor'],scale)
 field_access(grid,data['anchor'],scale)
 for name,pts in added.items():
  if not name.startswith('canopy'):continue
  for x,y,z,k,theta in pts:
   if z>255:continue
   cx=u+(x-e)*scale;cy=v+(z-s)*scale
   radius=.67 if 30<z<85 and 136<x<197 else .46
   for i in range(round(cx)-2,round(cx)+3):
    for j in range(round(cy)-2,round(cy)+3):
     if (cx-i)**2+(cy-j)**2<=(radius*scale)**2:grid[j,i]=0
 # Only the coping and sculpture feet occupy ground. The new island
 # encloses the old trunk cells and leaves both traffic lanes open.
 from fronts import MASTS, ISLAND, LIB_BEDS, SIGNS
 # F1178. Complete the raised bed up to the return of 07F.
 # Leave both paths and the corner approach open. No collision on
 # the flat edges of the small sign, only its posts and panel.
 grid[round(v+(16.04-s)*scale):round(v+(25.619-s)*scale)+1,
      round(u+(362.237-e)*scale):round(u+(366.816-e)*scale)+1]=0
 grid[round(v+(24.22-s)*scale):round(v+(31.307-s)*scale)+1,
      round(u+(355.136-e)*scale):round(u+(362.071-e)*scale)+1]=0
 # Raised planting and coping flank the LIB entrance. Leave the west
 # face of AD walkable up to the original screen (guest journals).
 for x0,x1,z0,z1 in LIB_BEDS:
  grid[round(v+(z0-s)*scale):round(v+(z1-s)*scale)+1,
       round(u+(x0-e)*scale):round(u+(x1-e)*scale)+1]=0
 # The old island is already removed with the previous closedCells.
 # Its neighbouring tree was part of the base walk mask. Restore just
 # that former stem on the west sidewalk and apply the new posts below.
 for x,z,rx,rz in [(-162.785,193.666,2.715,2.717)]:
  cx=u+(x-e)*scale;cy=v+(z-s)*scale
  for i in range(round(cx)-12,round(cx)+13):
   for j in range(round(cy)-15,round(cy)+16):
    if ((cx-i)/(rx*scale))**2+((cy-j)/(rz*scale))**2<=1.:grid[j,i]=1
 x1,z1,a,b=ISLAND
 from grounds1227 import ROUND
 xx,zz,rr=ROUND
 c0=round(u+(xx-e)*scale);r0=round(v+(zz-s)*scale)
 jj,ii=np.mgrid[r0-9:r0+10,c0-9:c0+10]
 solid=(e+(ii-u)/scale-xx)**2+(s+(jj-v)/scale-zz)**2 < (rr+.18)**2
 grid[jj[solid],ii[solid]]=0
 posts=[(x,z,.31,.31) for x,z in MASTS]+[(202.998,45.991,.393,.369)]
 # Only the old nine-by-five bench footprint is released. Keep
 # the neighbouring lantern cells and the adjacent square unchanged.
 # Test the new bench in local coordinates, including the backrest.
 col=round(u+(107.985-e)*scale)
 row=round(v+(124.899-s)*scale)
 jj,ii=np.mgrid[row-11:row+10,col-11:col+13]
 seat=(abs(ii-col)<=4)&(abs(jj-row)<=2)
 seat&=~((ii>=col+3)&(jj<=row+1))
 seat&=~((ii<=col-3)&(jj>=row+2))
 grid[jj[seat],ii[seat]]=1
 dx=e+(ii-u)/scale-GROVE_BENCH[0]
 dz=s+(jj-v)/scale-GROVE_BENCH[1]
 sa,ca=np.sin(GROVE_YAW),np.cos(GROVE_YAW)
 seat=(abs(dx*ca-dz*sa)<1.407)&(abs(dx*sa+dz*ca)<.711)
 grid[jj[seat],ii[seat]]=0
 posts.extend([(*GROVE_POST,.31,.31),(*GROVE_BOARD,.343,.343)])
 # Western kerb between the brook and the six nets.
 # Projected from the two stations in streets83.court_lamp and streetside.
 posts.extend((x,z,.322,.322)for x,z in ((-304.187,147.642),(-306.249,94.532)))
 from aerial import NORTH_LAWN,BOLLARDS,GATE_LIGHTS
 posts.extend((x,z,.342,.342) for x,z in BOLLARDS+GATE_LIGHTS)
 posts.extend((x,z,.496,.496) for x,z,k in NORTH_LAWN.values())
 posts.extend([(x,z,.84,.42) for x,z in SIGNS])
 posts.extend([(-167.572,188.09,.463,.624),(-168.762,192.974,.582,.582),
               (-168.023,185.731,.537,.537)])
 from aerial import ART_ORIGIN, ART_FEET
 posts.extend((ART_ORIGIN[0]+x,ART_ORIGIN[1]+z,.358,.358) for x,_,z in ART_FEET)
 # Low overhanging tubes are within head clearance on the lawn.
 posts.extend((359.169+.433*i,5.116-.123*i,.39,.38) for i in range(-2,3))
 posts.extend([(120.11,8.528,.88,1.955),(119.29,8.397,.76,.439)])
 for x,z,rx,rz in posts+[(x1,z1,a+.18,b+.18)]:
  cx=u+(x-e)*scale;cy=v+(z-s)*scale
  for i in range(round(cx)-15,round(cx)+16):
   for j in range(round(cy)-15,round(cy)+16):
    if ((cx-i)/(rx*scale))**2+((cy-j)/(rz*scale))**2<=1.:grid[j,i]=0
 from east1227 import ground
 ground(grid,data['anchor'],scale)
 from north_walk import collision as north_walk
 from residence_court import collision as residence_court, courtyard_trunks
 from east_court import collision as east_court
 from residence_entries import collision as residence_entries
 north_walk(grid,data['anchor'],scale,table)
 residence_court(grid,data['anchor'],scale)
 east_court(grid,data['anchor'],scale)
 residence_entries(grid,data['anchor'],scale)
 courtyard_trunks(grid,data['anchor'],scale,table)
 closed=np.flatnonzero(grid<open_grid).tolist()
 opened=np.flatnonzero(grid>open_grid).tolist()
 return np.packbits(grid,bitorder='little').tobytes(),closed,opened
