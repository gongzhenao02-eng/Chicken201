"""Exterior details from the December photo walks, in campus metres (+Z south).

Reference numbers describe visible construction and planting habits. Keep
the registered footprints, openings and tree centres where the photos
do not establish a better plan position. Do not distribute camera metadata.
"""
from math import cos, sin, pi
from survey_parts52 import Plane, box


def tree_profile(points, family):
    """One profile across near, distant, skyline and winter silhouettes.

    3679, 3946, 4955, 5030 and 5129 show narrow upright trunks. The old
    avenue trees had a roughly half-metre trunk with foliage at eye height.
    Preserve the root, top forks and leaves as one connected mesh.
    """
    import numpy as np
    y = points[:, 1]
    # Reduce the root flare and taper below the first fork. Retain the wider
    # outline of evergreen crowns and the drooping tips of waterside willows.
    taper = np.clip((y - 1.30) / 1.16, 0., 1.)
    width = (.98, 1., .93, .89, .91, .97, .93)[family]
    points[:, (0, 2)] *= (.55 + (width - .55) * taper[:, None])
    rise = (.19, .06, .09, .57, .58, .08, .42)[family]
    y += rise * np.clip((y - 1.25) / 1.27, 0., 1.)


def stem(S, poles, low):
    # 3670, 3849, 3925, 3999, 5082. Narrow whitewashed base and dark
    # ties above the paint. Use the crown's origin, yaw and scale at all LODs.
    s = S()
    n = 9 if low else 12
    s.skin('a', 'e7e4d9', [(-.045,.215,.213,0,0),(.21,.148,.145,0,0),
                            (1.09,.129,.129,.009,-.012)], n)
    if not poles:
        return s
    s.disk('433d32', .009, 1.31, -.012, .141, .159, n=n)
    for i in range(3):
        t = i * 2*pi/3 + .23
        x,z = sin(t),cos(t)
        s.reed('6b5746',(.82*x,-.025,.82*z),(.009+.13*x,1.343,-.012+.13*z),
               .032, 4 if low else 6)
    if not low:
        for y in (1.26,1.30,1.34):
            s.disk('a38962',.009,y,-.012,.164,.019,n=12)
    return s


# Only the streets visible in these sequences receive additional treatment.
# (west, east, north, south, use props for young trees, typical minimum scale)
ROWS = (
    (222,381,-10,1,True,1.09),      # 3655–3697, sports forecourt
    (211,225,-46,-10,False,1.12),   # 3700–3711, west screen
    (225,379,-59,-46,True,1.),       # 3712–3727, cycle bays
    (263,274,-184,-75,True,1.),      # 3733–3749, track edge
    (137,158,-208,-73,True,1.12),   # 3928–3955, residence avenue
    (-38,27,-92,-60,True,1.04),     # 3967–3988, graduate lawn
    (-318,-248,-48,77,False,1.12),  # 4109–4124, conference west
    (-137,-117,-21,61,False,1.15),  # 5027–5044, academic tree wells
    (-197,-62,150,166,False,1.09),  # 4972–4978, innovation lawn
    (-245,-230,112,154,False,1.15), # 5129–5133, observatory walk
)


# Plan corrections in world metres. Entries are keyed by the original
# root, not by instance number or the order of input photographs. Survey
# strips establish which side is planted. Use the path edge and adjacent
# planted bays for the offset, not the camera GPS as a tree position.
def clear_walks(flat):
    # 3818–3838, 3903–3928. The narrow red service returns have no
    # planting strip. The open patches are across the paving or beside
    # the ends of the wings, clear of the covered breezeways.
    courtyard={
        (47.053,-143.141):(47.09,-137.02),
        (60.219,-142.356):(56.78,-137.25),
        (75.815,-143.268):(76.74,-136.84),
        (84.04,-141.955):(80.29,-138.14),
        (85.673,-146.736):(79.64,-133.58),
        (97.418,-141.467):(101.38,-138.54),
        (100.058,-142.399):(105.19,-137.45),
        (109.558,-141.417):(109.35,-136.59),
        (117.979,-141.47):(117.96,-136.59),
        (127.433,-142.594):(123.21,-136.61),
        (131.008,-142.038):(130.41,-136.63),
        (197.104,-144.809):(195.48,-150.91),
        (205.153,-144.145):(213.92,-150.83),
        (247.532,-147.375):(249.51,-150.17),
    }
    shifted={}
    for family in range(7):
        for x,y,z,*_ in flat['canopy'+str(family)]:
            if y>.15:continue
            a,b=x,z
            # 3659–3727. Set the three forecourt trunks back into the beds
            # and keep the service walk between the two gym blocks clear.
            if (x,z) in courtyard:a,b=courtyard[x,z]
            elif 212.7<x<215.1 and -49<z<-7:
                a=217.19+.12*sin(z)
            elif 328<x<329 and -8<z<-7:a,b=326.9,-6.12
            elif 335<x<336 and -9<z<-8:a,b=333.4,-6.13
            elif 373<x<374 and -8<z<-7:a,b=373.65,-6.09
            elif 383<x<386 and -47<z<-10:
                # Outside the glass, along the two sides of the footpath.
                a=381.21 if x<384 else 385.83+.024*(z+36)
            # Residence rows and intersections, 3770–3800 and 3928–3955.
            elif 46<x<92 and -224<z<-220:b=-219.59-.0237*(x-43)
            elif 152<x<153 and -229<z<-228:a,b=153.4,-226.5
            elif 37<x<40 and -145.53<z<-140.59:a,b=43.02,-146.84
            elif 37<x<40 and -213<z<-66:a=41.22+.11*cos(z)
            elif 141<x<142 and -175<z<-168:a=142.55
            elif 159<x<175 and -192<z<-190:b=-193.9
            elif (x,z)==(143.25,-142.216):a,b=143.69,-138.55
            elif (x,z)==(149.423,-143.455):a,b=151.78,-135.49
            elif (x,z)==(150.638,-147.89):a,b=151.87,-150.3
            elif (x,z)==(175.656,-144.351):b=-142.97
            elif (x,z)==(255.611,-145.681):b=-147.3
            elif (x,z)==(56.708,-98.32):b=-95.86
            elif (x,z)==(176.647,-106.919):b=-109.14
            elif (x,z)==(30.321,-97.039):b=-98.71
            elif (x,z)==(36.992,-46.461):a=39.14
            # Service strip 4000–4015. Keep the row parallel to the
            # road on the lawn side, outside both the asphalt and paving.
            elif -117<x<-60 and -152<z<-149:b=-148.85+.1*cos(x)
            elif (x,z)==(-51.192,-140.335):a,b=-49.62,-137.52
            elif (x,z)==(-49.877,-146.122):a,b=-49.62,-148.47
            elif (x,z)==(-129.474,-86.941):b=-85.26
            elif (x,z)==(-309.129,-83.727):b=-81.53
            elif (x,z)==(-302.597,-84.8):b=-86.54
            # Academic and innovation buildings, 4955–5007. Preserve
            # the two distinct rows and move their steel rings with them.
            elif (x,z)==(-53.802,43.661):a=-55.29
            elif -50<x<-47 and 98<z<150:
                a=(-46.87 if x>-48.5 else -53.16)+(z-95)/60
            elif (x,z)==(-141.497,84.609):b=83.18
            elif (x,z)==(-238.391,100.623):a=-240.17
            # The library promenade is bounded by a narrow planted strip
            # on its west and a second row behind the benches to the north.
            elif 29<x<31.3 and 80<z<149:a=28.44-(z-76)/100
            elif 70<x<115 and 85<z<87:b=84.12
            elif (x,z)==(128.706,73.492):a=127.37
            elif (x,z)==(69.447,126.262):b=129.21
            elif (x,z)==(103.723,122.956):b=125.39
            elif (x,z)==(109.978,127.828):b=131.07
            elif 272<x<273 and 75<z<95:a=270.48
            elif (x,z)==(263.569,149.398):b=146.13
            if (a,b)!=(x,z):shifted[x,z]=(round(a,3),round(b,3))
    for key,rows in flat.items():
        if key.startswith('canopy') or key in ('fwFineTree','fwLime','fw50Wash','fw42Ring','fwSedge','ginkgo'):
            for row in rows:
                dest=shifted.get((row[0],row[2]))
                if dest:row[0],row[2]=dest
    return len(shifted)


def planting(S, objects, flat, data):
    adjusted=clear_walks(flat)
    print('Survey walk and courtyard tree adjustments',adjusted)
    for name in ('fwLime','fwFineTree','fw50Wash'):
        for low in (False,True):
            key=('far' if low else '')+name
            objects[key]=stem(S,name!='fw50Wash',low)
            data['relief36'][key]=data['relief36'][name]
    fittings=('fwFineTree','fwLime','fw50Wash')
    assigned={(x,z):key for key in fittings for x,y,z,k,a in flat[key]}
    assert len(assigned)==sum(len(flat[key]) for key in fittings)
    roots=set()
    for family in range(7):
        for row in flat['canopy'+str(family)]:
            x,y,z,k,angle=row
            assert (x,z) not in roots
            roots.add((x,z))
            for west,east,north,south,props,base in ROWS:
                if not (west<=x<=east and north<=z<=south):
                    continue
                # Keep low specimens at interactive targets and the special
                # platform planting. Leave shoreline willows unbraced.
                if k<=.55 or y>.15 or family in (1,2,5,6):
                    break
                row[3]=round(max(k,base+.052*sin(angle+z)),3)
                if props:
                    assigned.setdefault((x,z),'fwFineTree' if k<1.18 else 'fw50Wash')
                else:
                    assigned[x,z]='fw50Wash'
                break
    # The kerb by the east wall leaves no room for projecting legs.
    for x,z in assigned:
        if 385.4<x<387 and -47<z<-10:
            assigned[x,z]='fw50Wash'
    assert set(assigned)<=roots
    for name in fittings:
        flat[name]=[row.copy() for i in range(7) for row in flat['canopy'+str(i)]
                    if assigned.get((row[0],row[2]))==name]
    data['site50']['verges']['wash']=len(flat['fw50Wash'])


def sports(S, put):
    # 3667, 3673, 3687, 3695 and 3705. Folded aluminium lower lip
    # and a dark ventilated reveal around the two recessed louver banks.
    for label,left,right,bottom,top,z in (
        ('West',225.46,318.60,9.08,22.41,-6.48),
        ('East',324.50,366.81,8.35,19.02,-6.62)):
        s=S()
        mid=(left+right)/2
        span=right-left
        for sign in (-1,1):
            x=mid+sign*(span/2-.042)
            box(s,'49555b',x,(top+bottom)/2,z-.634,.085,top-bottom,1.236)
            box(s,'aaa9a1',x,(top+bottom)/2,z-.024,.109,top-bottom,.083)
        for y in (bottom+.085,top-.071):
            box(s,'4a5359',mid,y,z-.513,span,.12,.897)
            box(s,'bdbeb9',mid,y,z-.048,span,.145,.052)
            box(s,'353d43',mid,y-.079,z-.077,span,.025,.122)
        # Break up the long fascia into individual folded panels.
        count=round(span/1.55)
        for j in range(1,count):
            box(s,'666b69',left+j*span/count,bottom+.091,z-.018,.018,.149,.016)
        put('fw56Sport'+label,s,mid,z,24)

    # 3587–3606 and 3629–3634. Recessed concrete tie holes flanking
    # the raised university name, with a dark reveal just under the lintel.
    s=S()
    a=Plane(s,365.525,-140,-1,0)
    for sign in (-1,1):
        for j in range(4):
            for y in (3.69,4.43):
                s.disk('5e605a',*a.p(sign*(2.61+j*.667),y,.014),.029,.047,n=6)
    a(0,3.46,-.034,9.51,.048,.196,'514c45')
    put('fw56Tunnel',s,365.525,-140,28)


def courts(S,put):
    # 4955, 4959, 4962–4966. Slim layered metal edge on the outer
    # cantilever. Leave the transverse roof openings clear.
    s=S()
    for y,d,c in ((19.824,.061,'454e51'),(19.902,.083,'cbc9c1'),(20.612,.067,'ece8dc')):
        box(s,c,-57.794,y,7.89,.084,d,128.34)
    for j in range(1,36):
        box(s,'777875',-57.745,20.257,-56.28+j*128.34/36,.023,.635,.018)
    put('fw56Academic',s,-57.79,7.89,24)

    # 4972, 4979, 4981–4983, 4993. The tall east glazing is set
    # behind a deep pale return. Follow its inner edge on three sides.
    s=S()
    for z,side in ((113.63,1),(149.37,-1)):
        box(s,'343a3c',-59.455,10.365,z,.15,11.1,.129)
        box(s,'bcbcb6',-59.366,10.365,z+.043*side,.034,11.09,.057)
        for j in range(1,10):
            box(s,'684433',-58.89,4.82+j*1.113,z+side*.028,1.262,.014,.038)
    for y in (4.86,15.89):
        box(s,'424443',-59.436,y,131.5,.172,.094,35.75)
        box(s,'a8adad',-59.341,y+.027,131.5,.037,.036,35.74)
    put('fw56Innovation',s,-59.44,131.5,24)

    # 5133–5134. Keep the two existing curved shutter rails. A thin dark
    # gasket and panel joint mark the stationary drum below the shutter.
    s=S()
    def p(i,h):
        t=i*pi/32
        return (-237+2.573*sin(t),h,170.8+2.573*cos(t))
    for j in range(64):
        s.reed('464c50',p(j,1.824),p(j+1,1.824),.019,4)
        if j%8==4:
            s.reed('64696a',p(j,1.323),p(j,1.824),.011,4)
    put('fw56Dome',s,-237,170.8,24)


def install(S,put,objects,flat,data):
    planting(S,objects,flat,data)
    sports(S,put)
    courts(S,put)


def facade_details(S,objects,add,data,doc,raw):
    """Index each repetition on its real pane, including oblique wings.

    The GLB uses indexed quads in local space. Extract dimensions before
    making one reusable set of strips per size. No proxy windows or doors.
    """
    import math
    import struct
    import numpy as np
    start=28+struct.unpack_from('<I',raw,12)[0]
    targets={
        'OC | 02 | Window wells and inset glazing': 'Hotel',
        'OC | 04 | Window wells and inset glazing': 'Faculty',
        '05 | satin frames and glazing': 'Lake',
        'OC | 06 | Service access doors': 'Service',
        'OC | 16 | Service access doors': 'Service',
        'AB | East curtain wall | individually glazed lights': 'Atrium',
    }
    matched=set()
    for node in doc['nodes']:
        name=node.get('name','')
        kind=targets.get(name)
        if not kind:continue
        assert 'rotation' not in node
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            mat=doc['materials'][primitive['material']]['name']
            if not any(term in mat for term in ('glass','glazing','aluminum louver')):continue
            attr=doc['accessors'][primitive['attributes']['POSITION']]
            view=doc['bufferViews'][attr['bufferView']]
            assert attr['componentType']==5126 and attr['count']%4==0
            offset=start+view.get('byteOffset',0)+attr.get('byteOffset',0)
            points=np.ndarray((attr['count'],3),'<f4',raw,offset,(view.get('byteStride',12),4))
            points=points*node['scale']+node['translation']
            for pane in points.reshape(-1,4,3):
                x,y,z=pane.mean(axis=0)
                edge=pane[1]-pane[0]
                outward=np.cross(edge,pane[2]-pane[0])
                angle=math.atan2(outward[0],outward[2])
                width=math.hypot(edge[0],edge[2])
                height=np.ptp(pane[:,1])
                if width<.7 or height<1.3:continue
                if kind=='Hotel' and y<4.5:continue
                if kind=='Lake' and (z< -109 or math.cos(angle)<.9):continue
                if kind=='Atrium' and not 15<y<18:continue
                if kind=='Service' and math.cos(angle)<.9:continue
                if kind=='Faculty' and z> -142 and x< -307:continue
                w,h=round(width,1),round(height,1)
                key=f'fwFine56{kind}{round(w*10)}x{round(h*10)}'
                if key not in objects:
                    s=objects[key]=S()
                    data['relief36'][key]=24
                    if kind=='Service':
                        # 4013–4015. Ventilation slats within the graphite
                        # access leaves. Keep existing passage width.
                        for j in range(8):
                            box(s,'495153',0,-h/2+.23+j*.073,.026,w-.16,.032,.047)
                        box(s,'a4a6a4',.39*w,.025,.062,.032,.342,.059)
                    elif kind=='Hotel':
                        # 4044–4056, 4115–4130. Paired thin pressure bars
                        # and a recessed dark strip under each upper light.
                        box(s,'465254',0,h*.276,.061,w-.03,.081,.121)
                        box(s,'c2c4be',0,h*.273,.128,w-.03,.032,.024)
                        box(s,'a1a9a8',0,0,.094,.047,h-.035,.075)
                    elif kind=='Lake':
                        # 5067–5083. Silver transom at the upper quarter of
                        # the south-facing residence glass, above a deep sill.
                        box(s,'7a8386',0,.252*h,.069,w-.016,.06,.141)
                        box(s,'b9bdb9',0,-.5*h,.113,w+.06,.067,.228)
                        box(s,'475157',0,-.5*h-.045,.095,w+.05,.036,.137)
                    elif kind=='Faculty':
                        # 5108–5115. Shallow projecting drip on the outer
                        # court only. Preserve the solid alley returns.
                        box(s,'b8b4ab',0,-.5*h,.173,w+.092,.071,.194)
                        box(s,'565854',0,-.5*h-.056,.149,w+.052,.039,.143)
                    else:
                        # 4954–4966. Thin aluminium caps following the
                        # actual curved wall, not a straight chord.
                        box(s,'bbc1bf',0,h/2-.015,.122,w-.007,.045,.066)
                add(key,x,z,angle=angle,y=y)
                matched.add(name)
    assert matched==set(targets),set(targets)-matched
