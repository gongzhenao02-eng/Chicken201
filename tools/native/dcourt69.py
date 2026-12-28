"""C and D, courts and planted returns, photos 3807–3838.

Metres east and south. The pale walks to D and C are offset. Grey at the
outer side of each bed continues under the angled glazed lobbies.
"""
from survey_parts52 import Plane,box,quad
from detail67 import paving,register_walk
from study69 import add_tree,OCHRE,COPPER
from crossing69 import RUST

PALE='d0cdc3'
SLATE='616163'
WALK='979795'
# Two intermediate strips are only one brick wide. Coordinates cross the
# court in walking order. Use the same slab length for all the courses.
STRIPES=((183.173,183.641),(185.502,186.116),(187.392,187.969),
         (191.353,192.517),(194.972,195.712),(196.564,196.901),
         (198.463,199.325),(199.777,199.967),(201.938,202.521),
         (204.137,204.776),(205.961,207.49))
WEST=181.982
EAST=218.561
NORTH=-197.572
SOUTH=-185.897
# Bounds are disjoint. No second slab crosses the inlaid bands. A separate
# short return below the open first floor connects D to the through route.
SPINE_PADS=(
    (146.145,149.855,-213.,-189.64,WALK),
    (144.862,155.895,-189.64,-175.46,WALK),
    (151.981,155.895,-175.46,-139.882,WALK),
    (145.955,149.955,-139.882,-128.495,WALK),
    (146.145,149.855,-128.495,-104.998,WALK),
    (140.,144.862,-180.491,-177.004,PALE),
    # Match the offset north and south approaches beside B. Keep the
    # centre open for the three existing trees and the granite edging.
    (149.955,157.6,-139.882,-136.4,WALK),
    (153.2,157.6,-136.4,-122.4,WALK),
    (149.855,157.6,-122.4,-120.4,WALK),
)
# The paved walk sits 54 mm above the site. At the west and east
# crossings drop one course of slabs to meet the lower stone paving.
# Each row runs from the raised edge outwards, then north to south.
RETURNS=((145.955,145.2,-139.882,-137.6),(157.6,158.4,-139.882,-136.4))
NORTH_PADS=(
    (155.895,WEST,-189.64,SOUTH,PALE),
    (179.966,WEST,-203.612,-189.64,WALK),
    (169.791,179.966,-205.25,-201.798,WALK),
    (179.966,WEST,-205.25,-203.612,WALK),
    (WEST,231.207,-200.452,NORTH,SLATE),
    (205.991,214.58,-202.819,-200.452,'a5a199'),
)
EAST_PADS=(
    (228.622,231.207,NORTH,-183.842,SLATE),
    (194.536,EAST,SOUTH,-179.872,PALE),
    (EAST,231.207,-183.842,-179.872,PALE),
    (231.207,251.221,-183.842,-179.872,PALE),
    (218.553,231.207,-179.872,-177.118,SLATE),
    (220.024,221.774,-177.118,-173.527,SLATE),
    (221.774,229.863,-177.118,-174.571,'aaa797'),
    (186.714,188.067,-183.672,-176.797,WALK),
)
PADS=SPINE_PADS+NORTH_PADS+EAST_PADS
COURT=(WEST,EAST,NORTH,SOUTH)
LEDGE=(182.241,205.546,-200.956,-200.452)
# A small number of bare deciduous stems, lower evergreens, and the
# evergreen row on the track path at 3825. Foliage behind the glazing is
# left out. The splayed braces stop at the beds.
TREES=(
    (4,161.372,-192.859,1.032,1.548,'fwLime'),
    (5,165.696,-192.128,.511,.147,'fw50Wash'),
    (4,171.542,-194.124,1.064,2.635,'fwLime'),
    (5,174.618,-195.969,.474,2.821,'fw50Wash'),
    (4,178.061,-192.293,.936,2.879,'fwLime'),
    (4,183.541,-202.532,.673,.847,'fwLime'),
    (4,190.147,-202.053,.736,1.421,'fw50Wash'),
    (4,197.432,-202.484,.704,.558,'fw50Wash'),
    (4,204.191,-202.093,.758,2.951,'fwLime'),
    (4,217.773,-201.681,.754,2.276,'fw50Wash'),
    (4,224.467,-202.184,.652,1.149,'fw50Wash'),
    (4,226.581,-186.271,.947,2.634,'fwLime'),
    (4,233.643,-186.074,.897,1.201,'fwLime'),
    (5,239.772,-186.356,.746,2.956,'fwLime'),
    (4,246.417,-186.302,.856,2.721,'fwLime'),
    (4,190.483,-176.347,.681,.352,'fw50Wash'),
    (4,198.302,-177.453,.757,1.664,'fw50Wash'),
    (4,206.932,-176.215,.791,1.277,'fw50Wash'),
    (4,215.803,-177.839,.697,2.238,'fw50Wash'),
    (4,233.652,-177.694,.924,.721,'fwLime'),
    (5,238.443,-177.486,.787,2.428,'fwLime'),
    (4,244.671,-177.319,.818,1.931,'fwLime'))
# The two narrow poles are in the soil, clear of the slab boundaries.
POLES=((179.491,-191.211),(220.083,-201.125),(232.274,-178.852))
SIGN=(233.004,-178.461)


def surfaces(lawn,street,uv):
    def fill(l,r,b,f,green):
        lawn.rectangle((uv(l,b),uv(r,f)),255 if green else 0)
        street.rectangle((uv(l,b),uv(r,f)),0)
    for rect in ((140.042,157.996,-192.464,-165.776),
                 (145.113,159.927,-165.776,-138.262),
                 (157.996,172.025,-195.937,-174.307),
                 (169.798,205.997,-208.796,-185.894),
                 (182.,218.563,-185.894,-184.196),
                 (186.641,218.558,-184.196,-169.561),
                 (214.686,235.188,-206.107,-183.84),
                 (231.207,251.209,-188.805,-176.974),
                 (231.207,246.713,-176.974,-169.422)):
        fill(*rect,True)
    for bounds in (*[row[:4] for row in PADS],COURT):
        fill(*bounds,False)


def blocks(mask,x,z):
    for l,r,b,f in (*[row[:4] for row in PADS],COURT):
        mask[(x>=l)&(x<=r)&(z>=b)&(z<=f)]=1
    l,r,b,f=LEDGE
    mask[(x>=l)&(x<=r)&(z>=b)&(z<=f)]=0
    for u,v in (*POLES,SIGN):
        mask[(x-u)**2+(z-v)**2<(.513 if (u,v)==SIGN else .183)**2]=0
    for _,u,v,k,_,_ in TREES:
        mask[(x-u)**2+(z-v)**2<(.229*k+.146)**2]=0


def heights(grid):
    for l,r,b,f in (*[row[:4] for row in PADS],COURT):
        for i in range(round(l*4),round(r*4)+1):
            for j in range(round(b*4),round(f*4)+1):
                grid[i*8192+j]=54
    for start,end,b,f in RETURNS:
        for i in range(round(min(start,end)*4),round(max(start,end)*4)+1):
            h=round(1000*return_level(i/4,start,end))
            for j in range(round(b*4),round(f*4)+1):
                grid[i*8192+j]=h


def return_level(x,start,end):
    return .054-.046*max(0,min(1,(x-start)/(end-start)))


def crossings(s):
    for start,end,b,f in RETURNS:
        l,r=sorted((start,end))
        register_walk((l+r)*.5,(b+f)*.5,0,1,(r-l)*.5,(f-b)*.5)
        def at(x,z,dy=0):
            return (x,return_level(x,start,end)+dy,z)
        corners=((l,b),(l,f),(r,f),(r,b))
        quad(s,'827e75',[at(x,z,-.0035) for x,z in corners])
        for z in (b,f):
            edge=[at(l,z),(l,.002,z),(r,.002,z),at(r,z)]
            quad(s,'827e75',edge if z==f else edge[::-1],.8)
        rows=round((f-b)/.468)
        for i in range(rows):
            z0=b+(f-b)*i/rows+.006
            z1=b+(f-b)*(i+1)/rows-.006
            quad(s,WALK,[at(l+.006,z0),at(l+.006,z1),at(r-.006,z1),at(r-.006,z0)],
                 .957+.012*((3*i)%5))


def stripes(a,sites,l,r,b,f,y=.054):
    edge=l
    for u,v in (*sites,(r,r)):
        assert edge<u<=v<=r
        for left,right,col in ((edge,u,PALE),(u,v,SLATE)):
            if left==right:continue
            paving(a,-(b+f)/2,(left+right)/2,f-b,right-left,y,.941,.277,c=col)
        edge=v


def floor(S,put):
    s=S()
    a=Plane(s,0,0,1,0)
    stripes(a,STRIPES,*COURT)
    put('fw69DInlay',s,200,-191,56)
    for j,rows in enumerate((SPINE_PADS,NORTH_PADS,EAST_PADS)):
        s=S()
        for l,r,b,f,c in rows:
            a=Plane(s,(l+r)/2,(b+f)/2,0,1)
            paving(a,0,0,r-l,f-b,.054,.951,.468,c=c)
        if j==0:crossings(s)
        put('fw69DWalk'+str(j),s,*((151,-157),(201,-196),(224,-181))[j],52)


def thin_pole(s,u,v):
    # Flat white standard with short cap and small black downlight.
    s.disk('e6e6df',u,2.982,v,.081,5.962,.058,n=12)
    s.disk('b5b5ac',u,.083,v,.122,.165,n=12)
    box(s,'e7e6df',u,5.983,v+.116,.151,.073,.401)
    box(s,'a3a6a5',u,5.938,v+.186,.134,.021,.243)
    box(s,'f7f4e6',u,5.925,v+.204,.097,.009,.198)


def granite(s):
    # 3812, 3815 & 3818. Dressed granite with an inset shadow joint,
    # laid in long pieces. Terminate just before the left support.
    l,r,b,f=LEDGE
    for j in range(15):
        h=(r-l)/15
        u=l+h*(j+.5)
        box(s,'5b5955',u,.067,(b+f)/2,h,.134,f-b-.041)
        box(s,('999790','969791','a09f98')[j%3],u,.293,(b+f)/2,h-.012,.358,f-b)
        box(s,'b4b3ae',u,.488,(b+f)/2,h-.012,.034,f-b+.009)
        box(s,'72726e',u,.123,f+.003,h-.02,.021,.013)
        for i in range(6):
            box(s,'8e8c89',u+h*((i+.5)/6-.5),.319,f+.001,.014,.248,.002)


def directory(s):
    # Single metal-and-blue directory on the C side at 3825. The
    # lettering in the bottom field cannot be resolved at this scale.
    a=Plane(s,*SIGN,.39,-.921)
    a(0,1.046,0,.922,2.092,.167,'757778')
    a(0,1.044,.092,.902,2.066,.027,'aeafaa')
    a(.402,1.163,.109,.092,1.847,.025,'324377')
    from wayfinding67 import text
    text(a,-.269,1.7,.119,'C',.115,.132,'2f4176')
    a(.037,1.695,.115,.424,.056,.02,'354676')
    a(0,2.09,0,.939,.044,.19,'66686b')
    for j in range(3):
        a(-.121,1.531-j*.044,.113,.533-.082*j,.016,.02,'60676e')
    for j in range(7):
        a(.398,1.76-j*.152,.125,.055,.042,.019,'b9c2c3')


def build(S,put,flat):
    from clearance67 import discard_sites
    def zone(x,z):
        return (156.1<x<250.039 and -205.98<z<-184.114 or
                186.679<x<246.702 and -184.115<z<-169.19)
    discard_sites(flat,zone)
    for name in ('v38Hedge','fwBorder3','v38Ground','v38Clipped'):
        flat[name][:]=[p for p in flat[name] if not (140.123<p[0]<248.4 and -194.47<p[2]<-175.45)]
    for tree in TREES:add_tree(flat,*tree)
    floor(S,put)
    s=S()
    granite(s)
    for x,z in POLES:thin_pole(s,x,z)
    directory(s)
    put('fw69DStone',s,206,-194,43)

    from shrub69 import mass
    from crossing69 import HOLLY
    # 3809–10. Dark twigs beside the narrow white pole, not a hedge
    # obscuring the through route. The soil bed tapers at the west end.
    mass(S,put,'fw69DBed',(
        ((156.21,169.469,-192.131,-189.679,.241,COPPER,False),
         (161.484,164.182,-194.369,-191.872,.431,HOLLY,False),
         (169.427,179.856,-192.167,-189.693,.241,COPPER,False),
         (177.302,179.886,-194.591,-191.539,.197,RUST,False)),
        ((182.142,205.59,-202.353,-200.903,.638,HOLLY,True),
         (214.709,230.814,-202.389,-200.491,.413,HOLLY,True)),
        ((218.635,228.566,-197.511,-190.864,.436,RUST,False),
         (218.635,228.566,-191.05,-183.909,.396,COPPER,False)),
        ((231.259,247.43,-187.884,-183.892,.344,HOLLY,False),
         (231.238,246.291,-179.836,-177.103,.319,COPPER,False)),
        ((231.353,246.566,-177.177,-173.468,.635,HOLLY,True),
         (231.748,246.318,-173.584,-171.573,.589,OCHRE,True)),
        ((188.212,194.499,-185.713,-179.396,.292,RUST,False),
         (188.146,204.921,-179.824,-177.234,.293,COPPER,False),
         (203.877,218.452,-179.824,-177.245,.271,RUST,False)),
        ((188.173,203.372,-177.36,-173.958,.721,OCHRE,True),
         (203.21,219.936,-177.362,-173.976,.744,HOLLY,True)),
        ((188.19,201.572,-174.175,-171.486,.677,HOLLY,True),
         (201.41,219.86,-174.153,-171.486,.594,OCHRE,True)),
    ),3809)
