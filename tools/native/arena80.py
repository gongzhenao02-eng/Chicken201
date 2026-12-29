"""Outdoor sports fittings. Near models only, except the existing moulded colours."""
from math import cos,pi,sin,tau
from survey_parts52 import Plane,box,quad,tile


def side_aisles(s,bank):
    """3593, 3597, 3601. Short steel rails below the end seats and worn stair nosings."""
    for j in range(10):
        x=-3.63+j*.94
        y=2.38+j*.373
        for sign in (-1,1):
            if not (j==9 and (bank,sign) in ((2,1),(3,-1))):
                z=sign*(7.121 if (bank,sign) in ((2,-1),(3,1)) else 7.193)
                box(s,'aeb6b7',x-.211,y+.034,z,.565,.089,.056)
                box(s,'4c5355',x-.211,y+.084,z,.562,.016,.058)
                box(s,'d7d9d4',x-.494,y+.037,z,.035,.093,.072)
                for dx in (-.434,.015):
                    box(s,'62686a',x+dx,y+.029,z+sign*.032,.029,.029,.025)
            for k in range(2):
                y0=y-.1865*k
                x0=x+.235-.47*k
                z0=sign*7.975
                # Keep the run-off marks beside each aisle centre, clear of the labels.
                v=z0+sign*(.117+.114*cos(j*2.07+bank+k))
                tile(s,'766f66',x0-.136,y0+.006,z0,.019,1.037)
                box(s,'605b54',x0-.245,y0-.032,z0,.019,.053,1.037)
                box(s,'b6b3aa',x0-.245,y0-.018,v,.022,.036,.221)
                tile(s,'c5c1b7',x0-.204,y0+.009,v,.052,.223)
                if (j+bank+k)%4!=2:
                    quad(s,'827c75',[(x0-.251,y0-h,v+u)
                        for h,u in ((.035,-.047),(.035,.019),(.173,.031),(.173,-.015))],both=True)


def service(a,u,n):
    # 3638. Threshold and narrow folded jamb in the trapezoidal recess.
    for j in range(n):
        x=u+(j-.5*(n-1))*1.315-.215
        a(x,2.463,.249,1.169,.068,.146,'848985')
        a(x,2.424,.304,1.096,.021,.049,'313938')
        for sign in (-1,1):
            a(x+.559*sign,1.268,.252,.036,2.376,.124,'969e9e')
            a(x+.537*sign,1.268,.307,.017,2.372,.037,'52575a')
        a(x-.292,2.315,.349,.263,.071,.029,'7e898a')
        a(x-.226,2.352,.367,.159,.026,.028,'c7cecc')
        a.line('51595c',(x-.368,2.324,.367),(x-.151,2.388,.388),.012,5)
        a(x,.111,.469,1.164,.017,.257,'828889')
        for k in range(4):
            a(x,.124,.372+k*.058,1.14,.013,.017,'bbc1bf')
    a(u,.053,.812,4.181,.067,.041,'73726a')
    for k in range(5):
        a(u+(k-2)*.834,.087,.782,.824,.023,.112,'b7b6a8')


def light_base(s):
    # 3724. Two-part bolted plate and a shadow below the flared struts.
    s.disk('727b78',0,.038,0,.663,.045,n=20)
    s.disk('909a99',0,.721,0,.266,.044,n=16)
    s.disk('d0d3cf',0,.754,0,.273,.022,n=16)
    for i in range(8):
        t=tau*i/8
        x,z=.561*cos(t),.561*sin(t)
        s.disk('485557',x,.074,z,.057,.017,n=9)
        s.disk('889190',x,.114,z,.047,.059,n=6)
        s.disk('b1b7b4',x,.15,z,.022,.024,n=8)
    # Brackets and short conduit loops under the equipment deck.
    for k in (1,4,7):
        t=k*pi/4
        def p(r,h,off):return (r*cos(t)-off*sin(t),h,r*sin(t)+off*cos(t))
        s.reed('6e7979',p(.432,12.189,0),p(.91,12.189,0),.047,6)
        for q in (-1,1):
            s.reed('727e81',p(.748,12.023,.129*q),p(.949,12.398,.129*q),.026,5)
        s.reed('364147',p(.962,12.041,0),p(.89,11.794,-.04),.024,5)
        s.reed('414645',p(.89,11.794,-.04),p(.59,11.767,-.049),.022,5)
        s.reed('414645',p(.59,11.767,-.049),p(.492,11.929,0),.022,5)


def windbreak(s,z,step):
    # 3723/29. The opaque edging is separate from both procedural mesh materials.
    from trackside69 import TENNIS
    a=Plane(s,TENNIS,z,1,0)
    for i in range(5):
        u=(i-2.5)*step
        for h in (.229,2.044):
            for k in range(14):
                def loc(t):
                    q=t/14
                    edge=1-abs(2*q-1)
                    return (u+q*step,h-.021*edge,.111+.076*sin(t*1.97+h*1.58)*(1-edge)**2)
                a.line('233e35',loc(k),loc(k+1),.019,4)
        for q in (1,4,7,10,13):
            du=u+step*q/14
            a(du,2.049,.155,.045,.069,.032,'7a8c7a')
            a(du,2.046,.177,.018,.029,.022,'142822')
            a.line('98a79c',(du,2.065,.173),(du,2.127,.012),.008,4)
        for h in (.277,1.986):
            a(u,h,0,.166,.057,.298,'364842')
            a(u+.019,h,.162,.068,.042,.047,'98a099')
