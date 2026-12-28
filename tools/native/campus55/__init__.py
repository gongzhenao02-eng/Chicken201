"""The CCT passage, folded granite, residence walk and club fair."""
from .form import make
import numpy as np

# The residence bridge walk cuts through the western verge of the AB drive.
# Use the same edges when drawing the path and the adjoining pitch grounds.
B13_WALK_Z = (-119.31, -114.65)

def all_zones():
    from . import passage,residence,fair,places,court
    return passage.zones+court.garden+residence.zones+fair.zones+places.zones

def install(S,put,flat,data):
    from . import fair
    make(S,put,all_zones())
    fair.distance(S,put)
    # Remove only the intervening trees, their blanching, support and
    # grass instances. Keep the framing trees along both courtyards.
    for i,slot in enumerate((0,1,3,5,6,7)):
        flat['fwScoot'+str(i%4)].append([79.86+slot,.039,-42.219,.95,.063*(i%3-1)])
    roots=[]
    for k,rows in flat.items():
        if not k.startswith(('v38','v40','v41','canopy','fw43Root','fwFineTree','fwLime','grass','ginkgo','fwBorder')):continue
        def keep(x,y,z,*_):
            if -199<x<-196 and -122<z<-119:return False
            if -222<x<-207 and -124<z<-107:return False
            if -253<x<-147 and -119.55<z<-114.64:return False
            if -191<x<-180 and -114.9<z<-108:return False
            if -33.66<x<-16.4 and -50<z<-17.4:return False
            if 56.61<x<63.39 and -49<z<-35:return False
            if 103<x<119.5 and -45<z<-35:return False
            if -288.4<x<-274.5 and -76.5<z<-65.4:return False
            return True
        if k.startswith('fw43Root'):
            roots.extend((k,r)for r in rows if not keep(*r))
        rows[:]=[r for r in rows if keep(*r)]
    # Reuse the displaced ground covers on nearby unplanted tree wells.
    used={(r[0],r[2]) for k,g in flat.items() if k.startswith('fw43Root') for r in g}
    trees=[r for i in range(7)for r in flat['canopy'+str(i)] if (r[0],r[2])not in used]
    for k,(x,y,z,scale,rot) in roots:
        nearest=min(trees,key=lambda p:(p[0]-x)**2+(p[2]-z)**2)
        trees.remove(nearest)
        flat[k].append([nearest[0],nearest[1],nearest[2],min(scale,nearest[3]),rot])
    data['vegetation38']['crownCounts']=[len(flat['canopy'+str(i)])for i in range(7)]
    data['commons55']=fair.metadata(data)

def surfaces(lawn,street,uv):
    def rect(x,z,u,v,g=0):
        lawn.rectangle([uv(x,z),uv(u,v)],g)
        street.rectangle([uv(x,z),uv(u,v)],0)
    rect(56.83,-50.21,63.17,-35.45)
    rect(101.4,-45.21,108.38,-37.48,255)
    rect(108.38,-44.23,121.08,-35.24)
    rect(118.88,-46.07,130.5,-10.09)
    rect(-278,-126,-149,-108.33,255)
    north,south=B13_WALK_Z
    rect(-265,north,-155,south)
    # B13, east link. Continue the same paving through the tree shadows
    # to the north-south drive. Keep its irregular asphalt edge intact.
    lawn.rectangle([uv(-155,north),uv(-127,south)],0)
    rect(-221.6,-123.71,-206.21,-109.32)
    rect(-217.42,-111.04,-207.55,-85.69)
    rect(-196,-115.6,-178,-108.16)
    rect(-174.2,-115.43,-161.89,-108.49)
    rect(-263.52,-115.59,-253.02,-107.42)
    rect(-232.6,-116.61,-229.6,-106.66)
    rect(-288.94,-78.25,-274.41,-62.45)
    # North, central and south greens share a straight edge. The narrow
    # crosswalks at -13.3 and +26.5 are visible between them in 027/4952.
    rect(-49.74,-53.7,13.42,66.1)
    rect(-36.29,-52.03,12.62,-15.36,255)
    rect(-36.29,-11.14,29.25,24.36,255)
    rect(-36.29,28.52,12.62,64.38,255)

def footprints():
    from . import fair,places,passage
    return [(118.25,-46.61,.65,.28),(114.15,-36.96,5.24,.41),(114.15,-42.59,5.24,.41),
            (passage.POOL_X,passage.POOL_Z,2.36,passage.HALF+.024),(119.8,passage.SIDE_Z,.33,1.17),
            (-220.26,-120.67,1.15,.54),(-205,-121.86,1.99,.64),
            (-186,-110.1,4.22,1.29),(-166.78,-109.67,2.43,.71),
            (-284.98,-63.69,1.61,.28),(-279.37,-63.69,1.69,.28),
            *fair.solids(),*places.solids]

def obstacles(mask,x,z):
    # Release the old counter, stool and side door footprints before
    # eroding the planted bed, scooter rails and relocated jambs.
    for v in (-36.96,-42.59):mask[(abs(x-110.9)<6.031)&(abs(z-v)<1.201)]=1
    mask[(x>90.87)&(x<102.12)&(z>-39.27)&(z<-36.64)]=1
    mask[(x>120.18)&(x<122)&(z>-26)&(z<-21.8)]=1
    mask[(abs(x-60)<3.17)&(z>-51)&(z<-36.68)]=1
    mask[(abs(x-69.6)<2.81)&(z>-12.08)&(z<-3.71)]=1
    # The new rack is on the planting side of the circulation aisle.
    # Its posts and supports are stamped with the other walkway features.
    # Ground-level passage is open under the two raised links.
    for u,v in [(-175.42,-117),(-249.87,-117)]:
        mask[(abs(x-u)<4.4)&(abs(z-v)<2.34)]=1
    for u,v,w,h in footprints():
        rows=np.flatnonzero(abs(z.ravel()-v)<h+.79)
        cols=np.flatnonzero(abs(x.ravel()-u)<w+.79)
        dx=np.maximum(0,abs(x.ravel()[cols]-u)-w)
        dz=np.maximum(0,abs(z.ravel()[rows]-v)-h)
        mask[np.ix_(rows,cols)]&=(dz[:,None]**2+dx**2>=.79**2).astype(mask.dtype)
