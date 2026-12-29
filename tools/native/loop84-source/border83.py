"""Distant landscaped verge. Campus-facing anchors follow the surveyed route.
No off-campus buildings or additional gate names are inferred here."""
from streets83 import *
from verge84 import hedge_strip
gen=random.Random(1426)
def instance(kind,loc,rot=0,scale=1):
 x,z=loc
 s['iris']['campus'][kind].append([round(x,3),0,round(z,3),round(scale,3),round(rot,4)])
def plants(f,length):
 n=max(1,round(length/3.28))
 for i in range(n):
  x=((i+.5)/n-.5)*length
  instance('v38Hedge',f.xy(x),-math.atan2(f.b,f.a),length/n/3.38)
  counts['hedgeGroups']+=1
  if gen.random()>.24:
   instance('fwSedge',f.xy(x+.34,.39),gen.random()*pi,gen.uniform(.62,1.035))
def treeat(f,x,z,scale=1.):
 kind=gen.choice([0,0,1,3,4]);p=f.xy(x,z);rot=gen.random()*pi*2
 instance('canopy'+str(kind),p,rot,scale)
 if kind in [0,1,4]and gen.random()<.78:instance('fw50Wash',p,rot,scale)
 counts['perimeterTrees']+=1
def west_drive():
 # F60..125. The outer drive follows the slanted strip of open ground
 # south of the two original west bridge mouths. Keep both mouths level
 # and hold their surveyed centre instead of turning through the crossing.
 from flight import street_x, WEST_SLOPE, WEST_LAMPS
 from horizon84 import _lane
 def point(z,d,y):
  x=street_x(z)-d
  return (x,y,min(z,_lane(x)))
 def strip(z0,z1,a,b,y,c):
  face([point(z,d,y) for z,d in ((z0,a),(z0,b),(z1,b),(z1,a))],c,'L')
 events=[-65.,10.27]+list(range(24,264,23))+[278.]
 for a,b in zip(events,events[1:]):
  for u,l,y,c in [(0.,14.,.064,'47494b'),(7.12,.22,.089,'afa998'),
                   (10.75,7.,.062,'938e83'),(-7.64,1.338,.062,'a5a498')]:
   strip(a,b,u-l*.5,u+l*.5,y,c)
  if a>=10.27:
   strip(a,b,-8.22,-8.034,.081,'b1b1a7')
   strip(a,b,6.68,6.783,.077,'bbbcba')
   strip(a,b,-6.783,-6.68,.077,'bbbcba')
  for sign in [-1,1]:strip(a,b,sign*.101-.033,sign*.101+.033,.071,'c5aa6b')
 for z in range(-63,268,6):
  for dx in [-3.43,3.43]:strip(z-1.47,z+1.47,dx-.049,dx+.049,.072,'dbdfd8')
 # Only the bank on the campus side has light standards in view.
 lamp(Frame((-376.5,-24),(0,1)),True)
 for i,z in enumerate(WEST_LAMPS):
  f=Frame((street_x(z)+7.279,z),(WEST_SLOPE,1.),'L')
  f.post(0,0,.059,.43,.149,'9b9993',7,.123)
  f.post(0,0,.477,8.46,.092,'c7cacb',7,.056)
  f.beam((0,8.649,0),(0,8.984,2.54),.073,'c8cecc')
  f.beam((0,8.273,0),(0,8.751,.885),.044,'b9c0bf',layer='M')
  f.box(0,8.915,2.767,.349,.114,.671,'6b777c','a4aaac',True)
  f.box(0,8.873,2.766,.267,.053,.522,'e2e8e7',base=True,layer='M')
 # The first row sits on the original non-walkable embankment.
 # Seed these locally to preserve authored grove/bloom placement.
 rnd=random.Random(390217)
 for j in range(38):
  z=21.87+j*5.329+rnd.uniform(-.33,.33)
  side=10.03+.0168*min(z,176.)+rnd.uniform(-.671,.671)
  for k in range(1+(j%3!=0)):
   x=street_x(z)+side+(1.1 if k else -.26)
   p=(x,z+(2.61 if k else 0.))
   typ=rnd.choice(('canopy0','canopy5','canopy5','canopy0','canopy1'))
   instance(typ,p,rnd.uniform(0,6.282),rnd.uniform(1.246,1.921))
   counts['perimeterTrees']+=1
  if z>71.:
   p=(street_x(z)-22.42+rnd.uniform(-1.84,1.68),z+.487)
   instance(rnd.choice(('canopy0','canopy0','canopy5')),p,rnd.uniform(0,6.282),rnd.uniform(1.3,1.96))
   counts['perimeterTrees']+=1


def parkland():
 west_drive()
 f=Frame((-383.95,0),(0,1))
 for z in (-6.38,6.38):
  f.rect(z,-6.92,6.64,5.84,.077,'aeaa9d')
  for j in range(7):f.rect(z+(j-3)*.793,-5.691,.453,2.16,.122,white)
 for x in (-359,-343):
  q=Frame((x,.958))
  q.rect(0,0,17,1.88,.066,'58683b')
  q.rect(0,.882,17,.113,.085,'c1b9a8')
 for x in (-372,-353,-336):
  for sign in (-1,1):
   if x<-370 and sign<0:continue
   q=Frame((x,20.15 if sign>0 else -21.22))
   q.rect(1.6 if x<-370 else 0,0,13.75 if x<-370 else 16.95,17.2,.033,'7e8450')
   if sign>0:plants(q.sub(z=-7.08),9)
 # Green silhouette beyond the three street edges. All outside rows are scenic only.
 for f,length in [(Frame((-402,-1),(0,1)),148),(Frame((406,-47),(0,1)),455),(Frame((167,-275)),542),(Frame((-204,-212),(.99,-.165)),320)]:
  n=max(2,round(length/25))
  for u in range(n):
   c=f.sub((u+.5)*length/n-length/2)
   c.rect(0,0,length/n+.005,16,.023,'6a793e')
   hedge_strip(c,length/n,2.54,1.11,'55733e')
   for j in range(5):
    t=(j-2)*length/n/5+gen.uniform(-.72,.83)
    treeat(c,t,gen.uniform(-3.017,3.01),gen.uniform(1.03,1.74))
   for j in range(3):
    t=(j-1)*length/n/3+gen.uniform(-.83,.836)
    instance('v38Clipped',c.xy(t,gen.uniform(-1.54,1.65)),gen.random()*3.14,gen.uniform(.872,1.37))
 for x in [114,121,126,136,142,154,161,167,174,186,198,208,221,237,247,272,288,306,319,336]:
  treeat(Frame((x,-247.43+gen.random()*1.58)),0,0,gen.uniform(.92,1.46))
 for i in range(8):
  x=106+i*29
  q=Frame((x,-245.57))
  q.rect(0,0,29.0,6.46,.031,'727a45')
 for z in range(-211,150,12):
  treeat(Frame((400.05,z)),0,0,gen.uniform(.94,1.32))
 for a,b in [(214,230),(302,367),(395,414),(530,567),(606,627),(725,747),(793,820),(919,959),(1020,1056),(1185,1211),(1254,1279),(1461,1497),(1548,1581),(1636,1665),(1828,1863),(1935,1964),(2091,2142),(2160,2221)]:
  for t in np.arange(a,b,1.15):
   if gap(t,3):continue
   d=5.15 if 380<t<511 or 780<t<914 else 3.49
   ribbon(t,t+1.153,-d-4,-d,.052,'767e48','L')
   ribbon(t,t+1.153,-d-.418,-d,.055,'67743a','M')
  for t in np.arange(a+1,b-1,3.18):
   if gap(t,3):continue
   f=basis(t,-(5.84 if 380<t<511 or 780<t<914 else 4.814))
   if 1184<t<1280:continue
   plants(f,3.226)
 # Recessed green strips at the southwest bend. Leave the observatory access clear.
 for t in np.arange(2081,2222,.89):
  if gap(t,2.9):continue
  d=float(garden(t))
  ribbon(t,t+.892,d+.021,d+4.21,.057,'7a804e','L')
  if t<2112 or t>2170:
   if gen.random()<.47:instance('fwSedge',at(t,d+.858),gen.random()*6.,gen.uniform(.61,1.12))

