"""South gate sculpture, cut silver sheets over a pointed intersecting vault.
The video reconstruction is scale-free. One course is set by matching the
original campus datum at the very tip, while retaining the original anchor.
"""
from geometry import *

from gate_profile import (CENTER,PITCH,NX,NZ,RISE,FLOOR,DECK,HEIGHT,W,D,
                          A,B,CROWN,dims,recess,height,ROWS)

SILVER=(229,230,229)
PEARL=(241,241,238)
GRANITE=(214,213,207)
BLACK=(47,46,44)
TRIM=(102,98,92)
TOWER=dict(center=CENTER,tiles=[NX,NZ],pitch=PITCH,rise=RISE,floor=FLOOR,
           deck=DECK,outer=[W,D],arch=[A,B,CROWN],top=DECK+HEIGHT)

def shell():
    body=Batch("Gate.Pleats","tower","body",CENTER)
    def contour(along,u,h,fold):
        w,d,slot=dims(h)
        # F236, F384–443, F451–464, F1431. Keep the ribbed base nearly
        # planar, then roll its returns into a pair of narrow tapered
        # crowns. Adjacent faces use the same radius at u=1. The slit
        # and both arch spring lines remain on the registered axes.
        roll=.295*smooth((h-9.935)/4.13)+.681*smooth((h-13.295)/4.66)
        radial=lerp(1.,1./sqrt(1.+u*u),roll)
        if along==0:
            return (slot+(w-slot)*u*radial,DECK+h,
                    d*(radial-recess(h)*max(0.,1.-u)**1.308)-fold*.096*(d/D)**.77)
        # At the oblique sight lines the tips of deep folds would hide
        # all but the last strip. The side flutes turn shallow above
        # the spring as the side contracts faster than the front.
        furrow=.103*(w/W)**.79*(1.-.842*smooth((h-3.08)/7.12))
        return (slot+(w-slot)*radial-fold*furrow,DECK+h,d*u*radial)
    def mirror(p):return (sx*p[0],p[1],sz*p[2])
    def vertex(along,u,h,fold):return mirror(contour(along,u,h,fold))
    def baseHeight(t):
        # Intrados at the cut edge. The apex rises a little towards the centre.
        return 3.063*sqrt(max(0,(1-t)*(1+.235*t)))
    # In frames 451–464 the fluting meets a plain rolled sheet partway up.
    # Register every crease and both sides of the deep slot on the same
    # course. Keep the arch, spring line, plinth and original tip datums.
    def fluting(t):return 1.-smooth((t-.498)/.026)
    # Split both returns on the same set of crease parameters. Extra
    # samples close to the foot keep the curve vertical at the spring.
    # Far shoulders in F444–467 and F493–522 give 16.1–17.1 cycles
    # per extrapolated width. Keep the smooth arris outside the 15 ribs.
    params=sorted({i/(2*n) for n in (7,11) for i in range(2*n+1)}|{.992,.9994})
    def tooth(r,n):return round(1-abs((r*2*n)%2-1),10)
    for sx,sz,quarter in [(-1,-1,'NW'),(1,-1,'NE'),(-1,1,'SW'),(1,1,'SE')]:
        body.part('Folded stainless shell '+quarter)
        def coated(along):
            front=(0,0,sz) if not along else (sx,0,0)
            # Ends of both arch cuts share the same parameter along the spring.
            count,foot=(11,4) if along==0 else (7,3)
            q=(A-.099)/(W-.099) if not along else B/D
            edge=.931 if not along else .901
            sample=[(q*r,tooth(r,count)) for r in params[:-1]]
            sample.extend([(lerp(q,edge,i/(foot*2)),i%2) for i in range(2*foot+1)])
            sample.append((1.,0))
            v=ROWS
            def end(u):
                # A narrow pair of crowns rises above the outer shoulders.
                return HEIGHT-(.085+.245*u**4 if not along else .33+.245*(1-u*u))
            # Flatten both the geometry and its normal field above the belt.
            def at(u,f,t):
                h=height(baseHeight(u/q),end(u),t)
                return vertex(along,u,h,f*fluting(t))
            def normal(t,side):
                a=lerp(u0,u1,side)
                width=fluting(t)
                fold=lerp(f0,f1,side)*width
                # Surface derivative at constant height retains a straight bright arris.
                h=height(baseHeight(a/q),end(a),t)
                dh=sub(vertex(along,a,min(HEIGHT,h+.001),fold),vertex(along,a,max(0,h-.001),fold))
                dx=sub(vertex(along,u1,h,f1*width),vertex(along,u0,h,f0*width))
                if t>=.524:
                    dx=sub(vertex(along,a+.0004,h,0),vertex(along,a-.0004,h,0))
                n=unit(cross(dh,dx))
                if dot(n,front)<0:n=scale(n,-1)
                # Subtle panel camber in the sheet. No noisy normal maps on the silhouette.
                tangent=unit(sub(dx,scale(n,dot(n,dx))))
                return unit(vadd(n,scale(tangent,(side-.5)*(.031*width if not margin else .013*width))))
            ceiling=[]
            for i,((u0,f0),(u1,f1)) in enumerate(zip(sample,sample[1:])):
                margin=i==len(sample)-2
                p0=p1=None
                for j,t in enumerate(v):
                    a,b=at(u0,f0,t),at(u1,f1,t)
                    na,nb=normal(t,0),normal(t,1)
                    sa,sb=1-.17*f0*fluting(t),1-.17*f1*fluting(t)
                    if j:
                        rgb=PEARL if margin else tint(SILVER,(1.02 if f0>f1 else .99)*(.945 if sx<0 else 1.))
                        if not along and i==0:rgb=tint(rgb,.66)
                        # Integer family unchanged. Within it, identify
                        # the broad faces (.10/.20), side faces (.30/.40)
                        # and outer arrises. These remain continuous
                        # across the valley and the rolled upper sheet.
                        band=.1+.2*along+(.1 if f0>f1 else 0.)
                        body.face([p0,p1,b,a],(SATIN if margin else STEEL)+band,rgb,front,
                                  [n0,n1,nb,na],[sa,sb,sb,sa])
                    p0,p1,n0,n1=a,b,na,nb
                ceiling.append((a,b))
                # The continuous deck already closes the bottom of each
                # pier. A second coplanar triangle fan would show through.
            return q,count,ceiling,v
        xq,nx,capX,rows=coated(0)
        zq,nz,capZ,_=coated(1)
        body.part('Groined arch '+quarter)
        def vault(along):
            # Two intersecting intrados surfaces meet precisely on a shared rib.
            # Each rib starts on a folded vertical lip, not a flat occluder.
            # Orient by the local tangent of the arch, including its crown.
            def path(r):
                u,v=xq*r,zq*r
                h=baseHeight(r)
                a=contour(0,u,h,tooth(r,nx))
                b=contour(1,v,h,tooth(r,nz))
                c=(a[0],DECK+CROWN*sqrt(max(0,(1-r)*(1+.235*r))),b[2])
                return (a if not along else b),c
            def rib(r,t,k):
                a,c=path(r)
                p=mix(a,c,t)
                p=(p[0],lerp(a[1],c[1],t**1.12),p[2])
                deep=.062*k
                x,y,z=p
                return mirror((x+(deep*r if not along else 0),y+deep*(1-r*r),z+(deep*r if along else 0)))
            # All return strips meet the same crease including the diagonal of the vault.
            previous=None
            for i,r in enumerate(params):
                row=[rib(r,j/12,j%2) for j in range(13)]
                if i:
                    q=(r+params[i-1])*.5
                    vertical=-sqrt(1-q*q)
                    front=(-sx*q,vertical,0) if not along else (0,vertical,-sz*q)
                    for j in range(12):
                        c=tint(SILVER,.90 if j%2 else .98)
                        body.face([previous[j],previous[j+1],row[j+1],row[j]],
                                  STEEL,c,front,ao=(.73,.86,.86,.73) if j%2 else (.86,.73,.73,.86))
                previous=row
            return [rib(0,j/12,j%2) for j in range(13)]
        lip=vault(0)
        vault(1)
        body.part('Central reveal '+quarter)
        topEdge=[vertex(0,0,height(baseHeight(0),HEIGHT-.085,t),0) for t in rows]
        ridge=[mirror((dims(h)[2],DECK+h,0)) for h in (height(CROWN,HEIGHT-.085,t) for t in rows)]
        for j in range(len(rows)-1):
            if j==0:
                start=mix(topEdge[1],ridge[1],.5)
                for a,b in zip(lip,lip[1:]):body.face([a,b,start],SATIN,SILVER,(-sx,0,0),ao=.7)
                body.face([lip[0],topEdge[1],start],SATIN,SILVER,(-sx,0,0),ao=.7)
                body.face([start,ridge[1],lip[-1]],SATIN,SILVER,(-sx,0,0),ao=.7)
            elif j==1:
                # The lower fan meets both halves of this seam. Share the
                # midpoint so the oblique metal strip has no T-junction.
                for a,b in ((topEdge[2],topEdge[1]),(ridge[1],ridge[2]),(ridge[2],topEdge[2])):
                    body.face([start,a,b],SATIN,TRIM,(-sx,0,0),ao=.54)
            else:
                body.face([topEdge[j],ridge[j],ridge[j+1],topEdge[j+1]],SATIN,TRIM,(-sx,0,0),ao=.54)
        # Curved closures at the tip.
        center=mirror((.397,DECK+HEIGHT-.21,.287))
        for a,b in capX+capZ+[(ridge[-1],topEdge[-1]),(capZ[0][0],ridge[-1])]:
            body.face([a,b,center],SATIN,SILVER,UP)


def course(i,j):
    if not (0<=i<NX and 0<=j<NZ):return 0
    return min(5,1+min(i,NX-1-i)+min(j,NZ-1-j))
def podium():
    p=Batch("Gate.Podium","tower","body",CENTER)
    pieces=Batch("Gate.Fittings","tower","detail",CENTER)
    rng=random.Random(934721)
    w,d=PITCH*NX*.5,PITCH*NZ*.5
    p.part('Granite terrace')
    for i in range(NX):
        for j in range(NZ):
            step=course(i,j)
            x,z=(i+.5)*PITCH-w,(j+.5)*PITCH-d
            high=FLOOR+step*RISE
            base=high-.134
            stone=tint(GRANITE,rng.uniform(.955,1.036))
            # Corners are cut back a whole module at every riser.
            adjacent=[course(i,j-1),course(i+1,j),course(i,j+1),course(i-1,j)]
            top=[];lower=[];ao=[]
            for k,(a,b) in enumerate([(-1,-1),(1,-1),(1,1),(-1,1)]):
                top.append((x+a*(PITCH*.5-.0055),high,z+b*(PITCH*.5-.0055)))
                lower.append((x+a*PITCH*.5,high-.005,z+b*PITCH*.5))
                ao.append(.927 if max(adjacent[k-1],adjacent[k])>step else 1.)
            p.face(top,STONE,stone,UP,ao=ao)
            for k,n in enumerate([(0,0,-1),(1,0,0),(0,0,1),(-1,0,0)]):
                k1=(k+1)%4
                a,b=lower[k],lower[k1]
                p.face([a,top[k],top[k1],b],EDGE,tint(stone,1.02),ao=(.59,1,1,.59))
                if adjacent[k]>=step:continue
                def pair(h,off=0):return [(v[0]-n[0]*off,h,v[2]-n[2]*off) for v in (a,b)]
                def panel(left,right,mat,rgb,front=n,shade=(.9,.9,1,1)):
                    p.face(left+right[::-1],mat,rgb,front,ao=shade)
                panel(pair(base+.004),[a,b],STONE,stone)
                panel(pair(base,.004),pair(base+.004),EDGE,stone)
                panel(pair(base,.004),pair(base,.022),JOINT,TRIM,DOWN)
                bottom=high-RISE-.005 if adjacent[k] else -.023
                panel(pair(bottom,.022),pair(base,.022),JOINT if adjacent[k] else STONE,
                      BLACK if adjacent[k] else tint(GRANITE,rng.uniform(.91,.967)),
                      shade=(.61,.61,.83,.83) if adjacent[k] else (.83,.83,.95,.95))
                for side,off in enumerate([-1,1]):
                    if adjacent[(k+off)%4]>=step:continue
                    # Close the short fins under the projecting coping.
                    a0,a1=pair(bottom)[side],pair(base)[side]
                    p.face([a0,a1,pair(base,.022)[side],pair(bottom,.022)[side]],
                           JOINT,TRIM,sub((x,base,z),pair(base)[side]))
            if i in (0,NX-1) and 1<j<NZ-2:
                small_light(pieces,x+(.255 if i else -.255),z,high)
            if j in (0,NZ-1) and 1<i<NX-2:
                small_light(pieces,x,z+(.255 if j else -.255),high)
    # Dark stainless ring inlaid in the central platform.
    pieces.part('Centre inlay')
    for r,size,k in [(1.371,.019,BRONZE),(1.397,.008,INSET)]:
        pieces.lathe((0,DECK+.002,0),UP,[(r+size,0,None,None),(r,0,k,TRIM)],n=80)
    pieces.part('Recessed washers')
    for sx in (-1,1):
        for sz in (-1,1):
            for x,z in [(2.81,2.92),(4.07,1.98)]:
                pieces.lathe((sx*x,DECK+.002,sz*z),UP,[
                    (.135,0,None,None),(.124,.004,FIXTURE,(69,70,70)),(.112,.006,BRONZE,(151,145,134)),
                    (.101,.005,FIXTURE,BLACK),(.077,.006,GRILLE,TRIM),(0,.007,LENS,(153,157,152))],n=24)
            # Upper return at each stair, text mask supplied by the finish shader.
            x=sx*(w-PITCH*2.74)
            z=sz*(d-PITCH*2.+.003)
            y=DECK-.066
            pieces.part('No climbing')
            pieces.face([(x-.252*sz,y-.033,z),(x+.252*sz,y-.033,z),(x+.252*sz,y+.033,z),(x-.252*sz,y+.033,z)],
                        LABEL,GRANITE,(0,0,sz),ao=(0,1,1,0))
    pieces.part('Bronze stair lights')
    for nx,nz in [(-1,0),(1,0),(0,1),(0,-1)]:
        c=(nx*(w-.022),FLOOR+.278,nz*(d-.022))
        pieces.lathe(c,(nx,0,nz),[
            (.143,0,None,None),(.143,.014,FIXTURE,(66,61,54)),(.136,.021,BRONZE,(132,119,101)),
            (.124,.023,BRONZE,(121,107,89)),(.116,.016,FIXTURE,BLACK),(0,.0165,GLOW,(196,195,177))],32)
        for k in range(-3,4):
            half=sqrt(.119**2-(k*.03)**2)
            pieces.box(c[0]+.027*nx,c[1]+k*.030,c[2]+.027*nz,
                       .013 if nx else half*2,.012,.013 if nz else half*2,GRILLE,(91,81,68),omit=('bottom',))
def small_light(p,x,z,high):
    p.part('Deck lights')
    p.lathe((x,high+.001,z),UP,[(.048,0,None,None),(.043,.003,FIXTURE,(74,71,66)),
                  (.036,.0035,BRONZE,(161,152,139)),(0,.004,LENS,(137,134,126))],n=10)

def build():
    shell()
    podium()
    return TOWER
