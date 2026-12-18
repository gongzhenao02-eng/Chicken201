"""Shared authoring primitives. A numbered feature can include multiple parts.
Use helpers for repeated details without opening a new catalogue entry."""
from studio53 import Study, BOTH, GOLD, AL, BONE, LIGHT, MILK, OAK, BLUE, IRON, INK, JADE
from survey_parts52 import curtain, joints, tile
from math import pi, sin, cos, atan2, sqrt, tau
from random import Random
import numpy as np
import hashlib
N='182f41'; G='465758'; C='dfdacb'; W='f4eee0'; P='c38a53'; U='307b76'
B='204981'; A='bcc6c3'; Y='f3bc46'; R='c04632'; L='86b36a'; D='323536'
T='765137'; V='91adae'; S='a39d8c'; K='212a2c'; M='e99b77'; H='4e7741'
pair=(-1,1)

class Design(Study):
    def __init__(self,s,site,key,area,source,rows):
        super().__init__(s,site,None)
        self.key=key
        self.area=area
        self.source=source
        self.rows=rows
        self.current=None
    def finish(self):
        if self.current is None:return
        name,i,j,ref=self.current
        raw=self.s.tips[i:]+[tuple(row[:3]) for b in self.s.v[j:] for row in b]
        assert raw and np.isfinite(raw).all(),(self.key,name)
        if self.rows is not None:
            pts=np.array(raw)
            lo=pts.min(0);hi=pts.max(0)
            # Discard placement, colour, size and repeated vertex samples.
            unit=(pts-lo)/np.maximum(hi-lo,.00001)
            unit=unit[:,[2,1,0]] if self.nx else unit
            if self.nx>0:unit[:,0]=1-unit[:,0]
            if self.nz<0:unit[:,[0,2]]=1-unit[:,[0,2]]
            shape=np.unique((unit*1024).round().astype('<i2'),axis=0)
            fp=hashlib.sha256(shape.tobytes()).hexdigest()
            self.rows.append(dict(zone=self.area,mesh=self.key,feature=name,source=ref,
                center=((lo+hi)/2).round(3).tolist(),size=(hi-lo).round(3).tolist(),shape=fp))
        self.current=None
    def m(self,name,ref=None):
        self.finish()
        self.current=(name,len(self.s.tips),len(self.s.v),ref or self.source)
    def b(self,c,x,y,z,w,h,d):
        self(x,y,z,w,h,d,c)
    def beam(self,c,r,*points):
        for p,q in zip(points,points[1:]): self.line(c,p,q,r,5)
    def q(self,c,*pts):self.poly(c,*pts)
    def disk(self,c,x,y,z,r,h=.018,n=12):self.face(c,x,y,z,r,h,n)
    def arc(self,c,x,y,z,r,th=.019,lo=0,hi=tau,f=1,n=18):
        self.beam(c,th,*[(x+r*cos(i),y+f*r*sin(i),z)for i in np.linspace(lo,hi,n+1)])
    def words(self,x,y,z,text,h=.122,c=W):
        # Engraved block lettering, in metre units. No device font, no image quads.
        glyphs={'A':'25755','B':'65656','C':'34443','D':'65556','E':'74647','F':'74644','G':'34553','H':'55755','I':'72227','J':'11152','K':'55655','L':'44447','M':'57755','N':'57775','O':'25552','P':'65644','Q':'25573','R':'65655','S':'34216','T':'72222','U':'55552','V':'55552','W':'55775','X':'55255','Y':'55222','Z':'71247','0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71111','8':'75757','9':'75717','-':'00700',' ':'00000','+':'02720','/':'11244'}
        p=h/5
        for i,g in enumerate(text):
            # In particular CCTW must be legible as a W rather than H.
            if g in ('W','V','U'):
                cx=x+(i-(len(text)-1)/2)*4*p
                pts={'W':[(-1.47,2.26),(-.96,-2.23),(0,.32),(.96,-2.23),(1.47,2.26)],
                     'U':[(-1.17,2.25),(-1.17,-1.68),(-.63,-2.164),(.63,-2.164),(1.17,-1.68),(1.17,2.25)],
                     'V':[(-1.346,2.24),(0,-2.221),(1.346,2.24)]}[g]
                for (x1,y1),(x2,y2) in zip(pts,pts[1:]):
                    dx=x2-x1;dy=y2-y1
                    r=.379*p/sqrt(dx**2+dy**2)
                    def pos(u,v,q):
                        return (cx+u*p+q*dy*r,y+v*p-q*dx*r,z+.001)
                    self.q(c,pos(x1,y1,-1),pos(x1,y1,1),pos(x2,y2,1),pos(x2,y2,-1))
                continue
            for j,v in enumerate(glyphs[g]):
                prev=0
                for k,bit in enumerate(f'{int(v):03b}0'):
                    if bit=='1':continue
                    if k>prev:
                        u=x+((i-(len(text)-1)/2)*4+(prev+k-1)/2-1)*p
                        self.q(c,(u-p*(k-prev)/2,y+(1.48-j)*p,z),(u+p*(k-prev)/2,y+(1.48-j)*p,z),
                                 (u+p*(k-prev)/2,y+(2.52-j)*p,z),(u-p*(k-prev)/2,y+(2.52-j)*p,z))
                    prev=k+1
    def vine(self,x,y,z,sz=1,seed=16):
        rng=Random(seed)
        for _ in range(12):
            self.leaf(rng.choice(('68894c','507340','a6b45e','759a62')),x,y,z,rng.random()*tau,sz*rng.uniform(.109,.265),sz*rng.uniform(.11,.38),.035*sz)
    def hedge(self,x,z,w,d,h=.53,seed=86):
        rng=Random(seed)
        self.b('4d6638',x,h*.41,z,w,h*.78,d)
        cnt=max(2,int(w*d*3))
        for _ in range(cnt):
            self.oval(rng.choice(('587732','547b41','718b3d','789148','426033')),x+rng.uniform(-w*.46,w*.46),h*.76,z+rng.uniform(-d*.4,d*.4),.35,h*rng.uniform(.19,.43),min(.36,d*.37),5)
    def planks(self,x,y,z,w,d,axis=0,c=OAK,n=6):
        for i in range(n):
            if axis:self.b(c,x+((i+.5)/n-.5)*w,y,z,w/n-.009,.07,d)
            else:self.b(c,x,y,z+((i+.5)/n-.5)*d,w,.07,d/n-.009)

def make(S,put,zones,rows=None):
    for key,name,site,ref,build,slot in zones:
        obj=S()
        a=Design(obj,site,key,name,ref,rows)
        build(a)
        a.finish()
        put(key,obj,*site[:2],slot)

def grove(a,x,y,z,r,h,n,autumn=False):
    rng=Random(round(x*934+z*121))
    palette=('8d9a49','77904a','ada847','b7ab61','c5ae4c') if autumn else ('3c6937','4d7536','588648','739c55','92af5b')
    a.oval(palette[0],x,y,z,.636*r,.726*h,.676*r,8)
    for j in range(n):
        theta=j*2.397
        t=(j+.36)/n*1.91-.941
        dist=r*sqrt(1-t*t)*rng.uniform(.692,.911)
        u=x+dist*cos(theta);d=z+dist*sin(theta);v=y+h*t
        c=palette[min(4,max(0,int(t*2+rng.uniform(1.1,3.1))))]
        radius=r*rng.uniform(.209,.37)
        a.oval(c,u,v,d,radius,radius*rng.uniform(.591,.911),radius*.92,5)
        if j%6==1:a.line('665335',(x,y-h*.753,z),(u,v,d),.029,5)
        for k in range(6):
            tt=k*2.4
            a.leaf(c,u+.61*radius*cos(tt),v,d+.704*radius*sin(tt),tt,.825*radius,rng.uniform(-.48,.511)*radius,.246*radius)
