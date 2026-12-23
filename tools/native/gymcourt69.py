"""Planting, pedestrian surfaces and water beside the sports hall, 3644–3729."""
from math import hypot,pi,cos,sin,sqrt,ceil
from random import Random
import numpy as np
from survey_parts52 import Plane,box,tile,quad,tone
from hall69 import SOUTH,EAST,WEST,FORECOURT
from trackgarden69 import SHRUB,LIMES,sprig

# The roof photo resolves a nearly square pond, not a strip across the
# footway. Place the whole nozzle assembly as a unit to retain its pitch.
POOL_X,POOL_Z=371.594,6.119
POOL_RX,POOL_RZ=4.506,4.633
SCALE_X,SCALE_Z=POOL_RX/6.95,POOL_RZ/3.56
PROMENADE=-3.978
SIDE=216.631
OUTER=382.857
PATH_END=384.679
EAST_OPEN=(-22.053,-18.085)
WEST_OPEN=(-23.508,-19.031)
NORTH_OPEN=(236.477,243.426)


def pool_plan(doc):
    for node in doc['nodes']:
        name=node.get('name','')
        if not name.startswith('SC | East plaza | '):continue
        centre=node['translation']
        centre[0]=POOL_X+(centre[0]-371.95)*SCALE_X
        centre[2]=POOL_Z+(centre[2]+.32)*SCALE_Z
        if 'nozzle' not in name:
            node['scale'][0]*=SCALE_X
            node['scale'][2]*=SCALE_Z


def basin(S,put):
    # 3663/64. Polished charcoal stone, flush drainage band and mitred
    # corner divides. In daylight the jets wait for a tap.
    s=S()
    for q in (-1,1):
        z=POOL_Z+q*POOL_RZ
        x=POOL_X+q*POOL_RX
        box(s,'272b2d',POOL_X,.169,z,2*POOL_RX+.157,.336,.16)
        box(s,'444848',POOL_X,.343,z,2*POOL_RX+.169,.026,.177)
        box(s,'272b2d',x,.169,POOL_Z,.16,.336,2*POOL_RZ-.158)
        box(s,'444848',x,.343,POOL_Z,.177,.026,2*POOL_RZ-.157)
        for i in range(19):
            u=(i-9)*.471
            box(s,'595d5b',POOL_X+u,.168,z+q*.081,.009,.337,.006)
            box(s,'595d5b',x+q*.081,.168,POOL_Z+u,.006,.337,.009)
        box(s,'303537',POOL_X,.232,POOL_Z+q*2.161,5.492,.102,.124)
        box(s,'303537',POOL_X+q*2.683,.232,POOL_Z,.125,.102,4.218)
        for k in (-1,1):
            base=POOL_X+q*2.686,POOL_Z+k*2.163
            tip=x,POOL_Z+k*POOL_RZ
            nx=(tip[0]-base[0]);nz=(tip[1]-base[1]);l=hypot(nx,nz)
            b=Plane(s,*base,-nz/l,nx/l)
            b(l*.5,.242,0.,l,.128,.128,'4a4b4a')
            b(l*.5,.307,0.,l,.006,.117,'777c79')
    from detail79 import gym_windows
    sill=S()
    gym_windows(sill)
    put('fw79Hall',sill,356.51,-9.19,28)
    put('fw68Basin',s,POOL_X,POOL_Z,28)


# 3688–3702 looking west, and the reverse pass in 3683–87. The door
# breaks both the row of trees and the timber coping. Tree sites use
# centre marks, independent of the shadow or the apparent canopy edge.
WEST_TREES=(225.659,232.213,239.488,246.147,253.661,259.859,266.497)
EAST_TREES=(298.176,304.948,311.273,318.433,325.211,331.832,
            338.484,345.503,352.246,358.642,365.235,371.738,378.216)
TREES=(
    *((x,-5.71-.178*cos(i*1.784),4,(1.117,.974,1.036,1.147)[i%4]) for i,x in enumerate(WEST_TREES)),
    *((x,-5.963+.228*cos(i*1.724),4 if i%3 else 3,.94+.116*cos(i*1.664))
      for i,x in enumerate(EAST_TREES)),
    (219.142,-4.937,4,1.122),(218.171,-10.596,0,.891),(219.386,-15.239,0,.889),
    (220.586,-27.968,4,.938),(218.387,-32.155,0,1.063),(218.811,-39.238,0,.97),
    (218.342,-44.989,4,1.061),(220.04,-50.467,3,.872),
    (222.857,-49.873,0,.831),(234.604,-51.472,4,1.027),(244.993,-52.01,5,1.17),
    # Two strips flank the footway in 3647–53. Leave the corner
    # opening for the ramp sign and the wider end bay for the door.
    (382.481,-8.389,4,.951),(382.392,-15.34,4,1.076),(382.391,-26.162,4,1.024),
    (382.519,-32.833,4,1.133),(382.469,-40.717,4,.924),
    (385.822,-10.661,4,1.015),(385.714,-16.223,4,1.091),(385.73,-22.686,4,1.027),
    (385.663,-29.347,4,1.079),(385.777,-35.388,4,.993),(385.634,-41.473,4,.942))
LAMPS=((268.794,-5.482,-pi*.5),(306.664,-5.476,-pi*.5),(349.268,-5.444,-pi*.5),
       (218.135,-17.212,pi),(385.952,-32.256,pi),(385.878,-12.945,pi))
PARK_LAMP=(222.425,-58.845)
SITES={(t[0],round(t[1],3)) for t in (*TREES,*LAMPS)}|{PARK_LAMP}
# Locations of paving edge, rather than the shade cast by the row of trees.
SEATS=((226.641,232.418,False),(234.676,244.052,True),(247.631,252.637,False),
       (256.273,264.527,True),(266.674,270.43,False),
       (294.763,301.432,False),(303.457,311.616,True),(315.817,320.106,False),
       (322.474,329.941,False),(332.985,341.493,True),(343.12,345.736,False))


def borders(x,z):
    return (x>SIDE)&(z< -3.978)&(x<383.227)&(z> -53.979)


def surfaces(lawn,street,uv):
    def rect(a,b,c,d,grass=False):
        lawn.rectangle([uv(a,b),uv(c,d)],255 if grass else 0)
        street.rectangle([uv(a,b),uv(c,d)],0)
    rect(211.89,-54.61,223.079,1.183)
    rect(212.37,-10.17,387.431,16.444)
    rect(214.213,-58.135,259.107,-46.671)
    rect(SIDE,-49.586,224.841,WEST_OPEN[0],True)
    arc=[uv(221.016-4.385*cos(i*pi/64),-49.586-4.385*sin(i*pi/64)) for i in range(33)]
    lawn.polygon(arc+[uv(224.834,-53.971),uv(224.834,-49.586)],255)
    rect(221.016,-53.963,236.488,-46.524,True)
    rect(243.355,-53.947,247.999,-47.311,True)
    rect(247.999,-50.478,249.512,-47.31,True)
    rect(249.512,-48.318,258.949,-47.25,True)
    rect(256.088,-50.178,258.671,-48.318,True)
    rect(222.928,-60.448,247.018,-58.081)
    rect(249.512,-50.813,256.088,-48.318)
    rect(SIDE,WEST_OPEN[1],228.493,PROMENADE,True)
    rect(224.527,-9.781,FORECOURT[0],PROMENADE,True)
    rect(FORECOURT[1],-9.811,381.902,PROMENADE,True)
    rect(219.61,.604,270.991,12.185,True)
    rect(275.122,.604,365.677,12.185,True)
    rect(380.474,-44.314,386.947,1.315)
    for back,front in ((-43.53,EAST_OPEN[0]),(EAST_OPEN[1],PROMENADE)):
        rect(381.554,back,383.229,front,True)
        rect(PATH_END,back,386.675,front,True)
    rect(380.291,-45.618,382.257,-42.992,True)
    from plaza69 import surfaces as verge
    verge(lawn,street,uv)


def blocks(mask,x,z):
    # Apply after the old east plaza rectangle. The photo puts the pool in
    # the end of the lawn, leaving a second through walk in front of the seats.
    mask[(x>211.073)&(x<386.669)&(z>PROMENADE)&(z<12.596)]=1
    mask[(abs(x-POOL_X)<POOL_RX+.334)&(abs(z-POOL_Z)<POOL_RZ+.376)]=0
    mask[(x>211.642)&(x<222.974)&(z> -54.886)&(z< -3.692)]=1
    mask[(x>380.41)&(x<386.862)&(z> -43.244)&(z< -3.986)]=1
    # The planted banks are not walks. Keep the entrances and the
    # wide sight line down the walk along their full lengths.
    mask[(x>216.611)&(x<380.615)&(z>PROMENADE-6.06)&(z<PROMENADE+.183)]=0
    corner=(x>216.452)&(x<221.01)&(z< -49.526)&(z> -54.17)
    mask[(x>216.611)&(x<224.88)&(z> -49.586)&(z< -9.71)]=0
    mask[corner&((x-221.016)**2+(z+49.586)**2<4.481**2)]=0
    mask[(x>221.007)&(x<236.499)&(z> -54.117)&(z< -46.48)]=0
    mask[(x>243.386)&(x<248.041)&(z> -53.993)&(z< -47.305)]=0
    mask[(x>248.041)&(x<258.051)&(z> -51.004)&(z< -47.271)]=0
    mask[(abs(x-222.425)<.286)&(abs(z+58.845)<.278)]=0
    mask[(x>380.29)&(x<386.871)&(z> -44.01)&(z< -3.946)]=0
    mask[(x>383.212)&(x<384.783)&(z> -46.309)&(z< -3.916)]=1
    mask[(x>FORECOURT[0]+.135)&(x<FORECOURT[1]-.116)&(z> -8.991)&(z< -3.541)]=1
    mask[(x>266.86)&(x<276.064)&(z> -11.609)&(z< -8.674)]=1
    mask[(x>271.996)&(x<273.612)&(abs(z+9.05)<.55)]=0
    mask[(x>SOUTH+4.956)&(x<SOUTH+7.097)&(abs(z+7.998)<1.037)]=0
    mask[(x>380.951)&(x<387.522)&(z>EAST_OPEN[0]+.164)&(z<EAST_OPEN[1]-.123)]=1
    mask[(x>215.33)&(x<223.68)&(z>WEST_OPEN[0]+.238)&(z<WEST_OPEN[1]-.177)]=1
    mask[(x>NORTH_OPEN[0]+.217)&(x<NORTH_OPEN[1]-.189)&(z> -54.63)&(z< -46.941)]=1
    # The two handrails are hard edges, both ends remain open.
    mask[(x>257.945)&(x<279.)&(z> -53.987)&(z<REAR-.154)]=1
    for rail in (RAMP_FRONT,RAMP_BACK):
        mask[(x>RAMP0-.14)&(x<RAMP1+.046)&(abs(z-rail)<.189)]=0
    mask[(x>RAMP0+.12)&(x<RAMP1)&(z>RAMP_BACK)&(z<REAR+.169)]=0
    mask[(x>LAND[0]-.136)&(x<LAND[1]+.139)&(z>REAR-.613)&(z<REAR+.254)]=0
    mask[(x>LAND[1]-.083)&(x<LAND[1]+.134)&(z>REAR-5.098)&(z<REAR+.188)]=0
    from plaza69 import blocks as planted
    planted(mask,x,z)
    for a,b in ((381.379,-44.226),(382.455,-23.138),(218.552,-58.997),(257.588,-48.955),(269.966,-4.938),(379.288,-4.658)):
        mask[(abs(x-a)<.507)&(abs(z-b)<.863)]=0


def heights(grid):
    # Make the collision height rise continuously through the visible
    # low nosings. All other approach grid cells are on the paving plane.
    for i in range(1037,1112):
        x=i*.25
        if x>LAND[1]:continue
        h=27+384*min(1.,max(0.,(x-RAMP0)/(RAMP1-RAMP0)))
        for j in range(-210,-185):
            z=j*.25
            if x<RAMP1 and RAMP_FRONT-.11<z<RAMP_BACK+.092:
                grid[i*8192+j]=round(h)
            if x>=RAMP1:
                grid[i*8192+j]=round(4+407*min(1.,max(0.,(z-REAR+5.986)/1.112)))
    for i in range(1519,1539):
        for j in range(-86,-73):
            if abs(j*.25-EAST)<1.602:
                grid[i*8192+j]=round(4+242*min(1.,max(0.,(381.947-i*.25)/1.227)))
    for i in range(879,900):
        for j in range(-93,-76):
            grid[i*8192+j]=round(4+91*min(1.,max(0.,(i*.25-222.254)/.498)))
    for i in range(948,972):
        for j in range(-201,-185):
            grid[i*8192+j]=round(4+312*min(1.,max(0.,(j*.25+49.80)/.811)))


def install(S,put,flat):
    seating(S,put)
    slopes(S,put)
    end_beds(S,put)
    south_beds(S,put)
    gallery_beds(S,put)
    west_beds(S,put)
    parking(S,put,flat)
    northern_sward(S,put)
    directories(S,put)
    import plaza69
    plaza69.install(S,put,flat)
    from clearance67 import discard_sites
    from study69 import add_tree
    def area(x,z):
        return (216.24<x<386.983 and -54.528<z<.493 and
            (x<260.079 or x>380.015 or z> -10.144))
    # Keep the line of small shoots at the foot of the low windows.
    sprouts={k:[r for r in flat[k] if 342.<r[0]<370.27 and -8.6<r[2]<-8.4] for k in ('fw43Root0','fw43Root1')}
    discard_sites(flat,area)
    # 3714/16/18: deciduous stem behind the empty holders. Keep the
    # single whitewashed tree next to the court fence in 3721.
    discard_sites(flat,lambda x,z: (243.5<x<246. or 250.5<x<259.5) and -64.<z<-62.2)
    add_tree(flat,4,244.746,-62.915,1.043,1.249,'fwLime')
    for key,rows in sprouts.items():flat[key].extend(rows)
    for i,(x,z,family,k) in enumerate(TREES):
        x,z=round(x,3),round(z,3)
        # Fit a tripod inside the root bed. The foot on the side of a
        # seat points towards the wall instead of the wooden coping.
        t=round(2.399*i,3)
        if x>381.8:
            if x<383.2:
                t=round(pi/2,3)
                k=min(.831,k)
            else:t=round(pi*1.5,3)
        elif z> -7.:
            t=round(pi,3)
        mode='fw50Wash' if family==2 or (z< -47. and x>235) else 'fwLime'
        add_tree(flat,family,x,z,k,t)
        trunk=flat['canopy'+str(family)][-1]
        if x<381 and z> -49.54:
            outside=[]
            for j in range(3):
                a=2*pi*j/3+t
                outside.append(rise(x+.786*k*sin(a),z+.786*k*cos(a)))
            trunk[1]=round(max(0.,min(outside+[rise(x,z)])-.043),3)
        flat[mode].append(trunk.copy())
    for x,z,t in LAMPS:flat['fwWhiteLamp'].append([x,0,z,1,t])
    for k in ('grass','ginkgo','v38Grass','v41GrassEdge','fwBorder0','fwBorder1','fwBorder2'):
        if k in flat:flat[k][:]=[r for r in flat[k] if not area(r[0],r[2])]


def seating(S,put):
    """3683/87 and 3695–98. Seat fronts roll down. Only some slats
    turn up at the back. Preserve the stone intervals at both ends."""
    s=S()
    for start,end in ((224.421,FORECOURT[0]),(FORECOURT[1],345.918)):
        x=(start+end)/2
        box(s,'555654',x,.144,PROMENADE-.266,end-start,.328,.535)
        last=start
        for l,r,_ in SEATS:
            if l<start or r>end:continue
            if l>last:
                count=ceil((l-last)/1.43)
                w=(l-last)/count
                for j in range(count):
                    xx=last+w*(j+.5)
                    box(s,'76797b',xx,.227,PROMENADE-.234,w-.009,.211,.518)
                    box(s,'919496',xx,.346,PROMENADE-.234,w-.009,.044,.518)
            last=r
            box(s,'393836',(l+r)/2,.231,PROMENADE-.288,r-l-.073,.295,.585)
        box(s,'76797b',(last+end)/2,.234,PROMENADE-.234,end-last,.256,.518)
        left=start if start>291 else end-.16
        box(s,'777977',left+.081,.156,-6.331,.162,.35,3.746)
        box(s,'8c8d8b',left+.081,.331,-6.336,.187,.022,3.761)
    for start,end in ((345.927,378.671),(218.787,224.411)):
        n=round((end-start)/1.348)
        for j in range(n):
            x=start+(end-start)*(j+.5)/n
            box(s,'64686a',x,.092,PROMENADE-.057,(end-start)/n-.008,.188,.124)
            box(s,'898888',x,.193,PROMENADE-.057,(end-start)/n-.008,.014,.124)
    put('fw69BenchKerb',s,301,-5.16,28)
    hues=('9e684b','ac7852','935b36','b38660','a5613e','b67d59')
    for low in (True,False):
        for g in range(2):
            s=S()
            for k,(a,b,wave) in enumerate(SEATS):
                if (a>FORECOURT[0])!=g:continue
                n=round((b-a)/(.283 if low else .112))
                for j in range(n):
                    u=(j+.5)/n
                    x=a+u*(b-a)
                    w=(b-a)/n-(.009 if low else .014)
                    back=.324*max(0.,1-((u-.52)/.361)**2)**2 if wave else 0.
                    # D and Y coordinates of one laminated timber strip.
                    profile=[(.123,.174),(.121,.371),(.089,.434),(.019,.463),
                             (-.296,.463),(-.618,.461+back),(-.621,.369+back),(-.312,.371),
                             (.026,.366),(.036,.174)] if low else [
                        (.103,.162),(.129,.184),(.129,.349),(.121,.388),(.098,.424),
                        (.061,.448),(.016,.463),(-.091,.467),(-.297,.464),
                        (-.393,.461+.054*back),(-.481,.461+.224*back),
                        (-.568,.458+.699*back),(-.609,.455+back),(-.637,.443+back),
                        (-.648,.397+back),(-.628,.368+back),(-.581,.368+.679*back),
                        (-.444,.371+.113*back),(-.298,.37),(.019,.37),(.033,.175)]
                    points=[];colors=[];faces=[]
                    color=hues[(j*151+k*7+j//3)%len(hues)]
                    for i,(d,y) in enumerate(profile):
                        gain=.913+.096*min(1,max(.0,(y-.29)/.14)) if i<len(profile)*.6 else .537
                        points.extend(((x-w*.5,y,PROMENADE+d),(x+w*.5,y,PROMENADE+d)))
                        colors.extend([tone(color,gain)]*2)
                        p=i*2;q=(p+2)%(2*len(profile))
                        faces.extend(((p,p+1,q+1),(p,q+1,q)))
                    # The two ends of the curved lip remain opaque from below.
                    for i in range(1,len(profile)-1):
                        faces.extend(((0,2*i,2*i+2),(1,2*i+3,2*i+1)))
                    s.facet(points,colors,faces)
            put(('far' if low else '')+'fw69GalleryOak'+str(g),s,321 if g else 248,PROMENADE,25)


# 3726–28, north access. u is positive to the right in the photograph.
RAMP0,RAMP1=259.352,270.789
RAMP_FRONT,RAMP_BACK=-51.522,-49.294
LAND=(270.789,277.873)
REAR=-46.313


def north_ramp(S,put):
    from fronts51 import glass
    s=S()
    pane=S()
    x=(LAND[0]+LAND[1])/2
    a=Plane(s,x,REAR,0,-1)
    glass(a,'twoPairs',4.363,.422,3.134,3.697,.211)
    for q in (-1,1):
        a(2.861*q,2.037,.132,1.349,3.334,.074,'414c52')
        a(2.861*q,1.763,.191,1.319,2.669,.043,'384349')
        a(2.861*q,3.154,.238,1.359,.046,.098,'8c999b')
        a(3.509*q,2.065,.203,.071,3.287,.121,'919598')
        a(2.867*q,.215,.158,1.334,.431,.226,'626464')
    # Real sloping surface and end returns. Do not stack tread boxes
    # under the glass or turn the rail itself into a wall.
    def level(u):
        return .027+.384*min(1.,max(0.,(u-RAMP0)/(RAMP1-RAMP0)))
    count=12
    v=RAMP_FRONT
    for j in range(count):
        l=RAMP0+(RAMP1-RAMP0)*j/count
        r=RAMP0+(RAMP1-RAMP0)*(j+1)/count
        h,k=level(l),level(r)
        for d in (RAMP_FRONT,RAMP_BACK):
            quad(s,'9d9d95',[(l,0,d),(r,0,d),(r,k,d),(l,h,d)],both=True)
        for d in (RAMP_FRONT,RAMP_BACK):
            s.reed('8a8a81',(l,h+.029,d),(r,k+.029,d),.032,6)
        edge=RAMP_BACK
        quad(s,('c6c3ba','cecbc2','c8c6bc')[j%3],
             [(l,h,v),(l,h,edge),(r,k,edge),(r,k,v)],both=True)
        if j:s.reed('7f7d76',(l,h+.001,v),(l,h+.001,edge),.004,4)
        if j in (0,count-1):
            b=RAMP0 if j==0 else RAMP1
            quad(s,'c7c6ba',[(b,0,v),(b,level(b),v),(b,level(b),edge),(b,0,edge)],both=True)
    for d in (RAMP_FRONT+.053,RAMP_BACK-.061):
        for j in range(count+1):
            u=RAMP0+(RAMP1-RAMP0)*j/count
            y=level(u)
            s.reed('8c8f8a',(u,y,d),(u,y+.923,d),.024,8)
            s.disk('797a74',u,y+.061,d,.051,.123,n=9)
            if j==count:continue
            l=u+.027
            r=u+(RAMP1-RAMP0)/count-.027
            quad(pane,'91afa8',[(q,level(q)+h,d+.005) for q,h in
                ((l,.094),(r,.094),(r,.87),(l,.87))],both=True)
            s.reed('82a69a',(l,level(l)+.872,d+.006),(r,level(r)+.872,d+.006),.007,4)
        for y in (.678,.93):
            s.reed('a8acab',(RAMP0,level(RAMP0)+y,d),(RAMP1,level(RAMP1)+y,d),.026,9)
    w=LAND[1]-LAND[0]
    for j in range(3):
        h=.137*(3-j)
        depth=4.974+.371*j
        a(0,h*.5-.006,depth*.5+.225,w-.004,h-.009,depth-.45,'b2b2a8')
        for i in range(8):
            a(w*((i+.5)/8-.5),h-.002,depth-.173,w/8-.008,.02,.364,'d8d5cc')
        a(0,h-.016,depth-.017,w,.043,.047,'cdcbc3')
        a(0,h+.008,depth-.068,w-.015,.008,.031,'797b76')
    for j in range(6):
        for i in range(8):
            a(w*((i+.5)/8-.5),.404,.65+j*.718,w/8-.009,.016,.709,'c6c4b9')
    a(0,.415,1.11,3.424,.013,1.24,'42433e')
    for i in range(3):a(0,.412,4.454+.031*i,w-.015,.004,.012,'a9a699')
    put('fw69SportsRamp',s,268.,-49.9,38)
    put('fw67GuardSportsRamp',pane,265.,-50.45,28)


# Ground, 3655–3703. The soil behind the curved seats slopes up to
# the gallery at the west. The east bank is lower and patchy at the piers.
COPPER=('342819','673929','8d5131','512f25','9b4f2d','ac623d')
INK=('212c1c','334422','617139','283720','526a32','647537')
SPRING=('454c2a','5c6534','9a9d47','6f7839','bbbe65','adb752')


def rise(x,z):
    def sat(a):return min(1.,max(0.,a))
    if x<224.421:
        # The beds on either side of the door taper to the paving.
        t=min(sat((x-SIDE)/2.27),sat((223.23-x)/1.74) if z< -15.11 else 1.)
        end=min(sat((z+50.022)/2.72),sat((-4.024-z)/2.11))
        gate=sat(max(-23.537-z,z+19.026)/1.427)
        return .023+t*end*gate*(.384+.048*cos(x*1.16+z*.632)+.093*sin(z*.592))
    if x<FORECOURT[0]:
        t=min(sat((x-224.42)/1.418),sat((FORECOURT[0]-x)/5.13))
        spread=sat((-z-4.519)/4.145)*sat((z+14.285)/3.53)
        return .031+(.204+.348*t)*sat((z+14.26)/1.901)*sat((-z-4.01)/1.17)+t*spread*.188
    t=min(sat((x-294.041)/2.996),sat((380.292-x)/2.694))
    edge=sat((z+9.731)/2.139)
    b=sat((-4.016-z)/1.031)*edge
    return .025+b*(.037+t*(.35 if x<344.816 else .155))*(1.+.09*cos(x*2.11-z)+.041*sin(z*7.))


def make_soil(s,x0,z0,x1,z1,n,m,shade):
    # Share the edge vertices and colour the earth beneath the branching
    # plants. Raised sides turn down to grade, even in a low camera view.
    pts=[];colors=[];faces=[]
    for i in range(n+1):
        x=x0+(x1-x0)*i/n
        for j in range(m+1):
            z=z0+(z1-z0)*j/m
            h=rise(x,z)
            pts.append((x,h,z))
            k=.937+.057*cos(x*5.291+z*2.041)+.043*sin(x*1.239-z*4.331)
            colors.append(tone(shade,1.)*k)
            if i*j:
                a=len(pts)-1
                faces.extend(((a-m-2,a-m-1,a),(a-m-2,a,a-1)))
    s.facet(pts,colors,faces)
    for line in (list(range(m+1)),list(range(n*(m+1),(n+1)*(m+1))),
                 list(range(0,(n+1)*(m+1),m+1)),list(range(m,(n+1)*(m+1),m+1))):
        for i,j in zip(line,line[1:]):
            a,b=pts[i],pts[j]
            quad(s,shade,[a,b,(b[0],-.013,b[2]),(a[0],-.013,a[2])],.673,True)


def slopes(S,put):
    s=S()
    for a,b in ((-49.733,WEST_OPEN[0]),(WEST_OPEN[1],-4.124)):
        make_soil(s,SIDE,a,223.22,b,17,ceil((b-a)/.442),'6f613f')
    make_soil(s,223.22,-14.147,224.421,-4.124,4,29,'655837')
    put('fw69CourtWestBank',s,220.,-22.,51)
    s=S()
    make_soil(s,224.421,-14.104,267.101,-4.426,103,24,'625436')
    make_soil(s,267.101,-9.397,FORECOURT[0]-.081,-4.426,10,14,'74613d')
    put('fw69CourtOakBank',s,246.,-8.4,51)
    s=S()
    make_soil(s,FORECOURT[1]+.079,-7.785,338.322,-4.393,106,11,'706441')
    make_soil(s,338.322,-9.214,345.824,-4.392,20,13,'725e40')
    make_soil(s,345.824,-9.211,378.687,-4.079,79,14,'786947')
    put('fw69CourtEastBank',s,340.,-6.,51)


def thicket(s,x,z,u,v,base,width,height,seed,palette,low,other=None):
    """An irregular bank of small leaves. Mixes the green and rusty
    tips in 3648, without changing the planting line or walk clearance."""
    length=hypot(x-u,z-v)
    segments=max(1,round(length/.322))
    dx,dz=(u-x)/length,(v-z)/length
    for i in range(segments):
        rng=Random(317*seed+31*i)
        a=(i+.5)*length/segments
        b=rng.uniform(-.108,.108)*width
        px,pz=x+a*dx+b*dz,z+a*dz-b*dx
        row=other if other and sin(seed*.178+1.789*a)+rng.uniform(-.49,.51)>.17 else palette
        r=min(.609,width*.552)*rng.uniform(.851,1.211)
        h=height*(.904+.141*sin(seed+2.9*a)+rng.uniform(-.064,.086))
        y=base(px,pz)
        angle=rng.uniform(-pi,pi)
        s.bough((px,y+h*.399-.018,pz),r,h*.613,row[0],row[1],row[2],angle,True)
        if low:continue
        for j in range(3):
            f=j*2.398+angle
            off=(.424+.119*cos(f))*r
            top=h*(.627+.109*sin(f*8.33))
            at=px+cos(f)*off,y+top,pz+sin(f)*off
            s.bough(at,r*.64,h*.356,row[3],row[1],row[5],f,True)
            for k in range(6):
                a=f+k*2.399
                start=at[0]+r*.419*cos(a),at[1]+h*(.051+.227*cos(k)),at[2]+r*.419*sin(a)
                s.leaf(rng.choice(row[1:]),start,a,rng.uniform(.055,.141),.033+.076*sin(k+seed),.037,.024)


def end_beds(S,put):
    # Steps divide both sides in 3653–55. The glass guard and the
    # recessed lower path end at the solid return, ahead of the sign.
    s=S()
    pane=S()
    for z0,z1,w in ((-39.819,-23.669,1.393),(-17.816,-12.006,1.231)):
        a=Plane(s,381.874,(z0+z1)/2.,1.,0.)
        span=z1-z0
        a(0,.126,-.092,span,.258,.323,'5a5854')
        a(0,.275,-.064,span,.078,.314,'8d8e87')
        a(0,.338,0.,span,.061,.096,'c2c4bb')
        # A framed top and two continuous horizontal extrusions enclose
        # glass. The dark foot fixes to the edge of the stone plinth.
        n=round(span/w)
        for i in range(n+1):
            u=span*(i/n-.5)
            a(u,.802,0,.057,.974,.076,'31393c')
            a(u,.793,.042,.034,.941,.012,'575b59')
            if i==n:break
            l=u+.035
            r=u+span/n-.035
            quad(pane,'7d9a96',[a.p(t,y,-.011) for t,y in
                ((l,.473),(r,.473),(r,1.184),(l,1.184))],both=True)
            for h in (.458,1.209):a((l+r)/2,h,0,r-l,.041,.044,'414746')
        a(0,1.277,0,span+.088,.066,.116,'43494b')
        a(0,1.308,.001,span+.125,.019,.128,'898c87')
        for q in (-1,1):
            a(q*span/2.,.145,-.722,.119,.293,1.416,'757977')
        a(0,.169,-.8,span,.277,1.269,'acaba3')
    put('fw69EastRail',s,381.874,-26.,28)
    put('fw67GuardHall',pane,381.874,-26.,28)
    def soil(x,z):return .019
    # Separate bands of winter colour, beneath the chalked stems.
    for low in (True,False):
        for k,(back,front) in enumerate(((-43.495,-22.181),(-17.904,-4.219))):
            s=S()
            thicket(s,382.577,back+.184,382.577,front-.171,soil,.998,.424,22+k,COPPER,low,SHRUB)
            thicket(s,385.748,back+.498,385.748,front-.099,soil,.962,.354,102+k,COPPER,low,INK)
            thicket(s,385.148,back+.294,385.148,front-.211,soil,.615,.21,132+k,INK,low,SPRING)
            thicket(s,386.461,back+.451,386.461,front-.219,soil,.432,.173,182+k,SHRUB,low,COPPER)
            if k:
                thicket(s,378.741,-7.527,382.735,-7.39,soil,.847,.362,72,LIMES,low,SPRING)
            else:
                thicket(s,381.459,-45.405,382.439,-43.529,soil,1.09,.369,84,SHRUB,low)
            put(('far' if low else '')+'fw69EastBeds'+str(k),s,384.,(back+front)/2,51)


def little_tree(s,x,z,base,h,r,seed,low,colors=SPRING):
    """Branching hollies at the entrance and lighter, open shrubs under glass."""
    rng=Random(seed)
    details=Random(seed+14879)
    dense=colors is INK or colors is SHRUB
    broad=seed in (618,619)
    # Keep the growing tips, asymmetric profile and all main stems
    # aligned across distances. Only the smaller leaves disappear.
    count=9 if broad else 6
    stem=.146 if broad else .235 if dense else .318
    phase=rng.uniform(-pi,pi)
    root=x,base-.033,z
    for j in range(count):
        a=2.398*j+phase+rng.uniform(-.27,.27)
        radius=r*(.664-.45*j/count)*rng.uniform(.727,1.287)
        elbow=x+.318*radius*cos(a),base+h*stem,z+.299*radius*sin(a)
        rise=h*(.517+.4*j/count)*rng.uniform(.883,1.112)
        end=x+radius*cos(a),base+rise,z+radius*sin(a)
        s.reed('69503a',root,elbow,.013*h,4)
        s.reed('73563c',elbow,end,.0083*h,4)
        if low:
            s.bough(end,r*(.698 if dense else .53),h*(.343 if dense else .236),*colors[:3],a,True)
            continue
        for i in range(5 if dense else 4):
            f=a+2.398*i+details.uniform(-.394,.395)
            t=.119+(.819 if dense else .871)*(i+.5)/(5 if dense else 4)
            start=tuple(t*v+(1-t)*w for v,w in zip(end,elbow))
            dx=r*details.uniform(.224,.467)
            y=h*details.uniform(.078,.161)
            point=start[0]+dx*cos(f),min(base+h,start[1]+y),start[2]+dx*sin(f)
            s.reed('785d44',start,point,.006*h,3)
            spread=r*details.uniform(.225,.468)*(.692 if not dense else 1.)
            thickness=h*details.uniform(.112,.226)
            if dense or (i+j)%3:
                s.bough(point,spread,thickness,*colors[:3],f,True)
            for k in range(10 if dense else 8):
                d=f+k*2.394
                l=details.uniform(.443,1.097)*spread
                tip=point[0]+l*cos(d),point[1]+thickness*sin(k*1.43)*.69,point[2]+l*sin(d)
                if k%3==0:s.reed('695238',point,tip,.0046,3)
                size=details.uniform(.047,.157)
                s.leaf(details.choice(colors[1:]),tip,d,size,details.uniform(-.051,.136),size*.337,.026)
                if k%3==0:s.leaf(details.choice(colors[1:]),tip,d+1.763,.081,.106,.032,.026)


def south_beds(S,put):
    # Slightly untidy fine twigs at the back, broad leaf cover below.
    # Use separate static distance meshes for each short group of shrubs.
    for low in (True,False):
        prefix='far' if low else ''
        def row(a,b,z,r,h,seed,pal,other=None):
            thicket(s,a,z,b,z,rise,r,h,seed,pal,low,other)
        for i,(start,end) in enumerate(((224.739,245.978),(245.978,266.622))):
            s=S()
            # Warm fine tips on the low front; retain the darker green
            # second row and the original tree positions and random streams.
            tips=('55452b','745434','946b3b','786035','aa8543','b09451')
            row(start,end,-6.049,1.06,.247,61+i,tips,SHRUB)
            row(start,end,-7.016,1.081,.197,28+i,INK,SHRUB)
            row(start,end,-9.281,1.22,.576,31+i,INK,SHRUB)
            row(start,end,-12.674,1.073,.38,69+i,SHRUB,INK)
            rng=Random(3699+i)
            for j in range(12):
                x=start+.341+j*(end-start)/12
                z=-7.991-rng.uniform(-.241,.183)
                sprig(s,rng,x,rise(x,z)-.039,z,.208+j%4*.071,.296,LIMES,low)
            if not i:
                for n,(x,z) in enumerate(((225.181,-8.824),(226.781,-7.487))):
                    little_tree(s,x,z,rise(x,z)-.051,1.312-.183*n,.591,32+n,low,SHRUB)
            put(prefix+'fw69CourtOak'+str(i),s,(start+end)/2,-8.22,51)
        s=S()
        row(266.659,270.621,-5.771,1.057,.247,119,INK,LIMES)
        row(266.659,270.368,-7.117,1.189,.399,44,SHRUB)
        row(294.51,311.796,-5.342,1.183,.216,122,INK,LIMES)
        row(294.731,307.317,-6.621,1.046,.192,153,LIMES)
        # Two broad, dark bushes flank the run of pale, open stems in 3687.
        for j,(x,z,h,r,c) in enumerate(((295.386,-5.937,2.249,1.138,INK),
                (299.972,-6.837,2.178,1.076,SHRUB),(303.693,-6.883,1.621,.608,SPRING),
                (308.774,-6.827,1.497,.551,LIMES))):
            little_tree(s,x,z,rise(x,z)-.079,h,r,618+j,low,c)
        put(prefix+'fw69CourtHolly',s,293.,-6.25,51)
        for i,(start,end) in enumerate(((311.812,333.689),(333.689,354.179),(354.179,378.529))):
            s=S()
            row(start,end,-5.183,1.046,.229,63+i,SHRUB,LIMES)
            row(start,end,-6.016,.791,.214,51+i,INK,LIMES)
            rng=Random(3671+i)
            # Sparse understorey and the distinct bare patches below the
            # low windows. Never stagger a second line of street trees.
            for j in range(12):
                u=start+(end-start)*(j+.5)/12
                z=-6.349-.166*sin(j)
                sprig(s,rng,u,rise(u,z)-.032,z,.249,.24,SPRING,low)
            for x in ((314.906,316.822,319.591,322.695,328.525,331.425),
                      (336.671,340.615,344.722,347.206,352.642),
                      (355.323,360.076,362.742,367.209,369.824,373.399,376.852))[i]:
                z=-7.073+rng.uniform(-.145,.082)
                little_tree(s,x,z,rise(x,z)-.033,rng.uniform(1.047,1.498),
                            rng.uniform(.451,.662),int(x*15),low,SPRING)
            put(prefix+'fw69CourtLimes'+str(i),s,(start+end)/2,-6.1,51)


def west_beds(S,put):
    from survey_parts52 import hedge
    # 3704–3712. Grass runs around the corner without a planter wall.
    # Return kerb joins the two straight bands tangentially.
    s=S()
    for start,end in ((-49.586,-23.508),(-19.031,-4.054)):
        box(s,'c6c4b9',SIDE-.041,.019,(start+end)/2,.104,.029,end-start)
    for i in range(32):
        def corner(j):
            a=j*pi/64
            return 221.016-4.434*cos(a),-49.586-4.434*sin(a)
        x,z=corner(i)
        u,v=corner(i+1)
        a=Plane(s,(x+u)/2,(z+v)/2,v-z,x-u)
        a(0,.018,0,hypot(x-u,z-v)+.006,.029,.117,'c6c4b9')
    box(s,'c6c4b9',228.751,.019,-54.019,15.47,.029,.118)
    put('fw69CourtRadius',s,219.4,-39.,28)
    for low in (True,False):
        prefix='far' if low else ''
        s=S()
        for j,(lo,hi) in enumerate(((-18.885,-4.454),(-49.612,-23.924))):
            if j:s=S()
            thicket(s,217.192,lo,217.192,hi,rise,.935,.452,206+j,COPPER,low,INK)
            thicket(s,218.002,lo,218.003,hi,rise,.853,.294,29+j,COPPER,low,SHRUB)
            thicket(s,219.541,lo,219.541,hi,rise,1.104,.268,32+j,INK,low,COPPER)
            if j:
                thicket(s,220.664,-26.127,220.617,-24.134,rise,1.083,.235,371,SHRUB,low)
                thicket(s,221.433,-48.781,221.481,-27.69,rise,1.119,.216,371,INK,low)
                for t in range(3):
                    x,z=219.862+.268*t,-51.446+.47*t
                    little_tree(s,x,z,.027,.686,.493,992+t,low,LIMES)
            else:
                thicket(s,221.284,-18.678,221.285,-5.934,rise,1.164,.224,142,INK,low)
                thicket(s,222.576,-18.566,222.579,-5.222,rise,1.286,.241,193,SHRUB,low)
                thicket(s,223.863,-13.881,223.865,-6.591,rise,1.089,.271,378,INK,low)
                thicket(s,219.026,-4.951,224.082,-4.967,rise,.735,.341,84,INK,low,LIMES)
                little_tree(s,221.896,-8.92,rise(221.896,-8.92)-.043,1.87,.569,405,low,SHRUB)
                little_tree(s,220.371,-12.782,rise(220.371,-12.782)-.039,1.628,.512,406,low,SHRUB)
            put(prefix+'fw69CourtWest'+str(j),s,219.37,(lo+hi)/2,51)
        s=S()
        # 3719–22. One short planted return left of the paved approach,
        # then a separate lower hedge behind the three parked scooters.
        hedge(s,(243.858,-53.498),(247.731,-53.498),.759,.446,3719,SPRING,low)
        hedge(s,(243.838,-53.132),(243.838,-49.711),.842,.413,3720,SPRING,low)
        hedge(s,(244.271,-49.622),(249.292,-49.622),1.179,.651,3721,INK,low)
        hedge(s,(247.384,-47.786),(259.031,-47.786),1.006,.783,3722,INK,low)
        hedge(s,(256.561,-49.773),(258.363,-49.773),.991,.552,3727,INK,low)
        for i in range(8):
            x=248.072+i*1.473
            little_tree(s,x,-47.771,.018,1.133,.695,372+i,low,SHRUB)
        put(prefix+'fw69CourtNorth',s,251.,-50.,51)


def directories(S,put):
    # 3653 is the narrower building name facing north, while 3657/58
    # show a deeper freestanding directory facing the main avenue.
    from wayfinding67 import text,logo
    s=S()
    blue='182f58'
    for x,z,nx,nz in ((382.455,-23.138,0,-1),(269.966,-4.938,0,1),
                       (257.588,-48.955,-.871,-.49)):
        a=Plane(s,x,z,nx,nz)
        a(0,.041,0.,.906,.082,.241,'8b8e83')
        a(0,.844,0.,.803,1.657,.151,'726e61')
        a(-.012,1.687,0.,.857,.244,.201,'888679')
        a(0,1.432,.071,.786,.233,.009,'777568')
        a(0,1.553,.087,.791,.016,.013,'393934')
        a(0,1.309,.082,.792,.009,.014,'b4b1a2')
        logo(a,-.29,1.685,.103,.096)
        text(a,-.115,1.434,.081,'综合体育馆',.461,.089,blue)
        text(a,.356,.912,.086,'SPORTS COMPLEX',1.081,.063,blue,True)
        a(.388,.772,.082,.012,1.094,.013,'343842')
    a=Plane(s,379.288,-4.658,.142,.99)
    a(0,.041,0.,1.321,.092,.377,'7d7b73')
    a(0,1.121,0.,1.192,2.196,.292,'938f81')
    a(-.008,2.068,.018,1.211,.306,.335,'aba597')
    a(0,1.858,.122,1.174,.143,.047,'76756a')
    a(-.504,1.845,.149,.084,.148,.011,blue)
    logo(a,-.452,2.081,.191,.133)
    text(a,-.06,2.12,.198,'Directory',.574,.116,blue)
    text(a,-.209,1.988,.197,'指南',.166,.077,'565c69')
    text(a,.221,1.883,.156,'博学大道',.339,.067,blue)
    text(a,.154,1.811,.157,'Academic Avenue',.488,.047,blue)
    a(0,.977,.15,.934,1.329,.017,'393a36')
    a(0,.977,.163,.894,1.281,.014,'272e32')
    a(0,1.381,.171,.886,.247,.006,'20292a')
    put('fw69CourtSigns',s,325.,-24.,28)


def parking(S,put,flat):
    """Two paved scooter bays, with alternating rails visible in 3718."""
    flat['fw69TrackLamp'].append([PARK_LAMP[0],0.,PARK_LAMP[1],.801,-1.571])
    s=S()
    for xa,xb,za,zb,n in ((222.928,247.018,-60.448,-58.081,40),
                          (249.512,256.088,-50.813,-48.318,11)):
        w=(xb-xa)/n
        depth=(zb-za)/4
        box(s,'83817c',(xa+xb)/2,.011,(za+zb)/2,xb-xa,.023,zb-za)
        for i in range(n):
            for j in range(4):
                c=('d3cfc3','d0ccc2','d4d1c9','cfcbc1')[(i*3+j*7)%4]
                tile(s,c,xa+(i+.5)*w,.031,za+(j+.5)*depth,w-.009,depth-.009)
    # A silver arched stem beside alternate shorter wheel stops. Set out
    # the feet in the middle of the gaps, clear of tyres and bars.
    for j in range(28):
        x=225.996+(j//7)*6+(j%7-3.5)*.812
        if x>246.951:break
        h=.377 if j%3 else .917
        t=.108 if j%3 else .398
        root=x,.038,-59.911
        s.disk('817f74',x,.058,-59.911,.082,.049,n=10)
        for i in range(4):
            a=(i+1)/4
            tip=x,.038+h*a,-59.911-t*a*a
            s.reed('a8a8a3',root,tip,.031,7)
            root=tip
        s.disk('deddd4',*tip,.034,.029,n=7)
    for x,z in ((222.477,-60.167),(223.133,-58.683),(223.477,-60.257),
                (242.656,-60.089),(244.58,-60.055),(246.907,-60.094)):
        h=.03 if x>222.93 else .001
        box(s,'29292b',x,h+.034,z,.341,.068,.357)
        for a,b,r0,r1,c in ((.067,.206,.152,.119,'272627'),(.206,.311,.119,.091,'b12f23'),
                (.311,.411,.091,.067,'e6bd61'),(.411,.564,.067,.038,'983425')):
            s.disk(c,x,h+(a+b)/2,z,r0,b-a,r1,n=9)
    # The furthest vehicle in 3722 is under a loose dark cover.
    for x,z,k,turn in ((255.287,-49.602,.95,pi),(238.,-59.38,.957,0.)):
        def edge(j,i):
            d,h=((-.913,1.095),(-.539,1.279),(-.193,1.156),
                 (.186,.972),(.536,1.063),(.963,.998))[j]
            u,y=((-1.03,.133),(-.963,.514),(-1.,h-.046),(-.163,h),
                 (.813,h-.044),(1.021,.63),(1.064,.168))[i]
            f=(-1 if turn==pi else 1)
            return x+k*.44*u*f,.03+y*k+.023*cos(j*5+i),z-k*d*f
        for j in range(5):
            for i in range(6):
                quad(s,'23304a',[edge(j,i),edge(j+1,i),edge(j+1,i+1),edge(j,i+1)],
                     .82+.197*cos(j*i+1.41))
        for j in (0,5):
            a=edge(j,0)
            for i in range(1,6):
                c=tone('202944',.823+.126*sin(i))
                s.facet([a,edge(j,i),edge(j,i+1)],[c,c,c],[(0,1,2)])
    put('fw69CourtParking',s,238.,-55.,28)


def northern_sward(S,put):
    """3711–19. Chalked roots have small bare soil wells in the grass."""
    roots=[(u,v) for u,v,_,_ in TREES if v< -48.]
    for low in (True,False):
        for i,(x0,x1,z0,z1) in enumerate(((221.053,236.437,-53.92,-46.776),
                                         (243.673,247.997,-53.92,-49.253))):
            s=S()
            count=round((x1-x0)*(z1-z0)*10)
            rng=Random(3717+i)
            # Use one persistent grass surface with coloured vertices,
            # downsample only the small tufts in the distant mesh.
            n=round((x1-x0)/.318)
            m=round((z1-z0)/.309)
            pts=[];col=[];idx=[]
            rng2=Random(37190+i)
            for j in range(n+1):
                for k in range(m+1):
                    x=x0+(x1-x0)*j/n
                    z=z0+(z1-z0)*k/m
                    root=min(hypot(x-u,z-v) for u,v in roots)
                    soil=root<.548+.047*cos(9*x)
                    c='896d4c' if soil else ('6c6e35','636734','727644','585d35')[(j//3+k//2)%4]
                    pts.append((x,.026+.008*cos(z*6.7+x*3.93)+.004*sin(z*14.),z))
                    col.append(tone(c,rng2.uniform(.882,1.102)+.096*sin(x*.517+z*2.13)))
                    a=j*(m+1)+k
                    if j<n and k<m:idx.extend(((a,a+1,a+m+2),(a,a+m+2,a+m+1)))
            s.facet(pts,col,idx)
            for j in range(count):
                x,z=rng.uniform(x0+.116,x1-.116),rng.uniform(z0+.128,z1-.106)
                if min(hypot(x-u,z-v) for u,v in roots)<.527:continue
                h=rng.uniform(.042,.155)
                if low and j%5:continue
                for k in range(3 if low else 6):
                    a=2.399*k+x*z
                    s.leaf(('8a8a46','656c39','676535','938a56')[(j+k)%4],
                           (x,.017,z),a,h*.661,h*(.61+.32*cos(a)),.018,.008)
            put(('far' if low else '')+'fw69CourtSward'+str(i),s,(x1+x0)/2,-51.,51)


def gallery_beds(S,put):
    """MOV 3703 looks along continuous groundcover, not exposed earth."""
    # Share the profiles at the central stitch as well as the soil underneath.
    def level(x,z):
        edge=min(x-223.974,263.026-x,z+13.955,-5.07-z)
        body=.18+.038*sin(7.*z+3.42*x)+.04*cos(3.733*x+2.*z)
        return rise(x,z)+min(1.,max(0.,edge/.31))*body-.027
    for low in (False,True):
        for j,(a,b) in enumerate(((223.974,243.5),(243.5,263.026))):
            s=S()
            n,m=(38,17) if low else (99,44)
            pos=[];colors=[];faces=[]
            for u in range(n+1):
                x=a+(b-a)*u/n
                for v in range(m+1):
                    z=-13.955+8.885*v/m
                    y=level(x,z)
                    pos.append((x,y,z))
                    lift=.941+.157*cos(x*4.937+z*1.193)+.114*sin(x*2.118+z*5.37)
                    c='414c2c' if z< -11.946 else '515c33' if z< -9.588 else '4e5227'
                    colors.append(tone(c,lift))
                    if u*v>0:
                        p=len(pos)-1
                        faces.extend(((p-m-2,p-m-1,p),(p-m-2,p,p-1)))
            s.facet(pos,colors,faces)
            # Broad cut leaves under the piers, smaller rounded foliage
            # towards the trees. Maintain the long, uninterrupted sightline.
            if not low:
                rng=Random(37030+j)
                for i in range(1432):
                    x=rng.uniform(a+.142,b-.181)
                    z=rng.uniform(-13.166,-6.173)
                    y=level(x,z)-.032
                    large=z<-12.306
                    tip=rng.uniform(.174,.311) if large else rng.uniform(.092,.182)
                    for l in range(6 if large else 4):
                        color=rng.choice(('486236','6c7942','6b8231','8b9d51') if large else
                                         ('485823','606738','6e7c45','424e31','7f8246'))
                        angle=l*2.393+x*3.19
                        s.leaf(color,(x,y,z),angle,tip,tip*rng.uniform(.238,.834),tip*.33,.037*cos(angle))
            put(('far' if low else '')+'fw69CourtGallery'+str(j),s,(a+b)/2,-9.77,51)


def basin_apron(S):
    """Field 44 jet paving. Match the four mitres and keep the lawn edge
    and pedestrian footway flush with the dark, fine-grained border."""
    s=S()
    width=.738
    for q in (-1,1):
        # Local to the centre of the relocated reflecting pool.
        dx,dz=POOL_RX+.082,POOL_RZ+.082
        for i in range(14):
            u=i/14;v=(i+1)/14
            for a,b,axis in ((dx,dz,0),(dz,dx,1)):
                def point(t,j):
                    x=(t*2-1)*(a+j)
                    z=q*(b+j)
                    return (x,.021,z) if not axis else (z,.021,x)
                quad(s,'4a4842',[point(u,0),point(v,0),point(v,width),point(u,width)],
                     .906+.086*sin(i*2.38+axis),True)
                box1,box2=point(u,0),point(u,width)
                if i:s.reed('363531',box1,box2,.005,3)
    return s
