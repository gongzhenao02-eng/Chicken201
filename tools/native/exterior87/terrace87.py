"""Frames 115–242. Silhouette and relation to the boulevard are visible.
The depth, waterline and number of treads behind the landing are estimates."""
from mesh83 import Frame,face,tint
from math import sin,cos,pi
from random import Random

# First pass, F004. Only the parts outside the crop and behind the
# landing return to the earlier bank. X is absolute east, Z south.
def river92(x):
 t=x-166.13
 old=283.7+max(0.,abs(t)-28)*.085+(1.34*sin(t*.093)+.68*sin(.233*t))*min(1.,abs(t)*.024)
 if x<80. or x>275.:return old
 knots=[(80.,old),(92.,297.7),(99.,296.8),(106.,288.4),(115.,284.1),
        (124.,283.31),(137.,282.68),(142.,282.47),(160.,282.6),
        (179.,281.84),(184.,282.41),(192.,282.56),(202.,284.57),
        (209.,288.74),(218.,292.83),(229.,297.46),(244.,297.96),(275.,old)]
 for (a,b),(c,d) in zip(knots,knots[1:]):
  if x<=c:
   u=(x-a)/(c-a)
   return b*(1-u)+d*u+.389*sin(1.276*x)*u*(1.-u)
 return old


def build():
 f=Frame((166.13,257.5),layer='L')
 rng=Random(8723)
 for side in (-1,1):
  for i in range(6):
   x=side*(28.7+10.6*i)
   f.rect(x,14.13,10.73,17.92,-.038-.0005*i,'576f3d')
 # A dark canal across the southern prospect with an irregular bank at each end.
 # Draw the water as one continuous strip, never paint over the boulevard.
 def rim(x):
  return river92(x+166.13)-257.5
 def sheet(x,y,t):
  a=rim(x);return f.p(x,y,a+t*(57.45+3.4*sin(.055*x)-a))
 for u in range(-154,154,2):
  for lo,hi,c in [(0,.022,'253d39'),(.022,.06,'2b4945'),(.06,.122,'2a4b47'),(.122,.956,'294945'),(.956,1.,'294238')]:
   face([sheet(u,.039,lo),sheet(u,.039,hi),sheet(u+2,.039,hi),sheet(u+2,.039,lo)],c,'L')
  # Close the upper face of the bank back to the tree line. Keep the
  # outer slope below the separate running strip and both approaches.
  if u<= -28 or u>=16:
   for a,b,y0,y1,col in [(265.5,272.68,.021,.023,'39432e'),(272.68,276.98,.023,.041,'363e27')]:
    face([f.p(u,y0,a-257.5),f.p(u,y1,b-257.5),f.p(u+2,y1,b-257.5),f.p(u+2,y0,a-257.5)],col,'L')
   face([f.p(u,.041,19.48),sheet(u,.076,-.079),sheet(u+2,.076,-.079),
        f.p(u+2,.041,19.48)],tint('353925',.921+.104*sin(u*.521)),'L')
  for d,c in [(0,'4d493a'),(.06,'414331')]:
   face([sheet(u,.139,-d),sheet(u,.139,-d-.063),sheet(u+2,.139,-d-.063),sheet(u+2,.139,-d)],c,'L')
  face([sheet(u,.141,0),sheet(u,-.31,0),sheet(u+2,-.31,0),sheet(u+2,.141,0)],'41473e','L')
  for i in range(3):
   x=rng.uniform(u,u+2);z=rim(x)+rng.uniform(.21,20)
   if abs(x+5.51)<25.4 and z<34:continue
   f.rect(x,z,rng.uniform(.23,1.56),rng.uniform(.032,.079),.045,rng.choice(['345652','375954','3f5c59','29403f']),'M')
  if abs(u+5.51)>22.95:
   for k in range(3):
    q=u+k*.56;z=rim(q)-rng.uniform(.31,1.63)
    h=rng.uniform(.17,.774)*(.763+.198*sin(1.77*q))
    for j in range(4):
     a=1.57*j+q;dx,dz=.19*cos(a),.19*sin(a)
     tip=f.p(q+dx*1.94,h+.136,z+dz*1.94)
     face([f.p(q-dz,.134,z+dx),f.p(q+dz,.134,z-dx),tip,tip],rng.choice(['564934','364331','495432','565436']),'M')
 # F004 and F035. The cross path joins two parallel blue returns
 # flanking one lawn. The main bridge and this landing are offset.
 f=Frame((160.62,260.2),layer='L')
 def edge(i):
  d=i*.435
  return [(-17.42-d,11.83),(-17.42-d,26.03+.448*d),(-14.78-.432*d,29.53+d),
          (14.78+.432*d,29.53+d),(17.42+d,26.03+.448*d),(17.42+d,11.83)]
 def ring(i,y):return [f.p(x,y,z) for x,z in edge(i)]
 def join(a,b,col):
  for k in range(len(a)-1):face([a[k],b[k],b[k+1],a[k+1]],col,'L')
 # Keep the shape and number of treads where the wake obscures the risers.
 for i in range(7):
  h=1.293-i*.163
  c=('a4a6a4','9a9c9b','737778','474b51','41484d','363e42','979b93')[i]
  join(ring(i,h),ring(i+1,h),c)
  join(ring(i+1,h),ring(i+1,h-.163),'696e6d' if i<5 else '444b4d')
 join(ring(7,.152),ring(7,-.32),'333c3f')
 for x in (-13.37,13.37):
  f.box(x,.162,32.561,.94,.115,.071,'aa644b','b27750')
 top=1.296
 # Four-sided, pale blue aggregate strip. Preserve the dark waterline.
 f.rect(0,13.31,34.84,2.96,top,'467eae')
 for side in (-1,1):
  f.rect(side*10.62,19.57,3.81,9.56,top,'4b86b8')
  f.rect(side*14.9725,19.57,4.895,9.56,top,'354d30')
  # Narrow granite cap. It never crosses the clear walking surface.
  for x in (8.731,12.574):
   f.rect(side*x,19.57,.083,9.56,top+.012,'abafa6')
  # The two side approaches fall to the level of the public footpath.
  for i in range(9):
   f.box(side*10.62,-.095,11.636-.409*i,3.94,1.381-i*.147,.413,'626867','8d9493')
  f.rect(side*10.62,6.35,3.94,3.631,.061,'818c92')
  # Close the shoulders, including the short rear lip.
  for i in range(7):
   f.box(side*(17.42+(i+.5)*.435),-.26,11.28,.437,1.553-.163*i,1.107,'515a59','696f66')
  # Near the steps the outer cheek is a vertical retaining face,
  # not a second vertical strip of turf. Cap the reveal on both ends.
  f.box(side*15.01,-.17,11.75,4.82,1.46,.174,'727873','858988')
  for x in (13.81,15.01,16.21):
   f.box(side*x,.102,11.658,.014,1.178,.022,'555b58',layer='M')
  f.box(side*15.01,1.243,11.731,4.846,.052,.214,'91958d','a6a89e')
  # Keep the low verge flush outside the point where the public route ends.
  f.rect(side*13.44,6.9,1.409,9.89,.079,'4c602d')
  for x in (8.71,12.57):
   a,b=side*(x-.059),side*(x+.059)
   face([f.p(a,.122,8.14),f.p(a,1.338,11.83),f.p(b,1.338,11.83),f.p(b,.122,8.14)],'909594','L')
   face([f.p(b,.031,8.14),f.p(b,.122,8.14),f.p(b,1.338,11.83),f.p(b,.031,11.83)],'61675f','L')
  for j in range(3):
   f.box(side*12.693,.07,4.21+1.86*j,.088,.73,.088,'44504e','ddd2ad',layer='M')
  # The path continues into the tree belt on each side.
  for j in range(9):
   x=side*(20.86+j*6.66)
   f.rect(x,12.66+.036*j*j,6.8,2.04,.124,'386788')
 f.rect(0,19.57,17.43,9.56,top,'345326')
 f.rect(0,25.19,34.84,1.68,top,'5186b1')
 face([f.p(x,top,z) for x,z in edge(0)[1:5]],'5288b1','L')
 f.box(0,-.14,11.79,17.36,1.429,.116,'656d52')
 for i in range(8):
  a=-8.68+i*2.17;b=a+2.17
  face([f.p(a,.058,8.14),f.p(a,1.296,11.83),f.p(b,1.296,11.83),f.p(b,.058,8.14)],
       tint('354e2a',.967+rng.random()*.054),'L')
 # Connect to the footpath below both zebra crossings.
 for x in (-10.62,10.62):
  f.rect(x,.09,3.94,3.13,.057,'919493')
 f.rect(0,6.345,17.28,3.59,.058,'395125')
 f.rect(0,3.06,34.82,3.01,.059,'949a99')
 for j in range(12):
  f.rect(-15.43+2.83*j,3.07,.035,3.01,.069,'69736b','M')
 # The rear and front horizontal bands are separate from the long treads.
 for j in range(19):
  x=(j-9)*1.703
  f.rect(x,13.309,.023,2.93,1.308,'4d7591','M')
  f.rect(x,26.39,.023,4.03,1.308,'4a7091','M')
