"""V80. Photo numbers refer to the internal fieldwork index.
Construct details in their host frames. Keep fixtures in material batches.
"""
from math import sin,cos,pi,tau,hypot
from random import Random
from survey_parts52 import Plane,box,quad,tile,tone


def parking_garden(s):
    """055. Soft, bronze outer growth above the clipped green island heads."""
    from waters64 import ISLANDS
    rng=Random(5501)
    for x in ISLANDS:
        for j in range(135):
            z=rng.uniform(-164.19,-159.31)
            dx=rng.uniform(-1.055,1.055)*min(1.,.72+(z+164.19)*.43)
            if hypot(dx,z+161.834)<.405:continue
            y=.733+.051*sin(dx*4+z)+.048*cos(z*4.77)+rng.uniform(-.05,.048)
            for i in range(4):
                a=tau*i/4+rng.random()
                s.leaf(rng.choice(('96803f','9d7337','a79447','92732a','a49941','7b8038')),
                       (x+dx,y,z),a,.158+rng.random()*.087,.152,.059,.016)
    # Fasteners and rubber dividers of the short cushion at the separate drive.
    for j in range(12):
        x=-250.14+.552*j
        tile(s,'262829',x+.261,.156,-158.445,.017,.196)
        for u in (-.184,.184):
            s.disk('242723',x+u,.156,-158.445,.035,.011,n=8)
            s.disk('8f8f89',x+u,.164,-158.445,.018,.009,n=6)
        for k in (-1,1):
            quad(s,'cfad5c' if j%2 else '33363a',[(x+dx,h,-158.445+k*v)
                 for dx,h,v in ((-.131,.098,.197),(.131,.098,.197),(.131,.125,.158),(-.131,.125,.158))],both=True)


def west_hut(s):
    """053. The end window turns the corner below the parapet."""
    for a,u,w in ((Plane(s,-355.589,-.49,1,0),.836,.817),
                  (Plane(s,-359.,-2.148,0,-1),0,5.258)):
        for sign in (-1,1):
            a(u+sign*(w*.5+.041),1.805,.177,.074,2.014,.184,'b9bbb5')
        a(u,2.881,.156,w+.244,.071,.341,'d2d1c7')
        a(u,2.832,.306,w+.191,.046,.033,'45494a')
        a(u,.788,.212,w+.258,.088,.161,'686e6a')
        for i in range(round(w)+1):
            a(u+(i/round(w)-.5)*(w-.057),1.823,.184,.032,1.865,.052,'484f4f')
    # Flashed horizontal stone cap and a recessed shadow line.
    for a,w in ((Plane(s,-355.589,-.49,1,0),3.671),
                (Plane(s,-359.,-2.148,0,-1),7.148)):
        a(0,3.304,.187,w,.114,.064,'666967')
        for j in range(round(w)):
            a((j+.5-round(w)/2)*w/round(w),3.421,.219,w/round(w)-.012,.138,.069,'c7c6bf')
    # Steel collars and fastener covers on the stone end posts.
    for lo,hi,z in ((-373.47,-362.47,-1.793),(-373.44,-364.46,-10.597)):
        for sign,x in ((1,lo),(-1,hi)):
            box(s,'777870',x,.08,z,.811,.097,.474)
            for j in range(4):
                y=.394+.203*j
                box(s,'666a69',x+sign*.355,y,z,.041,.081,.104)
            box(s,'aaaaa1',x,.968,z,.701,.026,.401)
        for i in range(1,5):
            x=lo+(hi-lo)*i/5
            box(s,'4e5451',x,.129,z,.158,.095,.147)
            for j in range(4):box(s,'bdbdb7',x,.394+.203*j,z,.083,.077,.089)
    # Retaining curb bends around the planted island. Keep its centre clear.
    cx,cz=-353.49,-10.95
    for i in range(17):
        a=-pi*.5+i*pi/17+.004
        b=a+pi/17-.008
        def p(t,r,y):return (cx+r*cos(t),y,cz+r*sin(t))
        quad(s,'cdcbbf',[p(a,1.,.248),p(b,1.,.248),p(b,1.179,.248),p(a,1.179,.248)],both=True)
        quad(s,'8a887e',[p(a,1.179,.248),p(b,1.179,.248),p(b,1.179,.077),p(a,1.179,.077)],both=True)
    for y in (2.396,2.846):
        box(s,'777c79',-353.009,y,-10.84,.045,.067,.506)
        for sign in (-1,1):
            s.reed('b7b9b9',(-352.886,y,-10.84+sign*.127),(-352.869,y,-10.84+sign*.127),.012,6)
    rng=Random(530)
    for j in range(180):
        x=cx+rng.uniform(-.711,.26)
        z=cz+rng.uniform(-.592,.533)
        t=rng.random()*tau
        tip=(x+.19*cos(t),rng.uniform(.624,1.198),z+.19*sin(t))
        s.reed('ac864f',(x,.289,z),tip,.01,4)
        s.leaf('d5b977',tip,t,.133,rng.uniform(.167,.3),.028,.009)


def stone_run(s):
    """5129, 5131. Offset brick joints, apron at the side path, tree litter."""
    from meridian69 import X,CENTRES
    # Centre of a short perpendicular lane. Finish its open end at the kerb.
    for j in range(8):
        for i in range(9):
            x0=max(0,i-.5*(j%2))
            x1=min(8,i+1-.5*(j%2))
            if x1<=x0:continue
            tile(s,('a5a597','b6b5ac','adaeaa')[(i+j)%3],X+1.605+(x1+x0)*.281,.057,
                 138.11+.258*j,(x1-x0)*.562-.009,.251)
    rng=Random(5129)
    for q in (-1,1):
        for z in CENTRES:
            for j in range(28):
                t=j*2.39996
                r=rng.uniform(.805,1.39)
                x=X+3.17*q+r*cos(t)
                v=z+r*sin(t)
                if q>0 and 137.78<v<140.34:continue
                a=t+1.068
                c=rng.choice(('705337','906e47','b19656','aa7838','797034'))
                def p(u,h,w):return x+u*cos(a)-w*sin(a),h,v+u*sin(a)+w*cos(a)
                for k in (-1,1):
                    quad(s,c,[p(-.074,.034,0),p(.001,.047,.052*k),p(.098,.032,.008),
                               p(.006,.067,0)],.8 if k<0 else 1.13,True)
    # Tight edge reveals follow the grade, including the T junction.
    for q in (-1,1):
        for j in range(88):
            v=100.+(j+.5)*.649
            if q>0 and 137.69<v<140.41:continue
            tile(s,('727268','878675','79786d')[j%3],X+q*1.413,.044+.031*(v-100)/57.19,
                 v,.136,.641)


def arch_fit(s):
    """5128. Closed timber stringers, iron shoes and square washers."""
    from creek45 import flight,BRIDGE,spar
    for side in (-1,1):
        v=side*1.012
        for i in range(-4,5):
            u=BRIDGE*i/4
            y=flight(u)
            box(s,'382b24',u,y+.067,v,.2,.059,.208)
            box(s,'9c7752',u,y+.113,v,.191,.024,.196)
            box(s,'43342e',u,y+1.11,v,.182,.035,.18)
            box(s,'92654a',u,y+1.19,v,.168,.031,.167)
            for h in (.074,.533,1.013):
                for q in (-1,1):
                    start=v+q*(.105 if h<.1 else .076)
                    s.reed('25272a',(u,y+h,start),(u,y+h,start+q*.013),.041,8)
                    s.reed('aaa08b',(u,y+h,start+q*.013),(u,y+h,start+q*.024),.019,6)
            if abs(i)<=3:
                box(s,'523932',u,y-.193,v,.148,.263,.347)
                box(s,'382623',u,y-.287,v,.208,.051,.385)
        for i in range(40):
            a=BRIDGE*(i/20-1)
            b=a+BRIDGE/20
            spar(s,(a,flight(a)-.118,side*1.127),(b,flight(b)-.118,side*1.127),.029,.061,'895e42')


def jetty(s):
    """046. Bearing ledgers and board end caps below the small overlook."""
    for v in (5.12,7.07,9.02):
        box(s,'44312a',2.481,.156,v,.207,.302,.207)
        for y in (.286,1.193):box(s,'362721',2.48,y,v,.167,.065,.168)
        for y in (.415,.791,1.135):
            s.reed('aca598',(2.391,y,v),(2.568,y,v),.023,7)
    for j in range(24):
        v=5.12+(j+.5)*3.9/24
        box(s,'805238',2.417,.114,v,.038,.069,.157)
        for x in (2.62,3.231):s.disk('3e3026',x,.153,v,.014,.008,n=6)
    for a,b in ((5.21,6.98),(7.16,8.93)):
        box(s,'a17a58',2.484,1.199,(a+b)/2,.098,.026,b-a)
