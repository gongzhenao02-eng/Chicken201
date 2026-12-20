"""Winter structure by growth habit. All distances in unscaled metres.
The seed is the same at every detail level. The branches share their
forks with the central leader, even after the tree taper in survey56.
"""
from math import sin,cos,tau,sqrt
from random import Random
from survey_parts52 import tone

def tip(p,a,r,h):
    return (p[0]+r*cos(a),p[1]+h,p[2]+r*sin(a))

def limb(s,p,q,r,b,c,n=4):
    # Two perpendicular axes around an arbitrary branch. Drooping twigs
    # need the same closed ring as the upright stems, not a horizontal cap.
    dx,dy,dz=(q[i]-p[i] for i in range(3))
    d=sqrt(dx*dx+dy*dy+dz*dz)
    l=sqrt(dx*dx+dz*dz)
    if l<1e-6:u,v=1.,0.
    else:u,v=-dz/l,dx/l
    h=(dy*v/d,(dz*u-dx*v)/d,-dy*u/d)
    vs,co,faces=[],[],[]
    for j in range(n):
        a=tau*j/n
        x=u*cos(a)+h[0]*sin(a)
        y=h[1]*sin(a)
        z=v*cos(a)+h[2]*sin(a)
        for m,w in ((p,r),(q,b)):
            vs.append((m[0]+w*x,m[1]+w*y,m[2]+w*z))
            co.append(tone(c,.84+.145*y+.089*x-.117*z))
        i=2*j
        k=2*((j+1)%n)
        faces.extend(((i,k,i+1),(k,k+1,i+1)))
    s.facet(vs,co,faces)

def remnants(s,p,theta,key,lod):
    # A few dry leaves on the finer twigs in 3695–3700. A separate seed
    # preserves the same fork positions in the bare and retained variants.
    rng=Random(3697+key)
    for j in range((6,4,3)[lod]):
        a=theta+j*2.399+rng.uniform(-.22,.26)
        length=rng.uniform(.066,.162)*(1.+.27*lod)
        c=rng.choice(('804623','734025','965831','643c26','9c683d'))
        s.leaf(c,p,a,length,rng.uniform(-.102,.082),length*.415,.037*sin(a))


def crown(S,family,lod,copper=False):
    s=S()
    # 4952–56 and 4964 separate a short spreading fork from the taller
    # avenue crown. 5129 shows a narrow leader. Water branches hang lower.
    profile={
        1:('564c3e',1.84,4.81,11,2.27),
        2:('645349',1.16,4.41,8,2.11),
        3:('554b3d',1.94,6.34,14,1.59),
        4:('544b42',1.71,5.34,11,2.02),
        6:('684a38',1.18,7.07,17,1.53),
    }
    bark,fork,top,count,radius=profile[family]
    low=family==2
    straight=family in (3,6)
    willow=family==1
    taper=(.103 if low else .139)
    drift=(.016 if straight else .144)
    leader=[(0.,-.073,0.),(.009,.144,-.012),(.016,fork,-.018)]
    def stem(j):
        t=j/count
        return (leader[2][0]+drift*t*(1.04+sin(4.7*t)),
                fork+(top-fork)*t,
                leader[2][2]+drift*t*cos(t*8.07))
    leader+=[stem(j) for j in range(1,count+1)]
    widths=[.274,.203]+[taper*(1-j/count)**1.07+.009 for j in range(count+1)]
    steps=2 if low else count+2
    for j in range(steps):
        limb(s,leader[j],leader[j+1],widths[j],widths[j+1],bark,8 if j<2 and not lod else 4)
    for j in range(count):
        rng=Random(4956+family*83+j*613)
        t=j/count
        a=j*2.39996+.143*family+rng.uniform(-.28,.28)
        p=leader[2 if low else 2+j]
        reach=radius*rng.uniform(.79,1.14)
        lift=top-p[1]
        if straight:
            reach*=1-t**1.44
            lift=min(lift,.43+1.12*(1-t))*(.39 if family==6 else .95)
        elif low:
            reach*=1-.61*t
            lift*=.56+.49*t
        else:
            reach*=1.-.68*t
            lift=min(lift,.97+2.16*(1-t))*(.583 if willow else .91)
        # Stagger the segments in space so the stem is not a rigid trident.
        a1=a+rng.uniform(-.68,.61)
        b=tip(p,a1,reach*.36,lift*rng.uniform(.156,.573))
        c=tip(p,a,reach*.705,lift*rng.uniform(.58,.862))
        end=tip(p,a+rng.uniform(-.22,.22),reach,lift*rng.uniform(.89,1.21))
        w=(.074 if low else .08)*(1-.68*t)+.004
        if lod==2:
            limb(s,p,c,w,.027,bark,3)
            limb(s,c,end,.028,.009,bark,3)
            if copper and j%3:remnants(s,end,a,641*j,lod)
            continue
        limb(s,p,b,w,.71*w,bark,5 if not lod else 3)
        limb(s,b,c,.73*w,.39*w,bark,4 if not lod else 3)
        limb(s,c,end,.41*w,.009,bark,3)
        for m,anchor in enumerate((b,c,c,end)):
            if lod and m%2==0:continue
            sub=Random(3768+family*181+j*37+m*704)
            theta=a+(1 if m%2 else -1)*sub.uniform(.39,1.11)
            spread=sub.uniform(.312,.679)*(1-.53*t)
            rise=sub.uniform(.32,.86)*(.68 if straight else 1.)
            if willow:rise=-sub.uniform(.73,1.55)*(1.-.42*t)
            if family==6:rise*=.28
            k=tip(anchor,theta,spread,rise)
            limb(s,anchor,k,.021 if not m else .017,.006,bark,3)
            if copper and lod and (j+m)%4:remnants(s,k,theta,547*j+36*m,lod)
            if lod:continue
            # A smaller irregular fork inside the crown. It is rooted
            # on an existing branch and never extends the LOD envelope.
            if m in (1,2):
                fork=tuple(.37*anchor[h]+.63*k[h] for h in range(3))
                joint=tip(fork,theta+.977,.181,rise*.356)
                limb(s,fork,joint,.012,.006,bark,3)
                for delta in (-.43,.67):
                    limb(s,joint,tip(joint,a+delta,.137,rise*.23),.006,.0029,bark,3)
            for q in (-1,1):
                phi=theta+q*sub.uniform(.43,.93)
                twig=tip(k,phi,sub.uniform(.096,.293),rise*sub.uniform(.29,.77))
                limb(s,k,twig,.008,.0027,bark,3)
                if copper and (j*7+q*5+m)%5 in (1,2) and j%4:
                    remnants(s,twig,phi,547*j+m*37+q,lod)
                if (m+j)%3 or low:
                    v=tip(twig,phi+q*.52,sub.uniform(.081,.183),rise*.297)
                    limb(s,twig,v,.0048,.0018,'675747',3)
                    # Scattered ochre remnants only on the spreading crowns.
                    if family in (2,4) and sub.random()<(.36 if low else .112):
                        for step in range(3):
                            s.leaf(('795332','6c4832','8c6644')[step],v,
                                   phi+step*2.26,sub.uniform(.052,.121),sub.uniform(-.09,.07),.024)
    return s

def meshes(S):
    trees={}
    for family in (1,2,3,4,6):
        for l,prefix in enumerate(('', 'far','ridge')):
            # Preserve the existing key for the most common street trees.
            name=prefix+'bare'+('' if family==4 else str(family))
            trees[name]=crown(S,family,l)
            if family==4:trees[prefix+'bareOak']=crown(S,family,l,True)
    return trees


def broad_fork(s,trunk,q,theta,t,index,wood,low):
    """An alternating evergreen scaffold with a dogleg at the main fork.

    Use the same branch origins at both walking detail levels. Sample
    the tapering trunk rather than joining a second straight trunk to
    each ball of foliage. Outer fork tips continue into the leaf sprays.
    """
    x,y,z=q
    h=min(y-.216,1.544+t*1.868+.133*sin(index*1.413))
    for a,b in zip(trunk,trunk[1:]):
        if a[0]<=h<=b[0]:
            w=(h-a[0])/(b[0]-a[0])
            root=(a[3]+w*(b[3]-a[3]),h,a[4]+w*(b[4]-a[4]))
            break
    else:raise ValueError('branch outside trunk')
    r=.033+.037*(1.-t)
    bend=.196*sin(2.39*index+1.19)
    elbow=(x*.351-.674*bend*sin(theta),h*.57+y*.43+.067*sin(theta),z*.37+bend*cos(theta))
    joint=(x*.731+.226*bend*sin(theta),h*.257+y*.743,z*.705-.341*bend*cos(theta))
    limb(s,root,elbow,r,r*.754,wood,4 if low else 6)
    limb(s,elbow,joint,r*.746,r*.541,wood,4 if low else 5)
    limb(s,joint,q,r*.547,r*.324,wood,4)
    if low:return
    for j in (-1,1):
        a=theta+j*.933
        base=elbow if j<0 else joint
        dest=(x+.326*cos(a),y-.102+j*.056,z+.346*sin(a))
        p=((base[0]+dest[0])*.5+.066*sin(a),.607*base[1]+.393*dest[1],
           (base[2]+dest[2])*.5-.071*cos(a))
        limb(s,base,p,r*.41,r*.283,wood)
        limb(s,p,dest,r*.295,.011,wood)
        for k in (-1,1):
            end=tip(dest,a+.747*k,.207,.112+.092*k)
            limb(s,dest,end,.012,.004,'645139',3)


def underside(s,x,y,z,r,h,theta,palette,band,low,index):
    """Small overlapping sprays facing down and out. Seen through the
    lower twigs on 3917–3928. Keep the trunk visible from the path."""
    from mesh import pigment
    rng=Random(7391+index)
    for j in range(5 if low else 14):
        t=theta+j*2.399+.163*sin(j)
        a,b=cos(t),sin(t)
        half=r*rng.uniform(.224,.361)*(.998 if not low else 1.179)
        reach=r*rng.uniform(.516,.881)
        drop=h*rng.uniform(.199,.569)
        turn=.44*sin(2.517*j+index)
        def edge(q,v):
            u=r*.067+reach*v
            return (x+a*u-q*half*b, y-.105*h-v*drop+turn*q*half, z+b*u+q*half*a)
        p=[edge(-1,0),edge(1,0),edge(1,1),edge(-1,1)]
        s.fans.append((p,pigment(palette[band+(j%3==1)])*rng.uniform(.771,1.11)))
