"""Shared waterfront construction. Units are local metres (+Z south).
The quay outline and returns use exported coordinates. Trim, planting and
furniture are estimates from the December walks, not measurements on site.
"""
from math import atan2, ceil, cos, hypot, pi, sin
import random
import numpy as np
from fieldwork import box, quad, tile, tone

# Two timber fingers at each landing. Each leads to a wider sitting deck.
TONGUES = [(-263.60,-258.30),(-248.90,-243.25),(-179.30,-174.20),(-163.65,-157.40)]
DECKS = [(-267.4,-237.7,-82.90,-79.24),(-183.05,-152.15,-83.30,-79.96)]
SEATS = [(-265.36,-82.16),(-254.22,-82.16),(-181.19,-82.61),(-168.53,-82.61)]
# Offset from the centre is retained on the slight skew of the old water edge.
def north(x):
    return -24.72-.01295*(x+211.45)

def walkgrid(mask,x,z):
    # This byte map stores *centres* after eroding the outline by the avatar
    # radius. Avoid opening the neighbouring pond, or blocking both approaches.
    def rect(x0,x1,z0,z1,state):
        mask[np.ix_(((z>z0)&(z<z1)).ravel(), ((x>x0)&(x<x1)).ravel())]=state
    for x0,x1,z0,z1 in DECKS:
        rect(x0+.67,x1-.67,z0+.67,z1-.67,1)
    for a,b in TONGUES:rect(a+.69,b-.69,-88.42,-81.26,1)
    for a,b in SEATS:rect(a-1.63,a+1.63,b-.84,b+.81,0)
    # Straight centre walk between the planters, with open end landings.
    rect(-212.20,-210.68,-87.70,-21.73,1)
    rect(-238.35,-156.5,-23.49,-20.67,1)
    rect(-210.24,-189.30,-22.77,-20.66,0)
    rect(-238.26,-213.72,-23.36,-20.65,1)
    rect(-214.47,-186.13,-28.15,-24.04,1)
    rect(-214.47,-212.81,-26.91,-21.41,1)
    rect(-187.41,-186.13,-26.91,-18.31,1)
    rect(-187.46,-185.38,-23.20,-8.82,1)
    rect(-199.63,-195.01,-25.44,-24.06,0)
    # North entry and its plinth keep their usable threshold.
    rect(-198.03,-196.54,-25.62,-22.21,1)
    # The former green end panels projected through this strip.
    rect(-158.32,-140.1,113.45,115.20,1)

def heights(grid):
    def plane(a,b,c,d,h):
        for i in range(round(a*4),round(b*4)+1):
            for j in range(round(c*4),round(d*4)+1):
                key=i*8192+j
                grid[key]=max(grid.get(key,4),h)
    for a,b,c,d in DECKS:plane(a,b,c,d,86)
    for a,b in TONGUES:plane(a,b,-86.1,-82.4,86)
    plane(-212.72,-210.18,-86.12,-24.06,42)
    plane(-238.18,-156.33,-24.16,-19.61,42)
    plane(-215.22,-185.46,-28.85,-23.39,111)
    plane(-188.19,-184.48,-23.4,-8.06,116)
    # West door 72. Follow the existing L-shaped approach across the
    # shallows. The straight turn uses the same 93 mm deck as the bridge.
    plane(-217.90,-215.47,-19.53,-14.53,93)
    plane(-217.90,-212.07,-17.04,-14.53,93)
    for j in range(4):
        plane(-214.063+j*.50,-213.563+j*.50,-17.04,-14.53,round(93+(j+1)*109.25))
    plane(-212.063,-210.6,-17.04,-14.53,530)
    # Treads between the low bridge and the 530 mm pavilion plinth.
    for j in range(-101,-92):
        for i in range(-797,-781):
            grid[i*8192+j]=min(530,max(111,111+(j+101)*55))

def clear_forecourt(doc,raw):
    # E11 and E20. This layer predates the four stone wells. Its
    # integrated post, inset lights and raised planting lips are not
    # instances in the furniture list. Trim their triangles on export.
    removed=0
    for name in ('Terrace','Lantern'):
        node,=[n for n in doc['nodes'] if n['name']==name]
        part,=doc['meshes'][node['mesh']]['primitives']
        a=doc['accessors'][part['attributes']['POSITION']]
        view=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and a['type']=='VEC3'
        pts=np.ndarray((a['count'],3),'<f4',raw,
            8+view.get('byteOffset',0)+a.get('byteOffset',0),strides=(view.get('byteStride',12),4))
        idx=doc['accessors'][part['indices']]
        iv=doc['bufferViews'][idx['bufferView']]
        assert idx['componentType']==5123 and 'byteStride' not in iv
        faces=np.ndarray((idx['count']//3,3),'<u2',raw,
                         8+iv.get('byteOffset',0)+idx.get('byteOffset',0))
        x,y,z=pts.T
        if name=='Terrace':
            lamp=(abs(x+214.2)<.16)&(abs(z+44.85)<.16)&(y>=.364)
            old_lips=(x>-214.97)&(x<-207.88)&(z>-56.61)&(z<-44.13)&(y>.216)&(y<.368)
            retire=lamp|old_lips
        else:
            retire=(x>-224)&(x<-198)&(z>-58)&(z<-42)
        mask=retire[faces].all(axis=1)
        if not mask.any():raise ValueError('missing E11 geometry: '+name)
        keep=faces[~mask]
        removed+=len(faces)-len(keep)
        faces[:len(keep)]=keep
        idx['count']=int(keep.size)
    return removed


def trim(doc,raw):
    """Shorten two returns on the generated glTF only, retaining the lintel.
    The archived source layer, indices, normals and other facades are intact.
    """
    node,=[o for o in doc['nodes'] if o['name']=='IBTrim']
    part,=doc['meshes'][node['mesh']]['primitives']
    a=doc['accessors'][part['attributes']['POSITION']]
    view=doc['bufferViews'][a['bufferView']]
    assert a['componentType']==5126 and a['type']=='VEC3'
    pts=np.ndarray((a['count'],3),'<f4',raw,
        8+view.get('byteOffset',0)+a.get('byteOffset',0),strides=(view.get('byteStride',12),4))
    x,y,z=pts.T
    for x0 in (-157.20,-141.44):
        hit=(x>x0-.01)&(x<x0+.39)&(np.abs(z-113.035)<.003)&((np.abs(y)<.002)|(np.abs(y-4.76)<.002))
        assert hit.sum()>=4 and abs(y[hit].max()-4.76)<.002
        z[hit]=116.085
    # IB 087 looks through a continuous atrium. The inherited soffit was
    # halfway down the elevation, directly in front of the transom.
    col=doc['accessors'][part['attributes']['COLOR_0']]
    cv=doc['bufferViews'][col['bufferView']]
    assert col['componentType']==5121
    rgb=np.ndarray((a['count'],3),'u1',raw,
        8+cv.get('byteOffset',0)+col.get('byteOffset',0),strides=(cv.get('byteStride',4),1))
    timber=np.all(rgb==[120,57,19],axis=1)&(x>-157.4)&(x<-141.)&(y>4.25)&(y<4.7)&(z>113.)&(z<117.1)
    assert timber.sum()==336
    y[timber]+=11.954
    rgb[timber]=[67,39,22]
    a['min']=pts.min(0).tolist()
    a['max']=pts.max(0).tolist()

def edge(S,n,low):
    # A slotted stone kerb, on spaced feet, rather than a solid strip.
    s=S()
    span=n*1.85
    for i in range(n):
        x=(i-(n-1)/2)*1.85
        box(s,'c1bcad' if i%3 else 'b8b8af',x,.276,0,1.841,.133,.227)
        if not low:
            box(s,'e5e0ce',x,.341,-.004,1.838,.009,.211)
            box(s,'736f63',x,.203,0,1.813,.015,.166)
    for j in range(n+1):
        x=max(.072-span*.5,min(j*1.85-span*.5,span*.5-.072))
        box(s,'78796f',x,.129,0,.127,.174,.165)
        if not low:box(s,'57554b',x,.073,0,.161,.053,.181)
    return s

def step(S,low):
    s=S()
    for i in range(4):
        y=.147+.105*i
        box(s,'b3b1a7',0,y-.052,.498*i,3.65,.105,1.975-.02*i)
        if not low:
            box(s,'767267',0,y-.028,.508*i-.99,3.64,.017,.01)
            box(s,'d8ceba',0,y-.004,.508*i-.987,3.64,.012,.019)
    return s

def timber(S,low):
    # Longitudinal end grain, weather-silvered nosing and inset support.
    s=S()
    box(s,'403b35',0,-.154,0,2.98,.27,.131)
    box(s,'695443',0,.021,0,2.994,.114,.202)
    box(s,'493d32',0,.001,0,2.991,.009,.21)
    if not low:
        for j in (-1.27,-.18,.18,1.27):
            s.reed('9b9182',(j,.044,.096),(j,.044,.115),.013,6)
        for x in [-1.26,.24]:box(s,'302f2b',x,-.204,-.19,.173,.48,.271)
    return s

def parapet(S,low):
    # Kept metal-only so the eye-level view is open at either quality.
    s=S()
    for x in (-.744,.744):
        box(s,'8a9691',x,.549,0,.049,1.054,.046)
        box(s,'5b6361',x,.096,0,.136,.106,.109)
        if not low:
            for y in (.224,.892):box(s,'b5bdb5',x,y,0,.087,.046,.092)
    box(s,'aab1aa',0,1.082,0,2.985,.038,.046)
    box(s,'819494',0,.12,0,2.984,.02,.012)
    if not low:
        for x in (-1.478,0.,1.478):box(s,'88a197',x,.589,0,.011,.915,.011)
    return s

def bay(S,low):
    # Recess the original glazed slot and mark the passage with a dark reveal.
    s=S()
    for x in (-.156,.156):
        box(s,'646961',x,2.242,0,.036,4.48,.081)
        if not low:box(s,'dad2bd',x,2.242,-.05,.011,4.48,.016)
    box(s,'7f8984',0,4.394,-1.395,.382,.092,2.89)
    box(s,'505a55',0,4.335,-1.45,.262,.032,2.872)
    for z in (-2.572,-1.405,-.263):
        s.disk('d6c599',0,4.31,z,.074,.026,n=10)
    return s

def apron(S,low):
    # The middle segment is wider at the entrance. Each end leaves the
    # shoreline behind, so the old narrow strip does not force a detour.
    s=S()
    # End of the bridge at the west bay, in the apron frame (-200,-20).
    # Leave open water on the inside of the turn. No planter across the door.
    for x0,x1,z0,z1 in ((-17.9,-15.47,.47,2.96),(-17.9,-14.063,2.96,5.47)):
        box(s,'999792',(x0+x1)/2,-.022,(z0+z1)/2,x1-x0,.217,z1-z0)
        for j in range(4):
            tile(s,'b6b4ae',(x1+x0)/2,.093,z0+(j+.5)*(z1-z0)/4,x1-x0-.009,(z1-z0)/4-.009)
    for j in range(4):
        x=-13.813+j*.5
        top=.093+(j+1)*.10925
        box(s,'878984',x,top/2-.061,4.215,.498,top+.09,2.51)
        box(s,'c6c5bd',x-.004,top-.009,4.215,.506,.018,2.508)
        if not low:
            box(s,'676a67',x-.223,top+.001,4.215,.016,.003,2.48)
    for a,b,c,d,h in [(-15.22,14.54,-8.85,-3.39,.111),
                      (11.81,15.52,-3.40,11.94,.116)]:
        box(s,'b7b4a7',(a+b)/2,h-.113,(c+d)/2,b-a,.226,d-c)
        box(s,'413e34',(a+b)/2,-.142,(c+d)/2,b-a-.29,.16,d-c-.31)
        if low:continue
        for i in range(ceil((b-a)/2.5)):
            x=a+.62+2.45*i
            if x<b-.18:box(s,'515450',x,-.22,c+.28,.22,.53,.29)
    return s

def terrace(S,salmon,low):
    # IMG_5052, folded fabric on a square weighted base, with a smaller
    # separate slatted table and chairs. The passage stays by the glazing.
    s=S()
    frame='88594c' if salmon else '536355'
    trim='c57d63' if salmon else '81947c'
    x=.85
    box(s,'363b3c',x,.052,0,.717,.106,.729)
    s.disk('424b47',x,1.49,0,.032,2.97,n=8)
    for i in range(12):
        a=i*pi/6
        c=['23504a','18443f','264c47','113633'][i%4]
        for y,h,r,R in [(1.02+(i%3)*.08,1.44,.245,.211),(1.44,1.63,.211,.115),
                        (1.63,2.43,.115,.204),(2.43,2.912,.204,.041)]:
            def at(j,u,rad):
                t=a+j*pi/6
                return x+sin(t)*rad,u,cos(t)*rad
            quad(s,c,[at(0,y,r),at(1,y,r),at(1,h,R),at(0,h,R)],both=True)
    s.disk('263836',x,1.65,0,.122,.055,n=12)
    s.disk('988e6b',x,2.956,0,.044,.078,n=8)
    for i in (-1,1):
        for j in (-1,1):box(s,frame,.43*i,.38,.32*j,.034,.747,.034)
        box(s,frame,0,.739,.355*i,.966,.044,.036)
    n=3 if low else 15
    for j in range(n):box(s,trim,(j-(n-1)/2)*.96/n,.765,0,.912/n,.024,.735)
    for u in (-1,1):
        for v in (-1,1):
            X,Z=.26*u,.714*v
            for i in (-1,1):
                for j in (-1,1):
                    s.reed(frame,(X+i*.197,.025,Z+j*.207),(X+i*.163,.46,Z+j*.157),.014,4)
                s.reed(frame,(X+i*.168,.452,Z+v*.177),(X+i*.168,.86,Z+v*.256),.016,4)
            for y in (.47,.835):box(s,trim,X,y,Z+v*.234,.358,.033,.029)
            for j in range(1 if low else 6):
                chair=X if low else X+(j-2.5)*.058
                w=.35 if low else .049
                box(s,trim,chair,.473,Z,w,.021,.372)
                box(s,frame,chair,.719,Z+v*.239,w,.194,.024)
    return s

# The Duke Climate Commitment report documents two ponds and shows
# low rectangular planted floats. Positions and spacing here are inferred.
# https://climate.duke.edu/report-items/ecological-islands-on-dku-campus-central-lake/
FLOATS=[(-226.73,-36.42,.052,1.),(-223.74,-37.47,-.086,.761),
        (-224.85,-4.98,.118,.97),(-221.73,-5.76,.023,.694)]

def sedge(S,low):
    s=S()
    rng=random.Random(45019)
    # A bevelled cedar perimeter, recessed growing mat and corner cleats.
    box(s,'30362a',0,.025,0,1.72,.132,3.079)
    box(s,'505029',0,.094,0,1.583,.041,2.988)
    for sign in (-1,1):
        box(s,'a76f41',.844*sign,.086,0,.104,.14,3.19)
        box(s,'bc834b',0,.09,1.557*sign,1.596,.133,.08)
        if not low:
            box(s,'d9a768',.844*sign,.158,0,.085,.006,3.17)
            for j in (-1,1):
                box(s,'6e5f49',.845*sign,.165,1.42*j,.089,.012,.107)
                s.disk('cbc5a5',.845*sign,.171,1.42*j,.023,.008,n=6)
    # Each blade bends out from one of the plugs, narrows at its tip and
    # changes colour from sheltered stem to sunlit upper edge.
    for i in range(5):
        for j in range(9):
            x=(i-2)*.309+rng.uniform(-.063,.063)
            z=(j-4)*.337+rng.uniform(-.072,.072)
            reach=rng.uniform(.27,.541)+.073*(1.-abs(x))
            for blade in range(4 if low else 14):
                hue=rng.choice(('91aa4c','bad366','d9d174','829f49','92ba59','bacc58'))
                angle=rng.uniform(0,pi*2)
                dx,dz=cos(angle),sin(angle)
                h=reach*rng.uniform(.53,1.12)
                lean=rng.uniform(.081,.278)
                pts=[];rgb=[];tris=[]
                for t in ([0,.68,1.] if low else [0,.4,.73,1.]):
                    bend=.023+lean*t**1.71
                    width=(.055 if low else .024)*(1.-.98*t**2)
                    y=.107+h*(t-.19*t**6)
                    start=len(pts)
                    for sign in (-1,1):
                        pts.append((x+dx*bend-dz*width*sign,y,z+dz*bend+dx*width*sign))
                        rgb.append(tone(hue,.288+t*.804+sign*.038))
                    if start:
                        for tri in [(start-2,start-1,start),(start-1,start+1,start)]:
                            tris.extend([tri,tri[::-1]])
                s.facet(pts,rgb,tris)
    return s

def install(S,objects,add,layout,data):
    flat=layout['campus']
    def pair(key,gen,material,*args):
        for low in (False,True):
            name=('far' if low else '')+'fw45'+key
            objects[name]=gen(S,*args,low)
            data['relief36'][name]=material
    def place(key,x,z,rot=0.,size=1.,y=0.):
        add('fw45'+key,x,z,size,rot,y)
    pair('Raft',sedge,27)
    for x,z,turn,k in FLOATS:place('Raft',x,z,turn,k)
    pair('Edge',edge,24,3)
    pair('End',edge,24,1)
    pair('Apron',apron,42)
    pair('Steps',step,24)
    pair('Timber',timber,26)
    pair('Screen',parapet,24)
    pair('Return',bay,24)
    place('Apron',-200.,-20.)
    place('Steps',-197.35,-24.038,y=.069)
    def run(x,z,X,Z,kind='Edge',length=5.55,y=0.):
        width=hypot(X-x,Z-z)
        count=max(1,round(width/length))
        for j in range(count):
            u=(j+.5)/count
            place(kind,x+u*(X-x),z+u*(Z-z),atan2(z-Z,X-x),width/count/length,y)
    # Bridge beams terminate at the turn, never across the walking line.
    for x in (-212.99,-209.91):
        run(x,-85.89,x,-65.97)
        run(x,-40.16,x,-28.76)
    for x,u in [(-238.22,-215.14),(-185.55,-169.5)]:
        run(x,north(x),u,north(u))
    for x,u in [(-236.94,-217.75),(-184.52,-158.67)]:
        run(x,-19.519,u,-19.519)
    run(-209.91,-28.733,-185.55,-28.733,y=.062)
    run(-215.08,-28.733,-212.99,-28.733,'End',1.85,.062)
    for x in (-215.111,-185.569):run(x,-28.74,x,north(x),'End',1.85,.06)
    # 1321–25. Keep the existing accessible approach on the inner strip.
    run(-184.517,-19.51,-184.517,-8.16,'Screen',2.988,.115)
    run(-184.53,-8.16,-188.14,-8.16,'Screen',2.988,.115)
    for a,b,c,d in DECKS:run(a,d,b,d,'Timber',3.)
    for x,z in SEATS:add('fw42Sofa',x,z,.936,0.,.085)
    for x in (-157.01,-141.25):place('Return',x,116.04)
    # Lights, bins and seats from the first garden layer had been snapped
    # before water was cut out. Retain the working doors and moment trigger.
    def remove(key,test):
        flat[key][:]=[v for v in flat[key] if not test(v[0],v[2])]
    # Drop a legacy crown over the IB pool and the unbraced member of
    # two almost coincident pairs. Their remaining neighbours carry ginkgo.
    remove('canopy0',lambda x,z:(x,z) in ((-180.474,98.434),(172.554,220.442)))
    remove('canopy3',lambda x,z:(x,z)==(7.762,170.107))
    remove('grass',lambda x,z:(x,z) in ((172.345,221.123),(7.224,170.15)))
    remove('bench',lambda x,z:-268<x<-150 and -86<z<-79)
    remove('lantern',lambda x,z:(-268<x<-150 and -86<z<-79) or (-218<x<-182 and -65<z<-19))
    remove('planter',lambda x,z:-211<x<-188 and -24.1<z<-22.)
    remove('rushes',lambda x,z:-184<x<-151 and -84<z<-79.17)
    for x,z in [(-265.41,-87.21),(-240.,-87.21),(-182.,-87.33),(-153.72,-87.39)]:
        add('fwWhiteLamp',x,z,.867,0,.009)
    # Move the sign back from the bridge opening and clear the old block planters.
    for row in flat['v38Clipped']:
        if row[2]==-61.:
            # These silhouettes were scattered straight across the water.
            row[0],row[2],row[3]=-289.+(row[0]+207.)*.39,-91.44,.614
    for group in data['scenes']['campus']['boxes'].values():
        group[:]=[r for r in group if not(-216<r[0]<-187 and -25.6<r[2]<-25.09 and r[4]>.3)]
        for r in group:
            if abs(r[0]+213.9811)<.015 and abs(r[2]+61.679)<.018:
                r[0]-=5.77
                r[2]+=1.741
    data['waterfront45']={'components':{k:len(v) for k,v in flat.items() if k.startswith('fw45')},
            'seats':SEATS,'floats':FLOATS,'landings':DECKS,'connections':TONGUES,
            'references':['4994','5052','5057','5060','5088','5105','5117'],
            'precision':'Existing quay outlines. Approximate bridge construction, cafe furniture and planting.'}

def aquatic(flat):
    # Keep the main channel and its reflections open. Iris and lotus stay
    # in sparse groups beside the two quieter banks.
    flat['shoreIris'][:]=[v for v in flat['shoreIris'] if not
        (-216.<v[0]<-181. and -31.<v[2]<-21. or -211.<v[0]<-191. and -8.3<v[2]<-7.25)]
    # The IB runnels are mineral, the mirror pool has no emergent plants.
    def open_water(p):
        return ((-191<p[0]<-71 and 92<p[2]<112) or (-75<p[0]<-59 and -17<p[2]<78)
                or (-218.25<p[0]<-210.64 and -19.68<p[2]<-14.36))
    for k in ('shoreIris','v40Wetland','rushes','waterRose0','waterRose1','waterRose2'):
        if k in flat:flat[k][:]=[p for p in flat[k] if not open_water(p)]
    for n in range(3):
        key='waterRose'+str(n)
        flat[key][:]=[[x,y,z,k*.769,a] for x,y,z,k,a in flat[key]
            if not (-214.5<x<-178 and -41.4<z<-22 or -211.<x<-178 and -9.7<z<7.)
            and not any(abs(x-a)<1.52*k+.54 and abs(z-b)<1.86*k+.67 for a,b,t,k in FLOATS)
            and (n==0 or (int((x+z)*29)%3!=0))]
