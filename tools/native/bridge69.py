"""037, 5051, 5056, 5075, 5084. The bridge is the only approach
along the north side. All dimensions are photo-derived estimates in m.
"""
from math import pi, hypot, sin, cos
from survey_parts52 import box, quad, Plane, tone
from pavilion69 import X,Z,BAY,TRUSS

NORTH=-26.482
WEST=-238.27
EAST=-158.84
JOIN=-214.70
END=-188.108
LEFT=-213.037
RIGHT=-209.868
SPINE=-40.25
SILL=.066
LEVEL=.534
BASE=.042


def rise(x,z):
    if z<NORTH:
        f=(z-SPINE)/(NORTH-SPINE)
        return SILL+(LEVEL-SILL)*max(0.,min(1.,f))
    elif x<JOIN:
        f=(x+226.90)/(JOIN+226.90)
    else:
        f=(-173.70-x)/12.20
    return BASE+(LEVEL-BASE)*max(0.,min(1.,f))


def walk(rect):
    # Remove all disconnected bits of the retired apron, its western L
    # and the old strip from the south bank. The coordinates below are
    # avatar centres and include clearance from the low slotted kerbs.
    rect(-238.13,-158.85,-26.57,-19.23,0)
    rect(-215.73,-184.23,-29.3,-23.24,0)
    rect(-188.16,-184.24,-23.25,-7.82,0)
    rect(-218.32,-212.06,-21.19,-14.12,0)
    rect(-212.20,-210.68,-87.70,-22.47,1)
    rect(-238.35,-156.50,NORTH+.517,-22.22,1)
    rect(-238.35,-211.37,-22.75,-21.45,1)
    rect(-214.086,-211.35,-23.98,-15.02,1)
    rect(-214.086,-210.40,-16.68,-14.98,1)
    rect(-210.24,-189.30,-22.96,-20.43,0)
    # The threshold for the existing north entrance is just west of
    # the second column. Do not extend the public route into the room.
    rect(-198.03,-196.54,-25.86,-22.57,1)


def heights(grid):
    # One continuous leading grade, shared by faces, rails and the
    # quarter-metre grid traversed by the desktop and touch clients.
    for a,b,c,d in ((WEST,EAST,NORTH,-21.07),(JOIN,-210.57,-21.10,-14.5),
                    (LEFT,RIGHT,SPINE,NORTH)):
        for i in range(round(4*a),round(4*b)+1):
            for j in range(round(4*c),round(4*d)+1):
                x,z=i*.25,j*.25
                if z<NORTH and not LEFT<=x<=RIGHT:z=NORTH
                grid[i*8192+j]=round(1000*rise(x,z))


def surface(S,low):
    s=S()
    def slab(a,b,c,d):
        def point(x,z,dh=0.):
            return x+200.,rise(x,z)+dh,z+20.
        top=[point(a,c),point(a,d),point(b,d),point(b,c)]
        base=[(x,y-.168,z) for x,y,z in top]
        quad(s,'b8b8b4',top)
        quad(s,'504f4a',base[::-1])
        for i in range(4):
            quad(s,'737475',[top[i-1],base[i-1],base[i],top[i]],.76)
    cuts=[WEST,-226.90,JOIN,-212.08,END,-185.90,-173.70,EAST]
    for a,b in zip(cuts,cuts[1:]):
        south=-21.021 if b<=-212.08 else (-23.45 if a<END else -21.614)
        slab(a,b,NORTH,south)
    slab(LEFT,RIGHT,SPINE,NORTH)
    slab(JOIN,-212.08,-21.021,-14.51)
    return s


def kerbs():
    # (start, end, side of the inside walk). The eastern kerb folds
    # round the short end face. No railing or steps cross the through walk.
    for a,b in ((WEST,LEFT),(RIGHT,-169.42)):
        yield a,NORTH+.11,b,NORTH+.11,1
    yield LEFT+.105,SPINE,LEFT+.105,NORTH,1
    yield RIGHT-.105,SPINE,RIGHT-.105,NORTH,-1
    yield -236.19,-21.132,JOIN,-21.132,-1
    yield JOIN+.104,-21.17,JOIN+.104,-14.619,1
    yield JOIN,-14.619,-212.081,-14.619,-1
    yield END,-21.726,EAST,-21.726,-1
    yield END-.122,-21.723,END-.122,-8.174,-1


def substructure(S):
    s=S()
    for a,c,b,d,side in kerbs():
        length=hypot(a-b,c-d)
        dx,dz=(b-a)/length,(d-c)/length
        # One dark joint per span. The paired bearings sit under the beam,
        # leaving clear windows of water between wetted supports.
        n=max(1,round(length/4.83))
        w=length/n
        for j in range(n):
            x=a+dx*w*(j+.5)
            z=c+dz*w*(j+.5)
            def member(color,u,h,offset,width,height,depth):
                def pt(t,k,e):
                    xx=x+t*dx+e*dz*side
                    zz=z+t*dz+e*dx*side
                    return xx,rise(xx,zz)+k,zz
                pts=[pt(u+r*width/2,h+t*height/2,offset+q*depth/2)
                    for t in (-1,1) for r,q in ((-1,-1),(-1,1),(1,1),(1,-1))]
                for ids,light in (((0,3,2,1),.56),((4,5,6,7),1.06),((0,1,5,4),.86),
                                  ((1,2,6,5),.94),((2,3,7,6),.72),((3,0,4,7),.78)):
                    face=[pts[i] for i in ids]
                    if (side<0) != (dz>0):face.reverse()
                    quad(s,color,face,light)
            member('706f6c',0,-.114,.021,w-.027,.21,.316)
            member('474744',0,-.231,.049,w-.037,.037,.254)
            # Repeated low granite rails. Small clear openings under the
            # beam are visible in the reverse view as well as from above.
            count=max(1,round(w/1.83))
            for r in range(count):
                du=((r+.5)/count-.5)*w
                member('b9b8af',du,.261,.0,w/count-.007,.127,.203)
                member('73736e',du,.191,.0,w/count-.009,.015,.161)
                member('83817b',du-w/count*.5+.068,.092,.0,.137,.194,.162)
            if j==n-1:member('83817b',w*.5-.068,.092,.0,.137,.194,.162)
            if length<6.:continue
            for u in (-.447,.447):
                xx=x+u*dx+.293*dz*side
                zz=z+u*dz+.293*dx*side
                h=rise(xx,zz)
                box(s,'41403d',xx,(h-.67)/2,zz,.292,h+.228,.307)
                box(s,'4e4c47',xx,h-.235,zz,.429,.097,.439)
                box(s,'3f3d38',xx,-.041,zz,.314,.123,.336)
    return s


def lights(S):
    s=S()
    for a,c,b,d,q in kerbs():
        n=round(hypot(b-a,d-c)/3.88)
        if n<2:continue
        for j in range(n):
            t=(j+.5)/n
            x=a+(b-a)*t
            z=c+(d-c)*t
            dx,dz=(q,0) if a==b else (0,q)
            x+=dx*.205
            z+=dz*.205
            y=rise(x,z)
            s.disk('80796e',x,y+.016,z,.072,.032,.061,n=10)
            s.disk('a39c8f',x,y+.042,z,.063,.023,.031,n=10)
            box(s,'292a28',x+dx*.059,y+.026,z+dz*.059,
                .048 if dz else .019,.029,.018 if dz else .048)
    return s


def feet(S):
    # No gold fence in front of the three arches. Only the anchors
    # around the eight existing shoes and one ring visible in 5075.
    s=S()
    for q in (-1,1):
        for j in range(4):
            x=X+(j-1.5)*BAY
            z=Z+q*TRUSS
            for sx in (-1,1):
                for sz in (-1,1):
                    s.disk('a3a49e',x+sx*.209,.641,z+sz*.174,.018,.031,n=6)
    x=X-1.5*BAY
    z=Z-TRUSS
    a=Plane(s,x,z,0,-1)
    a(0,1.896,.229,.107,.445,.163,'666c68')
    for side in (-1,1):a(side*.124,1.797,.316,.039,.096,.197,'838680')
    def p(i,k):
        th=pi*i/20
        r=.287+.063*cos(k*pi/4)
        return a.p(r*cos(th),1.842+r*sin(th),.351+.063*sin(k*pi/4))
    for i in range(40):
        paint='d1d2c5' if i%10 in (3,4) else 'd45922'
        for k in range(8):
            quad(s,paint,[p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1)],
                 .78+.18*cos(k*pi/4),True)
    return s


def shelf(S):
    from random import Random
    r=Random(5056)
    s=S()
    # Broken bed of pebbles silted up against the east bank. The exposed
    # part narrows at the outer pillar. A second band follows the paired
    # bridge bearings. Both end below the normal water level.
    for axis,a,b,step,edge in ((0,-188.226,-158.98,.245,-21.915),
                              (0,-234.97,-171.02,.296,-26.216),
                              (1,-21.972,-10.093,.173,-188.371)):
        count=round((b-a)/step)
        def pt(i,u):
            t=i/count
            v=a+(b-a)*t
            W=(.85+.22*cos(v*1.55)+.133*sin(v*4.17)+.081*sin(v*8.45))
            if axis:
                W*=4.819*(1.-.728*t)
            elif edge< -25.:
                W*=.72+.64*cos((v+211.35)*1.288)
            else:
                W*=1.23+1.259*(1.-t)
            W*=min(1.,min(t,1.-t)*18.)
            d=.21+W*u
            y=.047-.052*u+.008*sin(3.214*v+.524*u)+.006*sin(v*9.+u*1.32)
            return (edge+d,y,v) if axis else (v,y,edge+(d if edge> -25. else -d))
        for j in range(count):
            for i in range(5):
                q=pt(j,i*.2)
                c=r.choice(('615141','493f35','514436','594938')) if i<3 else r.choice(('403932','3c342b','4e4439'))
                quad(s,c,[q,pt(j+1,i*.2),pt(j+1,(i+1)*.2),pt(j,(i+1)*.2)],1.,True)
                if r.random()<.77:
                    p=pt(j+r.random(),(i+r.random())*.2)
                    for k in range(2):
                        x,y,z=p
                        size=r.uniform(.017,.083)
                        color=r.choice(('655440','48372e','514332','7f6d50','4c4941','847669'))
                        tri=((x-size,y-.005,z),(x+.16*size,y-.002,z-size),
                             (x+size,y+.003,z+size*.41),(x,y+size*.57,z))
                        s.facet(tri,[tone(color,q) for q in (.63,.77,.87,1.16)],
                                [(0,3,1),(1,3,2),(2,3,0)])
                        p=pt(j+r.random(),(i+r.random())*.2)
    return s
