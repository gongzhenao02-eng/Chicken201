"""021–024, 034 and 4013–4027. Academic Avenue exterior fit.

The four library fronts are different. The stone fin grids already in
the survey are retained. Only their outer faces are adjusted. Locations
of the tree breaks and seat ends are estimates from the photographs.
"""
from math import sin,cos
from random import Random
from detail67 import Plane,box,tile,quad,curtain,paving,rail,blades
from survey_parts52 import hedge,joints

# 023: irregular gaps between beds follow the existing dark seat lengths.
NORTH=(62.,75.,89.,104.)
# 022: understorey within the clipped beds, clear of the south path.
SOUTH=((55.272,83.507),(62.334,82.531),(69.195,82.801),(75.885,81.878),
       (88.033,82.485),(95.003,81.138),(100.192,82.971),(105.493,82.469),(113.356,84.12))
OCHRE=('3d4c24','656d32','949745','46532a','858635','989747')
COPPER=('452e25','6f4838','764338','4a3925','864f34','965b44')

def add_tree(flat,family,x,z,scale,angle,feet=None):
    row=[x,0,z,round(scale,3),round(angle,3)]
    flat['canopy'+str(family)].append(row)
    if feet:flat[feet].append(row.copy())

def planting(flat):
    # Preserve the snap points for the two existing tall stems farther
    # back. Do not alter the active door, navigation path or its side exits.
    for k in ('canopy0','canopy4','canopy3','fwFineTree','fw50Wash','fwLime','ginkgo','grass'):
        flat[k][:]=[p for p in flat[k] if not (53<p[0]<116 and 80.1<p[2]<85.07)
                   and not (201<p[0]<206 and 68<p[2]<75)]
    for i,(x,z) in enumerate(SOUTH):
        add_tree(flat,2,x,z,.703+.075*cos(i*1.77),i*2.24)
    for j,x in enumerate(NORTH):
        add_tree(flat,3 if j in (1,3) else 4,x+(-1.542,1.136,.534,-1.259)[j],26.31,
                 (.936,.85,1.021,.923)[j],j*2.5+.36,'fw50Wash')
    for key in ('lantern',):
        flat[key][:]=[r for r in flat[key] if not (74<r[0]<88 and 83<r[2]<85)]
    # 024. First tree on the right is evergreen, with three visible poles.
    for p in list(flat['canopy4']):
        if 35.6<p[0]<38.2 and 62.4<p[2]<64.9:
            flat['canopy4'].remove(p)
            flat['canopy0'].append(p)

def blocks(mask,x,z):
    for u in NORTH:
        mask[(abs(x-u)<4.38)&(z>25.13)&(z<27.18)]=0
    for u,v in SOUTH:
        mask[(x-u)**2+(z-v)**2<.33**2]=0

def library(S,put):
    # 023. The benches project from the beds along the south edge of the
    # avenue, leaving a continuous through strip along the lawn.
    s=S()
    rng=Random(23)
    for j,x in enumerate(NORTH):
        box(s,'655d51',x,.099,26.373,8.298,.129,1.228)
        box(s,'9a9893',x,.161,25.746,8.402,.226,.105)
        for q in (-1,1):
            box(s,'989894',x+4.147*q,.162,26.367,.134,.225,1.303)
        # The two breaks frame the low white lamp feet.
        for sign in (-1,1):
            hedge(s,(x+sign*.609,26.331),(x+sign*4.015,26.331),1.072,.604,231+j+13*sign)
        if j in (0,2):
            x0=x+3.237
            s.disk('c6c5c1',x0,1.688,26.43,.044,3.352,n=9)
            box(s,'bcbeba',x0,3.389,26.168,.108,.058,.618)
            box(s,'e5e3d9',x0,3.345,26.017,.071,.012,.362)
        for _ in range(32):
            dx=rng.uniform(-4.51,4.51)
            s.leaf(rng.choice(('8a6c39','a78645','917136','b1a159')),
                   (x+dx,.074,24.832+rng.uniform(-.61,.24)),rng.uniform(0,6.28),.086,.003,.037)
    put('fw69StacksNorth',s,83,26,24)
    s=S()
    for i,(x,z) in enumerate(SOUTH):
        if i in (3,4):continue
        hedge(s,(x-1.87,z+.38),(x+1.86,z+.38),.73,.568,84+i,OCHRE)
    # Short stems and rather broad horizontal heads in 022.
    for x,z in ((76.449,84.781),(85.921,84.303)):
        s.disk('c7c8bf',x,1.882,z,.045,3.718,n=10)
        box(s,'bcbcb8',x+.178,3.727,z,.494,.075,.129)
    put('fw69StacksSouth',s,83,83,24)
    # 024. Dark paving band, flat square joints and one metal sign at
    # the end of the bed. Do not invent lettering on the unreadable panel.
    s=S()
    a=Plane(s,40.47,52.86,-1,0)
    paving(a,0,8.508,5.421,14.27,.084,.779,.787,c='87857e')
    a(6.477,1.032,3.251,.26,1.96,.142,'5a6061')
    a(6.477,1.533,3.334,.218,.661,.033,'334956')
    put('fw69StacksWest',s,35,53,28)

def administration(S,put):
    # 034. The top bank already has 25 real stone blades. The previous
    # overlaid row used a different pitch and cut through the entry.
    s=S()
    a=Plane(s,208.83,52.78,-1,0)
    for q in (-1,1):
        a(q*3.24,4.627,-2.232,.142,8.858,.228,'575b5c')
        a(q*3.165,4.672,-2.118,.032,8.717,.058,'919594')
    a(0,9.044,-1.018,6.278,.101,2.412,'434749')
    a(0,8.949,-1.027,6.361,.041,2.374,'292e32')
    # Transom under the high cut-out, and a dark reveal in the inside
    # corner where the tall and lower wings meet.
    a(2.178,11.298,.839,17.933,.213,1.934,'cdcac0')
    a(2.178,11.163,1.154,17.893,.057,1.343,'404549')
    a(11.632,14.812,.162,.364,15.907,.188,'353c3e')
    for h in (4.288,8.43,12.257,16.359,20.239):
        for l,r in ((-26.588,-8.21),(-8.21,11.09),(11.88,30.89)):
            if (l==-8.21 and h<10.) or (l>10. and h>15.):continue
            a((l+r)/2,h,.113,r-l,.32,.14,'959188')
    # A recessed grille on the roof enclosure, along the west return.
    a(-10.11,25.167,-4.838,10.915,1.456,.57,'b9b8b0')
    for j in range(6):
        a(-9.68,24.975+j*.112,-4.51,5.616,.077,.115,'444a4c')
    put('fw63Admin',s,208,53,38)
    s=S()
    # The right-hand limestone return runs down into the low wing.
    a=Plane(s,208.83,52.78,-1,0)
    joints(a,19.69,.309,1.997,1.432,16.741,2.007,'d4d3cb',17,1)
    a(19.69,17.2,1.044,1.461,.293,2.154,'d2d1c7')
    put('fw69CornerAD',s,206,72,28)

def install(S,put,flat):
    planting(flat)
    library(S,put)
    administration(S,put)
    from campus69 import beds
    beds(S,put,flat)
