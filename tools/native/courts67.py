"""Volume 2. Separate the surveyed thresholds from the courtyard glazing."""
from math import sin,cos,pi
from detail67 import (Plane,box,tile,quad,curtain,panel,paving,rail,blades,racks,
                      leaf_door,shades,WHITE,STONE,STEEL,DARK,GLASS)
from wayfinding67 import logo,text,arrow
from survey_parts52 import hedge

def media(a):
    # Photo 3862. Artwork on the door handbills is too small to transcribe.
    for j,(u,y,w,h,c) in enumerate([(-.453,1.591,.216,.31,'e4dec8'),
                                    (.422,1.712,.286,.203,'794338'),(.422,1.465,.286,.195,'285076')]):
        a(u,y,.986,w+.021,h+.021,.024,'e3dfd6')
        a(u,y,1.002,w,h,.011,c)
        for i in range(3):a(u,y+.067-i*.051,1.009,w*.68,.009,.004,'756451' if not j else WHITE)
    for i,(word,w) in enumerate((('1003',.132),('MEDIA ARTS',.304),('EQUIPMENT CAGE',.434),('媒体艺术设备室',.327))):
        text(a,1.272+w*.5,1.63-i*.066,.983,word,w,.044)
    for j in range(4):
        x=1.318+j*.114
        for k in range(12):
            def p(t):return (x+.041*cos(t*pi/6),1.314+.041*sin(t*pi/6),.982)
            a.line(WHITE,p(k),p(k+1),.003,4)
        a.line(WHITE,p(4),p(10),.004,4)
    for j in range(6):
        u=-1.795+j*1.204
        a(u,1.174,1.008,1.187,.104,.013,'87959a')
        a(u,1.177,1.019,.054,.051,.009,'223555')
        a(u+.54,3.517,1.194,.012,.014,.681,'572626')
    a(3.263,.68,.955,2.851,.541,.032,'acbbb7')
    a(3.263,.954,.966,2.851,.025,.06,'eaddbe')

def lounge(a,name,w):
    # The roofs of the eight existing angled bays are at two different
    # heights. Register the head, returns and upper floor to the same datum.
    short=name in ('15B','15C','15F','15G')
    roof=18.83 if short else 22.73
    sill=5.283
    head=roof-.82
    levels=(sill,9.46,13.88,head) if short else (sill,9.42,13.74,18.031,head)
    span=w-.28
    pitch=span/4
    for j in range(5):
        u=(j-2)*pitch
        a(u,(head+sill)/2,.845,.072,head-sill,.143,'374853')
        a(u,(head+sill)/2,.924,.048,head-sill,.032,'a6afb0')
        if j==4:break
        u+=pitch*.5
        for k,(lo,hi) in enumerate(zip(levels,levels[1:])):
            a(u,(lo+hi)/2,.829,pitch-.057,hi-lo,.055,'658598')
            if k:
                # One narrow floor edge behind the continuous cover caps.
                a(u,lo-.249,.866,pitch-.072,.458,.016,'909fa2')
                a(u,lo-.496,.87,pitch-.072,.036,.025,'535e62')
            a(u,lo+.982,.881,pitch-.069,.034,.027,'9aa6a6')
            for q in (-1,1):a(u+q*pitch*.392,lo+.491,.879,.019,.982,.019,'818c8d')
    foot=4.35
    height=roof-.052-foot
    centre=foot+height/2
    rows=round(height/1.1)
    for q in (-1,1):
        u=q*(w/2+.061)
        a(u,centre,-.868,.46,height,4.176,'99222d')
        a(u,centre,1.246,.487,height,.135,'b12630')
        for j in range(1,rows):
            y=foot+j*height/rows
            a(u+q*.232,y,-.868,.008,.015,4.176,'77232b')
            a(u,y,1.319,.479,.014,.017,'752029')
        for j in range(3):
            a(u+q*.232,centre,.173-j*1.044,.009,height,.014,'6c202b')
        a(u+q*.288,centre,-2.937,.123,height,.186,'30383c')
    for y in levels[1:-1]:
        a(0,y,.887,span,.066,.029,'859598')
        a(0,y-.049,.89,span,.027,.031,'424a4c')
    for lo,hi in ((foot,sill+.026),(head-.026,roof)):
        a(0,(lo+hi)/2,.307,w-.27,hi-lo,2.008,'ab252e')
        for j in range(-1,2):a(j*pitch,(lo+hi)/2,1.321,.018,hi-lo,.014,'77232b')
    # The angled original roof ends up to 160 mm behind the glazing
    # datum. Lap it with a solid cap, then close the soffit all the way
    # back to the stone wall. The underside stays opaque from below.
    a(0,roof-.178,-.998,w+.36,.228,3.888,'595a55')
    a(0,roof+.012,.326,w+.6,.061,2.022,'a3272c')
    for q in (-1,1):
        a(q*(w/2+.061),roof-.007,-1.81,.471,.091,2.277,'9a2630')
    a(0,head-.044,1.071,span-.041,.061,.459,'68272a')
    # The built-in slab already has joints below the 4.30 m plane.
    # Only close its projecting front edge, without drawing a second
    # grid across the downlights or touching the exposed concrete.
    a(0,4.328,.512,w+.56,.062,1.587,'7e2227')
    if name in ('15A','15C','15E','15F','15G'):
        curtain(a,0,-2.729,span-.06,5,[.125,2.967,4.561])
        leaf_door(a,0,-2.54,2.137,2.752,.108)
    # Adjacent wings have their own stepped walls and recessed windows.
    # The lounge plane must stop at the folded returns.

def plaque(a,u,d,cn,en,letter=''):
    a(u,.884,d,.705,1.768,.143,'777974')
    a(u,.946,d+.083,.693,1.624,.04,'b4b6b2')
    a(u,1.801,d,.741,.038,.201,'999c96')
    a(u+.33,.917,d+.111,.021,1.681,.017,'233b61')
    logo(a,u-.214,1.599,d+.114,.153)
    if letter:text(a,u-.074,1.331,d+.114,letter,.241,.24,'1a3860')
    text(a,u-.061,1.097,d+.115,cn,.486,.088,'163560')
    text(a,u+.245,.941,d+.116,en,1.204,.063,'183859',True)

def directory(S,put,flat,data):
    x,z=154,-114
    flat['parcel'][:]=[p for p in flat['parcel'] if (p[0],p[2])!=(216.188,-70.902)]
    flat['fwDirectory'][:]=[p for p in flat['fwDirectory'] if p[0]!=154 or p[2]!=-114]
    s=S();a=Plane(s,x,z,0,1)
    a(0,1.031,0,1.16,2.07,.202,'92958f')
    a(0,1.047,.104,1.147,2.032,.038,'d4d4ce')
    a(.561,.534,.136,.028,1.019,.056,'21466c')
    logo(a,-.411,1.944,.142,.144)
    text(a,-.151,1.937,.14,'DUKE KUNSHAN',.329,.044,'253c61')
    a(0,1.422,.136,1.012,.817,.011,'eae9de')
    def mp(e,n):return (e/850,1.415+n/705,.155)
    for plan in data['plans']:
        for ring in plan['rings']:
            if len(ring)<3:continue
            for p,q in zip(ring,ring[1:]+ring[:1]):
                if p!=q:a.line('828d91',mp(*p),mp(*q),.004,4)
    for _,x0,z0,x1,z1,_ in data['survey37']['segments']:
        a.line('aba89c',mp(x0,-z0),mp(x1,-z1),.002,4)
    a(x/850,1.415-z/705,.164,.074,.081,.01,'24845d')
    for j,(cn,en,direction) in enumerate([('A、B 栋及运动场','A / B    SPORTS FIELD',True),
                     ('E、F 栋及服务楼','E / F    SERVICE BUILDING','left'),('C、D、G、H 栋','C / D / G / H',False)]):
        h=.858-j*.257
        arrow(a,-.402,h,.146,direction,.094)
        text(a,.089,h+.051,.149,cn,.652,.07,'263953')
        text(a,.089,h-.044,.149,en,.654,.041,'263953')
    for side in (-1,1):blades(a,side*.721,0,.294,.537,.33,537+side)
    put('fw67Directory',s,x,z,24)

def portals(S,put,flat,data):
    # Door 47 has a continuous upper curtain wall. A redundant outward
    # reveal in the legacy window bank cuts across the red return.
    flat['fwFineReveal9x11'][:]=[p for p in flat['fwFineReveal9x11']
                                  if not (abs(p[0]-206.268)<.01 and abs(p[2]+71.474)<.01)]
    entrances={34:'H',37:'G',38:'D',39:'C',41:'C',43:'E',44:'F',47:'A',48:'B'}
    for item in data['doors']:
        i=item['no']
        if i not in entrances:continue
        x,_,z=item['localAnchor'];nx,nz=item['normal']
        s=S();a=Plane(s,x,z,nx,nz)
        if i in (34,38,43,47):
            for q in (-1,1):
                hedge(s,a.p(2.016*q,0,2.947)[::2],a.p(6.173*q,0,2.947)[::2],.711,.441,376+i)
                blades(a,4.26*q,2.247,4.567,.884,.635,381+i)
            plaque(a,-2.434 if i==34 else 2.451,3.271,'本科生公寓','UNDERGRADUATE RESIDENCE',entrances[i])
        if i in (43,47):
            curtain(a,0,2.583,6.623,6,[.131,2.891,4.197])
            leaf_door(a,0,2.734,2.246,2.71)
            a(0,.108,3.468,2.359,.031,1.095,'454643')
            for j in range(27):a((j-13)*.082,.127,3.469,.014,.009,1.07,'333634')
        if i in (37,39,44):
            off=1.194 if i!=44 else -.69
            paving(a,off,2.166,8.964 if i==37 else 7.498,2.857,.094,1.311,.542)
            if i!=39:
                for j in range(3):
                    u=(1.721+.899*j)*(1 if i==37 else -1)
                    a(u,.583,.505,.441,.06,.062,'646159')
                    for q in (-1,1):a(u+q*.171,.325,.503,.022,.531,.023,DARK)
        if i==38:
            a.s.disk('f9f3df',*a.p(0,3.364,1.055),.157,.046,n=14)
            for q in (-1,1):a(q*.531,1.672,.591,.255,.336,.019,'e8e3da')
            paving(a,0,3.917,3.611,1.54,.081,.462,.192,True,'816355')
        if i in (41,48):
            for q in (-1,1):
                blades(a,q*4.935,1.136,4.909,.928,.567,3724+i)
        # Retain window reveals anchored to the recessed facade. The east
        # door normals point out from a setback and cannot place upper bays.
        if i in (43,47):
            for key in ('bench','fwSeatEdge','fw43SeatPlinth','parcel','planter','lantern'):
                if key in flat:flat[key][:]=[p for p in flat[key] if not(abs(p[0]-x)<6.61 and z<p[2]<z+8)]
        put('fw67Court'+str(i),s,x,z,38)

def landscape(S,put,flat):
    flat['fwBorder0'][:]=[p for p in flat['fwBorder0']
                           if not (87<p[0]<108 and abs(p[2]+175.02)<.01)]
    s=S();a=Plane(s,10.53,-93.77,0,1)
    paving(a,0,.302,13.603,6.813,.055,1.217,.764,c='a09f9a')
    a(1.472,.096,0,.259,.106,.173,'3a3c38')
    a(3.971,.05,-3.571,3.108,.017,.181,'3d4342')
    for j in range(47):a(2.476+.065*j,.059,-3.571,.025,.014,.166,'8d9291')
    a(0,.056,-3.613,5.117,.013,.074,'868682')
    a=Plane(s,13.61,-85.33,0,-1)
    paving(a,0,3.588,3.32,2.378,.083,.855,.339,True,'b8b7ae')
    put('fw67Lawn',s,10,-95,28)
    for i,(x,z,w,l) in enumerate([(87.26,-101.53,11.84,15.88),(84.7,-180.56,44.6,16.42),(211,-104.521,13.09,12.718)]):
        s=S();a=Plane(s,x,z,0,1)
        if i==1:
            # B07 looks along the X axis. The bands cross the short axis.
            # Lay each cross-band in the slab grid, including its joints.
            a=Plane(s,x,z,1,0)
            pitch=w/11
            for j in range(11):
                d=w*((j+.5)/11-.5)
                width=.904 if j%3 else .688
                paving(a,0,d-width/2,l,pitch-width,.074,1.42,.788,c='cbc9c3')
                centre=d+(pitch-width)/2
                if j%3:
                    paving(a,0,centre,l,width,.074,1.42,.452,c='49494b')
                else:
                    for q in (-1,1):
                        paving(a,0,centre+q*.249,l,.19,.074,1.42,.19,c='515254')
                    paving(a,0,centre,l,.308,.074,1.42,.308,c='cbc9c3')
            # Keep continuous walking space under both cantilevers.
            for q in (-1,1):
                a(q*(l*.5-.16),.081,0,.31,.014,w,'777775')
            put('fw67Stripes1',s,x,z,58)
            continue
        paving(a,0,0,w,l,.063,1.316,.674)
        # B05 / B14: one broad dark strip with a narrow pair beside it.
        for j in range(5):
            d=(j-2)*l/5
            for m,v in ((-.315,.583),(.211,.104),(.492,.117)):
                tile(s,'414346',x,.071,z+d+m,w,v)
        for q in (-1,1):
            a(q*(w/2-.185),.073,0,.37,.011,l,'717273')
            a(q*(w/2+.31),.261,0,.535,.477,l*.521,'959489')
            a(q*(w/2+.31),.508,0,.569,.033,l*.522,STONE)
            for t in range(1,7):
                a(q*(w/2+.31),.508,l*.521*(t/7-.5),.571,.035,.011,'696a67')
        put('fw67Stripes'+str(i),s,x,z,28)
    for i,z in enumerate((-87,-123,-159,-195)):
        s=S();a=Plane(s,148,z,1,0)
        paving(a,0,0,35.991,3.71,.057,1.253,.533)
        for q in (-1,1):a(0,.063,q*1.814,36,.012,.091,'737374')
        put('fw67ResidenceWalk'+str(i),s,148,z,28)
    s=S()
    for x,z,scale,t in [(p[0],p[2],p[3],p[4]) for p in flat['fwCycleRoof']]:
        a=Plane(s,x,z,sin(t),cos(t))
        for j in range(6):
            u=(j-2.5)*scale
            a(u,2.73*scale,0,.979*scale,.019,3.304*scale,'96adac')
    put('fw67GuardCycle',s,218,-147)
    for j in (1,6,11):
        flat['fwScoot0'].append([266.29,.036,-139.29+.963*j,.879,1.64])
    s=S();a=Plane(s,266.425,-132.41,1,0)
    paving(a,0,0,14.549,2.303,.043,1.047,.471)
    blades(a,0,-1.64,14.517,.653,.419,428)
    for j in (1,6,11):
        a(j*.963-6.892,.847,.526,.394,.305,.357,'515456')
    put('fw67ParkingStrip',s,266,-132,28)

def community(S,put):
    s=S();a=Plane(s,69.6,-13.15,0,1)
    for u,w in ((-12.697,5.613),(0,17.017),(12.697,5.61)):
        for h in (5.28,10.042,14.611):shades(a,u,h,1.41,w,5,.426,.612)
    for q in (-1,1):
        a(q*9.766,11.436,.962,.067,13.393,.799,STONE)
        blades(a,q*8.162,3.06,8.303,.635,.452,418+q)
    plaque(a,-6.66,3.743,'社区中心','COMMUNITY CENTER')
    put('fw67WestShade',s,70,-11,38)
    s=S();a=Plane(s,60,-35.768,0,-1)
    for x in (4.264,17.999):
        for h in (4.236,9.26,13.588):a(x,h,1.037,1.155,.559,.176,'797e7d')
    a(-14.22,4.778,1.546,22.824,.092,.028,DARK)
    racks(a,4.874,2.121,6)
    blades(a,-18.938,4.577,19.585,.748,.531,3923)
    paving(a,0,7.433,5.631,8.177,.081,1.472,.73)
    a=Plane(s,96.55,-35.83,0,-1)
    blades(a,0,3.094,10.77,.553,.316,4921)
    for i in range(12):a(0,2.947+i*.11,.778,3.417,.064,.228,DARK)
    for i in range(12):a((i-5.5)*2.105,18.107,.975,2.091,1.176,.142,'a6a9a5')
    plaque(a,-5.24,3.114,'社区中心','COMMUNITY CENTER')
    put('fw67WestBays',s,81,-38,38)
    s=S();a=Plane(s,124.569,-11,0,1)
    for h in (11.077,15.416,19.793):a(0,h,1.132,9.973,.736,.071,'80888a')
    put('fw67LinkMask',s,124,-11,29)
    s=S();a=Plane(s,179.28,-10.52,0,1)
    curtain(a,0,1.217,5.699,6,[.204,3.162,4.971,8.12])
    leaf_door(a,-.885,1.413,1.761,2.852,.177)
    leaf_door(a,.885,1.413,1.761,2.852,.177)
    a(0,3.267,1.413,5.672,.124,.184,STEEL)
    a(0,4.881,1.483,5.717,.237,1.32,'535759')
    put('fw67EastThreshold',s,179,-9,38)
    s=S();a=Plane(s,183,-45.762,0,-1)
    # Use the actual northern return as the datum, not the lane centre.
    curtain(a,0,.914,30,22,[.21,3.853,5.102,8.441,9.962,13.313,14.911,18.286])
    for h in (4.615,9.242,14.16):
        panel(a,0,h,1.062,30,1.148,18,1,'777978')
        a(0,h+1.246,1.131,30,.047,.067,STEEL)
    a(0,3.884,1.088,30,.32,1.631,STONE)
    a(0,3.695,1.08,30,.051,1.619,DARK)
    blades(a,0,2.61,29,.919,.699,4127)
    put('fw67EastNorth',s,a.x,a.z,38)
    for i in range(6):
        x=57+i*22.68
        s=S();a=Plane(s,x,-51.35,0,1)
        # D08: one pavement surface for the entire residence-side walk.
        # The paver joints continue inside the flush inspection covers.
        paving(a,0,0,22.679,3.2,.074,1.461,.642,c='9f9f9d')
        for q in (-1,1):
            a(0,.058,q*1.633,22.678,.032,.065,'777974')
        if i in (1,3):
            from survey_parts52 import tone
            for q in (-1,1):
                a(q*.397,.075,.458,.018,.009,.813,'595b59')
                a(0,.075,.458+q*.397,.783,.009,.018,'595b59')
                for sign in (-1,1):
                    def pt(u,v):return a.p(q*u,.081,.458+sign*v)
                    s.facet([pt(.387,.387),pt(.387,.238),pt(.238,.387)],
                        [tone('797b78',1.)]*3,[(0,1,2),(2,1,0)])
                    s.disk(DARK,*a.p(q*.347,.083,.458+sign*.347),.014,.005,n=8)
        if i==1:paving(a,0,6.039,2.19,8.89,.074,c='9f9f9d')
        put('fw67NorthWalk'+str(i),s,x,-51,28)
    s=S();a=Plane(s,99.7,-64.7,0,1)
    blades(a,0,1.802,11.938,.89,.692,4937)
    for j in range(78):
        u=5.78*sin(2.86*j)
        d=1.827+.336*cos(j)
        h=1.259+.416*sin(.834*j)
        a.line('838344',(u,.069,d),(u+.105,h,d+.212),.008,4)
        a.line('c8af79',(u+.105,h,d+.212),(u+.258,h+.221,d+.334),.027,5)
    put('fw67Plumes',s,100,-63,28)

def install(S,put,flat,data):
    directory(S,put,flat,data)
    portals(S,put,flat,data)
    landscape(S,put,flat)
    community(S,put)
    # B13: inset the vision glass behind the existing fw55EastLink
    # aluminium caps. Its stone piers, deck and soffit stay opaque.
    s=S()
    a=Plane(s,-175.42,-117.46,-1,0)
    for j in range(12):
        u=(j-5.5)*1.376
        for lo,hi in ((4.742,6.919),(6.967,7.971)):
            a(u,(lo+hi)/2,1.928,1.334,hi-lo,.041,'536f80')
    put('fw67LinkVision',s,-175.42,-117.46,38)
