"""Autumn film 4–14, 23–27, 58–75, 95–100 s. Survey-relative infill.
Preserve the theatre of the grass; never seed a tree inside the centre rectangle.
"""
from spatial import *
from mesh83 import Frame,face,tint
from math import pi,cos,sin,hypot
from collections import defaultdict
from random import Random
from scipy.spatial import cKDTree
def build():
 rnd=Random(71287);u01=rnd.random
 new=defaultdict(list)
 prev=data.get('exterior87',{}).get('plantings',{})
 orig={n:(q[:-len(prev[n])] if n in prev and prev[n] else q)for n,q in plants.items()}
 trees=[(x,z,sc,n) for n,v in orig.items() if n.startswith('canopy') for x,y,z,sc,t in v]
 spots=[(x,z) for n in ['v38Ground','v38Hedge','v38Clipped','fwSedge','grass']for x,y,z,sc,t in orig[n]]
 path=np.array(data['loop83']['path'])
 ring=cKDTree((path-[u,v])/scale+[e,s])
 def plant(name,x,z,k,angle=None,y=0):
  new[name].append([round(float(x),4),y,round(float(z),4),round(k,4),round(angle if angle is not None else 6.283*u01(),4)])
 def lawn(x,z,r=.75):
  off=np.array([0,1,-1,0,0,.7,.7,-.7,-.7])*r;dz=np.array([0,0,0,1,-1,.7,-.7,.7,-.7])*r
  mask=field(x+off,z+dz)
  return mask[:,0].min()>158 and mask[:,1].max()<60 and height(x+off,z+dz)[:,0].max()<9 and ring.query((x,z))[0]>7.35
 def mulch(x,z,y,r):
  # Tree wells are slightly oval. Three irregular concentric bands, not a black decal.
  f=Frame((x,z),layer='F');last=None
  for a,c in [(.13,'584938'),(.46,'706047'),(.82,'746348'),(1.,'625a3b')]:
   ring=[f.p(cos(i*pi/8)*a*r,y+.009*(1-a),sin(i*pi/8)*a*r*.96)for i in range(16)]
   if last:
    for i in range(16):face([last[i-1],last[i],ring[i],ring[i-1]],tint(c,.88+.19*u01()),'F')
   last=ring
 def brace(x,z,k,angle):
  f=Frame((x,z),layer='M').sub(turn=angle)
  top=.94+.3*k
  f.post(0,0,top-.033,.083,.115,'454c3e',9)
  for j in range(3):
   b=f.sub(turn=2*pi/3*j)
   b.beam((.705,.011,0),(.048,top+.061,0),.052,'988164',.044)
   b.beam((.624,.137,0),(.661,.071,0),.058,'5c5446',.057,'F')
   b.beam((.088,top-.01,0),(.066,top+.037,0),.069,'3c4540',.068,'F')
   b.post(.714,0,.006,.116,.046,'6a6153',5)
  mulch(x,z,.026,.646)
 def add_tree(x,z,name,k,limit,stakes=False):
  if not lawn(x,z,1.02) or not walk(x,z):return False
  for obj in ('bench','lantern','fwWhiteLamp','fwGrate','fwFineTree'):
   if any((x-a)**2+(z-b)**2<(2.38 if obj=='bench' else 1.43)**2 for a,_,b,*_ in orig.get(obj,())):return False
  if min((x-p)**2+(z-q)**2 for p,q,_,_ in trees)<limit**2:return False
  rot=u01()*6.283
  plant(name,x,z,k,rot)
  trees.append((x,z,k,name))
  if stakes:brace(x,z,k,rot)
  return True
 # On the outside of the two paths. No tree on the crest or on the access to the tower.
 for d in [-1,1]:
  for j,z in enumerate([37.9,45.1,58.6,66.3,74.0,81.8]):
   kind=['canopy4','canopy2','canopy4','canopy3','canopy4','canopy2'][j]
   for dz in (0,1.4,-1.4,2.25):
    if add_tree(166.13+d*(25.82+.25*u01()),z+dz+.38*u01(),kind,.62+.164*u01(),4.81,True):break
 # Aerial shot: bright, narrow trunks in rows mix with established broadleaf crowns.
 for xx in [116.4,121.75,127.18]:
  for i in range(9):
   z=96.6+5.84*i
   add_tree(xx+.27*u01(),z+.43*u01(),'canopy3',1.22+.37*u01(),3.78)
 # Clusters follow planted edges, never crossing the campus loop, side paths or parking bays.
 for x0,x1,z0,z1,target,choices,separation in [
   (84,114,97,146,11,'03050',4.85),(89,119,162,178,6,'053',4.25),
   (217,244,163,176,7,'0350',4.2),(91,120,192,214,9,'00503',4.11),
   (211,247,191,217,10,'03053',4.29),(102,152,219,226,7,'003',4.14),
   (180,245,218,224,9,'030',4.21),(-309,-302,109,151,5,'005',4.19),
   (-253,-241,105,151,5,'005',4.25),(85,134,-70,-62,5,'404',4.01),
   (163,210,-70,-61,4,'404',4.12),(212,261,-72,-62,4,'045',4.17)]:
  count=0
  for _ in range(240):
   x=rnd.uniform(x0,x1);z=rnd.uniform(z0,z1)
   if add_tree(x,z,'canopy'+rnd.choice(choices),rnd.uniform(.77,1.285),separation):count+=1
   if count==target:break
 # Groundcovers stay within the site mask. Break up the silhouettes with low sprays and upright sedges.
 for x,z,k,n in trees:
  row=(-311<x<-242 and 100<z<155)
  riverside=80<x<247 and 162<z<228
  grove=85<x<130 and 90<z<147
  dorm=66<x<246 and -71.5<z<-58
  if not(row or riverside or grove or dorm):continue
  for j in range(4 if grove or row else 3):
   a=u01()*2*pi;d=.65+u01()*1.75
   xx,zz=x+d*cos(a),z+d*sin(a)
   if not lawn(xx,zz,.73) or min((xx-p)**2+(zz-q)**2 for p,q in spots)<.69:continue
   spots.append((xx,zz))
   if j<2:plant('v38Ground',xx,zz,rnd.uniform(.52,.837))
   else:plant('v41Meadow57Liriope' if j==2 else 'v41Meadow57Sorrel',xx,zz,rnd.uniform(.785,1.19),y=.008)
 # Pairs of grasses just under the shade line. Space out the plants enough to see the mulch.
 for name in list(new):
  if name.startswith('canopy'):
   for x,y,z,sc,rot in new[name]:
    if abs(x-166.13)<30 and z<90 and z>32:
     for n in range(4):
      a=rot+pi*(2*n+1)/3.8
      plant('v41Meadow57Sward',x+.538*cos(a),z+.538*sin(a),.75+.38*u01(),a,.024)
 # Two irregular belts beyond the south road. No walkable shore is added.
 for side in (-1,1):
  for row in [0,1,2]:
   for j in range(15):
    x=166.13+side*(26.63+5.6*j+1.98*(row%2)+u01()*1.3)
    z=261.9+row*7.32+1.84*u01()+.022*j*j
    if min((x-p)**2+(z-q)**2 for p,q,_,_ in trees)<3.85:continue
    name=rnd.choice(('canopy0','canopy0','canopy0','canopy5','canopy1' if row==2 else 'canopy0'))
    k=1.18+.59*u01()
    plant(name,x,z,k,y=-.085)
    trees.append((x,z,k,name))
  for j in range(4):
   plant('canopy3' if j%2==0 else 'canopy0',166.13+side*(10.1+.3*u01()),262.5+3.55*j,1.21+.21*u01(),y=-.07)
 return dict(new)
