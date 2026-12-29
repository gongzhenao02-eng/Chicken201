"""Ground-level planting in the winter walks. Dimensions in metres."""
from math import cos, sin, pi
from random import Random
from survey_parts52 import box, tone


def tree_rows(flat):
    """Change crown and winter habit before the stem fittings are rebuilt.
    Keep each surveyed root, yaw and associated tree grate together.
    """
    groups=[[] for _ in range(7)]
    for family in range(7):
        for row in flat['canopy'+str(family)]:
            x,y,z,k,a=row
            kind=family
            if y<.15 and k>.55:
                if abs(x-233.722)<.1 and abs(z+151.619)<.1:
                    kind=4
                    row[3]=.718
                elif -198<x<-61 and 155<z<168:
                    # 4975–77 and 4989. Bare forks above the white bases.
                    kind=4
                    row[3]=round(max(k,1.38+.13*cos(a)),3)
                elif -282<x<-273 and -48<z<50:
                    kind=3
                elif -186.6<x<-179 and 54<z<84:
                    # The 4065 covered walk has a dense evergreen line.
                    kind=0
                elif 385<x<395 and -204<z<-73:
                    # 3643, east of the stand, outside the running track.
                    kind=0
                elif 32<x<264 and -222<z<-64 and family==0 and k>1.15:
                    # Keep the smaller evergreen planting in the courts.
                    kind=4
            groups[kind].append(row)
    for i,rows in enumerate(groups):
        flat['canopy'+str(i)][:]=rows


def hedge(S,style=0,low=False):
    """One clipped, irregular crown per bed. Layer shoots over its shoulders."""
    s=S()
    rng=Random(4102+style)
    h=(.65,.396,.974)[style]
    r=(.435,.485,.453)[style]
    mid,top,tip=(('4a5c32','718042','85965b'),('405531','596c39','79874e'),
                 ('394c2d','506639','7a854d'))[style]
    box(s,'383c29',0,.046,0,2.412,.074,.677)
    # Each transverse section has a shaded foot, overhanging foliage and
    # a shallow, slightly uneven top. The end faces close isolated beds.
    levels=[(-.68,.081,'25311e'),(-1,.45,mid),(-.94,.86,mid),(-.66,.973,top),
            (0,1,top),(.73,.968,top),(.98,.83,mid),(1,.413,mid),(.67,.081,'25311e')]
    pts,colors,faces=[],[],[]
    count=8 if low else 29
    n=len(levels)
    for j in range(count+1):
        u=j/count
        x=(u-.5)*2.528
        rise=1-.084*abs(2*u-1)**12+.026*cos(18*u)+.022*sin(43*u)
        for i,(z,y,c) in enumerate(levels):
            pts.append((x,y*h*(rise+rng.uniform(-.039,.034)),z*r*rng.uniform(.956,1.055)))
            colors.append(tone(c,1.)*rng.uniform(.75,1.17))
            if j and i:
                a=len(pts)-1
                faces.extend([(a-n-1,a-1,a),(a-n-1,a,a-n)])
    for i in range(1,n-1):
        k=n*count
        faces.extend([(0,i,i+1),(k,k+i+1,k+i)])
    s.facet(pts,colors,[(a,c,b) for a,b,c in faces])
    if low:return s
    for i in range(96):
        x=rng.uniform(-1.217,1.217)
        side=1 if i%2 else -1
        if i%3==0:
            y,z=h*(.941+.027*cos(7*x)),rng.uniform(-.34,.34)
        else:
            y,z=rng.uniform(.18,.85)*h,side*r*.946
        for j in range(3):
            c=rng.choice((mid,top,tip) if y>.64*h else ('364827',mid,top))
            s.leaf(c,(x,y,z),side*(pi/2+(j-1)*1.16)+rng.uniform(-.37,.37),
                   rng.uniform(.071,.126),rng.uniform(.021,.095),rng.uniform(.018,.036),.008)
        if style==2 and i%9==4:
            for j in range(5):
                s.blob(('893424','a94629','ab5232')[j%3],
                       (x+.037*sin(j*4),y+.042*cos(j*4),z+.052*side),(.018,.022,.018),5,2)
    return s


def verge(S,low=False):
    # 4089–4095. Narrow strap leaves arch down the sides of the planter.
    s=S()
    rng=Random(4091)
    box(s,'40382d',0,.009,0,2.733,.026,.91)
    for i in range(18):
        for j in range(5):
            x=(i-8.5)*.151+rng.uniform(-.05,.05)
            z=(j-2)*.173+rng.uniform(-.046,.046)
            for m in range(3 if low else 10):
                t=m*2.4+j+i*.61
                c=rng.choice(('263c2a','395432','475b34','535f39','636c42'))
                l=rng.uniform(.081,.183)
                h=rng.uniform(.077,.199)
                if low:
                    s.leaf(c,(x,.019,z),t,l,h,.041)
                    continue
                u,v=cos(t),sin(t)
                pts=[]
                cols=[]
                for f,b,w,g in [(0,0,.013,.41),(.38,1,.015,1.),(1,.68,.002,1.26)]:
                    for side in (-w,w):
                        pts.append((x+u*f*l-v*side,.018+h*b,z+v*f*l+u*side))
                        cols.append(tone(c,g))
                s.facet(pts,cols,[(0,1,2),(2,1,3),(2,3,4),(4,3,5),
                                  (2,1,0),(3,1,2),(4,3,2),(5,3,4)])
    return s
