"""Frames 115–242. Silhouette and relation to the boulevard are visible.
The depth, waterline and number of treads are illustrative. Scenic only."""
from mesh83 import Frame,face,tint
from math import sin,cos,pi
from random import Random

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
  return 26.2+max(0.,abs(x)-28)*.085+(1.34*sin(x*.093)+.68*sin(.233*x))*min(1.,abs(x)*.024)
 def sheet(x,y,t):
  a=rim(x);return f.p(x,y,a+t*(57.45+3.4*sin(.055*x)-a))
 for u in range(-154,154,2):
  for lo,hi,c in [(0,.022,'253d39'),(.022,.06,'2b4945'),(.06,.122,'2a4b47'),(.122,.956,'294945'),(.956,1.,'294238')]:
   face([sheet(u,.039,lo),sheet(u,.039,hi),sheet(u+2,.039,hi),sheet(u+2,.039,lo)],c,'L')
  for d,c in [(0,'6f7659'),(.06,'58694b')]:
   face([sheet(u,.139,-d),sheet(u,.139,-d-.063),sheet(u+2,.139,-d-.063),sheet(u+2,.139,-d)],c,'L')
  face([sheet(u,.141,0),sheet(u,-.31,0),sheet(u+2,-.31,0),sheet(u+2,.141,0)],'41473e','L')
  for i in range(3):
   x=rng.uniform(u,u+2);z=rim(x)+rng.uniform(.21,20)
   if abs(x)<28 and z<34:continue
   f.rect(x,z,rng.uniform(.23,1.56),rng.uniform(.032,.079),.045,rng.choice(['345652','375954','3f5c59','29403f']),'M')
  if abs(u)>27:
   for k in range(3):
    q=u+k*.56;z=rim(q)-rng.uniform(.31,1.63)
    h=rng.uniform(.3,.99)
    for j in range(4):
     a=1.57*j+q;dx,dz=.19*cos(a),.19*sin(a)
     tip=f.p(q+dx*1.94,h+.136,z+dz*1.94)
     face([f.p(q-dz,.134,z+dx),f.p(q+dz,.134,z-dx),tip,tip],rng.choice(['788846','4e673a','707d38','707d3d']),'M')
 # Top and bottom chamfers share one polygon. No diagonal seams or gaps through the risers.
 def edge(i):
  dx=i*.407
  return [(-21.2-dx,17.8),(-21.2-dx,26.89+.448*dx),(-17.8-.416*dx,30.3+dx),(17.8+.416*dx,30.3+dx),(21.2+dx,26.89+.448*dx),(21.2+dx,17.8)]
 def corners(line,y):return [f.p(x,y,z)for x,z in line]
 def join(a,b,col):
  for k in range(len(a)-1):face([a[k],b[k],b[k+1],a[k+1]],col,'L')
 for i in range(7):
  h=1.293-i*.163
  join(corners(edge(i),h),corners(edge(i+1),h),('b1b1a7','c0c2ba')[i%2])
  join(corners(edge(i+1),h),corners(edge(i+1),h-.163),'7e817c')
 join(corners(edge(7),.152),corners(edge(7),-.32),'444e49')
 for d in (-1,1):
  for i in range(7):
   x=d*(21.2+(i+.5)*.407);h=1.293-.163*i
   f.box(x,-.22,17.33,.407,h+.22,1.018,'8b928e','abada7')
 f.rect(0,(17.79+26.89)/2,42.4,9.1,1.296,'8498a3')
 face([f.p(x,1.296,z) for x,z in edge(0)[1:5]],'8498a3','L')
 f.box(0,-.22,17.78,42.4,1.518,.15,'8d979c')
 # Blue-grey, stone-capped platform, joints and two off-centre grass plots.
 for i in range(-16,17):
  x=i*1.242;end=30.26-max(0.,abs(x)-17.79)
  f.rect(x,.5*(end+17.82),.017,end-17.82,1.302,'657782','M')
 for i in range(14):
  z=18.42+i*.89
  f.rect(0,z,42.33-2*max(0,z-26.85),.017,1.303,'61767e','M')
 for x in (-10.,10.):
  f.box(x,1.3,20.28,17.34,.089,4.37,'c6c8c3','ccd0cb')
  f.rect(x,20.28,16.86,4.07,1.397,'627b42')
  for j in range(7):
   f.rect(x-7.2+2.4*j,20.28,1.21,4.07,1.41,'687f46')
 for d in (-1,1):
  # Steps down to the original park level, aligned with the two side approaches.
  for i in range(9):
   f.box(d*18.4,-.16,17.55-.39*i,5.1,1.404-i*.149,.39,'898e8d','b8bab1')
  f.rect(d*18.4,7.85,5.19,12.59,.063,'adb2ae')
  for j in range(6):
   f.box(d*15.54,.054,2.2+j*2.32,.092,.66,.092,'445450','e2daaf',False,layer='M')
 f.rect(0,2.08,41.99,2.3,.067,'b2b8b3')
 for d in (-1,1):
  # A narrow graded grass shoulder closes the outer ends of the steps.
  for side in (0,1):
   x=d*(22.69+side*1.5)
   f.box(x,-.31,13.79,1.51,.47,6.16,'5c7442','718747')
