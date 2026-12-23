"""Walk-up joinery and planting. Reference numbers are listed in details-79.md.

All dimensions are in campus metres. Keep points in the host's own plane and
use the existing instance batches except where a separately culled bed is needed.
"""
from math import cos, sin, pi
from random import Random

from survey_parts52 import Plane, box, quad, tile, tone, hedge


def littoral(S, put):
    """O29, 5084. A ragged emergent margin against the OUTSIDE of the bridge.
    Keep the opening at the three-way junction. The south reflection is open.
    """
    from bridge69 import NORTH, RIGHT
    from pavilion69 import X
    s=S()
    rng=Random(5084)
    for j in range(132):
        x=X-9.38+j*.152+rng.uniform(-.049,.049)
        z=NORTH-.351-.088*sin(x*1.02)-rng.random()*.267
        height=.769+.081*cos(2.53*x)+rng.uniform(-.16,.212)
        if j<5 or j>125:height*=.733
        assert x>RIGHT+.22
        # Thin curved leaves, with a darker, folded root and a pointed tip.
        for k in range(7):
            t=(k+rng.random())*2*pi/7
            length=rng.uniform(.18,.485)
            w=rng.uniform(.019,.049)
            h=height*rng.uniform(.64,1.19)
            paint=rng.choice(('787e32','829441','4a6a31','708737','ac9b46','769348','506636'))
            def v(r,dy,sw):
                return x+cos(t)*r-sin(t)*sw,dy,z+sin(t)*r+cos(t)*sw
            q=[v(.021,-.015,-w*.66),v(.021,-.015,w*.66),
               v(length*.36,h*.693,w),v(length*.36,h*.693,-w),
               v(length,h,0.)]
            tris=[(0,1,2),(0,2,3),(3,2,4)]
            s.facet(q,[tone(paint,f) for f in (.38,.49,.82,.98,1.21)],tris+[a[::-1] for a in tris])
        if j%3==0:
            s.reed('827448',(x,0.,z),(x+.066,height+.064,z+.025),.011,4)
            s.reed('9c6537',(x+.066,height+.064,z+.025),(x+.077,height+.187,z+.029),.022,6)
    # Broken patches of leaves. Do not extend a solid horizontal shelf over
    # the water. The notch always points away from the centre of the clump.
    for cx,cz,radius in ((-207.8,-28.55,1.03),(-201.65,-27.87,.71),(-194.24,-28.27,.94)):
        for i in range(16):
            angle=i*2.39996
            r=radius*(.17+.049*i)
            x=cx+cos(angle)*r
            z=cz+sin(angle)*r*.69
            y=.088+rng.random()*.033
            size=rng.uniform(.108,.229)
            color=rng.choice(('627e43','355d3d','62773e','88a052'))
            pts=[(x,y-.008,z)]
            for k in range(11):
                a=angle+.18+.589*k
                pts.append((x+size*cos(a),y+.014*cos(a*3.7),z+size*sin(a)*.86))
            s.facet(pts,[tone(color,.68)]+[tone(color,.91+.154*cos(k*1.2)) for k in range(11)],
                    [(0,k+1,k) for k in range(1,11)])
    put('fw79WaterGarden',s,X,-27.28,24)


def rim(a):
    """037, O30. Double rebated end cap and segmented light reveal."""
    from pavilion69 import GLASS
    a(0,3.584,.118,2*GLASS,.046,.132,'303939')
    for i in range(4):
        a((i-1.5)*GLASS*.5,3.595,.185,GLASS*.5-.2,.018,.023,'b2bbb9')
    for sign in (-1,1):
        a(sign*.136,1.574,.198,.035,.749,.043,'d1d2ca')
        for y in (1.248,1.896):
            a(sign*.136,y,.134,.046,.045,.143,'929a9c')
    for k in range(12):
        a((k-5.5)*1.193,.623,.214,1.184,.097,.241,'87837a')


def stacks(a,i):
    """021–024. Fin ends, portal soffits, reading room and the garden."""
    if i<2:
        # The two openings have different head heights. The folded steel
        # edge passes IN FRONT of the existing canopy without closing doors.
        width=8.303
        a(0,3.411,1.917,width,.128,.076,'404949')
        a(0,3.375,1.958,width,.065,.021,'c4c6c1')
        for j in range(7):
            x=(j-3)*width/7
            a(x,3.272,1.256,width/7-.012,.027,1.238,'595c57')
            if j%2:
                a(x,3.25,1.243,.039,.023,.917,'e6dec8')
        if i==0:
            for q in (-1,1):
                a(q*4.988,3.102,1.797,.236,6.056,.157,'d3d5cf')
                a(q*4.816,3.09,1.545,.104,5.941,.691,'373c3e')
            a(0,5.958,1.799,10.276,.233,.158,'dddcd7')
            a(0,5.803,1.257,9.755,.084,1.118,'363d3d')
            for j in range(9):
                a((j-4)*1.075,4.592,.724,.056,2.326,.254,'323b3e')
            # Blue-grey cross-course in the beige apron. Split into short
            # stones to carry the grain around the two ends of the lane.
            for j in range(18):
                a((j-8.5)*.782,.087,11.672,.775,.019,.743,
                  ('716d64','726e64','636362','79766d')[j%4])
        else:
            # Dark blades frame the small portal, with a clear opening
            # through the centre to the full doorway, as in 021.
            for q in (-1,1):
                for j in range(3):
                    u=q*(4.236+j*.554)
                    a(u,4.445,1.121,.091,8.431,1.085,'393e40')
                    a(u,4.445,1.676,.037,8.431,.041,'9fa6a8')
            for j in range(11):
                a((j-5)*.742,6.066,1.108,.063,5.023,1.089,'394347')
                a((j-5)*.742,6.066,1.655,.041,5.023,.036,'848d8b')
    if i==3:
        # Dark timber cap with separated slats and a recessed toe beneath
        # each north bench. Keep the four breaks between the planting beds.
        for u in (-21,-8,6,21):
            a(u,.169,3.096,5.836,.239,.064,'343332')
            for j in range(3):
                a(u,.275+j*.062,3.14,5.818,.052,.088,('573a2c','654739','74503c')[j])
            a(u,.426,3.154,5.809,.043,.053,'805537')
            for q in (-1,1):
                a(u+q*2.665,.167,3.145,.128,.254,.086,'999a93')
        for j in range(11):
            u=(j-5)*5.819
            a(u,8.475,1.277,5.805,.044,2.124,'4b4943')
            for k in range(4):
                a(u,8.441,.426+k*.537,5.81,.034,.04,'262e30')
            a(u,8.427,2.138,4.846,.028,.077,'eee5cc')


def library_beds(s):
    """022. Broken, low copper leaves behind the white lamp posts."""
    from study69 import SOUTH
    r=Random(22)
    for j,(x,z) in enumerate(SOUTH):
        if j in (3,4):continue
        # Sparse bronzed grasses rise over the clipped green edge.
        for i in range(45):
            u=x+r.uniform(-1.86,1.86)
            d=z+r.uniform(.41,.715)
            for k in range(4):
                t=k*pi*.5+r.random()
                s.leaf(r.choice(('8c5034','9b693c','82402a','9d4a29','a9854c')),
                       (u,.366,d),t,r.uniform(.15,.389),r.uniform(.197,.488),.044,.085)


def frontage(a):
    """O19 and 034. Dark intermediate backing behind the limestone fins.
    Keep the open glass jambs of the entrance and of the stepped corner.
    """
    # Cover only the exposed spandrels. Respect all three different heads.
    for left,right,heights in ((-26.958,-8.97,(4.26,8.323,12.41,16.472,20.557)),
                               (-8.97,11.008,(12.41,16.472,20.557)),
                               (3.527,18.761,(4.26,)),(19.857,29.207,(4.26,8.323,12.41,16.472))):
        u=(left+right)/2
        w=right-left
        for y in heights:
            a(u,y,.486,w,.82,.072,'334557')
            a(u,y+.394,.539,w,.048,.082,'929c9c')
            a(u,y-.442,.543,w,.079,.081,'242f36')
    # A visible black gasket and bright blade just above the deep portico.
    a(1.491,11.155,1.856,19.707,.146,.114,'24292d')
    a(1.491,11.276,1.88,19.707,.073,.107,'dadcd4')
    a(0,3.557,3.364,6.775,.223,.08,'aeb7b8')
    for j in range(8):
        a((j-3.5)*.812,3.411,1.31,.801,.018,3.886,'656767')
    a(0,3.393,1.236,6.133,.023,.058,'e6d4b4')


def visit(a):
    """O18. Vertical stone blades wrapping the visitor pavilion corner."""
    for i in range(4):
        u=-5.833+i*1.291
        a(u,3.272,.388,.197,5.411,.826,'d2d1c8')
        a(u+.132,3.277,.754,.074,5.405,.064,'f0eee6')
        a(u-.119,3.277,.262,.037,5.371,.588,'60686a')
    a(-3.464,5.996,.392,6.86,.139,.887,'dddcd3')
    a(-3.43,.606,.375,6.925,.172,.849,'bfbcb1')
    for q in (-1,1):
        a(-.256+q*.069,3.286,.157,.073,5.32,.239,'393f41')


def jamb(a):
    """4013. Recessed blue jamb, folded underside and joints in the hood."""
    # The blue panel on the left turns inward at the reveal. Do not move the
    # existing manual pair or put a bar through either handle.
    for i in range(3):
        a(-1.324,.671+i*.962,1.043,.628,.951,.015,'2446a1' if i!=1 else '244394')
    a(-1.013,1.597,.819,.047,2.896,.489,'162751')


def cobalt(a):
    a(-.299,2.903,1.889,3.323,.046,.079,'242b32')
    for j in range(3):
        a(-.294+1.108*(j-1),2.915,1.427,1.098,.023,.799,'525753')
    for q in (-1,1):
        a(-.294+q*1.638,2.955,1.428,.065,.164,.951,'40454b')
    # Recessed sensor with a dark flush glass face.
    a(.026,2.804,1.039,.353,.069,.064,'333839')


def mechanical(a):
    """4014. The pair of service doors is set in a much darker return."""
    for u in (4.49,5.92):
        for side in (-1,1):
            a(u+side*.646,1.699,1.006,.037,2.825,.057,'3b3f41')
        a(u,2.595,1.009,1.236,.754,.048,'353a3d')
        for j in range(9):
            a(u,2.283+.078*j,1.047,1.218,.029,.049,'747979')
        a(u,1.481,1.024,1.209,.047,.061,'747576')
    for sign in (-1,1):
        a(5.206+.111*sign,1.509,1.091,.035,.332,.056,'c5c7bf')
    a(5.193,3.214,1.704,3.633,.105,1.212,'35383b')
    for u in (4.366,6.026):
        a(u,3.152,1.877,.26,.034,.124,'dcdaca')
    # Exposed return of the narrow high glazing along the entire wing.
    for j in range(13):
        a(10.146+(j-6)*13.48/13,4.027,1.144,1.026,.055,.277,'464e52')
    a(10.146,5.048,1.019,13.614,.132,.24,'474e51')


def copper_beds(s):
    """4013–14. Low plantings and a bank of three red standpipes.
    The middle riser already belongs to campus69.beds.
    """
    a=Plane(s,26.096,-185.114,1,-.043)
    for u in (3.458,4.844):
        a.line('982f22',(u,.112,3.24),(u,.736,3.24),.059,10)
        a.line('b43628',(u,.736,3.24),(u+.145,.736,3.24),.065,9)
        a(u+.156,.736,3.24,.069,.158,.166,'ac3a27')
    for u in (3.458,4.142,4.844):
        for y,r in ((.523,.083),(.582,.073)):
            s.disk('c64931',*a.p(u,y,3.24),r,.041,n=10)
        s.disk('92332b',*a.p(u,.79,3.24),.082,.072,n=9)
    r=Random(4013)
    for j in range(179):
        x=30.953+r.uniform(-.482,.528)
        z=-181.04+r.uniform(-1.53,1.66)
        for k in range(5):
            s.leaf(r.choice(('883e23','ad7340','8a572e','713421','aa5030')),
                   (x,.296,z),r.random()*6.28,.212,r.uniform(.085,.208),.045,.051)
    # A low margin of lime blades at the outside edge of the copper bed.
    for i in range(49):
        for k in range(5):
            s.leaf(r.choice(('859048','758837','697636')),
                   (31.919,.054,-182.573+i*.069),k*1.25+r.random(),.173,r.uniform(.117,.283),.031,.05)


def foothold(s):
    """3787. Two ragged grass margins stop at the pale treads."""
    from north69 import CUT,EDGE,GOING,RISE
    r=Random(3787)
    for j in range(8):
        z=EDGE+GOING*(j+.5)
        y=.113+(j+1)*RISE
        for q in (-1,1):
            x=CUT+q*.468
            box(s,'827e74',x,y-.065,z,.041,.127,GOING-.011)
            for k in range(13):
                root=(x+q*(.047+r.uniform(.01,.191)),y-.048,z+r.uniform(-.17,.17))
                for i in range(5):
                    s.leaf(r.choice(('576735','899547','977543','778437')),
                           root,r.uniform(0,6.28),r.uniform(.075,.176),r.uniform(.082,.265),.019,.055)
        tile(s,'a09e97',CUT,y+.002,z-.129,.849,.009)
    # Contact band on the stonework, just off the last step.
    for k in range(7):
        tile(s,'716e63',CUT+.519*(k-3),.669,-224.997,.507,.032)


def north_walk(s,x):
    """3761. A pale, double-faced granite edge next to the brick strip."""
    # A shallow sloping return connects the existing lip to the brick side.
    for j in range(31):
        mid=x-15+j
        quad(s,'d0cec5',[(mid+u,y,z) for u,y,z in (
            (-.492,.155,-229.466),(-.492,.116,-229.224),
            (.492,.116,-229.224),(.492,.155,-229.466))],both=True)
        tile(s,'6b6961',mid,.117,-229.193,.985,.027)
        tile(s,'adaba2',mid,.117,-229.128,.982,.076)
    # Drained brick courses, discrete covers only in the narrow inner run.
    for pos in (x-9.5,x+5.5):
        tile(s,'464645',pos,.122,-228.391,.616,.604)
        tile(s,'8a857f',pos,.124,-228.391,.582,.572)
        for q in (-1,1):
            tile(s,'45433e',pos+q*.229,.126,-228.391,.029,.098)
        for k in range(-3,4):
            tile(s,'787368',pos+.053*k,.126,-228.391,.013,.44)


def bench_top(s,x,z):
    """3973. Bevelled edges, recessed stainless feet and knots in long grain."""
    # The original survey mesh already supplies the boards. Add rolled
    # edges, underside shadow and bolt washers without a closed top.
    r=Random(3973)
    for i in range(9):
        v=z+(i-4)*.093
        for q in (-1,1):
            quad(s,'9f6b43' if q>0 else '553021',
                 [(x+u,y,v+q*d) for u,y,d in ((-1.984,.499,.044),(-1.984,.514,.032),
                     (1.984,.514,.032),(1.984,.499,.044))],both=True)
        for j in range(11):
            u=x-1.788+j*.351+r.uniform(-.07,.07)
            tile(s,r.choice(('875236','673c2a','995d3a')),u,.513,v+r.uniform(-.029,.029),
                 r.uniform(.134,.297),.006)
    for dx in (-1.62,0,1.62):
        box(s,'474944',x+dx,.382,z,.228,.054,.817)
        for q in (-1,1):
            box(s,'909190',x+dx,.055,z+q*.356,.189,.026,.178)


def dorm_reveal(a,w,h,edge,head,lip):
    """3891. Sunshade cassette behind the lip of the cast window case."""
    # Only projecting cases get this deep shadow. The small flush vents
    # retain their previous heights. The far version keeps the solid brow.
    if lip<.3:return
    y=h/2-edge
    a(0,y-.104,head+.084,w-2*edge,.2,.086,'292e30')
    a(0,y-.183,lip-.049,w-2*edge,.05,.147,'474845')
    a(0,-h/2-.032,lip-.302,w-.041,.064,.627,'64625c')
    for q in (-1,1):
        a(q*(w*.5-edge-.034),0,lip-.029,.052,h-.366,.083,'565757')
        a(q*(w*.5-.016),0,lip+.013,.027,h,.041,'ede9df')
    for j in range(3):
        a(0,y-.045-j*.052,lip-.017,w-.39,.018,.076,'737778')


def dock(a):
    """4042–43. Recessed, dark folded head and lined entrance soffit."""
    for i in range(8):
        u=(i-3.5)*.872
        a(u,14.405,1.105,.863,.037,1.478,'757470')
        a(u,3.759,1.138,.86,.029,1.361,'696966')
    a(0,3.886,1.853,7.019,.213,.101,'404444')
    a(0,3.936,1.918,7.021,.057,.036,'c3c5c2')
    for q in (-1,1):
        a(q*3.459,9.177,1.189,.051,10.351,1.433,'777977')
        for j in range(10):
            a(q*3.414,4.539+j*1.033,1.223,.066,1.023,1.308,'b8b8b2')
    # Lens and bezel in each existing recessed step light.
    for i in range(5):
        for u in (-2.497,-.831,.831,2.497):
            y=.111*(5-i)-.061
            d=1.626+.355*i
            a(u,y,d,.173,.069,.015,'363a39')
            a(u,y+.019,d+.009,.146,.009,.009,'b8bdba')
            for j in range(3):
                a(u,y-.014+j*.009,d+.017,.128,.004,.013,'dad7bc')


def ramp_flags(a,rise):
    """4050. Ribbed guidance blocks with a dotted warning block at the bend.
    Match the slope used by the walking surface, including the level landing.
    """
    def block(v0,v1,d0,d1,h,c):
        quad(a.s,c,[a.p(-v,rise(v)+h,d) for v,d in (
            (v0,d0),(v1,d0),(v1,d1),(v0,d1))],both=True)
    for j in range(17):
        v=5.695+j*.5125
        block(v+.006,v+.505,2.724,3.251,.013,'898983')
        block(v+.012,v+.497,2.733,3.242,.015,'aba99f')
        if j in (0,1,15,16):
            for k in range(6):
                t=v+.051+.081*k
                for i in range(6):
                    d=2.787+i*.081
                    a.s.disk('797875',*a.p(-t,rise(t)+.019,d),.029,.01,n=7)
                    a.s.disk('c4c3b8',*a.p(-t,rise(t)+.026,d),.021,.009,n=7)
        else:
            for k in range(6):
                d=2.785+k*.082
                block(v+.051,v+.465,d-.029,d+.029,.017,'767770')
                block(v+.054,v+.449,d-.021,d+.02,.022,'d6d1c4')


def stand_entrance(s):
    """3641. Retaining wall caps and the joints of the grey panels."""
    for q in (-1,1):
        for i in range(7):
            z=-5.905+(i+.5)*1.687
            box(s,'b2b3ab',q*1.346,.914,z,.239,.051,1.674)
            for j in range(2):
                box(s,'353838',q*1.259,.436,z+j*.839-.418,.018,.844,.017)
            box(s,'aab1b1',q*1.342,1.002,z-.843,.142,.143,.142)
        # The folded frame continues down to the knee wall.
        box(s,'a2a8a8',q*1.343,1.773,5.927,.143,1.709,.126)
        box(s,'b5b7b1',q*1.345,.477,5.963,.193,.868,.081)
    for j in range(3):
        z=4.323+.529*j
        tile(s,'76746e',0,.059,z,2.582,.013)
    for x in (-.434,.434):
        tile(s,'79796f',x,.059,4.893,.013,2.022)


def dugout(s):
    """3626. Tubular foot rail, wheel forks and lighter hoops over the tint."""
    # The existing bearings turn around the z axis. Face the wheels in this
    # direction and put each stainless clevis on both sides of its tyre.
    for z in (-2.817,-1.367,1.367,2.817):
        for x in (-.403,.611):
            s.reed('2c3435',(x,.115,z-.061),(x,.115,z+.059),.112,16)
            s.reed('9fa7a7',(x,.115,z-.079),(x,.115,z+.079),.066,12)
            for q in (-1,1):
                s.reed('727778',(x,.115,z+.077*q),(x+.045,.251,z+.077*q),.034,6)
                s.reed('c4c9c9',(x,.115,z+.08*q),(x,.115,z+.092*q),.025,8)
            s.disk('8e9392',x+.026,.251,z,.069,.055,n=10)
    for z in (-3.014,3.014):
        s.reed('c5caca',(-.448,.242,z),(.912,.242,z),.052,7)
        for j in range(12):
            def p(t):return .963*cos(t)-.05,1.391+.995*sin(t),z
            s.reed('ecece6',p(j*.168),p((j+1)*.168),.044,7)
        s.reed('daddd3',(-.456,.238,z),(-.456,2.282,z),.042,7)
    s.reed('dfe0dc',(-.465,.286,-3.061),(-.465,.286,3.061),.036,8)
    for i in range(8):
        z=(i-3.5)*.704
        box(s,'777f7e',-.36,.397,z,.073,.112,.136)
        for q in (-1,1):
            s.reed('c5c9c0',(-.398,.388,z+.041*q),(-.411,.388,z+.041*q),.015,6)


def tunnel_exit(s):
    """3634. The folded rear screen has a deep supporting trellis."""
    for x in (5.938,6.637):
        box(s,'444846',x,2.644,0,.114,.077,6.21)
        for q in (-1,1):
            s.reed('676965',(x,.189,q*3.595),(x,2.651,q*2.818),.066,5)
        for k in range(9):
            z=(k-4)*.667
            s.reed('666966',(x,2.648,z-.323),(x,3.336,z+.322),.034,5)
            s.reed('737572',(x,2.648,z+.323),(x,3.336,z-.322),.03,5)
    for k in range(10):
        box(s,'555754',6.288,2.666,(k-4.5)*.667,.704,.051,.063)
    # A narrow return on each of the high lights. No barrier at either end.
    for q in (-1,1):
        a=Plane(s,0,3.917*q,0,-q)
        for j in range(4):
            x=(-3.995+2.91*j)*-q
            a(x,2.416,.349,2.484,.058,.377,'666766')
            a(x,2.375,.534,2.498,.049,.033,'999889')
            for u in (-1,0,1):a(x+u*1.151,2.789,.249,.061,.685,.18,'474e50')


def gym_entrance(s):
    """3690. Recessed canopy above the operable leaves and dark door mat."""
    from hall69 import SOUTH,WALL
    a=Plane(s,SOUTH,WALL,0,1)
    a(0,3.683,2.604,8.566,.101,.091,'383f41')
    a(0,3.741,2.654,8.57,.056,.047,'b6bab7')
    for j in range(8):
        u=(j-3.5)*1.046
        a(u,3.663,1.545,1.034,.039,2.033,'626462')
        if j%2==1:
            a(u,3.628,1.531,.082,.027,1.283,'e9dfc4')
    # Keep this below the door hardware and inside the entrance path.
    a(0,.068,1.795,4.87,.034,1.633,'232628')
    for j in range(25):
        a(0,.087,1.044+.062*j,4.788,.007,.026,'464645')
    for q in (-1,1):
        a(q*2.449,.077,1.788,.046,.021,1.656,'858784')


def gym_windows(s):
    """3665 and O17. Mullion brackets and a continuous head in the deep bay."""
    from hall69 import WALL
    a=Plane(s,0,WALL,0,1)
    for j in range(19):
        x=342.987+j*27.053/18
        a(x,7.783,.376,.056,3.679,.502,'353b40')
        a(x,5.79,.281,.043,.207,.123,'52585a')
        if j%2==0:
            for h in (5.994,7.211,8.422,9.605):
                a(x,h,.548,.049,.089,.744,'555d61')
        if j==18:continue
        a(x+.751,9.728,.317,1.493,.089,.263,'3b4042')
        a(x+.751,4.261,.285,1.493,.081,.164,'3a4144')
        a(x+.751,12.832,1.773,1.493,.069,.145,'48494a')
    for x in (342.979,370.052):
        a(x,8.539,1.106,.122,8.684,1.398,'6e7272')
        a(x,8.533,1.822,.154,8.716,.119,'c8c8c4')
