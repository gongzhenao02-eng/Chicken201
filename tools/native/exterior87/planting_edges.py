"""Bound the turf at the observatory and along the final, placed walks."""
from math import acos, cos, sin, sqrt

import numpy as np
from PIL import Image

# IMG_5135_1. Fit the outer coping to the 13.72 m observatory walk and
# the north return to the south edge of the 2.10 m walk at z=155.
# These are model coordinates, not measured kerb dimensions.
X, Z, R = -237., 170.8, 14.04
WEST, NORTH, END = -228.76, 156.4, -207.6
# Hall B south colonnade (plan 15AB, colleges69.OPEN and trackgarden69).
# Continue its stone floor to the transverse walk, stopping at the exact
# west edge of the sloped soil mesh. The planted tree island stays west.
HALL_B = (250.354,-110.152,262.58,-101.55)


def beds():
    from mesh83 import Frame, face, tint
    f = Frame((0, 0))
    # Short straight return and the low kerb facing the forecourt.
    foot = Z-sqrt(R*R-(WEST-X)**2)
    f.box(WEST, 0, (foot+NORTH)/2, .18, .099, foot-NORTH, '777670', 'aaa89e')
    for i in range(18):
        step = (END-WEST)/18
        f.box(WEST+step*(i+.5), 0, NORTH, step-.008, .097, .166,
              '7c7b75', tint('a9a79f', 1+.022*cos(i*2.51)))
    # A continuous curved face and a lighter segmented cap. Keep it low
    # and traversable. Neither the ring walk nor the drain is covered.
    start = -acos((WEST-X)/R)
    def point(a, radius, h):
        return (X+radius*cos(a), h, Z+radius*sin(a))
    for i in range(24):
        a, b = start*(1-i/24), start*(1-(i+1)/24)
        for r, s, h, k, c in ((R-.14,R-.14,0.,.152,'83817a'),
                              (R-.14,R+.14,.152,.152,'a8a79e'),
                              (R+.14,R+.14,.152,0.,'7e7c77')):
            face([point(a,r,h),point(b,r,h),point(b,s,k),point(a,s,k)],
                 tint(c, 1+.031*cos(i*2.6)), 'M')
    for a, direction in ((start,-1),(0,1)):
        face([point(a,r,h) for r,h in
              ((R-.14,0.),(R+.14,0.),(R+.14,.152),(R-.14,.152))][::direction],
             '83817a','M')
    # Isolated whitewashed tree north of the crossing. The roots should
    # sit in a well, not sprout through a slab or cover the path.
    tree = Frame((-226.601,153.692))
    tree.rect(0,0,1.067,1.067,.028,'594937')
    for side in (-1,1):
        tree.box(0,0,side*.565,1.219,.068,.089,'87857c','b4b1a5')
        tree.box(side*.565,0,0,.089,.068,1.039,'87857c','b4b1a5')


def walks(rules):
    # fwPath meshes are three metres along local X before uniform scale.
    # Some historical survey lines were replaced by planted beds. Use
    # deployed slabs and active exterior sills, never the old centre lines.
    for key, rows in rules['iris']['campus'].items():
        if key.startswith('fwPath') and key[6:].isdigit():
            for x, _, z, scale, yaw in rows:
                yield x,z,cos(yaw),-sin(yaw),1.5*scale,int(key[6:])*scale/200
    for door in rules['doors']:
        if door['active']:
            x, _, z = door['localAnchor']
            nx, nz = door['normal']
            yield x+2.2*nx,z+2.2*nz,nx,nz,2.2,1.04


def clear_meadow(rules):
    # Ground-level tufts can poke through the north approach even when
    # the baked lawn is correct. Retain raised shrubs in the VCT beds.
    ax,az,nx,nz,length,width = np.array(list(walks(rules))).T
    def outside(row, radius=.16, reach=0.):
        x,y,z,k,yaw = row
        u,v = x-ax,z-az
        margin = radius*k
        # The azalea is a long border, not a single circular plant.
        # Include both ends in the test for the residence crossing.
        for offset in ((-reach,0.,reach) if reach else (0.,)):
            a,b = u+offset*k*cos(yaw),v-offset*k*sin(yaw)
            if y<.09 and np.any((abs(a*nx+b*nz)<length+margin) &
                                (abs(b*nx-a*nz)<width+margin)):
                return False
        return True
    for key,rows in rules['iris']['campus'].items():
        if key.startswith('v41Meadow57'):
            rows[:] = [row for row in rows if outside(row)]
        elif key=='fwSedge':
            rows[:] = [row for row in rows if outside(row,.58)]
        elif key=='v40Azalea':
            rows[:] = [row for row in rows if outside(row,.48,1.04)]
            rules['vegetation38']['finishPass']['azaleaBorders'] = len(rows)
        elif key=='grass':
            left,top,right,bottom = HALL_B
            rows[:] = [r for r in rows if not (left<r[0]<right and top<r[2]<bottom)]


def track_grade():
    """Sample the actual sloping beds, respecting openings carved for bikes."""
    from survey import mesh
    triangles = []
    for key in ('fw69TrackSoil0','fw69TrackSoil1'):
        vertices,_,ids = mesh(key)
        triangles.append(vertices[ids])
    tri = np.vstack(triangles)
    a,b,c = tri.transpose(1,0,2)
    bx,by,bz = (b-a).T
    cx,cy,cz = (c-a).T
    det = bx*cz-bz*cx
    def height(x,z):
        dx,dz = x-a[:,0],z-a[:,2]
        u,v = (dx*cz-dz*cx)/det,(dz*bx-dx*bz)/det
        i = np.flatnonzero((u>=0)&(v>=0)&(u+v<=1))
        if not len(i):
            return .022
        j = i[0]
        return round(float(a[j,1]+by[j]*u[j]+cy[j]*v[j]),4)
    return height


def lawn_mask(grass, rules):
    lawn = np.array(grass)
    x = (np.arange(grass.width)+.5-1024)/2.5
    z = (np.arange(grass.height)+.5-768)/2.5
    def window(left,top,right,bottom):
        i,j = x.searchsorted([left,right])
        k,l = z.searchsorted([top,bottom])
        return x[None,i:j],z[k:l,None],lawn[k:l,i:j]
    _,_,porch = window(*HALL_B)
    porch[:] = 0
    # CCTE west bridge apron. End the grass at the existing trench
    # behind the clipped hedge, before the fw82052 paving starts.
    _,_,bridge = window(117.6,-10.,121.8,-5.2)
    bridge[:] = 0
    # Match the mask to the coping instead of projecting ragged fragments
    # of the old aerial trace onto the stone walk at the edge of the ring.
    u,v,mask = window(-229.8,151.6,END,171.2)
    r = np.hypot(u-X,v-Z)
    d = np.minimum(np.minimum(u-WEST,v-NORTH),r-R)
    edge = r>11.47
    mask[edge] = np.clip(.5+d[edge]/.4,0.,1.)*255
    for a,b,nx,nz,length,width in walks(rules):
        # The two dome sills are on a raised lawn, with a dedicated surface.
        if (a-X)**2+(b-Z)**2<11.47**2:
            continue
        reach = length+width+.2
        u,v,mask = window(a-reach,b-reach,a+reach,b+reach)
        along = (u-a)*nx+(v-b)*nz
        across = (v-b)*nx-(u-a)*nz
        mask[(abs(along)<length+.14)&(abs(across)<width+.14)] = 0
    return Image.fromarray(lawn)
