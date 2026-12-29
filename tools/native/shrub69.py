"""Continuous low shrub masses with irregular edges and short shoots.

Photograph-based rectangles are half-open in the plan. Keep both the
canopy silhouette and its leaf tips on the soil side of a pavement.
"""
from math import cos,sin,ceil
from random import Random
from survey_parts52 import tone


def shrubs(s,l,r,b,f,h,palette,seed,low=False,clipped=False):
    rng=Random(seed)
    step=.838 if low else .389
    n=max(2,ceil((r-l)/step))
    m=max(2,ceil((f-b)/step))
    hx=(r-l)/n
    hz=(f-b)/m
    tones=[tone(c,1) for c in palette]
    last=None
    for i in range(n+1):
        xyz=[]
        colours=[]
        for j in range(m+1):
            border=i in (0,n) or j in (0,m)
            x=l+i*hx+(0. if border else rng.uniform(-.221,.221)*hx)
            z=b+j*hz+(0. if border else rng.uniform(-.221,.221)*hz)
            wind=.778+.11*sin(x*1.358+.91*z)+.073*cos(z*2.911-x*1.219)
            v=rng.uniform(.899,.987) if clipped else wind+rng.uniform(-.182,.16)
            y=.016 if border else h*v
            xyz.append((x,y,z))
            colour=rng.choice(tones[1:] if j%5 else tones)
            colours.append(colour*(.354 if border else .877+.097*v))
            if border or low or rng.random()>.813:continue
            a=2.39996*(i*m+j)
            dx=.047*cos(a)
            dz=.062*sin(a)
            e=rng.uniform(.06,.163) if not clipped else rng.uniform(.022,.098)
            if (i+j)%2==0:
                s.reed('635137',(x,y-.021,z),(x+dx,y+e,z+dz),.007,3)
            for u in range(4):
                t=.227+u*.233
                p=(x+dx*t,y+e*t,z+dz*t)
                s.leaf(rng.choice(palette[2:]),p,a+u*2.116,.072,.061,.028,.017)
        if last is not None:
            prev,palette0=last
            for j in range(m):
                s.facet([prev[j],prev[j+1],xyz[j+1],xyz[j]],
                        [palette0[j],palette0[j+1],colours[j+1],colours[j]],
                        [(0,1,2),(0,2,3)])
        last=xyz,colours


def mass(S,put,name,groups,seed):
    for low in (False,True):
        for i,rows in enumerate(groups):
            s=S()
            for j,row in enumerate(rows):
                *rect,clip=row
                shrubs(s,*rect,seed+i*19+j,low,clip)
            x=(min(q[0] for q in rows)+max(q[1] for q in rows))/2
            z=(min(q[2] for q in rows)+max(q[3] for q in rows))/2
            put(('far' if low else '')+name+str(i),s,x,z,51)
