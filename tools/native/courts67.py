"""Volume 2. Separate the surveyed thresholds from the courtyard glazing."""
from math import sin,cos,pi
from detail67 import (Plane,box,tile,quad,curtain,panel,paving,rail,blades,racks,
                      leaf_door,shades,WHITE,STONE,STEEL,DARK,GLASS)
from wayfinding67 import logo,text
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
        a(u,centre,-.868,.46,height,4.176,'c31830')
        a(u,centre,1.246,.487,height,.135,'de1a32')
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
        a(0,(lo+hi)/2,.307,w-.27,hi-lo,2.008,'d51b30')
        for j in range(-1,2):a(j*pitch,(lo+hi)/2,1.321,.018,hi-lo,.014,'77232b')
    # O24–25. A folded centre seam and a narrow shadow along the
    # recessed lights. The lower edge aligns with the real glass sill.
    for q in (-1,1):
        a(q*(w/2-.179),centre,1.263,.045,height,.119,'6b1424')
        a(q*(w/2+.293),centre,1.311,.021,height,.041,'ee3942')
    for y in (sill+.021,head-.022):
        a(0,y,1.239,span-.062,.059,.195,'72111f')
    # The angled original roof ends up to 160 mm behind the glazing
    # datum. Lap it with a solid cap, then close the soffit all the way
    # back to the stone wall. The underside stays opaque from below.
    a(0,roof-.178,-.998,w+.36,.228,3.888,'595a55')
    a(0,roof+.012,.326,w+.6,.061,2.022,'a3272c')
    for q in (-1,1):
        a(q*(w/2+.061),roof-.007,-1.81,.471,.091,2.277,'9a2630')
    a(0,head-.044,1.071,span-.041,.061,.459,'68272a')
    # 3818, 3826 and 3903. The face returns in the same red paint
    # under the whole projection, including over the recessed doors.
    # End the soffit behind the curtain and lap the side folds.
    a(0,4.304,-.878,w+.559,.149,4.362,'842329')
    for i in range(4):
        u=(i-1.5)*(w+.5)*.25
        for j in range(3):
            a(u,4.215,.591-j*1.438,(w+.5)*.25-.013,.038,1.424,
              ('94212a','95212b','99232b')[(i+j)%3])
    for u in (-1.914,0,1.914):
        a.s.disk('5f2829',*a.p(u,4.191,-1.604),.097,.016,n=18)
        a.s.disk('ede3ce',*a.p(u,4.18,-1.604),.075,.014,n=16)
    if name in ('15A','15C','15E','15F','15G'):
        curtain(a,0,-2.729,span-.06,5,[.125,2.967,4.561])
        a(0,3.622,-2.654,2.33,1.291,.046,'617988')
        from panels52 import glass
        glass(a,'dorm',2.128,.107,2.682,3.027,-2.584)
        a(0,.087,-1.961,2.314,.041,1.027,'383a37')
        for i in range(11):a(0,.111,-2.401+.088*i,2.27,.009,.027,'525551')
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

# 3826. Only the south-facing projection of door 47. Do not replicate
# this on the existing angled lounges or the other red-framed entrances.
FOOT_SPAN=2.91
FOOT_OUT=3.89
def portal_feet(mask,x,z,doors):
    door=next(d for d in doors if d['id']=='door:undergraduate-student-residence-courtyard-i-south-1h6ymxn')
    sill=door['sill']
    mask[(abs(abs(x-sill['east'])-FOOT_SPAN)<.464)&(abs(z+sill['north']-FOOT_OUT)<.514)]=0

def court_a(a):
    from random import Random
    rnd=Random(3826)
    # Recessed seam, folded lower return, continuous side cheeks.
    a(0,4.474,3.447,6.676,.467,2.329,'982332')
    a(0,4.242,3.446,6.639,.038,2.319,'73232c')
    for i in range(-4,5):
        a(i*.721,4.218,3.444,.013,.012,2.324,'48272a')
    for j in (-1,0,1):
        a(j*1.673,4.467,4.618,.014,.452,.014,'672129')
    for q in (-1,1):
        u=q*FOOT_SPAN
        a(u,.087,FOOT_OUT,1.081,.066,1.08,'4d4a43')
        for _ in range(83):
            t=rnd.uniform(-.495,.495)
            d=rnd.uniform(-.48,.49)
            if d*d+t*t<.071:continue
            a.s.blob(rnd.choice(('67645e','4b4743','837970','5b544c')),
                     a.p(u+t,.122,FOOT_OUT+d),(.039,.021,.032),5,3,rnd.random()*6.)
        for y,r,h,c in ((.146,.269,.052,'514c44'),(.198,.238,.052,'9c9384')):
            a.s.disk(c,*a.p(u,y,FOOT_OUT),r,h,n=18)
        for t in (-1,1):
            # Back joint stops outside the door mullion plane at d=2.583.
            head=(u+q*(.194 if t>0 else -.671),4.227,FOOT_OUT-.31+t*.78)
            a.line('aa9f8c',(u,.2,FOOT_OUT+t*.054),head,.148,16)
            a.s.disk('73695c',*a.p(*head),.183,.058,n=16)
        for j in range(8):
            a.s.bloom(*a.p(q*(3.68+.29*j),.535+.041*cos(j),3.236),.055,'d9b945')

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
        if i==47:court_a(a)
        if i in (34,38):
            from stairwell69 import plate
            plate(a,i)
        if i in (43,47):
            for q in (-1,1):
                hedge(s,a.p(2.016*q,0,2.947)[::2],a.p(6.173*q,0,2.947)[::2],.711,.441,376+i)
                blades(a,4.26*q,2.247,4.567,.884,.635,381+i)
            plaque(a,2.451,3.271,'本科生公寓','UNDERGRADUATE RESIDENCE',entrances[i])
        if i in (43,47):
            # The outer jambs return all the way to the actual wall.
            # At the centre there is only one pair of doors.
            for q in (-1,1):
                curtain(a,q*2.224,2.583,2.187,2,[.131,2.891,4.145])
                curtain(Plane(s,*a.p(q*3.311,0,1.287)[::2],q,0),0,.001,2.611,2,[.092,2.939,4.151])
                a(q*3.293,2.124,2.56,.094,4.083,.139,'565d59')
            curtain(a,0,2.583,2.258,2,[2.807,4.131])
            a(0,.052,1.379,6.678,.104,3.066,'7e7c77')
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
    s=S()
    for x,z,scale,t in [(p[0],p[2],p[3],p[4]) for p in flat['fwCycleRoof']]:
        a=Plane(s,x,z,sin(t),cos(t))
        for j in range(6):
            u=(j-2.5)*scale
            a(u,2.73*scale,0,.979*scale,.019,3.304*scale,'96adac')
    put('fw67GuardCycle',s,218,-147)

def install(S,put,flat,data):
    import crossing69
    crossing69.directories(S,put,flat,data)
    portals(S,put,flat,data)
    landscape(S,put,flat)
    import northwalk69
    northwalk69.east(S,put)
    northwalk69.plumes(S,put)
    northwalk69.walk(S,put,flat)
    northwalk69.rows(flat)
    northwalk69.dorm(S,put)
    northwalk69.evergreen(S,put)
    crossing69.walk(S,put,flat)
    crossing69.growth(S,put,flat)
    from colleges69 import undercroft,stair_end
    stair_end(S,put,flat)
    undercroft(S,put)
    import trackside69
    trackside69.wings(S,put,flat)
    import dwing69
    dwing69.build(S,put,flat)
    import dcourt69
    dcourt69.build(S,put,flat)
    import courtyard69
    courtyard69.path(S,put)
    courtyard69.borders(S,put,flat)
    import trackgarden69
    trackgarden69.install(S,put,flat)
    # B13: inset the vision glass behind the existing fw55EastLink
    # aluminium caps. Its stone piers, deck and soffit stay opaque.
    s=S()
    a=Plane(s,-175.42,-117.46,-1,0)
    for j in range(12):
        u=(j-5.5)*1.376
        for lo,hi in ((4.742,6.919),(6.967,7.971)):
            a(u,(lo+hi)/2,1.928,1.334,hi-lo,.041,'536f80')
    put('fw67LinkVision',s,-175.42,-117.46,38)
