"""Small courtyard trees, flowering hedges and seed heads in local metres."""
from math import cos,sin,tau,sqrt
from random import Random

def shoots(a,origin,r,h,angle,palette,layer,seed,dense):
    # The architectural finish also shades the path, railings and lettering.
    # Send only flexible twigs through the foliage shader, in local metres.
    if not hasattr(a.s,'shoots57'):a.s.shoots57=[]
    x,y,z=origin
    a.s.shoots57.append((x-a.x,y,z-a.z,r,h,angle,palette,layer,seed,dense))

def attach(S,objects,layout):
    from waterside import fronds
    for key,parent in list(objects.items()):
        if not getattr(parent,'shoots57',None):continue
        leaf=S()
        leaf.tree_family=5
        for j,(x,y,z,r,h,angle,palette,layer,seed,dense) in enumerate(parent.shoots57):
            fronds(leaf,x,y,z,r,h,angle,palette,layer,not dense,seed,j)
            # Narrow leaves stand above the terminal buds and soften the rim
            # even when the twigs are seen edge-on.
            for l in range(5 if dense else 3):
                u=angle+2.4*l
                leaf.leaf(palette[layer+1],(x+.56*r*cos(u),y+.258*h,z+.56*r*sin(u)),
                          u+.44,.372*r,.44*h,.089*r,.019)
        name='v41Growth57'+key.removeprefix('fw55')
        objects[name]=leaf
        layout[name]=[row.copy() for row in layout[key]]

def shrub(a,x,y,z,r,h,rng,flower=False):
    # Low dark heart, six irregular split shoots and a raised line of new leaves.
    pal=('213e31','345838','4c7139','719142','9ca653')
    a.s.bough(a.p(x,y+.34*h,z),.76*r,.42*h,*pal[:3],rng.random()*tau,True)
    for j in range(7):
        t=j*2.399+x+z
        u=x+.59*r*cos(t)
        d=z+.48*r*sin(t)
        k=y+h*(.51+.29*rng.random())
        a.s.bough(a.p(u,k,d),r*.35,h*.229,*pal[1:4],t,True)
        shoots(a,a.p(u,k,d),r*.621,h*.339,t,pal,2,5,False)
        for i in range(5):
            v=t+i*1.257
            a.leaf(pal[rng.randrange(2,5)],u+.228*r*cos(v),k+.099*h,d+.228*r*sin(v),
                   v,r*rng.uniform(.23,.49),h*rng.uniform(.05,.37),.12*r)
        if flower and j%3==0:a.bloom(u,k+.325*h,d,'f1dca2',.062)

def hedge(a,x,z,w,d,h,seed):
    rng=Random(seed+round(37*x-511*z))
    # A recessed shadow core, with interlocking growth on both visible faces.
    a.b('293e2b',x,.337*h,z,.942*w,.62*h,.696*d)
    rows=max(1,round(d/.642))
    columns=max(2,round(w/.524))
    for j in range(rows):
        for i in range(columns):
            u=x+w*((i+.5)/columns-.5)
            v=z+d*((j+.5)/rows-.5)
            t=rng.uniform(-.055,.055)
            pos=a.p(u,h*(.508+t),v)
            radius=max(w/columns,d/rows)
            a.s.bough(pos,.536*radius,h*.437,'233e31','456832','839444',rng.random()*tau,True)
            shoots(a,pos,.787*radius,.507*h,2.4*i+j,('234634','325534','4e7237','698846','9baa4e'),2,5,True)
            for k in range(12):
                q=2.399*k+.15*i
                a.leaf(rng.choice(('466e39','59803e','93a653','68893f')),
                       u+w/columns*.382*cos(q),h*(.82+t),v+.387*d/rows*sin(q),q,
                       .131,.055+.08*rng.random(),.055)
    for side in (-1,1):
        for i in range(int(21*w)):
            u=x+w*(rng.random()-.5)*.99
            height=h*rng.uniform(.115,.865)
            v=z+side*d*(.435+.047*sin(u*6))
            a.leaf(rng.choice(('335b3c','4d7537','5a7c34','769444')),u,height,v,
                   1.57*side+rng.uniform(-.89,.89),.107,.08,.058)
    # New growth hangs over the planter lip on the short sides as well.
    for side in (-1,1):
        for i in range(int(19*d)):
            v=z+d*rng.uniform(-.46,.46)
            a.leaf('547938',x+side*.493*w,h*rng.uniform(.18,.86),v,
                   (0 if side==1 else 3.142)+rng.uniform(-.38,.38),.118,.067,.051)

def grove(a,x,y,z,r,h,n,warm):
    rng=Random(round(x*934+z*121))
    palette=('304932','476433','688237','94a64c','b3b953','c7c968') if warm else (
             '1c3a2c','254e35','376437','56803a','7d9b4d','a1b35e')
    phase=rng.uniform(0,tau)
    rings=round(n*.65)
    # Flat, displaced whorls along an irregular fork. The interior reads as
    # shadow through the gaps, without a single giant smooth outer shell.
    for j in range(rings):
        t=(j+.67)/rings
        az=phase+2.39996*j+rng.uniform(-.22,.22)
        yr=(t-.48)*1.61
        lobe=1+.16*sin(3*az+phase)
        reach=r*sqrt(max(.07,1-yr*yr))*rng.uniform(.47,.817)*lobe
        if j%4==1:reach*=.32
        dx,dz=cos(az),sin(az)
        u=x+reach*dx+.148*r*yr
        d=z+reach*dz*.91
        k=y+h*(yr+rng.uniform(-.14,.12))
        radius=r*rng.uniform(.308,.459)*(1.-.148*t)
        lift=h*rng.uniform(.195,.337)
        mid=min(3,int(1+2.8*t))
        pivot=(x,y-.67*h+.51*h*t,z)
        elbow=(x+.56*reach*dx,k-.241*h,z+.47*reach*dz)
        a.line('664835',pivot,elbow,.019*r,5)
        a.line('70533c',elbow,(u,k,d),.012*r,4)
        a.s.bough(a.p(u,k,d),radius*.508,lift*.61,palette[max(0,mid-1)],
                  palette[mid+1],palette[mid+2],az,True)
        shoots(a,a.p(u,k,d),radius*1.19,lift*1.31,az,palette,mid,3 if warm else 5,True)
        # Paired folded blades taper towards each twig tip.
        for i in range(5):
            angle=az+i*tau/5+rng.uniform(-.28,.28)
            ax,az1=cos(angle),sin(angle)
            hh=k+lift*rng.uniform(-.21,.58)
            for m in range(3):
                b=angle+(.83 if m==0 else (-.85 if m==1 else .08))
                length=radius*rng.uniform(.25,.397)
                color=palette[min(5,mid+rng.choice((0,1,1,2)))]
                a.leaf(color,u+ax*.694*radius,hh,d+az1*.624*radius,b,length,
                       lift*rng.uniform(-.514,.76),length*(.329 if warm else .267))

def plume(a,x,y,z,h,rng):
    dx,dz=rng.uniform(-.14,.18),rng.uniform(-.11,.097)
    for j in range(10):
        angle=2.4*j+x
        a.leaf(rng.choice(('547244','79944a','91a558','385c3d')),x,y,z,angle,
               rng.uniform(.135,.356),h*rng.uniform(.23,.67),.015+rng.random()*.015)
    head=(x+dx,y+h*.817,z+dz)
    a.line('91804a',(x,y,z),head,.007,4)
    a.line('c8b477',head,(x+1.53*dx,y+h,z+1.52*dz),.006,3)
    for j in range(10):
        f=j*.1
        a.leaf(('c0a469','e3c481','efdaa2')[j%3],x+dx*(1+f*.53),
               y+h*(.817+.17*f),z+dz*(1+.52*f),j*2.399,.049-.029*f,.086-.023*f,.012)
