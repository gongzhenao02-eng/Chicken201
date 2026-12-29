"""Small exterior components. Centre lines and offsets use the survey plane."""
from math import sin,cos,pi,hypot
from contextvars import ContextVar
from contextlib import contextmanager

_surface_log=ContextVar('paving',default=None)

@contextmanager
def record_paving(planes):
    token=_surface_log.set(planes)
    try:
        yield
    finally:
        _surface_log.reset(token)

from survey_parts52 import Plane,box,quad,tile,curtain,joints

STONE='c8c6bb'
STEEL='919a9d'
DARK='444a4b'
WHITE='e4e2db'
GLASS='496271'

def panel(a,u,y,d,w,h,n=3,m=2,c=STONE):
    a(u,y,d-.018,w,h,.035,'787972')
    for i in range(n):
        for j in range(m):
            a(u+w*((i+.5)/n-.5),y+h*((j+.5)/m-.5),d+.009,w/n-.015,h/m-.013,.036,c)

def register_walk(x,z,nx,nz,w,l):
    log=_surface_log.get()
    if log is not None:
        log.append([x,z,nx,nz,w*.5,l*.5])


def paving(a,u,d,w,l,y=.054,p=.859,q=.61,brick=False,c='b9b7b1'):
    x,_,z=a.p(u,y,d)
    register_walk(x,z,a.nx,a.nz,w,l)
    a(u,y-.024,d,w,.041,l,'827e75')
    n=max(1,round(w/p));m=max(1,round(l/q))
    for i in range(m):
        shift=.5 if brick and i%2 else 0
        for j in range(n+int(shift)):
            x0,x1=max(0,j-shift),min(n,j+1-shift)
            x=u+w*((x0+x1)*.5/n-.5)
            v=d+l*((i+.5)/m-.5)
            b=(x1-x0)*w/n*.5-.006
            r=l/m*.5-.006
            quad(a.s,c,[a.p(x+i,y,v+j) for i,j in [(-b,-r),(-b,r),(b,r),(b,-r)]],.957+.012*((3*i+j)%5))

def rail(a,u,d,w,y=.06,h=1.011,gap=.99,bars=0,glass=None):
    n=max(1,round(w/gap))
    for j in range(n+1):
        x=u+w*(j/n-.5)
        a(x,y+h/2,d,.049,h,.049,STEEL)
        a(x,y+.041,d,.104,.071,.103,DARK)
        if glass and j<n:
            quad(glass,'93adb7',[a.p(x+b,y+k,d-.016) for b,k in
                [(.03,.108),(w/n-.03,.108),(w/n-.03,h-.043),(.03,h-.043)]],both=True)
    for k in (.133,h):a.line(STEEL,(u-w/2,y+k,d),(u+w/2,y+k,d),.026)
    if bars:
        for j in range(n*bars):
            if j%bars:a(u+w*(j/(n*bars)-.5),y+h*.541,d,.02,h*.878,.021,DARK)

def bins(a,u,d,y=.049):
    for j,c in enumerate(('245372','5b6456')):
        x=u+.51*j
        a(x,y+.485,d,.487,.956,.463,'484b4a')
        a(x,y+.479,d+.237,.435,.796,.034,c)
        a(x,y+.813,d+.258,.348,.107,.019,'202626')
        a(x,y+.438,d+.257,.149,.093,.012,'e8e7e2')
        a(x,y+.996,d,.492,.068,.507,'777d7d')

def blades(a,u,d,w,l,h,seed,y=.079):
    from random import Random
    r=Random(seed)
    a(u,y-.038,d,w,.075,l,'644e3c')
    for j in range(min(420,int(w*l*12)+5)):
        x=u+(r.random()-.5)*w;z=d+(r.random()-.5)*l
        for k in range(6):
            t=k*1.047+r.random()
            a.s.leaf(r.choice(('65713c','53633d','929044','899159','5e703e')),
                     a.p(x,y,z),t,h*r.uniform(.28,.84),h*r.uniform(.55,1.17),.032,h*.16)

def racks(a,u,d,n,h=.727,y=.051):
    for j in range(n):
        x=u+.72*j
        for q in (-1,1):a.line(STEEL,(x,y,d+q*.392),(x,y+h,d+q*.392),.023)
        a.line(STEEL,(x,y+h,d-.392),(x,y+h,d+.392),.025)

def shades(a,u,y,d,w,n,p=.354,proj=.369):
    for i in range(n):
        v=y+i*p
        a(u,v,d,w,.066,proj,'676c70')
        a(u,v-.032,d+proj*.48,w,.022,.021,'333738')
    for q in (-1,1):a(u+q*(w*.5-.093),y+(n-1)*p/2,d-.084,.058,n*p,.106,DARK)

def leaf_door(a,u,d,w,h=2.479,b=.105,n=2,c=GLASS):
    a(u,b+h*.5,d,w+.082,h+.046,.115,'282e32')
    for j in range(n):
        x=u+w*((j+.5)/n-.5)
        a(x,b+h*.5,d+.064,w/n-.059,h-.089,.035,c)
        for v in (-1,1):a(x+v*(w/n*.5-.016),b+h*.5,d+.088,.025,h,.034,STEEL)
        a(x,b+1.202,d+.09,w/n-.037,.082,.016,'c5c8c2')
        a(x+(.5*w/n-.111)*(-1 if j%2 else 1),b+1.168,d+.142,.032,.749,.044,'b9c0be')
    a(u,b+.016,d+.12,w,.032,.311,STEEL)
