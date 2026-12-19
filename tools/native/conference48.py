"""V48. Fixed facade joins and approaches, in local campus metres.

Geometry follows the envelope and door survey. Inferred storey divisions,
materials and planting are artistic estimates. Keep photographs and personal
metadata out of both runtime clients.
"""
from survey_parts52 import IVORY, GASKET, DARK, ALU, EDGE, GLASS, LAMPS, Plane, curtain
import json
import math
from pathlib import Path
from fieldwork import quad, box
import fronts51

STONE='d2cabb'
PANEL='526c80'
BRONZE='79674f'
RIVER=.222
LAGOON=-242.39
from west_axes import DOCK_Z as LOBBY
EAST=70.58226


def head(a,u,y,d,w,h,projection,t,colour=IVORY):
    # Separate cheek returns, light soffit and dark recess. Cladding joints
    # stop below the cap instead of crossing its exposed top face.
    for side in (-1,1):
        p=u+side*(w+t)/2
        a(p,y+h/2,d-projection/2,t,h,projection,colour)
        a(p-side*(t*.5+.013),y+h/2,d-projection*.54,.027,h,projection*.91,'a19f95')
        steps=max(2,round(h/.84))
        for i in range(1,steps):
            a(p,y+h*i/steps,d+.002,t,.014,.012,'95938a')
    a(u,y+h+t/2,d-projection/2,w+2*t,t,projection,colour)
    a(u,y+h-.05,d-projection*.54,w,.093,projection*.92,DARK)
    a(u,y+h-.105,d-.109,w,.026,.042,GASKET)
    a(u,y+h+t+.023,d-.08,w+2*t+.055,.047,.258,ALU)
    n=max(4,round(w/1.27))
    for j in range(1,n):
        a(u+(j/n-.5)*(w+2*t),y+h+t*.5,d+.003,.014,t,.012,'a4a298')
    for j in range(1,n,2):
        a(u+(j/n-.5)*w,y+h-.108,d-projection*.42,.229,.032,.101,LAMPS)


def south_return(S,put):
    x,z=-186.204,EAST
    nx,nz=1,0
    s=S()
    a=Plane(s,x,z,nx,nz)
    # 065. The upper return is wider than the inner door. Its centre is
    # offset along the facade. Preserve the walkable jamb line on both sides.
    u,w,h=(-3.32,12.57,12.35)
    join=4.14
    depth=4.07
    head(a,u,join,1.024,w,h-join,depth,.59)
    curtain(a,u,.339,w,10,[join,7.06,7.82,10.43,h-.08],BRONZE)
    a(u,join-.105,.41,w+1.07,.226,1.22,STONE)
    a(u,join-.235,.596,w+1,.059,.741,GASKET)
    # Solid returns to the original set-back shell, including the roof.
    for sign in (-1,1):
        a(u+sign*(w*.5+.305),.5*(join+h),.55-depth*.5,.513,h-join,depth,STONE)
    a(u,h+.31,.594-depth*.5,w+.8,.487,depth,STONE)
    for side in (-1,1):
        a(2.608*side,1.925,.303,.76,3.85,.236,STONE)
    # Replace, rather than double, the old freestanding hotel joinery.
    curtain(a,0,.346,4.765,4,[3.125,3.585])
    a(0,1.676,.345,4.805,3.236,.065,GASKET)
    # Side bay on the south wing. The live east door is on the quay.
    curtain(a,0,.478,4.6,4,[.087,2.58,3.245])
    end=Plane(s,-186.456,60.672,1,0)
    for j in range(4):
        mid=(j-1.5)*3.079
        curtain(end,mid,.229,2.466,2,[4.697,7.976,8.416,11.45,11.886,15.123])
    for j in range(5):
        mid=(j-2)*3.079
        end(mid,9.96,.23,.671,10.734,.574,STONE)
        end(mid,9.941,.535,.146,10.748,.096,IVORY)
        for k in range(5,15):
            end(mid,k+.13,.523,.654,.016,.018,'8e887f')
    for k in [4.622,8.111,11.699,15.311]:
        end(0,k,.552,13.057,.179,.19,IVORY)
    end(0,15.563,.249,13.09,.452,.662,STONE)
    # Conceal the lower half of the old top-floor windows rather than
    # leaving four cropped slivers over the deep-glazed head.
    top=Plane(s,-189.48,74.622,1,0)
    top(0,14.594,.155,14.651,3.004,.327,STONE)
    for y in (13.763,14.426,15.094,15.763):
        top(0,y,.328,14.641,.022,.021,'918d84')
    for j in range(-5,6):top(j*1.264,14.593,.329,.014,3.009,.018,'a6a197')
    top(0,16.145,.173,14.798,.179,.473,IVORY)
    # Slim blade returns on the low glass wing.
    for i in range(6):
        u=3.893+2.478*i
        a(u,2.232,.389,.203,4.448,.503,STONE)
        a(u,2.236,.646,.074,4.43,.048,IVORY)
    a(10.15,4.446,.377,14.931,.32,.89,IVORY)
    put('fw48East',s,x,z,38)


def waterside(S,put):
    # 4042-4057, 5071-5084. Retain the measured diagonal of the lower wall.
    # The upper mass recedes slightly faster. Follow it with separate cheeks.
    s=S()
    x=LAGOON+RIVER*LOBBY
    a=Plane(s,x,LOBBY,1,-RIVER)
    head(a,0,.54,1.784,7.012,13.937,5.79,.671)
    curtain(a,0,.44,7.06,6,[3.625,4.02,8.82,9.38,14.48],DARK)
    a(0,1.892,.362,7.02,3.38,.143,GASKET)
    fronts51.front(a,'lake')
    a(0,3.89,1.104,7.004,.223,1.427,EDGE)
    for q in (-1,1):
        a(q*3.83,7.478,-1.65,.672,13.946,4.011,STONE)
    a(0,14.78,-1.226,8.324,.532,5.951,STONE)
    for i in range(5):
        y=.111*(5-i)
        d=1.423+.355*i
        a(0,y*.5,d,7.552,y,.362,STONE)
        a(0,y+.007,d+.137,7.54,.012,.051,DARK)
        for q in (-3,-2,-1,0,1,2,3):a(q*.955+.39*(i%2),y+.005,d,.01,.01,.353,'8f8c83')
    a(0,.275,.849,7.536,.55,.86,STONE)
    for q in (-1,1):
        if q<0:continue  # ramp turns across this end of the top step
        u=q*3.455
        for d,y in ((1.32,.544),(2.81,.108)):
            a.line(ALU,(u,y,d),(u,y+.858,d),.026)
        a.line(EDGE,(u,1.416,1.28),(u,.947,2.894),.033)
    # Recessed stainless grate spanning the full bank (4042).
    a(0,.563,.944,6.711,.034,.574,'393c39')
    for j in range(10):a(0,.585,.693+.055*j,6.691,.009,.013,'787672')
    for i in range(1,6):
        a((i-3)*1.143,.588,.941,.012,.012,.546,ALU)
    for i in range(6):
        a((i-2.5)*1.126,3.762,1.583,.154,.049,.071,LAMPS)
    put('fw48Quay',s,x,LOBBY,38)
    # Rebuild the long white lattice outside the recessed strips of glass.
    # Keep the colonnade attached to the wall, leaving the bench lane open.
    for k,(lo,hi,n) in enumerate([(LOBBY+4.13,21.35,7),(21.35,53.55,7)]):
        s=S()
        mid=.5*(lo+hi)
        a=Plane(s,LAGOON+RIVER*mid,mid,1,-RIVER)
        span=(hi-lo)*math.hypot(1,RIVER)
        step=span/n
        for i in range(n+1):
            u=step*(i-.5*n)
            a(u,7.96,.383,.161,15.052,.188,IVORY)
            a(u+.066,8.31,.31,.052,14.78,.361,EDGE)
            a(u,9.817,.164,.756,10.435,.407,STONE)
            for h in range(6,15):
                a(u,h-.035,.373,.751,.013,.015,'979688')
            if i==n:break
            # Pair of narrow lights on each side of the central stone return.
            u+=step*.5
            a(u,10.058,.117,1.368,10.65,.433,STONE)
            for side in (-1,1):
                v=u+side*(step-.631)*.334
                curtain(a,v,.238,1.034,1,[4.725,7.94,8.433,11.41,11.919,15.084])
        for h in (4.704,8.251,11.756,15.365):
            a(0,h,.479,span+.37,.136,.197,IVORY)
        a(0,15.61,-1.99,span+.37,.458,5.025,STONE)
        a(0,15.322,-1.65,span+.36,.113,4.322,DARK)
        put('fw48Grid'+str(k),s,a.x,mid,38)


def loggia(S,put):
    # 4061, 4064-4067. Return wing with an open rhythm of column pairs,
    # deeper stripe glazing and clear sill rails behind a stone ribbon.
    s=S()
    a=Plane(s,-208.168,54.18,0,-1)
    for i in range(5):
        u=(i-2)*8.535
        curtain(a,u,-2.283,8.51,5,[4.87,8.95,10.08,14.32,15.217])
        for y in (4.979,10.065):
            a(u,y,-1.004,8.535,.327,2.933,IVORY)
            a(u,y-.214,-.102,8.535,.093,.76,DARK)
            for j in range(-3,4):
                a(u+j*1.218,y+.332,.119,.093,.058,.07,ALU)
            s.disk(ALU,*a.p(u,y+5.039,-.704),.296,.091,n=16)
            a(u,y+1.115,.064,8.51,.058,.069,ALU)
            for j in range(-3,4):a(u+j*1.218,y+.618,.064,.038,.955,.056,EDGE)
        for side in (-1,1):
            a(u+side*3.469,10.036,.037,1.402,10.533,.786,STONE)
            a(u+side*3.469,10.058,.446,1.304,10.527,.055,IVORY)
        x,_,z=a.p(u,0,-.704)
        s.disk('bcb9ae',x,10.081,z,.251,10.588,n=13)
    a(0,15.51,-5.656,43.895,.577,13.387,IVORY)
    a(0,15.173,-1.585,43.81,.127,4.642,DARK)
    for q in (-1,1):a(q*21.366,10.114,-6.36,.437,10.757,13.47,STONE)
    a(0,4.479,.204,43.173,.289,.682,IVORY)
    # 4061. The short run between the benches terminates in a dark,
    # fully glazed return with a narrow frame and a pair of side handrails.
    r=Plane(s,-211.701,54.18,0,-1)
    r(0,2.039,.319,4.43,3.814,.172,GASKET)
    fronts51.auditorium(r,0,4.127,.483,3.849,.485)
    r(0,3.94,.647,8.86,.171,1.088,ALU)
    r(0,3.849,.639,8.84,.034,1.078,DARK)
    for q in (-1,1):
        curtain(r,q*3.186,.48,2.203,2,[.21,3.432,3.83])
        for h,rad,size,c in ((1.962,.166,3.848,ALU),(.113,.198,.186,DARK),(3.757,.185,.062,EDGE)):
            s.disk(c,*r.p(q*3.071,h,.958),rad,size,n=20)
    for j in range(4):
        y=.117*(4-j)
        r(0,y*.5,.922+.321*j,4.225,y,.325,STONE)
        r(0,y,.99+.321*j,4.232,.012,.048,DARK)
    r(0,.231,.556,4.231,.462,.432,STONE)
    for sign in (-1,1):
        u=sign*1.941
        for d,y in ((.933,.455),(1.926,.108)):r.line(ALU,(u,y,d),(u,y+.827,d),.03)
        r.line(EDGE,(u,1.291,.88),(u,.933,1.96),.036)
    put('fw48Loggia',s,-208.2,56.3,38)


def approach(S,put):
    # 065. Place the low directory on the left bank and the slim street
    # lamp opposite. The rail returns along the pond, never across the walk.
    from approaches47 import directory
    s=S()
    # Retain the wayfinding board beside the southern walk.
    directory(s,-180.849,.012,75.228,'CONFERENCE',True,lower='CENTER')
    for i in range(3):
        z=77.132+2.484*i
        box(s,STONE,-177.689,.158,z,.527,.263,2.474)
        box(s,IVORY,-177.689,.325,z,.566,.095,2.478)
        for y in (.437,.621,.801,1.018):box(s,EDGE,-177.672,y,z,.064,.047,2.492)
    for i in range(4):
        z=75.892+2.484*i
        box(s,ALU,-177.658,.674,z,.074,.778,.067)
        if i in (0,3):
            box(s,STONE,-177.69,.522,z,.557,.95,.411)
            box(s,IVORY,-177.69,1.041,z,.611,.091,.461)
    for i in range(6):
        z=75.787+1.408*i
        box(s,'a09e92',-178.899,.072,z,.136,.136,1.389)
    x,z=-179.08,65.478
    s.disk('d4d6d2',x,2.688,z,.077,5.374,.046,n=11)
    s.disk(ALU,x,.167,z,.153,.321,.091,n=10)
    s.reed(EDGE,(x,5.114,z),(x,5.114,z+1.297),.044)
    s.reed(EDGE,(x,5.355,z),(x,5.112,z+.81),.016)
    s.blob('868a82',(x,5.103,z+1.321),(.242,.103,.307),12,5)
    s.blob(LAMPS,(x,5.031,z+1.321),(.196,.06,.26),12,4)
    box(s,'283856',x,3.663,z-.261,.048,1.23,.48)
    for y in (3.02,4.301):box(s,EDGE,x,y,z-.219,.077,.026,.624)
    for y in (3.37,3.453,3.897):box(s,IVORY,x+.03,y,z-.25,.019,.021,.321)
    put('fw48Approach',s,-179,74,40)


# Campus schedule. The letters refer to physical wings, not additional
# entry triggers. Some residential vestibules have no interior in the game.
BAYS={
    '01':(5,6),'02':(1,4),'03':(9,10,11),'04':(21,22,23,24,25,26,30,31),
    '05':(27,28,29),'06':(17,18),'07A':(63,),'07B':(62,64),'07C':(65,),
    '07D':(),'07E':(60,),'07F':(61,),'08':(58,59),'09':(12,13,14),
    '10':(56,57),'11':(15,),'12':(66,67,68),'13':(50,51,52,53,54),
    '14':(32,33),'15A':(47,49),'15B':(46,48),'15C':(39,41),'15D':(38,40),
    '15E':(43,45),'15F':(42,44),'15G':(35,37),'15H':(34,36),'16':(19,20)
}
SPECIAL={5,6,9,10,12,15,39,50,53,57,58,66}


def sill(a,width,kind,depth=1.02):
    # Type-specific inset mats and side joints. Keep the centre of the
    # threshold clear and set all ribs inside the metal tray.
    w=width+.52
    length=.938 if kind=='yard' else 1.203
    a(0,.034,1.678,w+.861,.082,3.216,'c0beb3')
    for side in (-1,1):
        a(side*(w*.5+.238),.077,1.686,.011,.008,3.155,'86857e')
    a(0,.079,depth,w+.132,.029,length+.106,ALU)
    a(0,.094,depth,w,.019,length,GASKET)
    for j in range(12):
        a(0,.105,depth+length*((j+.5)/12-.5),w-.048,.009,.027,'606460')
    for j in (0,1):
        a(0,.079,2.723+j*.057,w+.601,.016,.025,'686d6a')
    for j in range(-2,3):
        a(j*(w+.601)/5,.085,2.755,.024,.009,.091,'b4b6ad')
    if kind=='yard':return
    for k in (-1,1):
        a(k*(width*.5-.23),.078,2.032,.051,.009,.033,ALU)


def vestibule(a,kind,i,width,h):
    # Where the original suspended lounge already has a broad red
    # perimeter frame its ground-floor doors are neutral anodised metal.
    red=kind=='red' and i not in (34,38,43,47)
    utility=kind=='yard'
    home=kind=='home'
    residential=home or kind=='red'
    face=('a9312a' if red else '8e8c7e' if utility else
          'cdc8b9' if home else 'e4e3da' if kind=='stone' else 'a1a6a1')
    tone='732120' if red else DARK
    side=.236 if residential else .332
    out=.882 if home else .722 if utility else (1.06 if red else 1.364)
    # The dark border covers inherited mullions that previously continued
    # into the door. Paired narrow vision lights belong to public entries.
    gap=width*.5+.087
    a(0,h*.5,.244,width+.257,h,.066,GASKET)
    for sign in (-1,1):
        u=sign*(gap+side*.5)
        a(u,h*.5,out*.5,side,h,out,face)
        a(u-.5*sign*side,h*.5,out*.53,.043,h,out*.91,tone)
        a(u+sign*(side*.5-.024),h*.5,out+.017,.038,h,.041,face)
        a(u,.182,out*.5,side+.015,.231,out+.06,tone)
        for j in range(1,4):a(u,j*h/4,out+.009,side,.012,.019,tone)
        if not residential and not utility:
            for outer in (-1,1):
                a(sign*(gap+.75)+.399*outer,h*.5,.293,.061,h,.122,ALU)
            a(sign*(gap+.75),h*.5,.267,.75,h-.026,.042,PANEL)
            a(sign*(gap+.75),1.094,.316,.774,.033,.027,EDGE)
    a(0,h+.117,out*.5,2*(gap+side),.252,out,face)
    a(0,h-.032,out*.544,2*gap,.062,out*.915,tone)
    a(0,h+.274,out*.513,2*(gap+side)+.091,.064,out*1.094,face)
    a(0,h+.219,out+.05,2*(gap+side)+.052,.028,.042,tone)
    # Recessed downlights, brushed metal card reader and line of shadow.
    for sign in (-1,1):
        a(sign*.329*width,h-.067,out*.762,.173,.02,.088,LAMPS)
    a(gap+side*.5,1.273,out+.04,.144,.247,.065,GASKET)
    a(gap+side*.5,1.339,out+.074,.106,.049,.017,'98bcb1')
    if utility:
        for k in range(7):
            a(0,h+.372+k*.063,.31,2*gap,.03,.242,'7f8581')
        for sign in (-1,1):
            a(sign*(gap+.147),1.14,out+.032,.121,.041,.033,'e7b655')
    if red:
        for j in (-1,0,1):
            a(j*.901,h+.148,out+.009,.013,.308,.022,tone)
    if kind=='stone':
        for seam in range(5):
            a((seam-2)*.912,h+.113,out+.012,.014,.221,.023,'92948d')
        a(0,h+.55,.472,width+1.049,.246,.703,IVORY)
        a(0,h+.413,.518,width+.875,.034,.55,BRONZE)


def service_detail(a):
    # Low protected intakes, vent blade returns and two bollards.
    for q in (-1,1):
        u=q*2.263
        a(u,.627,.247,1.113,.634,.19,DARK)
        for j in range(9):
            a(u,.35+j*.068,.373,1.081,.032,.086,ALU)
        for y in (.073,.616):a(u,y,1.717,.097,.044,.097,EDGE)
        a(u,.354,1.718,.089,.596,.089,DARK)
        a(u,.545,1.718,.098,.042,.098,'e1b45f')


def routed(a,i,group):
    from residence62 import entry
    if entry(a,i):return
    if group in ('06','16'):kind,w,h='yard',2.036,2.431
    elif group.startswith('15'):kind,w,h='red',2.47,3.245
    elif group.startswith('07') or group in ('04','05','14'):kind,w,h='home',2.47,3.249
    elif i in (11,13,14,51,54,56,59,67,68):kind,w,h='stone',4.272,3.252
    else:kind,w,h='alloy',2.47,3.243
    if i==68:
        fronts51.glass(a,'pair',2.27,.249,2.833,3.529,.224)
        for j in range(3):
            a(0,.041*(3-j),.501+.42*j,3.21,.082*(3-j),.449,'ccc8bc')
        a(0,.029,3.681,3.21,.057,4.28,'bfbeb5')
        return
    if i==67:
        fronts51.gym(a,False)
        return
    if i in (35,39,42,46):
        fronts51.low_hall(a,1 if i in (39,42) else -1)
        return
    if i==38:
        # 3772. The narrow portal is in the centre of a glazed return.
        head(a,0,.341,1.524,3.99,3.162,1.434,.314,'797a76')
        fronts51.glass(a,'corner',3.914,.341,2.889,3.412,.409)
        for j in range(3):
            h=.106*(3-j)
            a(0,h*.5,1.24+j*.346,4.531,h,2.301,STONE)
            a(0,h,2.322+j*.346,4.536,.015,.048,EDGE)
        a(0,.331,1.324,2.231,.028,1.278,DARK)
        # In 3772 the slim portal sits inside a full-height stairwell.
        # The old window boxes project 0.6 m beyond the substrate.
        # Place the full stair glazing outside their noses.
        curtain(a,-.581,1.112,6.55,4,[3.79,6.152,8.774,11.63,14.622,18.811,22.497],ALU)
        for q in (-1,1):
            a(-.581+q*3.319,13.115,.516,.132,18.642,1.364,EDGE)
        for q in (-1,1):
            a(q*2.548,1.876,.389,.716,3.738,.12,GLASS)
            a(q*2.899,7.328,.427,.053,14.581,.119,ALU)
        return
    if i not in (1,4,5,6,9,10,50,53,57,58,66):
        fronts51.inherited(a,i)
    if i in (1,4,5):
        # Inlaid stainless threshold and jamb shoes follow the wall tilt.
        face=Plane(a.s,a.x,a.z,-1,1/6) if i==1 else Plane(a.s,a.x,a.z,1,-RIVER) if i==4 else a
        key={1:'west',4:'lake',5:'academic'}[i]
        w,y,_,_,d,u=fronts51.FRONTS[key]
        face(u,y+.02,d+.119,w,.025,.145,ALU)
        for sign in (-1,1):
            face(u+sign*w*.5,y+.165,d+.098,.044,.33,.064,DARK)
        return
    elif i not in SPECIAL:
        sill(a,w,kind)
        vestibule(a,kind,i,w,h)
        if kind=='yard':
            # The steel service doors in the export are offset from their
            # game pivots. Return the cladding to their physical edges.
            extent={17:1.63,18:.233,19:-3.048,20:2.823}[i]
            a(extent,1.276,.321,1.803,2.545,.044,'b7b9b1')
            for j in range(4):
                a(extent,.537+j*.57,.352,1.787,.013,.013,'878884')
            service_detail(a)
    else:
        # Keep the bespoke elevations and the original V47 entry banks.
        # Narrower supplementary seals & stop plates terminate at their jambs.
        width,bottom,front={
            6:(5.564,.628,.81),9:(10.681,.737,.458),
            10:(10.681,.124,.413),12:(3.202,.134,.445),15:(4.53,.113,.458),
            50:(8.118,.118,.318),53:(5.22,.191,.329),
            57:(4.616,.102,.338),58:(4.028,.105,.352),66:(10.11,.104,.468)
        }[i]
        if i in (50,57,58):sill(a,width,'alloy',1.184)
        for sign in (-1,1):
            u=sign*(width*.5+.041)
            for h in (.34,1.973):
                a(u,h+bottom,front,.047,.113,.08,ALU)
            a(u,bottom+.063,front,.142,.119,.123,DARK)
            a(u,bottom+.127,front+.01,.143,.019,.126,EDGE)
        if i not in (6,9):
            for j in range(3):a(0,bottom,front+.134+j*.041,width-.274,.011,.015,'717670')
        if i in (10,12,15,50,57,58,66):
            # Small slotted door closer / motion head.
            a(0,2.579+bottom,front+.034,.344,.068,.099,DARK)
            a(0,2.582+bottom,front+.09,.152,.046,.019,GASKET)


def residences(a,group,h):
    # Physical vestibules independent of the small in-game interaction area.
    red=group.startswith('15')
    fronts51.glass(a,'dorm',2.581,.082,2.7,h,.376)
    cap='9a9c98' if red else 'bdb7a9'
    for sign in (-1,1):
        a(sign*1.413,h*.5,.407,.136,h,.291,cap)
        a(sign*1.393,1.218,.573,.104,.23,.047,DARK)
        a(sign*1.393,1.247,.604,.09,.033,.026,ALU)
    a(0,h+.088,.397,3.033,.154,.764,cap)
    a(0,h-.029,.587,2.694,.065,.272,DARK)
    a(0,.063,.946,2.723,.052,1.146,'79766e')
    for j in range(6):a(0,.094,.559+.152*j,2.675,.009,.028,'434847')


def paths(flat,doors):
    # Keep paired base rings, whitewashed trunks and crowns together.
    # Moves are constrained to the same verge and local entrance bank.
    moved=[]
    greenery=('canopy','fwFineTree','fwLime','fw42Ring','grass','fw43Root','fw43Grille')
    for t in doors.values():
        x,_,z=t['localAnchor']
        nx,nz=t['normal']
        i=t['no']
        for key,items in flat.items():
            if not key.startswith(greenery+('fw42Light','fw42Hedge','fwBorder')):continue
            for p in items:
                u=(p[0]-x)*nz-(p[2]-z)*nx
                v=(p[0]-x)*nx+(p[2]-z)*nz
                req=3.33 if i in (1,4,13,14,68) else 2.07
                if not (-.11<v<4.685 and abs(u)<req):continue
                if i in SPECIAL or i in (69,70,71,72):continue
                # The easterly lamp and the two squat bushes share the
                # waterside axis. Relocate them to the break in the tree row.
                if i==35 and key.startswith('canopy'):
                    p[0]=97.418
                elif i==4:
                    if key=='fw42Light':p[2]=80.562
                    elif key=='fw42Hedge':p[2]=74.926 if u<0 else 65.32
                    else:p[2]=74.275 if u<0 else 66.41
                else:
                    delta=math.copysign(req+1.317,u)-u
                    p[0]=round(p[0]+nz*delta,4)
                    p[2]=round(p[2]-nx*delta,4)
                moved.append([i,key])
    for p in flat['grass']:
        if abs(p[0]+183.026)<.02 and abs(p[2]-66.463)<.02:
            p[:3]=[-184.72,.017,63.46]
    # Withdraw the repeated lobby pots. Bespoke planters, aquatic reeds
    # and the two continued landscape strips are separate authored batches.
    pots=flat['planter']
    pots[:]=[p for p in pots if not any(math.hypot(t['localAnchor'][0]-p[0],
            t['localAnchor'][2]-p[2])<3.478 for t in doors.values())]
    # Clear two narrow piers and one handrail pair from the new landing.
    flat['fw42Rail'][:]=[p for p in flat['fw42Rail']
                        if not(-213.7<p[0]<-209.7 and 51.31<p[2]<54.)]
    for k in ('fw42Portal','fw42Rail'):
        flat[k][:]=[p for p in flat[k] if not(-244<p[0]<-236 and 3.91<p[2]<11.61)]
    return moved


def heights(grid):
    for i in range(-855,-838):
        for j in range(208,216):
            d=54.18-j*.25
            if abs(i*.25+211.701)<2.11 and .33<d<2.045:
                grid[i*8192+j]=117*max(1,min(4,math.ceil((2.045-d)/.321)))
    # Same 25 cm grid and five rises as the diagonal waterside entrance.
    ax=LAGOON+RIVER*LOBBY
    den=math.hypot(1,RIVER)
    for i in range(round(ax*4)-22,round(ax*4)+22):
        for j in range(round(LOBBY*4)-22,round(LOBBY*4)+22):
            dx=i*.25-ax
            dz=j*.25-LOBBY
            u=(-RIVER*dx-dz)/den
            d=(dx-RIVER*dz)/den
            if abs(u)<3.748 and .33<d<3.02:
                grid[i*8192+j]=111*max(1,min(5,math.ceil((3.02-d)/.355)))


def install(S,put,flat,data):
    doors={d['no']:d for d in data['doors'] if d['active']}
    fixed=json.loads(Path('shared/doors/frames46.json').read_text())['rows']
    # The previous east approach is still a fully navigable bank.
    legacy=dict(doors)
    legacy[4]=dict(doors[4],localAnchor=[-186.204,0,EAST])
    moved=paths(flat,legacy)
    cleared=clearance(flat,data,doors)
    landmarks(S,put,flat,data)
    north(S,put)
    south_return(S,put)
    import west49
    west49.install(S,put,flat,data,doors)
    import ring49
    ring49.install(S,put,flat,data)
    import site50
    site50.install(S,put,flat,data)
    data['lakeshore42']['instances']={k:len(v) for k,v in flat.items() if k.startswith('fw42')}
    waterside(S,put)
    loggia(S,put)
    approach(S,put)
    coverage=[]
    coalesced=[]
    atrium=json.loads(Path('shared/doors/frames46.json').read_text())['atrium']
    for i,key,rise in ((9,'ibS',.601),(10,'ibN',0)):
        t=doors[i]
        x,z=atrium['centreX'],t['localAnchor'][2]
        s=S()
        a=Plane(s,x,z,*t['normal'])
        # Match the curtain-wall reflections instead of using the opaque
        # general-purpose scene boxes for an entrance.
        fronts51.glass(a,key,atrium['jambSpacing']*atrium['panelCount'],
                       .13+rise,atrium['transom']+rise,atrium['head']+rise,.431)
        put('fw51'+key,s,x,z,38)
    for group,ids in BAYS.items():
        pieces=[r for r in fixed if r[0]==group]
        s=S()
        points=[]
        for i in ids:
            t=doors[i]
            x,_,z=t['localAnchor']
            points.append((x,z))
            # The surveyed pivot and a separate physical doorway
            # sometimes name the same opening. Keep a single surround.
            same=next(((u,v) for _,u,v,d,_ in pieces if t['normal']==[0,d]
                       and math.hypot(x-u,z-v)<1.15),None)
            if same:
                coalesced.append(i)
                sill(Plane(s,*same,*t['normal']),2.581,'home')
            else:
                routed(Plane(s,x,z,*t['normal']),i,group)
        for _,x,z,nz,h in pieces:
            points.append((x,z))
            residences(Plane(s,x,z,0,nz),group,h)
        key='fw48Bay'+group
        cx,cz=(sum(p)/len(points) for p in zip(*points))
        put(key,s,cx,cz,38)
        coverage.append([group,list(ids),len(pieces),key])
    fronts51.install(S,put)
    import alignment52
    alignment52.install(S,put,flat,data)
    import studio53
    studio53.install(S,put,flat,data,retired={"Rill","Team"})
    import return54
    return54.build(S,put)
    import campus55
    campus55.install(S,put,flat,data)
    s=S()
    fronts51.rear_doors(s)
    put('fw51Rear',s,377.6,-170.5,38)
    data['fronts51']={'profiles':fronts51.metadata(),'shared':sorted(coalesced)}
    data['conference48']={'schedule':coverage,'moves':moved,'tufts':cleared,
                          'other':[69,70,71,72],'quay':[LAGOON+RIVER*LOBBY,LOBBY]}


def clearance(flat,data,doors):
    # Keep original planting where clear. Cull only incidental tufts inside
    # paved areas, on the north carriageway and within the entry sweeps.
    walks=[]
    for _,x,z,a,b,width in data['survey37']['segments']:
        dx,dz=a-x,b-z
        walks.append((x,z,dx,dz,1/max(.0001,dx*dx+dz*dz),(.5*width+.16)**2))
    def paved(x,z):
        if 31.8<x<276.1 and abs(z+233.14)<4.13:return True
        if -186.2<x<-177.49 and 54.03<z<84.21:return True
        if -247<x<-225 and -19.34<z<48.13 and .15<x-LAGOON-RIVER*z<9.112:return True
        for q in doors.values():
            u,_,v=q['localAnchor']
            nx,nz=q['normal']
            if -.06<(x-u)*nx+(z-v)*nz<5.622 and abs((x-u)*nz-(z-v)*nx)<2.875:return True
        for a,b,dx,dz,r,limit in walks:
            t=max(0,min(1,((x-a)*dx+(z-b)*dz)*r))
            if (x-a-dx*t)**2+(z-b-dz*t)**2<limit:return True
        return False
    old=len(flat['grass'])
    flat['grass'][:]=[p for p in flat['grass'] if not paved(p[0],p[2])]
    return old-len(flat['grass'])


def landmarks(S,put,flat,data):
    # 3919, 3932. Real plan proportions projected on the freestanding
    # signs. Omit tiny illegible words and any unverified directions.
    for i,(x,y,z,k,t) in enumerate(flat['fwDirectory']):
        s=S()
        a=Plane(s,x,z,math.sin(t),math.cos(t))
        a(0,1.518,.151,.74,.457,.045,'d5d4cb')
        a(0,1.232,.157,.796,.023,.051,'535d64')
        for block in data['plans']:
            xs,zs=zip(*(pair for ring in block['rings'] for pair in ring))
            x1,z1,x2,z2=min(xs),min(zs),max(xs),max(zs)
            w=max(.014,(x2-x1)*.000893)
            h=max(.012,(z2-z1)*.000893)
            tx=(x1+x2)*.0004465
            ty=1.51+(z1+z2)*.0004465
            a(tx,ty,.184,w,h,.012,'79848b')
            if w>.034 and h>.033:a(tx,ty,.194,w-.017,h-.014,.01,'bdc5c6')
        a(0,1.52,.201,.668,.005,.008,'50687a')
        a(x*.000893,1.51-z*.000893,.217,.024,.024,.015,'278475')
        for j in range(4):
            h=1.119-j*.192
            a(-.255,h,.122,.071,.011,.018,'243950')
            for q in (-1,1):
                a.line('243950',(-.288,h,.123),(-.258,h+.024*q,.123),.006,5)
            a(-.016,h,.116,.315,.018,.015,'344a69')
            a(-.052,h-.038,.12,.245,.009,.012,'3b4c65')
        put('fw48Way'+str(i),s,x,z,24)
    # 5133. Keep both original approaches at the elevation of the mound.
    # Granite edge blocks, top landing lights and centre paving joints.
    s=S()
    for sign in (-1,1):
        a=Plane(s,-237,170.8,0,sign)
        for j in range(10):
            d=11.42-(j+.5)*.49
            y=.104+(j+1)*.104
            for side in (-1,1):
                a(side*.962,y-.065,d,.097,.163,.481,'b9b5a9')
            a(0,y+.007,d,.009,.011,.471,'817f74')
        for j in range(8):
            a(0,1.154,2.676+.49*j,1.83,.011,.012,'777769')
        for side in (-1,1):
            a(side*.874,1.228,3.334,.046,.163,.242,DARK)
            a(side*.874,1.314,3.334,.052,.031,.243,LAMPS)
    put('fw48Dome',s,-237,170.8,40)
    # The pavilion stands over the pool. Anchor fittings and drains to its
    # raised deck and leave both open approach paths free of artificial doors.
    s=S()
    for sign in (-1,1):
        for j in range(4):
            mid=-200.09+(j-1.5)*5.259
            z=-15.78+sign*6.16
            a=Plane(s,mid,z,0,sign)
            for q in (-1,1):
                a(0,.552,.627+.086*q,5.244,.019,.018,'7b766b')
                a(2.38*q,.593,.253,.288,.069,.481,'928675')
                for p in (-1,1):
                    a(2.38*q+.094*p,.638,.318,.039,.032,.039,ALU)
            for h in (.965,1.043):
                a(0,h,.021,5.11,.017,.019,'b6bfbe')
            for u in (-2.51,-1.19,0,1.19,2.51):
                a(u,.566,.643,.015,.021,.175,EDGE)
    put('fw48Deck',s,-200,-15.8,24)
    # 3634. Recessed luminaire strips, iron channels and joints in the
    # approach to the track tunnel, respecting its full inner clear width.
    s=S()
    for side in (-1,1):
        z=-140+side*4.317
        box(s,DARK,371,.028,z,11.67,.048,.154)
        for k in range(40):
            box(s,ALU,365.334+k*.29,.055,z,.033,.009,.145)
        for k in range(4):
            box(s,'586166',366.769+k*2.644,3.144,-140+side*2.291,1.59,.072,.237)
            box(s,LAMPS,366.769+k*2.644,3.103,-140+side*2.291,1.471,.032,.157)
    put('fw48Underpass',s,371,-140,40)


def walkgrid(mask,x,z):
    # The stand grid stores centres after erosion by the player radius.
    # Clearances include the shallow east rail, sign panel and lamp foot.
    def obstacle(cx,cz,rx,rz):
        dx=abs(x-cx)-rx
        dz=abs(z-cz)-rz
        mask[(dx.clip(min=0)**2+dz.clip(min=0)**2)<.79**2]=0
    # A retired source crown at (-183.4, 67.1) left a 3.3 m collision
    # patch after the tree moved. Restore only the dry terrace, with a
    # continuous path away from the planting and both entry triggers.
    mask[(x> -185.21)&(x< -181.2)&(z>64.92)&(z<68.99)]=1
    for tree_z in (56.,62.7,66.41,76.1,82.8):
        obstacle(-184.77,tree_z,.192,.192)
    obstacle(-180.849,75.228,.118,1.005)
    obstacle(-179.08,65.478,.14,.14)
    obstacle(-177.689,79.616,.314,3.953)
    for side in (-1,1):
        u=side*3.455
        r=math.hypot(1,RIVER)
        dx=x-(LAGOON+RIVER*LOBBY)
        dz=z-LOBBY
        along=(dx-RIVER*dz)/r
        across=(-RIVER*dx-dz)/r
        mask[(abs(across-u)<.85)&(along>.68)&(along<3.567)]=0
        obstacle(-211.701+side*1.941,52.745,.052,.542)


def north(S,put):
    # The first conference wing turns .52 m along a 45.76 m run. The
    # surveyed windows stop below the coping at 13.50 m. Follow the turn
    # exactly; a straight return clips back through the old north spandrel.
    s=S()
    a=Plane(s,-289.57,-49.181,-.52/45.76,-1)
    for j in range(10):
        u=(j-4.5)*4.535
        a(u,9.094,1.095,4.535,8.595,.283,STONE)
        for sign in (-1,1):
            curtain(a,u+sign*1.099,1.325,1.266,1,[5.19,8.506,9.72,12.829])
            a(u+sign*1.099,9.121,1.48,1.255,1.087,.122,'707579')
        a(u,9.113,1.345,.867,8.521,.333,STONE)
        for k in range(9):
            a(u,5.54+k*.877,1.518,.866,.013,.017,'948d82')
        a(u+2.168,9.163,1.455,.149,8.462,.426,IVORY)
    for y in (4.955,8.702,9.542,13.137):
        a(0,y,1.577,45.524,.159,.224,IVORY)
    a(0,13.376,.674,45.809,.262,2.206,STONE)
    a(0,4.86,.631,45.792,.138,2.245,EDGE)
    for sign in (-1,1):a(sign*22.719,9.123,.654,.318,8.43,2.14,STONE)
    put('fw48North',s,a.x,a.z,38)
