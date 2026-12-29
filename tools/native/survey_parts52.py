"""Geometry shared by the campus build and the standalone V52 layer.
Units are metres. Origins refer to the same east/south plan as the scene.
"""
import math
import random
from functools import lru_cache
from math import sin, cos, pi
import numpy as np

TAU=2*pi
@lru_cache(maxsize=None)
def tone(c,gain):
    from mesh import pigment
    return np.asarray(pigment(c))*gain

def quad(s,c,pts,gain=1.,both=False):
    idx=[(0,1,2),(0,2,3)]
    if both:idx.extend([(2,1,0),(3,2,0)])
    s.facet(pts,[tone(c,gain)]*4,idx)

def box(s,c,x,y,z,w,h,d):
    q=[(x+a*w/2,y+b*h/2,z+k*d/2) for b in (-1,1)
       for a,k in ((-1,-1),(-1,1),(1,1),(1,-1))]
    for ids,light in (((0,3,2,1),.56),((4,5,6,7),1.06),((0,1,5,4),.86),
                      ((1,2,6,5),.94),((2,3,7,6),.72),((3,0,4,7),.78)):
        quad(s,c,[q[i] for i in ids],light)

def tile(s,c,x,y,z,w,d):
    quad(s,c,[(x+a*w*.5,y,z+b*d*.5) for a,b in ((-1,-1),(-1,1),(1,1),(1,-1))])

IVORY='e6e3d9'
GASKET='303635'
ALU='abb0ad'
DARK='555b59'
GLASS='567484'
LAMPS='ffe4ad'
EDGE='c7c8c1'
class Plane:
    """Facade coordinates U right, Y up, D towards the pedestrian."""
    def __init__(self,s,x,z,nx,nz):
        self.s=s
        self.x=x
        self.z=z
        l=math.hypot(nx,nz)
        self.nx=nx/l
        self.nz=nz/l

    def p(self,u,y,d):
        return self.x+u*self.nz+d*self.nx,y,self.z-u*self.nx+d*self.nz

    def __call__(self,u,y,d,w,h,t,c):
        if self.nx*self.nz==0:
            box(self.s,c,*self.p(u,y,d),t if self.nx else w,h,w if self.nx else t)
            return
        v=[self.p(u+a*w*.5,y+b*h*.5,d+k*t*.5) for b in (-1,1)
           for a,k in ((-1,-1),(-1,1),(1,1),(1,-1))]
        for face,g in (((0,3,2,1),.56),((4,5,6,7),1.06),((0,1,5,4),.86),
                       ((1,2,6,5),.94),((2,3,7,6),.72),((3,0,4,7),.78)):
            quad(self.s,c,[v[i] for i in face],g)

    def line(self,c,a,b,r,n=7):
        self.s.reed(c,self.p(*a),self.p(*b),r,n)

def curtain(a,u,d,w,count,levels,face=ALU):
    # A complete back pan stops the previous storey bands showing through
    # at the sill. The outer stainless noses project past the black seals.
    h=levels[-1]-levels[0]
    y=(levels[-1]+levels[0])*.5
    a(u,y,d-.092,w,h,.103,GASKET)
    pitch=w/count
    for i in range(count+1):
        x=u+w*(i/count-.5)
        a(x,y,d+.017,.066,h,.143,GASKET)
        a(x,y,d+.098,.04,h,.034,face)
        if i==count:continue
        for lo,hi in zip(levels,levels[1:]):
            a(x+pitch*.5,(lo+hi)*.5,d,pitch-.042,hi-lo-.025,.06,GLASS)
    for top in levels:
        a(u,top,d+.024,w,.083,.115,DARK)
        a(u,top+.018,d+.091,w,.032,.02,face)

SAND='d9d0bd'
REVEAL='948e82'
SHADOW='34393c'
RAIL='b4babc'
COPING='c3bfb2'
def joints(a,u,y,d,w,h,depth=.24,color=SAND,rows=7,cols=1):
    a(u,y+h*.5,d-depth*.5,w,h,depth,color)
    for j in range(1,rows):
        a(u,y+h*j/rows,d+.005,w,.015,.012,REVEAL)
    for j in range(1,cols):
        a(u+w*(j/cols-.5),y+h*.5,d+.005,.014,h,.014,REVEAL)

def stairs(a,u,width,rise,n,at,tread,rails):
    high=rise*n
    a(u,high*.5,at*.5-.04,width,high,at+.13,COPING)
    for i in range(n):
        y=high-rise*i
        d=at+tread*(i+.5)
        a(u,y*.5,d,width,y,tread+.006,'b7b4aa')
        a(u,y-.031,d+tread*.499,width,.036,.022,'5a5850')
        a(u,y+.004,d+.33*tread,width,.011,.043,IVORY)
        for j in range(1,round(width/1.23)):
            a(u+width*(j/round(width/1.23)-.5),y+.003,d,.012,.01,tread-.025,'786f61')
    for pos in rails:
        for x,y in ((at-.27,high),(at+n*tread+.09,0.)):
            a.line(RAIL,(pos,y,x),(pos,y+.878,x),.027)
            a(pos,y+.04,x,.104,.074,.109,SHADOW)
        for top in (.887,.521):
            a.line(RAIL,(pos,high+top,at-.36),(pos,high+top,at),.029)
            a.line(RAIL,(pos,high+top,at),(pos,top,at+n*tread),.029)
            a.line(RAIL,(pos,top,at+n*tread),(pos,top,at+n*tread+.32),.029)

BUSH=('384e2b','51683b','698140','384f34','485f38','73894b')
def hedge(s,start,end,w,h,seed,palette=BUSH,low=False):
    """A continuous clipped crown. Folded leaf tips break the silhouette.
    Randomness is in object space. No change of phase at a camera cut.
    """
    rng=random.Random(seed)
    x,z=start
    length=math.dist(start,end)
    dx,dz=(end[0]-x)/length,(end[1]-z)/length
    def p(u,v,y):return x+u*dx-v*dz,y,z+u*dz+v*dx
    shape=[(-.33,.018),(-.478,.246),(-.498,.745),(-.43,.911),
           (-.211,.986),(.193,1.),(.431,.916),(.497,.72),(.469,.251),(.35,.017)]
    n=max(1,round(length/(1.162 if low else .233)))
    def colours(i):
        a,b=tone(palette[3],1.),tone(palette[1],1.)
        return [(a+(b-a)*(.5+.21*sin(.632*i+seed+.32*t)+.071*cos(i*1.67-t)))*shade
                for t,shade in enumerate((.43,.68,.839,.931,1.02,1.,.97,.852,.668,.41))]
    for i in range(n+1):
        current=colours(i)
        u=i/n*length
        jitter=.043*sin(2.19*u+seed)+.019*cos(u*4.79)+rng.uniform(-.021,.027)
        jitter*=min(1.,h*2.56)
        section=[p(u,v*w+rng.uniform(-.019,.02),y*h+jitter*y) for v,y in shape]
        if i:
            for j in range(9):
                # Interpolate through the bends, not nine stacked blocks.
                s.facet([prev[j],section[j],section[j+1],prev[j+1]],
                        [last[j],current[j],current[j+1],last[j+1]],
                        [(0,1,2),(0,2,3),(2,1,0),(3,2,0)])
        if i in (0,n):
            for j in range(4):quad(s,palette[3],[section[j],section[j+1],section[-j-2],section[-j-1]],.84,True)
        last,prev=current,section
        if low:continue
        for j in range(19):
            side=rng.choice((-1,1))
            yy=rng.uniform(.292,.96)
            zz=side*((.491 if yy<.76 else .481-.486*(yy-.76))*w)
            if j<8:
                yy=.978
                zz=rng.uniform(-.413,.413)*w
            point=p(u+rng.uniform(-.09,.09),zz,h*yy+jitter*yy)
            angle=math.atan2(dz,dx)+side*1.57+rng.uniform(-1.36,1.36)
            s.leaf(rng.choice(palette),point,angle,rng.uniform(.049,.113),
                   rng.uniform(-.051,.082),rng.uniform(.015,.038),rng.uniform(-.017,.029))

def cloud(s):
    # IMG_3972. Elliptical caps rise directly out of the lawn. Store analytic
    # unit normals in the shared colour stream for smooth porcelain highlights.
    # 3972–73. Front stone rises near the sign, with several low detached
    # shoulders and a small outlier on the left. Use a rounded upper
    # section and nearly upright sides rather than eleven identical arcs.
    domes=stone_shapes()
    xx,zz,rx,rr,hh=np.array(domes).T
    exponent=np.where(np.isin(np.arange(len(xx)),[4,5,6,8]),.514,.922)
    # B09, 0531. The broad stone in front has a flatter crown
    # and a steeper right shoulder. Preserve the existing foot ellipse.
    exponent[6]=.316
    lean=.118*np.sin(1.82*np.arange(len(xx)))
    lean[6]=.051
    for ix,(x,z,r,rz,h) in enumerate(domes):
        pts,colors,faces=[],[],[]
        n=38 if ix<16 else 17
        for i in range(14):
            a=(pi/2)*(i/13)
            for j in range(n):
                b=TAU*j/n
                u,v,w=cos(a)*cos(b),sin(a),cos(a)*sin(b)
                power=exponent[ix]
                rho=max(.0000001,cos(a))**power
                drift=lean[ix]
                pts.append((x+r*(rho*cos(b)+drift*v),h*v-.022,z+rz*rho*sin(b)))
                normal=np.asarray([cos(b)*cos(a)/r,
                                   (power*sin(a)*rho-drift*cos(b)*cos(a)**2)/h,
                                   sin(b)*cos(a)/rz])
                colors.append(.5+.5*normal/np.linalg.norm(normal))
                if i<13:
                    a0=i*n+j
                    b0=i*n+(j+1)%n
                    faces.append((a0,a0+n,b0))
                    if i<12:faces.append((b0,a0+n,b0+n))
        # Direction stores normal, magnitude stores contact visibility.
        # Measure against the neighbouring leaning ellipsoids offline.
        X,Y,Z=np.array(pts).T[:,:,None]
        V=(Y+.022)/hh
        dist=np.sqrt(((X-xx)/rx-lean*V)**2+((Z-zz)/rr)**2)
        gap=dist-np.maximum(0,1-V*V)**(.5*exponent)
        gap=np.hypot(np.maximum(gap,0),np.maximum(V-1,0))
        gap[:,ix]=10
        visibility=1-.48*np.exp(-gap.min(axis=1)*6.2)
        colors=.5+(np.array(colors)-.5)*visibility[:,None]
        s.facet(pts,colors,faces)

def stone_shapes():
    from exterior87.east1227 import OUTLIERS
    return [(-4.64,-.592,.374,.36,.231),(-2.73,.34,.41,.504,.343),
           (-2.17,-.47,1.01,.665,.538),(-1.528,.518,.871,.59,.628),
           (-.73,-.439,.723,.811,1.061),(.22,-.26,1.492,.989,1.201),
           (1.195,.779,.957,.711,.986),(1.24,-.665,.595,.648,.851),
           (1.876,-.142,.654,.601,.688),(2.543,-.332,.729,.612,.371),
           (2.72,.602,.674,.463,.295),(3.551,-.724,.478,.362,.231),
           (-.874,1.211,.646,.408,.305),(-.045,1.418,.38,.373,.219),
           (-2.262,.794,.389,.366,.201),(1.94,-1.079,.524,.479,.39),
           *OUTLIERS]

def lawn_sign(S):
    s=S()
    # Round chrome foot, two uprights, inset frame and the two columns
    # of the blue warning plaque visible at the paving edge in 3973.
    for y,r,h,c in [(.014,.163,.026,'444848'),(.034,.154,.023,'a6aeaf'),
                     (.052,.142,.021,'c5cbca'),(.071,.043,.019,'818786')]:
        s.disk(c,0,y,0,r,h,n=24)
    for u in (-.028,.028):s.reed('bac0bd',(u,.058,0),(u,.927,0),.007,7)
    box(s,'888f90',0,.791,0,.081,.026,.028)
    box(s,'b1b7b7',0,1.049,0,.365,.288,.023)
    box(s,'173257',0,1.049,.013,.348,.273,.005)
    for u in (-.161,-.019,.161):box(s,'b1bcc0',u,1.049,.017,.004,.245,.002)
    for y in (.929,1.168):box(s,'b1bcc0',0,y,.017,.324,.004,.002)
    from wayfinding67 import text
    a=Plane(s,0,0,0,1)
    text(a,.069,1.116,.02,'禁止攀爬',.155,.036)
    text(a,.069,1.034,.02,'NO',.064,.025)
    text(a,.069,.994,.02,'CLIMBING',.152,.024)
    s.reed('c9d4cf',(-.147,1.007,.019),(-.036,1.045,.019),.007,5)
    s.reed('c9d4cf',(-.138,1.117,.019),(-.066,1.052,.019),.006,5)
    s.disk('c7d5cc',-.117,1.121,.02,.014,.025,n=8)
    return s
