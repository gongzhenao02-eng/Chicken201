"""V49 photographed west courts. Geometry in metres, +X east / +Z south.
Axes come from the surveyed footprints. Secondary lights are not room links.
"""
from survey_parts52 import SAND, REVEAL, SHADOW, RAIL, COPING, joints, stairs
import math
from fieldwork import box,quad,tile
from fronts51 import front
from conference48 import Plane,head,curtain,STONE,IVORY,EDGE,DARK,ALU,BRONZE,GASKET,LAMPS
import site50
from west_axes import AB_Z,WEST_Z,LANDINGS,DOCK_Z

FRAME='565957'
SMOKE='527080'
WARM='d2a876'
AB_X=LANDINGS[5][0]
WEST_X=LANDINGS[1][0]
SIDE_Z=49.1


def frame(a,u,d,w,h,bottom=.12,t=.58):
    head(a,u,bottom,d,w,h-bottom,1.45,t,IVORY)
    a(u,h+.018,d+.012,w,.033,.057,DARK)
    for q in (-1,1):
        a(u+q*(w*.5-.04),.5*(bottom+h),d-.31,.054,h-bottom,.57,BRONZE)

def wall(a,u,w,d,height=4.76,count=5):
    curtain(a,u,d,w,count,[.17,3.42,height],FRAME)
    a(u,.154,d+.065,w,.307,.243,REVEAL)
    a(u,height-.059,d+.105,w,.134,.343,EDGE)

def bays(a,centre,width,count,lo,hi,storeys,depth=.47,reach=1.075,pair=False):
    # Projecting stone cheeks remain continuous through the intermediate
    # floors. Small return plates hold the window a full reveal behind them.
    step=width/count
    hh=(hi-lo)/storeys
    for i in range(count):
        m=centre+(i+.5-count/2)*step
        clear=step-.48
        a(m,(hi+lo)*.5,depth-.139,step,hi-lo,.138,GASKET)
        for j in range(storeys):
            base=lo+hh*j
            lift=.37 if j else .165
            hhg=hh-lift-.27
            a(m,base+lift+.5*hhg,depth,clear,hhg,.096,SMOKE)
            a(m,base+hh-.29,depth+.082,clear,.043,.113,FRAME)
            a(m,base+lift+.5*hhg,depth+.09,.048,hhg,.158,ALU)
            a(m,base+lift+.5*hhg,depth+.182,.018,hhg,.037,EDGE)
            a(m,base+lift,depth+.198,clear,.081,.472,DARK)
            if pair:
                joints(a,m,base,depth+.36,.954,hh,.463,SAND,4)
                for sign in (-1,1):
                    a(m+sign*.573,base+lift+.5*hhg,depth+.11,.064,hhg,.246,EDGE)
            if not pair and j>0:
                a(m,base+.256,depth+.12,clear,.071,.154,EDGE)
    for i in range(count+1):
        m=centre+(i-.5*count)*step
        joints(a,m,lo-.013,depth+reach,.49,hi-lo+.021,reach+.47,IVORY,storeys*4)
        a(m-.246,(lo+hi)*.5,depth+.23,.036,hi-lo,.56,FRAME)
        a(m+.235,(lo+hi)*.5,depth+reach+.014,.017,hi-lo,.031,EDGE)
    for i in range(storeys+1):
        a(centre,lo+hh*i,depth+reach*.48,width+.39,.36 if i else .265,reach+.064,IVORY)
        a(centre,lo+hh*i-.154,depth+reach*.48,width,.036,reach*.92,FRAME)
    a(centre,hi+.221,depth+.032,width+.62,.154,2.28,STONE)


def academic(S,put):
    # IMG_5028–5032 and 028. The four doors are offset to the left of the
    # glass wall, separated from the projecting upper office by a stone belt.
    s=S()
    a=Plane(s,AB_X,AB_Z,-1,0)
    for q in (-1,1):
        a(q*9.22,2.811,-2.589,.83,5.622,6.81,SAND)
    frame(a,3.67,1.79,17.86,13.428,.55,1.056)
    curtain(a,3.67,.898,17.874,13,[4.311,6.348,10.728,13.475],ALU)
    # 028, 5028. Thin fixed lights to the right, uninterrupted up to
    # the frame. End the small lintel on the inner edge of the jamb.
    start,end=3.427,12.598
    a((start+end)/2,2.418,.784,end-start,3.787,.108,'343d42')
    pitch=(end-start)/7
    for i in range(7):
        u=start+i*pitch
        a(u+pitch/2,2.417,.896,pitch-.028,3.767,.063,'526c7c')
        a(u,2.417,.929,.032,3.787,.081,'374344')
    a((start+end)/2,.569,.96,end-start,.088,.084,'888a85')
    for i in range(6):
        a(-4.831+i*1.476,4.221,1.097,1.464,.469,1.069,IVORY)
    a(-1.141,4.196,.962,8.856,.454,.721,'a8a9a3')
    a(-1.141,3.972,1.085,8.831,.048,1.111,DARK)
    a(-1.141,4.012,1.644,8.828,.034,.018,'666966')
    for j in range(7):
        a(-5.167+.113*j,2.246,.693,.046,3.395,.544,'523f34')
    for side in (-5.242,12.558):
        a(side,8.947,1.33,.046,8.79,.831,'898884')
        for k in range(1,9):
            a(side+.021,4.435+.975*k,1.323,.026,.016,.834,'595b57')
    a(-.98,2.14,.07,8.983,4.201,.088,SHADOW)
    front(a,'academic')
    for u in (-4.555,2.902):
        a(u,2.232,.341,.56 if u<0 else .389,3.437,.124,FRAME)
        a(u,2.213,.423,.469 if u<0 else .35,3.35,.066,SAND)
    for u in (-5.,3.264):
        a(u,2.244,1.032,.326,3.521,1.46,IVORY)
        a(u,1.808,1.787,.172,.258,.026,BRONZE)
    for i in range(6):a(-4.69+i*1.449,3.934,1.381,.174,.04,.079,LAMPS)
    # Set-back upper storey and corner stairwell on the left.
    joints(a,3.67,14.42,.676,19.925,1.076,1.341,SAND,2,13)
    curtain(a,3.67,.462,19.926,14,[15.486,18.969],DARK)
    joints(a,3.67,18.969,1.086,20.081,1.104,1.616,IVORY,2,14)
    joints(a,-8.96,.0,1.688,5.41,19.874,1.75,SAND,22,4)
    curtain(a,-13.03,.711,2.845,2,[.145,4.213,8.44,12.761,16.339,19.578])
    joints(a,-16.94,0,1.718,4.88,19.843,1.851,SAND,22,4)
    a(-8.58,20.064,.63,22.18,.522,2.699,IVORY)
    put('fw49WestLobby',s,AB_X,AB_Z,38)
    # 5036 and 5040. Two thin water troughs run up to a separate stair.
    s=S()
    a=Plane(s,AB_X,0,-1,0)
    site50.gallery(a)
    # Recessed balcony. Transparent faces share the runtime guard material.
    glass=S()
    for j in (1,2):
        floor=.43+j*(19.675-.43)/3
        for q in (-1,1):
            quad(glass,'92afbc',[a.p(site50.SIDE+q*dx,floor+h,1.501)
                  for dx,h in ((.007,.226),(1.62,.226),(1.62,1.203),(.007,1.203))],both=True)
    put('fw67GuardAB',glass,AB_X,site50.SIDE,28)
    for side in (35.,70.86):
        a(side,2.648,-2.229,.31,5.32,8.318,SAND)
    put('fw49WestFrames',s,-111,52,38)
    # Ribbed return of the tall stone volume and metal eaves in the
    # north-west corner visible from the approach in 025.
    s=S()
    a=Plane(s,AB_X,0,-1,0)
    bays(a,-12.14,29.231,7,5.626,19.583,3,.597,.957)
    wall(a,-1.847,8.365,.361,5.55,6)
    a(-1.788,5.42,-1.808,8.634,.347,8.11,REVEAL)
    b=Plane(s,-119.85,-15.683,-1,0)
    joints(b,-8.55,0,.421,2.06,5.451,.702,SAND,6,2)
    wall(b,0,15.08,.216,5.245,9)
    joints(b,8.593,0,.542,2.118,5.454,.832,SAND,6,2)
    for j in range(16):b((j-7.5)*1.148,5.54,-3.624,.112,.141,9.946,EDGE)
    c=Plane(s,-114.38,-6.066,0,1)
    joints(c,0,.02,.522,11.015,5.466,.64,STONE,6,7)
    a=Plane(s,-135.19,-24.222,0,1)
    wall(a,0,37.94,.186,5.389,23)
    for j in range(10):
        a(-18.34+4.103*j,2.623,.415,.397,5.246,.819,IVORY)
    joints(a,0,5.249,.514,38.151,.554,1.87,SAND,1,24)
    # The two existing window ribbons are between y=5.40 and 16.70.
    # Keep the podium's one-metre setback and existing sill levels.
    b=Plane(s,-140.981,-25.248,0,1)
    for j in range(2):
        h=5.4+5.65*j
        joints(b,0,h,.308,26.814,1.426,.357,SAND,3,19)
        curtain(b,0,.137,26.794,18,[h+1.409,h+4.26,h+5.053],FRAME)
        b(0,h+1.403,.31,26.816,.102,.541,COPING)
        b(0,h+1.324,.349,26.826,.033,.126,FRAME)
        b(0,h+5.119,.321,26.816,.161,.599,'958e80')
        joints(b,0,h+5.172,.355,26.825,.473,.403,SAND,1,19)
        for i in range(18):
            d=(i-8.5)*26.794/18
            b(d,h+4.297,.229,1.479,.058,.08,ALU)
            if i%4==1:
                b(d,h+4.979,.303,1.419,.044,.332,DARK)
                b(d,h+4.385,.363,1.392,.041,.071,EDGE)
    b(0,16.681,.257,26.952,.128,.872,IVORY)
    put('fw49NorthCourt',s,-126,-12,38)
    s=S()
    a=Plane(s,-169.97,-38.923,-1,0)
    # 5046–5048. Deep west window, stone returns and matching glazed side.
    frame(a,0,2.144,20.814,11.205,.144,1.222)
    curtain(a,0,.701,20.768,10,[.123,4.626,8.355,11.207],ALU)
    a(0,11.92,-7.593,23.16,.717,20.953,IVORY)
    for side in (-1,1):
        b=Plane(s,-161.383,-38.919+side*11.295,0,side)
        curtain(b,0,.241,16.889,10,[.15,4.642,8.386,11.756],ALU)
        b(0,11.94,.392,17.25,.661,.904,IVORY)
        b(0,.265,.418,17.31,.379,.979,REVEAL)
        b(8.21,5.909,.387,.276,11.86,.484,IVORY)
    w=Plane(s,-153.57,-61.751,-1,0)
    wall(w,0,15.753,.232,5.33,10)
    frame(w,0,.939,14.84,5.01,.1,.473)
    n=Plane(s,-115,-69.433,0,-1)
    wall(n,0,77.913,.151,5.054,39)
    for i in range(16):n(-38.38+5.128*i,2.55,.392,.523,5.121,.831,STONE)
    joints(n,0,5.001,.741,78.183,.468,1.629,IVORY,1,48)
    put('fw49LibraryBay',s,-146,-49,38)

def academic_ground(S,put,flat):
    s=S()
    a=Plane(s,AB_X,0,-1,0)
    stairs(a,AB_Z+3.541,17.181,.129,4,2.414,.422,[AB_Z-4.64,AB_Z+3.18,AB_Z+11.61])
    # Linear steel grilles in front of the door, brass paving ribbons.
    a(AB_Z,.523,1.244,4.974,.013,1.319,SHADOW)
    for i in range(13):a(AB_Z,.534,.639+i*.099,4.97,.012,.014,FRAME)
    for j in range(12):
        a(AB_Z+3.541,.52,.212+.199*j,17.16,.012,.012,'999691')
    for j in range(14):a(AB_Z-4.70+1.268*j,.519,1.237,.014,.01,2.302,'857f77')
    stairs(a,SIDE_Z,3.254,.13,4,2.935,.391,[SIDE_Z-1.357,SIDE_Z+1.357])
    for start,end in site50.TROUGH:
        width=end-start
        mid=(start+end)*.5
        a(mid,.205,3.471,width,.405,2.68,FRAME)
        # Thin exposed steel, shallow sloping stone at the glazed side.
        a(mid,.234,4.735,width,.435,.084,'44494a')
        quad(s,'bebfba',[a.p(u,y,d) for u,y,d in (
            (start,.545,2.259),(end,.545,2.259),(end,.455,2.578),(start,.455,2.578))],both=True)
        for sign in (-1,1):
            z=mid+sign*(.5*width-.057)
            a(z,.237,3.551,.114,.464,2.499,'777978')
            a(z,.479,3.551,.118,.02,2.499,'979b97')
        z=end+.093 if end<SIDE_Z else start-.093
        for j in range(4):
            h=.53-.13*j
            a(z,h/2,2.947+.391*j,.176,h,.388,'99968d')
            a(z,h+.003,2.947+.391*j,.182,.026,.389,'c0bfb9')
    a(SIDE_Z,.267,.492,3.21,.526,.963,COPING)
    a(AB_Z+12.397,.249,1.543,.34,.498,3.054,STONE)
    # 5028. Keep the access ramp on the left of the stair. The stone
    # frame occupies the inner 1.69 m. Continue the landing past the jamb.
    lo=AB_Z-5.049
    hi=lo-6.709
    a(lo+.876,.255,2.788,1.754,.51,2.002,STONE)
    quad(s,SAND,[a.p(v,y,d)for v,y,d in [(lo,.519,1.805),(lo,.519,3.841),(hi,.046,3.841),(hi,.046,1.805)]],1.,True)
    for d in (1.805,3.841):
        quad(s,COPING,[a.p(v,y,d)for v,y in [(lo,.519),(lo,.012),(hi,.012),(hi,.046)]],.84,True)
        a.line(EDGE,(lo,.514,d),(hi,.044,d),.058)
        a.line(RAIL,(lo,1.354,d),(hi,.884,d),.028)
        for k in range(4):
            y=.516-k*.157
            u=lo+(hi-lo)*k/3
            a.line(RAIL,(u,y,d),(u,y+.837,d),.026)
    put('fw49AbSteps',s,-112,36,24)
    # Reflections in narrow still water are rendered separately from stone.
    s=S()
    for z1,z2 in [(34.759,47.296),(50.89,68.809)]:
        tile(s,'3c5861',AB_X-3.512,.468,(z1+z2)/2,2.316,z2-z1)
    put('fw49BlackWater',s,-113,51,49)
    s=S()
    # A line of exposed tree squares, cut around actual canopy coordinates.
    trunks=[(x,z)for key,rows in flat.items() if key.startswith('canopy') for x,y,z,*_ in rows
            if -148<x<-115.32 and -17<z<71]
    for i,(x,z) in enumerate(trunks):
        if -118.95<x<-114 and 34.5<z<69.02:continue
        if any(math.hypot(x-X,z-Z)<1.67 for X,Z in trunks[:i]):continue
        if min(math.hypot(x+116.10,z-zz) for zz in (15.7,27.72))<1.52:continue
        for sig in (-1,1):
            box(s,COPING,x+.773*sig,.054,z,.079,.048,1.63)
            box(s,COPING,x,.054,z+.773*sig,1.48,.048,.079)
        tile(s,'5c603e',x,.055,z,1.471,1.471)
        for j in range(5):
            for sig in (-1,1):
                tile(s,'474838',x+.229*sig+.098*j*sig,.059,z,.036,1.431)
    # 5046–48. The glass guard is attached to the elevated library
    # return. The bridge continues, free of rails, to the foot of 5047.
    for i in range(8):
        x=-170.93+i*1.766
        box(s,'424e51',x,.995,-26.742,.058,1.045,.071)
        if i:
            box(s,'51585b',x-.883,1.505,-26.742,1.773,.039,.041)
            box(s,'717573',x-.883,.551,-26.742,1.766,.022,.025)
        for h in (.613,1.348):box(s,'848a89',x,h,-26.7,.105,.036,.043)
    box(s,'bab9b1',-164.753,.216,-27.035,12.414,.459,1.105)
    box(s,'c6c6be',-164.753,.467,-27.027,12.449,.047,1.114)
    put('fw49AbWells',s,-139,12,24)

def west_arrival(S,put):
    # The wing runs diagonally along the arrival drive. Its stone courses
    # face the road, to the west of the water court, not the lake.
    s=S()
    a=Plane(s,WEST_X,WEST_Z,-1,1/6)
    # 4123, 4127. One continuous two-storey opening with the entrance
    # tucked into its lower right. The projecting lintel ends at the
    # intermediate pier, leaving the full-height glazed corner exposed.
    # The right jamb stops on the projecting canopy. Only the left
    # cheek runs uninterrupted to grade (4127).
    from west69 import portal
    portal(a)
    joints(a,-3.849,.012,2.37,1.659,3.606,2.28,IVORY,2,1)
    a(-3.865,1.931,2.388,.622,.419,.032,'473a30')
    for u in (-4.234,-3.524):
        a(u,3.413,2.396,.617,.177,.043,'212623')
        for j in range(6):a(u,3.342+.027*j,2.427,.61,.009,.026,'4c5351')
    a(-3.74,3.218,2.491,.073,.144,.272,'dbdcd9')
    s.disk('dedfda',*a.p(-3.74,3.121,2.599),.102,.099,n=14)
    s.blob('1f2323',a.p(-3.74,3.055,2.599),(.089,.085,.089),9,5)
    a(-3.063,1.793,1.461,.072,3.453,1.609,FRAME)
    a(0,1.906,.272,6.131,3.769,.134,GASKET)
    front(a,'west')
    joints(a,1.012,3.633,2.506,11.394,.816,2.222,IVORY,1,9)
    a(1.024,3.616,1.434,11.351,.049,2.084,'6a6861')
    for j in range(9):
        for h in (0,1):
            a(-4.073+j*1.269,3.568,.903+1.053*h,1.257,.055,1.043,'d5d4cc')
    # Enclose the strip above the transom. The mat belongs to the dry
    # stone course below, separate from the reflective metal frame.
    a(0,3.183,.749,6.063,.682,.057,'35444f')
    a(0,3.512,.779,6.067,.039,.048,'1d262a')
    for j in range(8):a(-3.014+.861*j,3.187,.792,.034,.679,.034,'263134')
    for side in (-1,1):a(3.012*side,1.442,.789,.043,2.887,.046,'d8d8d1')
    # One black and white cone appears against the plaque return.
    a(-3.194,.108,2.627,.261,.076,.265,'292929')
    for i in range(6):
        s.disk('383635' if i%2==0 else 'dddcd7',*a.p(-3.194,.178+i*.081,2.627),
               .114-i*.015,.09,.1-i*.015,n=12)
    # Low directory beside the right jamb.
    # Dark blue enamel, thin turned white edge. Avoid the vision
    # glass profile used for the neighbouring curtain.
    for u in (3.374,3.91):a(u,.532,1.319,.031,1.068,.037,ALU)
    a(3.642,1.106,1.316,.633,.424,.053,IVORY)
    from water_detail80 import west_glass
    west_glass(a)
    from water_detail80 import west_soffit
    west_soffit(a)
    put('fw48West',s,WEST_X,WEST_Z,38)
    # Paired slit windows, limestone mullions and three long horizontal
    # string courses are visible in 4134, 4139, 4140.
    for i,(start,stop,n) in enumerate([(-18.45,-9.02,2),(6.762,37.48,7),(37.48,65.68,6),(65.68,82.867,4)]):
        s=S();a=Plane(s,WEST_X,WEST_Z,-1,1/6)
        mid=(start+stop)/2
        from lakeside67 import west_bay
        for j in range(n):
            pitch=(stop-start)/n
            west_bay(a,start+(j+.5)*pitch,pitch,j,i)
        x,_,z=a.p(mid,0,0)
        if i==3:
            from exterior87.returns import step
            step(s)
        put('fw49WestWing'+str(i),s,x,z,38)
    s=S()
    a=Plane(s,-295.769,-26.682,0,1)
    for j in range(10):
        west_bay(a,(j-4.5)*4.1977,4.1977,j,-1)
    # Exposed corner of the four-level return, 4134.
    joints(a,-21.097,.054,1.448,.442,13.296,1.388,'e2e2da',9)
    b=Plane(s,-317.418,-34.117,-1,.035)
    bays(b,0,14.384,3,.33,13.221,3,.608,1.184,True)
    for u in (-7.281,7.281):
        joints(b,u,.09,1.732,.692,13.38,1.931,SAND,14)
    b=Plane(s,-312.43,-45.448,-1,0)
    curtain(b,0,.476,9.697,5,[.29,4.502,8.936,13.126])
    frame(b,0,1.396,9.394,12.948,.158,.642)
    put('fw49Turn',s,-301,-35,38)
    # The small plate at the west jamb is the one visible in the photographs.
    # Leave the path between the circular island and the west door clear.

def northern(S,put):
    # 4145–4147, 5070–5073. The service lane, narrow colonnade, and
    # fully glazed hall on the right of the east portal are separate forms.
    s=S()
    a=Plane(s,-289.57,-50.514,-.01136,-1)
    for j in range(10):
        u=(j-4.5)*4.531
        if j==5:
            a(u,2.174,.169,4.501,4.288,.196,REVEAL)
            for i in range(31):
                a(u,.082+.125*i,.348,4.19,.133,.054,'b0aca1')
                a(u,.091+.125*i,.386,4.19,.019,.018,'777672')
            a(u,4.074,.454,4.386,.226,.409,EDGE)
            for side in (-1,1):
                a(u+side*2.071,2.048,.484,.123,4.093,.211,FRAME)
                a(u+side*1.861,.502,.638,.077,1.,.122,ALU)
            a(u,.051,.459,4.121,.094,.228,DARK)
            # 4145. Pale spandrel panels flank the narrow central stair
            # light over the roller, with a single projecting awning lite.
            for side in (-1,1):
                joints(a,u+side*1.637,4.959,.759,1.762,5.758,.738,'c6c9c6',5,2)
            curtain(a,u,.541,1.511,1,[4.96,6.057,7.178,8.348,9.563,10.709],ALU)
            a(u,7.152,.881,1.482,.047,.627,FRAME)
            a(u,10.778,.991,5.13,.171,1.111,IVORY)
        else:
            wall(a,u,4.231,.273,4.643,3)
    for j in range(11):
        u=(j-5)*4.531
        joints(a,u,0,.831,.597,4.801,.916,SAND,6)
        a(u,4.657,.987,.647,.223,.332,REVEAL)
    a(0,4.804,.542,45.895,.216,1.361,'d4d1c3')
    for i in range(23):
        a(2.021*(i-11),4.687,.802,.236,.011,.107,LAMPS)
    b=Plane(s,-259.85,-52.866,-.042,-1)
    frame(b,0,1.223,11.21,12.693,.15,.774)
    curtain(b,0,.356,11.18,6,[.125,4.58,8.818,12.668])
    put('fw49Canal',s,-285,-52,38)
    s=S()
    # The long conference room looks down the north pool. Its top floor
    # steps back. There are no ground-floor openings across the pond.
    # Use the door tangent itself. The old end pier overlapped the
    # northern leaf by more than one metre at eye height (4042, 4043).
    b=Plane(s,*LANDINGS[4],1,-.222)
    start,end=4.214,38.426
    middle=(start+end)*.5
    span=end-start
    b(middle,.191,.421,span,.371,.528,'4e5251')
    b(middle,.373,.469,span,.14,.743,'909390')
    curtain(b,middle,.247,span,21,[.419,3.643,4.337],'959d9e')
    curtain(b,middle,.764,span,21,[4.674,8.916,12.789,15.416],'b6bbba')
    b(middle,4.516,.705,span,.389,1.023,'bbb9b4')
    b(middle,4.291,.694,span,.069,1.037,'565958')
    for j in range(22):
        u=start+j*span/21
        b(u,10.074,.907,.042,10.829,.148,'bac2c2')
        if j%2==0:
            # Centre the two end fins on the glazing, never over the
            # jamb. Their full width stays inside the reveal, too.
            fin=min(end-.061,max(start+.061,u))
            b(fin,2.324,.647,.117,4.033,.714,'80898a')
    for j in range(23):
        b(start+(j+.5)*span/23,4.523,1.215,span/23-.013,.377,.048,'bcbab5')
    for u in (start+.369,end-.369):
        joints(b,u,.013,1.161,.737,15.533,3.04,SAND,17)
    # Narrow shadow line wraps past the last glass panel.
    b(middle,15.53,-1.473,span,.254,5.717,'c5c4bd')
    b(middle,15.378,.793,span,.065,1.091,'4c504f')
    b(middle,16.024,-1.436,span,.513,4.312,STONE)
    # Recessed upstand over the hotel portal with a dark vertical slot.
    joints(b,start+.87,15.557,.24,1.69,1.083,2.991,'c2bdb2',2,2)
    b(start+.149,16.099,.253,.196,.997,.068,'3e454b')
    put('fw49NorthGlass',s,-251,-34,38)
    s=S()
    from trellis69 import posts
    posts(s)
    put('fw49NorthWalk',s,-297,-58.82,24)

def landscape(flat):
    from clearance67 import discard_sites
    discard_sites(flat,lambda x,z: (-248<x<-237 and -20.75<z<-10.51)
                  or (-121<x<-114 and abs(z-AB_Z)<3.532)
                  or (-111.5<x<-109 and -24<z<72)
                  or (-280<x<-269 and abs(z-WEST_Z)<6.284))
    for key,items in flat.items():
        if key=='planter':
            items[:]=[p for p in items if not (-248<p[0]<-236 and -21<p[2]<-10)]
        # Former approach strips produced broken black edges when viewed
        # nearly edge-on over the new jointed plaza and covered walkway.
        if key in ('fwPath280','fwPath310'):
            items[:]=[p for p in items if not (-155<p[0]<-107 and -25.51<p[2]<71.6)]
        if key=='fwPath290':
            items[:]=[p for p in items if not (-316<p[0]<-277 and -64<p[2]<-53)]
        if key=='v38Ground':
            items[:]=[p for p in items if not (-153<p[0]<-105 and -24<p[2]<72)]
        if key=='fw42Sofa':
            items[:]=[p for p in items if not (-248<p[0]<-237 and -20.75<p[2]<-10.4)]
        if key.startswith(('fw42Hedge','fw42Light','fw42Rail','fwBorder','fw42Berry')):
            items[:]=[p for p in items if not(-248<p[0]<-237 and -20.75<p[2]<-10.4)]
        if key=='grass':
            items[:]=[p for p in items if not (-323<p[0]<-269 and -26<p[2]<4 or -150<p[0]<-104 and -24<p[2]<70)]

def heights(grid):
    for start,count in ((-313.1,3),(-286.76,2)):
        for i in range(round(start*4),round((start+count*4.39)*4)):
            for j in range(-242,-228):grid[i*8192+j]=76
    for i in range(-475,-415):
        x=i*.25
        d=AB_X-x
        for j in range(39,211):
            z=j*.25
            def stair(base,run,rise):
                if .12<d<base+4*run:
                    grid[i*8192+j]=max(1,min(4,math.ceil(4+(base-d)/run)))*rise
            if abs(z-AB_Z-3.541)<8.58:stair(2.414,.422,129)
            elif abs(z-SIDE_Z)<1.631:stair(2.935,.391,130)
            elif AB_Z-11.758<z<AB_Z-5.049 and 1.805<d<3.841:
                grid[i*8192+j]=round(519-473*(AB_Z-5.049-z)/6.709)
            if AB_Z-5.049<=z<AB_Z-3.3 and 1.79<d<3.79:
                grid[i*8192+j]=516

def obstacles(mask,x,z):
    from west69 import obstacles as west_forecourt
    west_forecourt(mask,x,z)
    # Source vertices use a pre-eroded grid, restore only dry landing areas.
    mask[(x> -304.1)&(x< -271.425)&(abs(z-WEST_Z)<1.96)]=1
    mask[(x> -279.3)&(x< -272.1)&(abs(z-WEST_Z)<2.45)]=1
    mask[(x> -244.784)&(x< -237.57)&(abs(z-DOCK_Z)<2.014)]=1
    mask[(x> -114.82)&(x< -110.91)&(abs(z-AB_Z)<2.655)]=1
    mask[(x+311.14)**2+(z+11.52)**2<6.21**2]=0
    mask[(abs(x+317.55)<.812)&(abs(z+11.39)<5.49)]=0
    mask[(abs(x+113.149)<1.992)&(((z>34.72)&(z<47.68))|((z>50.5)&(z<69.13)))]=0
    mask[(x> -111.10)&(x< -103.75)&(z> -5.62)&(z<71.63)]=0
    mask[(x> -114.86)&(x< -110.51)&(abs(z-AB_Z)<2.65)]=1
    for k in (AB_Z-4.64,AB_Z+3.18,AB_Z+11.61):
        mask[(abs(x+112.943)<1.852)&(abs(z-k)<.711)]=0
    mask[(x> -113.012)&(x< -111.896)&(z>AB_Z-12.62)&(z<AB_Z-2.98)]=1
    mask[(x> -115.11)&(x< -111.38)&(abs(z-SIDE_Z)<.882)]=1
    from trellis69 import RUNS,PITCH
    for x1,n in RUNS:
        x2=x1+n*PITCH
        span=(x>x1-.66)&(x<x2+.66)
        mask[span&((abs(z+60.91)<1.035)|(abs(z+57.331)<1.061))]=0
        mask[span&(abs(z+59.101)<.738)]=1
    # Source campus.stand already contains the three retired footprints.
    # Reverse only those stamps; preserve the neighbouring circular island.
    mask[(abs(x+286.748)<.936)&(abs(z+12.819)<1.765)]=1
    for cx,cz in ((-288.28,1.543),(-304.05,6.178)):
        mask[(x-cx)**2+(z-cz)**2<.84**2]=1
    for cx,cz in ((-244.99,-9.37),(-247.25,-24.91)):
        mask[(x-cx)**2+(z-cz)**2<.84**2]=0

def install(S,put,flat,data,doors):
    landscape(flat)
    site50.prune(flat)
    west_arrival(S,put)
    northern(S,put)
    site50.arrival(S,put)
    academic(S,put)
    academic_ground(S,put,flat)
    data['west49']={'axes':{str(i):list(p) for i,p in LANDINGS.items()},'galleryZ':SIDE_Z,
                    'pavilionOffset':round(DOCK_Z-doors[72]['localAnchor'][2],4)}
