"""Autumn film 4–14, 23–27, 58–75, 95–100 s. Survey-relative infill.
Preserve the theatre of the grass; never seed a tree inside the centre rectangle.
"""
from spatial import *
from terrace87 import river92
from flight import GROVE_BOARD,GROVE_POST,GROVE_YAW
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
  # IMG_8994 / 9006: slender dark stakes, banded close to the trunk.
  # Keep the three legs inside the tree well, including their foot plates.
  f.post(0,0,top-.033,.074,.135,'45483f',9)
  for j in range(3):
   b=f.sub(turn=2*pi/3*j)
   b.beam((.598,.004,0),(.092,top+.044,0),.039,'705e4b',.037)
   b.beam((.548,.134,0),(.578,.061,0),.045,'514c40',.044,'F')
   b.beam((.119,top-.02,0),(.096,top+.036,0),.052,'3c4540',.05,'F')
   b.post(.601,0,-.017,.083,.032,'524d40',5)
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
 # F35, F353, F640: uninterrupted central lawn. Skip the former
 # 12 tree/brace draws (including 3 rejected placements) so all
 # independently surveyed beds keep their exact original seed.
 for _ in range(12*(4+3*16)+3*3):u01()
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
 # Preserve the riverbank sequence after omitting the associated tufts.
 for _ in range(12*4):u01()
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
   # Keep draw count independent of the number of coincident stems.
   x=160.62+side*(16.25+.38*u01())
   z=265.7+4.39*j
   k=1.08+.22*u01()
   if min(hypot(x-p,z-q) for p,q,_,_ in trees)<3.1:
    u01()
    continue
   plant('canopy3' if j<2 else 'canopy0',x,z,k,y=1.29 if j>1 else 0.)
   trees.append((x,z,k,'canopy3' if j<2 else 'canopy0'))
 rnd=Random(1158582);u01=rnd.random
 # F454, F582, F1158. Stakes in small paved tree pits across the court.
 # Leave the AD to VC line of travel and both landing axes clear.
 for i,x in enumerate((207.15,212.47,217.82,223.13,234.32,239.72)):
  for j,z in enumerate((98.41,103.53,108.66,113.78,118.88)):
   if j==4 and i in (0,1,2,4):continue
   if i>=4 and j%2:continue
   if not walk(x,z) or ring.query((x,z))[0]<7.4:continue
   if any(hypot(x-a,z-b)<3.58 for a,b,_,_ in trees):continue
   k=.541+u01()*.228
   r=u01()*6.283
   plant('canopy4',x,z,k,r)
   trees.append((x,z,k,'canopy4'))
   f=Frame((x,z),layer='M')
   f.rect(0,0,1.317,1.317,.015,'685d4e')
   f.rect(0,0,1.199,1.199,.019,'534c40')
   brace(x,z,k,r)
 # Additional independent flight pass. Keep the seeds of retained beds.
 rnd=Random(962102);u01=rnd.random
 for j in range(9):
  for i in range(8):
   x,z=89.25+5.265*i+rnd.uniform(-.39,.38),96.73+j*5.91+rnd.uniform(-.31,.31)
   add_tree(x,z,'canopy3',1.608+.37*u01(),3.54)
 # F778: dark paths, two rows of whitewashed trees and the middle group
 # in the far half of the lawn. The east half frames the small sculpture.
 def alley(x,z,k,kind,bed=False):
  if not walk(x,z) or min(hypot(x-p,z-q) for p,q,_,_ in trees)<3.41:return
  plant(kind,x,z,k,y=.054)
  plant('fw50Wash',x,z,min(k,1.23),y=.054)
  trees.append((x,z,k,kind))
  if bed:
   for j in [-2,-1,0,1,2]:
    plant('v38Ground',x+j*.92,z+u01()*.84-.77,.582+u01()*.273,y=.042)
 for i in range(11):
  alley(56.32+6.27*i,21.67+u01()*.59,1.377+u01()*.308,'canopy4' if i%3 else 'canopy0',True)
 for x,z in [(41.5,4.6),(46.62,9.61),(50.34,5.21),(55.48,8.64),(62.23,4.91),(67.11,10.19),(71.34,7.42)]:
  alley(x,z,1.114+u01()*.38,'canopy6' if x<62 else 'canopy4')
 # Low whitewash visible through the leafless part of the west stand.
 def white(x,z,k,base=.014,narrow=False):
  f=Frame((x,z),layer='L')
  h=1.649+u01()*.44
  dye=tint('ded7bd',.89+.1*u01())
  # F035/236/353/1431. The lower wash follows the narrow stems
  # beneath the table of rusty twigs. Leave the river landing alone.
  if narrow:
   f.post(0,0,base,h*.847,.088*k,dye,9,.073*k)
  else:
   f.post(0,0,base,h,.132*k,dye,7,.108*k)
 for x,z,k,kind in trees:
  if 87.<x<130. and 93.<z<146. and (kind=='canopy3' or kind=='canopy0' and k>1.47):
   white(x,z,k,narrow=kind=='canopy3')
 # First seconds of the flight: four thin trunks on the raised lawn,
 # a pendulous crown at the east waterline and darker rounded masses
 # immediately beside the landing. Retain the level centre crossing.
 for x,z,k in [(154.31,278.44,1.576),(157.71,279.04,1.141),(164.1,280.27,.93),(167.16,277.32,1.268)]:
  plant('canopy3',x,z,k,y=1.296)
  white(x,z,k,1.3)
 for x,z,k in [(184.28,280.98,1.61),(137.52,281.23,1.76),(112.43,284.28,1.6),(217.,282.6,1.3)]:
  plant('canopy1',x,z,k)
  trees.append((x,z,k,'canopy1'))
 # The additional belts follow the north edge of the canal, and the
 # south edge of the street. No trunks in the water or on the asphalt.
 def border(x,z,kind,k,clearance):
  if any(abs(x-i)<5.3 for i in (131.37,166.11,200.9)) and z<252:return
  if min(hypot(x-p,z-q) for p,q,_,_ in trees)<clearance:return
  plant(kind,x,z,k)
  trees.append((x,z,k,kind))
 for i in range(124):
  x=-309.+i*5.33+u01()*.97
  z=252.95-.0514*x+.006*max(0.,-x)
  if not 136.2<x<185.34:
   for j in range(3):
    a=x+j*1.47;b=z+16.46+j*6.113+u01()*1.42
    if abs(a-160.62)<21. or 272.04<b<274.63 and 86<a<233:continue
    if 14.<a<322. and b>281.4+max(0.,abs(a-166)-28)*.085:continue
    border(a,b,rnd.choice(('canopy0','canopy0','canopy5','canopy0','canopy1' if j==2 else 'canopy4')),1.43+u01()*.61,4.27)
  if x< -273 or x>321:continue
  b=238.32-.0512*x+.029*max(0.,-x)-.000025*max(0.,-x)**2
  a=b-2.83-u01()*1.45
  # A staggered edge on the stand mask can trap a lone cell between
  # the bank and a trunk. Keep a full metre clear to the south.
  if not all(walk(x+dx,a+dz) for dx,dz in [(0.,0.),(-.6,.94),(.6,.94),(0.,1.04)]):continue
  if height(x,a)[0]>8 or ring.query((x,a))[0]<7.49:continue
  border(x,a,'canopy1' if i%9==0 else 'canopy0',1.02+u01()*.475,4.23)
 # F035: closely spaced vertical crowns just inside the waterway.
 for i in range(7):
  for j in range(3):
   a,b=111.72+i*2.35+.3*u01(),215.47+j*3.46+.31*u01()
   if walk(a,b) and height(a,b)[0]<8 and ring.query((a,b))[0]>7.41:border(a,b,'canopy5',1.79+u01()*.38,2.12)
 # F1410. Dense planted frontage, with three clear strips at the
 # perpendicular walk, the two service doors and the parking aprons.
 # The last stem and all feet must clear the res-south transverse walk.
 for x,z,k in [(265.77,-103.12,.99),(265.98,-111.72,.83),
               (266.18,-120.31,.964),
               (264.54,-155.45,.97),
               (264.69,-178.77,.918),
               (258.02,-150.73,.807),(250.81,-150.77,.86)]:
  # The small gap between the facade and the end of a rack does
  # not have space for a full tripod; cover it with groundcover only.
  if 263.9<x<265.16 and (-171.9<z<-157.73 or -139.66<z<-125.13):continue
  angle=u01()*6.283
  plant('canopy0' if x>265. or x<263. else 'canopy4',x,z,k,angle)
  brace(x,z,k,angle)
 from planting_edges import track_grade
 soil=track_grade()
 for a,b,x in [(-139.91,-134.85,264.02),(-131.7,-125.54,264.05),
               (-124.22,-102.52,265.594),(-176.421,-165.891,264.944),
               (-162.657,-157.945,264.944),(-157.26,-152.84,265.88)]:
  for i in range(int((b-a)*1.135)):
   z=a+.39+i*.882
   dx=.337 if x<265.1 else .91
   for sign in (1,-1):
    if x<265.1 and sign==1:continue
    xx=x+dx*sign+.309*(u01()-.5)
    base=min(soil(xx+u,z+v) for u,v in ((0,0),(.52,0),(-.52,0),(0,.52),(0,-.52)))
    plant('v38Ground',xx,z,.579+.286*u01(),y=round(base-.018,4))
    if i%2==0:
     # F1383/1410. The planted return by the racks is continuous.
     # Keep both service door openings and the rack aisle clear.
     tight=(-139.68<z< -125.118 or -171.824<z< -157.834)
     k=.254+.151*u01()
     if abs(z+133.175)>1.49 and abs(z+164.194)>1.49:
      if tight:
       xx=263.994 if z> -150. else 264.706
      plant('v38Clipped',xx,z,k*(1.344 if tight else 1.514),y=round(soil(xx,z)-.015,4))
 # F1178-1227: dark perennial mass below the bare shoots; a low
 # clipped edge separates it from both parallel walks. Keep the
 # cross-passage to the building open at x318..322.
 for a,b in [(281.81,316.19),(323.83,361.41)]:
  for j in range(round((b-a)/1.339)):
   x=a+1.339*j
   for z in (17.78,21.89,23.21):
    plant('v38Ground',x,z+.583*(u01()-.5),.746+u01()*.282,y=.024)
    if z>21. and j%3!=1:plant('v38Clipped',x+.242,z,.257+.286*u01())
   if x>295. and x<359.3 and not 318.<x<326.:
    plant('v38Ground',x,-5.368+.223*u01(),.914+.117*u01(),y=.086)
 for i in range(39):
  x=355.841+1.024*(i%6)
  z=24.158+i//6*1.225+.246*u01()
  if z>29.138:continue
  plant('v38Ground',x,z,.897+.23*u01(),y=.032)
  if i%5:plant('v41Meadow57Liriope',x,z+.36,1.325+u01()*.659,y=.046)
  if i%4==0:plant('v38Clipped',x,z,.418+.217*u01())
 # A narrow banner and small lamp head repeat along both beds.
 # No invented words, marks or portraits on the cloth.
 for x,z in [(361.705,16.715),(345.8,16.78),(330.17,16.737),
             (361.668,-4.821),(344.95,-4.782),(329.107,-4.825)]:
  f=Frame((x,z),layer='M')
  f.post(0,0,0.,3.89,.042,'c9ceca',7,.03)
  sign=1. if z<0. else -1.
  f.box(0,3.388,.307*sign,.064,.044,.651,'bac1bc')
  f.box(0,3.332,.684*sign,.174,.087,.26,'858e91','cfd0c8')
  f.box(0,3.275,.684*sign,.148,.057,.193,'ede6cd')
  f.box(0,2.824,0,.054,.036,1.012,'afb6ad')
  for q in (-1,1):
   f.box(0,2.17,q*.273,.026,.646,.431,'4c6489' if q<0 else '353f59')
   f.box(.016,2.231,q*.273,.006,.062,.426,'afb3ac',layer='F')
 # F1088-1106. Translucent staked crowns interspersed with the
 # existing old trees. Each brace follows the corresponding trunk.
 for x,z,tree,k in [
    (-176.87,165.91,'canopy0',1.134),(-172.08,160.31,'canopy0',1.323),
    (-169.233,165.31,'canopy3',1.232),(-166.241,163.738,'canopy0',1.375),
    (-163.861,165.124,'canopy3',1.135),(-161.918,163.308,'canopy3',1.191),
    (-133.172,164.261,'canopy3',1.233),(-131.27,160.229,'canopy3',1.203),
    (-125.709,165.838,'canopy0',1.267),(-119.957,165.186,'canopy0',1.514)]:
  yaw=u01()*6.283
  plant(tree,x,z,k,yaw)
  plant('fw50Wash',x,z,k,yaw)
  brace(x,z,1.86*k,yaw)
 # F928 / 941 / 958 and the left frame edge in F986 / 1016.
 # The light paving links the two rows. Leave the west door axis,
 # bicycle parking, approach along z=52.6 and round covers clear.
 for x,z,k,tree in [(25.19,33.89,.757,'canopy4'),(17.358,43.658,.809,'canopy4'),
                   (26.826,44.184,.761,'canopy4'),(18.41,62.594,.893,'canopy4'),
                   (26.30,62.594,.861,'canopy0')]:
  yaw=6.283*u01()
  plant(tree,x,z,k,yaw,.056)
  plant('fwFineTree',x,z,k*1.12,yaw,.054)
 # Only the inboard north row was missing a brace on its second trunk.
 for x,z,k in ((16.769,-29.124,.79),(16.797,-47.738,.73),(17.562,34.096,.834)):
  plant('fwFineTree',x,z,k,2.35,.046)
 # Complement the four corrected positions opposite the research
 # institute. The thin pair on the near side is distinct in F928.
 for x,z,k,tree in [(5.319,-45.359,1.146,'canopy2'),(-29.397,-44.749,1.432,'canopy0')]:
  yaw=6.283*u01()
  plant(tree,x,z,k,yaw)
  plant('fwFineTree',x,z,k,yaw)
  mulch(x,z,.031,.68)
 for x,z,k in [(-87.47,79.94,1.774),(-92.597,77.671,1.903),
               (-99.182,79.016,1.814),(-107.77,79.141,1.681),(-113.1,78.94,1.752),
               (-122.33,79.996,1.675),(-96.43,90.424,1.392),(-104.16,90.551,1.587),
               (-113.147,90.509,1.682),(-122.824,90.471,1.373)]:
  plant('canopy0',x,z,k)
  mulch(x,z,.032,.88)
 # F1141/1158/1177. Grove along the north side of the AD and the
 # open path between the trees and the reflective wall. Ends inferred
 # from the cross-view of the entry district and the unbroken east walk.
 for j,x in enumerate((204.84,210.72,216.18,221.45,227.09,232.34,238.08,244.19,250.63)):
  z=22.614+.235*cos(j*2.22)
  k=1.251+u01()*.386
  plant('canopy0' if j%3 else 'canopy4',x,z,k)
  white(x,z,k,.057)
  mulch(x,z,.078,.679)
  for t in range(-2,3):
   plant('v38Ground',x+.94*t,z+.62+u01()*.597,.594+.235*u01(),y=.046)
 # F1178/1203/1227. Raised verge extends past the last sapling
 # to the abutment of the stone forecourt. Keep the west end
 # short of the cross-passage to the residence. Separate seed so
 # this adjustment never moves the stems of the other courts.
 rnd=Random(39435);u01=rnd.random
 f=Frame((0.,0.),layer='M')
 for x,z,k in [(360.241,30.184,1.171),(355.992,28.83,1.12)]:
  yaw=u01()*6.283
  plant('canopy4',x,z,k,yaw)
  plant('fw50Wash',x,z,1.19*k,yaw)
  brace(x,z,k,yaw)
 for j in range(9):
  for i in range(4):
   x=362.364+i*1.073+.423*u01()
   z=16.634+j*1.022+.411*u01()
   plant('v38Ground',x,z,.726+u01()*.328,y=.041)
   if i==3 or j in (0,8):continue
   if i==0 or (j%4==2 and i==1):
    plant('v38Clipped',x,z,.347+.295*u01(),y=.069)
   if i>0:
    for q in range(3):
     plant('v41Meadow57Liriope',x+.633*u01(),z+.53*u01(),1.891+.886*u01(),y=.061)
 for q in range(20):
  plant('v41Meadow57Liriope',358.+q*.323,24.28+1.023*u01(),1.534+.841*u01(),y=.051)
 for i in range(4):
  f.box(363.17+i*1.058,.005,16.068,1.046,.2,.173,tint('7a7b76',.96+.08*u01()))
 for i in range(9):
  f.box(366.844,.004,16.693+i*1.058,.165,.2,1.044,tint('75766e',.96+.08*u01()))
 for i in range(5):
  f.box(362.361+i*.979,.004,25.598,.971,.2,.139,tint('6e726a',.96+.08*u01()))
 # Three crowns overlap on the far green. The crossing at x271..275
 # separates the trunks from the lawn with the open sculpture.
 for x,z,k,name in ((269.64,7.309,1.974,'canopy0'),(265.42,9.315,1.233,'canopy4'),
                    (266.413,4.318,1.285,'canopy0'),(276.928,18.219,1.49,'canopy4'),
                    (269.488,-6.94,1.24,'canopy0')):
  plant(name,x,z,k)
  plant('fw50Wash',x,z,k if name=='canopy0' else 1.05*k)
  mulch(x,z,.03,.76)
 for j in range(18):
  x=264.14+2.298*(j%3)+u01()
  z=2.486+(j//3)*1.445+.608*u01()
  plant('v38Ground',x,z,1.06+.278*u01())
 # Low freestanding information panel. The narrow edge and both feet
 # can be tracked through the gate in the last frames. Text unreadable.
 a=Frame((359.169,5.116),(.962,-.273),layer='M')
 for q in (-1,1):
  a.box(q*.893,.006,0,.029,1.971,.032,'222623')
  a.box(q*.893,.006,.468,.033,.039,1.031,'242926')
  a.box(q*.893,.006,-.466,.034,.037,.994,'242926')
 a.box(0,.015,.926,1.821,.037,.035,'282e29')
 a.box(0,.015,-.948,1.821,.037,.035,'282e29')
 a.box(0,1.675,0,1.823,.322,.031,'3b4140')
 a.box(0,1.692,.017,1.793,.284,.024,'c5c8bd')
 # F004/035/093. Close the last gaps up to the visible bank. Keep
 # the blue jogging strip, the landing and the adjacent steps clear.
 rng=Random(46093)
 for side in (-1,1):
  for j in range(18):
   x=160.62+side*(22.08+3.675*j+rng.uniform(-.53,.53))
   bank=river92(x)
   z=bank-rng.uniform(1.42,2.66)
   if min(hypot(x-p,z-q) for p,q,_,_ in trees)<2.53:continue
   name='canopy5' if j>10 and side==1 else 'canopy0'
   k=rng.uniform(1.67,1.94)
   plant(name,x,z,k,rng.uniform(0,6.28),y=-.042)
   trees.append((x,z,k,name))
 # The public road is on the far side of the canal in F060..125.
 # These stems remain outside the walkable map.
 for row in range(2):
  for j in range(108):
   x=-325.+3.624*j+1.44*row+rng.uniform(-.69,.69)
   z=252.95-.0514*x+.006*max(0.,-x)+14.57+5.12*row+rng.uniform(-.36,.34)
   if min(hypot(x-p,z-q) for p,q,_,_ in trees)<3.36:continue
   name=rng.choice(('canopy0','canopy0','canopy5'))
   k=rng.uniform(1.82,2.26)
   plant(name,x,z,k,rng.uniform(0,6.28),y=-.063)
   trees.append((x,z,k,name))
 # The two narrow beds outside B alternate with crossings to the
 # rooms at ground level. The central footpath remains unobstructed.
 from aerial import COURT_BEDS
 for left,right,z,w in COURT_BEDS:
  for j in range(round((right-left)/1.77)):
   x=left+1.+1.736*j
   plant('v38Ground',x,z+rng.uniform(-.142,.142),rng.uniform(.744,.938),rng.uniform(0,6.28),y=.074)
   for k in (-1,1):
    plant('v41Meadow57Liriope',x+.32*k,z+k*.893,rng.uniform(.676,1.073),rng.uniform(0,6.28),y=.078)
 for x,z,k in ((225.832,-139.251,.826),(239.412,-139.397,.826),
               (247.476,-139.311,.794),(254.891,-139.472,.814)):
  yaw=rng.uniform(0,6.28)
  plant('canopy0',x,z,k,yaw,y=.052)
  plant('fwFineTree',x,z,k,yaw,y=.052)
 # Existing track-side beds. Restrict infill to the planted side of
 # the ring. Keep the pedestrian crossings and door slots in view.
 for x,z,k in ((265.188,-111.022,.874),(265.292,-118.712,.846),
               (265.414,-157.861,.798),(265.282,-171.226,.876),
               (265.332,-177.228,.859),(260.984,-146.905,.824),
               (252.247,-146.897,.99)):
  if min(hypot(x-p,z-q) for p,q,_,_ in trees)<2.42:continue
  yaw=rng.uniform(0,6.28)
  # The first pass has already planted three stations on the east
  # side of B. Avoid a second trunk 0.9 m from an existing support.
  if min((hypot(x-p,z-q) for name,rows in new.items() if name.startswith('canopy')
          for p,_,q,_,_ in rows),default=1.e4)<2.38:continue
  # On C, the bicycle hardstand begins at x=265.237. Keep stems off it.
  if -171.824<z< -157.834:x=264.879
  plant('canopy0',x,z,k,yaw,y=.007)
  plant('fwFineTree',x,z,k,yaw,y=.034)
 # F060–125. A partly shaded line of crowns between the pale
 # reflection and the public street, with intermittent views of cars.
 # The narrow margin is outside the walk mask and ends at the bridges.
 for j in range(85):
  x=-316.6+j*4.537+rng.uniform(-.548,.548)
  if j%12==4 or 7<j<11:continue
  # Stop short of the public side path at the last walkable cell.
  x=min(x,63.91)
  z=252.95-.0514*x+.006*max(0.,-x)-1.205
  k=1.247+.62*max(0.,min(1.,(-x-52.)/116.))+rng.uniform(-.184,.234)
  if min(hypot(x-p,z-q) for p,q,_,_ in trees)<3.2:continue
  name=rng.choice(('canopy0','canopy0','canopy5'))
  plant(name,x,z,k,rng.uniform(0,6.28),y=.039)
  trees.append((x,z,k,name))
 # Close the flanks of the tree belt where the waterline turns away.
 # Keep the sky and the gap behind the four small landing trees open.
 for side in (-1,1):
  for j in range(14):
   x=160.62+side*(24.1+4.393*j+rng.uniform(-.68,.68))
   z=river92(x)-rng.uniform(2.54,7.31)
   if min(hypot(x-p,z-q) for p,q,_,_ in trees)<3.39:continue
   name='canopy1' if j==3 and side==1 else 'canopy0'
   k=rng.uniform(1.76,2.33)
   plant(name,x,z,k,rng.uniform(0,6.28),y=.014)
   trees.append((x,z,k,name))
 # Low crowns below the two flanking canopies. Keep sight lines
 # between their stems, and the blue edge of the landing clear.
 for side in (-1,1):
  for j in range(28):
   x=160.62+side*(22.4+2.415*j+rng.uniform(-.463,.463))
   if side==-1 and (j%5<2 or 4<j<10):continue
   z=river92(x)-rng.uniform(.89,2.27)
   k=rng.uniform(.372,.693) if side==-1 else rng.uniform(.563,.899)
   if min(hypot(x-p,z-q) for p,q,_,_ in trees)<1.63:continue
   plant('canopy5',x,z,k,rng.uniform(0,6.28),y=-.095)
   trees.append((x,z,k,'canopy5'))
 # F266, 294, 320. Crossings of the high crowns along the south
 # edge of the blue court. Keep the court and the diagonal paths open.
 for n,x,z,k in [(4,-291.62,156.93,1.574),(3,-287.02,157.64,1.495),
                (4,-278.71,162.437,1.416),(0,-262.,157.,1.636),
                (0,-254.33,149.26,1.54)]:
  assert walk(x,z) and field(x,z)[0]>177
  assert min(hypot(x-p,z-q)for p,q,_,_ in trees)>3.416
  plant('canopy'+str(n),x,z,k,rng.uniform(0,6.283))
  trees.append((x,z,k,'canopy'+str(n)))
 # F004, 035 and 058. Infill the three breaks on the inside
 # of the bend, clear of the road, the running loop and the hedge.
 for x,z,k in [(69.573,171.042,1.237),(75.26,167.46,1.364),(80.792,166.884,1.31)]:
  placed=add_tree(x,z,'canopy4',k,4.09)
  assert placed,(x,z)
  plant('fw50Wash',x,z,k*.923)
 # F035/353/1431. Join the two surveyed ends of the diagonal
 # path. The lamp and bench are both clear of its 2.75 m width.
 plant('fwPath275',107.707,125.232,1.598,GROVE_YAW,y=.004)
 # F004/035, 236, 325–383 and 1431. Retain all surveyed positions.
 # Only change the short random infill in the open stand. The older
 # broadleaf trees beside the bench and the hall stay in place.
 for name in ('canopy0','canopy5'):
  keep=[]
  for row in new[name]:
   x,y,z,k,angle=row
   if not (89.<x<128. and 95.<z<146.):
    keep.append(row)
    continue
   k=round(k*1.306,4)
   plant('canopy3',x,z,k,angle,y)
   white(x,z,k,narrow=True)
  new[name]=keep
 # Low, interrupted rust-coloured beds at the two sides of the
 # path opening. Sample the lawn mask on both sides of each spray.
 edge=Random(14310353)
 for i in range(3):
  for j in range(4):
   for x,z,yaw in [(109.93+2.588*j,144.716-.68*i,0.),
                   (127.67-.816*i,128.67+2.516*j,pi*.5),
                   (127.78-.812*i,103.86+2.538*j,pi*.5)]:
    x+=edge.uniform(-.194,.138)
    z+=edge.uniform(-.154,.2)
    if not lawn(x,z,.83):continue
    a=yaw+edge.uniform(-.159,.158)
    k=edge.uniform(.726,.858)
    if not all(lawn(x+t*cos(a),z-t*sin(a),.455) for t in (-1.56*k,1.56*k)):continue
    plant('v38Hedge',x,z,k,a,y=.013)
    for sign in (-1,1):
     xx,zz=x+sign*.684*cos(a),z-sign*.684*sin(a)
     if not lawn(xx,zz,.89):continue
     plant('v38Ground',xx,zz,.631+.117*edge.random(),edge.random()*2*pi,y=.014)
     if min(hypot(xx-h,zz-b)for h,b,_,_ in trees)>.461 and edge.random()<.74:
      plant('v38Clipped',xx,zz,.214+.167*edge.random(),edge.random()*2*pi,y=.015)
     plant('v41Meadow57Liriope',xx+.24,zz+.184,1.117+.747*edge.random(),edge.random()*2*pi,y=.021)
 # Two light-coloured silhouettes visible above the understorey.
 # The inscription and function of the small sign are unresolved.
 f=Frame(GROVE_POST,layer='L')
 f.post(0,0,.008,.164,.128,'85817a',9)
 f.post(0,0,.152,3.273,.071,'e0dfcf',8,.043)
 f.box(0,3.163,0,.537,.145,.223,'d2d2c3','e9e8df',True)
 f.box(0,3.221,0,.166,.238,.178,'ddded8','edece7')
 f=Frame(GROVE_BOARD,(.833,-.553),layer='L')
 f.post(0,0,.009,2.601,.059,'7d817c',8)
 f.box(0,1.93,0,1.348,.724,.082,'b8b6a8','bcb9b1',True)
 f.box(0,1.968,.044,1.286,.659,.018,'ece9db')
 from planting_edges import beds
 beds()
 from grounds1227 import trees as west_wells
 west_wells(plant)
 return dict(new)
