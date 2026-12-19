"""December 17, second survey. Exterior fittings in world metres.

The samples describe the route, not geodetic control points. Heights and
plant species are estimates. Neither source media nor phone metadata ship.
"""
from math import cos,sin,pi,atan,hypot
import random
from fieldwork import box,quad,tile,tone
from landscape41 import blades

# Half-widths in the model's own axes and approximate opaque heights.
OCCLUSION={
    'Sofa':(1.25,.39,.63),'Lip':(1.36,.51,.34),'Hedge':(1.22,.45,.63),
    'Green':(1.34,.67,.49),'Berry':(1.25,.48,.83),'Ring':(.53,.47,.36),
    'Light':(.118,.118,3.4),'Portal':(.33,.31,3.4),'Column':(.37,.37,4.58),
    'Lakeshore':(.405,.24,.88),'Innovation':(.405,.24,.88),
    'Litter':(.63,.194,.91),'Lock':(.415,.069,.81),'Planter':(1.96,.53,.47),
    'Trellis':(.072,1.99,2.96),'Beam':(2.01,.07,.08),'Stone':(1.33,.36,.41),
    'Fan':(2.08,1.42,.99),'Sleeve':(.23,.19,1.45),'Ripples':(1.95,1.82,.22),
    'Guard':(1.79,.08,.57),'Fascia':(1.95,.06,.27),
}

def footprints(lawn,road,uv):
    # Only cover paved envelopes. Water stays in the original basin mask.
    def shape(pts,grass=0):
        path=[uv(*v) for v in pts]
        lawn.polygon(path,grass)
        road.polygon(path,0)
    def rect(x,z,u,v,grass=0):
        shape([(x,z),(x,v),(u,v),(u,z)],grass)
    def diagonal(a,b,f,g,grass=0):
        shape([(-242.39+.222*z+t,z) for z,t in ((a,f),(b,f),(b,g),(a,g))],grass)
    diagonal(-22.7,47.,-.82,11.76)
    for z0,z1 in [(-19,-10.4),(-7.1,4.5),(10.4,21.5),(23.,32.7),(36.,45.8)]:
        diagonal(z0,z1,-.16,1.81,255)
    rect(-234,43.91,-176.61,55.)
    rect(-186.57,47.36,-176.52,86.71)
    rect(-231.,52.3,-187.,54.38,255)
    # Stop at the inner edge of the tree verge on the observatory avenue.
    rect(-232.32,100.62,-198.97,152.91)
    # Straight lawn borders and sunken planting around the west court.
    for u in (-232.18,-221.64):
        for v in (103.,115.,127.,139.):rect(u-2.73,v-1.25,u+2.73,v+1.25,255)
    rect(-213.8,87.22,-62.18,110.49)
    rect(-231.5,83.72,-185.,94.,255)
    rect(-180.4,80.9,-62.2,90.15)
    rect(-145.1,90.32,-72.8,95.53,255)
    rect(-152.99,81.52,-145.1,110.47)
    rect(-197.94,110.34,-169.5,111.76,255)
    rect(-199.7,109.4,-59.14,116.5)
    rect(-201.,149.2,-58.65,158.65)
    rect(-192.3,158.,-146.2,161.,255)
    rect(-127.4,158.,-82.3,161.76,255)
    rect(-66.34,101.,-34.13,158.75)
    rect(-58.87,96.2,-54.19,148.87,255)
    rect(-55.21,107.2,-49.41,154.9)
    rect(-49.12,95.8,-46.52,146.7,255)
    rect(-41.82,97.16,-33.2,150.83,255)
    rect(-41.82,124.1,-29.12,131.98)
    rect(-66.,150.64,-39.61,158.71)
    rect(-46.35,110.84,-41.37,170.14)
    road.rectangle((uv(-46.35,110.84),uv(-41.37,170.14)),255)
    rect(-146.66,148.5,-126.9,201.26)
    rect(-125.95,155.37,-62.03,164.75,255)
    rect(-124.8,156.94,-60.02,159.04)
    rect(-199.28,166.48,26.86,174.32)
    road.rectangle((uv(-199.28,166.48),uv(26.86,174.32)),255)
    rect(-151.43,165.52,-126.9,198.05)
    lawn.ellipse((uv(-143.9,181.24),uv(-135.2,193.8)),255)
    rect(-35.21,157.35,26.2,166.4)
    rect(-34.1,157.6,-18.23,163.,255)
    rect(-5.63,157.6,24.8,163.,255)
    rect(-3.6,158.35,9.58,164.12)
    rect(-37.5,69.92,26.5,81.05)
    rect(-33.6,78.65,-16.8,80.9,255)
    rect(-6.9,78.65,19.6,80.9,255)
    rect(-22.7,70.3,-2.0,71.37,255)
    rect(-209.8,114.6,-199.42,149.2)

def seat(S,low=False):
    # Wide stained hardwood planks sit proud of the pale frame. Local +Z
    # faces the lake, with a small backwards rake to the backrest.
    s=S()
    box(s,'999789',0,.205,0,2.437,.382,.678)
    if not low:
        for y in (.09,.319):box(s,'615e56',0,y,.34,2.436,.011,.008)
    box(s,'5c362c',0,.407,0,2.512,.067,.708)
    for i in range(1 if low else 6):
        box(s,('68392f','783f2f','734235')[i%3],0,.45,0 if low else -.295+.118*i,
            2.528,.042,.71 if low else .114)
    for x in (.012,1.12):s.reed('464745',(x,.426,-.28),(x,.898,-.365),.027,6)
    for i in range(1 if low else 4):
        y=.721 if low else .55+.112*i
        box(s,'723c2e',.561,y,-.247-.19*(y-.45),1.33,.436 if low else .108,.066)
    return s

def lip(S,low=False):
    s=S()
    box(s,'7e8178',0,.163,0,2.732,.32,1.11)
    box(s,'514635',0,.329,0,2.609,.04,.989)
    for z in (-.54,.54):
        box(s,'bdbbb2',0,.345,z,2.734,.077,.109)
        if not low:
            box(s,'606459',0,.285,z,2.726,.03,.085)
            for i in range(3):box(s,'a4a599',.911*(i-1),.146,z,.9,.257,.064)
    return s

def hedge(S,style=0,low=False):
    # The clipped beds and the fruited hedgerow use different proportions,
    # not one random bush repeated at different scales.
    rng=random.Random(4048+style)
    s=S()
    lush=style==2
    h=[.665,.403,1.055][style]
    strip=['394c2c','485730','303f23'][style]
    box(s,strip,0,h*.407,0,2.21,h*.588,.509 if style!=1 else .554)
    box(s,'474934',0,.03,0,2.392,.06,.702)
    for i in range(6):
        for j in (-1,1):
            x=(i-2.5)*.401+rng.uniform(-.046,.048)
            y=h*(.674+rng.uniform(-.059,.064))
            z=.21*j+rng.uniform(-.035,.043)
            c=rng.choice(['618342','789349','657c38','657f33']) if not lush else rng.choice(['496636','4a6f31','3c5935'])
            top=rng.choice(['89a54f','7c9d53','a8b160']) if not lush else rng.choice(['70974e','749447','617f3a'])
            s.bough((x,y,z),.337,.37*h,'243d23',c,top,rng.random()*6.28,low)
            if low:continue
            # Staggered basal shoots hide the dark core while letting light
            # hit individual sprigs. Each run has its own small rhythm.
            s.bough((x-.074*j,h*.237,z*1.176),.248,h*.239,'202f17','466135',c,x*2.,True)
            blades(s,rng,x,.033,z*2.12,5,.748)
            for k in range(20 if lush else 14):
                t=rng.random()*pi*1.91
                a=rng.random()*.26
                u=x+a*cos(t)
                v=z+a*sin(t)
                ly=y+h*(.226+rng.random()*.151)
                if k%3==0:
                    v=z+j*(.282+rng.random()*.104)
                    ly=y*(.54+rng.random()*.771)
                l=rng.uniform(.041,.077)
                tx,tz=l*cos(t),l*sin(t)
                col=tone(rng.choice([c,top,'79a045','496c36']),.79+.35*ly/h)
                pts=[(u-tx,ly-l*.3,v-tz),(u-tz*.45,ly,v+tx*.45),
                     (u+tx,ly+l*.622,v+tz),(u+tz*.45,ly-l*.21,v-tx*.45)]
                s.facet(pts,[.65*col,col,col*1.07,col*.85],[(0,1,2),(2,3,0),(2,1,0),(0,3,2)])
            if lush and i%2==0:
                for m in range(8):
                    s.blob(rng.choice(['a34629','bc5432','d96b32']),
                        (x+.095*sin(m*5),y+.074*cos(m*2),z+.294*j+.031*sin(m*3)),(.019,.024,.018),5,2)
    return s

def ring(S,low=False):
    s=S()
    rng=random.Random(4051)
    s.disk('665842',0,.026,0,.491,.048,n=12 if low else 28)
    for j in range(7):
        a=j*pi*2/7
        x,z=.334*sin(a),.334*cos(a)
        s.bough((x,.084,z),.161,.11,'324524','577337','96a44b',a,True)
        if not low:blades(s,rng,x,.033,z,12,.936)
    return s

def rail(S,low=False):
    s=S()
    for x in (-1.35,0.,1.35):
        s.disk('7d8785',x,.473,0,.022,.94,n=7)
        s.disk('626e70',x,.061,0,.062,.079,n=10)
    for h in (.626,.936):
        s.reed('929fa0',(-1.354,h,0),(1.354,h,0),.025 if h<.8 else .035,7 if low else 12)
    return s

def lamp(S,low=False):
    s=S()
    s.disk('797e76',0,.144,0,.115,.283,n=10)
    s.disk('d2d2c5',0,1.917,0,.072,3.702,.049,10)
    s.disk('737972',0,3.754,0,.092,.109,.252,12)
    s.disk('f6e4b1',0,3.857,0,.265,.107,.32,14)
    s.disk('a3a9a4',0,3.933,0,.369,.052,.211,16)
    if not low:
        for i in range(4):
            a=i*pi/2
            s.reed('555f5c',(.08*cos(a),3.717,.08*sin(a)),(.289*cos(a),3.919,.289*sin(a)),.012)
        s.disk('545f61',0,.346,0,.076,.014,n=9)
    return s

def slit(S,low=False):
    s=S()
    # Cast-in slot in a recessed stone frame with twin countersunk bolts.
    box(s,'575e5e',0,.021,0,.376,.04,.707)
    tile(s,'202c2d',0,.042,0,.301,.653)
    if not low:
        for i in range(15):box(s,'68706e',0,.045,(i-7)*.043,.32,.009,.013)
        for x in (-.174,.174):
            for z in (-.299,.299):s.disk('a6a294',x,.046,z,.011,.008,n=6)
    return s

# The slanted information plates share one curved brushed-steel fold.
# Each legible line is built from geometry so there is no signage texture.
ALPHA={
'A':'k5139o:ae','C':'415flo','D':'039jnk0','E':'40ko:ac',
'H':'0k:4o:ae','I':'04:2m:ko','K':'0k:4ao','L':'0ko','N':'k0o4',
'O':'139jnlf51','R':'k039da:co','S':'415bejok','T':'04:2m','V':'0m4'}
# Five rows of five points in base 36. Layout is x, baseline height.
def plate(S,label,low=False):
    s=S()
    profile=[(-.294,.008),(-.294,.88),(-.253,.908),(.222,.746),(.254,.714),(.268,.646),(.268,.021)]
    for j,((a,b),(c,d)) in enumerate(zip(profile,profile[1:])):
        quad(s,'c5c7c2' if j==2 else '969e9e',[(-.445,b,a),(.445,b,a),(.445,d,c),(-.445,d,c)],1.,True)
    for x in (-.443,.443):
        box(s,'969b97',x,.36,0,.014,.686,.544)
        quad(s,'a5acab',[(x,.698,-.28),(x,.889,-.28),(x,.741,.244),(x,.692,.244)],1.,True)
    def point(x,t):
        return (x,.921-.162*t,-.253+.475*t)
    def band(x,z,w,h,col):
        quad(s,col,[point(x,z),point(x+w,z),point(x+w,z+h),point(x,z+h)],1.,True)
    band(-.443,.009,.886,.095,'31598e')
    if low:return s
    band(-.388,.034,.035,.043,'eff4fa')
    for i in range(10):
        band(-.378,.426+i*.048+.047*(i>=4),.716 if i not in (3,9) else .534,.012,'575d60')
    if label=='LAKESHORE':
        # Small vector strokes on the sloped sign face, independent of host fonts.
        glyphs=(  # 湖 滨 步 道. Each hex pair is one x,y point.
            '0123 0526 0c29 3474 5157 38787c3c38 8e9992d2debe 96d6 9ada',
            '0123 0526 0d29 8192 3543d3d5 b5575a 57c7 a7aa 3aea 7b4e bbec',
            '16e6 3136 717a6b 73c3 492b 9aaccd cb9d3e',
            '1133 16363c 3c1e 3c6ede 6173 b193 44e4 9476 56d6dc5c56 58d8 5ada')
        for j,glyph in enumerate(glyphs):
            def pt(c):
                return point(-.379+j*.077+int(c[0],16)*.00492,.127+int(c[1],16)*.0176)
            for stroke in glyph.split():
                for k in range(0,len(stroke)-2,2):
                    s.reed('192e40',pt(stroke[k:k+2]),pt(stroke[k+2:k+4]),.00254,5)
    for k,char in enumerate(label):
        if char==' ':continue
        def pos(c):
            i=int(c,36)
            return point((-.066 if label=="LAKESHORE" else -.373)+k*.05+(i%5)*.0095,.173+(i//5)*.033)
        for stroke in ALPHA[char].split(':'):
            for a,b in zip(stroke,stroke[1:]):s.reed('192e40',pos(a),pos(b),.0033,4)
    return s

def pier(S,low=False):
    s=S()
    # Rectangular ivory fins with reveal, return and intermediate steel tabs.
    box(s,'e0dfd4',0,2.42,0,.384,4.84,.379)
    box(s,'929b99',0,.112,.0,.437,.224,.461)
    if not low:
        for x in (-.216,.216):box(s,'697779',x,2.462,-.065,.044,4.589,.167)
        for y in (.864,1.681,2.491,3.316,4.151):
            box(s,'929b9b',0,y,.19,.386,.011,.009)
        box(s,'c9cbbf',0,4.683,0,.565,.144,.483)
    return s

def col(S,low=False):
    s=S()
    n=12 if low else 32
    s.disk('aeb9b8',0,2.322,0,.357,4.648,n=n)
    for y in (.061,4.604):
        s.disk('555d5b',0,y,0,.396,.119,n=n)
    if not low:
        for y in (.165,1.581,3.091,4.478):s.disk('858f90',0,y,0,.36,.012,n=n)
        for i in (0,1):
            s.reed('899193',(0,.206,.357*(-1)**i),(0,4.504,.357*(-1)**i),.006,5)
    return s

def ceiling(S,low=False):
    # The camera looks up at the bottom face of these slats.
    s=S()
    box(s,'593929',0,.042,0,3.988,.067,5.42)
    if low:
        box(s,'a46742',0,-.014,0,3.982,.034,5.4)
    else:
        for j in range(23):
            c=['a06341','b7774f','aa6b47','9d603d','ab704c'][j%5]
            box(s,c,(j-11)*.173,0.,0,.166,.056,5.365)
        for x in (-1.706,1.706):
            for z in (-1.61,1.61):
                s.disk('473633',x,-.04,z,.106,.031,n=12)
                s.disk('ffe8b6',x,-.061,z,.077,.016,n=12)
    return s

def trellis(S,low=False):
    s=S()
    for z in (-1.944,1.944):
        box(s,'e5e6de',0,1.826,z,.163,3.617,.15)
        box(s,'bec2bb',0,.117,z,.276,.234,.276)
        box(s,'c7cbbe',0,3.482,z,.206,.312,.218)
        if not low:
            for dx in (-.093,.093):
                for dz in [-.092,.092]:s.disk('798480',dx,.244,z+dz,.019,.047,n=6)
            box(s,'959f9b',0,3.312,z,.211,.024,.22)
    box(s,'f5f2e8',0,3.693,0,.226,.197,4.176)
    box(s,'aeb8b4',0,3.579,0,.124,.048,3.743)
    return s

def beam(S,low=False):
    s=S()
    for z in (-1.944,1.944):
        box(s,'dfe1da',0,3.548,z,4.015,.189,.194)
        if not low:
            box(s,'7d8a83',0,3.466,z*.948,4.016,.023,.026)
    for i in (-1,0,1):
        box(s,'899997',0,3.666,i*1.145,4.01,.019,.024)
    if not low:
        for i in range(5):
            for j in (-1,1):
                s.reed('99a39c',(-1.942,i*.007+3.648,j*1.539+i*.048),(1.942,i*.007+3.648,j*1.539+i*.048),.0048,4)
        for x in (-1.116,.0,1.116):box(s,'acb9b0',x,3.675,0,.018,.019,3.877)
    return s

def bench_wall(S,low=False):
    s=S()
    box(s,'888b80',0,.19,0,3.997,.372,1.12)
    box(s,'514130',0,.395,0,3.997,.082,1.125)
    if low:box(s,'905537',0,.451,.389,3.974,.068,.636)
    else:
        for i in range(6):
            box(s,['925e43','a06342','88593d'][i%3],0,.449,.121+.107*i,3.996,.058,.099)
        box(s,'936143',0,.334,.703,3.984,.204,.057)
    return s

def lock(S,low=False):
    # Inverted stainless hoops, rolled around a single radius at each corner.
    s=S()
    for sign in (-1,1):
        x=sign*.364
        s.disk('808787',x,.026,0,.066,.044,n=8)
        s.disk('a9afad',x,.351,0,.024,.68,n=8)
        start=(x,.691,0)
        count=2 if low else 6
        for j in range(count):
            u=pi*.5*(j+1)/count
            end=(sign*(.215+.149*cos(u)),.691+.149*sin(u),0)
            s.reed('a3aca9',start,end,.025,6)
            start=end
    s.reed('b9c2bf',(-.215,.84,0),(.215,.84,0),.025,7)
    return s

def litter(S,low=False):
    s=S()
    for sign in (-1,1):
        x=.289*sign
        box(s,'424a48',x,.476,0,.562,.921,.445)
        box(s,'777e75',x,.957,0,.582,.048,.486)
        box(s,'313d40',x,.737,.232,.372,.12,.015)
        box(s,'365762' if sign<0 else '465644',x,.383,.235,.444,.477,.024)
        if not low:
            box(s,'a9b4a3',x,.82,.261,.413,.046,.128)
            for i in range(3):
                a=2*pi*i/3
                b=2*pi*(i+1)/3
                s.reed('d1d6c6',(x+.076*sin(a),.424+.076*cos(a),.254),
                      (x+.076*sin(b),.424+.076*cos(b),.254),.012,4)
    return s

def ripple(S,low=False):
    # IMG_4147–4150. Alternating precast diagonal baffles in a shallow
    # stone trough. Dark joints between elements are real open recesses.
    s=S()
    box(s,'44545a',0,.124,0,3.997,.22,3.617)
    for z in (-1.837,1.837):
        box(s,'ada899',0,.237,z,3.996,.464,.219)
        box(s,'ded6c6',0,.48,z,4.,.074,.264)
    for k in range(4):
        for j in range(4):
            x=k-1.5
            z=(j-1.5)*.832
            flip=(j+k)%2
            pts=[(x+a,.466 if (m+flip)%2 else .238,z+b)
                for m,(a,b) in enumerate(((-.48,-.394),(-.48,.394),(.48,.394),(.48,-.394)))]
            if flip:pts=pts[1:]+pts[:1]
            cs=['b6b3a9','a7a799','9fa49d','b6b5ae']
            s.facet(pts,[tone(cs[(k+j)%4],g) for g in (1.,.66,1.,.78)],[(0,1,2),(0,2,3)])
            if not low:
                s.reed('c9c8b7',pts[1],pts[3],.026,5)
    return s

def fascia(S,low=False):
    s=S()
    box(s,'b0a694',0,.168,0,4.,.352,.145)
    box(s,'69564a',0,-.034,0,4.,.056,.171)
    box(s,'d3c8b7',0,.363,0,4.,.062,.18)
    if not low:
        for i in (-1,0,1):box(s,'857b6f',i,.162,0,.013,.358,.15)
    return s

def guard(S,low=False):
    s=S()
    for x in (-1.78,0.):
        box(s,'676f71',x,.502,.0,.079,.963,.1)
        box(s,'7f8687',x,.055,.0,.141,.073,.182)
    for j in range(5):
        box(s,'8d999c',0,.213+.175*j,.059,3.56,.069,.044)
    box(s,'bac0bd',0,1.005,0,3.563,.078,.194)
    if not low:
        for x in (-1.78,0.):
            for j in range(5):s.reed('525954',(x,.213+.175*j,.065),(x,.213+.175*j,.093),.013)
    return s

def fan(S,low=False):
    # Sloped dry overflow. Use actual raised ribs so parallax stays correct
    # at grazing view angles. The far mesh preserves the external silhouette.
    s=S()
    box(s,'978874',0,.072,0,4.,.148,3.99)
    box(s,'b8ac98',0,.868,-1.76,4.,1.696,.525)
    for sign in (-1,1):
        quad(s,'a7957b',[(sign*2,.132,-1.76),(sign*2,1.68,-1.76),
                         (sign*2,.169,-.297),(sign*2,.132,-.297)],1.,True)
    def q(x,y,lift=0):return (x,.161+y*1.513,-.296-y*1.372+lift)
    quad(s,'6d5e4e',[q(-2,0),q(2,0),q(2,1),q(-2,1)],.77,True)
    for d in (-1,1):
        a,b=(1.70*d,2.*d)
        quad(s,'b3a184',[q(a,0,.093),q(b,0,.093),q(b,1,.093),q(a,1,.093)],1.,True)
        s.reed('bca989',q(a,0,.06),q(a,1,.06),.066,6)
    box(s,'d2c4aa',0,1.721,-1.653,4.,.108,.631)
    box(s,'83705c',0,1.602,-1.508,4.,.071,.041)
    count=6 if low else 10
    for j in range(7):
        for i in range(count):
            a=(i+.5)*3.4/count-1.7
            b=(j+.5)/7
            dx,dz=1.7/count,.5/7
            for sign in (-1,1):
                s.reed('af926d',q(a-dx,b+sign*dz,.047),q(a+dx,b-sign*dz,.047),.032,5)
    # Individually varied rocks rest in the shallow channel.
    for x,z,r,c in [(-1.17,.366,.595,'938674'),(-.45,.92,.281,'b5a685'),
                    (.47,.477,.466,'766e60'),(1.33,.987,.527,'a3917a')]:
        s.blob(c,(x,.138+.512*r,z),(r,r*.76,r*.867),6 if low else 9,3 if low else 5,x*1.19,p=.728)
    box(s,'ada28e',0,.289,1.907,4.,.34,.159)
    return s

def sleeve(S,low=False):
    s=S()
    for dx in (-1.,1.):
        p=(dx*.19,0.,0.)
        for i in range(5):
            y=(i+1)*.563
            u=(dx*(.19+.037*i*i),y,.034*i)
            s.reed('644734' if i<2 else 'b18b57',p,u,.123 if i<2 else .146,8)
            if i:s.blob('644734' if i<2 else 'a47e4f',p,(.128,.121,.128),8,4)
            if i>1 and not low:
                for v in (.03,.216,.457,.701,.943):
                    a=tuple(x*(1.-v)+t*v for x,t in zip(p,u))
                    b=tuple(x*.958+t*.042 for x,t in zip(a,u))
                    s.reed('917442',a,b,.153,9)
            p=u
    return s

def set_back(S,low=False):
    # White portal with a recessed shadow reveal and a glazed steel lintel.
    # Local +Z is outside. No geometry crosses the operable door below 3.8 m.
    s=S()
    for x in (-4.48,4.48):
        box(s,'e4e3da',x,4.59,-.135,.48,9.18,1.275)
        box(s,'b2bbb7',x*.945,4.563,-.143,.085,8.572,1.245)
        box(s,'9e9f94',x,.147,-.135,.528,.29,1.299)
        if not low:
            for j in range(1,9):box(s,'a9a69f',x,j+.072,.509,.49,.014,.016)
    box(s,'e1e2d9',0,9.24,-.134,9.45,.346,1.271)
    box(s,'dddcd5',0,4.014,-.081,9.19,.372,1.177)
    box(s,'8e918e',0,3.807,-.082,8.87,.065,1.11)
    box(s,'aeb8b6',0,4.247,-.21,8.453,.079,.462)
    for x in (-2.073,0.,2.073):
        box(s,'878f8c',x,6.633,-.556,.097,4.896,.127)
    if not low:
        for j in range(1,11):box(s,'959b98',j*.83-4.586,9.24,.502,.012,.33,.01)
        for x in (-3.,-1.,1.,3.):s.disk('ffebb4',x,3.754,-.073,.072,.05,n=9)
    return s


def install(S,objects,add,layout,data):
    rng=random.Random(11121113)
    flat=layout['campus']
    def register(key,gen,material,*args):
        for low in (False,True):
            tag=('far' if low else '')+'fw42'+key
            objects[tag]=gen(S,*args,low)
            data['relief36'][tag]=material
    for name,fn,mat in [
        ('Sofa',seat,26),('Lip',lip,24),('Ring',ring,27),('Rail',rail,24),
        ('Light',lamp,40),('Drain',slit,24),('Portal',pier,24),('Column',col,24),
        ('Ceiling',ceiling,41),('Trellis',trellis,24),('Beam',beam,24),
        ('Guard',guard,24),('Sleeve',sleeve,26),('Fan',fan,24),
        ('Fascia',fascia,24),('Entry',set_back,40),
        ('Planter',bench_wall,26),('Lock',lock,24),('Litter',litter,24),
        ('Ripples',ripple,24)]:
        register(name,fn,mat)
    for i,key in enumerate(['Hedge','Green','Berry']):register(key,hedge,27,i)
    register('Lakeshore',plate,24,'LAKESHORE')
    register('Innovation',plate,24,'INNOVATION RD')

    def place(k,x,z,angle=0,scale=1,y=.012):
        add('fw42'+k,x,z,scale,angle,y)
    def trees(kind,x,z,k,y=.01):
        a=rng.random()*2*pi
        add('canopy'+str(kind),x,z,k,a,y)
        place('Ring',x,z,a,.938,y)
    def relocate(x,z):
        return (-248<x<-224 and -20.5<z<53.4) or (-186.6<x<-179 and 54<z<84.)
    # Surveyed slender street trees replace the generated willows that used
    # to grow out of the curtain wall, including their old ground companions.
    for key in ('canopy1','fwFineTree','shoreIris','rushes'):
        if key in flat:flat[key][:]=[p for p in flat[key] if not relocate(p[0],p[2])]
    # Two short edging sections used to protrude from the wider terrace.
    # The new continuous granite underneath leaves their navigation intact.
    flat['fwPath255'][:]=[p for p in flat['fwPath255'] if not(-234<p[0]<-176 and 42<p[2]<54)]
    flat['fwBorder3'][:]=[p for p in flat['fwBorder3'] if not(-186<p[0]<-184 and 48<p[2]<65)]
    # Keep the new wash line away from the cycling bays and low channel.
    for key in ('canopy0','canopy3','canopy4','grass','ginkgo','fwFineTree'):
        for r in flat.get(key,[]):
            if -191.<r[0]<-162.8 and 158.5<r[2]<160.21:r[2]+=2.44
            if -6.9<r[0]<9.5 and 159.7<r[2]<167.14:r[2]+=3.9
    a=pi*.5+atan(.222)
    def side(z,dist):return -242.39+.222*z+dist
    # 4042-4061. Open up a turning space at every change of level.
    for z in [-17.1,-13.2,-3.3,1.5,12.45,16.7,20.3,25.3,30.45,38.2,42.5]:
        trees(4,side(z,1.242),z,rng.uniform(.586,.712))
    for z in [-15.3,6.68,2.93,14.12,27.95,40.24]:
        place('Sofa',side(z,2.118),z,a)
    for z in (-17.88,-15.24,-12.60,-5.61,-2.97,-.33,2.31,11.91,14.55,17.19,19.83,24.15,26.79,29.43,32.07,37.32,39.96,42.6):
        place('Hedge',side(z,.684),z,a,1.072)
    for z in (-18.2,-9.45,-3.3,5.6,11.34,18.,24.1,31.98,38.3,44.1):
        place('Portal',side(z,.295),z,a)
    for z in (-11.28,.14,18.94,32.11,43.18):
        place('Light',side(z,2.044),z,a)
    for z in (-11.4,-.6,10.2,21.,31.8,42.6):
        place('Drain',side(z,8.93),z,a)
    for z in (5.39,9.93):
        place('Rail',side(z,1.881),z,a+pi*.5,.942)
    for z in (22.36,35.04):place('Green',side(z,.708),z,a,.865)
    place('Lakeshore',side(21.86,1.68),21.86,a)
    # 4061-4067. The long seat wall stops on both sides of the passage.
    # The local glass surface is z=54.2 and the seat faces north.
    for left,n in [(-228.28,4),(-207.1,4)]:
        for j in range(n):
            x=left+j*4
            if left==-228.28 and j==1:continue  # separate stair at the corner
            place('Planter',x,52.43,pi)
            place('Green',x-.921,52.631,pi,.84,.422)
            place('Green',x+.921,52.631,pi,.84,.422)
            trees(5,x,53.435,rng.uniform(.618,.73))
    for x in [-211.11,-208.95,-192.31]:
        place('Rail',x,52.72,pi*.5,.931)
    for x in [-228.4,-218.7,-202.38,-189.4]:
        place('Light',x,51.02)
    for z in (56.,62.7,69.4,76.1,82.8):
        trees(4,-184.77,z,.68)
        place('Light',-184.22,z+1.752)
        if z<80:place('Hedge',-184.91,z+3.35,pi*.5,1.16)
    for z in (55.9,58.5,61.1,63.7,66.3,72.61,75.21,77.81,80.41):
        place('Green',-177.99,z,pi*.5,1.105)
    # North face and recessed west entrance of the Innovation Building.
    # The original west overhang underside is 4.8 m above the glass base.
    for i in range(10):
        x=-197.33+4*i
        place('Ceiling',x,114.42,y=4.665)
        place('Fascia',x,111.709,y=4.624)
    place('Fascia',-199.36,114.04,pi*.5,1.158,4.623)
    for x in (-197.01,-189.01,-181.01,-173.01,-165.01,-158.56):
        place('Column',x,112.076)
    for z in (117.02,122.42,142.14,147.54):
        place('Rail',-202.351,z,pi*.5,1.103)
    for z in (118.5,121.2,123.9,126.6,139.5,142.2,144.9,147.6):
        place('Lip',-201.236,z,pi*.5)
        place('Green',-201.236,z,pi*.5,1.105,.381)
    for z in (118.5,125.9,141.4,147.6):place('Light',-209.2,z)
    # 4097-4105, 4111-4124. Brushed U racks and a porous fruiting hedge
    # behind the cycle row. The through route and the IB south door stay clear.
    place('Innovation',-191.14,157.719,pi)
    for i in range(16):
        x=-189.85+2.68*i
        place('Berry',x,159.553,pi,1.063)
    for i in range(16):
        x=-187.64+1.487*i
        place('Lock',x,158.117,pi*.5)
        if i in (0,1,4,8,9,14):
            add('bicycleOchre' if i in (0,8) else 'bicycle',x+.17,158.086,.925,pi*.5+rng.uniform(-.24,.19),.027)
    for x in (-193.32,-185.,-176.68,-168.36,-160.04):
        place('Column',x,153.018)
    for i in range(10):
        x=-197.25+4*i
        place('Ceiling',x,151.952,y=4.638)
        place('Fascia',x,154.645,y=4.612)
    for x in (-199.238,-159.242):place('Fascia',x,151.99,pi*.5,1.336,4.617)
    for i in range(14):
        x=-189.21+2.65*i
        place('Green',x,150.802,0.,1.069)
    for i in range(12):
        x=-122.19+2.71*i
        place('Hedge',x,151.27,0.,1.096)
    for x in (-124.2,-108.75,-93.3,-77.85,-62.4):
        place('Light',x,152.71)
    for x in (-146.35,-86.05):place('Litter',x,157.892,pi)
    for j in range(7):
        z=99.07+7.19*j
        # The measured centreline bends east at the southern junction.
        shift=max(0.,z-101.)*.018
        trees(4,-48.237+shift,z,rng.uniform(.62,.79))
        place('Green',-48.04+shift,z+2.93,pi*.5,1.034)
        if j%2==0:place('Light',-48.77+shift,z+1.14)
    # 4125-4145. The retaining channel is set back from the arrival route.
    # Its profile and the wrapped stems are estimated from the bridge views.
    place('Entry',-11.69,158.63)
    for x in (-2.23,1.77,5.77):place('Fan',x,161.236)
    for x in (-3.623,-.063,3.497,7.057):place('Guard',x,163.862)
    for x in (-5.26,9.12):
        place('Sleeve',x,161.548,0.,.908)
        for i in (-.512,.512):place('Ring',x+i,161.598)
    for x in (-28.4,-25.66,-22.92,12.14,14.88,17.62,20.36,23.1):
        place('Hedge',x,161.96,0.,1.13)
    for x in (-29.68,-17.18,-6.28,11.32,24.48):place('Light',x,164.413)
    # Across the water, pale segmented coping bounds the waterside strip.
    for i in range(9):
        x=-193.781+2.719*i
        place('Lip',x,110.716)
        place('Green',x,110.716,pi,1.073,.392)
    for x in (-233.6,-222.7):
        for z in (103.,115.,127.,139.):
            for u in (-1.112,1.112):
                place('Green',x+1.28+u,z+.596,0.,.967)
    for x in (-232.07,-221.18):
        place('Sofa',x,134.234,pi)
        place('Light',x-2.42,134.34)
    for x in (-162.61,-153.04,-120.48,-110.53,-100.58,-90.63,-80.68,-70.73,-60.78,-51.03):
        for dx in (-1.16,1.16):place('Green',x+dx,165.51,0.,.956)
    for x in (-149.41,-128.71):
        place('Light',x,168.04)
        place('Hedge',x,162.87,pi*.5,1.192)
    for x in (-191.6,-171.8,-118.1,-83.5,-50.1):
        add('fwWhiteLamp',x,165.122,1.,pi*.5)
    # 4146-4157. A chain of white beams between the study-court planting
    # and the low diagonal stone trough. Keep breaks at both approaches.
    for start,n in [(-32.24,4),(-4.19,5)]:
        for i in range(n+1):
            place('Trellis',start+4.*i,75.974)
        for i in range(n):
            x=start+2.+i*4.
            place('Beam',x,75.974)
            place('Planter',x,78.631,pi)
            for dx in (-.998,.998):place('Green',x+dx,78.932,pi,.853,.381)
            if i%2==0:trees(5,x,79.727,.722)
            for dx in (-.949,.949):
                place('Hedge',x+dx,73.341,pi,.851)
        for x in (start+.68,start+4*n-.68):place('Light',x,72.47)
    for i in range(4):place('Ripples',-30.247+4*i,70.397)
    for x in (-32.379,-16.105):
        place('Lip',x,70.397,pi*.5,1.44)
        place('Green',x,70.397,pi*.5,1.51,.562)
    data['vegetation38']['crownCounts']=[len(flat['canopy'+str(i)]) for i in range(7)]
    data['lakeshore42']={
        'districts':['conference-waterfront','innovation','research-court'],
        'sources':[['IMG_4042–4069','promenade, seating, handrails, information plate'],
                   ['IMG_4070–4096','stone banding, arcade, recessed planting'],
                   ['IMG_4097–4124','street sign, parking hoops, fruiting hedge, whitewash'],
                   ['IMG_4125–4164','forecourt, steel frames, trough and garden walls']],
        'accuracy':'Dimensions, species and positions inferred from views and model footprints.',
        'instances':{k:len(v) for k,v in flat.items() if k.startswith('fw42')}}
