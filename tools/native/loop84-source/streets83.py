from mesh83 import *
from lanes83 import *
import random
rng=random.Random(20261224)
ink='333e43'; metal='96a1a3';silver='cbd3d2'; white='f0eee5';gold='d9b54e';coal='414342';red='b63128';blue='196895'
# Perpendicular foot traffic, including the residence cabinet and the sports tunnel.
# Centre the north crossings on the glass stair landing and the gate opening.
crossings=[77,150,189,234,386,464,552,621,689,777,880.2,999.4,1096,1219,1290,1359,1410,1440,1595,1690,1767,1795,1916,2040,2148]
tables=[55,206,353,584,753,900,1050,1152,1308,1469,1648,1780,1993,2194]
junctions=[(77,4),(161,5.8),(177,6.8),(234,4),(276,3.2),(402,4),(449,4),(515,4),(637,8),(676,5),(775,4),(879,6.2),(999.4,3.8),(1100,9),(1143,4),(1285,7),(1302,5),(1357,6),(1425,5),(1597,5),(1697,6),(1767,6),(1811,5),(1887,4),(1984,4),(2052,4),(2147,3.8)]
def gap(t,extra=0):
 return any(abs(p-t)<r+extra for p,r in junctions) or any(abs(p-t)<1.85+extra for p in crossings)
def no_paint(t):
 return gap(t,1.)or any(abs(t-m)<.68 for m in tables)
def mid(t):return (edge(t)-3.12)*.5
def ribbon(t0,t1,l,r,y,c,layer='M'):
 a,h,v=uv(t0);b,h2,w=uv(t1)
 face([point(a+l*v,y),point(a+r*v,y),point(b+r*w,y),point(b+l*w,y)],c,layer)
def arrow(t):
 f=basis(t,float(mid(t))+1.26,'M').sub(turn=pi/2)
 f.rect(0,.15,.146,1.49,.078,white)
 face([f.p(-.411,.078,-.45),f.p(.411,.078,-.45),f.p(0,.078,-1.32),f.p(-.411,.078,-.45)],white,'M')
 counts['arrows']+=1
def roundel(t):
 f=basis(t,float(mid(t))-1.28,'M').sub(turn=-pi/2)
 for j in range(40):
  vs=[f.p(r*.874*cos(a*pi/20),.079,r*1.289*sin(a*pi/20))for a,r in [(j,1),(j+1,1),(j+1,.934),(j,.934)]]
  face(vs,'dfb751','M')
 for x,num in [(-.258,'abged'),(.258,'abcdef')]:
  for k in num:
   h=k in 'adg';xx=x+(.172 if k in 'bc' else -.172 if k in 'ef' else 0)
   z={'a':-.555,'b':-.28,'c':.28,'d':.555,'e':.28,'f':-.28,'g':0}[k]
   f.rect(xx,z,.392 if h else .068,.089 if h else .54,.081,'ddb64d')
 counts['roundels']+=1
# Field photos 052–064, 3797, 3580. Keep the arm on the road side, including bends.
def lamp(f,banner=False):
 f.post(0,0,.035,.29,.135,'9d9e98',8,.116);f.post(0,0,.32,6.58,.085,'e1e1d9',8,.048)
 f.beam((0,6.41,0),(0,6.46,1.67),.073,'d3d7d4')
 f.beam((0,5.94,0),(0,6.45,.96),.042,'bcc4c4')
 f.box(0,6.37,1.73,.325,.103,.626,'555f60','838c87',True)
 f.box(0,6.341,1.73,.245,.031,.451,'fbf1d2',base=True)
 if banner:
  for y in [2.46,4.00]:f.box(.306,y,0,.756,.035,.039,metal)
  f.box(.372,2.5,0,.568,1.5,.017,'174b72')
  for ff in [f,f.sub(turn=pi)]:
   x=.372 if ff is f else -.372
   ff.box(x,2.73,.009,.554,1.163,.007,'e2e1d8')
   ff.sign(x,3.6,.019,.548,.246,'D K U','164770')
   ff.sign(x,3.25,.019,.54,.168,'昆山杜克大学','e2e1d8','174b72')

   for j in range(3):ff.box(x-.09+.09*j,2.86,.02,.073,.115+j*.043,.01,'456e83')
  counts['banners']+=1
 counts['lamps']+=1
def bollard(f,x,z):
 f.post(x,z,.083,.047,.119,'767e7e');f.post(x,z,.13,.61,.081,'b7bcb9')
 f.post(x,z,.613,.056,.084,'efbe23');f.post(x,z,.744,.035,.088,'e6e5d6')
 counts['bollards']+=1
def sign(f,kind):
 f.post(0,0,.05,2.52,.037,'a2a6a4')
 if kind=='no':
  f.circle(0,2.26,.051,.348,white);f.circle(0,2.26,.056,.324,'cd332e')
  f.box(0,2.193,.058,.495,.112,.009,white)
 elif kind=='walk':
  f.box(0,1.884,.036,.679,.686,.039,white)
  f.box(0,1.91,.076,.63,.635,.014,'145f9b')
  face([f.p(-.29,2.035,.096),f.p(.29,2.035,.096),f.p(0,2.472,.096),f.p(-.29,2.035,.096)],white,'M')
  f.circle(0,2.333,.101,.032,ink)
  for a,b in [((0,2.3),(-.034,2.172)),((-.034,2.172),(-.115,2.088)),((-.034,2.172),(.074,2.091)),((-.02,2.246),(.088,2.198))]:
   f.beam((*a,.105),(*b,.105),.027,ink)
  for i in range(-2,3):f.box(.072*i,2.052,.103,.042,.022,.013,ink)
 counts['trafficSigns']+=1
def cone(f,x,z):
 f.box(x,.075,z,.307,.038,.307,'313433')
 for y,r,q,c in [(.113,.126,.092,'c85932'),(.212,.092,.061,white),(.311,.061,.036,'d54322'),(.41,.036,.016,white)]:
  f.post(x,z,y,.099,r,c,6,q)
 counts['cones']+=1
def rails(f,l=9,wood=False):
 c='804c32' if wood else 'a7b2ad';steel='503d30'if wood else '677573'
 for i in range(l+1):
  x=1.65*(i-l/2)
  f.box(x,.064,0,.082,1.043,.094,steel,c)
  f.box(x,.061,0,.16,.075,.168,'817766')
 for y in (.39,.72,1.05):f.box(0,y,0,1.65*l+.12,.047,.08,c,base=True)
 counts['rails']+=l
def court_lamp(f):
 # Joint F266/294/320. The image ray passes inside the existing lane.
 # Keep its longitudinal station and snap across to the paved verge.
 f.post(0,0,.066,.19,.113,'c7cec9',8,.108)
 f.post(0,0,.256,6.348,.076,'f2f3eb',8,.044)
 f.beam((0,6.394,.0),(0,6.431,1.337),.061,'efefe9')
 for j in range(10):
  def rim(j,y):
   a=pi*j/5
   return f.p(.176*sin(a),y,1.419+.284*cos(a))
  face([rim(j,6.362),rim(j+1,6.362),rim(j+1,6.456),rim(j,6.456)],'f3efe6',f.layer)
  for y,c in ((6.456,'efeee5'),(6.362,'fff6df')):
   face([rim(j,y),rim(j+1,y),f.p(0,y,1.419),f.p(0,y,1.419)],c,f.layer)
 # Only the colour blocks of the sign can be read.
 for y in (2.994,4.11):f.box(0,y,.388,.048,.035,.896,metal,base=True)
 f.box(.0,3.012,.436,.061,1.104,.551,'e7e7e3',base=True)
 for side in (-1,1):
  f.box(.037*side,3.022,.436,.016,.262,.537,'24426a')
  f.box(.037*side,3.884,.436,.016,.206,.537,'394653')
 counts['lamps']+=1

def streetside():
 fixed=np.array(s['iris']['campus']['fwWhiteLamp'])[:,[0,2]]
 for i,t in enumerate(np.linspace(8,L-17,86)):
  if gap(t,2)or any(abs(p-t)<9 for p in [155,880,1101,1405,1698,1766,1800]):continue
  for signum in [-1,1]:
   # The former two road lights sat in the open island throat.
   # F325, 353 and 383 have a single pole beside each tree return.
   if 31.<t<36.:
    court_lamp(basis(21.17,-3.56,'L'))
    break
   if 57.<t<62.:
    # Avoid stacking a second mast beside fw69TrackLamp.
    lamp(basis(73.71,4.48,'L').sub(turn=pi))
    break
   if 1709<t<1747:
    lamp(Frame((212.46,164.33) if t<1724 else (111.37,162.27),(1,0)).sub(turn=pi))
    break
   d=-3.98 if signum<0 else garden(t)+.33
   f=basis(t,d)
   if signum>0:f=f.sub(turn=pi)
   x,z=np.rint(pixel(f.x,f.z)).astype(int)
   if grid[z,x] and min(np.linalg.norm(fixed-[f.x,f.z],axis=1))>9:
    lamp(f,i%3==0 or 180<t<238);break
 for t in [77,153,234,386,552,621,689,777,880,999.4,1219,1290,1359,1410,1440,1595,1690,1767,1916,2040]:
  if t not in [150,153,880,1410,1690,1767,2040]:sign(basis(t-2.2,-3.9).sub(turn=pi/2),'walk')
 for t in (689,777,880,1359,1440,1916):
  for x in (-1.98,1.98):bollard(basis(t,float(garden(t)+.35)),x,0)
 for t in (30,46,63,84,105,126,214,247,271,314,332,362,549,575,697,732,956,975,1018,1142,1161,1180,1201,1238,1260,1472,1514,1550,1832,1869,2112,2180,2210):
  # Short irregular groundcover runs at the outside verge, clear at crossings.
  if gap(t,5):continue
  for j in range(12):
   f=basis(t+j*.765,-5.58-rng.random()*.39,'F')
   x,z=np.rint(pixel(f.x,f.z)).astype(int)
   if not grid[z,x]:continue
   from verge84 import soft_bush
   soft_bush(f,.31+rng.random()*.22,.51,rng.choice(['627042','5b6b39','56693a','455a32','687745']))
   counts['shrubs']+=1

