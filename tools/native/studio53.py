"""Small site-specific sculptures in the existing east/south plan (metres).

A study is a modelling decision, not a component or an instance. Repeated
details share the same study. Bounds can be collected without generating
any extra in-game objects. Nothing here registers a door or destination.
"""
from math import cos, sin, pi
from random import Random
import numpy as np
from survey_parts52 import Plane, quad, tone

# The historic study inventory includes set dressing absent in the field
# photographs. Offline study exports still catalogue these prototypes.
RETIRED={'Rill','Team','Commons','South','Hall','Arc','Front','Crest','Dorm','Grad','Plant','Single','Trellis','Span'}
EMITTERS={'Music','Span','Read','Chalk','Trellis','Rill','Plant','Slot','Shade','Arc','Shore','Commons','Waters'}
INK='343c3e'
IRON='636d6e'
AL='b6bcba'
BONE='e3ddcb'
OAK='946040'
GOLD='c19253'
JADE='367775'
BLUE='245277'
MILK='f9f2db'
LIGHT='ffdf98'
BOTH=(-1,1)
TAU=2*pi

class Study(Plane):
    def __init__(self,s,site,note):
        super().__init__(s,*site)
        self.notes=note
        self.start=None

    def finish(self):
        if self.start is None or self.notes is None:return
        # Sculpture uses two vertex streams for hard surfaces and organic forms.
        begin,offset,caption,tag=self.start
        v=self.s.tips[begin:]+[tuple(row[:3]) for part in self.s.v[offset:] for row in part]
        assert v and np.isfinite(v).all(),caption
        lo=np.min(v,axis=0)
        hi=np.max(v,axis=0)
        self.notes.append((caption,tag,np.round(lo,3).tolist(),np.round(hi,3).tolist()))
        self.start=None

    def mark(self,caption,tag='补景'):
        self.finish()
        self.start=(len(self.s.tips),len(self.s.v),caption,tag)

    def fix(self,caption):
        self.mark(caption,'修补')

    def circle(self,c,u,y,d,r,h,n=12,r2=None):
        self.s.disk(c,*self.p(u,y,d),r,h,r2,n)

    def oval(self,c,u,y,d,w,h,t,n=8):
        self.s.blob(c,self.p(u,y,d),(w,h,t) if self.nz else (t,h,w),n,4)

    def face(self,c,u,y,d,r,h=.012,n=12):
        self.line(c,(u,y,d-h/2),(u,y,d+h/2),r,n)

    def poly(self,c,*pts):
        if len(pts)==4:
            quad(self.s,c,[self.p(*p) for p in pts],1.,True)
        else:
            self.s.facet([self.p(*p) for p in pts],[tone(c,1.)]*3,[(0,2,1),(1,2,0)])

    def run(self,c,r,*pts):
        for p,q in zip(pts,pts[1:]): self.line(c,p,q,r,6)

    def ring(self,c,u,y,d,r,t,n=22):
        self.s.torus(c,*self.p(u,y,d),r,t,n)

    def leaf(self,c,u,y,d,ang,length,lift,w):
        self.s.leaf(c,self.p(u,y,d),ang,length,lift,w)

    def tuft(self,u,y,d,scale=1,colors=('577237','859745','afae64'),n=16):
        for i in range(n):
            j=i*2.4
            self.leaf(colors[i%len(colors)],u,y,d,j,scale*(.13+.09*sin(j)),
                      scale*(.228+.114*cos(j)),scale*.026)

    def bloom(self,u,y,d,c,r=.046,n=5):
        for j in range(n):
            t=j*TAU/n
            self.leaf(c,u,y,d,t,r,r*.46,r*.38)
        self.circle('e8b45c',u,y+.007,d,.27*r,.018,6)

    def badge(self,u,y,d,text,scale,c):
        # A 3×5 stencil, formed from horizontal runs rather than image decals.
        alphabet={'A':'25755','B':'65656','C':'34443','D':'65556','E':'74647',
                  'F':'74644','G':'34553','H':'55755','I':'72227','J':'11152',
                  'K':'55655','L':'44447','M':'57755','N':'57555','O':'25552',
                  'P':'65644','R':'65655','S':'34216','T':'72222','U':'55552',
                  'W':'55775','Y':'55222','0':'75557','1':'26227','2':'71747',
                  '3':'71717','4':'55711','5':'74717','6':'74757','7':'71111',
                  '8':'75757','9':'75717','-':'00700',' ':'00000'}
        for i,letter in enumerate(text):
            for j,row in enumerate(alphabet[letter]):
                bits=f'{int(row):03b}0'
                start=0
                for k,bit in enumerate(bits):
                    if bit=='1':continue
                    if k>start:
                        x=u+((i-(len(text)-1)*.5)*4+(start+k-1)/2-1)*scale
                        self(x,y+(2-j)*scale,d,(k-start)*scale,.98*scale,.006,c)
                    start=k+1

def install(S,put,flat,data,collect=None,retired=()):
    from court53 import zones as court
    from rooms53 import zones as rooms
    from walk53 import zones as walk
    from garden53 import zones as garden
    from life53 import zones as life
    for label,area,site,builder in court+rooms+walk+garden+life:
        if label in retired:continue
        entries=[]
        s=S()
        a=Study(s,site,entries if collect is not None else None)
        builder(a)
        a.finish()
        if collect is not None:collect.append((label,area,site,entries))
        put('fw53'+label,s,*site[:2],40 if label in EMITTERS else 24)


# Horizontal footprint before the avatar-radius dilation. Decorations on
# walls, over water, inside existing beds or on seats need no second hull.
SOLIDS = [
    (96,-102.129,3.214,1.083),(-6.7,-105.17,.89,.664),(-7.894,-105.415,.08,.07),
    (-8.876,-104.959,.341,.341),(-5.577,-105.26,.182,.192),(-4.255,-104.723,.416,.416),
    (10.87,-99.9,.438,.093), (24.428-1.346,-87.72,.194,.183),
    (-249.988,-79.586,.252,.265),
    (386.459,-97.479,.198,.151),(394.572,-101.132,.22,.226),
    (-329.226,-27.78,.067,.067),(-336.71,-33.167,.084,.084),
]
def walkgrid(mask,x,z):
    # The stand file is cumulative. Restore the dry approaches previously
    # occupied by the registration table, course board, luggage and posts.
    for x0,x1,z0,z1 in [(-155.48,-151.35,150.5,154.0),(-155.25,-142.54,114.7,115.18),
                         (-112.64,-110.4,26.9,29.33),(-274.75,-272.42,-12.4,-10.2),
                         (-272.4,-271.58,-2.59,-.46)]:
        mask[(x>=x0)&(x<=x1)&(z>=z0)&(z<=z1)]=1
    for u,v,w,h in SOLIDS:
        cols=np.flatnonzero(abs(x.ravel()-u)<w+.79)
        rows=np.flatnonzero(abs(z.ravel()-v)<h+.79)
        dx=np.maximum(0,abs(x.ravel()[cols]-u)-w)
        dz=np.maximum(0,abs(z.ravel()[rows]-v)-h)
        mask[np.ix_(rows,cols)]&=(dz[:,None]**2+dx**2>=.79**2).astype(mask.dtype)
