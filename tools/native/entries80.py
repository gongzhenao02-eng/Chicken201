"""Academic buildings. Survey-plane attachments for existing entrances and overhead structures."""
from math import sin,cos,tau
from random import Random
from survey_parts52 import Plane,box,tile,quad


def inlet(s):
    # 5011-12. Dark gravel pockets interrupt the dry, buff stone ends.
    rng=Random(5012)
    for x in (-130,-126,-122):
        for j in range(132):
            z=rng.uniform(95.541,96.798)
            r=rng.uniform(.019,.064)
            s.blob(rng.choice(('544938','675b48','756b5c','635849','604f39')),
                   (x+rng.uniform(.468,1.683),.014,z),(r,.52*r,.83*r),5,2)
        for j in range(5):
            z=93.291+j*.477
            y=(.075,.053,.031,.009,-.036)[j]
            tile(s,('9b978d','8a877e','766f68','665e4f','52493d')[j],
                 x+1.066,y+.004,z+.186,1.346,.034)
        for q in (-1,1):
            u=x+2*q
            # Fine wet stripe just under the cap, on the side of the sluice.
            for k in range(8):
                z=98.2+(k-3.5)*1.297
                box(s,'3d3d3b',u-q*.204,.409,z,.025,.06,1.273)
                box(s,'afa994',u-q*.211,.491,z,.019,.027,1.271)


def landing_rails(a,f):
    # 4088: brushed tube attaches to both masonry returns below the cap.
    for q in (-1,1):
        for d in (-.183,.787,1.459):
            y=f.slope(d)+.68
            a.line('636962',(q*1.177,y,d),(q*1.049,y,d),.024,7)
            a.line('b6b9b5',(q*1.169,y,d),(q*1.154,y,d),.073,10)
            a.line('7a8280',(q*1.049,y,d),(q*1.049,y+.199,d),.022,6)
        for j in range(4):
            d=.996-j*1.071
            a(q*1.172,.517,d-.498,.019,.898,.986,'a8a9a3' if j%2 else 'aeb0ac')
            a(q*1.153,1.016,d-.498,.042,.051,1.013,'6d7170')
        for j in range(6):
            a(q*1.302,.101+j*.164,1.699,.201,.019,.013,'888882')
    for k in range(f.count):
        y=f.top-k*f.rise
        d=k*f.run
        for u in (-.929,.929):
            a(u,y-.079,d+.023,.392,.072,.019,'979791' if k%2 else '8f908d')
            a(u,y-.045,d+.035,.394,.014,.018,'d7d4c9')


def columns(s):
    # 4088. Brushed stainless cylinders pick up dark trees between warm
    # strips of soffit. Narrow bottom skirt rests on the existing bases.
    bands=('636766','828683','adafa7','c6c8c3','e3ddc7','b7b5a5','888b85','777c76',
           '949993','c7c5b0','d5cdb4','a5aaa9','90999d','b5bdba','c1c7bd','88928e')
    for j in range(7):
        z=118.36+4.94*j
        for y,r,h,c in ((3.949,.386,.051,'777266'),(3.902,.368,.036,'d1c9b6'),
                         (.222,.359,.028,'656a67'),(.249,.358,.026,'c4c9c5')):
            s.disk(c,-61.9,y,z,r,h,n=32)
        def p(i,y):
            t=tau*i/32
            return -61.9+.351*cos(t),y,z+.351*sin(t)
        for i in range(32):
            quad(s,bands[(i+2*j)%16],[p(i,.233),p(i,3.902),p(i+1,3.902),p(i+1,.233)],both=True)


def soffit(s,x):
    # 5003. The narrow return stops at the face of the stone piers.
    box(s,'462e26',x,3.931,112.911,23.992,.101,.115)
    box(s,'a77151',x,3.881,112.944,23.987,.029,.153)
    for j in range(16):
        z=112.967+j*.203
        for i in range(3):
            dx=-10.58+6.91*i+1.727*(j%4)
            box(s,'573829',x+dx,3.978,z,.022,.016,.192)
        if j%3==1:
            box(s,'60382a',x,3.974,z-.091,23.997,.015,.011)
    for i in range(7):
        u=x+3.42*(i-3)
        s.disk('b39e83',u,3.966,114.741,.128,.012,n=14)
        s.disk('443d34',u,3.957,114.741,.094,.012,n=14)
        s.disk('f2e2c4',u,3.947,114.741,.076,.009,n=14)


def south_beds(s):
    # 4963/4964: varied low leaves and shadow close to the sandstone coping.
    rng=Random(4964)
    for x,l,r in ((-82.35,72.73,77.51),(-78.681,74.685,78.968)):
        for i in range(194):
            side=-1 if i%2 else 1
            v=rng.uniform(l+.155,r-.155)
            u=x+side*rng.uniform(.45,.713)
            if i%4==0:
                v=r-.19
                u=x+rng.uniform(-.716,.716)
            y=.914+rng.uniform(-.027,.171)
            for j in range(5):
                s.leaf(rng.choice(('6e772e','575f2b','858033','7d7629','545b22')),
                       (u,y,v),j*1.256+i,.129,rng.uniform(.036,.156),.038,.017)
        for side in (-1,1):
            box(s,'827968',x+side*.902,.614,(l+r)*.5,.028,.038,r-l)
        for j in range(1,5):
            d=l+(r-l)*j/5
            for q in (-1,1):
                tile(s,'786d5a',x+q*.837,.709,d,.121,.012)


def stair_end(s):
    # 4963,4964. Pale field stones with darker wear at the foot of the flight.
    x=-73.226
    for j in range(4):
        z=75.36+.70*(j+1)
        y=.64-.15*(j+1)
        for i in range(8):
            u=x+(i-3.5)*1.23
            width=.795+j*.053 if i in (0,7) else 1.213
            if i in (0,7):u=x+(-1 if i==0 else 1)*(3.69+width*.5)
            box(s,'e0dccc',u,y-.013,z-.003,width,.029,.029)
            box(s,'656357',u,y-.042,z-.006,width,.027,.028)
            tile(s,'b3b0a4' if (i+j)%3 else 'a8a69b',u,y+.007,z-.154,width,.048)
    for q in (-1,1):
        for v in (-1.02,0,1.4,2.8):
            y=.64-.6*max(0,v)/2.8
            u=x+q*4.181
            s.disk('aaafad',u,y+.041,75.36+v,.067,.047,n=10)
            s.disk('666d6d',u,y+.072,75.36+v,.051,.026,n=10)


def cc_west(a):
    # 071. The projecting stone frame casts a long shadow above the entry.
    a(-75.64,3.973,1.426,23.807,.057,.196,'343635')
    a(-75.64,3.928,1.501,23.797,.036,.075,'b3b9b9')
    for i in range(17):
        x=-86.823+i*1.404
        a(x,3.986,.875,1.386,.054,.975,'acaea9' if i%3 else 'bdbcb5')
        a(x-.698,3.952,.882,.022,.028,1.051,'4a4b48')
    for k in range(3):
        h=4.61+k*4.372
        a(-75.649,h+.049,.525,22.276,.080,.119,'495052')
        a(-75.649,h+1.422,.515,22.276,.054,.081,'adb4b3')
        for i in range(1,14):
            x=-64.492-22.313*i/14
            a(x,h+.734,.507,.019,1.347,.019,'636966')


def cc_east(a):
    # 072/O21. Deep recessed portal with two bright corner jambs and
    # an unbroken sill under the timber soffit.
    for q in (-1,1):
        a(q*3.568,5.696,3.198,.068,11.316,.098,'8d9699')
        a(q*3.552,5.696,3.259,.032,11.322,.041,'e0e3df')
        a(q*3.455,5.758,.846,.093,11.011,.146,'343e40')
        for i in range(1,13):
            y=.163+.904*i
            a(q*3.49,y+.019,2.037,.052,.019,2.139,'a9aa9e')
    a(0,11.163,3.082,7.048,.114,.147,'52463d')
    a(0,11.106,3.167,7.053,.034,.029,'bfc2c0')
    for j in range(7):
        a((j-3)*1.003,11.206,1.759,.021,.042,2.508,'533c2b')
    for x in (-2.581,-.874,.874,2.581):
        a.s.disk('553f32',*a.p(x,11.192,2.537),.117,.043,n=10)
        a.s.disk('f4dab2',*a.p(x,11.163,2.537),.082,.022,n=10)
