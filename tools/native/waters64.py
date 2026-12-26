"""West campus. All offsets are metres in the same frame as the stand grid."""
from math import cos, sin, pi, hypot
from survey_parts52 import Plane, box, quad, tile, hedge, ALU, DARK, IVORY
from west_axes import LANDINGS
from conference48 import RIVER

# Ramp coordinates are measured along and out from the sloping quay.
X,Z=LANDINGS[4]
R=hypot(1,RIVER)
TURN=(-281.1,-13.6)
ISLANDS=(-264.9,-257.1)
PAVING='bcb9ae'
# E20, IMG_5082: only this east-facing return is in the reference.
WELL_X,WELL_Z=-206.42,-46.65
QUAY_EDGE=-198.41


def local(x,z):
    return ((RIVER*(x-X)+z-Z)/R, (x-X-RIVER*(z-Z))/R)


def rise(v):
    return .045+.51*min(1,max(0,(13.9-v)/8.2))


def pond_step(offset):
    # Two intermediate treads between the high walk and the lower quay.
    return 425 if offset<2.89 else 388 if offset<3.51 else 309 if offset<4.13 else 215


def heights(grid):
    for i in range(-1256,-1163):
        for j in range(-241,-229):
            grid[i*8192+j]=48 if i<-1254 else 94
    for i in range(-988,-945):
        for j in range(-73,-3):
            v,d=local(i*.25,j*.25)
            if (2.36<v<13.9 and 2.02<d<3.96) or (2.36<v<3.72 and 1.02<d<=2.02):
                grid[i*8192+j]=round(1000*rise(v))
    import gate69
    gate69.heights(grid)
    from basin69 import grades
    grades(grid)
    for i in range(-903,-890):
        for j in range(207,217):
            grid[i*8192+j]=117*min(4,max(1,j-206))


def obstacles(mask,x,z):
    v,d=local(x,z)
    from basin69 import clear
    clear(mask,x,z)
    mask[(x>WELL_X+1.56)&(x<QUAY_EDGE+.19)&(abs(z-WELL_Z)<2.18)]=0
    mask[(abs(x+224.28)<1.012)&(z>50.75)&(z<53.79)]=1
    mask[(v>1.61)&(v<3.69)&(d>1.08)&(d<3.62)]=1
    mask[(v>3.09)&(v<14.5)&(d>2.31)&(d<3.62)]=1
    mask[(v>4.5)&(v<13.94)&(abs(d-2.015)<.344)]=0
    mask[(v>3.46)&(v<13.94)&(abs(d-3.965)<.344)]=0
    mask[(x-TURN[0])**2+(z-TURN[1])**2<2.65**2]=0
    mask[(x>-374.6)&(x<-333.66)&(z>-9.19)&(z<-3.06)]=1
    mask[(x>-277.6)&(x<-243.57)&(z>-175.88)&(z<-158.84)]=1
    for j in (4,10):mask[(x-(-277.25+2.574*j))**2+(z+176.957)**2<.496**2]=0
    mask[(x<-355.1)&(x>-362.9)&(abs(z+.49)<2.41)]=0
    mask[(x<-351.9)&(x>-365.6)&(abs(z+10.9)<1.67)]=0
    for cx in ISLANDS:
        mask[(abs(x-cx)<1.79)&(abs(z+161.84)<3.35)]=0


def ramp(S,put):
    s=S()
    a=Plane(s,X,Z,1,-RIVER)
    def pt(v,d,dy=0):
        return a.p(-v,rise(v)+dy,d)
    def ribbon(v,w,d,e,dy,c):
        quad(s,c,[pt(v,d,dy),pt(w,d,dy),pt(w,e,dy),pt(v,e,dy)],1,True)
    # The last turn sits beside, and level with, the top tread.
    a(-3.026,.282,2.64,1.311,.546,2.663,PAVING)
    for i in range(7):
        for j in range(7):s.disk('bfbbae',*pt(2.817+.063*i,2.79+.063*j,.008),.021,.014,n=7)
    for i in range(21):
        v=3.65+i*.5125
        w=v+.5125
        ribbon(v,w,2,3.98,0,PAVING)
        ribbon(v,v+.014,2,3.98,.003,'868681')
        for d in (2,3.98):
            quad(s,'948e80',[pt(v,d),pt(w,d),a.p(-w,.01,d),a.p(-v,.01,d)],1,True)
            ribbon(v,w,d-.052,d+.052,.017,'d6d4ca')
    from detail79 import ramp_flags
    ramp_flags(a,rise)
    for i in range(6):
        for j in range(6):s.disk('d6c7a9',*pt(5.26+.064*i,2.82+.064*j,.006),.018,.012,n=6)
    stone=s
    s=S()
    for d,start in ((2,4.49),(3.98,3.66)):
        for lo,hi in ((start,5.7),(5.7,13.86)):
            for h in (.61,.912):s.reed(ALU,pt(lo,d,h),pt(hi,d,h),.029)
        for i in range(9):
            v=start+(13.86-start)*i/8
            s.disk(ALU,*pt(v,d,.024),.087,.047,n=12)
            s.reed('969b9a',pt(v,d),pt(v,d,.917),.024)
        for j in range(8):
            def end(t):return pt(13.86+.151*sin(t),d,.761+.151*cos(t))
            s.reed(ALU,end(j*pi/8),end((j+1)*pi/8),.026)
    from lakeside69 import rail_turn
    rail_turn(s,a)
    put('fw68QuayRail',s,-241,-8,24)
    s=S()
    for lo,hi,d in ((5.3,9.7,1.46),(9.7,13.6,1.46),(6.1,12.89,4.52)):
        x,_,z=pt(lo,d)
        u,_,w=pt(hi,d)
        from study69 import OCHRE
        hedge(s,(x,z),(u,w),.697,.694+.028*cos(hi),round(lo*808),OCHRE)
    put('fw68QuayHedge',s,-241,-8,27)
    put('fw64Ramp',stone,-241,-8,28)


def gallery(S,put):
    s=S()
    for i in range(5):
        x=-208.168+(i-2)*8.535
        for y in (4.979,10.065):
            for j in range(7):
                lo=x+(j-3)*1.218
                box(s,'708d96',lo,y+.624,54.139,1.195,.893,.018)
    put('fw64Glass',s,-208,54,38)
    s=S()
    for i in range(4):
        h=.117*(i+1)
        z=51.75+.25*i
        box(s,'c9c8be',-224.28,h/2,z,3.25,h,.255)
        for q in (-1,1):
            box(s,'dedcd0',-224.28+q*1.55,h-.018,z,.174,.054,.25)
        box(s,DARK,-224.28,h-.058,z-.129,.115,.041,.011)
    box(s,PAVING,-224.28,.232,53.38,3.25,.464,1.568)
    for x in (-225.71,-222.85):
        s.reed(ALU,(x,.104,51.75),(x,.976,51.75),.026)
        s.reed(ALU,(x,.456,52.64),(x,1.33,52.64),.026)
        s.reed(ALU,(x,.976,51.75),(x,1.33,52.64),.032)
        s.reed(ALU,(x,1.33,52.64),(x,1.33,53.731),.032)
        s.reed(ALU,(x,.461,53.731),(x,1.33,53.731),.023)
        for z in (52.642,53.731):s.disk(ALU,x,.477,z,.08,.043,n=11)
        for i in range(10):
            def tip(t):return x,.863+.113*cos(t),51.75-.113*sin(t)
            s.reed(ALU,tip(i*pi/10),tip((i+1)*pi/10),.032)
    s.disk('a4aaa9',-227.48,2.392,53.13,.214,4.778,n=20)
    planting=S()
    for x0,x1 in ((-222.26,-214.323),(-209.073,-191.31)):
        hedge(planting,(x0,52.487),(x1,52.487),.964,1.218,int(-x0))
        from water_detail80 import hedge_front
        hedge_front(planting,x0,x1)
        for x in (x0,x1):
            quad(s,'8d8b81',[(x,.046,51.587),(x,.046,52.009),
                             (x,.48,52.009),(x,.48,51.397)],1.,True)
        box(s,'533a32',(x0+x1)*.5,.479,51.435,x1-x0,.062,.04)
        n=round((x1-x0)/1.48)
        for i in range(n):
            w=(x1-x0)/n
            x=x0+(i+.5)*w
            box(s,'777569',x,.266,51.786,w-.006,.43,.368)
            for j in range(4):
                y=.041+j*.105
                quad(s,('909088','96968e','8a8b87','99988d')[j],
                     [(x+u*(w-.007),h,51.602-h*.421) for u,h in
                      [(-.5,y),(.5,y),(.5,y+.101),(-.5,y+.101)]],1.,True)
            for j in range(5):
                box(s,('67392f','724131','6a3a2f','804b3c')[(j+3*i)%4],x,.502,51.48+j*.104,w-.012,.052,.098)
            for y in (.219,.366):
                box(s,'646461',x,y,51.595-y*.421,w-.017,.009,.021)
    from water_detail80 import gallery_floor
    gallery_floor(s)
    put('fw80GalleryBed',planting,-210,52,51)
    put('fw64Corner',s,-210,52,26)


def tree(flat,x,z,size):
    for key in ('canopy4','fwLime'):flat[key].append([x,0,z,size,1.15])


def forecourt(S,put,flat):
    x,z=TURN
    from study69 import add_tree
    add_tree(flat,4,x,z,1.446,1.15,'fw50Wash')
    s=S()
    from west69 import island
    plant=S()
    island(s,plant,x,z)
    put('fw69TurnGarden',plant,x,z,51)
    put('fw64Turn',s,x,z)
    s=S()
    from trellis69 import wire
    wire(s)
    from water_detail80 import trellis_fixings
    trellis_fixings(s)
    put('fw64Pergola',s,-302,-59)


def lamp(s,x,z):
    s.disk('e4e7df',x,2.655,z,.075,5.27,.048,n=9)
    for q,y in ((1,4.977),(-1,4.15)):
        s.reed(IVORY,(x,y,z),(x,y+.194,z+q*1.23),.039)
        box(s,'929a9e',x,y+.195,z+q*1.308,.234,.091,.509)
        box(s,'f1e5ca',x,y+.146,z+q*1.308,.217,.026,.473)


def gate(S,put,flat):
    from ring49 import Drive,stencil
    s=S()
    import gate69
    gate69.approach(s)
    put('fw64Drive',s,-354,-6)
    s=S()
    gate69.hut(s)
    gate69.nose(s)
    lamp(s,-353.61,-1.52)
    lamp(s,-365.22,-1.09)
    a=Plane(s,-351.49,-1.84,1,0)
    a(0,1.089,0,.901,2.16,.155,IVORY)
    a(0,1.84,.085,.817,.299,.028,'345572')
    for j in range(6):a(-.1,1.499-j*.158,.085,.554,.027,.025,DARK)
    from detail80 import west_hut
    west_hut(s)
    put('fw64Gate',s,-358,-6,38)
    s=S()
    r=Drive()
    # Three pairs of transverse slow lines end at s_crossing-6.656.
    # The upstream roundel has a 1.594 m semi-axis on this same lane.
    stencil(s,r,r.at(-333,-30)-9.6,-1)
    for z in (-15.82,-39):
        t=r.at(-333,z)
        x,_,z=r.pt(t,4.073,0)
        s.disk('e5e6df',x,2.828,z,.059,5.641,.046,n=10)
        s.reed('d5d7d1',(x,5.16,z),(x-1.129,5.318,z),.043)
        s.blob('777977',(x-1.335,5.332,z),(.348,.083,.129),9,5)
        s.blob('f1e9cc',(x-1.335,5.29,z),(.308,.059,.119),9,4)
        box(s,'203f62',x+.465,3.167,z,.763,1.606,.052)
        for h in (2.36,3.977):
            box(s,'747978',x+.441,h,z,.909,.027,.047)
            s.disk('898c8a',x,h,z,.077,.079,n=10)
        box(s,'6289ae',x+.465,2.445,z,.764,.163,.054)
        for i in range(4):box(s,IVORY,x+.234+.113*i,3.224,z+.031,.055,.341+.147*i,.018)
    # The exit in 4133 turns onto the street, with no hedge across it.

    put('fw64WestBend',s,-332,-31,50)


def parking(S,put,flat):
    from ring49 import Drive,stencil,cone,cushion
    r=Drive()
    s=S()
    # The entry aligns with the opening in the ring-road curb at x=-247.
    tile(s,'565956',-260.48,.076,-167.62,34.618,17.03)
    tile(s,'555655',-247.1,.079,-158.45,6.723,3.38)
    for i in range(12):
        x=-250.14+.552*i
        for a,b,y,h in ((-.219,-.099,.082,.152),(-.099,.099,.152,.152),(.099,.219,.152,.082)):
            quad(s,'c8a84a' if i%2 else '333736',[(x+u,y1,-158.445+v)
                 for u,y1,v in ((-.266,y,a),(-.266,h,b),(.266,h,b),(.266,y,a))],1.,True)
        for side in (-1,1):
            box(s,'32322d',x+side*.246,.115,-158.445,.039,.073,.245)
    for i in range(14):
        x=-277.25+2.574*i
        tile(s,'ebe9dd',x,.082,-173.245,.073,5.125)
        if not -267<x<-255 and x<-250.4:tile(s,'ebe9dd',x,.082,-161.944,.073,5.125)
        if i==13:continue
        tile(s,'efeee5',x+1.287,.083,-170.7,2.59,.078)
        box(s,'a9a89c',x+1.287,.149,-175.882,2.562,.161,.233)
        if not -267<x<-255 and x<-252.2:
            tile(s,'efeee5',x+1.287,.083,-164.48,2.59,.078)
    for x in ISLANDS:
        # 1496–1498. Taper both cheeks and round the two corners facing
        # the aisle. Join the kerb segments on the same continuous contour.
        end=[(.716,-164.55),(.881,-164.50),(.986,-164.372),
             (1.267,-163.27),(1.3125,-162.93),(1.3125,-159.01)]
        outline=end+[(-a,b) for a,b in reversed(end)]
        def edge(t,y,inset=0.):
            u,z=outline[t]
            return (x+u*(1-inset*.093),y,z+(-161.81-z)*inset*.044)
        for i in range(len(outline)):
            quad(s,'96978e',[edge(i-1,.075),edge(i,.075),edge(i,.226),edge(i-1,.226)],both=True)
            quad(s,'b9b9ae',[edge(i-1,.226),edge(i,.226),edge(i,.219,1),edge(i-1,.219,1)],both=True)
        for j in range(1,len(end)):
            quad(s,'61583c',[edge(j-1,.219,1),edge(j,.219,1),
                             edge(-j-1,.219,1),edge(-j,.219,1)],both=True)
        palette=('66722b','758039','879433','717b3e','818a3f','8d953e')
        for a,b,width in ((-164.216,-163.46,1.65),(-163.46,-162.215,2.22),(-161.46,-159.27,2.22)):
            hedge(s,(x,a),(x,b),width,.782,round(-x*31+a),palette)
        for side in (-1,1):
            u=x+.793*side
            hedge(s,(u,-162.24),(u,-161.444),.59,.746,round(-u*24),palette)
        s.disk('5b4d3a',x,.229,-161.834,.463,.043,n=16)
        for key in ('canopy4','fw50Wash'):
            flat[key].append([x,0,-161.834,.967,1.15])
    # Asphalt spur between the islands. Stop the brick walk flush with
    # the spur, clear of the gutter and of the north row of parking bays.
    # 055 shows a dark spur, not a five-metre field of pale bricks.
    # Clip each course to the gap in the kerb. Bridge the former .64 m
    # bare strip to the brick walk with a two-course flush stone threshold.
    lo,hi=-263.42,-258.457
    mid=(lo+hi)*.5
    tile(s,'515454',mid,.088,-161.90,hi-lo-.23,5.178)
    for side in (-1,1):
        for j in range(8):
            tile(s,('898b82','95968c','8a8b81')[j%3],mid+((hi-lo)/2-.058)*side,
                 .09,-164.489+(j+.5)*.64725,.115,.64)
    for j in range(2):
        for i in range(7+j):
            a,b=max(0,i-j*.5),min(7,i+1-j*.5)
            tile(s,('96988f','a5a59b','979891')[(i+j)%3],lo+(a+b)*(hi-lo)/14,
                 .092,-159.311+(j+.5)*.32,(b-a)*(hi-lo)/7-.008,.311)
    # Interrupt the raised kerb at the opening between the two planted islands.
    for l,end in ((-277.871,-263.42),(-258.457,-250.649)):
        box(s,PAVING,(l+end)*.5,.146,-158.79,end-l,.143,.214)
    # The complete return is generated by gate69.parking_walk.
    # 055 and 5118 at 31–46 seconds. Small tapered heads behind
    # the line of spaces. No double-arm street lights in the asphalt.
    for j in (4,10):
        x=-277.25+2.574*j
        z=-176.957
        s.disk('dddfd9',x,2.32,z,.072,4.656,.046,n=12)
        s.disk('969e9d',x,.177,z,.094,.354,n=10)
        s.disk('84928e',x,4.553,z,.104,.134,.144,n=10)
        s.disk('dedbcc',x,4.714,z,.139,.233,.268,n=14)
        s.disk('595f61',x,4.85,z,.292,.063,.234,n=14)
        s.disk('777b77',x,4.907,z,.232,.063,.06,n=14)
    from detail80 import parking_garden
    parking_garden(s)
    put('fw64Parking',s,-260,-166,50)
    import parking80
    vehicles=S()
    parking80.install(vehicles)
    parking80.west(S,put,flat)
    put('fw80Vehicles',vehicles,-260.55,-173.306,28)
    s=S()
    t=r.at(-276,-153)
    cushion(s,r,t-14.646)
    stencil(s,r,t-3.921,1)
    # Parallel lay-by on the opposite side of the drive.
    for j in range(5):
        lo=t+6*j
        def patch(c,a,b,u,v,h):
            quad(s,c,[r.pt(a,u,h),r.pt(a,v,h),r.pt(b,v,h),r.pt(b,u,h)],1.,True)
        patch('606261',lo,lo+6,3.19,5.91,.086)
        patch('f1ede1',lo,lo+6,3.344,3.443,.093)
        patch('f1ede1',lo,lo+.087,3.39,5.812,.094)
        patch('b9b9b1',lo,lo+6,5.91,7.726,.084)
    patch('f1ede1',t+29.92,t+30,3.39,5.812,.094)
    cone(s,r,t+.424,3.797)
    x,_,z=r.pt(t-3.872,-4.823,0)
    s.disk(ALU,x,1.305,z,.051,2.6,n=8)
    a=Plane(s,x,z,-1,0)
    a(0,2.27,0,1.015,.796,.103,'254f82')
    a(-.186,2.27,.059,.068,.516,.018,IVORY)
    for y in (2.49,2.27):a(-.043,y,.059,.31,.055,.018,IVORY)
    a(.092,2.38,.059,.058,.221,.018,IVORY)
    x,z=-289.67,-159.079
    s.disk('a53429',x+2,.396,z,.128,.716,n=11)
    s.disk('bf4937',x+2,.751,z,.174,.138,.071,n=12)
    s.reed('93392c',(x+2,.523,z-.224),(x+2,.523,z+.224),.086)
    put('fw64Bays',s,-261,-152,50)
    from clearance67 import discard_sites
    def blocked(x,z):
        if -373<x<-334 and -9.96<z<-2.03:return True
        if -278<x<-243 and -176<z<-158.1 and x not in ISLANDS:return True
        if -276<x<-246 and -150<z<-145.55:return True
        v,d=local(x,z)
        return 4.3<v<14.58 and 1.87<d<4.08
    discard_sites(flat,blocked)
    import gate69
    gate69.border(S,put,flat)


def install(S,put,flat):
    # E20: a legacy free-standing bench cuts across the end of the
    # steps. The timber facing belongs to the four planter walls only.
    flat['bench'][:]=[p for p in flat['bench'] if
                      not (abs(p[0]+204.413)<.04 and abs(p[2]+50.197)<.04)]
    ramp(S,put)
    gallery(S,put)
    forecourt(S,put,flat)
    gate(S,put,flat)
    parking(S,put,flat)
    shore(S,put)


def shore(S,put):
    from pavilion69 import enclosure
    from bridge69 import substructure,shelf
    put('fw69Shoal',shelf(S),-200,-20,52)
    enclosure(S,put)
    put('fw64Span',substructure(S),-200,-21)
    s=S()
    from random import Random
    rng=Random(4047)
    # 4047. Use the surveyed coping in shore.bin. The hotel facade
    # (.222) diverges from this bank (4/21) and left a second strip
    # of water between the paving and the winter bed.
    from water_detail80 import mud_point,drift
    for i in range(160):
        def tip(t,f):return mud_point(i+t,f)
        for q,c in enumerate(('857253','745a3d','5d4935','473d32')):
            quad(s,c,[tip(0,q*.25),tip(1,q*.25),tip(1,.25+q*.25),tip(0,.25+q*.25)],1.,True)
        for j in range(5):
            v=rng.random()
            f=rng.random()**1.27
            t=tip(v,f)
            if .04<f<.77 and i%7!=1:
                s.leaf(rng.choice(('908056','a58f59','806847','a89769')),t,rng.random()*6.28,.141,.037+.08*rng.random(),.015)
            elif f>.67:
                s.leaf(rng.choice(('746141','524331','54412c')),t,rng.random()*6.28,.078,.015,.029)
    drift(s)
    put('fw64Shelf',s,-231,4,52)
    # Keep the timber landing visible when the water rises in summer.
    s=S()
    s.disk('797c70',-217.17,.015,5.77,.531,.143,n=24)
    for i in range(20):box(s,'856852',-230.56,.084,3.414+.154*i,2.474,.079,.148)
    for z in (3.54,6.182):
        box(s,'524338',-230.571,.015,z,2.393,.089,.095)
        for x in (-231.29,-229.796):box(s,'4b4139',x,-.146,z,.137,.323,.151)
    box(s,'624735',-229.336,.071,4.879,.048,.102,3.066)
    put('fw80Landing',s,-230.56,4.87,26)
    from basin69 import terrace, dock, frame
    s=S()
    terrace(s)
    wood=S()
    frame(s,wood)
    put('fw64North',s,-211,-65,28)
    put('fw68Seats',wood,-211,-51,25)
    dock(S,put)
