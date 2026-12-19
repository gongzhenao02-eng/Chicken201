"""The perimeter drive. Coordinates follow the ground survey, +Z south.
044, 051, 054, 059-064, 079, 3753-3800. Distances in metres, no photo textures.
"""
import math
from functools import lru_cache
import numpy as np
from fieldwork import quad
from creek45 import world

# Walk north from the wooded bend. Trace the offset service road by the
# generator court, the north arc, stadium, south gate and IB lay-by.
# SW ends at the smaller tree-lined connector, not a straight road through
# the green island by the two domes.
CONTROL=[world(17.067,j)for j in (74,52,0,-50,-85)]+[
    (-330.41,.12),(-332.02,-18.8),(-333.85,-38.95),(-339.76,-55.64),
    (-351.28,-75.87),(-362.68,-98.61),(-365.93,-114.11),(-363.97,-127.82),
    (-356.55,-140.79),(-345.55,-148.58),(-328.72,-151.36),
    (-283.24,-152.78),(-214.32,-154.23),(-125.93,-155.81),
    (-68.4,-157.47),(-55.38,-158.41),(-49.23,-163.18),(-48.68,-178.49),
    (-49.51,-196.32),(-47.8,-208.45),(-40.44,-213.7),
    (-9.49,-218.94),(14.52,-224.49),(31.87,-232.76),(39.12,-233.14),
    (120.,-233.14),(215.,-233.14),(276.,-233.14),(340.,-233.14),(357.67,-232.91),
    (366.38,-227.39),(381.39,-223.71),(389.36,-216.15),(390.4,-199.3),
    (390.4,-119.81),(390.4,-52.04),(390.4,2.),(390.4,57.64),
    (390.4,105.45),(390.4,148.03),(387.49,161.97),(378.58,168.68),
    (362.2,169.88),(289.,169.88),(266.48,169.67),(257.83,168.24),
    (239.71,159.03),(222.25,158.16),(196.35,158.13),(131.59,158.13),
    (89.49,158.52),(75.44,161.18),(52.75,175.07),(41.13,177.31),
    (-9.93,177.09),(-43.56,176.17),(-64.35,175.08),(-144.16,175.08),
    (-166.44,175.49),(-182.71,177.99),(-202.4,185.32)]
# The northern road actually runs southeast of the outside boundary in
# the old map. Use one common centre for all LODs and road furnishings.
def sample():
    p=np.array(CONTROL)
    vectors=np.diff(p,axis=0)
    length=np.linalg.norm(vectors,axis=1)
    direction=vectors/length[:,None]
    tangent=np.vstack([direction[0],direction[:-1]+direction[1:],direction[-1]])
    tangent/=np.linalg.norm(tangent,axis=1)[:,None]
    pts=[]
    for i,l in enumerate(length):
        t=np.arange(math.ceil(l/.31))[:,None]/math.ceil(l/.31)
        # Slope-limited cubic Hermite. No excursions outside tight hairpins.
        a=min(l,1.27*length[max(0,i-1)])
        b=min(l,1.27*length[min(len(length)-1,i+1)])
        pts.extend(p[i]+(3-2*t)*t*t*vectors[i]+t*(1-t)*((1-t)*a*tangent[i]-t*b*tangent[i+1]))
    pts=np.array(pts+[p[-1]])
    span=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    axis=np.gradient(pts,axis=0)
    axis/=np.linalg.norm(axis,axis=1)[:,None]
    return span,pts,axis

class Drive:
    def __init__(self):
        self.span,self.pts,self.axis=sample()
        self.length=self.span[-1]
        self.breakpoints=[self.at(x,z) for x,z in [(-323,36),(-333,-34),(-354,-143),(-326,-152),
                          (356,-233),(384,-196),(382,138),(371,162)]]
        self.widths=[2.86,3.12,3.19,3.43,3.43,3.31,3.35,3.46]
    def at(self,x,z):
        return float(self.span[np.argmin(((self.pts-[x,z])**2).sum(axis=1))])
    def width(self,t):return float(np.interp(t,self.breakpoints,self.widths))
    @lru_cache(maxsize=12000)
    def frame(self,t):
        i=min(int(np.searchsorted(self.span,t)),len(self.span)-1)
        i=max(i,1)
        f=(t-self.span[i-1])/(self.span[i]-self.span[i-1])
        x,z=self.pts[i-1]*(1-f)+self.pts[i]*f
        dx,dz=self.axis[i-1]*(1-f)+self.axis[i]*f
        return x,z,dx,dz
    def pt(self,t,u,h):
        x,z,dx,dz=self.frame(t)
        return x-dz*u,h,z+dx*u

# All attached paint, gratings and bevels use the very same section normal.
# The u axis is positive to the right of a clockwise walk.
ROAD='555659'
STRIPE='e7c164'
PORCELAIN='e3e1ce'
CURB='b6b2a5'
BASE=.061
INK=.071
def ribbon(s,r,c,t,T,u,U,v,V,y,Y=None):
    if Y is None:Y=y
    quad(s,c,[r.pt(t,u,y),r.pt(t,U,Y),r.pt(T,V,Y),r.pt(T,v,y)])

def mark(s,r,c,t,w,u,v,y=INK):
    ribbon(s,r,c,t-w*.5,t+w*.5,u,v,u,v,y)

def gully(s,r,t,v):
    mark(s,r,'3a3b39',t,.716,v-.148,v+.148,.073)
    for i in range(15):
        mark(s,r,'89877e',t-.332+i*.0475,.022,v-.13,v+.13,.079)
    for j in (-.146,.0,.146):mark(s,r,'767870',t,.68,v+j-.011,v+j+.011,.08)

def cushion(s,r,t):
    # 061. Tapered rubber elements with separate amber inserts.
    w=r.width(t)-.374
    for side in (-1,1):
        for i in range(6):
            u=side*(.127+i*(w-.127)/6)
            v=u+side*((w-.127)/6-.012)
            for a,b,h,H in ((-.209,-.093,.064,.122),(-.093,.093,.122,.122),(.093,.209,.122,.064)):
                quad(s,'343535',[r.pt(t+a,u,h),r.pt(t+a,v,h),r.pt(t+b,v,H),r.pt(t+b,u,H)],1.,True)
            if i%2==0:
                mark(s,r,'daa541',t,.159,u+.032*side,v-.032*side,.128)
            else:
                for offset in (.11,.29):
                    j=u+side*offset
                    mark(s,r,'afad9d',t,.034,j-.018,j+.018,.126)

def stencil(s,r,t,sign):
    # 054/059: speed limit facing the direction of travel. Draw the ring
    # and numerals as paths so that they remain legible in a low-res atlas.
    def p(x,z):
        return r.pt(t+sign*z,sign*(1.591+x),.078)
    def oval(x,z,w,d,pen):
        def at(j,offset):
            a=math.tau*j/36
            return p(x+(w+offset)*math.cos(a),z+(d+offset)*math.sin(a))
        for j in range(36):
            quad(s,STRIPE,[at(j,0),at(j+1,0),at(j+1,-pen),at(j,-pen)],1.,True)
    oval(0,0,1.161,1.594,.104)
    oval(.428,0,.362,.857,.128)
    path=[(-.749,.438),(-.714,.659),(-.551,.789),(-.314,.789),
          (-.169,.633),(-.154,.381),(-.207,.202),(-.746,-.668),(-.746,-.783),(-.093,-.783)]
    for (x,z),(X,Z) in zip(path,path[1:]):
        l=math.hypot(X-x,Z-z)
        dx,dz=(X-x)*.067/l,(Z-z)*.067/l
        quad(s,STRIPE,[p(x-dx-dz,z-dz+dx),p(X+dx-dz,Z+dz+dx),p(X+dx+dz,Z+dz-dx),p(x-dx+dz,z-dz-dx)],1.,True)

def arrow(s,r,t,d):
    v=1.61*d
    mark(s,r,PORCELAIN,t-.34*d,2.41,v-.091,v+.091,.077)
    for i in (-1,1):
        quad(s,PORCELAIN,[r.pt(t+d*a,v+i*b,.077) for a,b in
             [(.539,.0),(.539,.486),(1.596,.031),(1.596,.0)]],1.,True)

def sapling_light(s,r,j,side):
    # A short slender, asymmetric pale metal light with a small valance.
    u=(r.width(j)+.638)*side
    def p(a,v,y):return r.pt(j+a,u-v*side,y)
    for c,h,H,radius in [('8f9087',.02,.247,.144),('efeadb',.214,5.76,.073)]:
        s.reed(c,p(0,0,h),p(0,0,H),radius,9)
    s.reed('ebeddf',p(0,0,5.67),p(0,1.023,5.926),.049,7)
    s.reed('c7c9bf',p(0,.948,5.915),p(0,1.598,5.939),.103,8)
    s.reed('fff6ca',p(0,1.,5.841),p(0,1.563,5.85),.053,8)
    for y in (2.993,4.145):
        s.reed('968f80',p(0,0,y),p(0,-.718,y),.018,6)
    for y,Y,c in [(3.,3.167,'b37651'),(3.167,4.137,'4d6979'),(3.77,3.801,'b29e7a')]:
        f=.015 if y==3.77 else 0
        quad(s,c,[p(f,v,h) for v,h in ((-.116,y),(-.671,y),(-.671,Y),(-.116,Y))],1.,True)

def cone(s,r,j,u):
    x,_,z=r.pt(j,u,0.)
    s.disk('343534',x,.098,z,.244,.051,n=4)
    for a,b,c in [(.113,.214,'b55031'),(.214,.309,'e5dec6'),(.309,.395,'ad442a'),
                  (.395,.482,'fffbea'),(.482,.587,'c3552b')]:
        s.disk(c,x,(a+b)/2,z,.17-.237*a,b-a,.17-.237*b,n=10)

def sections(r):
    # Metered stops without painted strokes across branching intersections.
    return [(r.at(x,z),b)for x,z,b in [
        (-330,3,7.83),(-331,-6,4.74),(-332,-21,4.7),(-344,-59,3.46),(-247,-154,3.46),
        (-126,-156,4.63),(-51,-158,5.48),(-49,-189,4.1),(32,-233,3.94),
        (148,-233,5.48),(267,-233,4.38),(363,-229,5.98),(390,-54,4.39),
        (390,0,6.61),(390,88,3.86),(256,168,4.76),(200,158,5.25),
        (130,158,5.25),(35,177,4.29),(-49,176,4.75),(-149,175,13.08)]]

def road_mesh(S,put,r):
    cuts=sections(r)
    crosses=[r.at(x,z) for x,z in [(-333,-30),(-128,-155),(-49,-169),(148,-233),(351,-233),
                      (390,-56),(390,9),(209,158),(122,158),(-49,176),(-149,175)]]
    slows=[r.at(x,z) for x,z in [(-335,-44),(-195,-155),(88,-233),(390,-121),(287,169),(17,177),(-92,175)]]
    roundels=[r.at(*p) for p in [(-328,23),(-91,-156),(190,-233),(390,-93),(324,170),(-10,177)]]
    arrows=[r.at(*p) for p in [(-349,-72),(-77,-157),(329,-233),(390,-163),(230,158),(-119,175)]]
    start=0.;n=math.ceil(r.length/1.26)
    distance=r.length/n
    for group,i0 in enumerate(range(0,n,138)):
        s=S();last=min(i0+138,n);end=last*distance
        for i in range(i0,last):
            t=i*distance;T=(i+1)*distance
            m=(t+T)*.5;w=r.width(t);W=r.width(T)
            ribbon(s,r,ROAD,t,T,-w,w,-W,W,BASE)
            branch=any(abs(m-x)<h for x,h in cuts)
            if branch:continue
            for sign in (-1,1):
                if sign==1 and -276.3<r.pt(m,0,0)[0]<-245.7 and r.pt(m,0,0)[2]<-150:continue
                def hem(col,inner,outer,y,Y=None,e=0.):
                    ribbon(s,r,col,t+e,T-e,sign*(w+inner),sign*(w+outer),sign*(W+inner),sign*(W+outer),y,Y)
                hem('88877d',-.171,.003,.065)
                # Drop the upstand across the zebra crossing. Keep the
                # bevel at both ends, never a kerb through the crossing.
                if min(abs(m-c) for c in crosses)<1.87:
                    hem('aaa698',.005,.209,.067)
                    continue
                hem('696960',0,.213,.101)
                hem('8b877e',0,.006,.057,.169)
                hem('d5d2c4',.006,.029,.169,.186,.009)
                hem(CURB,.029,.207,.186,None,.009)
                hem('797671',.207,.212,.186,.006)
                if 755<m<1100 or 1640<m<1753:
                    hem(PORCELAIN,-.341,-.247,INK)
            if i%16==8:gully(s,r,m,(w-.204)*(-1 if i%32==8 else 1))
        for i in range(math.ceil(start/6.75),math.ceil(end/6.75)):
            j=i*6.75
            if j<3 or j>r.length-3 or any(abs(j-x)<h+1.64 for x,h in cuts):continue
            if any(abs(j-x)<3.73 for x in crosses):continue
            # Four panels per dash keep paint centred on the tightest turns.
            for k in range(4):
                mark(s,r,STRIPE,j+(k-1.5)*.728,.728,-.069,.069)
        for j in crosses:
            if start<=j<end:
                for k in range(-3,4):
                    mark(s,r,PORCELAIN,j,3.264,.858*k-.221,.858*k+.221,.079)
                for k in (-1,1):mark(s,r,PORCELAIN,j+2.54*k,.246,-k*2.993,-k*.139,.076)
        for j in slows:
            if start<=j<end:cushion(s,r,j)
        for j in roundels:
            if start<=j<end:
                for sign in (-1,1):stencil(s,r,j-2.69*sign,sign)
        for j in arrows:
            if start<=j<end:
                for sign in (-1,1):arrow(s,r,j-2.*sign,sign)
        x,z,_,_=r.frame((start+end)*.5)
        put('fw49Asphalt%02d'%group,s,x,z,50)
        start=end
    return dict(metres=round(r.length,2),crossings=len(crosses),speedTables=len(slows),roundels=2*len(roundels))

def plantings(flat,r):
    # Move a whole tree, including the tied stakes and limewash. A stem
    # must not be shifted onto its neighbour or onto the new gutter.
    trees={tuple((row[0],row[2])) for key,rows in flat.items() if key.startswith('canopy') for row in rows}
    near={}
    for i in range(0,len(r.span),5):
        x,z=r.pts[i]
        near.setdefault((math.floor(x/9),math.floor(z/9)),[]).append(i)
    def project(x,z):
        a,b=math.floor(x/9),math.floor(z/9)
        opts=[i for k in range(a-1,a+2)for h in range(b-1,b+2)for i in near.get((k,h),())]
        if not opts:return None
        d=((r.pts[opts]-[x,z])**2).sum(axis=1)
        c=int(np.argmin(d));j=opts[c]
        if d[c]>(r.width(r.span[j])+.824)**2:return None
        X,Z=r.pts[j];dx,dz=r.axis[j]
        return r.span[j],(z-Z)*dx-(x-X)*dz
    keep=set(trees)
    moved={}
    for x,z in sorted(trees):
        hit=project(x,z)
        if not hit:continue
        j,off=hit
        side=1 if off>0 else -1
        if 760<j<1090:side=-1
        if 1130<j<1490:side=1
        keep.discard((x,z))
        for delta in (0,2.82,-2.82,5.64,-5.64,8.2,-8.2):
            for extra in (1.75,3.843,5.94):
                u=side*(r.width(j)+extra)
                X,_,Z=r.pt(j+delta,u,0.)
                pos=(round(float(X),4),round(float(Z),4))
                if all(math.dist(pos,p)>2.38 for p in keep):break
            else:continue
            break
        keep.add(pos)
        moved[x,z]=pos
    for key,items in flat.items():
        if key.startswith(('canopy','fw43Root','fw43Grille')) or key in ('fwLime','fwFineTree','fw42Ring','fwSedge','ginkgo'):
            for row in items:
                at=(row[0],row[2])
                if at in moved:row[0],row[2]=moved[at]
        if key=='grass':
            items[:]=[p for p in items if not project(p[0],p[2])]
        if key in ('fwWhiteLamp','fwHoop','fwBorder0'):
            for row in items:
                hit=project(row[0],row[2])
                if hit:
                    j,u=hit
                    X,_,Z=r.pt(j,math.copysign(r.width(j)+.706,u),0)
                    row[0],row[2]=round(float(X),4),round(float(Z),4)
    return keep,len(moved)

def install(S,put,flat,data):
    road=Drive()
    summary=road_mesh(S,put,road)
    keep,count=plantings(flat,road)
    summary['relocated']=count
    lights=[(p[0],p[2])for key,row in flat.items() if key in ('fwWhiteLamp','fw42Light') for p in row]
    count=0
    for i in range(7):
        s=S()
        start=road.length/7*i
        for j in np.arange(start+13,start+road.length/7,27.1):
            if any(abs(j-t)<gap+1 for t,gap in sections(road)):continue
            for side in (1,-1):
                x,_,z=road.pt(j,(road.width(j)+.638)*side,0.)
                if any(math.dist(p,(x,z))<16. for p in lights):continue
                if any(math.dist(p,(x,z))<1.45 for p in keep):continue
                if x>394.7 or z< -241.:continue
                sapling_light(s,road,j,side)
                lights.append((x,z))
                count+=1
                break
        for x,z in [(-331,-14),(390,-67),(-180,-155),(216,158)]:
            j=road.at(x,z)
            if start<=j<start+road.length/7:
                for k in range(3):cone(s,road,j+1.471*k,road.width(j)-.342)
        if s.v or s.tips:
            x,z,_,_=road.frame(start+road.length/14)
            put('fw49Verge'+str(i),s,x,z,24)
    summary['lamps']=count
    data['ring49']=summary

def clear_lane(mask,x,z):
    # Only the dry inside of each road section. The two verges retain
    # existing objects and the timber creek crossing keeps its own steps.
    r=Drive()
    a=x.ravel();b=z.ravel()
    for j in range(0,len(r.span),3):
        X,Z=r.pts[j];radius=r.width(r.span[j])-.47
        i,k=np.searchsorted(a,[X-radius,X+radius])
        m,n=np.searchsorted(b,[Z-radius,Z+radius])
        mask[m:n,i:k][(x[:,i:k]-X)**2+(z[m:n]-Z)**2<radius**2]=1

def footprints(lawn,street,uv):
    r=Drive()
    cuts=sections(r)
    for start in range(0,len(r.span)-1,9):
        ticks=r.span[start:start+10]
        mid=ticks[len(ticks)//2]
        def band(u,v):
            return [uv(*r.pt(j,side*(r.width(j)+edge),0.)[::2])
                    for side,edge,seq in ((1,u,ticks),(-1,v,ticks[::-1])) for j in seq]
        # Use contiguous grass or stone verges in place of the old mixed
        # grass/asphalt mask, preserving the approach at each junction.
        branch=any(abs(mid-j)<w+1.2 for j,w in cuts)
        street.polygon(band(3.75,3.75),0)
        lawn.polygon(band(2.51,2.51),0 if branch else 255)
        if not branch:
            # The inner side is a stone walk past the service, dormitory
            # and stadium frontages. The outer side looks into the trees.
            if 370<mid<657 or 753<mid<1640 or 1860<mid<2040:
                lawn.polygon(band(2.72,-1.),0)
        street.polygon(band(-.145,-.145),255)
        lawn.polygon(band(-.035,-.035),0)
    # Newly exposed west plazas. Preserve lake edges, individual tree
    # wells and planted islands, remove the camera shadows from the mask.
    for area in [[(-155,-24.35),(-110,-24.35),(-104,71.93),(-153,71.93)],
                 [(-326,-26.7),(-269,-26.7),(-264,9.0),(-291,7.),(-326,13.)],
                 [(-340,-63),(-246,-63),(-246,-50),(-337,-50)]]:
        for brush in (lawn,street):brush.polygon([uv(*p)for p in area],0)
