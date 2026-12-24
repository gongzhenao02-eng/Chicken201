"""Station primitives. Millimetre-scale relief, never an extra collision hull.
Coordinates face outwards. U is tangent, D is outward from surveyed surface.
"""
from math import pi, sin, cos, tau, hypot, atan2, sqrt
from random import Random
from survey_parts52 import Plane, quad, tile, box

MILK,AL,IRON,INK,BRONZE,STONE='e1dfd4','a8b3b4','515b60','303b40','927556','b7b6ac'
N,E,S,W=(0,-1),(1,0),(0,1),(-1,0)

def station(site):
    def make(ref, label, x,y,z, normal, distance, note, side=.22, rise=.21, grade=24):
        nx,nz=normal
        l=hypot(nx,nz)
        nx,nz=nx/l,nz/l
        eye=(distance*(nx+nz*side),distance*rise,distance*(nz-nx*side))
        s=site(ref,label,note,(x,y,z),eye,grade)
        a=Plane(s,x,z,nx,nz)
        a.y=y
        return a
    return make

def rim(a,w,h,c=AL,t=.055,d=.018,depth=.06):
    for i in [-1,1]:
        a(i*(w-t)/2,a.y,d,t,h,depth,c)
        a(0,a.y+i*(h-t)/2,d,w-2*t,t,depth,c)

def vents(a,w,h,n,c=AL,vertical=False):
    a(0,a.y,.016,w,h,.055,INK)
    rim(a,w+.092,h+.092,c,.057,.062,.104)
    for j in range(n):
        t=(j+.5)/n-.5
        if vertical:
            a(t*w,a.y,.081,w*.48/n,h,.114,c)
        else:
            a(0,a.y+t*h,.088,w,h*.54/n,.119,c)

def pan(a,w,h,n,c=STONE,cap=MILK,t=.08):
    # Folded metal panels with a recessed, continuous graphite backing
    a(0,a.y,.014,w,h,.056,IRON)
    for i in range(n):
        a(((i+.5)/n-.5)*w,a.y,.044,w/n-.026,h-.022,t,c)
    a(0,a.y+h/2,.045,w+.032,.033,t+.049,cap)

def lip(a,w,n,c=STONE,depth=.22):
    a(0,a.y-.058,.02,w,.082,depth*.74,IRON)
    for j in range(n):
        a(((j+.5)/n-.5)*w,a.y,.031,w/n-.022,.093,depth,c)
    a(0,a.y-.041,.031+depth*.5,w,.019,.024,MILK)

def drain(a,w,n,depth=.244):
    a(0,a.y-.019,0,w,.038,depth,INK)
    for sign in [-1,1]:
        a(0,a.y+.009,sign*(depth/2-.009),w,.018,.022,AL)
    for j in range(n):
        a(((j+.5)/n-.5)*w,a.y+.005,0,.49*w/n,.017,depth-.031,'818884' if j%7 else STONE)

def paving(a,w,d,n,m,colors=('b6afa1','bcb5aa','c3bbae','aba699'),stagger=True):
    rng=Random(n*91+m)
    a(0,a.y-.024,0,w,.04,d,'77756e')
    for j in range(m):
        off=.5 if stagger and j%2 else 0
        for i in range(n+int(bool(off))):
            l,r=max(0,i-off),min(n,i+1-off)
            x=((r+l)/(2*n)-.5)*w
            z=((j+.5)/m-.5)*d
            ww=(r-l)*w/n-.017
            dd=d/m-.017
            quad(a.s,rng.choice(colors),[a.p(x+ww*u,a.y,z+dd*v) for u,v in
                 ((-.5,-.5),(-.5,.5),(.5,.5),(.5,-.5))])

def strip(a,w,n,d=.07):
    # Narrow recessed light with inset warm diffuser, unlit at daytime
    a(0,a.y,d,w,.085,.21,IRON)
    for j in range(n):
        a(((j+.5)/n-.5)*w,a.y-.045,d,w/n-.106,.022,.147,'ffe6b5')
    for i in [-1,1]:a(0,a.y-.013,d+i*.101,w,.065,.025,AL)

def pipe(a,h,n,c=AL,r=.061):
    y=a.y-h/2
    a.line(c,(0,y,.11),(0,y+h,.11),r,9)
    for j in range(n):
        t=y+.16+(h-.32)*(j/(n-1) if n>1 else .5)
        a(0,t,.032,r*2.7,.086,.127,IRON)
        a.line('858e8c',(0,t-.035,.11),(0,t+.035,.11),r+.014,10)
    a.line(c,(0,y,.11),(0,y-.14,.274),r,9)
    a.line(INK,(0,y-.14,.274),(0,y-.145,.28),r*.78,9)

def blades(a,w,h,n,colors,depth=.19):
    for j in range(n):
        u=((j+.5)/n-.5)*w
        c=colors[j%len(colors)]
        a(u,a.y,.024,w/n*.59,h,.069,INK)
        a(u,a.y,depth*.5+.035,w/n*.4,h-.02,depth,c)
        a(u-w/n*.158,a.y,depth+.036,.024,h-.02,.021,MILK)

def bed(a,w,d,n,style=0,scale=1):
    # Small perennial groups in existing garden beds. No new tree occluders.
    rng=Random(int((a.x*47+a.z*89)*71))
    colors=(('445d34','678146','7b924b','879654'),
            ('5b6f3c','898446','a59a4c','ccaf59'),
            ('234d43','47644e','637e5b','6c915d'),
            ('593835','763937','924438','aa6251'))[style]
    for i in range(n):
        x=w*((i+rng.random())/n-.5)
        z=rng.uniform(-d,d)*.38
        y=a.y
        sz=scale*rng.uniform(.72,1.23)
        p=a.p(x,y,z)
        for j in range(7):
            a.s.leaf(colors[(i+j)%4],p,j*2.396+i,sz*(.13+.13*rng.random()),
                     sz*(.11+.17*rng.random()),sz*(.018 if style==1 else .047),.018)
        if i%3==1 and style in (1,3):
            tip=a.p(x+.046,y+sz*.4,z+.063)
            a.s.reed(colors[1],p,tip,.009*sz,4)
            a.s.blob('dfc788' if style==1 else 'd59386',tip,(.032,.084,.033),5,3)

def rail(a,w,h,n,c=AL):
    for i in range(n+1):
        x=(i/n-.5)*w
        a(x,a.y-h/2+.04,0,.151,.078,.174,IRON)
        a.line(c,(x,a.y-h/2,0),(x,a.y+h/2,0),.035)
    for j in (0,1):
        y=a.y+h*(.5-.46*j)
        a.line(c,(-w/2,y,0),(w/2,y,0),.042-.016*j)

def mat(a,w,d,n):
    a(0,a.y-.005,0,w,.029,d,IRON)
    for i in range(n):
        a(0,a.y+.014,((i+.5)/n-.5)*d,w-.044,.018,d/n*.6,'777976' if i%3 else AL)

def grips(a,gap,h,c=AL):
    for i in [-1,1]:
        x=i*gap/2
        for j in [-1,1]:
            y=a.y+j*h*.38
            a(x,y,0,.081,.116,.074,IRON)
            a.line(c,(x,y,0),(x,y,.137),.022)
        a.line(c,(x,a.y-h/2,.137),(x,a.y+h/2,.137),.026,8)
