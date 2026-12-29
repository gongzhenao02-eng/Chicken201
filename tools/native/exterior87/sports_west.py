"""West end of the Sports Complex, in the Web exterior and walking grid.

The end interfered with the apartments in F623/640/657. The opposite
side of the roof is visible in F1294/1344/1383/1410. Measure it relative
to the apartment corner. Keep the road, the north/south depth, the tall
hall joint and every bay east of the short service frontage in place.
"""
import numpy as np

TAKE=4.80
OLD=224.602
SILL=OLD+TAKE
DOOR='door:sports-complex-west-ril4bo'
Z=-21.064
HARDWARE={
    'fw48Bay12':(295.471,-17.041),
    'fw81023':(228.104,-9.883),'fw81024':(223.233,-23.197),
    'fw81025':(224.444,-41.91),'fw82027':(232.76,-19.184),
    'fw82028':(223.882,-32.057)
}


def offset(x):
    # Keep the entire end wall, columns, glazing and brackets rigid.
    # The south curtain wall takes up the difference. At the north
    # entrance the generator instead removes complete lights, leaving
    # the existing double stair and both side frames fixed in plan.
    t=(247.08-x)/(247.08-227.4)
    if isinstance(x,np.ndarray):
        return TAKE*np.clip(t,0.,1.)
    return TAKE*min(1.,max(0.,t))


def trim(name,x,t):
    if name=='fw48Bay12':
        # The two other doors in this group stay where they were.
        # Draw the paved walk out from its kerb towards the new jamb.
        west=x<250.
        assert np.all(west[t].min(1)==west[t].max(1))
        x[west]+=TAKE*np.clip((x[west]-216.632)/(222.26-216.632),0.,1.)
    else:
        x+=offset(x)


def register(data):
    door=next(d for d in data['doors'] if d['id']==DOOR)
    assert abs(door['sill']['east']-OLD)<.001 and abs(door['sill']['north']+Z)<.001
    assert not door['slots'] and door['arrivalAxis']['x']==OLD
    for key in ('worldSill','sill','trigger','outside'):
        q=door[key]
        q['x']+=TAKE*data['meterScale']
        q['east']+=TAKE
    door['localAnchor'][0]+=TAKE
    door['arrivalAxis']['x']=SILL
    data['targets'][DOOR]['x']=door['outside']['x']
    threshold,=[p for p in data['scenes']['campus']['boxes']['638c89']
                if abs(p[0]-OLD+.52)<.005 and abs(p[2]-Z)<.005]
    threshold[0]+=TAKE
    for k,origin in HARDWARE.items():
        instance,=data['iris']['campus'][k]
        assert np.allclose(instance,(origin[0],0.,origin[1],1.,0.),atol=.0005,rtol=0.),k


def clearance(grid,xx,zz):
    # Continue only the existing west door approach through the strip
    # formerly covered by the hall. Keep the planted banks out of bounds.
    i=(xx>223.54)&(xx<SILL-.61)
    j=(zz> -23.508+.238)&(zz< -19.031-.177)
    grid[np.ix_(j,i)]=1
