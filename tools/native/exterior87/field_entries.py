"""Web approach footprints, in east/south campus metres."""
# 3814–16, 3821–23. D's dark service core ends at the two white doors.
# The court-side and track-side rows continue under the four-storey wing.
D_EAST_POSTS=((236.385,-206.587),(236.385,-201.842),
              (243.183,-206.587),(243.183,-201.842),
              (248.061,-206.587),(248.061,-201.842),
              (238.784,-197.231),(238.784,-190.004),
              (243.183,-190.004),(248.061,-190.004),
              (248.061,-197.231),(243.183,-197.231))
D_EAST_WALK=((234.6,235.9,-205.9,-198.4),(235.73,249.89,-207.28,-196.48),(238.003,248.911,-196.739,-188.934))

# 4978–83 and 4988 at 0 s. The landing turns between the second and
# third columns. The six risers wrap around the exposed corner.
IB_EAST=-134.4
IB_WEST=-155.502
IB_RUN=.45
IB_RISE=.106
IB_COUNT=6
IB_TOE=IB_EAST+IB_RUN*IB_COUNT


def approaches(grid,anchor,scale):
    import numpy as np
    u,v,e,b=anchor

    def patch(l,r,n,s):
        i,j=round(u+(l-e)*scale),round(v+(n-b)*scale)
        area=grid[j:round(v+(s-b)*scale)+1,i:round(u+(r-e)*scale)+1]
        z,x=np.ogrid[:area.shape[0],:area.shape[1]]
        return area,e+(x+i-u)/scale,b+(z+j-v)/scale

    # Follow the actual slab boundaries. Stop at the fence and the hedge.
    area,x,z=patch(234.6,250,-207.5,-188.8)
    for l,r,n,s in D_EAST_WALK:
        area[(x>l)&(x<r)&(z>n)&(z<s)]=1
    for a,c in D_EAST_POSTS:
        area[(x-a)**2+(z-c)**2<.525**2]=0

    # Clear the old stair cheek and bin. Retain the paired handrail lanes,
    # round columns, cordon and tree wells outside this tread footprint.
    area,x,z=patch(-144.2,IB_TOE,150.1,159)
    area[(x>-143.45)&(x<=IB_TOE)&(z>150.32)&(z<=157.48)]=1
    # One row of the old return survived behind the rail end. Keep
    # the actual rail from z=153.77, with a link across its top.
    area[(x>=-144.1)&(x<=-143.3)&(z>=151.64)&(z<=153.48)]=1
    area[(abs(x+142.32)<.92)&(abs(z-157.91)<.92)]=1
    for a in (-140.63,-137.1):
        area[(x-a)**2+(z-150.309)**2<.54**2]=0
    area[(abs(x+137.93)<1.54)&(abs(z-153.45)<.694)]=0
