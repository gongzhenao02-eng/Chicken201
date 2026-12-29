"""Academic Building · the east water table and the two unequal surrounds.

All plans are in campus metres, Z south. 4955 fixes the order of the bays.
4959/4962 show that the small landing is an island, not stairs through water.
4963/4966 show a third, glazed return, independent of the east pair.
The project survey fixes the arc and the two axes. Other sizes are estimates.
"""
import math, random
import numpy as np
from fieldwork import box, quad, tile, tone

NORTH=-20.90023
ISLAND=34.9
SOUTH=-74.61
DECK=.64
WATER=.608
OUT=-59.16
START=-17.31
END=78.16
SIDE=-8.805
# 4959, 4962: limited tongue of paving in front of the single portal.
PAD_N=26.46
PAD_S=38.28
PAD_EDGE=-67.42
STONE='c3bfb5'
MILK='eaece9'
SILVER='b6c3c4'
IRON='465359'
BLACK='24343c'

# Selecting old geometry by authored name avoids deleting similarly named
# material primitives or changing the survey, UV identity, or model indices.
RETIRED=[
    'North entrance canopy','North entrance pier 548','North entrance pier 581',
    'South entrance canopy','South entrance pier 661','South entrance pier 687',
    'AB | Entry portals | pale stone cheeks','AB | Vestibules | door tracks and thresholds',
    'AB | Vestibules | recessed door glazing','AB | Vestibules | push-pull hardware',
    'AB | Plaza | entry landings and granite steps','AB | Plaza | accessible stair rails',
    'AB | Plaza | recessed stair lights','AB | Plaza | low stone reflecting beds',
    'FD2 | 01 | Soffit panel joints']

# Half the original glazed arc at the 39 modelled mullions, reflected
# across the central rib. A parabola left the bolts floating near the ends.
RIBS=(-75.2053,-75.188,-75.1726,-75.1552,-75.109,-75.0589,-75.0088,-74.9356,
      -74.8509,-74.768,-74.6679,-74.5523,-74.4367,-74.3115,-74.167,-74.0226,
      -73.8723,-73.7009,-73.5294,-73.358,-73.1615,-72.965,-72.7685,-72.5566,
      -72.3389,-72.1232,-71.894,-71.6609,-71.4259,-71.187,-70.9385,-70.6919,
      -70.4415,-70.1872,-69.931,-69.6748,-69.4148,-69.1547,-68.8947)
PITCH=63.12/38

def wall(z):
    u=min(38.,abs(z-7.89)/PITCH)
    j=min(int(u),37)
    return RIBS[j]+(RIBS[j+1]-RIBS[j])*(u-j)

def inner(z,side=SIDE,pad_n=PAD_N,pad_s=PAD_S):
    if z<side:return -63.92
    if pad_n<=z<pad_s:return PAD_EDGE
    return wall(min(z,71.04))+.61

def strips(start=START,side=SIDE,pad_n=PAD_N,pad_s=PAD_S):
    # Duplicate end knots at landings to get a square corner rather than a
    # diagonal gap between two planes. All facing, water and slots share them.
    for a,b in [(start,side),(side,pad_n),(pad_n,pad_s),(pad_s,71.04),(71.04,END)]:
        zs=np.linspace(a,b,math.ceil((b-a)/1.21)+1)
        for u,v in zip(zs,zs[1:]):
            yield u,v,inner(u+.00001,side,pad_n,pad_s),inner(v-.00001,side,pad_n,pad_s)

def wet(x,z):
    return START<=z<=END and inner(z)<=x<=OUT

# 0812–0815. Shared return from the left edge of the landing.
RAMP_X=-80.50
RAMP_START=74.5
RAMP_END=80.75

def ramp_level(z):
    return DECK-(DECK-.047)*min(1,max(0,(z-RAMP_START)/(RAMP_END-RAMP_START)))

def walkgrid(mask,x,z):
    # The old freestanding letters and two forward columns obstructed the
    # entrance axis. Reopen only their dry footprint, above the old plaza.
    mask[(x>-66.3)&(x< -61.5)&(z>-31.2)&(z<START)]=1
    # One continuous edge. Neither the submerged island nor the service
    # portal is a shortcut to the lobby. Keep the exterior through lane.
    dead=((z>START-.34)&(z<END+.36)&(x> -76)&(x<OUT+.39)&
          ((z>SIDE-.12)|(x> -64.21)))
    mask[dead]=0
    mask[(x>-79.1)&(x< -69.15)&(z>72.46)&(z<79.16)]=1
    # IMG_4965. Both original and previously shifted positions must be
    # walkable after the decorative tree and lamp have been removed.
    mask[(abs(x+74.8)<1.84)&(abs(z-84.7)<1.93)]=1
    mask[(x+86.2)**2+(z-80.2)**2<.85**2]=1
    mask[(x-194.4)**2+(z-17.736)**2<.56**2]=1
    # The south flight and approach stop at the IB glass line. Preserve
    # both door triggers as well as the clear through-path in front.
    mask[(abs(x+149.547)<4.69)&(z>150.47)&(z<160.97)]=1
    mask[(abs(x+145.65)<1.66)&(abs(z-153.)<.57)]=1
    mask[(abs(z+20.064)<1.58)&(x>381.39)&(x<387.51)]=1
    from hall69 import SOUTH as hall
    mask[(abs(x-hall)<1.81)&(z> -8.9)&(z< -4.3)]=1
    # 4980, 4983. Round pier at the corner and the south colonnade.
    for a in [-140.63]+[-137.1+i*7.96 for i in range(10)]:
        mask[(x-a)**2+(z-150.309)**2<.54**2]=0
    for a,b,w,d in [(-157.89,157.38,1.29,.51),(-155.74,154.53,.57,3.76),
                    (-143.32,154.55,.41,1.83),(-137.93,153.45,1.54,.694),
                    (-116.1,15.7,1.31,1.31),(-116.1,27.72,1.31,1.31),
                    (175.32,-8.42,.77,2.577),(183.24,-8.42,.77,2.577),
                    (185.38,-9.14,.993,1.812),(202.28,-9.14,.994,1.812),
                    (-105.02,17.54,1.32,.833),(-105.02,35.87,1.32,.833)]:
        mask[(abs(x-a)<w)&(abs(z-b)<d)]=0
    for a,b,w,d in [(-64.1,-14.51,.85,3.17),(-65.,-28.13,4.39,1.12),
                    (-82.35,75.02,.98,3.14),(-67.99,-32.66,1.09,.58),
                    (-68.04,-9.14,1.13,.67),(-71.11,-14.8,1.48,3.22)]:
        mask[(abs(x-a)<w)&(abs(z-b)<d)]=0

    # Cut only through the original planter, with a lateral exit at the head.
    for x0 in (-87.05,-85.941,-84.13):
        mask[(abs(x-x0)<.46)&(abs(z-77.16)<.82)]=0
    # The cut-through is at the head of the two separate planted beds.
    mask[(x> -79.69)&(x< -77.62)&(z>74.52)&(z<79.14)]=0
    mask[(abs(x-RAMP_X)<.74)&(z>73)&(z<81.43)]=1
    mask[(x>RAMP_X-.64)&(x<-78.64)&(z>73)&(z<74.45)]=1
    mask[(abs(abs(x-RAMP_X)-.91)<.244)&(z>74.56)&(z<80.98)]=0

def level(x,z):
    if abs(x-RAMP_X)<=1 and 72.75<=z<=81:return ramp_level(z)
    if -79.61<x<-77.74 and 74.55<z<=79.05:return None
    if RAMP_X<x<-79.1 and 72.75<=z<=75.36:return DECK
    # D07 and 3691. Only the inset entry mats stand above the flush paving.
    if abs(x-179.28)<2.605 and -9.05<z< -7.38:return .017
    if abs(x+149.547)<=5.96 and 149.38<=z<=157.47:
        return .68 if z<154.77 else max(.045,.68-.106*(1+int((z-154.77)/.45)))
    from hall69 import SOUTH as hall
    if abs(x-hall)<2.705 and -9.83<z< -7.73:return .017
    if -73.47<=x<=OUT and -33.2<=z<=SIDE:return DECK
    if OUT<x<=OUT+5.6 and -31.66<z<START:
        if z<-26.61:return DECK-.60*(x-OUT)/5.6
        return max(.042,DECK-.15*(1+int((x-OUT)/1.4)))
    if -79.1<=x<=-68.69 and 71.21<=z<=END:
        return DECK if z<=75.36 else DECK-.15*(1+int((z-75.36)/.70))
    if -80.2<=x<=-56.7 and -39<=z<=83:return .047
    return None

def heights(grid):
    for i,j,k,l in [(-327,-212,-156,333),(-623,-574,597,631),(1328,1387,-42,-30),(702,733,-42,-21)]:
        for a in range(i,j):
            for b in range(k,l):
                h=level(.25*a,.25*b)
                if h is not None:grid[a*8192+b]=round(h*1000)

def edge(s,x,z,X,Z,base,h,d,c):
    length=math.hypot(X-x,Z-z)
    dx=(Z-z)*d/(2*length);dz=(x-X)*d/(2*length)
    pts=[(u+t*dx,y,v+t*dz)for y in [base,base+h]for u,v,t in
         [(x,z,-1),(X,Z,-1),(X,Z,1),(x,z,1)]]
    for f,k in [((0,1,5,4),.85),((2,3,7,6),.91),((4,5,6,7),1.01),
                ((1,2,6,5),.8),((3,0,4,7),.8)]:
        quad(s,c,[pts[i]for i in f],k,True)

def pools(s,water,light,start=START,side=SIDE,pad_n=PAD_N,pad_s=PAD_S):
    for u,v,p,q in strips(start,side,pad_n,pad_s):
        quad(water,'234147',[(p,WATER,u),(q,WATER,v),(OUT,WATER,v),(OUT,WATER,u)],1,True)
        edge(s,p,u,q,v,.042,.568,.068,'394344')
        edge(s,p-.14,u,q-.14,v,.532,.013,.254,'303b3a')
        if side<u+.0001<pad_n or pad_s<u+.0001<71.04:
            edge(s,p-.42,u,q-.42,v,.012,.604,.311,'242d30')
            edge(s,p-.336,u,q-.336,v,.615,.015,.127,'151e20')
        # The pool edge has no concrete lip above the water line.
        edge(s,OUT,u,OUT,v,.042,.553,.044,'78898e')
        edge(s,OUT+.023,u,OUT+.023,v,.047,.134,.008,'494a47')
        edge(s,OUT+.027,u,OUT+.027,v,.548,.024,.009,'424749')
        edge(s,OUT,u,OUT,v,.572,.037,.049,'c0cacc')
        edge(s,OUT+.168,u,OUT+.168,v,.034,.009,.298,'2c3437')
        if not light:
            edge(s,OUT+.32,u,OUT+.32,v,.04,.019,.036,'858784')
            box(s,IRON,OUT+.023,.334,u,.002,.531,.013)
    for z,a,b in [(start,inner(start,side,pad_n,pad_s),OUT),(side,inner(side,side,pad_n,pad_s),-63.91),
                  (pad_n,inner(pad_n-.01,side,pad_n,pad_s),PAD_EDGE),(pad_s,inner(pad_s+.01,side,pad_n,pad_s),PAD_EDGE),
                  (END,inner(END,side,pad_n,pad_s),OUT)]:
        edge(s,a,z,b,z,.032,.572,.051,'7e817d')
    # Slender shadow joint directly under the stone lip.
    west=-74.65
    cx=(west+PAD_EDGE)/2
    cz=(pad_n+pad_s)/2
    width=PAD_EDGE-west
    length=pad_s-pad_n
    box(s,'313737',cx,.572,cz,width-.03,.092,length-.04)
    # 4959. Split the stone edge into courses, leaving a shadow line
    # above the water. Preserve the .64 deck and its original perimeter.
    box(s,'e0dcd0',cx-.034,.626,cz,width-.068,.028,length)
    for j in range(10):
        box(s,'e8e4d9',PAD_EDGE-.034,.625,pad_n+(j+.5)*1.182,.068,.03,1.174)
    box(s,'444541',PAD_EDGE-.008,.61,cz,.013,.006,length)
    for j in range(10):
        z=pad_n+j*1.182
        if j:tile(s,'89867f',cx,.641,z,width,.012)
        for i in range(5):
            tile(s,'99988f',PAD_EDGE-.65-1.38*i-.61*(j%2),.642,z+.591,.01,1.166)
    # The 23 framed drains are built by commons63. Keep only their joints.
    for j in range(0 if start==START else 2,23):
        tile(s,'575958',OUT+2.65,.073,-15.75+j*3.964,4.64,.029)
    for j in range(0 if start==START else 2,24):
        z=START+1.92+3.84*j
        tile(s,'858583',OUT+4.2,.065,z,7.65,.109)

def pebbles(s,n,light):
    rng=random.Random(4962+n)
    # Local reusable patch of river cobbles, under 0.1 m each.
    for i in range(22 if light else 37):
        for j in range(3 if light else 4):
            u=(j+.5)*.282/(3 if light else 4)-.141
            v=((i+.5+.21*(j%2))/(22 if light else 37)-.5)*2.74
            r=rng.uniform(.031,.049)*(1.38 if light else 1.)
            c=rng.choice(['4e5657','343a3a','505051','2a3033','5f6260','666664','353d44','424749'])
            s.blob(c,(u+rng.uniform(-.011,.011),.048,v+rng.uniform(-.016,.016)),
                   (r,r*(.36 if i%7==2 else .68),r*1.28),5 if light else 7,2 if light else 3,rng.random())

    for i in range(3):
        s.leaf('785136',(-.081,.084,-1.04+i*.817),i*.371,.12,.018,.031)
        s.blob('9c9f9e',(.057,.048,-.73+i*.825),(.066,.028,.091),7,3,i*.71)


def flight(s,x,z,wide,depth,south=False):
    def rect(u,h,v,w,y,d,c):
        if south:box(s,c,x+u,h,z+v,w,y,d)
        else:box(s,c,x+v,h,z+u,d,y,w)
    for i in range(4):
        v=depth*(i+.5)
        top=DECK-(i+1)*.15
        width=wide+(.106 if south else .035)*i
        centre=0. if south else -.0175*i
        rect(centre,top/2,v,width,top,depth-.004,'aba99f')
        rect(centre,top-.021,v,width+.021,.044,depth+.013,STONE)
        # Photographs 4960 and 4965 show a broad granite lip with two
        # fine anti-slip grooves. Align the riser joints with the pavers.
        for offset in (.071,.094):
            rect(centre,top+.003,v+depth*.5-offset,width,.005,.009,'625e57')
        for j in range(1,round(width/1.23)):
            rect(centre+width*(j/round(width/1.23)-.5),top+.073,i*depth+.006,.011,.105,.018,'706e69')
        rect(centre,top+.149,i*depth+.008,width,.025,.036,'d3cec2')
        rect(centre,top+.122,i*depth+.003,width,.02,.015,'595a56')
        for j in range(-4,5):
            if abs(j*1.23)>width*.5:continue
            rect(centre+j*1.23,top+.004,v,.014,.007,depth-.011,'777977')
            if (abs(j)==3 and i%2==0) if south else j%2==0:
                rect(centre+j*1.23,top+.072,i*depth+.012,.271,.078,.016,'444949')
                rect(centre+j*1.23,top+.072,i*depth+.023,.214,.031,.012,'aca99d')
    def rail(u,v,h):return (x+u,h,z+v)if south else (x+v,h,z+u)
    for u in ((-wide*.5+.31,wide*.5-.31)if south else (-wide*.5+.13,)):
        for v in [-1.02,0.,depth*2,depth*4]:
            y=.64-.6*max(0,v)/(depth*4)
            s.reed(SILVER,rail(u,v,y-.06),rail(u,v,y+.88),.026,9)
            s.disk(IRON,*rail(u,v,y+.012),.06,.023,n=10)
        nodes=[(-1.18,1.38),(-1.18,1.479),(-1.13,1.516),(.03,1.516),
               (4*depth,.916),(4*depth+.14,.889),(4*depth+.14,.784)]
        for (v,h),(w,k)in zip(nodes,nodes[1:]):s.reed('c4cacc',rail(u,v,h),rail(u,w,k),.036,10)

def doors(s,x,z,width,top,key,south=False):
    import fronts51
    def put(u,y,d,w,h,b,col):
        if south:box(s,col,x+u,y,z+d,w,h,b)
        else:box(s,col,x+d,y,z-u,b,h,w)
    rail={'eastAB':3.871,'island':3.318,'southAB':4.311}[key]
    fronts51.glass(put,key,width,DECK,rail,top,.047)
    put(0,DECK+.005,.769,width+.03,.017,1.17,'494c4b')
    for j in range(10):put(0,DECK+.018,.21+j*.118,width-.1,.008,.02,'777872')

def lobby(s,z=NORTH,island=ISLAND,extra=0):
    # Optional flight datums. Leave pre-flight survey builds and their
    # shared multiplayer reference untouched. 'extra' counts fixed lights
    # on each side, never stretches a door, stair or balustrade.
    dz=z-NORTH
    reach=extra*1.201
    # Recessed dark bays in one broad white portal. No posts in front.
    box(s,'b9b7ad',-66.51,.315,z,14.69,.625,24.19+2*reach)
    tile(s,'c1beb3',-66.51,DECK,z,14.69,24.19+2*reach)
    for j in range(-extra,16+extra):tile(s,'888b89',-66.51,.644,z+(j-7.5)*1.49,14.67,.012)
    for j in range(10):tile(s,'92948f',-59.5-j*1.4,.644,z,.015,24.18+2*reach)
    for sign in (-1,1):
        u=z+sign*(11.78+reach)
        box(s,'cdd2ce',-70.79,2.39,u,5.63,3.52,.638)
        box(s,MILK,-68.016,2.39,u+sign*.002, .145,3.51,.637)
        for i in range(4):
            box(s,'e6e8e5',-68.62-1.39*i,2.38,u+sign*.342,1.376,3.49,.06)
        box(s,IRON,-70.08,3.911,u-sign*.324,3.56,.068,.04)
        if sign>0:
            for j in range(2):box(s,'314049',-69.41-.723*j,2.18,u-sign*.339,.552,.364,.022)
        else:
            box(s,'303638',-67.927,2.219,u,.024,.223,.178)
    box(s,'bbc0c0',-70.73,4.505,z,5.65,.65,24.2+2*reach)
    box(s,'868781',-70.75,4.15,z,5.59,.064,22.93+2*reach)
    count=18+2*extra
    pitch=1.344 if not extra else (24.2+2*reach)/count
    for j in range(count):
        box(s,'ecedea' if j%3 else 'e4e7e5',-67.909,4.509,
            z+(j-(count-1)*.5)*pitch,.081,.663,pitch-.01 if extra else 1.334)
    for j in range(13):box(s,'424d50',-70.68,4.112,z+(j-6)*1.72,5.21,.011,.013)
    for j in range(-9-extra,10+extra):
        w=z+j*1.201
        if abs(j)<=2:continue
        box(s,'344e66' if j%3 else '365069',-72.054,2.385,w,.05,3.456,1.193)
        box(s,'212e30',-71.983,2.386,w+.593,.111,3.465,.052)
        box(s,'91a0a0',-71.966,1.912,w,.026,.076,1.144)
    if extra:
        # The returning white side and header meet the deeper section
        # of the bowed glass. Continue only as far back as that pane.
        for sign in (-1,1):
            u=z+sign*(11.78+reach)
            back=min(-73.72,wall(u)-.087)
            box(s,'b6bfbd',(-73.59+back)/2,2.39,u,-73.59-back,3.52,.638)
        box(s,'9da8ac',-74.479,4.505,z,1.868,.65,24.2+2*reach)
    # 4960 • two pairs, separated by a narrow fixed vision bay.
    # The side lights are fixed. Pull bars stop at the centre of each pair.
    doors(s,-72.034,z,5.026,4.056,'eastAB')
    for side in (-1,1):
        box(s,'344e66',-72.054,2.385,z+side*2.62,.05,3.456,.784)
        box(s,'8b9a9a',-71.965,1.912,z+side*2.62,.026,.076,.755)
        box(s,IRON,-71.98,1.21,z+side*2.693,.14,1.152,.139)
        s.disk(SILVER,-71.35,1.15,z+side*2.41,.069,1.019,n=12)
    box(s,'365069',-72.054,2.385,z,.05,3.456,.315)
    box(s,IRON,-71.922,4.08,z,.199,.069,5.447)
    # Finely jointed flamed stone steps with a northern sloping return.
    flight(s,OUT,-21.892+dz,9.15,1.4)
    # The grade and stair flight end at the same paving datum. Treads
    # widen northward only within the stair cutout, never across the ramp.
    def run(v,z,lift=0.):
        return (OUT+v,DECK-.60*v/5.6+lift,z+dz)
    for j in range(8):
        a=j*.7
        b=a+.7
        quad(s,'b5b3a9',[run(a,-31.79),run(a,-26.55),run(b,-26.55),run(b,-31.79)],.968,True)
        quad(s,'757673',[run(a,-31.79,.002),run(a,-26.55,.002),
                         run(a+.016,-26.55,.002),run(a+.016,-31.79,.002)],.74,True)
    for u in (-31.79,-26.55):
        quad(s,'9d9a93',[run(0,u),run(5.6,u),(OUT+5.6,.01,u+dz),(OUT,.01,u+dz)],.84,True)
    for u in (-26.71+dz,-31.64+dz):
        s.reed(SILVER,(OUT,1.515,u),(OUT+5.62,.91,u),.035,10)
        for x in range(5):
            h=DECK-.15*x
            s.reed(SILVER,(OUT+x*1.4,h-.02,u),(OUT+x*1.4,h+.88,u),.025,8)
    # Low pale plinth for the leaning lettering beside water.
    box(s,'dadcd6',-64.47,.635,-14.42+dz,1.016,.082,5.643)
    box(s,'333d40',-65.25,.67,-27.95+dz,1.13,.13,2.68)
    # The small reveal is only double-leaf, not a second matching canopy.
    # Close the opening left by removal of the old 14 m entrance.
    # Follow the existing curved lights, including their two horizontal seals.
    for j in range(13,21):
        z0=7.89+j*PITCH
        z1=z0+PITCH
        def surface(z,y):return (wall(z)+.091,y,z)
        for lo,hi in ((.608,1.001),(1.001,2.97),(2.97,3.487)):
            quad(s,'526c7c',[surface(z0,lo),surface(z1,lo),surface(z1,hi),surface(z0,hi)],both=True)
            edge(s,wall(z0)+.098,z0,wall(z1)+.098,z1,hi-.016,.032,.021,'353c41')
        box(s,'373d3f',wall(z0)+.097,2.044,z0,.022,2.881,.041)
    x=wall(island)+.36
    for sign in (-1,1):
        dz=sign*1.392
        # Two short returns only. The rest is the continuous bowed curtain.
        box(s,'405460',x+.031,2.13,island+sign*1.688,.267,2.972,.293)
        # F840/880. The short return is shallow enough to reveal the
        # double leaf seen from the south corner. Keep the door plane.
        box(s,'d6d9d6',x+.372,2.112,island+dz,1.242,2.964,.288)
        box(s,'eff1ed',x+.988,2.112,island+dz,.067,2.964,.312)
        box(s,'9da5a3',x+.268,2.117,island+dz*.879,.083,2.94,.021)
        box(s,'797f80',x+.697,.737,island+dz,.592,.171,.311)
        box(s,'323839',x+.84,2.163,island+sign*1.236,.136,.196,.023)
    box(s,MILK,x+.379,3.718,island,1.285,.303,3.087)
    box(s,'b1b6b5',x+.591,3.557,island,.856,.018,2.464)
    doors(s,x+.137,island,2.46,3.569,'island')

def south(s,setback=0.):
    box(s,'aca99c',-74.16,.302,73.24,10.89,.601,4.245)
    tile(s,'d3cdbb',-74.16,DECK,73.24,10.89,4.245)
    for i in range(10):
        tile(s,'8d897f',-78.83+i*1.04,.643,73.24,.015,4.24)
    # IMG_4963–65. Fix the edge by the water, stop before the
    # planted return on the stair side of the accessible route.
    flight(s,-73.226,75.36,8.982,.70,True)
    from entries80 import stair_end
    stair_end(s)
    doors(s,SOUTH,71.678-setback,4.26,4.612,'southAB',True)
    for i in [-1,1]:
        u=SOUTH+i*2.646
        s.disk('b9b9ad',u,1.13,74.68,.067,.98,n=14)
        s.disk('424649',u,1.573,74.68,.068,.038,n=12)
        s.disk(SILVER,u,1.622,74.68,.067,.054,n=12)
    if setback:
        # F880. The glass wall is set back behind the stone jamb.
        # Extend only the landing. The ramp, rails and original stairs
        # are still registered to the south walk and its two planters.
        z=71.118-setback*.5
        box(s,'afa897',-74.059,.302,z,10.201,.601,setback+.025)
        tile(s,'d3cdbb',-74.059,DECK,z,10.201,setback)
        for j in range(10):
            tile(s,'8d897f',-78.83+j*1.04,DECK+.003,z,.015,setback)
        for j in range(3):
            tile(s,'98958e',-74.059,DECK+.002,71.118-j*setback/3,10.19,.016)
    # Chamfered mullion assembly and slim tension rods at the glazed return.
    for j in range(9):
        x=-69.38-1.349*j
        if abs(x-SOUTH)>2.09:box(s,SILVER,x,9.987,71.592-setback,.062,19.622,.079)
        else:box(s,SILVER,x,12.273,71.592-setback,.062,15.042,.079)
    for h in [4.7,8.57,12.68,16.75]:
        box(s,SILVER,-74.29,h,71.623-setback,9.82,.064,.088)
    for x in (-69.11,-69.39,-69.72):
        s.reed(SILVER,(x,.593,71.707-setback),(x,19.76,71.707-setback),.019,7)
        box(s,IRON,x,.665,71.707-setback,.179,.049,.217)
        s.disk(SILVER,x,.919,71.707-setback,.045,.449,n=10)
        for y in (.739,1.104):s.disk(IRON,x,y,71.707-setback,.054,.043,n=10)
        for j in range(10):
            h=1.06+j*1.89
            s.reed(IRON,(x,h,71.11-setback),(x,h,71.71-setback),.03,6)
            s.reed(SILVER,(x,h,71.641-setback),(x,h,71.781-setback),.057,8)
    for j in range(10):box(s,SILVER,-69.43,1.08+j*1.89,71.714-setback,.743,.037,.088)
    # 4963 and 4965. Stone returns around a narrow, recessed light.
    left,right=-81.5615,-80.9985
    sill,head=2.595,9.045
    jambs=((-84.8,left),(right,-79.16))
    panels=[(a,b,.035,11.585) for a,b in jambs]
    for a,b,y0,y1 in panels+[(left,right,.035,sill),(left,right,head,11.585)]:
        box(s,'c7c1b4',(a+b)/2,(y0+y1)/2,72.08,b-a,y1-y0,1.03)
    for j in range(21):
        y=.53+j*.523
        for a,b in jambs if sill<y<head else ((-84.8,-79.16),):
            box(s,'98978f',(a+b)/2,y,72.598,b-a,.014,.012)
        for x in (-83.57,-82.34,-79.88):
            box(s,'aaa79e',x,y-.25,72.598,.012,.509,.012)
        box(s,'99978f',-79.155,y,72.08,.014,.014,1.03)
    box(s,'182830',-81.28,5.82,72.392,.563,6.45,.036)
    for x in (left+.015,right-.015):
        box(s,IRON,x,5.82,72.443,.03,6.45,.096)
    for y in (4.95,7.05):
        box(s,IRON,-81.28,y,72.433,.561,.047,.04)
    # The two planted shoulders are built together in quadrangle69.
    box(s,'bcb7aa',RAMP_X,.315,73.625,1.788,.623,1.75)
    tile(s,'d3cdbb',RAMP_X,DECK,73.625,1.788,1.75)
    x0,x1=RAMP_X-.894,RAMP_X+.894
    for j in range(10):
        z=RAMP_START+j*.625
        e=z+.625
        quad(s,'c7c4b9' if j%2 else 'c5c1b6',[(x,ramp_level(v),v)
             for x,v in ((x0,z),(x0,e),(x1,e),(x1,z))],1.,True)
        for x in (x0,x1):
            quad(s,'989690',[(x,h,v) for v,h in
                 ((z,.006),(e,.006),(e,ramp_level(e)),(z,ramp_level(z)))],1.,True)
    for q in (-1,1):
        x=RAMP_X+q*.832
        for j in range(6):
            z=RAMP_START+1.25*j
            h=ramp_level(z)
            s.disk(IRON,x,h+.021,z,.068,.042,n=10)
            s.reed(SILVER,(x,h,z),(x,h+.87,z),.022,8)
        for h in (.63,.87):
            s.reed(SILVER,(x,DECK+h,RAMP_START),(x,.047+h,RAMP_END),.026,8)
        for sign,z in ((-1,RAMP_START),(1,RAMP_END)):
            y=ramp_level(z)
            arc=[(x,y+.75+.12*math.cos(j*math.pi/8),z+sign*.12*math.sin(j*math.pi/8)) for j in range(9)]
            for p,r in zip(arc,arc[1:]):s.reed(SILVER,p,r,.026,8)


def spiders(s,north=NORTH,island=ISLAND,extra=0):
    # Cross fittings occupy the actual mullion/glass intersections.
    for j in range(-37,38):
        z=7.89+j*PITCH
        for y in (1.001,2.97,4.95,5.46,7.87,10.249,10.681,13.,15.4,15.839,17.8):
            if abs(z-north)<12.13+extra*1.201 and y<4.92:continue
            if abs(z-island)<1.69 and y<4.:continue
            x=wall(z)+.116
            for d in (-1,1):
                vs=[(x+.004*d,y+i,d*(i+t)+z)for i,t in
                    [(-.057,-.009),(-.057,.009),(.057,.009),(.057,-.009)]]
                quad(s,'959e9d',vs,.93,True)
            box(s,'48545a',x-.009,y,z,.041,.055,.058)

def display(s):
    # Reverse face of the freestanding frames in 4963. Do not reconstruct
    # exhibition graphics or personal information hidden on the other side.
    for i in range(3):
        x=-64.31+1.087*i
        y=2.16+.293*(i%2)
        z=76.92-.08*i
        box(s,'222c30',x,.621+y*.5,z,.942,y,.078)
        for u in (-.484,.484):
            box(s,MILK,x+u,.621+y*.5,z+.048,.08,y,.089)
            s.reed(MILK,(x+u,.641,z+.688),(x+u,y*.723,z+.058),.043,6)
        for h in (.718,1.278,y+.584):box(s,MILK,x,h,z+.088,1.02,.082,.08)
        box(s,MILK,x,.651,z+.349,1.023,.086,.776)

def install(S,objects,add,layout,data):
    flat=layout['campus']
    data['court47']=dict(retire=RETIRED,level=WATER,edge=OUT,span=[START,END],
                         portalZ=[NORTH,ISLAND],returnX=SOUTH)
    def put(key,part,x,z,profile=24):
        # Reusing the same palette key for two different meshes silently
        # places the last mesh at every earlier anchor with that name.
        if key.removeprefix('far').startswith('fw69') and key in objects:
            raise ValueError('Duplicate exterior mesh '+key)
        # Vertices are authored in station coordinates. Localize each
        # culling sphere before exporting to the shared instance buffer.
        shade=part.shade
        def local():
            v,c,i=shade()
            return v-[x,0,z],c,i
        part.shade=local
        objects[key]=part
        data['relief36'][key]=profile
        if not key.startswith('far'):add(key,x,z)
    for k in ['fwMirror','fwLetters']:flat[k].clear()
    add('fwLetters',-64.44,-14.42,1.,math.pi*.5,.62)
    flat['fwFin'][:]=[p for p in flat['fwFin'] if not -77<p[0]<-68]
    flat['v38Hedge'][:]=[p for p in flat['v38Hedge'] if not(-64<p[0]<-60 and 22<p[2]<53)]
    from clearance67 import discard_sites
    discard_sites(flat,lambda x,z: (-80<x<-69 and 71<z<78)
                  or (abs(x+74.8)<.45 and abs(z-84.7)<.45)
                  or (abs(x-182.138)<.01 and abs(z-17.736)<.01))
    add('v38Hedge',-62.55,-28.22,1.,math.pi*.5,.63)
    import approaches47
    approaches47.install(S,put,flat)
    import conference48
    conference48.install(S,put,flat,data)
    import survey56
    survey56.install(S,put,objects,flat,data)
    import exterior59
    exterior59.install(S,put,flat,data)
    import revisions60
    revisions60.install(S,put)
    import athletics61
    athletics61.install(S,put,flat)
    import residence62
    residence62.install(S,put,flat)
    import commons63
    commons63.install(S,put,flat)
    import waters64
    waters64.install(S,put,flat)
    import sports67
    sports67.install(S,put,flat)
    import courts67
    courts67.install(S,put,flat,data)
    import lakeside67
    lakeside67.install(S,put)
    import public67
    public67.install(S,put)
    import innovation65
    innovation65.install(S,put)
    import quadrangle69
    quadrangle69.install(S,put,flat)
    import study69
    study69.install(S,put,flat)
    import north69
    north69.install(S,put,flat)
    from lakeside69 import wing
    wing(S,put,flat)
    from west69 import garden
    garden(S,put,flat)
    from basin69 import north_trees,bank_plots
    north_trees(flat)
    bank_plots(S,put)
    from meridian69 import layout as meridian_layout
    meridian_layout(flat)
    import brook69
    brook69.install(S,put,flat)
    from westcourt69 import sides
    sides(S,put,flat)
    data["site50"]["verges"]["wash"]=len(flat["fw50Wash"])
    data["vegetation38"]["crownCounts"]=[len(flat["canopy"+str(i)]) for i in range(7)]
    from detail79 import littoral
    littoral(S,put)
    s=S();lobby(s);put('fw47Lobby',s,-67,0,38)
    s=S();spiders(s);put('fw47Clamps',s,-72,8)
    s=S();display(s);put('fw47Board',s,-63,77)
    s=S();south(s);put('fw47South',s,-76,72,38)
    s=S();water=S();pools(s,water,False)
    put('fwMirror',water,-66,30,30)
    put('fw47Sill',s,-66,30)
    for i in range(3):
        for low in (False,True):
            key=('far' if low else '')+'fw47Stone'+str(i)
            s=S();pebbles(s,i,low);objects[key]=s;data['relief36'][key]=27
    for i in range(35):
        add('fw47Stone'+str(i%3),OUT+.169,START+1.37+2.728*i,1.,math.pi*(i%2))
