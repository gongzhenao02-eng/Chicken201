"""Measured axes from the walk model, secondary dimensions inferred from images.
Use one build for both clients. All points are in metres, +Z faces south.
"""
from survey_parts52 import BUSH, hedge
import math
import random
from fieldwork import box,quad,tile
from conference48 import Plane,ALU,EDGE,GASKET,IVORY,GLASS,LAMPS,STONE
from west_axes import AB_Z,LANDINGS,DOCK_Z
import fronts51

X=LANDINGS[5][0]
SIDE=49.1
PITCH=35.974/9
START=SIDE-3.5*PITCH
TROUGH=((34.64,47.421),(50.789,68.933))
SILVER='c2c3bd'
DARK='353b3b'
ZINC='697476'
WALL='dfddd3'
BROWN=('724535','7d3e2b','895338','704536','945840')

def fold(a,colour,left,right,lo,hi,front,back,gain=1.):
    quad(a.s,colour,[a.p(left,lo,front),a.p(right,lo,back),
                     a.p(right,hi,back),a.p(left,hi,front)],gain,True)

def return_panel(a,u,levels):
    """IMG_5035–5043. The bright leading edge tapers into a deep jamb.
    A recessed upper balcony aligns vertically with the small doorway.
    """
    for side in (-1,1):
        far=u+side*.426
        near=u+side*.173
        fold(a,'bcb9b0',near,far,.421,19.75,2.34,.656,.83 if side==1 else .96)
        fold(a,'c7c4bd',far,far,.43,19.74,.657,.02,.69)
        for h in levels:
            fold(a,'85847b',near,far,h,h+.014,2.342,.661,.77)
    fold(a,WALL,u-.174,u+.174,.43,19.748,2.34,2.34)
    a(u,10.08,2.252,.339,19.31,.17,IVORY)
    for h in levels:
        a(u,h,2.347,.346,.015,.016,'a19d93')
    a(u+.164,10.068,2.353,.022,19.264,.014,IVORY)

def gallery(a):
    rise=(19.675-.43)/3
    for i in range(10):
        u=START+i*PITCH
        return_panel(a,u,[.43+j*rise/8 for j in range(1,24)])
    for i in range(9):
        u=START+(i+.5)*PITCH
        a(u,10.05,-.023,PITCH,19.27,.116,'454540')
        for j in range(3):
            floor=.43+j*rise
            lo=floor+.147
            hi=floor+rise-.239
            mid=(lo+hi)/2
            door=i==3
            back=.204 if door and j else (.647 if door else 1.086)
            # Alternate splay. Return around the centre opening, with a
            # charcoal panel at the tail of each shallow saw-tooth.
            skew=0. if door else (.361 if i<3 else -.361)
            left=back-skew
            right=back+skew
            w=PITCH/2-.338
            h=hi-lo
            split=hi-(.984 if j else 1.047)
            for u0,u1,d0,d1 in ((-w,0,left,back),(0,w,back,right)):
                if door and not j:
                    # The door bank supplies its own upper lights below 3.91.
                    fold(a,GLASS,u+u0,u+u1,3.965,hi,d0,d1)
                    continue
                fold(a,GLASS,u+u0,u+u1,lo,split,d0,d1)
                fold(a,'3b5668',u+u0,u+u1,split,hi,d0,d1)
                for y,c,th in ((lo+.014,GASKET,.044),(hi-.059,DARK,.046),
                               (split-.029,DARK,.058),(split,ALU,.038)):
                    a.line(c,(u+u0,y,d0+.039),(u+u1,y,d1+.039),th,5)
            for du,d in ((-w,left),(0,back),(w,right)):
                if door and not j and not du:continue
                a(u+du,mid,d+.045,.067,h,.144,DARK)
                a(u+du,mid,d+.119,.044,h,.029,SILVER)
                if du:fold(a,'5d625f',u+du,u+du,lo,hi,.018,d+.07,.69)
            a(u,hi-.032,1.235,PITCH-.412,.124,2.086,'777975')
            a(u,floor+.014,1.172,PITCH+.018,.326,2.263,'b3b2ab')
            a(u,floor+.023,2.295,PITCH-.329,.345,.081,WALL)
            a(u,floor-.141,2.281,PITCH-.352,.037,.122,ZINC)
            if j and door:
                a(u,floor+.174,1.033,3.359,.035,1.94,'7d7a70')
                a(u,floor+1.221,1.501,3.314,.064,.071,SILVER)
                a(u,floor+.209,1.501,3.314,.041,.051,ZINC)
                for k in (-1,1):a(u+k*1.632,floor+.69,1.491,.027,1.052,.036,ZINC)
                a(u,hi-.047,1.11,.394,.026,.176,LAMPS)
            # One visible horizontal notice, no speculative text.
            if not j and i==1:
                fold(a,'e4e2da',u+.189,u+1.377,1.43,1.686,back+.094,back+.351)
            if not j and not door:
                a(u,lo+.012,1.813,3.371,.045,.911,'cccac2')
                a(u,lo-.02,2.244,3.354,.017,.035,SILVER)
    a(START+4.5*PITCH,19.703,1.283,36.49,.395,2.371,WALL)
    a(START+4.5*PITCH,19.968,1.349,36.562,.127,2.378,SILVER)
    a(SIDE,2.218,.782,3.25,3.375,.091,'292f32')
    a(SIDE,3.945,.693,3.265,.054,.164,DARK)
    fronts51.front(Plane(a.s,X,SIDE,-1,0),'pool')
    for q in (-1,1):
        a(SIDE+q*1.654,2.211,.983,.071,3.39,.099,EDGE)

def joinery(S,put):
    s=S()
    for key,origin,normal in (('west',LANDINGS[1],(-1,1/6)),
                              ('lake',LANDINGS[4],(1,-.222)),
                              ('academic',LANDINGS[5],(-1,0)),
                              ('pool',(X,SIDE),(-1,0))):
        fronts51.joinery(Plane(s,*origin,*normal),key)
    put('fw50Hardware',s,-189,7,24)

def prune(flat):
    from clearance67 import discard_sites
    discard_sites(flat,lambda x,z: (-115.25<x<-110 and 50.62<z<69.01)
                  or (-117.1<x<-115.25 and 38<z<40.6)
                  or (-118<x<-116.5 and 33.76<z<35.32))
    for key,items in flat.items():
        if key.startswith(('canopy','fw43Root','fw43Grille','fw42Ring','fwLime','fwFineTree','ginkgo')):
            for p in items:
                if -311.66<p[0]<-309.46 and -13.9<p[2]<-10.48:p[1]=1.854
        if key=='fwBorder1':
            items[:]=[p for p in items if not(-122.4<p[0]<-121.4 and 24<p[2]<32)]
        if key in ('fwGrate','fwBorder0','fwBorder1','fwPath290'):
            items[:]=[p for p in items if not(-118.9<p[0]<-114 and 34.5<p[2]<69.02 or
                                             -296.1<p[0]<-287.6 and -68.9<p[2]<-60.8)]


def gardens(S,put):
    # The old row of red single shrubs sat above two paving stripes.
    # 5029–5032 show a rectangular planted bed with a solid shadow line.
    s=S()
    hedge(s,(-121.99,25.76),(-121.99,31.612),1.37,.49,5030,BROWN)
    hedge(s,(-121.06,25.78),(-121.06,31.593),.606,.346,5029)
    put('fw50WestBed',s,-121.75,28.71,51)
    s=S()
    for z1,z2 in TROUGH:
        # Grass instead of paving on the bank (5035,5037,5041,5042).
        # The stairs lead out to a clear paved strip in the middle.
        length=z2-z1
        mid=(z1+z2)/2
        tile(s,'708447',-116.827,.064,mid,4.704,length-.253)
        box(s,'554e3e',-114.637,.067,mid,.332,.058,length-.23)
        box(s,'b2afa1',-114.817,.084,mid,.076,.124,length-.184)
        box(s,'b2afa1',-119.161,.063,mid,.114,.108,length-.16)
        for q in (-1,1):box(s,'aeaa9d',-116.905,.063,mid+q*(length*.5-.101),4.61,.125,.119)
        for i in range(round(length/1.2)):
            box(s,'6a6b62',-114.809,.149,z1+.716+1.2*i,.082,.008,.015)
        for i in range(3):
            z=z1+1.52+i*(length-2.866)*.5
            x=-115.643 if i!=1 else -116.013
            if i==1:
                s.disk('59584a',x,.071,z,.307,.022,n=20)
                s.disk('787661',x,.084,z,.281,.012,n=20)
                s.torus('46463c',x,.095,z,.199,.01,24)
                continue
            # Recessed stone-filled inspection covers, flush with the grass.
            box(s,'8b897d',x,.054,z,.522,.026,.529)
            box(s,'49443c',x,.063,z,.484,.014,.493)
            for j in range(6):
                for h in range(6):
                    t=j*5.21+h*2.713
                    s.blob(('797362','99927e','82786b','58544a')[(h+3*j)%4],
                           (x+.077*(j-2.5)+.007*math.sin(t),.071,z+.078*(h-2.5)+.009*math.cos(t)),
                           (.039,.017,.037),5,3,t)
    put('fw50Lawn',s,-116,51,53)
    s=S()
    rng=random.Random(5037)
    for z1,z2 in TROUGH:
        for j in range(int((z2-z1)*28)):
            x,z=-114.634+rng.uniform(-.142,.139),rng.uniform(z1+.129,z2-.129)
            s.blob(rng.choice(('908775','776957','554f42','938f79','4d5149')),
                   (x,.106,z),(.052,.041,.082),5,3,rng.random()*6.)
    put('fw50Gravel',s,-114.6,51,52)
    from trellis69 import RUNS as GALLERY,PITCH as MODULE
    for i,(x,n) in enumerate(GALLERY):
        length=n*MODULE
        s=S()
        for j,z in enumerate((-60.91,-56.783)):
            hedge(s,(x,z),(x+length,z),.797 if j==0 else .884,1.023 if j==0 else .798,4146+i*2+j)
        put('fw50WalkHedge'+str(i),s,x+length/2,-58.82,51)
    # 4145. Raised double curbs and shrubs at the service entrance,
    # interrupted at the transverse path under the trellis.
    s=S()
    for j,x in enumerate((-296.394,-287.265)):
        for i,(z1,z2) in enumerate(((-69.166,-61.925),(-56.104,-52.41))):
            hedge(s,(x,z1),(x,z2),1.596,.754+.167*j,4145+i*6+j)
    put('fw50ServiceBeds',s,-292,-61,51)
    s=S()
    for j,x in enumerate((-296.394,-287.265)):
        for z1,z2 in ((-69.166,-61.925),(-56.104,-52.41)):
            for d in (-1,1):
                box(s,STONE,x+.861*d,.123,(z1+z2)/2,.132,.246,z2-z1+.216)
                box(s,STONE,x,.116,(z1+z2)*.5+d*(z2-z1)*.5,1.662,.232,.143)
        for z in (-53.38,-60.93,-65.68):
            box(s,'8f8c80',(-291.842+x)*.5,.049,z,2.291,.031,.021)
        for y in (.358,.65):
            box(s,'d8ab44',-291.856+(-1 if j==0 else 1)*1.856,y,-51.351,.105,.126,.163)
    for j in range(2):
        z=-54.673-7.525*j
        box(s,'383b39',-291.84,.058,z,6.831,.032,.146)
        for a in range(97):
            box(s,'827e6f',-295.215+.07*a,.079,z,.025,.016,.123)
    for q in (-1,1):
        box(s,'827a6d',-291.842+q*2.731,.056,-60.126,.024,.014,17.34)
        for z in (-55.216,-62.116,-67.984):
            box(s,'6f6960',-291.842+q*2.871,.071,z,.383,.02,.422)
            box(s,'474743',-291.842+q*2.871,.086,z,.341,.014,.371)
            for j in range(6):
                box(s,'78746b',-291.842+q*2.871,.096,z+.051*(j-2.5),.299,.011,.031)
    put('fw50ServiceEdges',s,-291.84,-60.,52)


def obstacles(mask,x,z):
    import verges50
    verges50.obstacles(mask,x,z)
    # A stale block occupied half of the straight service drive in 4145.
    mask[(abs(x+291.84)<2.199)&(z> -67.72)&(z< -52.02)]=1
    access(mask,x,z)
    for z1,z2 in TROUGH:
        mask[(x>-119.456)&(x< -114.12)&(z>z1-.22)&(z<z2+.22)]=0
    mask[(z>48.246)&(z<49.91)&(x>-120.113)&(x< -114.141)]=1
    for x0 in (-296.394,-287.265):
        mask[(abs(x-x0)<1.338)&(((z>-69.67)&(z< -61.517))|((z>-56.541)&(z< -51.96)))]=0

def install(S,put,flat,data):
    joinery(S,put)
    gardens(S,put)
    court(S,put,flat,data)
    data['site50']=dict(courtBays=9,sideZ=SIDE,troughs=TROUGH,hardware=[1,4,5])
    import verges50
    verges50.install(S,put,flat,data)
    import districts50
    districts50.install(S,put,flat,data)

def rock(s,point,r,seed):
    # Unequal polygonal sections around a tilted spine, with a flatter
    # bedding plane. Avoid the regular sequence of spheres in the old rim.
    rng=random.Random(seed)
    cx,cy,cz=point
    rings=[]
    palette=('938069','947853','ae9273','7e6e57','b9a585')
    col=rng.choice(palette)
    rot=rng.uniform(-1.,2.)
    offsets=[rng.uniform(.77,1.096) for i in range(7)]
    for h,d in ((-.16,.674),(.31,1.),(.791,.73),(.947,.491)):
        pts=[]
        for k in range(7):
            a=rot+k*math.tau/7+.128*h
            e=r*offsets[k]*d*rng.uniform(.819,1.144)
            pts.append((cx+e*math.cos(a)+.228*r*h,cy+r*(h+rng.uniform(-.117,.102)),
                        cz+.919*e*math.sin(a)-.138*r*h))
        rings.append(pts)
    for j in range(3):
        for i in range(7):
            quad(s,col,[rings[j][i-1],rings[j][i],rings[j+1][i],rings[j+1][i-1]],
                 (.606,.795,1.016)[j]*rng.uniform(.76,1.098),True)
    for i in range(7):
        p=(cx+.21*r,cy+r,cz-.127*r)
        quad(s,col,[rings[3][i-1],rings[3][i],p,p],1.06,True)

def arrival(S,put):
    # 4139-4141. The relief is cut into a battered wall. The diamonds are
    # modelled with four actual splayed returns and a recessed centre.
    x,z=-311.14,-11.52
    def p(i,r,h):
        a=.094+i*math.tau/54
        return (x+r*math.cos(a),h,z+r*math.sin(a))
    s=S()
    for i in range(54):
        for r,h,R,H,c in [(4.338,.166,4.493,.424,'756247'),(4.489,.418,3.751,1.743,'6c5941'),
                          (3.752,1.743,3.911,1.748,'967d5c'),(3.911,1.746,3.921,1.886,'d0b991'),
                          (3.921,1.886,3.555,1.886,'d4c5ab'),(3.555,1.886,.001,1.886,'705642'),
                          (5.692,.032,5.692,.286,'a18f73'),(5.692,.286,5.337,.286,'caba9d'),
                          (5.337,.285,5.337,.158,'928168'),(5.337,.158,4.244,.158,'73624c')]:
            quad(s,c,[p(i,r,h),p(i+1,r,h),p(i+1,R,H),p(i,R,H)],1.,True)
        if i%6 in (0,1):
            quad(s,'ba9d76',[p(i,4.545,.416),p(i+1,4.545,.416),p(i+1,3.814,1.751),p(i,3.814,1.751)],1.,True)
        if i%2==0:
            s.reed('806b52',p(i,3.912,1.889),p(i,3.563,1.889),.009,4)
            s.reed('857660',p(i,5.692,.287),p(i,5.337,.287),.009,4)
        quad(s,'c2a579',[p(i,4.546,.43),p(i,4.579,.314),p(i+1,4.579,.314),p(i+1,4.546,.43)],.942,True)
    for group in range(9):
        for row in range(9):
            for col in range(6 if row%2==0 else 5):
                a=group*6+2+(col+(.5 if row%2==0 else 1.))*4/6
                def at(u,v,off):
                    f=(1+row+v)*.1
                    return p(a+u/3,4.576-f*.739+off,.416+1.335*f)
                pts=[(-1,0),(0,1),(1,0),(0,-1)]
                rim=[at(u,v,.026) for u,v in pts]
                back=[at(.564*u,.564*v,-.06) for u,v in pts]
                for k in range(4):
                    quad(s,'c5a776',[rim[k-1],rim[k],back[k],back[k-1]],(1.21,.632,.80,1.12)[k],True)
                quad(s,'4e4031',back,.72,True)
    put('fw49ArrivalCourt',s,x,z,52)
    s=S()
    rng=random.Random(4140)
    for i,v,r in ((1,4.86,.414),(4,4.827,.538),(5.47,4.85,.273),(9.61,4.85,.315),(14,4.813,.555),
                  (16.07,4.75,.341),(22.49,4.819,.389),(24.04,4.858,.57),(24.97,4.872,.219),
                  (27.932,4.881,.601),(29.19,4.848,.422),(33.57,4.831,.447),(39.07,4.793,.553),
                  (41.714,4.78,.245),(44.35,4.793,.567),(49.08,4.791,.47),(50.22,4.899,.318)):
        rock(s,p(i,v,.159),r,int(i*89))
    for i in range(484):
        a=rng.uniform(0,54)
        pt=p(a,rng.uniform(4.32,5.315),.159)
        r=rng.uniform(.049,.108)
        s.blob(rng.choice(('968574','766045','61513f','746a5b')),pt,(r,.617*r,1.354*r),5,3)
    put('fw50RockGarden',s,x,z,52)
    s=S()
    # 4141. Pale rectangular handrail with three horizontal infills,
    # square end blocks and a stone plinth to the channel.
    for j in range(2):
        h=.137*j+.094
        box(s,'baa885',-317.55,h,-11.384,.49,.136,10.72)
        box(s,'635844',-317.55,h+.067,-11.384,.497,.013,10.71)
    for sign in (-1,1):
        for j in range(5):
            box(s,'baa98c',-317.55,.367+.132*j,-11.384+5.12*sign,.492,.126,.47)
    for j in range(7):
        box(s,'655e51',-317.55,.705,-16.287+1.636*j,.065,.854,.071)
        box(s,'8f8a7b',-317.55,.325,-16.287+1.636*j,.145,.048,.142)
    for j in range(3):box(s,'a5a092',-317.554,.49+j*.216,-11.384,.084,.054,9.89)
    box(s,'dfd9c9',-317.55,1.152,-11.384,.18,.102,10.347)
    box(s,'817b6e',-317.55,1.093,-11.384,.139,.022,10.34)
    put('fw50WestRail',s,-317.55,-11.384,52)
    s=S()
    for j in range(48):
        for k in range(3):
            angle=(j+rng.random())*math.tau/48
            rad=2.56+k*.234
            pt=(x+math.cos(angle)*rad,1.894,z+math.sin(angle)*rad)
            c=rng.choice(('6d6934','685532','84542c','6d7136'))
            s.blob(c,pt,(.454,.178,.406),7,4)
            for h in range(9):
                s.leaf(rng.choice(BROWN),(pt[0]+rng.uniform(-.164,.164),2.03,pt[2]+rng.uniform(-.167,.167)),
                       rng.random()*math.tau,.15,rng.uniform(.02,.108),.064,.03)
    put('fw50CopperCrown',s,x,z,51)


# The furniture sits in the outer two tree bays. The stripe leading to
# the west door and the full approach to the ramp remain unoccupied.
CAFE=((-132.61,4.54,.43),(-138.11,10.62,-.286))
LAMPOSTS=((-129.31,9.19),(-130.09,15.49),(-121.61,56.78))
GROVE=((-311.376,-55.064),(-306.965,-55.174),(-302.768,-55.096),
       (-284.608,-55.162),(-280.254,-55.13),(-287.24,-64.74),
       (-296.375,-62.88))

def court(S,put,flat,data):
    s=S()
    for x,z,angle in CAFE:
        a=Plane(s,x,z,math.sin(angle),math.cos(angle))
        s.disk('334941',x,.804,z,.379,.048,n=22)
        s.disk('497562',x,.833,z,.371,.02,n=22)
        for i in (-1,1):
            for j in (-1,1):
                a.line('426250',(.234*i,.065,.233*j),(-.231*i,.795,-.233*j),.015)
                a(.234*i,.063,.233*j,.061,.039,.061,DARK)
        for phi,r in ((-.4,.878),(1.941,.904),(3.811,1.033)):
            h=phi+angle
            b=Plane(s,x+math.sin(h)*r,z+math.cos(h)*r,math.sin(h),math.cos(h))
            for i in (-1,1):
                b.line('365945',(i*.205,.062,.214),(i*.205,.48,-.185),.015)
                b.line('365945',(i*.192,.062,-.205),(i*.192,.473,.162),.014)
                b.line('365945',(i*.192,.473,.162),(i*.192,.934,.271),.013)
                b(i*.211,.289,.012,.047,.039,.041,SILVER)
                for j in (-1,1):b(i*.201,.066,.212*j,.039,.037,.046,DARK)
            for k in range(5):
                b(0,.483,(k-2)*.076,.419,.029,.063,'406855')
            for k in range(2):
                b(0,.807+k*.094,.24+.024*k,.44,.071,.023,'4f765e')
            b(0,.159,.114,.402,.023,.021,'335e45')
    for x,z in LAMPOSTS:
        s.disk('7c8280',x,.152,z,.129,.251,n=10)
        s.disk('dedcd1',x,2.354,z,.065,4.429,.052,n=9)
        s.disk('4e5651',x,4.497,z,.131,.073,.228,n=12)
        s.disk('fff8ce',x,4.684,z,.174,.305,.215,n=12)
        s.disk('6f766e',x,4.885,z,.304,.118,.161,n=14)
        for i in range(4):
            a=math.pi*.5*i
            s.reed('434b48',(x+.167*math.sin(a),4.52,z+.167*math.cos(a)),
                             (x+.227*math.sin(a),4.864,z+.227*math.cos(a)),.015)
    put('fw50Terrace',s,-131,10,24)
    s=S()
    rng=random.Random(5030)
    trees=[(x,z)for key,rows in flat.items()if key.startswith('canopy')
           for x,_,z,*_ in rows if -148<x<-115.256 and -18<z<68.6]
    for x,z in trees:
        if -119<x<-114 and 34.5<z<69.:continue
        if abs(z-AB_Z)<3.71 and x>-120:continue
        for i in range(72):
            u,v=rng.uniform(-.68,.68),rng.uniform(-.68,.68)
            phi=math.atan2(v,u)
            c=rng.choice(('405730','49643b','506534','576c32','627438','384f32'))
            s.leaf(c,(x+u,.061,z+v),phi,rng.uniform(.082,.218),rng.uniform(.097,.277),.034,.016)
            s.leaf(c,(x+u,.061,z+v),phi+.616,.097,rng.uniform(.064,.157),.027,.021)
    put('fw50Mondo',s,-129,20,51)
    s=S()
    for i,(x,z) in enumerate(GROVE):
        size=(.912,.967,1.02,.946,.987,.994,.88)[i]
        flat['canopy0'].append([x,0,z,size,round(i*1.539,4)])
        s.disk('dad7c9',x,.581,z,.193*size,1.17,.139*size,n=12)
        if i<5:
            box(s,'837e6f',x,.071,z,2.022,.118,1.709)
            box(s,'50513a',x,.104,z,1.866,.118,1.554)
    put('fw50NorthStems',s,-295,-56,52)
    data['vegetation38']['crownCounts']=[len(flat['canopy'+str(k)]) for k in range(7)]

def access(mask,x,z):
    mask[(x>-123.097)&(x< -120.28)&(z>25.313)&(z<32.19)]=0
    for X,Z in GROVE:
        mask[(abs(x-X)<1.341)&(abs(z-Z)<1.252)]=0
    for X,Z in LAMPOSTS:
        mask[(x-X)**2+(z-Z)**2<.688**2]=0
    for X,Z,_ in CAFE:
        mask[(x-X)**2+(z-Z)**2<1.508**2]=0
