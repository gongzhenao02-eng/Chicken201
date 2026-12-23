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
# The last part is under canopy on the survey. Follow the outside arc
# of the observatory lawn to the creek bend. Leave the circular walk alone.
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
# Preserve the original stationing through the stadium and gate. The
# closing spline shares both its end point and its derivative at the join.
RETURN=[(-214.23,192.24),(-227.42,199.52),(-239.67,203.62),
        (-251.92,205.17),(-264.78,203.34),(-275.85,198.69),
        (-286.23,190.04),(-292.97,179.41),(-295.44,173.88)]
CONTROL+=RETURN+[CONTROL[0]]

# The northern road actually runs southeast of the outside boundary in
# the old map. Use one common centre for all LODs and road furnishings.
def sample():
    p=np.array(CONTROL)
    vectors=np.diff(p,axis=0)
    length=np.linalg.norm(vectors,axis=1)
    direction=vectors/length[:,None]
    join=direction[-1]+direction[0]
    tangent=np.vstack([join,direction[:-1]+direction[1:],join])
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
    axis[0]=axis[-1]=tangent[0]
    axis/=np.linalg.norm(axis,axis=1)[:,None]
    return span,pts,axis

class Drive:
    def __init__(self):
        self.span,self.pts,self.axis=sample()
        self.length=self.span[-1]
        self.breakpoints=[self.at(x,z) for x,z in [(-323,36),(-333,-34),(-354,-143),(-326,-152),
                          (356,-233),(384,-196),(382,138),(371,162)]]
        self.widths=[2.86,3.12,3.19,3.43,3.43,3.31,3.35,3.46]
        self.bay=self.at(-178.4,177.3)
        self.back=self.at(-202.4,185.32)
        self.breakpoints.extend([self.bay,self.back,self.at(-235,202),self.length])
        self.widths.extend([3.46,3.12,2.88,2.86])
    def layby(self,t):
        # Three parallel parking bays inside the IB curve. Preserve a
        # full carriageway beside them. Taper the two ends into the kerb.
        a=abs(t-self.bay-8.85)
        return 2.24*max(0.,min(1.,(13.6-a)/4.6))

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

def cone(s,r,j,u):
    x,_,z=r.pt(j,u,0.)
    s.disk('343534',x,.098,z,.244,.051,n=4)
    for a,b,c in [(.113,.214,'b55031'),(.214,.309,'e5dec6'),(.309,.395,'ad442a'),
                  (.395,.482,'fffbea'),(.482,.587,'c3552b')]:
        s.disk(c,x,(a+b)/2,z,.17-.237*a,b-a,.17-.237*b,n=10)

def sections(r):
    # Metered stops without painted strokes across branching intersections.
    return [(r.at(x,z),b)for x,z,b in [
        (-330,3,7.83),(-331,-6,6.05),(-332,-21,4.7),(-344,-59,3.46),(-247,-154,3.46),
        (-126,-156,4.63),(-51,-158,5.48),(-49,-189,4.1),(32,-233,3.94),
        (148,-233,5.48),(267,-233,4.38),(363,-229,5.98),(390,-54,4.39),
        (390,0,6.61),(390,88,3.86),(256,168,4.76),(200,158,5.25),
        (130,158,5.25),(35,177,4.29),(-49,176,4.75),(-149,175,13.08)]]

def road_mesh(S,put,r):
    cuts=sections(r)
    crosses=[r.at(x,z) for x,z in [(-333,-30),(-128,-155),(-49,-169),(148,-233),(351,-233),
                      (390,-56),(390,9),(209,158),(122,158),(-49,176),(-149,175)]]
    slows=[r.at(x,z) for x,z in [(-335,-44),(-195,-155),(88,-233),(390,-121),(287,169),(17,177),(-92,175)]]
    roundels=[r.at(*p) for p in [(-328,23),(-91,-156),(390,-93),(324,170),(-10,177)]]
    arrows=[r.at(*p) for p in [(-349,-72),(-77,-157),(329,-233),(390,-163),(230,158),(-119,175)]]
    # Keep V76 material groups and section boundaries through the south
    # entrance. In tight bends use shorter chords to keep the drains flush.
    n=math.ceil(r.back/1.26)
    ticks=np.r_[np.linspace(0.,r.back,n+1),np.linspace(r.back,r.length,
                 1+math.ceil((r.length-r.back)/.86))[1:]]
    n=len(ticks)-1
    start=0.
    spacing=r.length/round(r.length/6.75)
    for group,i0 in enumerate(range(0,n,138)):
        s=S();last=min(i0+138,n);end=ticks[last]
        for i in range(i0,last):
            t,T=ticks[i:i+2]
            m=(t+T)*.5;w=r.width(t);W=r.width(T)
            # Continuous compaction bands follow each surveyed normal. Keep
            # them in the base ribbon, never darken the raised vector paint.
            bands=(-1.,-.81,-.685,-.565,-.408,-.292,-.187,0.,.187,.292,.408,.565,.685,.81,1.)
            colours=('595a5d',ROAD,'525356',ROAD,'525356',ROAD,ROAD,
                     ROAD,ROAD,'525356',ROAD,'525356',ROAD,'595a5d')
            for a,b,c in zip(bands,bands[1:],colours):
                ribbon(s,r,c,t,T,a*w,b*w,a*W,b*W,BASE)
            pocket=r.layby(m)
            if pocket or r.layby(t) or r.layby(T):
                ribbon(s,r,'626365',t,T,w,w+r.layby(t),W,W+r.layby(T),BASE)
                ribbon(s,r,PORCELAIN,t,T,w-.087,w-.004,W-.087,W-.004,.075)
            gap=min(abs(m-x)-h for x,h in cuts)
            if gap<0:continue
            for sign in (-1,1):
                if sign==1 and -276.3<r.pt(m,0,0)[0]<-245.7 and r.pt(m,0,0)[2]<-150:continue
                a=w+(r.layby(t) if sign==1 else 0.)
                b=W+(r.layby(T) if sign==1 else 0.)
                def hem(col,inner,outer,y,Y=None,e=0.):
                    ribbon(s,r,col,t+e,T-e,sign*(a+inner),sign*(a+outer),sign*(b+inner),sign*(b+outer),y,Y)
                north=137.<r.frame(m)[0]<269. and r.frame(m)[1]<-232.
                if north:
                    hem('7f807e',-.372,-.348,.068)
                    hem('b4b2a6',-.348,-.008,.069,.065,.005)
                else:hem('88877d',-.171,.003,.065)
                # Drop the upstand across the zebra crossing. Keep the
                # bevel at both ends, never a kerb through the crossing.
                # The last stone before a branch or a dropped crossing
                # inclines down to the lip instead of exposing a cut end.
                def rise(station):
                    clearance=min(min(abs(station-c)-1.86 for c in crosses),
                                  min(abs(station-c)-h-.61 for c,h in cuts))
                    return .067+.119*min(1.,max(0.,clearance/1.07))
                y0,y1=rise(t),rise(T)
                if min(y0,y1)<.186:
                    hem('aaa698',.0,.212,.065)
                    if max(y0,y1)>.067:
                        for d in (0.,.212):
                            quad(s,'8b877e',[r.pt(t,sign*(a+d),.058),r.pt(t,sign*(a+d),y0),
                                r.pt(T,sign*(b+d),y1),r.pt(T,sign*(b+d),.058)],1.,True)
                        quad(s,CURB,[r.pt(t,sign*a,y0),r.pt(t,sign*(a+.212),y0),
                             r.pt(T,sign*(b+.212),y1),r.pt(T,sign*b,y1)],1.,True)
                    continue
                hem('696960',0,.213,.101)
                hem('8b877e',0,.006,.057,.169)
                hem('d5d2c4',.006,.029,.169,.186,.009)
                hem(CURB,.029,.207,.186,None,.009)
                hem('797671',.207,.212,.186,.006)
                if not north and (755<m<1100 or 1640<m<1753):
                    hem(PORCELAIN,-.341,-.247,INK)
                # Narrow wet channel between the rolled asphalt lip and the
                # kerb. A second, darker joint follows the granite haunch.
                if not north:
                    hem('474948',-.19,-.162,.069)
                    hem('666865',-.156,-.025,.068,.071,.006)
                hem('827e72',.212,.275,.021,.008)
            if i%16==8 and not pocket and min(abs(m-c) for c in crosses)>2.3:
                gully(s,r,m,(w-.204)*(-1 if i%32==8 else 1))
        if start<=r.bay<end:
            for i in range(4):
                j=r.bay-.04+i*5.93
                mark(s,r,PORCELAIN,j,.102,r.width(j)-.061,r.width(j)+2.13,.076)
        # Flush rectangular inspection covers in the gutter-side wheel
        # track, as in 3753/3756/3799. Exact intervals are illustrative.
        for j in (77,242,389,578,757,824,887,937,1023,1176,1336,1456,1539,1854,2009,2142,2200):
            if not start<=j<end:continue
            v=(r.width(j)-.781)*(-1 if j%2 else 1)
            mark(s,r,'363837',j,.679,v-.296,v+.296,.074)
            mark(s,r,'656760',j,.587,v-.25,v+.25,.077)
            for m in range(-4,5):
                mark(s,r,'464945',j+m*.056,.016,v-.205,v+.205,.079)
            for side in (-1,1):
                mark(s,r,'2f3230',j,.094,v+side*.211-.014,v+side*.211+.014,.082)
        # 3757. Dark cast-iron inlets and a broken granite haunch in
        # the outside gutter. Reuse the local tangent on the full run.
        for u in (150.85,181.06,221.836,244.12):
            drain=r.at(u,-233.14)
            if not start<=drain<end:continue
            v=-r.width(drain)+.188
            mark(s,r,'292f30',drain,.796,v-.187,v+.201,.082)
            for k in range(13):
                mark(s,r,'646561',drain+(k-6)*.06,.032,v-.164,v+.17,.085)
            for k in (-1,0,1):
                mark(s,r,'646561',drain,.769,v+k*.17-.012,v+k*.17+.012,.088)
            for sign in (-1,1):
                mark(s,r,'a3987c',drain+.546*sign,.36,v-.139,v+.142,.071)
                mark(s,r,'b2ab90',drain+.987*sign,.518,v-.118,v+.144,.071)
        for i in range(math.ceil(start/spacing-.5),math.ceil(end/spacing-.5)):
            j=(i+.5)*spacing
            if any(abs(j-x)<h+1.64 for x,h in cuts):continue
            if any(abs(j-x)<3.73 for x in crosses) or any(abs(j-x)<1.8 for x in slows):continue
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
    return dict(closed=True,returnMetres=round(r.length-r.back,2),bays=3,metres=round(r.length,2),crossings=len(crosses),speedTables=len(slows),roundels=2*len(roundels))

def standards(road):
    # Surveyed white standards and narrow hanging banners, grouped by
    # frontage. Run through final planting/door checks with existing lamps.
    for side,stations in [(-1,(62,261,343,565,711,1150,1248,1469,1542,1846,1937,2022,2128,2184)),
                          (1,(106,243,394,593,803,839,1016,1265,1413,1472,1574,1839,1967,2154,2209))]:
        for t in stations:
            X,y,Z=road.pt(t,side*(road.width(t)+.96),.0)
            dx,dz=road.frame(t)[2:]
            key='fwWhiteLamp' if 790<t<1072 or 1200<t<1450 else 'fw69TrackLamp'
            yield key,[round(X,3),0,round(Z,3),.984,round(math.atan2(side*dx,side*dz),3)]


def install(S,put,flat,data):
    road=Drive()
    lights=list(standards(road))
    for key,row in lights:flat[key].append(row)
    summary=road_mesh(S,put,road)
    # Keep the legacy counters for the retired procedural placements.
    summary.update(relocated=0,lamps=0,vergeLights=len(lights))
    data['ring49']=summary


def clear_lane(mask,x,z,return_only=False):
    # Only the dry inside of each road section. The two verges retain
    # existing objects and the timber creek crossing keeps its own steps.
    r=Drive()
    a=x.ravel();b=z.ravel()
    # Match the original erosion away from the revised west return.
    # A wider pass elsewhere would remove 515 historic verge cells.
    stride,inset=(2,.115) if return_only else (3,.47)
    for j in range(0,len(r.span),stride):
        # Also clear three small leftover footprints on the west approach.
        if return_only and 182.<r.span[j]<r.bay-6.:continue
        X,Z=r.pts[j];radius=r.width(r.span[j])-inset
        if r.layby(r.span[j]):
            k=r.layby(r.span[j])*.5
            X,Z=r.pt(r.span[j],k,0.)[::2]
            radius+=k
        i,k=np.searchsorted(a,[X-radius,X+radius])
        m,n=np.searchsorted(b,[Z-radius,Z+radius])
        mask[m:n,i:k][(x[:,i:k]-X)**2+(z[m:n]-Z)**2<radius**2]=1

    # Use the same roots as the visual pass. These solids lie outside
    # the carriageway. Do not erase the slender pole bases at a junction.
    from verges50 import REPLANTED
    for _,(cx,_,cz,*_) in standards(r):
        mask[(x-cx)**2+(z-cz)**2<.65**2]=0
    for points in REPLANTED.values():
        for cx,cz in points:
            mask[(x-cx)**2+(z-cz)**2<.827**2]=0


def footprints(lawn,street,uv):
    r=Drive()
    cuts=sections(r)
    surfaces=[]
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
        surfaces.append((band(-.145,-.145),band(-.035,-.035)))
    # A verge on the next segment must never erase a previous road end.
    for lane,margin in surfaces:
        street.polygon(lane,255)
        lawn.polygon(margin,0)
    # Newly exposed west plazas. Preserve lake edges, individual tree
    # wells and planted islands, remove the camera shadows from the mask.
    for area in [[(-155,-24.35),(-110,-24.35),(-104,71.93),(-153,71.93)],
                 [(-326,-26.7),(-269,-26.7),(-264,9.0),(-291,7.),(-326,13.)],
                 [(-340,-63),(-246,-63),(-246,-50),(-337,-50)]]:
        for brush in (lawn,street):brush.polygon([uv(*p)for p in area],0)


def finish_margins(lawn,street,uv,r,trees):
    """Trace outer grass and inner paving separately in road coordinates.

    Work after all building polygons, using the final stable tree centres.
    Keep junctions, crossings, endpoints and other bank vegetation intact.
    """
    cuts=sections(r)
    def strip(start,end,side,near,far,green):
        steps=math.ceil((end-start)/.28)
        def pair(t):
            return [uv(*r.pt(t,side*(r.width(t)+d),0.)[::2]) for d in (near,far)]
        prev=pair(start)
        for j in range(steps):
            t=start+(j+1)*(end-start)/steps
            curr=pair(t)
            if all(abs(t-v)>w+.62 for v,w in cuts):
                poly=prev+curr[::-1]
                lawn.polygon(poly,255 if green else 0)
                street.polygon(poly,0)
            prev=curr
    # R14B and R16B: isolated wedges on the planted, outer bank.
    strip(635,654,-1,.24,4.19,True)
    strip(708,754,-1,.24,4.44,True)
    # R23 and R31: trace the curving inner footpath before restoring
    # the actual tree wells. Do not continue past the turns or over a spur.
    for start,end,width in ((1070,1091,2.54),(1103,1137,3.02),(1492,1537,2.55)):
        strip(start,end,1,.215,width,False)
        strip(start,end,1,width,4.29,True)
    # Sweep the SW woodland margins after building plots and masks.
    strip(r.back,r.length,-1,.25,6.92,True)
    strip(r.back,r.length,1,.25,3.33,True)
    strip(0,21,-1,.25,3.75,True)
    strip(0,21,1,.25,3.33,True)
    # Dark wooded strip outside the bend up to the existing hedge.
    # The creek, observatory bank and the crossing remain separate.
    for pen,val in [(lawn,255),(street,0)]:
        pen.polygon([uv(x,z)for x,z in [(-291.,210.),(-216.,207.),(-196.,194.),
                    (-190.,199.),(-203.,218.),(-281.,224.),(-298.,216.)]],val)
    for key,items in trees.items():
        if not key.startswith('canopy'):continue
        for x,_,z,*_ in items:
            if x<315:continue
            t=r.at(x,z)
            if not (1070<t<1137 or 1492<t<1537):continue
            X,Z,dx,dz=r.frame(t)
            d=(z-Z)*dx-(x-X)*dz-r.width(t)
            if not .83<d<3.93:continue
            ring=[uv(x+u*dx-v*dz,z+u*dz+v*dx) for u,v in
                  ((-.66,-.61),(.66,-.61),(.66,.61),(-.66,.61))]
            lawn.polygon(ring,255)
            street.polygon(ring,0)
