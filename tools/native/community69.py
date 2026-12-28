"""Community Center. 068–083, 3929–3966, frames seen from either side.

The door axes and path to the two pools are the public map anchors.
The other dimensions are visual estimates, particularly the soffit depths.
"""
from math import sin,cos,pi
from random import Random
from detail67 import Plane, box, quad, tile, rail, blades, paving, curtain, panel
from survey_parts52 import hedge, joints
from panels52 import glass
from frontage75 import front_lite, east_return, link_details, lined_ceiling

EAST=179.28
FACE=-10.52
STONE='dad9d2'
EDGE='eeede6'
DARK='414749'
WALL='c7c4b9'
MULL='a4a9a9'
SHADOW='30373b'


def cap(a,left,right,y,t,d,back=.04,colour=STONE):
    """Solid fascia. Both side returns line up with the underside."""
    mid=(left+right)/2
    w=right-left
    depth=d-back
    h=(d+back)/2
    a(mid,y,h,w,t,depth,colour)
    a(mid,y+.018,d+.014,w,.61*t,.041,EDGE)
    a(mid,y-t*.5-.024,h,w-.032,.051,depth-.034,'4c5050')
    n=max(1,round(w/1.21))
    for j in range(1,n):
        x=left+w*j/n
        a(x,y,d+.039,.012,t,.01,'938f86')
        a(x,y-t*.5-.052,h,.013,.006,depth-.033,SHADOW)
    for i in range(1,max(1,round(depth/.862))):
        a(mid,y-t*.5-.051,back+i*depth/round(depth/.862),w-.034,.009,.014,SHADOW)


def pier(a,x,w,low,high,d,back=.024,colour=STONE):
    """Limestone panel joints turn into the reveal on the same course."""
    t=high-low
    mid=(low+high)/2
    n=max(2,round(t/.735))
    joints(a,x,low,d,w,t,d-back,colour,n,max(1,round(w/1.43)))
    for q in (-1,1):
        u=x+q*(w*.5+.004)
        a(u,mid,(d+back)*.5,.011,t,d-back-.014,WALL)
        a(u,mid,d-.044,.019,t,.089,EDGE)
        for j in range(1,n):
            a(u+q*.008,low+t*j/n,(d+back)*.5,.012,.012,d-back-.098,'999991')


def shade(a,left,right,lo,pitch,count,d,span=.578):
    w=right-left
    mid=(left+right)*.5
    # Rounded outer lip on each blade and individual metal hangers.
    for j in range(count):
        y=lo+pitch*j
        a(mid,y,d-span/2,w,.077,span,'485156')
        a(mid,y+.011,d,w,.037,.04,'767d80')
        a(mid,y-.051,d-.017,w,.029,.062,'2c363c')
    n=max(2,round(w/2.273))
    top=lo+(count-1)*pitch
    for i in range(n+1):
        x=left+.112+(w-.224)*i/n
        a(x,(lo+top)/2,d-.185,.043,top-lo+.175,.048,'515c60')
        for y in (top,lo):
            a(x,y-.049,(d-.19)*.5,.041,.062,d-.236,'444c4f')


def portal(s):
    # 072, vertical silvery outer lip and a continuous high shadow box.
    # The two pairs of doors are at the established No. 53 threshold.
    a=Plane(s,EAST,FACE,0,1)
    for q in (-1,1):
        pier(a,q*3.927,.674,.008,11.685,3.22)
        a(q*3.573,5.731,1.964,.073,11.412,2.34,'656967')
        a(q*3.556,5.713,3.106,.054,11.379,.094,'c5c6c0')
    cap(a,-4.264,4.264,11.611,.56,3.223)
    # 072. Closed return boards behind the silver lip. Leave the clear
    # opening and the lower sliding bank on their own surveyed axes.
    a(0,11.30,1.687,7.061,.052,2.759,'47352b')
    for j in range(14):
        a(0,11.254,.423+.195*j,7.04,.061,.181,('855e43','916b4d','896344')[j%3])
    for q in (-1,1):
        a(q*3.507,5.738,1.924,.044,11.039,2.407,'92948e')
        for j in range(1,13):
            a(q*3.481,.163+.904*j,1.924,.014,.013,2.406,'686a67')
        a(q*3.469,5.748,.742,.057,11.052,.062,'545958')
    # The vertical framing from the high glass continues down either
    # side of the door bank. Keep a clear, symmetrical return at both jambs.
    w=4.351
    out=(7.076-w)*.5
    for q in (-1,1):
        u=q*(w+out)*.5
        curtain(a,u,.231,out,1,[.105,2.883,3.443],'9ba3a4')
        a(q*(w/2+.018),1.762,.356,.082,3.426,.187,'e1e0da')
    glass(a,'twoPairs',w,.047,2.879,3.454,.271)
    a(0,.036,.554,7.042,.069,.933,'bebbb1')
    a(0,3.498,.422,7.078,.124,.436,'8b9193')
    a(0,3.426,.494,7.041,.037,.244,'464c4c')
    # Behind a thin exterior lite stand the deeper vertical members.
    # No yellow head light or shelf across the clear middle.
    from entries80 import cc_east
    cc_east(a)
    front_lite(a)
    # F640. The central pair is backed by a warm grey vented panel
    # above the door rail. It stops at the outside silver posts.
    for j in range(4):
        u=(j-1.5)*1.42
        a(u,4.948,.677,1.345,2.622,.041,'c1b49b')
        a(u,10.434,.657,1.352,1.006,.053,'d8cbb3')
        for k in range(30):
            a(u,3.689+k*.087,.706,1.341,.027,.018,'9a8c73')
    for u in (-2.82,-1.42,0.,1.42,2.82):
        a(u,7.27,.745,.064,7.315,.031,'d4d5cd')
    a(0,6.283,.71,5.628,.061,.097,'b6b2a8')


def south_east(S,put,flat):
    # Use one shell instead of several overlapping interpretations of
    # the entrance. The large left-hand return ends on the low glass.
    flat['fwFin'][:]=[p for p in flat['fwFin'] if not (134<p[0]<199 and abs(p[2]+10.51)<.12)]
    flat['lantern'][:]=[p for p in flat['lantern'] if not (151<p[0]<203 and -8<p[2]<3)]
    s=S()
    a=Plane(s,0,FACE,0,1)
    # F658/672/685. Only the limestone wrap projects in front of
    # the glass. The pavilion itself continues west to the passage.
    cap(a,149.154,202.082,23.811,.471,4.677,-.163)
    # F623–657. A continuous low upstand sits behind the cantilever.
    # End it short of the stone coping. The larger plant rooms behind
    # this line are retained, including their original roof seams.
    a(174.721,24.587,1.321,50.251,2.134,.438,'c8c6be')
    panel(a,174.721,25.022,1.589,50.248,1.485,35,1,'d9d6cd')
    a(174.721,25.837,1.359,50.374,.171,.606,'e2dfd6')
    a(190.446,25.381,-.324,4.476,1.808,3.163,'cfcdc3')
    a(190.446,26.297,-.324,4.563,.085,3.287,'b6b4aa')
    for sign in (-1,1):
        a(174.721+sign*25.017,24.597,-1.332,.217,2.632,5.744,'bfbeb8')
    pier(a,149.531,.687,3.411,23.55,4.425)
    pier(a,152.475,3.491,3.543,23.54,3.631)
    cap(a,149.209,165.176,3.784,.458,3.579)
    pier(a,164.87,.655,3.76,15.117,3.745)
    cap(a,164.538,202.031,15.171,.462,3.745)
    # The mid-level slab turns back to the stone wall. The visible
    # soffit is a set of recessed bays, not an open black slot.
    lined_ceiling(a,164.56,202.01,14.854,.085,3.71,26,3,'c4b8a4')
    lined_ceiling(a,149.181,202.05,23.479,.08,4.62,37,4,'b5b2ac')
    # Silver-grey spandrel above the row of four continuous blades.
    # Narrow continuous dark clerestory recessed between the white
    # coping and the split limestone fascia. Preserve the plant room.
    panel(a,177.935,21.331,.438,47.248,1.824,31,1,'b7afa3')
    curtain(a,177.928,.237,47.231,32,[22.243,23.523],'586267')
    panel(a,177.935,15.784,.679,47.248,.763,31,1,'c8bead')
    a(201.621,23.213,2.323,.107,1.169,4.59,'d8d6cd')
    curtain(a,177.928,.422,47.231,32,[15.476,16.732,19.261,20.421],'667075')
    shade(a,154.359,201.523,16.784,.836,4,1.546,.862)
    # The shorter west return retains alternating glass and grey bands.
    for lower,upper in ((4.029,7.334),(9.246,13.383)):
        curtain(a,159.370,.48,10.178,3,[lower,lower+.675,upper],'747d80')
        shade(a,154.344,164.471,lower+.764,.83,3,1.499)
    for lo,hi in ((7.334,9.246),(13.383,15.472)):
        panel(a,159.365,(lo+hi)*.5,.513,10.195,hi-lo,3,1,'adaaa4')
    # Dark panes behind each return, uninterrupted by the old fins.
    curtain(a,157.094,.161,15.698,6,[.243,3.564],'697376')
    for l,r,count in ((165.217,175.008,4),(183.554,184.819,2)):
        curtain(a,(l+r)*.5,.219,r-l,count,[.153,3.591,6.271,9.719,11.907,14.89],'808a8a')
    # Split the narrow head light at the portal. The former full span
    # passed through both adjoining curtains and doubled their mullions.
    curtain(a,179.28,.219,8.514,6,[11.925,14.87],'79858b')
    # F623/640/657. Resolve each course in elevation *before* laying
    # out the glazing. Scaling the two endpoints of a transom separately
    # produced diagonal bars through both lights beside the door.
    curtain(a,193.383,.218,17.13,17,[12.421,14.87],'727b80')
    cap(a,184.817,201.961,12.179,.507,2.766)
    lined_ceiling(a,185.353,197.49,11.842,.827,2.751,11,2,'e3d2b4')
    pier(a,185.086,.532,.024,11.994,2.772)
    pier(a,199.277,3.496,.021,11.992,2.77)
    pier(a,201.759,.402,.026,12.069,2.742)
    cap(a,184.82,201.97,.244,.366,2.736)
    # IMG_9008/9009. Both solid bands run between the limestone
    # jambs. The head closes against the lined soffit above the blades.
    curtain(a,191.434,.529,12.168,13,[.412,1.438,2.465,3.493,4.602,6.454,
                                      7.269,8.081,8.895,9.705,11.961],'798284')
    for lo,hi in ((4.602,6.454),(9.705,11.842)):
        panel(a,191.434,(lo+hi)*.5,.791,12.168,hi-lo,13,1,'c7b69d')
        a(191.434,lo-.042,.885,12.168,.071,.269,'343f43')
    shade(a,185.358,197.484,6.485,.809,5,1.529,.817)
    # Outer narrow lights at both ends terminate inside the returns.
    curtain(a,201.29,.65,.51,1,[.398,4.317,8.186,11.921])
    curtain(a,150.311,.65,.844,1,[4.052,9.173,14.181,19.55,23.003])
    east_return(s)
    put('fw62East',s,172,-10,44)
    s=S()
    for j in range(4):
        x=154.8+j*5.3
        s.disk('384043',x,.337,-2.08,.083,.669,n=9)
        s.disk('d8d7ca',x,.637,-2.08,.085,.065,n=9)
    put('fw69PoolEdge',s,163,-2,24)
    s=S()
    # Four reflections in front of the three shared intermediate caps.
    for i in range(4):
        x=EAST-2.84+1.42*i
        quad(s,'698696',[(x+u,h,FACE+.716) for u,h in
             ((.024,3.591),(1.396,3.591),(1.396,10.936),(.024,10.936))])
    put('fw67GuardAtriumCenter',s,EAST,FACE,38)


# The setback at the west corner is visible in 068. Look east from
# the fountain to see the dark soffit run into the projecting bay.
WEST=69.599398817895
WALL_Z=-13.15
TREES=((45.496,-6.441),(51.149,-6.365),(57.685,-6.143),(63.273,-6.925),
       (75.523,-6.226),(81.14,-6.573),(87.409,-6.275),(94.627,-6.382),
       (101.307,-6.342),(108.961,-6.239),(114.707,-6.467))
BEDS=((42.238,55.617),(56.56,65.708),(73.534,93.818),(94.18,117.359))
FOLIAGE=('37432b','5a6435','6b7538','444431','696731','858343')


def dining_lights(a,l,r,d,count):
    # F672, 776, 786 and 796. Two ribbons with a folded aluminium reveal
    # at the top of each light. The roof and ground storey stay fixed.
    mid=(l+r)/2
    for lo,hi in ((4.46,7.078),(10.373,12.671),(16.084,18.448)):
        panel(a,mid,.5*(lo+hi),d+.091,r-l,hi-lo,count,1,'838786')
        a(mid,hi-.042,d+.134,r-l,.078,.103,'a0a49f')
        a(mid,lo+.045,d+.132,r-l,.069,.14,'4d5554')
        for k in range(1,count):
            a(l+k*(r-l)/count,(lo+hi)*.5,d+.119,.014,hi-lo-.126,.02,'545d5b')
    for lo,hi in ((7.08,10.373),(12.671,16.084)):
        curtain(a,mid,d,r-l,count,[lo,lo+.531,hi],'8b9290')
        pitch=(hi-lo-.694)/3
        for j in range(4):
            y=lo+.389+pitch*j
            a(mid,y,d+.477,r-l-.014,.089,.843,'6c7472')
            a(mid,y+.008,d+.897,r-l,.048,.039,'a2a9a4')
            a(mid,y-.057,d+.89,r-l-.013,.023,.052,'353f3e')
        for i in range(count+1):
            x=l+.065+(r-l-.13)*i/count
            for j in (0,3):
                a(x,lo+.346+pitch*j,d+.384,.044,.071,.702,'565c5b')
            a(x,(lo+hi)*.5,d+.68,.038,hi-lo-.309,.063,'787e7b')


def south_west(S,put,flat):
    from clearance67 import discard_sites
    from study69 import add_tree
    from wayfinding67 import logo, text
    # Preserve the central opening. The earlier door at 75.57 reads as
    # fixed glass, with its own jamb, like the adjacent recessed bays.
    s=S()
    a=Plane(s,0,WALL_Z,0,1)
    glass(a,'twoPairs',4.591,.047,2.718,3.322,.263,centre=WEST)
    for q in (-1,1):
        curtain(a,WEST+q*3.147,.211,1.66,1,[.128,2.711,3.336])
        a(WEST+q*4.018,1.778,.379,.084,3.517,.306,MULL)
    for l,r,n in ((56.315,WEST-4.061,7),(WEST+4.061,119.283,33)):
        curtain(a,(l+r)/2,.164,r-l,n,[.219,3.041,3.941],'7d8484')
        a((l+r)/2,.115,.213,r-l,.202,.287,'545957')
        for i in range(n+1):
            a(l+(r-l)*i/n,3.477,.256,.094,.851,.112,SHADOW)
    a(WEST,.035,.469,7.943,.066,.822,'c2bfb2')
    a(WEST,3.602,1.108,8.068,.221,2.336,'696e70')
    a(WEST,3.627,2.29,8.123,.117,.093,'bec1be')
    a(WEST,3.483,1.221,7.994,.043,2.128,'434746')
    # A continuous overhang with actual end returns instead of stacked
    # floating bands at every storey.
    cap(a,56.294,119.209,4.222,.478,3.601)
    cap(a,56.261,119.225,18.615,.484,3.727,-.075)
    put('fw62South',s,85,-11,44)
    piers=((56.928,1.218),(60.247,.841),(76.884,1.129),
           (91.774,1.134),(105.677,1.064),(118.738,.838))
    bays=[(x+.5*w,xx-.5*ww) for (x,w),(xx,ww) in zip(piers,piers[1:])]
    for j,(lo,hi) in enumerate(((0,3),(3,len(bays)))):
        s=S()
        a=Plane(s,0,WALL_Z,0,1)
        for i,(x,w) in enumerate(piers[lo:hi+int(hi==len(bays))],lo):
            if i in (2,3,4):
                pier(a,x,w,4.458,16.341,3.481,.021,'c9c9c5')
                panel(a,x,17.351,1.318,w,2.019,1,1,'838786')
            else:
                pier(a,x,w,4.458,18.477,3.57,.021,'dfded8')
        for l,r in bays[lo:hi]:
            n=max(1,round((r-l)/1.56))
            dining_lights(a,l,r,1.216,n)
        if j:
            # Thin reveals return along the short east side. The stone
            # jamb is carried on the existing column above door No. 52.
            side=Plane(s,119.38,0,1,0)
            for y in (4.225,18.615):cap(side,9.496,15.641,y,.477,.869,-.242)
            for z in (9.836,15.314):
                pier(side,z,.64,4.448,18.392,.828,-.26,'e0dfd9')
            dining_lights(side,10.156,14.994,.502,4)
        put(('fw67WestShade' if not j else 'fw69WestShadeReturn'),s,74+j*32,-11,44)
    s=S()
    a=Plane(s,0,-7.875,0,1)
    # 068, foreground return at the end beside the fountain.
    cap(a,40.487,56.305,4.225,.482,1.441,-.079)
    cap(a,40.48,56.335,18.615,.484,1.547,-.079)
    # F796, solid outer cheeks alternate with full-height dark
    # recesses. Leave the glass behind the three stone blades.
    for x,w in ((42.07,2.991),(47.45,4.452),(53.99,4.53)):
        pier(a,x,w,4.447,18.399,1.417)
    for left,right in ((43.581,45.225),(49.674,51.721)):
        curtain(a,(left+right)*.5,.214,right-left,2,[4.46,7.09,10.374,12.67,16.096,18.4])
    side=Plane(s,56.315,0,1,0)
    for h in (4.225,18.615):cap(side,6.483,9.69,h,.479,.776,-.3)
    pier(side,7.998,2.972,4.462,18.39,.723,-.04)
    put('fw69DiningCorner',s,51,-7,44)
    discard_sites(flat,lambda x,z:41.18<x<119.3 and -12.73<z< -4.906)
    for i,(x,z) in enumerate(TREES):
        add_tree(flat,3 if i in (1,4,8) else 4,x,z,
                 .997+.097*cos(i*1.924),i*2.413,'fwFineTree' if i!=9 else 'fw50Wash')
    # 072, name panel, on the same side as the whitewashed trunk.
    # Keep the front and the narrower English return visible on approach.
    s=S()
    a=Plane(s,74.313,-5.921,-1,0)
    # 648. This folded panel carries the street name below the Chinese
    # building name. The English return continues past the recessed face.
    a(0,.884,0,.705,1.768,.143,'777974')
    a(0,1.801,0,.741,.038,.201,'999c96')
    a(0,1.637,.164,.693,.308,.089,'bebeb7')
    a(0,1.475,.135,.693,.012,.094,DARK)
    logo(a,-.214,1.602,.213,.145)
    a(0,1.331,.091,.693,.27,.04,'b4b6b2')
    a(.26,.661,.091,.173,1.07,.04,'b4b6b2')
    a(-.0865,.661,.08,.520,1.07,.017,'a8aba8')
    a(-.0865,1.194,.102,.520,.009,.034,'d1d1c9')
    a(.171,.662,.102,.009,1.06,.034,'c2c3bc')
    text(a,-.145,1.329,.118,'社区中心',.321,.081,'163560')
    text(a,.291,.944,.119,'COMMUNITY CENTER',1.042,.067,'183859',True)
    text(a,-.021,1.074,.095,'博学大道',.218,.051,'183859')
    text(a,-.035,1.019,.095,'Academic Avenue',.246,.031,'183859')
    put('fw69SouthName',s,74,-6,24)
    # Low narrow-leaf yellow-green plants in front. In the recess the
    # shrubs have sparse upright stems. No fence spanning the entrance.
    for j,(l,r) in enumerate(BEDS):
        x=(l+r)/2
        s=S()
        soil= -7.701 if j==0 else -9.534
        tile(s,'5d5039',x,.021,(soil-5.26)/2,r-l,-5.26-soil)
        hedge(s,(l,-5.778),(r,-5.778),.964,.364,722+j,FOLIAGE)
        if j:
            hedge(s,(l,-8.946),(r,-8.946),1.058,.702,726+j,
                 ('3e4025','55502a','646334','434126','535828','706a3c'))
        put('fw69DiningBed'+str(j),s,x,-7,51)
        s=S()
        hedge(s,(l,-5.778),(r,-5.778),.964,.364,722+j,FOLIAGE,True)
        if j:hedge(s,(l,-8.946),(r,-8.946),1.058,.702,726+j,low=True)
        put('farfw69DiningBed'+str(j),s,x,-7,51)
        if not j:continue
        for low,prefix in ((False,''),(True,'far')):
            s=S()
            rng=Random(615+j)
            for i in range(max(2,int((r-l)*1.665))):
                u=l+.218+i*.592
                v=-7.814+rng.uniform(-.282,.36)
                h=.317+.227*sin(i*.61)+.218*rng.random()
                for k in range(4 if low else 15):
                    s.leaf(rng.choice(('b49965','806d47','9f834a','9e884d','90814c')),
                           (u,.02,v),k*2.404+i,.43*rng.random()+.135,h*rng.uniform(.66,1.28),
                           .042 if low else .017,.017)
                if low:continue
                h=rng.uniform(.73,1.612)
                p=(u,.528,-8.983)
                for k in range(4):
                    stem=(u+rng.uniform(-.351,.346),h+rng.uniform(-.162,.31),-9.32+rng.random()*.698)
                    s.reed('604a34',p,stem,.013,4)
                    for m in range(3):
                        off=.173*rng.random()-.075
                        tip=stem[0]+off,stem[1]+.124+.13*rng.random(),stem[2]+.231*sin(k*2.782+i)
                        s.reed('6e5139',stem,tip,.007,3)
                        s.leaf(rng.choice(FOLIAGE),tip,k+m*2.4+i,.117,.081,.033,.01)
            put(prefix+'fw69Understorey'+str(j),s,x,-8,51)
    s=S()
    for x in (65.331,74.689):
        s.disk('3d4644',x,.237,-5.471,.065,.482,n=10)
        s.disk('d8d7bb',x,.452,-5.471,.073,.069,n=10)
        s.disk('3e423f',x,.496,-5.471,.076,.028,n=10)
    put('fw69BedLips',s,70.,-5.5,24)


def blocks(mask,x,z):
    for l,r in BEDS:
        mask[(x>l-.066)&(x<r+.066)&(z< -5.171)&(z>(-7.821 if l<50 else -9.652))]=0
    mask[(abs(x-WEST)<3.57)&(z> -12.274)&(z< -5.014)]=1
    mask[(x-119.055)**2+(z+10.559)**2<.704**2]=0
    # The tall stone sides of the other portal reach the ground.
    mask[(abs(abs(x-EAST)-3.922)<.59)&(z> -10.542)&(z< -7.067)]=0
    mask[(x>184.591)&(x<202.032)&(z> -10.542)&(z< -7.609)]=0


def surfaces(lawn,street,uv):
    for l,r in BEDS:
        lawn.rectangle((uv(l,-7.728 if l<50 else -9.543),uv(r,-5.255)),255)
        street.rectangle((uv(l,-7.728 if l<50 else -9.543),uv(r,-5.255)),0)


def heights(grid):
    for j in range(-52,-20):
        h=round(52-.45*(j+21))
        for i in range(264,294):grid[8192*i+j]=h


def link(S,put):
    # 069, 073. The west column is directly under the stone projection.
    # Keep the line to door 52 and the opposite building open.
    s=S()
    a=Plane(s,119.38,0,1,0)
    s.disk('999d9c',119.055,2.041,-10.559,.34,4.056,n=18)
    s.disk('848886',119.055,.175,-10.559,.367,.183,n=18)
    s.disk('404749',119.055,3.923,-10.559,.356,.183,n=18)
    # A narrow return surrounds the floor-to-ceiling glazing on either
    # side of the accessible leaf without placing a bar over the door.
    for lo,hi in ((13.233,13.737),(15.803,25.347)):
        curtain(a,(lo+hi)/2,.139,hi-lo,max(1,round((hi-lo)/1.374)),
                [.119,3.121,4.145,8.472,10.124],'899090')
    curtain(a,14.77,.126,2.043,2,[3.206,4.145,8.472,10.124],'8d9595')
    a(14.764,3.209,.283,2.168,.063,.451,'717674')
    b=Plane(s,129.931,0,-1,0)
    # The bright masonry is farther back than the glazed corner.
    # Horizontal joints continue to the edge behind the silver return.
    pier(b,-22.178,8.061,.271,10.174,.328,.04,'c7c4b9')
    curtain(b,-16.148,.183,3.921,3,[.373,3.123,4.313,9.844,10.184],'9da4a3')
    b(-18.148,5.224,.407,.101,9.879,.208,'d5d5cb')
    # 074, two separate elements. Keep the handrail by the wall.
    link_details(s)
    s.reed('d2d2cd',(129.556,.798,-16.162),(128.91,.798,-15.774),.031)
    s.reed('b2b4b2',(128.91,.798,-15.774),(128.31,.798,-16.946),.031)
    s.reed('b2b4b2',(128.31,.798,-16.946),(128.31,.264,-16.946),.031)
    put('fw62Link',s,124,-19,44)
    # Two bands of frit are behind the silver jambs, one at sill height
    # and one just below the cap. They never extend into the plaza.
    s=S()
    for z in (-14.173,-25.284):
        # Ten bays, matching the modelled silver noses on the link.
        for i in range(10):
            x=119.404+1.0512*(i+.5)
            for y,h in ((11.03,.525),(14.571,.506)):
                quad(s,'9ba5a8',[(x+v,y+t*h,z) for v,t in
                     ((-.492,-.5),(.492,-.5),(.492,.5),(-.492,.5))],both=True)
    put('fw67LinkMask',s,124.65,-19.72,29)
