"""052–059, 063–064 and 5136. West arrival and north parking turn.
All kerbs and paint refer to the arc length in ring49. The gate and
islands stay registered to the walking grid. Dimensions are estimates.
"""
from math import cos, sin, hypot, pi
from random import Random
from survey_parts52 import box,quad,tile,hedge,Plane,IVORY
from study69 import add_tree
from ring49 import Drive
from clearance67 import discard_sites

CENTRE=-6.18
EDGE=3.988
TREE=(-355.212,-10.947)
DARK=('273121','314123','394925','293822','34462b','3f522c')
GREEN=('506326','677433','77843c','4e5b2b','647032','838e42')


def cap(s,p,q,u,v,y,h):
    quad(s,'747570',[(p[0],.029,p[1]),(q[0],.029,q[1]),(q[0],h,q[1]),(p[0],y,p[1])],.89,True)
    quad(s,'c0bfb7',[(p[0],y,p[1]),(q[0],h,q[1]),(v[0],h,v[1]),(u[0],y,u[1])],1.,True)
    quad(s,'7f7f73',[(u[0],.013,u[1]),(v[0],.013,v[1]),(v[0],h,v[1]),(u[0],y,u[1])],.86,True)


def approach(s):
    r=Drive()
    def edge(z):
        t=r.at(-332,z)
        for j in range(3):
            x,y,w=r.pt(t,-r.width(t),.073)
            t+=(z-w)/r.frame(t)[3]
        return x
    a=-375.25
    # Trim the staggered ends to the turning line. In the old last
    # course the stones projected into the road in a sawtooth.
    for j in range(48):
        b=CENTRE-EDGE+j*(2*EDGE/48)
        e=CENTRE-EDGE+(j+1)*(2*EDGE/48)
        last=edge((b+e)/2)+.061
        x=a
        i=0
        while x<last-.011:
            t=min(last,x+(.338 if not i and j%2 else .697))
            shade=('888987','81817e','82817c','868683','85847e')[(i*i+3*i*j+7*j)%5]
            tile(s,shade,(x+t)/2,.085,(b+e)/2,t-x-.006,e-b-.005)
            x=t
            i+=1
        quad(s,'626360',[(a,.078,b),(a,.078,e),(last,.078,e),(last,.078,b)])
    for sign in (-1,1):
        # Quarter-circle kerb and sloped gutter with tangent ends.
        z=CENTRE+sign*EDGE
        rad=1.879
        cz=z+sign*rad
        cx=edge(cz)-rad
        start=-352.298 if sign<0 else -355.46
        box(s,'b3b2a7',(start+cx)/2,.103,z+sign*.093,cx-start,.169,.196)
        for j in range(17):
            t=j*pi/32
            def contour(w):
                return (cx+(rad-w)*sin(t),cz-sign*(rad-w)*cos(t))
            p,q=contour(0),contour(.195)
            end=(edge(p[1])+.094,p[1])
            h=.18-.086*max(0.,sin(2*t))**3
            if j:
                cap(s,prev,p,hem,q,y,h)
                quad(s,'83847f',[(prev[0],.079,prev[1]),(p[0],.079,p[1]),
                                  (end[0],.079,end[1]),(last[0],.079,last[1])],1.,True)
            prev,hem,y,last=p,q,h,end
    # Thin, square-tube rails stop at the actual ends, never through
    # the stone hut or the planted head of the divider.
    for sign,lo,hi,z in ((1,-373.47,-362.47,-1.793),(-1,-373.44,-364.46,-10.597)):
        for j in range(4):box(s,'9c9e97',(lo+hi)/2,.394+.203*j,z,hi-lo,.038,.048)
        for x in (lo,hi):
            box(s,'b6b6ab',x,.457,z,.687,.889,.395)
            box(s,'cccbbe',x,.925,z,.729,.066,.431)
            for y in (.29,.582,.859):box(s,'757a74',x,y,z-sign*.197,.687,.011,.011)
        for j in range(1,5):
            x=lo+(hi-lo)*j/5
            box(s,'8e928e',x,.513,z,.063,.979,.062)


def hut(s):
    # Take the narrow slit around one end of the low stone hut and
    # use a separate, full-width window on the lane side. 052, 053.
    x,z=-359.,-.49
    box(s,'a4a59e',x,1.674,z,6.806,3.338,3.302)
    box(s,'686c69',x,3.367,z,7.225,.147,3.697)
    box(s,'919792',x,3.454,z,7.248,.056,3.723)
    for i,(a,w) in enumerate(((Plane(s,x+3.411,z,1,0),3.322),(Plane(s,x,z-1.658,0,-1),6.811),
                             (Plane(s,x-3.41,z,-1,0),3.322),(Plane(s,x,z+1.658,0,1),6.811))):
        a(0,.16,.013,w,.298,.064,'85847d')
        n=3 if w<4. else 5
        for j in range(8):
            for m in range(n):
                a(w*((m+.5)/n-.5),.493+j*.373,.018,w/n-.009,.363,.054,
                  ('c1c0b6','b9b9b3','bbbcb6')[(m+2*j)%3])
        if i==3:continue
        width=(.817,5.258,2.521)[i]
        u=.836 if i==0 else 0
        a(u,1.814,.075,width,1.914,.078,'424947')
        a(u,1.814,.112,width-.111,1.793,.032,'485c63')
        a(u,2.372,.135,width-.123,.642,.014,'5b6c72')
        a(u,2.029,.148,width,.044,.037,'989d9b')
        n=round(width)
        for j in range(n+1):
            a(u+(j/n-.5)*(width-.057),1.822,.147,.046,1.89,.051,'858c89')
        a(u,.847,.123,width+.135,.068,.22,'d4d2c9')
        a(u,2.817,.119,width+.14,.066,.207,'92938b')
        a(u,2.764,.116,width+.071,.021,.208,'434943')


def nose(s):
    # Short, rounded end. The foliage sits inside the raised stone rim.
    cx,cz=-353.49,-10.95
    end=-363.88
    r=1.157
    for k in (cx,end):
        s.disk('adada4',k,.124,cz,r,.228,n=40)
        s.disk('504b35',k,.237,cz,r-.157,.013,n=40)
    box(s,'b4b3a8',(cx+end)/2,.121,cz,cx-end,.228,2*r)
    tile(s,'4c4834',(cx+end)/2,.245,cz,cx-end,2*r-.324)
    hedge(s,(end,cz),(-355.866,cz),1.722,.801,443,DARK)
    for l in (-1,1):hedge(s,(-355.91,cz+l*.625),(-354.354,cz+l*.625),.542,.654,466+l,GREEN)
    rng=Random(1478)
    for j in range(26):
        x=cx+rng.uniform(-.912,.499)
        z=cz+rng.uniform(-.606,.564)
        h=.44+.246*(cx-x)+rng.uniform(-.052,.12)
        for i in range(11):
            t=i*2.4+.77*j
            s.leaf(rng.choice(('aea565','a09e54','bdb16a','828141')),
                   (x,.238,z),t,.254+.114*cos(t),h*(.85+.18*sin(2*t)),.024,.01)
        for i in range(3):
            a=j+.83*i
            start=(x,.236,z)
            tip=(x+.156*cos(a),h+.436+.077*sin(2.77*i+j),z+.156*sin(a))
            s.reed('b9af78',start,tip,.007,4)
            for n in range(7):
                p=(tip[0]-.012*n*cos(a),tip[1]-.029*n,tip[2]-.012*n*sin(a))
                s.leaf('d9c79e',p,a+(-1)**n*.713,.049+n*.006,.094,.022,.006)
    # Only one face and pole. Backs are plain enamel.
    s.disk('878e8a',-352.96,1.362,-10.84,.048,2.455,n=12)
    s.disk('6c7371',-352.96,.304,-10.84,.112,.133,n=12)
    s.reed('dadbd1',(-353.,2.625,-10.84),(-352.906,2.625,-10.84),.413,36)
    s.reed('bd322a',(-352.905,2.625,-10.84),(-352.89,2.625,-10.84),.393,36)
    box(s,'f9f7ea',-352.882,2.625,-10.84,.022,.13,.604)


def groves(flat):
    # 053, 054, 059, 063, 064. The tall white stems of the west verge
    # have dense evergreen crowns. Only the divider has a bare tree.
    discard_sites(flat,lambda x,z:(-366.7<x<-349.4 and -12.26<z<-10.311) or
                    (-276.231<x<-245.667 and -146.51<z<-144.762) or
                    (-330.164<x<-326.23 and -46.2<z<-24.19))
    crown_sites=[(x,z) for k,v in flat.items() if k.startswith('canopy') for x,_,z,*_ in v]
    def crown(x,z,k,f=0,primary=True):
        x,z=round(float(x),3),round(float(z),3)
        if any(hypot(x-a,z-b)<2.048 for a,b in crown_sites):return
        crown_sites.append((x,z))
        add_tree(flat,f,x,z,k,x*.247+z*.671)
        if primary:flat['fw50Wash'].append(flat['canopy'+str(f)][-1].copy())
    crown(*TREE,1.06,4)
    r=Drive()
    # Retain outer survey positions. Break the row either side of the
    # one opening near the gate and behind the low hedge at the crossing.
    for i,t in enumerate((185.86,191.21,196.91,202.76,208.52,214.41,
                          220.29,226.5,232.86,239.33,245.21,251.56)):
        x,_,z=r.pt(t,-r.width(t)-1.794-.132*sin(1.83*t),0)
        crown(x,z,1.449+.135*sin(i*2.146))
    for x,z,k in ((-369.166,-16.44,1.844),(-361.931,-15.37,1.706),(-356.55,-17.074,1.672),
                  (-348.166,-18.91,1.901),(-342.117,-20.382,1.537),(-367.128,3.477,1.771),
                  (-360.119,5.021,1.723),(-351.058,4.324,1.878),(-344.883,4.729,1.397),
                  (-366.126,-31.482,1.644),(-354.374,-26.387,1.734),(-348.844,-33.991,1.634),
                  (-349.488,-40.645,1.627),(-358.221,-46.875,1.898),(-368.914,-42.327,1.733)):
        crown(x,z,k,0,False)
    for x,z,k in ((-293.934,-158.053,1.552),(-287.739,-158.214,1.516),
                  (-281.925,-158.219,1.433),(-240.997,-159.448,1.422),
                  (-235.23,-159.623,1.449),(-229.268,-159.593,1.683),
                  (-278.948,-179.084,1.782),(-271.619,-179.674,1.763),(-266.559,-178.821,1.662),
                  (-258.881,-179.126,1.884),(-252.884,-179.184,1.637),(-246.557,-178.528,1.821),
                  (-241.362,-178.327,1.59)):
        crown(x,z,k)
    for x,z in ((-273.567,-144.45),(-266.786,-144.381),(-258.665,-144.32),(-250.871,-144.08)):
        crown(x,z,1.331+.074*sin(x))
    for rows in (flat['canopy4'],flat['fw50Wash']):
        for p in rows:
            if p[0] in (-264.9,-257.1) and abs(p[2]+161.834)<.002:
                p[3]=1.392
                p[4]=.51 if p[0]<-261. else 2.47


def bend(s,r):
    # 056, 059. The branch towards the conference centre runs between
    # the two ends of the footway. Use one course at a time to maintain
    # the offsets as the kerb swings round to the north.
    turn=r.at(-333,-30)
    junc=r.at(-332,-20.73)
    for begin,end,width in ((179.54,junc-3.18,4.48),(junc+3.18,207.287,3.15),
                            (207.287,221.941,2.47)):
        n=round((end-begin)/.669)
        def point(t,v,d):return r.pt(t,r.width(t)+v,d)
        def level(t):return .128-.055*max(.0,min(1.,(2.361-abs(t-turn))/.76))
        for j in range(n):
            a=begin+(end-begin)*j/n
            b=begin+(end-begin)*(j+1)/n
            for k in range(5):
                u=.206+width*k/5
                v=u+width/5
                quad(s,('bdbcb5','b3b3ad','b9b9b4','c4c1ba')[(j*k+j+k)%4],[
                     point(t,d,level(t)) for t,d in ((a+.004,u+.005),(a+.004,v-.005),
                                                  (b-.004,v-.005),(b-.004,u+.005))],1.,True)
            u=width+.206
            cap(s,point(a,u,0)[::2],point(b,u,0)[::2],point(a,u+.119,0)[::2],
                point(b,u+.119,0)[::2],level(a)+.012,level(b)+.012)
    # 056. Short strip with tactile ridges and a diagonal return.
    for start,d,h in ((182.91,3.93,0.),(183.0,4.18,.21)):
        for i in range(6):
            quad(s,'9c9b8e',[point(t,v,.135) for t,v in
                ((start+.034*i,.261),(start+.034*i+.015,.261),
                 (start+.034*i+.015+h,d),(start+.034*i+h,d))],1.,True)
    x,_,z=point(187.147,2.58,0)
    s.disk('6b6e66',x,.129,z,.271,.008,n=18)
    s.disk('85847b',x,.134,z,.237,.006,n=18)
    for i in range(5):box(s,'646761',x-.112+.056*i,.139,z,.013,.006,.244)
    # 063 shows clipped beds staggered along the turn, not across
    # the flush access at either end.
    for i,(a,b,u) in enumerate(((183.78,189.61,5.593),(198.163,201.889,4.299),
                                (205.085,210.3,4.318),(211.881,216.655,3.523))):
        start=point(a,u,0)[::2]
        end=point(b,u,0)[::2]
        hedge(s,start,end,1.033,.743+.047*sin(i*2.32),5641+i,DARK if i%2 else GREEN)
        x,z=end
        s.bough((x,.582,z),.793,.547,'304128','445431','71813d',1.644*i)
    # Soft sparse grass and a soil ring under each trunk. The outside
    # strip is level soil, distinct from the stone footway across the road.
    rng=Random(591)
    for j in range(187):
        t=184.2+j*.244
        if abs(t-turn)<1.913:continue
        v=-r.width(t)-rng.uniform(.456,2.203)
        for n in range(6):
            s.leaf('7e8045' if n%3 else '717e3c',r.pt(t,v,.004),2.4*n+t,.118,
                   rng.uniform(.063,.213),.014,.006)


def parking_walk(s,r):
    # 055. The long narrow bricks continue beyond the asphalt cut
    # between the two trees. The parking entrance is open all the way.
    for lo,hi in ((-277.871,-263.42),(-263.42,-258.457),(-258.457,-250.649)):
        n=max(1,round((hi-lo)/.665))
        for j in range(9):
            z=-158.671+.183*j
            shift=.5*(j%2)
            for i in range(n+j%2):
                a=lo+(hi-lo)*max(0,i-shift)/n
                b=lo+(hi-lo)*min(n,i+1-shift)/n
                tone=('a4a49e','b1b0aa','a7a69e','a09f97','b5b5ad')[(j+4*i+i*j)%5]
                tile(s,tone,(a+b)/2,.092,z+.0915,b-a-.009,.176)
        tile(s,'6b6b65',(lo+hi)/2,.083,-157.845,hi-lo,1.656)
    # The old rectangular strip left a wedge of soil as the road
    # diverged from the linear curb. Close it one slab at a time.
    for j in range(36):
        a=-277.871+.7561*j
        b=a+.7561
        def outer(x):
            t=r.at(x,-153.25)
            return r.pt(t,-r.width(t)-.17,0)[2]
        quad(s,'918f88',[(a,.087,-157.03),(a,.087,outer(a)),(b,.087,outer(b)),(b,.087,-157.03)],1.,True)
    for sign in (-1,1):
        x=-247.105+sign*3.31
        for j in range(4):box(s,'b8b7ab',x,.121,-160.442+.652*j,.113,.107,.644)
    # Each end of the asphalt entrance turns continuously around a
    # low return. The centre gap carries the yellow-black speed table.
    for q in (-1,1):
        cx=-247.105+4.21*q
        cz=-157.782
        for j in range(13):
            a=pi*j/24
            def curve(d):return (cx-q*(.903-d)*cos(a),cz+(.903-d)*sin(a))
            inner,outer=curve(0),curve(.124)
            if j:
                cap(s,prev,inner,hem,outer,.149,.149)
                quad(s,'5a5b58',[(cx-q*.984,.084,prev[1]),(prev[0],.084,prev[1]),
                                 (inner[0],.084,inner[1]),(cx-q*.984,.084,inner[1])],1.,True)
            prev,hem=inner,outer
    # Clip the near ends of the island where each low return begins.
    for x in (-263.476,-258.532):
        box(s,'a4a396',x,.111,-159.104,.134,.106,.54)
    for a,b in ((-274.647,-267.086),(-255.621,-250.693)):
        tile(s,'818277',(a+b)/2,.081,-159.053,b-a,.393)


def border(S,put,flat):
    groves(flat)
    s=S()
    r=Drive()
    bend(s,r)
    put('fw69Turn',s,-332.,-26.,28)
    s=S()
    parking_walk(s,r)
    put('fw69NorthWalk',s,-261.,-158.,28)
    s=S()
    for j,(a,b,z) in enumerate(((-298.71,-278.886,-160.015),(-241.757,-225.521,-161.743),
                                (-280.421,-246.184,-177.982))):
        hedge(s,(a,z),(b,z),1.177,.667+.037*j,7512+j,DARK if j<2 else GREEN)
    put('fw69CarHedge',s,-263.,-169.,51)


def heights(grid):
    # Match cast.ground, including the two flush returns from the old
    # parking cut and the granite band on the west drive.
    for a,b,c,d,h in ((-375.25,-334.265,-10.16,-2.2,85),(-277.8,-243.21,-176.1,-159.1,76),
                      (-250.45,-243.813,-160.277,-156.83,79),(-263.52,-258.46,-164.48,-159.25,88),
                      (-277.87,-250.649,-158.673,-157.023,92)):
        for i in range(round(a*4),round(b*4)+1):
            for j in range(round(c*4),round(d*4)+1):grid[i*8192+j]=h
    road=Drive()
    start=road.at(-276,-153)
    turn=road.at(-333,-30)
    branch=road.at(-332,-20.73)
    for a,b in ((170.,226.),(start-19.,start+36.)):
        for j in range(round(8*a),round(8*b)+1):
            t=j/8
            w=road.width(t)
            for i in range(-round(8*w),62):
                d=i/8
                y=61
                if a!=170. and abs(t-start+14.646)<.417 and abs(d)<w-.412:
                    y=round(61+61*min(1.,(.417-abs(t-start+14.646))/.334))
                if d>w:
                    if a==170.:
                        if not (179.54<t<221.941) or d>w+4.58:continue
                        y=round(128-55*max(0.,min(1.,(2.361-abs(t-turn))/.76)))
                        if abs(t-branch)<3.18:y=76
                    elif start<t<start+30:y=86
                    else:continue
                x,_,z=road.pt(t,d,0)
                grid[round(4*x)*8192+round(4*z)]=y
