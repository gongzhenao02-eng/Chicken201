"""A centimetre-scale workshop for the open studios.
Draw in a one-unit envelope, local x right, y high, z towards the viewer.
The same indexed solids are compiled once into the two clients' iris meshes.
"""
from functools import lru_cache
import math
import numpy as np
from math import sin,cos,pi,sqrt

INK='28353d'
CHAR='444b4c'
AL='b0bab8'
MILK='f1e6cc'
PAPER='fff2d5'
BRASS='d4a453'
ASH='be8960'
LEAF='4b8054'
AQUA='63b4b5'
SUN='ffe9ab'
RED='c25242'
OCEAN='416586'
DARK='172934'
MAP='rgbtyonwpskacivmhuflzeqdxj'
PALETTE='c55040 50815a 3e7198 298582 edba49 e78340 294661 ece9dc cd8195 9ba7aa 2c3039 ba8052 85c8cf d1c599 8368aa a04b53 815036 7c975a 62868e b5ada3 744b36 ecd180 5b4e48 517f8d 98ac4a b9b4bf'.split()
COL=dict(zip(MAP,PALETTE,strict=True))
TAU=2*pi

@lru_cache(None)
def pigment(c):
    return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))

def tint(c,v):
    return tuple(min(1,j*v) for j in pigment(c))

@lru_cache(None)
def sweep(n,power):
    vals=[]
    for j in range(n):
        u=(j+.5)*TAU/n
        x,z=sin(u),cos(u)
        vals.append((math.copysign(abs(x)**power,x),math.copysign(abs(z)**power,z),.93-.174*x+.095*z))
    k=max(x for x,z,g in vals)
    return [(x/k,z/k,g) for x,z,g in vals]

class Form:
    def __init__(self):
        self.vertices=[]
        self.color=[]
        self.faces=[]

    def poly(self,pts,c):
        b=len(self.vertices)
        self.vertices.extend(pts)
        self.color.extend([pigment(c)]*len(pts))
        for j in range(1,len(pts)-1):
            self.faces.extend(((b,b+j,b+j+1),(b,b+j+1,b+j)))

    def loft(self,c,rows,n=8,power=1,axis=1):
        # Rows are (height, diam x, diam z, shift x, shift z).
        b=len(self.vertices)
        angles=sweep(n,power)
        for j,row in enumerate(rows):
            h,w,d,*more=row
            a,r=more if more else (0,0)
            for x,z,g in angles:
                pt=a+x*w*.5,h,r+z*d*.5
                if axis==2:pt=(pt[0],-pt[2],pt[1])
                if axis==0:pt=(pt[1],-pt[0],pt[2])
                self.vertices.append(pt)
                self.color.append(tint(c,g*(.61+.54*j/(len(rows)-1))))
        for k in range(1,len(rows)):
            for j in range(n):
                a=b+(k-1)*n+j
                d=b+(k-1)*n+(j+1)%n
                self.faces.extend(((a,d,a+n),(a+n,d,d+n)))
        end=b+(len(rows)-1)*n
        for j in range(1,n-1):
            self.faces.extend(((b,b+j+1,b+j),(end,end+j,end+j+1)))

    def box(self,c,x,y,z,w,h,d):
        self.loft(c,[(y-h*.5,w,d,x,z),(y+h*.5,w,d,x,z)],4)

    def disk(self,c,x,y,z,w,h,d,n=10):
        self.loft(c,[(y-h*.5,w,d,x,z),(y+h*.5,w,d,x,z)],n)

    def face(self,c,x,y,z,w,h,d,n=10):
        self.loft(c,[(z-d*.5,w,h,x,-y),(z+d*.5,w,h,x,-y)],n,1,2)

    def oval(self,c,x,y,z,w,h,d,n=8):
        self.loft(c,[(y+v*h,s*w,s*d,x,z)for v,s in
                   ((-.5,.28),(-.27,.85),(.05,1),(.333,.769),(.5,.216))],n)

    def bar(self,c,p,q,r=.03):
        a,b,d=[q[j]-p[j]for j in range(3)]
        h=sqrt(a*a+b*b+d*d)
        if h<.000001:raise ValueError((p,q))
        v=math.hypot(a,b)
        if v>1e-6:r1=(b/v,-a/v,0);r2=(a*d/(v*h),b*d/(v*h),-v/h)
        else:r1=(1,0,0);r2=(0,math.copysign(1,d),0)
        base=len(self.vertices)
        for pt in (p,q):
            for i,j,g in [(1,1,.9),(-1,1,.66),(-1,-1,.72),(1,-1,1.11)]:
                self.vertices.append(tuple(pt[k]+r*(i*r1[k]+j*r2[k]) for k in range(3)))
                self.color.append(tint(c,g))
        for i in range(4):
            j=(i+1)%4
            self.faces.extend(((base+i,base+j,base+i+4),(base+i+4,base+j,base+j+4)))
        self.faces.extend(tuple(base+j for j in f)for f in [(0,2,1),(0,3,2),(4,5,6),(4,6,7)])

    def line(self,c,r,*points):
        for p,q in zip(points,points[1:]):self.bar(c,p,q,r)

    def loop(self,c,x,y,z,w,h,r=.034,axis=2,n=12,begin=0,end=2*pi):
        start=len(self.vertices)
        for i in range(n+1):
            t=begin+(end-begin)*i/n
            for u,v,g in ((-1,-1,.65),(1,-1,.83),(1,1,1.05),(-1,1,.85)):
                a,b=(w/2+u*r)*cos(t),(h/2+u*r)*sin(t)
                k=(a,b,v*r)if axis==2 else ((a,v*r,b) if axis==1 else (v*r,b,a))
                self.vertices.append((x+k[0],y+k[1],z+k[2]))
                self.color.append(tint(c,g*(1+.129*sin(t))))
            if i:
                for k in range(4):
                    a=start+(i-1)*4+k
                    b=start+(i-1)*4+(k+1)%4
                    if axis==2:self.faces.extend([(a,a+4,b),(b,a+4,b+4)])
                    else:self.faces.extend([(a,b,a+4),(b,b+4,a+4)])

    def arrays(self):
        return np.asarray(self.vertices),np.asarray(self.color),np.asarray(self.faces,dtype=np.int32)

    def include(self,other):
        v,c,f=other
        self.faces.extend(f+len(self.vertices))
        self.vertices.extend(v)
        self.color.extend(c)

    def shade(self):
        return self.arrays()

# Body alphabet. The silhouettes also define the far LOD.
# Rounded, square, pear, spindle, flask, dome, flare, sleeve, tapered,
# carafe, vessel, metal tin and bean. Each list is a real swept contour.
PROFILES={
 'a':(.0,[(0,.92),(.045,1),(.95,1),(1,.93)]),
 'b':(.36,[(0,.77),(.14,.97),(.56,1),(.86,.96),(1,.78)]),
 'c':(1,[(0,.91),(.085,1),(.89,1),(1,.95)]),
 'd':(1,[(0,.73),(.13,.89),(.49,1),(.71,.92),(.9,.63),(1,.23)]),
 'e':(1,[(0,.85),(.09,1),(.51,.93),(.68,.36),(.94,.31),(1,.39)]),
 'f':(1,[(0,.88),(.08,1),(.82,.32),(1,.18)]),
 'g':(1,[(0,.32),(.14,.44),(.8,.69),(.97,1),(1,.95)]),
 'h':(.57,[(0,.86),(.12,.91),(.73,.86),(.77,1),(.94,1),(1,.8)]),
 'i':(.28,[(0,.99),(.065,1),(.07,.56),(.79,.51),(.88,.88),(.97,.88),(1,.68)]),
 'j':(1,[(0,.8),(.07,1),(.21,.84),(.44,.39),(.84,.52),(1,.83)]),
 'k':(1,[(0,.48),(.12,.62),(.33,.89),(.83,1),(1,.97)]),
 'l':(1,[(0,.98),(.08,1),(.125,.9),(.89,.9),(.92,1),(1,1)]),
 'm':(1,[(0,.62),(.1,.78),(.33,.96),(.66,1),(.85,.82),(1,.34)])}
def body(o,k,c):
    B,R,F,D,V,L,H=o.box,o.bar,o.face,o.disk,o.oval,o.line,o.loop
    if k in PROFILES:
        p,rows=PROFILES[k]
        o.loft(c,[(y,w,w) for y,w in rows],8,p or .28)
    elif k=='n':V(c,0,.5,0,1,1,1,10)
    elif k=='o':H(c,0,.51,0,.85,.86,.084)
    elif k=='p':F(c,0,.5,0,1,1,.86,12)
    elif k=='q': # round detailed column with foot and neck
        D(CHAR,0,.063,0,1,.126,1)
        D(AL,0,.4,0,.193,.66,.193,6)
        V(c,0,.779,0,.968,.449,.969)
    elif k=='r': # sloping instrument housing
        o.loft(c,[(0,.98,1),(.14,1,1),(.94,.91,.38,0,-.29),(1,.89,.29,0,-.318)],4)
    elif k=='s': # console with base and tilted back
        B(CHAR,0,.07,0,1,.14,1)
        R(c,(-.46,.12,-.265),(-.46,.91,-.42),.042)
        B(c,0,.535,-.336,1,.93,.229)
        B(c,0,.194,.023,1,.155,.92)
    elif k=='t': # light pedestal
        D(INK,0,.068,0,.88,.135,.88)
        B(AL,0,.455,-.08,.118,.756,.162)
        B(c,0,.807,0,1,.387,.783)
    elif k=='u': # trivet, bench, stand
        for a in (-1,1):
            for z in (-1,1):R(CHAR,(a*.46,.018,z*.44),(a*.337,.87,z*.35),.035)
        B(c,0,.908,0,1,.18,1)
    elif k=='v':
        for a in (-1,1):R(c,(a*.44,.04,0),(0,.94,0),.043)
        B(ASH,0,.413,0,.62,.067,.508)
        R(INK,(0,.92,0),(0,.04,-.466),.029)
    elif k=='w': # two-wheel cart
        for a in (-1,1):
            F(INK,a*.296,.174,.28,.33,.348,.153)
            F(AL,a*.296,.174,.366,.15,.16,.047)
        B(c,0,.564,0,.959,.521,.756)
        L(CHAR,.034,(-.45,.76,0),(-.45,.979,0),(-.114,.979,0))
    elif k=='x':
        for a in (-1,1):
            B(c,a*.455,.52,0,.089,.97,.75)
        B(CHAR,0,.065,0,1,.125,1)
        B(c,0,.934,0,1,.123,.857)
    elif k=='y': # portable basket
        o.loft(c,[(0,.79,.72),(.518,1,1),(.6,1,1)],8,.48)
        H(ASH,0,.585,0,.86,.786,.033,2,10,0,pi)
        o.loft(INK,[(.598,.88,.85),(.609,.87,.83)],8,.48)
    elif k=='z': # hinged spine
        B(c,0,.517,-.19,1,.968,.494)
        for i in (-1,1):B(PAPER,i*.23,.532,.11,.448,.86,.319)
        B(ASH,0,.5,.25,.025,.961,.09)
    elif k=='A': # open book on a V
        for a in (-1,1):
            o.loft(c,[(0,.046,.98),(.915,.041,.98,a*.476,0)],4)
            o.loft(PAPER,[(.094,.035,.94),(.973,.04,.94,a*.431,0)],4)
    elif k=='B': # bottle with shoulder and stopper
        o.loft(c,
               [(0,.92,.92),(.03,1,1),(.61,1,1),(.74,.455,.455),(.922,.46,.46)])
        D(INK,0,.935,0,.553,.129,.553)
    elif k=='C': # bent arm and stage
        B(CHAR,-.017,.056,0,.893,.111,.852)
        L(c,.07,(-.22,.109,0),(-.388,.54,0),(-.17,.86,0),(.231,.863,0))
        B(AL,.201,.383,0,.503,.07,.625)
        R(INK,(.213,.659,0),(.341,.981,0),.082)
    elif k=='D':
        B(CHAR,0,.064,0,.953,.126,.906)
        D(AL,0,.432,0,.16,.767,.174)
        F(c,0,.689,0,1,.626,.495,12)
    elif k=='E': # horizontal roll
        o.loft(c,[(-.5,.84,.86,-.48,0),(-.445,1,1,-.5,0),(.44,1,1,-.5,0),(.5,.87,.89,-.5,0)],10,1,0)
    elif k=='F': # handled hand tool
        L(ASH,.071,(0,.04,0),(-.025,.38,0),(0,.883,0))
        B(c,0,.88,0,.94,.232,.596)
    elif k=='G': # fan, paddle
        B(ASH,0,.275,0,.138,.55,.42)
        o.loft(c,[(.39,.206,.314),(.483,.891,.38),(.746,.994,.436),(1,.812,.368)],8,.49)
    elif k=='H': # narrow neck
        V(c,0,.344,0,.945,.691,.879)
        R(AL,(0,.624,0),(.048,.92,0),.087)
        D(CHAR,.046,.952,0,.486,.094,.546)
    elif k=='I': # articulated shaft
        R(c,(-.2,.06,0),(.214,.93,0),.104)
        R(INK,(-.18,.07,0),(-.038,.33,0),.143)
        R(AL,(.157,.823,0),(.212,.956,0),.163)
    elif k=='J':
        o.loft(c,[(0,.917,.867),(.111,1,1),(.823,.82,.81),(1,.628,.59)],8,.57)
        H(CHAR,.46,.55,0,.381,.576,.053)
    elif k=='K':
        for i in (-1,1):
            R(c,(i*.406,.114,0),(-i*.272,.927,0),.056)
        F(CHAR,0,.624,.05,.172,.172,.146)
    elif k=='L': # optical tube on fork
        for i in (-1,1):R(INK,(i*.43,.02,0),(0,.727,0),.044)
        R(INK,(0,.717,0),(0,.019,-.442),.04)
        R(c,(-.451,.645,0),(.423,.898,0),.114)
        R(AL,(.332,.863,0),(.441,.9,0),.138)
    elif k=='M': # tapered stack
        for j in range(4):B(c if j%2==0 else ASH,0,.119+j*.249,0,1-j*.118,.243,.85-j*.096)
    elif k=='N': # canopy
        for a in (-1,1):
            B(ASH,a*.329,.402,0,.075,.75,.083)
            R(c,(a*.478,.713,0),(0,.985,0),.041)
        B(c,0,.686,0,.916,.071,.797)
        B(CHAR,0,.058,0,.869,.114,.758)
    elif k=='O':
        H(c,0,.486,0,.803,.773,.114,1)
    elif k=='P': # wire birdcage
        D(c,0,.053,0,.954,.107,.954)
        for i in range(7):
            x,z=.424*cos(i*TAU/7),.424*sin(i*TAU/7)
            L(AL,.017,(x,.095,z),(x,.72,z),(0,.964,0))
        D(BRASS,0,.956,0,.275,.069,.275)
    elif k=='Q': # spiral
        for i in range(3):H(c,0,.24+i*.246,0,.921,.818,.058,1)
        R(CHAR,(.402,.269,0),(.402,.731,0),.048)
    elif k=='R': # soft rolled bundle
        for i in range(3):
            V(c,(i-1)*.29,.455,-.043+.06*(i%2),.402,.953,.888,6)
        B(ASH,0,.519,0,1,.113,1)
    elif k=='S':
        L(c,.07,(-.32,.138,0),(.264,.064,0),(.411,.327,0),(-.394,.659,0),(-.268,.937,0),(.31,.914,0))
    elif k=='T': # crank, reel
        B(CHAR,0,.053,0,.926,.103,.836)
        R(AL,(-.229,.111,0),(0,.552,0),.06)
        H(c,0,.586,0,.761,.727,.078)
        for j in range(3):
            R(ASH,(.387*cos(j*pi/3),.586+.368*sin(j*pi/3),0),(-.387*cos(j*pi/3),.586-.368*sin(j*pi/3),0),.018)
    elif k=='U': # vessel on foot
        D(c,0,.062,0,.761,.12,.761)
        D(BRASS,0,.336,0,.164,.47,.164)
        o.loft(c,[(.45,.17,.17),(.655,.83,.83),(1,1,1)],10)
    elif k=='V': # rolled fan of leaves
        for j in range(6):
            u=TAU*j/6
            x,z=cos(u),sin(u)
            R(LEAF,(0,.04,0),(.306*x,.629,.297*z),.024)
            V(c,(.381*x),.718+.071*cos(2*u),.254*z,.289,.48,.253,6)
    elif k=='W': # bench scale / platen
        B(c,0,.179,0,.955,.355,.893)
        D(AL,0,.61,0,.133,.558,.182)
        D(c,0,.866,0,.914,.125,.724)
    elif k=='X':
        B(CHAR,0,.083,0,1,.16,.833)
        for i in (-1,1):
            R(AL,(i*.421,.156,0),(-i*.372,.82,0),.034)
        B(c,0,.895,0,.927,.206,.816)
    elif k=='Y':
        for i in (-1,1):R(c,(i*.451,.902,0),(0,.446,0),.071)
        R(CHAR,(0,.076,0),(0,.49,0),.068)
    elif k=='Z':
        o.loft(c,[(0,.915,.669),(.674,1,1),(.796,.98,.96),(1,.751,.298,0,-.291)],4)
    else:raise ValueError(k)

def fittings(o,k,c):
    B,R,F,D,V,L,H=o.box,o.bar,o.face,o.disk,o.oval,o.line,o.loop
    if k=='a': # indicator
        B(INK,0,.584,.495,.668,.408,.079)
        B(AQUA,0,.589,.541,.571,.317,.023)
        B(PAPER,-.083,.58,.559,.298,.043,.015)
    elif k=='b':
        for i in range(3):
            F(INK,(i-1)*.233,.268,.437,.163,.143,.167)
            F((RED,SUN,LEAF)[i],(i-1)*.233,.268,.524,.101,.081,.027)
    elif k=='c': # lens
        F(CHAR,0,.517,.51,.594,.622,.252)
        F(AL,0,.517,.65,.527,.559,.05)
        F(DARK,0,.517,.691,.432,.466,.054)
        F('84b0bc',-.078,.601,.723,.133,.129,.016)
    elif k=='d': # meter
        F(CHAR,0,.546,.492,.771,.698,.136)
        F(MILK,0,.546,.572,.669,.616,.049)
        R(RED,(-.062,.46,.608),(.175,.697,.609),.018)
    elif k=='e':
        B(INK,0,.55,.409,.748,.63,.121)
        for i in range(5):B(AL,0,.335+.105*i,.49,.675,.048,.064)
    elif k=='f':
        for a in (-1,1):B(CHAR,a*.31,.508,.284,.076,1.056,.473)
        B(BRASS,-.31,.769,.529,.123,.101,.062)
    elif k=='g':
        B(PAPER,0,.512,.454,.597,.337,.103)
        for i in range(2):B(CHAR,-.023,.477+i*.073,.512,.335+i*.093,.03,.018)
    elif k=='h': # top arched carry
        H(CHAR,0,.972,0,.618,.443,.039,2,8,0,pi)
    elif k=='i':
        D(CHAR,0,1,0,.668,.092,.672)
        D(AL,.026,1.075,0,.426,.064,.426)
    elif k=='j': # lateral handhold
        H(ASH,.438,.487,0,.476,.683,.063,2,8,-pi/2,pi/2)
    elif k=='k':
        B(BRASS,-.013,.942,0,.974,.06,.988)
        B(BRASS,0,.122,0,.996,.053,.989)
    elif k=='l':
        D(BRASS,0,.236,0,.991,.083,.971)
        D(BRASS,0,.7,0,.96,.061,.944)
    elif k=='m': # cloth
        o.loft(PAPER,[(.131,.337,.031,-.176,.533),(.963,.342,.039,-.091,.536),(1.021,.355,.816,-.087,.125)],4)
        B(RED,-.155,.212,.556,.311,.04,.033)
    elif k=='n':
        F(BRASS,0,.499,.486,.421,.397,.099,6)
        F(INK,0,.499,.545,.225,.224,.047,6)
    elif k=='o':
        F(CHAR,0,.5,.377,.832,.826,.122,12)
        F(AL,0,.5,.464,.71,.697,.081,12)
        H(CHAR,0,.5,.51,.596,.58,.043)
        F(INK,0,.5,.528,.192,.192,.07)
    elif k=='p':
        for i in range(5):
            B(ASH,(i-2)*.152,.548,.439,.051,.711,.112)
    elif k=='q':
        L(INK,.034,(.381,.851,.06),(.501,.881,.05),(.582,1.225,0),(.863,1.225,0))
        V(RED,.878,1.225,0,.166,.153,.194,6)
    elif k=='r':
        for a in (-1,1):R(INK,(a*.413,.057,.397),(-a*.413,.949,.397),.032)
    elif k=='s': # shaft above
        R(AL,(.029,.913,0),(.166,1.386,0),.042)
        D(INK,.166,1.38,0,.302,.136,.238,6)
    elif k=='t':
        B(AL,0,.645,.473,.791,.07,.081)
        B(INK,0,.491,.528,.331,.251,.067)
        F(BRASS,0,.501,.576,.109,.103,.037)
    elif k=='u':
        D(AL,0,.968,0,.962,.119,.928)
        D(INK,0,1.033,0,.789,.038,.768)
    elif k=='v': # radial rotor
        F(CHAR,0,.503,.355,.225,.222,.301)
        for i in range(4):
            a=TAU*i/4+.387
            R(AL,(0,.5,.536),(.467*cos(a),.49+.453*sin(a),.523),.057)
    elif k=='w': # wheels
        for i in (-1,1):
            F(INK,i*.342,.135,.425,.275,.264,.175)
            F(AL,i*.342,.135,.528,.158,.138,.072)
    elif k=='x':
        for i in range(3):
            B(CHAR,0,.261+i*.243,.488,.855,.027,.047)
            B(BRASS,0,.338+i*.243,.529,.224,.051,.066)
    elif k=='y': # side nozzle
        L(AL,.058,(-.366,.501,.05),(-.583,.571,.074),(-.762,.878,.079),(-.915,.939,.079))
    elif k=='z':
        for i in range(5):
            x=(i-2)*.157
            R((AL,RED,INK,PAPER,ASH)[i],(x*.684,.525,0),(x*1.33,1.212+.155*sin(i*7),-.045*i),.034)
    elif k=='A':
        H(CHAR,0,.461,.337,.645,.641,.034)
        for i in range(3):
            a=pi*i/3
            R(AL,(.31*cos(a),.461+.31*sin(a),.355),(-.31*cos(a),.461-.31*sin(a),.355),.014)
    elif k=='B':
        R(CHAR,(-.412,.811,0),(.387,1.114,0),.131)
        R(AL,(.382,1.111,0),(.617,1.181,0),.092)
    elif k=='C':
        D(CHAR,0,1.013,0,.355,.117,.354)
        D(BRASS,0,1.124,0,.157,.174,.156)
        V(MILK,0,1.218,0,.265,.193,.261)
    elif k=='D':
        L(BRASS,.041,(-.316,.726,.432),(-.316,.347,.501),(.319,.347,.501),(.319,.726,.432))
    elif k=='E':
        B(CHAR,0,1,0,.812,.094,.796)
        B(PAPER,-.085,1.061,0,.492,.031,.548)
        for j in range(3):B(INK,-.085,1.086,-.116+j*.091,.332,.013,.022)
    elif k=='F':
        B(BRASS,0,.561,.406,.685,.55,.19)
        B(MILK,0,.561,.519,.595,.454,.054)
        F(RED,0,.561,.56,.224,.227,.055,8)
    elif k=='G':
        B(AL,0,1,0,.837,.109,.795)
        for i in (-1,1):
            B(CHAR,i*.282,1.137,-.226,.189,.228,.203)
            F(AL,i*.282,1.124,-.087,.119,.116,.153)
    elif k=='H':
        for sign in (-1,1):
            H(AL,.475*sign,.731,0,.36,.424,.041)
    elif k=='I':
        B(AL,.17,.49,.404,.123,.817,.162)
        for i in range(5):B(INK,.124,.21+.139*i,.5,.08,.027,.045)
    elif k=='J':
        for sign in (-1,1):
            B(MILK,.333*sign,.521,.447,.066,.899,.128)
        B(RED,0,.676,.516,.764,.062,.046)
    elif k=='K':
        R(CHAR,(.01,.941,0),(.01,1.244,0),.044)
        B(ASH,0,1.24,0,.807,.102,.153)
    elif k=='L':
        for i in range(3):
            B((OCEAN,MILK,RED)[i],0,.176+i*.126,.428,.89,.091,.103)
    elif k=='M':
        for j in (-1,1):
            F(CHAR,j*.226,.676,.368,.362,.353,.224)
            F(AQUA,j*.226,.676,.502,.249,.252,.081)
    elif k=='N':
        for j in (-1,1):
            R(ASH,(j*.25,.669,.082),(j*.417,1.223,.014),.033)
            V(RED,j*.415,1.224,.015,.181,.159,.224,6)
    elif k=='O':
        D(INK,0,1.026,0,.968,.116,.926)
        V(MILK,0,1.087,0,.686,.208,.697)
    elif k=='P':
        for i in range(4):B(MILK,0,.237+.169*i,.351,.871,.113,.269)
    elif k=='Q':
        H(BRASS,0,1.06,0,.258,.314,.033)
    elif k=='R':
        F(INK,0,.583,.357,.237,.219,.216)
        H(AL,0,.583,.457,.796,.78,.026)
        for i in range(5):
            u=i*TAU/5
            R(ASH,(0,.583,.467),(.395*sin(u),.583+.39*cos(u),.455),.022)
    elif k=='S':
        B(INK,0,.55,.41,.491,.692,.224)
        for i in range(3):F((RED,SUN,AQUA)[i],0,.349+i*.21,.537,.144,.137,.042)
    elif k=='T':
        for i in (-1,1):
            B(CHAR,i*.371,.593,0,.08,.722,.224)
        B(CHAR,0,.906,0,.874,.12,.27)
        H(AL,0,.915,.064,.301,.562,.028,2,8,pi,TAU)
    elif k=='U':
        H(BRASS,0,.962,0,.952,.892,.051,1)
        D(INK,0,.965,0,.886,.063,.856)
    elif k=='V':
        L(ASH,.044,(-.48,.044,.311),(0,.95,.311),(.48,.044,.311))
    elif k=='W': # measuring fan
        for i in range(5):R(AL,((i-2)*.069,.572,.01),((i-2)*.211,1.233,-.116),.025)
    elif k=='X':
        B(CHAR,0,.52,.4,.952,.743,.097)
        for i in range(7):
            B((MILK,AL)[i%2],(i-3)*.118,.525,.488,.092,.573,.09)
    elif k=='Y':
        for i in range(3):F(BRASS,(i-1)*.208,.808,.374,.143,.151,.221)
    elif k=='Z':
        H(CHAR,.421,.646,.064,.317,.548,.042)
        R(ASH,(.512,.918,0),(.844,1.153,0),.076)
    else:raise ValueError('accessory '+k)

def seat(o,form,color):
    """Bridge thin frames to front bezels, and provide mounting spines
    for the high attachments of the open teaching models."""
    base,extras=form[0],form[1:]
    front=set(extras).intersection('abcdegnotvwxAILMPRSXUY')
    if front and base in 'foqstuvwxzACDGHIJKLOPQRSUVWXYZ':
        o.box(CHAR,0,.515,.21,.122,.689,.493)
        if len(front)>1 or front.intersection('bXYP'):
            o.box(color,0,.528,.361,.766,.67,.117)
    if base in 'svwyAFGIKLQRY' and set(extras).intersection('hiqsuzCKNOQTUW'):
        o.bar(AL,(0,.154,0),(0,1.029,0),.043)
    if base in 'ostuvxzCFGHIKLQRY' and 'j' in extras:
        o.box(ASH,.208,.497,0,.512,.051,.124)
    if base in 'qsvxACDFGHIKLNPQRSUWXY' and 'y' in extras:
        o.box(AL,-.199,.513,0,.43,.063,.106)
