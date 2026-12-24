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
def parkland():
 # West frontage with a public-side shoulder, two bridge mouths, street and opposite planting.
 f=Frame((-383.95,0),(0,1))
 for u,l,y,c in [(0,14,.064,'626365'),(7.12,.19,.089,'c5bdab'),(10.75,7,.062,'b5aa95'),(-7.64,1.338,.062,'b3ac9c')]:
  f.rect(0,u,130,l,y,c)
 for sign in [-1,1]:f.rect(0,sign*.101,130,.067,.071,'d2b560')
 for z in np.arange(-63,62,6):
  for dx in [-3.43,3.43]:f.rect(z,dx,2.93,.098,.072,'ebead9')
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
   q.rect(0,0,16.95,17.2,.033,'7e8450')
   if sign>0:plants(q.sub(z=-7.08),9)
 for z in (-24,25):
  lamp(Frame((-376.5,z),(0,1)),True)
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
  d=float(ped(t)+spread(t))
  ribbon(t,t+.892,d+.021,d+4.21,.057,'7a804e','L')
  if t<2112 or t>2170:
   if gen.random()<.47:instance('fwSedge',at(t,d+.858),gen.random()*6.,gen.uniform(.61,1.12))

