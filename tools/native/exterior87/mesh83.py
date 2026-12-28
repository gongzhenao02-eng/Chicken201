"""Parametric campus road kit. Metres, +x east, +z south. No image or network input."""
import math,json,struct,io
from pathlib import Path
import numpy as np
from math import sin,cos,pi,hypot
from collections import defaultdict,Counter
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
# No road build dependency
groups=defaultdict(list)
counts=Counter()
blocking=[]
signs={}
# Internal face markers consumed at bake time only.
SMOOTH=-84
DOWNLIGHT=-85
READING_LIGHT=-86
@lru_cache(maxsize=600)
def paint(hexcol,scale=1):
 c=bytes.fromhex(hexcol)
 return tuple(min(255,max(1,round(((v/255+.055)/1.055)**2.4*255*scale)))for v in c)+(255,)
@lru_cache(maxsize=600)
def tint(c,f):
 return ''.join('%02x'%min(255,round(v*f))for v in bytes.fromhex(c))
@lru_cache(maxsize=600)
def face_paint(color):
 return (paint(color),)*4
def face(points,color='ffffff',kind='L',mat=0,sign=-1,*,shade=None):
 a=points[0]
 if kind=='L' or kind=='F' or kind=='M':
  size=104 if kind=='L' else 58
  # Sector boundaries only partition draw calls, never trim the surface.
  name=f'{kind}_{math.floor((a[0]+420)/size):02}_{math.floor((a[2]+291)/size):02}'
 else:name=kind
 # Smooth winding is accumulated once, then packed into the same draw batch.
 if mat==3:mat,sign=0,SMOOTH
 # Static contact shading uses the existing vertex colour stream. Keep
 # the common flat faces shared, with no extra material or texture.
 colors=face_paint(color) if shade is None else tuple(paint(color,s) for s in shade)
 groups[(name,mat)].append((points,colors,sign))
def point(p,y):
 return (float(p[0]),float(y),float(p[1]))
class Frame:
 def __init__(self,p,h=(1.,0.),layer='M'):
  self.x,self.z=map(float,p)
  a,b=map(float,h);q=hypot(a,b)
  self.a,self.b=a/q,b/q
  self.layer=layer
 def xy(self,x=0,z=0):return (self.x+self.a*x-self.b*z,self.z+self.b*x+self.a*z)
 def p(self,x,y,z):
  x,z=self.xy(x,z)
  return (x,y,z)
 def sub(self,x=0,z=0,turn=0,layer=None):
  return Frame(self.xy(x,z),(self.a*cos(turn)-self.b*sin(turn),self.b*cos(turn)+self.a*sin(turn)),layer or self.layer)
 def rect(self,x,z,w,l,y,c,layer=None):
  face([self.p(x+sx*w*.5,y,z+sz*l*.5) for sx,sz in [(-1,-1),(-1,1),(1,1),(1,-1)]],c,layer or self.layer)
 def diffuser(self,x,y,z,w,d,reading=False):
  face([self.p(x+i*w,y,z+j*d) for i,j in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],
       'fff6e2','M',sign=READING_LIGHT if reading else DOWNLIGHT)
 def block(self,x,z,w,l,buffer=.18):
  blocking.append([*self.xy(x,z),self.a,self.b,w/2+buffer,l/2+buffer])
 def post(self,x,z,y,h,r,c,n=8,r2=None,layer=None,*,smooth=False,cap=True):
  r2=r if r2==None else r2
  ring=[(cos(2*pi*i/n),sin(2*pi*i/n)) for i in range(n)]
  up=[self.p(x+u*r2,y+h,z+v*r2)for u,v in ring]
  lo=[self.p(x+u*r,y,z+v*r)for u,v in ring]
  for i in range(n):
   face([lo[i-1],up[i-1],up[i],lo[i]],c,layer or self.layer,3 if smooth else 0)
   if cap and i>0 and i<n-1:face([up[0],up[i+1],up[i],up[0]],c,layer or self.layer)
 def box(self,x,y,z,w,h,d,c,lid=None,base=False,layer=None,mat=0):
  a=w*.5;b=d*.5
  v=[self.p(x+i,y+j,z+k)for j in(0,h)for i,k in [(-a,-b),(-a,b),(a,b),(a,-b)]]
  for i in range(4):
   j=(i+1)%4
   face([v[i],v[j],v[j+4],v[i+4]],c,layer or self.layer,mat)
  face(v[4:],lid or c,layer or self.layer,mat)
  if base:face(v[:4][::-1],tint(c,.81),layer or self.layer,mat)
 def beam(self,start,end,width,col,dep=None,layer=None):
  a=np.asarray(self.p(*start));b=np.asarray(self.p(*end));d=b-a;d/=np.linalg.norm(d)
  u=np.cross(d,[0,1,0] if abs(d[1])<.92 else [1,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u)*(dep or width)/2;u*=width/2
  rim=[u+v,-u+v,-u-v,u-v]
  for i in range(4):
   m=rim[i-1];n=rim[i]
   face([a+m,a+n,b+n,b+m],col,layer or self.layer)
 def sign(self,x,y,z,w,h,title,bg='174763',fg='ffffff',horizontal=False):
  key=(title,bg,fg)
  if key not in signs:signs[key]=len(signs)
  if horizontal:
   vs=[self.p(x+u*w/2,y,z+v*h/2) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]]
  else:
   vs=[self.p(x+u*w/2,y+v*h/2,z)for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  face(vs,'ffffff','F',1,signs[key])
 def circle(self,x,y,z,r,c,horizontal=False,n=20):
  def pt(a):return self.p(x+r*cos(a),y if horizontal else y+r*sin(a),z-r*sin(a) if horizontal else z)
  star=self.p(x,y,z)
  for i in range(n):
   face([star,pt(i*2*pi/n),pt((i+1)*2*pi/n),star],c,self.layer)
