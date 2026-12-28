"""IB entrances. Plan coordinates follow the existing doors and bridge.
Rises and runs are estimates from 4085–4095, 4977–4981 and 5015, in metres.
"""
from dataclasses import dataclass
from exterior87.field_entries import IB_EAST,IB_COUNT,IB_RUN,IB_RISE,IB_TOE
from math import ceil, cos, floor, pi, sin
from survey_parts52 import Plane, box, quad, tile

BASE=.055
RISE=.13
TOP=BASE+4*RISE
METAL='bec3c3'
JOINT='565c5d'


@dataclass(frozen=True)
class Flight:
    # Origin on the landing lip, normal towards the lower pavement.
    x:float
    z:float
    nx:int
    nz:int
    width:float
    count:int=4
    rise:float=RISE
    run:float=.5
    base:float=BASE

    @property
    def top(self):
        return self.base+self.rise*self.count

    @property
    def length(self):
        # The landing is the last tread.
        return (self.count-1)*self.run

    def slope(self,d):
        return self.top-(self.top-self.base)*max(0,min(1,d/self.length))

    def height(self,x,z):
        dx,dz=x-self.x,z-self.z
        d=dx*self.nx+dz*self.nz
        if abs(dx*self.nz-dz*self.nx)<=self.width/2 and 0<d<=self.length+.25:
            return self.top-self.rise*min(self.count,ceil(d/self.run))


# Half-sample offsets place each riser halfway between two 25 cm foot samples.
BRIDGE=Flight(-148.3,111.125,0,-1,5.6)
LEFT=Flight(-156.125,113.625,-1,0,5.)
RIGHT=Flight(-141.625,113.625,1,0,5.)
EAST=Flight(-59.93,116.875,0,-1,2.382)
GALLERY=Flight(-201.55,119.875,0,-1,2.54)
# Tie the four west risers to the raised path. Both landings, the
# other flights and the long southern ramp keep their original levels.
PLAZA=Flight(-203.125,133.79,-1,0,3.36,rise=.08,base=.255)
SIDE=Flight(-200.25,137.625,0,1,1.75)
FLIGHTS=(BRIDGE,LEFT,RIGHT,EAST,GALLERY,PLAZA,SIDE)
NORTH=(LEFT.x,RIGHT.x,BRIDGE.z,116.25)
WEST=(PLAZA.x,-199.35,GALLERY.z,SIDE.z)
DIVIDER=-201.125
END=146.625


def ramp(z):
    return TOP-(TOP-BASE)*max(0,min(1,(z-SIDE.z)/(END-SIDE.z)))


def heights(grid):
    def stamp(x0,x1,z0,z1,level):
        for i in range(ceil(x0*4),floor(x1*4)+1):
            for j in range(ceil(z0*4),floor(z1*4)+1):
                h=level(i*.25,j*.25)
                if h is not None:grid[i*8192+j]=round(h*1000)
    # The east and south faces are one L-shaped stair. Each corner
    # belongs to the lower of the two treads.
    def south(x,z):
        d=max(0.,x-IB_EAST,z-154.77)
        return .68 if not d else .68-IB_RISE*min(IB_COUNT,1+int(d/IB_RUN))
    stamp(-155.502,IB_TOE,149.39,157.47,south)
    stamp(-155.47,-143.62,157.47,161.572,lambda x,z:.04)
    for rect in (NORTH,WEST):
        stamp(*rect,lambda x,z:TOP)
    for f in FLIGHTS:
        w=f.width*.5
        dx,dz=f.nx*(f.length+.25),f.nz*(f.length+.25)
        stamp(f.x+min(dx,0)-w*abs(f.nz),f.x+max(dx,0)+w*abs(f.nz),
              f.z+min(dz,0)-w*abs(f.nx),f.z+max(dz,0)+w*abs(f.nx),f.height)
    stamp(PLAZA.x,DIVIDER,SIDE.z,END+.25,lambda x,z:ramp(z))
    # First columns at z=118.36 and 123.30. Keep the landing between
    # them and return the walkway to grade beyond the first bay.
    stamp(EAST.x-EAST.width/2,EAST.x+EAST.width/2,EAST.z,124.375,
          lambda x,z:TOP-(TOP-BASE)*max(0,min(1,(z-119.375)/5)))


def obstacles(mask,x,z):
    # Retain the existing waterline and the clearance at all three door triggers.
    def block(x0,x1,z0,z1):
        mask[(x>=x0)&(x<=x1)&(z>=z0)&(z<=z1)]=0
    for q in (-1,1):
        u=EAST.x+q*1.289
        block(u-.319,u+.319,115.16,119.32)
    # Close the remaining half-cell behind the south planting wall.
    block(-156.,-155.43,150.42,151.32)
    block(-157.9,-150.88,110.7,111.44)
    block(-145.72,-139.9,110.7,111.44)
    block(-204.24,-202.91,117.82,132.34)
    block(-204.24,-202.91,135.24,147.88)
    for sign in (-1,1):
        edge=PLAZA.z+sign*PLAZA.width/2
        block(-204.56,-202.58,edge-.16,edge+.16)
    block(-200.76,-199.36,118.,121.95)
    block(-200.62,-199.36,127.25,128.11)
    block(DIVIDER-.24,DIVIDER+.24,137.3,146.91)


def paving(s,rect):
    x0,x1,z0,z1=rect
    w,d=x1-x0,z1-z0
    box(s,'818483',(x0+x1)/2,TOP/2-.003,(z0+z1)/2,w,TOP-.006,d)
    nx,nz=round(w/.89),round(d/.62)
    for i in range(nx):
        for j in range(nz):
            c=('a9aaa6','a8a8a5','afb0aa','a6a7a5')[(i*7+j*j+i*j)%4]
            tile(s,c,x0+w*(i+.5)/nx,TOP,z0+d*(j+.5)/nz,w/nx-.009,d/nz-.008)


def steps(s,f):
    a=Plane(s,f.x,f.z,f.nx,f.nz)
    w=f.width
    n=round(w/.91)
    for j in range(f.count):
        y=f.top-j*f.rise
        d=j*f.run
        if j:
            a(0,y/2,d-f.run/2,w,y,f.run,('a3a4a2','b1b1ac')[j%2])
            for i in range(1,n):
                a((i/n-.5)*w,y+.002,d-f.run*.5,.009,.004,f.run-.01,JOINT)
        a(0,y-f.rise/2,d,w,f.rise,.022,'858887')
        a(0,y-.019,d+.012,w+.008,.038,.051,'cacbc5')
        for i in range(1,n):
            a((i/n-.5)*w,y-.08,d+.012,.009,.092,.004,JOINT)
        # Dark abrasive strips on the back steps. The sheltered flights
        # have narrow saw cuts and recessed lamps on alternating risers.
        if f==BRIDGE:
            a(0,y+.004,d-.022,w,.008,.083,'343738')
            lamps=(-1.92,0,1.92) if j%2 else ()
        else:
            for back in (.027,.052):
                a(0,y+.003,d-back,w-.014,.006,.012,'636667')
            lamps=(0,) if j%2 and f in (PLAZA,GALLERY,SIDE,EAST) else ()
        for u in lamps:
            mid=y-(.04 if f==PLAZA else .081)
            a(u,mid,d+.016,.272,min(.081,.75*f.rise),.016,JOINT)
            a(u,mid,d+.025,.233,min(.054,.55*f.rise),.007,'f1e6cb')
            for offset in (-.012,.009):
                a(u,mid+offset,d+.031,.235,.006,.005,'999689')


def rail(a,u,length,foot,dual=False):
    # Rounded return bends, upper/lower landing extensions and foot plates.
    spans=ceil(length/1.55)
    for i in range(spans+1):
        d=-.23+(length+.46)*i/spans
        h=foot(d)
        a.line('737b7c',(u,h-.026,d),(u,h+.874,d),.023,8)
        a.s.disk('606768',*a.p(u,h+.013,d),.068,.026,n=10)
        a.s.disk(METAL,*a.p(u,h+.033,d),.043,.025,n=10)
    def tube(points):
        for p,q in zip(points,points[1:]):a.line(METAL,p,q,.029,9)
    for level in ((.89,.65) if dual else (.89,)):
        tube([(u,foot(d)+level,d) for d in (-.32,0,length,length+.32)])
    for sign,d in ((-1,-.32),(1,length+.32)):
        arc=[(u,foot(d)+.77+.12*cos(i*pi/8),d+sign*.12*sin(i*pi/8))
             for i in range(9)]
        if not dual:arc.append((u,foot(d)+.65,d-sign*.09))
        tube(arc)


def stone_cap(a,u,f):
    # Rectangular sloping parapet with daylight beneath, on short square piers.
    for d in (-.12,.7,1.57):
        h=f.top-f.rise*min(f.count,max(0,ceil(d/f.run)))
        y=TOP+.34-(TOP-BASE)*d/f.length
        a(u,(y+h)/2,d,.131,y-h,.163,'b5b6b0')
    ends=[(d,TOP+.36-(TOP-BASE)*d/f.length) for d in (-.25,f.length+.24)]
    pts=[a.p(u+du,h+dy,d) for d,h in ends
         for du,dy in ((-.105,0),(.105,0),(.105,-.082),(-.105,-.082))]
    for face,g in [((0,1,5,4),1.09),((3,2,6,7),.58),((0,3,7,4),.89),
                   ((1,2,6,5),.86),((0,1,2,3),.91),((4,5,6,7),.84)]:
        quad(a.s,'cdcfc7',[pts[i] for i in face],g,True)


def north_directory(S,put):
    # 5019, 5015 and the head-on bridge view. The sign is on the
    # approach lawn, not on the steps between the two glass rails.
    # Both feet lie on the lawn, outside the through path.
    from wayfinding67 import logo,text
    s=S()
    x,z=-143.65,79.35
    for side in (-1,1):
        box(s,'27313c',x+side*.867,.916,z,.084,1.81,.135)
    box(s,'152d51',x,1.054,z,1.664,1.508,.12)
    for normal in (-1,1):
        a=Plane(s,x,z,0,normal)
        logo(a,0,1.582,.064,.245,white=True)
        for label,y,w,h in [('INNOVATION',1.292,1.38,.153),
                            ('BUILDING',1.065,1.024,.153),('创新楼',.684,.718,.225)]:
            text(a,0,y,.065,label,w,h,'ffffff')
    # Use the opaque sign palette. Finish 38 treats navy as vision glass.
    put('fw65NorthDirectory',s,x,z,24)


def back(S,put):
    north_directory(S,put)
    s=S()
    paving(s,NORTH)
    for f in (LEFT,RIGHT,BRIDGE):steps(s,f)
    a=Plane(s,BRIDGE.x,BRIDGE.z,0,-1)
    for q in (-1,1):stone_cap(a,q*(BRIDGE.width/2-.08),BRIDGE)
    stone_cap(Plane(s,LEFT.x,LEFT.z,-1,0),-2.39,LEFT)
    stone_cap(Plane(s,RIGHT.x,RIGHT.z,1,0),2.39,RIGHT)
    panes=S()
    for start,end in ((LEFT.x+.18,BRIDGE.x-2.81),(BRIDGE.x+2.81,RIGHT.x-.18)):
        n=round((end-start)/1.04)
        z=BRIDGE.z+.134
        for i in range(n):
            lo=start+(end-start)*i/n+.008
            hi=start+(end-start)*(i+1)/n-.008
            quad(panes,'c4d6d7',[(lo,TOP+.065,z),(hi,TOP+.065,z),
                                 (hi,TOP+1.06,z),(lo,TOP+1.06,z)])
            box(s,'769291',(lo+hi)/2,TOP+1.059,z,hi-lo,.017,.022)
            for x in (lo+.17,hi-.17):box(s,METAL,x,TOP+.089,z,.079,.178,.089)
    # Short flush grille at the threshold. Keep the bridge landing exposed.
    box(s,'676b69',-149.547,TOP+.003,115.466,9.64,.006,.277)
    for j in range(6):tile(s,'404646',-149.547,TOP+.007,115.36+j*.041,9.57,.012)
    # Coping and vertical granite joints on the exposed pond-facing ends.
    for x0,x1 in ((LEFT.x,BRIDGE.x-2.8),(BRIDGE.x+2.8,RIGHT.x)):
        n=round((x1-x0)/1.05)
        for i in range(n):
            x=x0+(x1-x0)*(i+.5)/n
            # 0916: slightly recessed plinth beneath a projecting bridge beam.
            box(s,'4f5452',x,.122,BRIDGE.z+.093,(x1-x0)/n,.225,.17)
            box(s,'959691',x,.364,BRIDGE.z,(x1-x0)/n-.012,.307,.105)
            box(s,'656966',x,.218,BRIDGE.z+.018,(x1-x0)/n-.012,.041,.109)
            box(s,'c4c3bc',x,.543,BRIDGE.z,(x1-x0)/n-.009,.064,.152)
    put('fw65Bridge',s,-149,113,28)
    put('fw65Glass',panes,-149,111,38)


def west(S,put):
    s=S()
    paving(s,WEST)
    for f in (GALLERY,PLAZA,SIDE):steps(s,f)
    # The long ramp shares a landing with the short south-facing stair.
    # Fill the exposed cut edge of the ramp beside the lower pavement.
    a=Plane(s,(PLAZA.x+DIVIDER)/2,SIDE.z,0,1)
    length=END-SIDE.z
    half=(DIVIDER-PLAZA.x)/2
    for j in range(15):
        d=j*length/15
        # Adjacent strips share an edge, never a coplanar face.
        for lo,hi,c in ((d,d+.009,'646869'),(d+.009,d+length/15,('a8a8a3','aeafa9')[j%2])):
            quad(s,c,[a.p(u,ramp(SIDE.z+k),k) for u,k in
                      ((-half,lo),(-half,hi),(half,hi),(half,lo))])
    for u in (-half,half):
        quad(s,'81847e',[a.p(u,y,d) for y,d in ((0,0),(TOP,0),(BASE,length),(0,length))],.87,True)
    # Brushed sill under the open pair.
    box(s,'777d7b',-199.76,TOP+.012,PLAZA.z,.234,.024,2.43)
    # The beds are split at the plaza steps. Their stone faces continue
    # down to the lower pavement, with seats on the sheltered side.
    for z0,z1 in BEDS:
        d=z1-z0
        z=(z0+z1)/2
        box(s,'898c8c',BED_X,.341,z,1.09,.682,d)
        for i in range(1,3):
            box(s,'5f6466',BED_X,.218*i,z,1.102,.012,d+.013)
        n=round(d/1.16)
        for i in range(n):box(s,'696e6b',BED_X,.343,z0+d*i/n,1.101,.672,.01)
    for x in (GALLERY.x-1.391,GALLERY.x+1.391):
        box(s,'a8a9a7',x,.566,119.26,.249,1.132,2.55)
        box(s,'cbc9c1',x,1.148,119.26,.284,.051,2.588)
        for i in range(1,6):box(s,'848885',x,i*.187,119.26,.253,.008,2.56)
    box(s,'9a9c96',-199.76,.525,119.26,.815,1.05,2.54)
    # Close the inner cheek with the clipped planting at the north end.
    box(s,'3b5032',-199.76,.388,117.69,.782,.703,.558)
    for i in range(20):
        x=-200.11+(i%5)*.176
        z=117.42+(i//5)*.156
        s.blob(('576e39','486436','647a40')[i%3],(x,.579+.03*sin(i),z),(.156,.23,.157),6,4)
    for i in range(100):
        x=-200.12+(i%10)*.083
        z=117.36+(i//10)*.069
        s.leaf(('688648','577443','74934c')[i%3],(x,.731,z),i*2.4,.102,.12,.047)
        s.leaf(('556837','425e31','668641')[i%3],(x,.091+(i//10)*.068,117.398),i*2.39,.123,.12,.058)
    for z in (123.02,127.72):
        box(s,'545350',-203.03,.769,z,.25,.384,3.79)
        box(s,'c0bdb6',-202.95,.954,z,.478,.101,3.84)
    put('fw65West',s,-202,132,28)

    s=S()
    for f in (GALLERY,PLAZA,SIDE):
        axis=Plane(s,f.x,f.z,f.nx,f.nz)
        for q in (-1,1):
            rail(axis,q*(f.width*.5-.113),f.length,f.slope,f!=GALLERY)
    for sign in (-1,1):
        rail(Plane(s,a.x,a.z,0,1),sign*(half-.105),length,lambda d:ramp(SIDE.z+d),True)
    # Steel columns stand under the overhang along the glass wall.
    for z in (121.47,127.68,141.22,145.98):
        floor_y=TOP if z<SIDE.z else BASE
        x=-200.04 if z<SIDE.z else -199.62
        s.disk('b4b6b4',x,(4.61+floor_y)/2,z,.357,4.61-floor_y,n=24)
        for y in (floor_y+.04,4.551):
            s.disk('787b7b',x,y,z,.365,.077,n=20)
        s.disk('85898b',x,2.56,z,.359,.013,n=24)
    put('fw65Stainless',s,-202,132,24)

    s=S()
    box(s,'aaa9a4',-201.81,4.804,132.85,5.05,.36,33.5)
    box(s,'d0cec6',-204.34,4.856,132.85,.131,.543,33.61)
    box(s,'5a5351',-204.326,4.553,132.85,.093,.057,33.5)
    box(s,'472f26',-201.807,4.617,132.85,4.94,.027,33.5)
    for i in range(178):
        box(s,('855037','8e573e','915d43','905b40','85533b')[i%5],
            -201.807,4.59,116.1+(i+.5)*33.5/178,4.94,.082,33.5/178-.005)
    for i in range(9):
        z=117.48+i*3.848
        s.disk('4c4238',-202.03,4.54,z,.103,.026,n=12)
        s.disk('f3e7c9',-202.03,4.524,z,.078,.016,n=12)
    for z in (123.02,127.72):
        for i in range(5):box(s,'956345',-203.13+i*.095,1.021,z,.086,.039,3.84)
    put('fw65Soffit',s,-202,132,26)


BED_X=-203.65
BEDS=((118.035,131.695),(135.865,146.793))


def planters(place):
    for start,end in BEDS:
        for i in range(round((end-start)/2.732)):
            z=start+(i+.5)*2.732
            place('Lip',BED_X,z,pi*.5,1,.641)
            place('Verge',BED_X,z,pi*.5,1,.981)


def east(S,put):
    s=S()
    f=EAST
    steps(s,f)
    a=Plane(s,f.x,f.z,0,-1)
    a(0,TOP*.5,-1.25,f.width,TOP,2.50,'bfbdb3')
    for j in range(3):a(0,TOP+.001,-.618*j-.623,f.width,.003,.012,JOINT)
    for q in (-1,1):
        u=q*1.287
        a(u,.524,-.399,.217,1.045,4.171,'b7b6ac')
        a(u,1.064,-.399,.251,.065,4.188,'cacbc4')
        for i in range(22):
            a(u,.108+i*.041,1.692,.206,.008,.014,'94928d')
            a(q*1.177,.108+i*.041,-.394,.012,.008,4.15,'94928d')
        # End joints turn the grooved finish around the two cheeks.
        for j in range(4):
            a(q*1.177,.526,.996-j*1.071,.013,1.021,.016,'85857f')
            a(u,1.098,1.156-j*1.071,.246,.005,.014,'8c8c83')
        rail(a,q*1.049,f.length,f.slope)
    for i in range(10):
        z=-2.5-i*.5
        h=TOP-.052*i
        quad(s,'b0ada2',[a.p(u*f.width*.5,h-d*.104,z-d)
                           for u,d in [(-1,0),(-1,.499),(1,.499),(1,0)]],1.,True)
        for q in (-1,1):
            quad(s,'85837c',[a.p(q*f.width*.5,y,v)
                 for y,v in [(.01,z),(h,z),(h-.052,z-.50),(.01,z-.50)]],1.,True)
    from survey_parts52 import hedge
    hedge(s,(-58.05,115.735),(-58.05,119.03),.714,.753,899)
    from entries80 import landing_rails
    landing_rails(a,f)
    put('fw67EastFlight',s,f.x,f.z,28)


def install(S,put):
    east(S,put)
    back(S,put)
    west(S,put)
    s=S()
    # IMG_4988. Turn every tread at the same corner as the front flight.
    for i in range(IB_COUNT):
        x=IB_EAST+i*IB_RUN
        y=.68-(i+1)*IB_RISE
        end=154.77+(i+1)*IB_RUN
        z=(149.39+end)/2
        length=end-149.39
        box(s,'8f918b',x+IB_RUN/2,y/2,z,IB_RUN-.001,y,length)
        box(s,'9e9f9b',x+.004,y+.052,z-IB_RUN/2,.015,.104,length-IB_RUN)
        box(s,'c0bbb1',x+.015,y+.102,z-IB_RUN/2,.047,.024,length-IB_RUN)
        box(s,'545957',x+.013,y+.077,z-IB_RUN/2,.025,.018,length-IB_RUN)
    axis=Plane(s,IB_EAST,150.12,1,0)
    rail(axis,0,IB_COUNT*IB_RUN,lambda d:.68-IB_COUNT*IB_RISE*max(0,min(1,d/(IB_COUNT*IB_RUN))))
    put('fw65SouthReturn',s,IB_EAST,152,28)
