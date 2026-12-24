"""Parametric campus road kit. Metres, +x east, +z south. No image or network input."""
import math,json,struct,io,os,hashlib
from pathlib import Path
import numpy as np
from math import sin,cos,pi,hypot
from collections import defaultdict,Counter
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
from lanes83 import uv
groups=defaultdict(list)
counts=Counter()
blocking=[]
signs={}
@lru_cache(maxsize=600)
def paint(hexcol,scale=1):
 c=bytes.fromhex(hexcol)
 return tuple(min(255,max(1,round(((v/255+.055)/1.055)**2.4*255*scale)))for v in c)+(255,)
@lru_cache(maxsize=600)
def tint(c,f):
 return ''.join('%02x'%min(255,round(v*f))for v in bytes.fromhex(c))
def face(points,color='ffffff',kind='L',mat=0,sign=-1):
 a=points[0]
 if kind=='L' or kind=='F' or kind=='M':
  size=104 if kind=='L' else 58
  # Sector boundaries only partition draw calls, never trim the surface.
  name=f'{kind}_{math.floor((a[0]+420)/size):02}_{math.floor((a[2]+291)/size):02}'
 else:name=kind
 # Smooth winding is accumulated once, then packed into the same draw batch.
 if mat==3:mat,sign=0,-84
 groups[(name,mat)].append((points,paint(color),sign))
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
 def block(self,x,z,w,l,buffer=.18):
  blocking.append([*self.xy(x,z),self.a,self.b,w/2+buffer,l/2+buffer])
 def post(self,x,z,y,h,r,c,n=8,r2=None,layer=None):
  r2=r if r2==None else r2
  ring=[(cos(2*pi*i/n),sin(2*pi*i/n)) for i in range(n)]
  up=[self.p(x+u*r2,y+h,z+v*r2)for u,v in ring]
  lo=[self.p(x+u*r,y,z+v*r)for u,v in ring]
  for i in range(n):
   face([lo[i-1],up[i-1],up[i],lo[i]],c,layer or self.layer)
   if i>0 and i<n-1:face([up[0],up[i+1],up[i],up[0]],c,layer or self.layer)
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
def basis(t,d=0,layer='M'):
 p,h,_=uv(t,d);return Frame(p,h,layer)
def atlas():
 # Text-only UV atlas, generated at build time. No runtime font or external URL.
 w,h=448,120
 rows=math.ceil(len(signs)/4)
 # Keep clean builds identical across machines and FreeType versions.
 # Use a local font only when refreshing the signs after an edit.
 path=os.environ.get('DKU_SIGN_FONT')
 key=hashlib.sha256(json.dumps(list(signs),separators=(',',':')).encode()).hexdigest()
 if not path:
  if key!='d80b8f46fe4a60c2cc86da7d7407f6b7d22cc244f5798dab6ecebc2b4dc2c0eb':
   raise ValueError('Sign list changed. Set DKU_SIGN_FONT to rebuild signs84.png and update key to '+key)
  return Path(__file__).with_name('signs84.png').read_bytes(),rows
 print('Generated signs, label digest',key)
 tex=Image.new('RGB',(4*w,rows*h))
 pen=ImageDraw.Draw(tex)
 for (name,bg,fg),i in signs.items():
  x,y=i%4*w,i//4*h
  pen.rectangle((x,y,x+w-1,y+h-1),fill='#'+bg)
  lines=name.split('|')
  for ix,line in enumerate(lines):
   size=int((1 if not ix else .86)*(.72 if len(lines)==1 else .39)*h)
   for pt in range(size,9,-2):
    font=ImageFont.truetype(path,pt,index=int(os.getenv('DKU_SIGN_INDEX','2')))
    box=pen.textbbox((0,0),line,font=font)
    if box[2]-box[0]<w-22:break
   pen.text((x+(w-box[2]-box[0])/2,y+h*(ix+.5)/len(lines)-(box[1]+box[3])/2),line,font=font,fill='#'+fg)
 out=io.BytesIO();tex.save(out,format='PNG');Path('signs84.png').write_bytes(out.getvalue());return out.getvalue(),rows
def export(path):
 png,rows=atlas()
 buf=bytearray();nodes=[];meshes=[];acc=[];views=[]
 def data(blob):
  off=len(buf);buf.extend(blob);views.append(dict(buffer=0,byteLength=len(blob),byteOffset=off));buf.extend(bytes(-len(buf)%4))
  return len(views)-1
 def stream(a,typ,comp,norm=False,pos=False):
  el=dict(bufferView=data(a.tobytes()),componentType=comp,count=len(a),type=typ)
  if norm:el['normalized']=True
  if pos:el.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  acc.append(el);return len(acc)-1
 prim=defaultdict(list)
 for (name,mat),items in sorted(groups.items()):
  vertices,col,ids=zip(*items)
  p=np.asarray(vertices,dtype='<f4')
  n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);norms=np.linalg.norm(n,axis=1)
  if min(norms)<.0000001:raise ValueError((name,'degenerate face',p[norms.argmin()]))
  n/=norms[:,None]
  normal=np.repeat(n,4,axis=0)
  smooth=np.repeat(np.equal(ids,-84),4)
  if np.any(smooth):
   # Sector edge material splits are never shared with a hard stone edge.
   verts=p.reshape(-1,3)[smooth]
   keys,ix=np.unique(verts,axis=0,return_inverse=True)
   ix=ix.reshape(-1)
   sums=np.zeros_like(keys)
   np.add.at(sums,ix,normal[smooth])
   sums/=np.maximum(np.linalg.norm(sums,axis=1,keepdims=True),.00001)
   normal[smooth]=sums[ix]
  colors=np.repeat(np.array(col,np.uint8),4,axis=0)
  idx=np.arange(len(p),dtype='int32')[:,None]*4+np.array([0,1,2,0,2,3])
  idx=idx.astype('<u2' if len(p)*4<65535 else '<u4').ravel()
  att=dict(POSITION=stream(p.reshape(-1,3),'VEC3',5126,pos=True),NORMAL=stream(normal,'VEC3',5126),COLOR_0=stream(colors,'VEC4',5121,True))
  if mat==1:
   base=np.stack([np.asarray(ids)%4,np.asarray(ids)//4],axis=1)
   coords=(base[:,None]+[[.01,.97],[.99,.97],[.99,.03],[.01,.03]])/[4,rows]
   att['TEXCOORD_0']=stream(coords.reshape(-1,2).astype('<f4'),'VEC2',5126)
  tri=stream(idx,'SCALAR',5123 if idx.itemsize==2 else 5125)
  prim[name].append(dict(attributes=att,indices=tri,material=mat))
 for name,primitives in prim.items():
  nodes.append(dict(name=name,mesh=len(meshes)));meshes.append(dict(name=name,primitives=primitives))
 pv=data(png)
 def material(name,**pbr):return dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(metallicFactor=0.,roughnessFactor=.92,**pbr))
 glass=material('LoopGlass',baseColorFactor=[.45,.75,.82,.42]);glass.update(alphaMode='BLEND')
 j=dict(asset={'version':'2.0','generator':'DKU Online / Campus loop 84'},nodes=nodes,meshes=meshes,scene=0,scenes=[dict(nodes=list(range(len(nodes))))],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(buf))],materials=[material('LoopStone'),material('LoopLettering',baseColorTexture=dict(index=0)),glass],images=[dict(bufferView=pv,mimeType='image/png')],textures=[dict(source=0)])
 raw=json.dumps(j,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4)
 path.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(buf)+len(raw),len(raw),0x4e4f534a)+raw+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
 counts['chunks']=len(meshes);counts['triangles']=sum(len(v)*2 for v in groups.values()); counts['decals']=len(signs)

