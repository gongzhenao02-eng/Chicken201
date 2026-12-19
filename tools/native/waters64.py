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
    # Clear the 367 mm bed edging and the original 215 mm terrace.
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
    for i in range(-872,-820):
        offset=abs(i*.25+211.45)
        if offset>4.78:continue
        for j in range(-211,-196):
            grid[i*8192+j]=pond_step(offset)
    for i in range(-903,-890):
        for j in range(207,217):
            grid[i*8192+j]=117*min(4,max(1,j-206))


def obstacles(mask,x,z):
    v,d=local(x,z)
    mask[(abs(x+211.45)<6.78)&(abs(z+50.88)<1.37)]=1
    mask[(x>WELL_X+1.56)&(x<QUAY_EDGE+.19)&(abs(z-WELL_Z)<2.18)]=0
    mask[(abs(x+224.28)<1.012)&(z>50.75)&(z<53.79)]=1
    mask[(v>1.61)&(v<3.69)&(d>1.08)&(d<3.62)]=1
    mask[(v>3.09)&(v<14.5)&(d>2.31)&(d<3.62)]=1
    mask[(v>4.5)&(v<13.94)&(abs(d-2.015)<.344)]=0
    mask[(v>3.46)&(v<13.94)&(abs(d-3.965)<.344)]=0
    mask[(x-TURN[0])**2+(z-TURN[1])**2<2.65**2]=0
    mask[(x>-374.6)&(x<-333.66)&(z>-9.19)&(z<-3.06)]=1
    mask[(x>-277.6)&(x<-243.57)&(z>-175.88)&(z<-158.84)]=1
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
    for i in range(6):
        for j in range(6):s.disk('d6c7a9',*pt(2.847+.064*i,2.82+.064*j,.006),.018,.012,n=6)
    for i in range(21):
        v=3.65+i*.5125
        w=v+.5125
        ribbon(v,w,2,3.98,0,PAVING)
        ribbon(v,v+.014,2,3.98,.003,'868681')
        for d in (2,3.98):
            quad(s,'948e80',[pt(v,d),pt(w,d),a.p(-w,.01,d),a.p(-v,.01,d)],1,True)
            ribbon(v,w,d-.052,d+.052,.017,'d6d4ca')
        if i>=4:
            for j in range(6):
                d=2.846+.055*j
                ribbon(v+.021,w-.021,d,d+.028,.008,'d6c7a9')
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
    put('fw68QuayRail',s,-241,-8,24)
    s=S()
    for lo,hi,d in ((5.3,9.7,1.46),(9.7,13.6,1.46),(6.1,12.89,4.52)):
        x,_,z=pt(lo,d)
        u,_,w=pt(hi,d)
        hedge(s,(x,z),(u,w),.79,.585,round(lo*808))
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
        for i in range(10):
            def tip(t):return x,.863+.113*cos(t),51.75-.113*sin(t)
            s.reed(ALU,tip(i*pi/10),tip((i+1)*pi/10),.032)
    s.disk('a4aaa9',-227.48,2.392,53.13,.214,4.778,n=20)
    for x0,x1 in ((-222.26,-214.44),(-208.93,-191.31)):
        hedge(s,(x0,52.487),(x1,52.487),.891,1.145,int(-x0))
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
            for j in range(5):box(s,'724333',x,.502,51.48+j*.104,w-.012,.052,.098)
    put('fw64Corner',s,-210,52,26)


def tree(flat,x,z,size):
    for key in ('canopy4','fwLime'):flat[key].append([x,0,z,size,1.15])


def forecourt(S,put,flat):
    x,z=TURN
    tree(flat,x,z,1.185)
    s=S()
    s.disk('d6d5c7',x,.812,z,.203,1.317,.167,n=12)
    for i in range(16):
        t=pi*i/8
        s.reed('ccc9b9',(x+.158*cos(t),1.385,z+.158*sin(t)),
               (x+.146*cos(t),1.497+.046*sin(3.54*i),z+.146*sin(t)),.024,5)
    s.reed('655244',(x,1.394,z),(x,3.667,z-.15),.154,10)
    for q in (-1,1):s.reed('635345',(x,2.18,z),(x+q*1.369,3.976+.45*q,z+.453*q),.091)
    s.disk('594938',x,.112,z,2.14,.202,n=44)
    for i in range(52):
        a=i*pi/26
        def p(r,h,t=0):return (x+r*cos(a+t),h,z+r*sin(a+t))
        for j in range(4):
            r=2.04+j*.197
            h=.224 if j==0 else .074
            quad(s,PAVING,[p(r,h),p(r+.191,h),p(r+.191,h,.117),p(r,h,.117)],1+.068*sin(i*5+j),True)
            if not j:quad(s,'8f9087',[p(r+.191,h),p(r+.191,.035),p(r+.191,.035,.118),p(r+.191,h,.118)],1.,True)
        if not i%3:
            s.blob('576732',p(1.09,.423),(.669,.482,.624),8,4)
        s.reed('554330',p(1.394,.157),p(1.623,.356,.062),.018,5)
        s.blob('485b32',p(1.82,.241),(.19,.104,.184),6,3)
        for j in range(3):
            s.blob(('a3453b','cd9185','bd655e')[(j+i)%3],
                   p(1.864+.052*sin(i*2.2+j),.341+.032*cos(i+j),j*.037),(.042,.034,.046),5,2)
    s.disk(ALU,x+1.85,1.271,z,.049,2.542,n=9)
    s.reed('848888',(x+1.794,2.53,z),(x+1.896,2.53,z),.357,24)
    for y in (2.33,2.68):box(s,DARK,x+1.91,y,z,.049,.061,.404)
    put('fw64Turn',s,x,z)
    s=S()
    for i in range(14):
        x=-313.86+1.77*i
        box(s,'c4c6c1',x,3.278,-58.8,.078,.104,3.51)
        box(s,'858a87',x,3.219,-58.8,.054,.015,3.476)
        if i%3==0:
            for q in (-1,1):
                box(s,'d3d4ce',x,1.662,-58.8+q*1.653,.126,3.249,.126)
    for q in (-1,1):box(s,IVORY,-302.355,3.172,-58.8+q*1.653,23.15,.151,.122)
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
    # Long slabs stop against the edge of the intact ring road.
    for j in range(24):
        z=-9.94+j*.327
        for i in range(31):
            x=-374.49+1.337*i+.666*(j%2)
            tile(s,('858583','777978','83827d','777975')[(i*7+j*3+i*j)%4],x,.084,z,1.329,.321)
    tile(s,'606160',-354.45,.079,-6.18,41.6,7.966)
    for q in (-1,1):
        box(s,PAVING,-345,.097,-6.18+q*4.106,19.9,.168,.229)
        for j in range(3):box(s,ALU,-365.5,.428+j*.31,-6.18+q*4.556,16.036,.052,.056)
        for x in (-373.48,-369.5,-365.5,-361.5,-357.48):
            box(s,'cccac0',x,.557,-6.18+q*4.556,.227,1.097,.217)
    put('fw64Drive',s,-354,-6)
    s=S()
    x,z=-359.,-.49
    box(s,'bcbdb5',x,1.74,z,6.811,3.422,3.311)
    box(s,'737773',x,3.512,z,7.222,.166,3.679)
    for a,w in ((Plane(s,x+3.411,z,1,0),3.322),(Plane(s,x,z-1.658,0,-1),6.811),
                (Plane(s,x-3.41,z,-1,0),3.322)):
        for i in range(8):a(0,.39+i*.404,.002,w,.015,.02,'777c79')
        width=.823 if a.nx>0 else w*.814
        u=.847 if a.nx>0 else 0
        a(u,1.854,.028,width,1.903,.056,'424d50')
        a(u,1.854,.062,width-.094,1.766,.027,'426070')
        for j in range(1,round(width)):a(u+(j/round(width)-.5)*width,1.854,.092,.044,1.759,.04,'a2aaa9')
        a(u,.901,.083,width+.134,.082,.211,IVORY)
    # Round nose of the divider, set clear of the travel lane.
    for cx in (-363.88,-353.49):s.disk(PAVING,cx,.126,-10.95,1.196,.241,n=28)
    box(s,PAVING,-358.685,.126,-10.95,10.39,.241,2.392)
    hedge(s,(-363.9,-10.95),(-354.6,-10.95),1.72,.736,442)
    for j in range(38):
        a=2.4*j
        s.leaf('b2b470',(-353.39+.49*cos(a),.237,-10.96+.53*sin(a)),a,.31,.361+.21*cos(5*a),.053,.08)
    s.disk('999d99',-352.96,1.48,-10.84,.052,2.624,n=10)
    s.reed('ededdf',(-353.,2.736,-10.84),(-352.884,2.736,-10.84),.429,36)
    s.reed('bf372d',(-352.88,2.736,-10.84),(-352.858,2.736,-10.84),.405,36)
    box(s,'fffdee',-352.844,2.736,-10.84,.028,.127,.584)
    lamp(s,-353.61,-1.52)
    lamp(s,-365.22,-1.09)
    a=Plane(s,-351.49,-1.84,1,0)
    a(0,1.089,0,.901,2.16,.155,IVORY)
    a(0,1.84,.085,.817,.299,.028,'345572')
    for j in range(6):a(-.1,1.499-j*.158,.085,.554,.027,.025,DARK)
    put('fw64Gate',s,-358,-6,38)
    s=S()
    r=Drive()
    # Three pairs of transverse slow lines end at s_crossing-6.656.
    # The upstream roundel has a 1.594 m semi-axis on this same lane.
    stencil(s,r,r.at(-333,-30)-9.6,-1)
    for z in (-21,-39):
        t=r.at(-333,z)
        x,_,z=r.pt(t,4.073,0)
        lamp(s,x,z)
        box(s,'203f62',x+.465,3.167,z,.763,1.606,.052)
        box(s,'6289ae',x+.465,2.445,z,.764,.163,.054)
        for i in range(4):box(s,IVORY,x+.234+.113*i,3.224,z+.031,.055,.341+.147*i,.018)
    hedge(s,(-327.11,-26),(-326.28,-17),1.044,.791,441)
    hedge(s,(-328.55,-43),(-328.03,-35),1.236,.858,444)
    put('fw64WestBend',s,-332,-31)


def parking(S,put,flat):
    from ring49 import Drive,stencil,cone
    r=Drive()
    s=S()
    # The entry aligns with the opening in the ring-road curb at x=-247.
    tile(s,'565956',-260.48,.076,-167.62,34.618,17.03)
    tile(s,'555655',-247.1,.079,-158.45,6.723,3.38)
    for i in range(12):
        box(s,'c8a84a' if i%2 else '333736',-250.14+.552*i,.115,-158.445,.536,.078,.407)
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
    tile(s,'515454',-261,.088,-161.90,5.17,5.178)
    for side in (-1,1):
        tile(s,'8b8c83',-261+2.515*side,.09,-161.90,.116,5.178)
    # Interrupt the raised kerb at the opening between the two planted islands.
    for l,end in ((-277.871,-263.42),(-258.457,-250.649)):
        box(s,PAVING,(l+end)*.5,.146,-158.79,end-l,.143,.214)
    from detail67 import paving
    paving(Plane(s,-261,-158.5,0,1),0,0,4.915,1.635,.089,.763,.189,True,c='a2a39f')
    for x in (-273.1,-257.16):lamp(s,x,-176.42)
    put('fw64Parking',s,-260,-166)
    s=S()
    t=r.at(-276,-153)
    stencil(s,r,t-6.3,1)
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
    x,_,z=r.pt(t+17,-4.366,0)
    s.disk(ALU,x,1.305,z,.051,2.6,n=8)
    a=Plane(s,x,z,-1,0)
    a(0,2.27,0,1.015,.796,.103,'254f82')
    a(-.186,2.27,.059,.068,.516,.018,IVORY)
    for y in (2.49,2.27):a(-.043,y,.059,.31,.055,.018,IVORY)
    a(.092,2.38,.059,.058,.221,.018,IVORY)
    s.disk('a53429',x+2,.396,z,.128,.716,n=11)
    s.disk('bf4937',x+2,.751,z,.174,.138,.071,n=12)
    s.reed('93392c',(x+2,.523,z-.224),(x+2,.523,z+.224),.086)
    put('fw64Bays',s,-261,-152)
    from clearance67 import discard_sites
    def blocked(x,z):
        if -373<x<-334 and -9.96<z<-2.03:return True
        if -278<x<-243 and -176<z<-158.1 and x not in ISLANDS:return True
        if -276<x<-246 and -150<z<-145.55:return True
        v,d=local(x,z)
        return 4.3<v<14.58 and 1.87<d<4.08
    discard_sites(flat,blocked)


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
    # Separate bridge bearings. The water plane remains visible between them.
    s=S()
    for j in range(6):
        x=-212.74+j*4.945
        box(s,'636561',x,-.095,-28.846,4.914,.391,.211)
        for z in (-28.566,-24.145):box(s,'5c5e58',x,-.442,z,.302,.642,.352)
    for q in (-1,1):
        a=Plane(s,-200.09+10.589*q,-15.78,q,0)
        a(0,3.867,.043,12.086,.229,.181,'d1d3cb')
        for j in range(39):a(-5.896+.31*j,5.12,.027,.019,.421,.037,'4c5352')
        for u in (-5.96,-2.98,0,2.98,5.96):
            a(u,2.223,.025,.132 if u else .197,3.364,.117,'b9bdb9')
        a(0,.515,.11,12.184,.082,.194,'888781')
        a(0,.422,.091,12.135,.049,.154,'384346')
        a=Plane(s,-200.09,-15.78+q*6.228,0,q)
        for i in (-1,0,1):
            mid=i*5.259
            a(mid,3.416,0,3.824,.08,.096,'b7c3bf')
            a(mid,3.094,0,3.463,.052,.087,'858a8a')
            for side in (-1,1):
                a.line('bfc1bb',(mid,4.769,.032),(mid+side*.519,4.203,.032),.022)
            for k in range(14):
                def p(t):return (mid+t*1.977,3.51+1.425*(1-t*t),.012)
                a.line('9baba8',p(k/7-1),p((k+1)/7-1),.044)
        for j in range(4):
            a((j-1.5)*5.259,.646,.029,.613,.094,.328,'686966')
    put('fw64Span',s,-200,-21)
    s=S()
    for i in range(80):
        z=-11.8+i*.431
        x=-231.57+.222*z
        def p(j,d,h):return (x+.222*j+d,h,z+j)
        for q in (0,1):
            def tip(t,f):return p(.431*t,f*(1.17+.33*sin(2.72*(i+t))+.16*cos(.59*(i+t))),.032-.041*f)
            quad(s,'867451' if q==0 else '61523c',[tip(0,q*.5),tip(1,q*.5),tip(1,.5+q*.5),tip(0,.5+q*.5)],1.,True)
        if i%5:
            for j in range(6):
                s.leaf('98875d',p(.195+.017*j,.32+.215*sin(i),.021),i+j*2.4,.187,.142+.124*sin(j*4),.014)
    s.disk('797c70',-217.17,.015,5.77,.531,.143,n=24)
    for i in range(20):box(s,'856852',-230.56,.081,3.414+.154*i,2.474,.095,.148)
    put('fw64Shelf',s,-231,4,26)
    s=S()
    for q in (-1,1):
        for j in range(12):
            z=-84.05+2.12*j
            x=-211.45+q*1.278
            box(s,'a1a195',x,.163,z,.118,.225,2.104)
            box(s,'d0cec2',x,.289,z,.148,.041,2.115)
        for z in (-46.65,-55.1):
            x=-211.535+q*5.115
            for i in (-1,1):
                box(s,'6c675b',x+i*1.968,.388,z,.062,.323,3.886)
            # IMG_5082. Each foot lands in soil rather than on the stone lip.
            for dx,dz in ((-1.301,-.918),(.176,1.409),(1.279,-.764)):
                s.reed('737773',(x+dx,.645,z+dz),(x+dx*.092,3.038,z+dz*.092),.034,7)
                s.reed('444440',(x+dx,.657,z+dz),(x+dx*.95,.782,z+dz*.95),.041,7)
            for y in (2.976,3.046):
                s.disk('363a36',x,y,z,.183,.053,n=12)
            for j in range(7):
                box(s,'8e8b7c',x-1.749+.491*j,.387,z+1.945,.022,.42,.034)
    for i in range(9):
        z=-58.8+i*2.03
        tile(s,'797d78',-211.45,.221,z,5.512,.214)
    wood=S()
    # Transverse flights run out from the central axis between the wells.
    for q in (-1,1):
        for i,(a,b) in enumerate(((0,2.89),(2.89,3.51),(3.51,4.13))):
            offset=(a+b)*.5
            x=-211.45+q*offset
            y=pond_step(offset)/1000
            box(s,'b5b4ac',x,y-.122,-50.88,b-a,.244,3.944)
            for j in range(3):
                tile(s,'7c7f7c',x,y+.004,-52.21+j*1.247+.297*(i%2),b-a,.017)
            tile(s,'d1cec2',x+q*((b-a)*.5-.056),y+.004,-50.88,.069,3.936)
        for z in (-46.65,-55.1):
            x=-211.535+q*5.115
            # E11. Recess the foot and flare the stone face below the
            # timber edge. Stop the wood short of the grey stone ends.
            for j in range(4):
                a=z-1.709+j*.855
                b=a+.843
                quad(s,'908e85',[(x-q*u,h,k) for u,h,k in
                    ((1.892,.216,a),(1.892,.216,b),(2.116,.654,b),(2.116,.654,a))],1.,True)
            box(s,'646159',x-q*1.804,.419,z,.181,.439,3.419)
            for j in range(5):
                u=x-q*(1.801+j*.092)
                c=('553b31','614334','5a3e31')[j%3]
                box(wood,c,u,.706,z,.086,.074,3.397)
                for sign in (-1,1):
                    box(wood,c,u,.601,z+sign*1.669,.086,.139,.053)
    for j in range(40):
        for k in range(3):
            tile(s,('afa99e','b7b3a8','b3afa5')[(j*7+k)%3],-211.45+(k-1)*.914,
                 .066,-85.193+j*.618,.908,.612)
    put('fw64North',s,-211,-65,28)
    put('fw68Seats',wood,-211,-51,25)
    s=S()
    for i in range(50):
        x=-182.77+i*.616
        box(s,'695446',x,.089,-80,.604,.084,.11)
        if i%7==0:box(s,'423d32',x,-.081,-80,.152,.34,.194)
    hedge(s,(-174.036,-84.23),(-164.15,-84.23),1.161,.607,5093)
    put('fw64Dock',s,-168,-81,26)
