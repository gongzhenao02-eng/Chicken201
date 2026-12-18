"""V49 photographed west courts. Geometry in metres, +X east / +Z south.
Axes come from the surveyed footprints. Secondary lights are not room links.
"""
import math
from fieldwork import box,quad,tile
from entries46 import opening
from conference48 import Plane,head,curtain,STONE,IVORY,EDGE,DARK,ALU,BRONZE,GASKET,LAMPS
from west_axes import AB_Z,WEST_Z,LANDINGS,DOCK_Z

SAND='d9d0bd'
REVEAL='948e82'
FRAME='565957'
SMOKE='527080'
SHADOW='34393c'
RAIL='b4babc'
COPING='c3bfb2'
WARM='d2a876'
AB_X=LANDINGS[5][0]
WEST_X=LANDINGS[1][0]
SIDE_Z=49.1

def joints(a,u,y,d,w,h,depth=.24,color=SAND,rows=7,cols=1):
    a(u,y+h*.5,d-depth*.5,w,h,depth,color)
    for j in range(1,rows):
        a(u,y+h*j/rows,d+.005,w,.015,.012,REVEAL)
    for j in range(1,cols):
        a(u+w*(j/cols-.5),y+h*.5,d+.005,.014,h,.014,REVEAL)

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

def stairs(a,u,width,rise,n,at,tread,rails):
    high=rise*n
    a(u,high*.5,at*.5-.04,width,high,at+.13,COPING)
    for i in range(n):
        y=high-rise*i
        d=at+tread*(i+.5)
        a(u,y*.5,d,width,y,tread+.006,'b7b4aa')
        a(u,y-.031,d+tread*.499,width,.036,.022,'5a5850')
        a(u,y+.004,d+.33*tread,width,.011,.043,IVORY)
        for j in range(1,round(width/1.23)):
            a(u+width*(j/round(width/1.23)-.5),y+.003,d,.012,.01,tread-.025,'786f61')
    for pos in rails:
        for x,y in ((at-.27,high),(at+n*tread+.09,0.)):
            a.line(RAIL,(pos,y,x),(pos,y+.878,x),.027)
            a(pos,y+.04,x,.104,.074,.109,SHADOW)
        for top in (.887,.521):
            a.line(RAIL,(pos,high+top,at-.36),(pos,high+top,at),.029)
            a.line(RAIL,(pos,high+top,at),(pos,top,at+n*tread),.029)
            a.line(RAIL,(pos,top,at+n*tread),(pos,top,at+n*tread+.32),.029)

def academic(S,put):
    # IMG_5028–5032 and 028. The four doors are offset to the left of the
    # glass wall, separated from the projecting upper office by a stone belt.
    s=S()
    a=Plane(s,AB_X,AB_Z,-1,0)
    for q in (-1,1):
        a(q*9.22,2.811,-2.589,.83,5.622,6.81,SAND)
    frame(a,3.67,1.79,17.86,13.428,.55,1.056)
    curtain(a,3.67,.898,17.874,13,[4.311,6.348,10.728,13.475],ALU)
    curtain(a,7.892,.899,9.541,7,[.525,3.267,4.312],ALU)
    a(-.928,4.227,1.306,8.99,.476,1.506,IVORY)
    a(-.928,3.972,1.34,8.907,.055,1.393,DARK)
    a(-.98,2.14,.07,8.983,4.201,.088,SHADOW)
    opening(a,5.139,3.143,3.978,4,'research',.381,.525)
    for u,w in [(-3.906,2.56),(2.94,.615)]:
        curtain(a,u,.438,w,2,[.521,3.123,3.94],FRAME)
    for u in (-5.,3.264):
        a(u,2.244,1.032,.326,3.521,1.46,IVORY)
        a(u,1.808,1.787,.172,.258,.026,BRONZE)
    for i in range(6):a(-4.69+i*1.449,3.934,1.653,.174,.04,.079,LAMPS)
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
    bays(a,52.823,35.974,9,.43,19.675,3,1.084,1.241)
    for side in (35.058,70.58):
        a(side,2.664,-2.229,.389,5.356,8.318,SAND)
    a(SIDE_Z,2.593,1.238,2.87,4.264,.119,GASKET)
    for side in (-1,1):
        a(SIDE_Z+side*1.334,2.323,1.428,.145,3.58,.349,FRAME)
    a(SIDE_Z,4.168,1.437,2.82,.15,.43,IVORY)
    opening(Plane(s,AB_X,SIDE_Z,-1,0),2.511,3.297,4.09,2,'research',1.483,.522)
    for z in (36.,39.36,43.12,52.95,57.86,63.07,67.95):
        a(z,2.6,1.203,.686,.104,.063,EDGE)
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
    for start,end in ((34.64,47.421),(50.789,68.933)):
        width=end-start
        mid=(start+end)*.5
        a(mid,.205,3.471,width,.405,2.68,FRAME)
        for sign in (-1,1):
            a(mid,.273,3.511+sign*1.277,width+.14,.54,.232,'b4aa99')
            a(mid,.553,3.511+sign*1.277,width+.158,.048,.253,IVORY)
            a(mid+sign*(.5*width-.061),.263,3.516,.207,.509,2.521,COPING)
        for i in range(1,round(width)):
            a(start+width*i/round(width),.579,4.79,.015,.015,.26,REVEAL)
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
        if any(math.hypot(x-X,z-Z)<1.67 for X,Z in trunks[:i]):continue
        if min(math.hypot(x+116.10,z-zz) for zz in (15.7,27.72))<1.52:continue
        for sig in (-1,1):
            box(s,COPING,x+.773*sig,.054,z,.079,.048,1.63)
            box(s,COPING,x,.054,z+.773*sig,1.48,.048,.079)
        tile(s,'5c603e',x,.055,z,1.471,1.471)
        for j in range(5):
            for sig in (-1,1):
                tile(s,'474838',x+.229*sig+.098*j*sig,.059,z,.036,1.431)
    # Upper end of 5048, short freestanding metal rail against the pond.
    for i in range(10):
        x=-170.93+i*1.766
        box(s,'424e51',x,.497,-23.894,.089,.993,.095)
        if i:
            for y in (.294,.588,.937):box(s,'586161',x-.883,y,-23.894,1.795,.033,.032)
    put('fw49AbWells',s,-139,12,24)

def west_arrival(S,put):
    from approaches47 import directory
    # The wing runs diagonally along the arrival drive. Its stone courses
    # face the road, to the west of the water court, not the lake.
    s=S()
    a=Plane(s,WEST_X,WEST_Z,-1,1/6)
    frame(a,-1.185,2.062,14.248,13.273,.016,.826)
    curtain(a,-1.185,1.128,14.241,11,[4.019,7.46,9.62,13.375],ALU)
    joints(a,-1.185,13.971,1.258,15.948,.893,2.626,SAND,2,11)
    curtain(a,-1.185,.963,15.911,12,[14.883,16.153])
    a(-1.185,16.239,.413,16.155,.216,2.263,IVORY)
    a(0,1.906,.272,5.192,3.769,.134,GASKET)
    opening(a,4.887,2.774,3.452,4,'hotel',.608,.074)
    for pos,w in ((-5.342,5.754),(4.222,3.47)):
        curtain(a,pos,.731,w,round(w/1.168),[.127,2.917,4.048])
    a(-1.066,3.861,1.558,14.641,.376,2.13,IVORY)
    a(-1.066,3.645,1.558,14.376,.069,1.996,FRAME)
    for i in range(9):a(-7.766+i*1.682,3.601,2.166,.466,.031,.098,LAMPS)
    for u in (-2.723,2.731):
        a(u,1.824,1.133,.42,3.581,.865,IVORY)
        a(u,1.442,1.579,.201,.38,.053,BRONZE)
    # Flanking strips and low pushplates catch the light at walking height.
    for j in (-1,1):
        a(1.81*j,.766,.737,.041,1.27,.072,ALU)
        a(j*2.732,2.074,1.58,.188,.086,.023,WARM)
    a(0,.053,1.923,5.11,.08,2.487,SHADOW)
    for j in range(11):a(0,.099,1.161+.157*j,5.09,.011,.012,'938e80')
    put('fw48West',s,WEST_X,WEST_Z,38)
    # Paired slit windows, limestone mullions and three long horizontal
    # string courses are visible in 4134, 4139, 4140.
    for i,(start,stop,n) in enumerate([(-18.45,-9.02,2),(6.762,37.48,7),(37.48,65.68,6),(65.68,91.22,6)]):
        s=S();a=Plane(s,WEST_X,WEST_Z,-1,1/6)
        mid=(start+stop)/2
        bays(a,mid,stop-start,n,.55,16.065,4,.484,1.308,True)
        for j in range(n):
            u=start+(j+.5)*(stop-start)/n
            a(u,2.181,1.332,.831,4.23,.856,STONE)
            for k in range(1,5):a(u,k*.872,1.765,.832,.013,.023,REVEAL)
        x,_,z=a.p(mid,0,0)
        put('fw49WestWing'+str(i),s,x,z,38)
    s=S()
    a=Plane(s,-295.769,-26.682,0,1)
    bays(a,0,41.977,10,.476,13.179,3,.759,1.274,True)
    for j in range(11):
        m=-20.91+j*4.186
        a(m,2.328,1.564,.764,4.605,1.054,SAND)
    b=Plane(s,-317.418,-34.117,-1,.035)
    bays(b,0,14.384,3,.33,13.221,3,.608,1.184,True)
    for u in (-7.281,7.281):
        joints(b,u,.09,1.732,.692,13.38,1.931,SAND,14)
    b=Plane(s,-312.43,-45.448,-1,0)
    curtain(b,0,.476,9.697,5,[.29,4.502,8.936,13.126])
    frame(b,0,1.396,9.394,12.948,.158,.642)
    put('fw49Turn',s,-301,-35,38)
    s=S()
    # A low navy sign at the left of the arrival lane and an off-white
    # banner lamp, oriented for a pedestrian arriving through West Gate.
    directory(s,-286.748,.076,-12.819,'CONFERENCE',True,lower='CENTER',west=True)
    for x,z in ((-288.28,1.543),(-304.05,6.178)):
        s.disk(EDGE,x,2.711,z,.072,5.39,.05,n=12)
        s.reed(EDGE,(x,5.146,z),(x,5.146,z-1.215),.047)
        s.reed(EDGE,(x,5.37,z),(x,5.146,z-.72),.02)
        box(s,DARK,x,5.131,z-1.263,.235,.082,.483)
        box(s,LAMPS,x,5.082,z-1.263,.196,.02,.446)
    put('fw49ArrivalSign',s,-289,-6,24)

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
    b=Plane(s,-249.96,-34.94,1,-.219)
    joints(b,-.33,0,.506,36.161,1.083,2.482,SAND,2,24)
    curtain(b,-.29,.527,35.615,22,[1.04,4.54,8.91,12.715],FRAME)
    for z in (4.524,12.585):
        b(-.28,z,.975,36.559,.399,1.297,IVORY)
        b(-.28,z-.219,1.06,36.576,.056,1.129,SHADOW)
    for j in range(12):b(-16.684+2.979*j,2.424,.915,.171,4.458,1.339,'a3acac')
    for i in (-1,1):
        joints(b,-.28+17.768*i,.013,1.374,.873,13.634,3.257,SAND,15)
    b(-.21,12.871,-2.516,36.473,.417,8.517,IVORY)
    curtain(b,-.14,-.397,35.493,18,[13.,15.794],FRAME)
    b(-.093,16.024,-1.572,35.647,.516,4.312,STONE)
    put('fw49NorthGlass',s,-251,-34,38)
    s=S()
    # 4146. Two hedge runs stop at the forecourt of the service bay.
    # Clear 2 m down the middle, including the west bench and return rail.
    for start,count in ((-313.1,3),(-286.76,2)):
        width=4.39*count
        mid=start+width*.5
        for j in range(count+1):
            x=start+4.39*j
            for sign in (-1,1):
                z=-58.826+sign*1.644
                box(s,IVORY,x,1.837,z,.151,3.644,.154)
                box(s,ALU,x,.136,z,.231,.272,.239)
                box(s,FRAME,x,3.478,z,.194,.116,.182)
            box(s,IVORY,x,3.711,-58.826,.197,.243,3.58)
            box(s,DARK,x,3.576,-58.826,.134,.025,3.256)
        for i in range(13):
            edge=i in (0,12)
            box(s,EDGE,mid,3.733,-60.47+i*.274,width,.082 if edge else .015,.093 if edge else .018)
        for k in range(count*8):
            box(s,'8b918d',start+.549*(k+.5),3.753,-58.826,.014,.013,3.278)
        for j in range(count):
            x=start+(j+.5)*4.39
            if not(j==0 and count==3):
                box(s,REVEAL,x,.203,-57.827,4.252,.387,.596)
                for v in range(6):box(s,'86563c',x,.421,-58.058+v*.089,4.28,.057,.077)
                for v in range(13):box(s,DARK,x+(v-6)*.31,.449,-57.835,.011,.006,.521)
            # The lower hedge is clipped at rail height on the outer side.
            for side in (-1,1):
                Z=-60.91 if side<0 else -56.783
                box(s,'5b604a',x,.201,Z,4.37,.401,.737)
                box(s,'888575',x,.072,Z+.419,4.376,.145,.099)
                box(s,'364d28',x,.633,Z,4.379,.652,.744)
                for i in range(10):
                    a=j*17+i+side
                    c=('485f2d','536d3a','445d2c','5d753c')[a%4]
                    X=x+(i-4.5)*.439
                    s.blob(c,(X,.913+.044*math.cos(a*8.14),Z),(.344,.184,.441),6,4)
                    s.blob(c,(X,.617,Z-side*.346),(.314,.322,.127),5,3)
        # Shallow approach step, tactile nosing and a tubular handrail.
        box(s,'bab4a3',mid,.038,-58.826,width,.076,3.551)
        for side in (-1,1):box(s,'888374',mid,.084,-58.826+side*1.419,width,.012,.039)
        for k in range(count*6):
            box(s,'89877c',start+k*.7317,.078,-58.826,.012,.008,3.517)
        for x in (start-.218,start+.712):
            s.reed(RAIL,(x,.056,-57.358),(x,.923,-57.358),.032,8)
        s.reed(RAIL,(start-.218,.923,-57.358),(start+.712,.923,-57.358),.033,8)
    put('fw49NorthWalk',s,-297,-58.82,24)

def arrival_court(S,put):
    # A low arcing rock terrace appears between 4137 and 4141. Model
    # the cut stone lattice and individual boulders, leaving the drive open.
    s=S()
    x,z=-311.14,-11.52
    def p(i,r,y):
        a=.094+i*math.tau/54
        return (x+r*math.cos(a),y,z+r*math.sin(a))
    for i in range(54):
        for r,h,R,H,c in [(4.282,.075,4.308,.418,REVEAL),(4.48,.417,3.751,1.746,'b3a184'),
                          (3.816,1.743,3.816,1.863,SAND),(3.816,1.863,.023,1.863,'796f54'),
                          (5.568,.043,5.568,.226,'a8967d'),(5.568,.226,5.268,.226,COPING),
                          (5.267,.227,4.256,.218,'716c63')]:
            quad(s,c,[p(i,r,h),p(i+1,r,h),p(i+1,R,H),p(i,R,H)],1.,True)
        if i%6 in (0,1):
            quad(s,'a89470',[p(i,4.51,.416),p(i+1,4.51,.416),p(i+1,3.796,1.751),p(i,3.796,1.751)],1.,True)
        else:
            for j in range(3):
                y=.422+j*.437
                r=4.53-j*.242
                for k in (0,1):s.reed('877355',p(i+k,r,y),p(i+1-k,r-.239,y+.438),.034,5)
        if i%4==1:
            a=math.sin(i*.318)
            s.blob(('928677' if i%3 else '766955'),p(i,4.89,.476),(.511+.117*a,.489+.146*a,.625-.144*a),9,6,i*.747)
    for j in range(30):
        i=1.8*j
        s.blob(('62753f','4b6236','586c3a')[j%3],p(i,3.184,1.904),(.642,.238+.079*math.sin(i*1.776),.536),10,5,j*.793)
    # Edge course, arch and sunk diamond lattice, in warm local granite.
    for i in range(54):
        quad(s,'c8b490',[p(i,4.55,.407),p(i,4.59,.309),p(i+1,4.59,.309),p(i+1,4.55,.407)],.94,True)
        if i%2==0:s.reed('887b65',p(i,3.837,1.846),p(i,4.506,.413),.012,4)
    for j in range(7):
        box(s,FRAME,-317.55,.569,-16.287+1.636*j,.061,.998,.078)
    for j in range(4):box(s,ALU,-317.554,.264+j*.256,-11.384,.069,.061,9.89)
    put('fw49ArrivalCourt',s,x,z,24)

def landscape(flat):
    # Keep the crowns, whitewashed stems and tree wells together. The
    # obsolete bench and tree collars on the new east stair cannot remain.
    for key,items in flat.items():
        if key.startswith(('canopy','fwLime','fw42Ring','fwFineTree','fw43Root','fw43Grille')):
            for p in items:
                x,z=p[0],p[2]
                if -248<x<-237 and -20.75<z<-10.51:
                    p[2]=z+11.431 if z> -15.12 else z-8.437
                    p[0]=x+.222*(p[2]-z)+1.821
                elif -121<x<-114 and abs(z-AB_Z)<3.532:
                    p[2]=z+7.38
                elif -111.5<x<-109 and -24<z<72:p[0]=-115.554
                elif -280<x<-269 and abs(z-WEST_Z)<6.284:p[2]=3.71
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
            for p in items:
                if -248<p[0]<-237 and -20.75<p[2]<-10.4:
                    # Keep the timber bench on the garden side of the
                    # first northern bay, facing the open promenade.
                    p[0],p[2],p[4]=-310.904,-57.74,math.pi
        if key.startswith(('fw42Hedge','fw42Light','fw42Portal','fw42Rail','fwBorder','fw42Berry')):
            items[:]=[p for p in items if not(-248<p[0]<-237 and -20.75<p[2]<-10.4)]
        if key=='grass':
            items[:]=[p for p in items if not (-323<p[0]<-269 and -26<p[2]<4 or -150<p[0]<-104 and -24<p[2]<70)]
    # Do not let patches of the source grass map show through the squares.
    for p in flat.get('fw42Light',[]):
        if -116<p[0]<-110 and 34<p[2]<69:p[0]=-116.11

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
    # Source vertices use a pre-eroded grid, restore only dry landing areas.
    mask[(x> -304.1)&(x< -271.425)&(abs(z-WEST_Z)<1.96)]=1
    mask[(x> -279.3)&(x< -272.1)&(abs(z-WEST_Z)<2.45)]=1
    mask[(x> -244.784)&(x< -237.57)&(abs(z-DOCK_Z)<2.014)]=1
    mask[(x> -114.82)&(x< -110.91)&(abs(z-AB_Z)<2.655)]=1
    mask[(x+311.14)**2+(z+11.52)**2<6.21**2]=0
    mask[(abs(x+317.55)<.812)&(abs(z+11.39)<5.49)]=0
    mask[(abs(x+286.748)<.936)&(abs(z+12.819)<1.765)]=0
    mask[(abs(x+113.149)<1.992)&(((z>34.72)&(z<47.68))|((z>50.5)&(z<69.13)))]=0
    mask[(x> -111.10)&(x< -103.75)&(z> -5.62)&(z<71.63)]=0
    mask[(x> -114.86)&(x< -110.51)&(abs(z-AB_Z)<2.65)]=1
    for k in (AB_Z-4.64,AB_Z+3.18,AB_Z+11.61):
        mask[(abs(x+112.943)<1.852)&(abs(z-k)<.711)]=0
    mask[(x> -113.012)&(x< -111.896)&(z>AB_Z-12.62)&(z<AB_Z-2.98)]=1
    mask[(x> -115.11)&(x< -111.38)&(abs(z-SIDE_Z)<.882)]=1
    for x1,x2 in ((-313.1,-299.93),(-286.76,-277.98)):
        span=(x>x1-.66)&(x<x2+.66)
        mask[span&((abs(z+60.91)<1.035)|(abs(z+57.331)<1.061))]=0
        mask[span&(abs(z+59.101)<.738)]=1
    for cx,cz in ((-288.28,1.543),(-304.05,6.178),(-244.99,-9.37),(-247.25,-24.91)):
        mask[(x-cx)**2+(z-cz)**2<.84**2]=0

def install(S,put,flat,data,doors):
    landscape(flat)
    west_arrival(S,put)
    northern(S,put)
    arrival_court(S,put)
    academic(S,put)
    academic_ground(S,put,flat)
    data['west49']={'axes':{str(i):list(p) for i,p in LANDINGS.items()},'galleryZ':SIDE_Z,
                    'pavilionOffset':round(DOCK_Z-doors[72]['localAnchor'][2],4)}
