"""Academic, conference and innovation buildings, 27 December flights.

All dimensions in the existing campus frame (+X east, +Z south, +Y up).
The doors, movement map and ground-level outlines remain authoritative.
All new primitives reuse the static distance bands and vertex palette.
"""
from math import pi, sin, cos, hypot
from random import Random

FOLD='e2e1dc'
FLASH='c7c9c7'
STONE='d4cdc0'
COPING='e5e1d9'
ALLOY='939794'
ZINC='b2b5b3'
FRAME='697378'
GASKET='414951'
GLASS='4f7176'
DECK='c2c0b9'
IB_TOP=21.70


def reshape(doc,binary):
    """Modify the decoded authoring nodes, before UV and shadow generation."""
    nodes={n.get('name'): n for n in doc['nodes']}
    def resize(name,axis,lo,hi,a,b):
        n=nodes[name]
        assert 'rotation' not in n and hi>lo and b>a
        k=(b-a)/(hi-lo)
        n['translation'][axis]=a+(n['translation'][axis]-lo)*k
        n['scale'][axis]*=k

    # AB 01:34 and 02:27. The three uninterrupted tall service blocks
    # were placeholders. Reuse their footprints as low folded plinths.
    for key,base,top in (('489-515',16.70,18.90),('571-511',20.65,22.55),
                         ('574-650',20.65,21.85)):
        resize('Roof enclosure '+key,1,base,top,base,base+.15)

    # IB 00:05, 00:29, 00:55, 01:29. Clear two genuine notches out of the
    # plant floor. Its shorter stone neighbour has its own roof level.
    resize('Upper plant floor over east laboratories',0,-139.916,-65.224,-139.916,-77.15)
    resize('Upper plant floor over east laboratories',1,16.20,23.,16.20,IB_TOP)
    resize('West stepped plant floor',1,16.20,20.7,16.20,IB_TOP)
    resize('West stepped plant floor',2,114.668,153.592,114.668,148.33)
    resize('Atrium roof lantern',1,16.2,20.3,16.2,17.87)
    # Ladder wells and the glass ribbon now interrupt the old continuous
    # metal screen. The replacement has separate ends and alternating bays.
    for key in ('IB | Roof service | blade assembly | louver blades',
                'IB | Roof service | blade assembly | louver mullions',
                'IB | Roof service | pale edge','FD2 | 03 | Folded rooftop laps'):
        nodes[key].pop('mesh',None)

    # Use a pale, opaque, lit finish in place of the generic dark grey grid.
    # No baked drone imagery or sky/shadow colours are copied onto the roof.
    white=next(i for i,m in enumerate(doc['materials']) if m['name'].startswith('White '))
    for name in ('North academic wing','Projecting white roof with open sunshade bays',
                 'Roof enclosure 489-515','Roof enclosure 571-511','Roof enclosure 574-650',
                 'East laboratory wing with slit windows','West lecture wing',
                 'Upper plant floor over east laboratories','West stepped plant floor',
                 'Guest accommodation','Conference wing'):
        for p in doc['meshes'][nodes[name]['mesh']]['primitives']:
            if doc['materials'][p['material']]['name']=='Aerial':
                p['material']=white


def face(f,pts,c,layer='L'):
    from mesh83 import face as emit
    emit([f.p(*p) for p in pts],c,layer)


def rim(f,x,z,y,w,d,h=.31,c=STONE):
    for s in (-1,1):
        f.box(x,y,z+s*(d/2-.125),w,h,.25,c,COPING)
        f.box(x+s*(w/2-.125),y,z,.25,h,d-.5,c,COPING)


def plant(f,x,z,y,w,d,seed):
    # Low sedum beds. Mottling is spatial variation, not cast shadow.
    g=Random(seed)
    f.rect(x,z,w,d,y,'636444')
    for _ in range(int(w*d*.21)):
        a=g.uniform(.3,min(w*.36,2.38));b=g.uniform(.17,min(d*.42,1.1))
        f.rect(x+g.uniform((a-w)*.5,(w-a)*.5),z+g.uniform((b-d)*.5,(d-b)*.5),
               a,b,y+g.uniform(.008,.027),g.choice(('656844','71744d','777344','666041','526044')),'M')


def vents(f,x,z,y,w=2.24,d=1.62):
    f.box(x,y,z,w,.12,d,'898b84',FLASH)
    f.box(x,y+.12,z,w*.87,.55,d*.86,FRAME)
    f.box(x,y+.67,z,w+.14,.095,d+.14,ALLOY,'a5a49c',True)
    for s in (-1,1):
        for j in range(3):
            f.box(x,y+.22+j*.15,z+s*d*.437,w*.89,.057,.12,FLASH,layer='M')


def duct(f,path,y,w=.94,h=.83):
    # Plan elbows follow short diagonal runs rather than crossing a void.
    for (x,z),(a,b) in zip(path,path[1:]):
        from mesh83 import Frame
        length=hypot(a-x,b-z)
        r=Frame(f.xy(x,z),(f.a*(a-x)-f.b*(b-z),f.b*(a-x)+f.a*(b-z)),'L')
        r.box(length/2,y+.23,0,length+.18,h,w,ALLOY,ZINC,True)
        for j in range(max(1,round(length/2.35))):
            u=(j+.5)*length/max(1,round(length/2.35))
            r.box(u,y,0,.122,.24,w*.86,FRAME,layer='M')
            r.rect(u,0,.048,w,y+h+.255,'858582','M')


def glazed(f,x,z,y,w,d,nx,nz):
    f.rect(x,z,w,d,y,GLASS)
    for i in range(nx+1):f.box(x+w*(i/nx-.5),y,z,.063,.071,d,'768489',FLASH)
    for i in range(nz+1):f.box(x,y+.014,z+d*(i/nz-.5),w,.057,.065,'869092',ZINC)


def rack(f,x,z,y,n,pitch=1.86,d=2.16):
    # Collector modules inclining towards +z. Keep air below the frame.
    a=d/2
    for i in range(n):
        u=x+(i-(n-1)/2)*pitch
        def point(s,t,dy=0):return (u+s*pitch,y+.91-t*1.17+dy,z+t*d)
        face(f,[point(s,t) for s,t in ((-.487,-.5),(-.487,.5),(.487,.5),(.487,-.5))],
             ('4e5360','535761','565a61')[i%3])
        f.beam(point(-.485,-.5),point(-.485,.5),.068,FLASH)
        if i==n-1:f.beam(point(.485,-.5),point(.485,.5),.068,FLASH)
        for t in (-.27,0,.27):
            face(f,[point(s,b,.024) for s,b in ((t-.009,-.5),(t-.009,.5),(t+.009,.5),(t+.009,-.5))],
                 '797d81','M')
        if i%2==0 or i==n-1:
            for s in (-1,1):
                f.box(u,y,z+s*(a-.15),.115,.87-.50*s,.124,'818789',layer='M')
    for s in (-1,1):
        f.box(x,y+.888-.58*s,z+s*a,n*pitch,.091,.108,ALLOY,FLASH)
        f.box(x,y+.066,z+s*(a-.15),n*pitch,.16,.152,FRAME,ZINC)


def rail(f,x,z,y,length):
    f.box(x,y+.973,z,length,.073,.076,'91999a',FLASH)
    n=max(1,round(length/2.21))
    for i in range(n+1):f.box(x+length*(i/n-.5),y,z,.062,.984,.074,ALLOY)


def academic(f):
    # AB 00:18–01:15. The existing east stone end stood alone. Carry its
    # height to the west return, leaving the projecting arcade untouched.
    x=-114.76
    f.box(x,5.37,-61.68,77.74,5.435,15.59,'c7c6bf','5d6051')
    f.box(x,10.805,-69.32,77.77,.34,.328,STONE,COPING)
    f.box(-153.432,10.805,-61.43,.316,.34,15.475,STONE,COPING)
    f.box(x,8.791,-69.53,77.799,2.02,.35,STONE,COPING)
    for i in range(1,4):f.box(x,8.8+i*.493,-69.71,77.7,.028,.027,'a7a59c',layer='M')
    # AB 00:32–00:51. Split the long dark plinth into seamed graphite
    # panels. The vent band, outer door reveals and the two ribbon
    # window lights occupy different planes, not one black rectangle.
    from mesh83 import face as panel
    start=-149.975
    pitch=68.31/46
    m=start+23*pitch
    f.box(m,.008,-70.213,68.31,5.447,.208,'585e61','767c7d')
    f.box(m,0,-70.364,68.31,.238,.128,'9b9c99','c9c9c2')
    f.box(m,5.421,-69.621,68.311,.16,1.475,'707b7c','abaca9',base=True)
    f.box(m,5.555,-69.522,68.304,3.302,.191,'354249')
    for i in range(46):
        x=start+(i+.5)*pitch
        f.box(x,4.036,-70.364,1.326,.483,.103,'424b4e')
        for j in range(5):
            f.box(x,4.068+j*.092,-70.43,1.298,.047,.088,'acb4b1','c0c4c1',layer='M')
        f.box(x,4.521,-70.422,1.362,.037,.126,'929a9a','d5d4ce')
        f.box(x,4.58,-70.334,pitch-.019,.802,.066,'727779' if i%5 else '757a7b',layer='M')
        f.box(x,.246,-70.34,pitch-.015,3.724,.066,('707577','727779','727679')[i%3])
        f.box(x,2.097,-70.383,pitch,.019,.019,'474f53',layer='M')
        # Inside reveal and a pair of steel grey sashes behind the glass.
        f.box(x,5.604,-69.643,pitch-.071,3.12,.049,
              ('58787d','537479','5b777d','516e74','56787b')[i%5])
        f.box(x-pitch*.5,5.562,-69.745,.061,3.242,.156,'959fa0','c6ccca')
        if not i%4:f.box(x-pitch*.5,5.56,-69.784,.096,3.248,.178,'a6aeac')
        if i%6==3:f.box(x,5.733,-69.681,1.326,1.027,.02,'61787c',layer='M')
    for y in (5.544,6.917,8.728):
        f.box(m,y,-69.74,68.33,.076,.166,'929c9d','c6cbc9')
    panel([(a,h,-69.708) for a,h in ((start,5.569),(start+68.31,5.569),
                                      (start+68.31,8.786),(start,8.786))],
          'b6d8da','L_CourtGlass_AB',2)
    for a in (-147.74,-141.83,-88.34):
        f.box(a,.015,-70.413,3.977,3.677,.126,'42494d')
        f.box(a,.025,-70.489,3.679,3.425,.055,'83898b')
        for k in range(23):
            f.box(a,.121+k*.145,-70.526,3.67,.021,.038,'595f61','bdc1be',layer='M')
        for side in (-1,1):f.box(a+side*1.91,.011,-70.546,.087,3.536,.156,'a7a9a6')
        f.box(a,3.521,-70.559,4.017,.128,.349,'8f9799','b9bebb',base=True)
    for a,w in ((-151.837,3.69),(-78.714,5.758)):
        f.box(a,.015,-70.118,w,8.821,.719,STONE,COPING)
        f.box(a,.018,-70.48,w,.312,.119,'a3a6a3')
        for j in range(1,13):
            f.box(a,.04+.674*j,-70.484,w,.012,.018,'a7a59c',layer='M')
        for j in (-1,0,1):
            f.box(a+j*w*.25,.32,-70.484,.013,8.513,.018,'a7a59c',layer='M')
    for j in range(48):
        f.box(-152.84+j*1.608,8.84,-69.714,.012,1.951,.026,'a7a59c',layer='M')
    # Roof planting and a broken maintenance paver edge, with the small
    # instrument platform seen at 00:58. No inferred wiring or antennae.
    plant(f,-114.8,-62.212,10.835,76.7,12.91,48)
    f.rect(-114.775,-56.6,76.73,2.171,10.878,'96948a')
    for j in range(51):
        f.rect(-152.1+j*1.48,-57.87,.74,.81 if j%5 else 1.37,10.89,'a2a29b','M')
    for j in range(8):
        f.post(-148.23+j*9.18,-58.79,10.83,.782,.124,ZINC,6)
    for j in range(7):f.rect(-124.55-1.32*j,-58.6-1.19*j,.95,.65,10.9,'bdbdb2')
    f.box(-133.64,10.84,-66.44,2.04,.096,1.866,'8b5f51')
    f.post(-133.64,-66.44,10.92,2.051,.064,'b5b5aa',6)
    f.post(-133.64,-66.44,12.93,.125,.215,'e1e0cf',8)
    # Plant the existing projecting lake terrace, inside its metal coping.
    plant(f,-160.48,-38.93,11.428,13.14,22.22,62)
    plant(f,-156.89,-57.7,10.668,6.27,14.0,63)

    # 02:23–02:36. Retain the real open baffle slots and eight cross-bays.
    # The glazed lights form a second, continuous row on the wall side.
    stations=(-58.6,-43.95,-30.04,-14.044,0.,14.044,30.04,43.95,58.6)
    for a,b in zip(stations,stations[1:]):
        z=7.89+(a+b)*.5
        east=-68.8-3.836*cos((z-7.89)*pi/126.36)
        w=east+80.37
        glazed(f,east-w/2,z,20.723,w,b-a-1.23,4,6)
        for dx in (-80.48,east+.154):f.box(dx,20.65,z,.362,.457,b-a-.81,FOLD)
        f.box(-74.39,20.65,7.89+a,12.84,.46,.965,FOLD)
    f.box(-74.39,20.65,66.49,12.84,.46,.965,FOLD)
    # Upswept transverse lantern at the north wing crossing. Piecewise
    # quadratic section with the same edge at every contiguous panel.
    def p(u,z,h=0.):
        return (-80.88-30.47*u,21.13+3.18*u*u+h,z)
    for j in range(17):
        u,v=j/17,(j+1)/17
        for a,b,c in ((-30.19,-27.13,FOLD),(-27.13,-14.52,GLASS),(-14.52,-11.76,FOLD)):
            face(f,[p(u,a),p(v,a),p(v,b),p(u,b)],FOLD if j%6==5 else c)
        for z in (-30.19,-11.76):
            face(f,[p(u,z),p(v,z),p(v,z,-.615),p(u,z,-.615)],FOLD)
            face(f,[p(u,z,-.615),p(v,z,-.615),(-80.88-30.47*v,20.55,z),(-80.88-30.47*u,20.55,z)],GLASS)
        for z in (-24,-20.84,-17.68):f.beam(p(u,z,.018),p(v,z,.018),.057,ZINC,layer='M')
    face(f,[p(1,-30.19),p(1,-11.76),(-111.35,20.58,-11.76),(-111.35,20.58,-30.19)],GLASS)
    # AB 01:33–01:39 and 02:24. Clustered folded ducts with cross-feed,
    # free-standing outlets and clear maintenance strips along both edges.
    for x,z,y,w,d in ((-135.19,-40.24,16.85,25.25,14.2),(-95.47,-39.71,20.8,18.41,19.46),
                      (-94.68,29.19,20.8,16.83,11.05)):
        for s in (-1,1):
            a=x+s*(w*.5-2.0)
            duct(f,[(a,z-d*.37),(a,z+d*.28),(a-s*1.48,z+d*.39),(x,z+d*.39)],y,1.34,1.21)
            f.box(a-s*2.663,y,z,2.78,1.834,5.5,'888e8e',FLASH)
            vents(f,a,y=y,z=z-d*.36,w=1.63)
        duct(f,[(x-w*.31,z-d*.3),(x+w*.31,z-d*.3)],y,1.18,1.36)
    for z in (-4.3,4.8,13.9,43.6,51.2,61.65):
        duct(f,[(-109.,z),(-104.,z),(-102.,z+1.6),(-96.1,z+1.6)],20.66,1.12,.84)
        vents(f,-97.2,z+1.6,21.73,1.3,1.1)
    for x in (-108.54,-107.96):
        f.box(x,20.842,7.8,.244,.23,125.,'8e928e')


def conference():
    from mesh83 import Frame
    # CC 00:38–00:59 and loop 01:46–01:48. The upper storey extends
    # round the north-west corner, with a slim set-back glass band.
    g=Frame((-294.73,-37.46),(1.,-.01137),'L')
    g.box(3.35,13.48,-.32,42.63,2.37,21.24,'47575a',FOLD)
    g.box(3.35,15.85,-.32,43.71,.53,22.53,STONE,FOLD,True)
    rim(g,3.35,-.32,16.38,42.92,21.86)
    g.box(-19.676,13.47,4.656,5.166,2.913,12.93,STONE,FOLD)
    for s in (-1,1):
        for j in range(23):
            g.box(-17.85+j*1.925,13.52,-.32+s*10.655,.083,2.335,.115,ALLOY)
        g.box(3.35,14.92,-.32+s*10.69,42.65,.089,.08,ALLOY,layer='M')
    for z in (2.76,7.11):rack(g,3.155,z,16.4,19,2.05,2.394)
    for x in (-9.74,15.68):rack(g,x,-4.57,16.4,6,1.82,2.263)
    # Horizontal cylinder and cradle are distinct from the tilted banks.
    for i in range(12):
        r,t=i*pi/6,(i+1)*pi/6
        def shell(x,a):return (x,18.07+1.004*cos(a),-5.06+1.004*sin(a))
        face(g,[shell(-.27,r),shell(-.27,t),shell(5.59,t),shell(5.59,r)],'b7b6b0')
        for x in (-.27,5.59):
            c=(x,18.07,-5.06)
            face(g,[shell(x,r),shell(x,t),c,c],FLASH)
    for x in (.608,4.466):g.box(x,16.4,-5.06,.23,1.13,1.7,FRAME)
    for z in (-.26,-.61):g.box(4.,16.65,z,36.36,.194,.188,ALLOY)
    duct(g,[(16.,-8.83),(23.27,-8.83),(24.986,-7.06),(29.54,-7.06)],16.4)
    # Two groups of four on the skewed main bar; retain the lower
    # parapet and gallery supports authored in west.conference().
    f=Frame((-270.708,-6.25),(1.,6.),'L')
    for start in (6.94,32.84):
        for j in range(4):
            x=start+5.5*j
            rack(f.sub(x,-12.23,pi/2),0,0,16.42,8,1.973,2.84)
    for z in (-3.58,-20.83):
        f.box(27.7,16.678,z,46.93,.142,.215,ALLOY)
    f.box(54.25,16.41,-12.209,4.17,1.616,4.27,'a9a89e',ZINC)
    for i in range(4):
        for j in range(4):
            f.post(52.7+1.03*i,-13.76+1.03*j,18.024,.078,.417,'744e42',8)
    for x in (-9.01,-5.06,-1.11,2.26):
        f.box(x,16.4,-12.2,3.01,1.622,5.275,'929692',FLASH)
        vents(f,x,-12.2,18.022,2.17)
    duct(f,[(.64,-5.22),(-9.88,-5.22),(-12.75,-8.548),(-12.75,-19.62)],16.4,1.28)
    for x in (61.9,68.4,75.0):vents(f,x,-13.53,16.41,1.25,1.04)
    # The glazed frame at the west vestibule stands in a high notch,
    # not on the pedestrian landing. Its dark planted top is visible
    # beside the collector bank in CC 00:57 and loop 01:51.
    f.box(-9.236,12.615,1.145,11.636,.415,4.12,FOLD,'646349',True)
    plant(f,-9.236,1.176,13.057,11.27,3.58,48)
    f.box(-9.236,12.925,3.07,11.83,.524,.721,FOLD)
    for x in (-14.691,-3.711):
        f.box(x,4.74,3.015,.755,8.32,.824,FOLD)
        f.box(x,12.866,1.125,.537,.514,3.75,FOLD)
    # CC 00:24–00:32. Raised strips on the stepped lake-side return.
    r=Frame((-253.182,-32.393),(.217,.976),'L')
    plant(r,-14.66,-.06,13.068,5.32,4.85,89)
    plant(r,10.47,-.42,13.068,4.71,4.5,93)
    r.rect(-1.45,-.224,18.95,3.842,13.093,'b7b7af')
    rail(r,-1.45,-2.125,13.104,18.93)
    r.box(-2.951,12.995,-2.911,33.44,.462,.689,FOLD)
    # CC 00:05–00:14. Planted loggia with inner walkway, glass and
    # a white return wrapping the east end. Keep its underside clear.
    t=Frame((-208.168,60.148),layer='L')
    plant(t,0,0,13.045,42.86,12.315,85)
    t.rect(0,2.578,39.425,3.284,13.087,'a59f96')
    rail(t,0,.934,13.093,39.4)
    rim(t,0,0,12.994,43.795,13.23,.47,FOLD)
    t.box(0.,12.849,-6.55,43.913,.635,1.085,FOLD)
    t.box(-2.61,13.011,6.961,39.65,2.827,.256,'455e5e')
    for i in range(23):
        t.box(-22.28+1.798*i,13.024,6.789,.078,2.854,.116,ZINC)
    t.box(-2.,15.756,6.425,41.65,.622,1.97,STONE,FOLD,True)
    for z,d in ((-5.817,1.63),(4.484,4.36)):
        t.box(21.961,5.064,z,.871,8.289,d,FOLD)
    # Sparse low outlets along the lake roof, leaving the centre open.
    for x in (-16.,-9.,-2.,5.,12.):t.post(x,12.26,16.405,.61,.23,ALLOY,8,.177)
    for x in (-14.,11.):vents(t,x,16.16,16.415,1.,.82)


def innovation(f):
    # IB 00:05, 00:29, 00:55, 01:13 and 01:29. Match the level of the
    # head over the southern louvres. Close the two narrow shoulders of
    # the recessed lightwell independently of the lower glass roof.
    h=IB_TOP
    for x in (-157.136,-140.033):
        f.box(x,16.215,131.5,.286,h-16.215,33.68,FOLD)
    f.box(-148.78,16.521,132.46,17.31,1.325,23.67,'535f64',FRAME)
    glazed(f,-148.78,132.46,17.914,16.94,23.55,12,13)
    for z,s in ((117.71,-1),(146.306,1)):
        f.box(-148.59,16.29,z,17.102,h-16.29,6.168,FOLD,FOLD,True)
        for edge in (z+3.131*s,z-3.134*s):
            f.box(-148.59,17.352,edge,16.97,3.043,.108,'384f54')
            for j in range(13):
                f.box(-156.89+1.383*j,17.342,edge,.072,3.05,.157,FRAME)
            f.box(-148.59,19.176,edge,16.99,.073,.156,ALLOY)
    rim(f,-148.6,132.,h,17.47,23.623,.308,FOLD)
    # Recess the east corners. The centre span alone bridges the two
    # service wells. Their floors sit on the existing laboratory roof.
    f.box(-71.165,16.2,131.5,12.18,h-16.2,15.921,FOLD)
    for z,s in ((119.113,-1),(143.879,1)):
        f.box(-65.325,16.2,z,.522,h-16.2,9.123,FOLD)
        f.box(-71.08,16.2,z+s*4.167,12.124,h-16.2,.598,FOLD)
        f.rect(-71.35,z,10.918,7.597,16.266,'a7a6a0')
        vents(f,-74.38,z,16.268,2.4,1.17)
        for j in range(16):
            f.box(-64.941,17.153+.24*j,z,.144,.122,8.276,'c4c7c5')
        for j in range(5):f.box(-64.86,17.084,z-4.16+2.08*j,.091,3.962,.073,FRAME)
    # Central dark end screen. Preserve clearance of the undercroft
    # below y=4.20, including the pre-existing supporting columns.
    for x,y,z,w,hgt in ((-64.966,16.267,131.5,15.47,5.364),(-59.234,4.82,131.5,16.,11.426)):
        f.box(x,y,z,.214,hgt,w,'49565d')
        for j in range(11):f.box(x+.142,y,z+w*(j/10-.5),.103,hgt,.066,'303941')
        for j in range(1,round(hgt/1.31)):
            f.box(x+.144,y+hgt*j/round(hgt/1.31),z,.089,.068,w,'364148')
    for z in (117.852,145.327):
        f.box(-61.459,4.139,z,7.515,12.868,11.848,'c9c7bf',COPING,True)
        for i in range(22):f.box(-57.668,4.338+.579*i,z,.037,.021,11.832,'9e9f99',layer='M')
    # In the north view the previous continuous wall was missing the
    # staggered opaque blades, the glass clerestory and the pale cap.
    for x0,x1,n in ((-171.506,-157.3,4),(-139.95,-65.12,19)):
        f.box((x0+x1)/2,16.448,114.418,x1-x0,4.56,.435,'39484c')
        for j in range(n):
            pitch=(x1-x0)/n
            w=pitch*(.49,.73,.62,.81)[j%4]
            x=x0+(j+.5)*pitch
            f.box(x,16.68,114.111,w,4.326,.234,'c3c9cb')
            for k in range(15):
                f.box(x,16.768+.278*k,113.956,w,.104,.146,'e0e3e2',layer='M')
    f.box(-118.307,20.929,114.293,106.402,.776,.926,FOLD)
    f.box(-118.307,16.192,113.428,106.402,.423,2.722,STONE,FOLD,True)
    f.box(-171.722,16.127,131.407,.517,5.576,33.56,'455159',FOLD)
    f.box(-171.996,20.992,131.402,.273,.698,33.61,FOLD)
    for j in range(18):
        z=115.837+1.818*j
        if j%5 in (2,4):continue
        f.box(-172.083,16.625,z,.133,4.388,1.515,'d3d7d5')
        for k in range(12):f.box(-172.163,16.787+.352*k,z,.081,.127,1.541,'929b9c',layer='M')
    rim(f,-118.304,131.481,h+.003,106.36,33.486,.235,FOLD)
    # Two broken collector rows and isolated low hoods. The three
    # western hoods appear again above the glass return in AB 02:01.
    for z in (128.217,132.204):
        for x,n in ((-120.10,7),(-105.84,7),(-91.693,6)):
            rack(f,x,z,h,n,1.91,2.28)
    for x,z in ((-165,126.),(-160.84,134.),(-164.48,139.8),(-131.,130.),(-83.,128.),(-84.,134.5),(-110.,123.58)):
        vents(f,x,z,h)

    # IB 01:04-01:11 and AB 01:53. The stone return lands in the pond,
    # clear of both the waterside walk (z >= 111.03) and the bridge.
    # Leave the gap behind the wall and the upper grating bays open.
    x,z=-166.02,108.694
    f.box(x,-.67,z,10.972,17.287,.91,'c8c3b7',COPING)
    f.box(x,16.114,110.619,10.969,.498,2.973,STONE,'cac9bb',True)
    f.box(-150.753,16.115,z,19.563,.508,.909,STONE,COPING,True)
    for j in range(6):
        f.box(-160.337+3.824*j,16.199,110.624,.334,.394,2.97,STONE,COPING,True)
    def joint(x0,y0,x1,y1):
        face(f,[(x0,y0,108.222),(x0,y1,108.222),(x1,y1,108.222),(x1,y0,108.222)],
             'a19b8d' if x1-x0>1 else 'b2ab9d','M')
    for j in range(32):
        y=.035+j*.508
        joint(x-5.486,y,x+5.486,y+.023)
        for s in (-1,1):
            u=x+s*5.502
            face(f,[(u,y,z-s*.455),(u,y+.023,z-s*.455),
                    (u,y+.023,z+s*.455),(u,y,z+s*.455)],'a39e90','M')
        for a in range(5):
            u=x-5.04+2.175*a+(j%2)*1.083
            joint(u,y+.023,u+.019,y+.508)
    # The lower room stretches back into the west plant room. Register
    # its front well inside the end parapet and retain the orange reveal.
    f.box(-182.755,16.194,135.58,20.524,3.164,16.663,STONE,FOLD)
    rim(f,-182.755,135.58,19.36,20.39,16.624,.313,STONE)
    for z in (127.12,144.033):
        f.box(-181.5,16.473,z,15.237,2.425,.211,'787977')
        for j in range(9):f.box(-182.37,16.578+j*.258,z,9.094,.118,.261,FLASH,layer='M')
    vents(f,-177.465,136.7,19.36,2.,1.3)
    f.box(-200.211,5.242,112.523,1.037,10.526,.121,'b06d4f')


def build():
    from mesh83 import Frame
    f=Frame((0,0),layer='L')
    academic(f)
    conference()
    innovation(f)
