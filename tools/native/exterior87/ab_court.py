"""Local AB registration from the two axial and one diagonal flights.

The east entrance, stair, inset ramp, letters and inscribed plinth form
one assembly. The small reveal belongs to a different, isolated island.
Keep the published source meshes and shared door records immutable.
"""
import numpy as np

# World z increases towards IB. Joint estimate, not survey coordinates.
ENTRY=-12.49
DOUBLE=39.018
SHIFT=ENTRY+20.90023
ISLAND_SHIFT=DOUBLE-34.9
LIGHTS=1
EXTRA=LIGHTS*1.201
START=-17.31+SHIFT
SIDE=-8.805+SHIFT+EXTRA
NORTH=ENTRY-12.095-EXTRA
TREAD=-26.55+SHIFT
RAMP=-31.79+SHIFT
EDGE=-59.16
DOOR='door:academic-building-east-fnyrvj'
TRIMS=('fw63East','fw81074','fw63Drain','fw82065','fw63South')
# F868/880/890. From the dry deck to the east cheek of the projecting
# limestone frame, with the south glass recessed behind the jamb.
SETBACK=2.578


def glass_shift(z):
    # Blend from the first untouched mullion. Preserve the depth of
    # the seals at the corner and the registration of the spider clamps.
    return SETBACK*np.clip((z-51.11)/(70.905-51.11),0.,1.)


def profiles(path):
    """Use the same original authored door fittings and material IDs."""
    from bloom import Sculpture
    from court47 import lobby,spiders,pools,wall,south,PAD_N,PAD_S
    out={}
    def store(name,s,x,z):
        p,c,t=s.shade()
        if name=='fw47Clamps':
            p[:,2]-=glass_shift(p[:,2])
        assert len(p)<65536 and t.max()<len(p) and np.isfinite(p).all()
        out[name+'p']=(p-[x,0,z]).astype('<f4')
        out[name+'c']=np.round(255*np.c_[c,np.ones(len(c))]).astype('u1')
        out[name+'t']=t.astype('<u2')
    s=Sculpture()
    south(s,SETBACK)
    store('fw47South',s,-76.,72.)
    s=Sculpture()
    lobby(s,ENTRY,DOUBLE,LIGHTS)
    store('fw47Lobby',s,-67.,0.)
    s=Sculpture()
    spiders(s,ENTRY,DOUBLE,LIGHTS)
    store('fw47Clamps',s,-72.,8.)
    s,w=Sculpture(),Sculpture()
    pools(s,w,False,START,SIDE,PAD_N+ISLAND_SHIFT,PAD_S+ISLAND_SHIFT)
    store('fw47Sill',s,-66.,30.)
    store('fwMirror',w,-66.,30.)
    out['returnX']=wall(DOUBLE)-wall(34.9)
    np.savez(path,**out)


def retarget(name,p,t,dx):
    if name=='fw82065':
        p[p[:,1]>18.,2]-=SETBACK
    elif name=='fw63South':
        # Safety markings on the glass. Leave the scooter stand outside.
        p[p[:,0]>0.,2]-=SETBACK
    elif name=='fw63East':
        # The five long underside strips have a different end station
        # from the low coping on the water side of the letters.
        x,y,z=p.T
        u=np.where(y>3.,np.sign(z+.09),np.where(z>9.,1.,0.))
        p[:,2]+=SHIFT+u*EXTRA
    elif name=='fw81074':
        # Single batch for ten stone risers and two small outer shoes.
        # Trim the shoes in depth to the shallower folded return.
        p[:,2]+=ISLAND_SHIFT
        x=p[:,0]-70.178
        side=x< -70.
        p[side,0]+=dx-.988*np.clip((x[side]+73.15)/1.761,0.,1.)
        assert np.any(side) and np.any(~side)
    else:
        assert name=='fw63Drain'
        # The first two gratings now lie on the new dry stair/ramp.
        section=p[t,2].max(1)+29.
        t=t[section>=START]
    return p,t


def register(data):
    from court47 import wall
    door=next(d for d in data['doors'] if d['id']==DOOR)
    assert abs(door['sill']['north']-20.90023)<.001 and not door['slots']
    u,v,e,b=data['anchor']
    k=data['meterScale']
    y=v+(ENTRY-b)*k
    old=door['sill']['y']
    for key in ('sill','worldSill','outside','trigger'):
        door[key].update(y=y,north=-ENTRY)
    door['localAnchor'][2]=ENTRY
    for key,index in (('center',1),('min',2),('max',2)):
        door['model'][key][index]+=y-old
    # Retain links, inside coordinates and retired alias identity.
    for key in (DOOR,'door:academic-building-south-fnznwk'):
        target=data['targets'][key]
        assert abs(target['y']-old)<.01
        target['y']=y
    data['targets']['path:ab-letter']['y']=round(y)
    for box in data['scenes']['campus']['boxes']['638c89']:
        if abs(box[0]+71.8)<.01 and abs(box[2]+20.9)<.01:box[2]=ENTRY
    data['court47'].update(portalZ=[ENTRY,DOUBLE],span=[START,78.16],
                           side=SIDE,pad=[26.46+ISLAND_SHIFT,38.28+ISLAND_SHIFT])
    table=data['iris']['campus']
    for name in ('fwLetters','fw47Gate','fw67Academic','fw81070','fw81071','fw82061','fw82062'):
        (row,)=table[name]
        row[2]=round(row[2]+SHIFT,4)
    row,=[a for a in table['v38Hedge'] if abs(a[0]+62.55)<.001 and abs(a[2]+28.22)<.001]
    row[2]=round(row[2]+SHIFT,4)
    for name in ('fw63Island','fw82064'):
        (row,)=table[name]
        row[0]+=wall(DOUBLE)-wall(34.9)-(.988 if name=='fw82064' else 0.)
        row[2]+=ISLAND_SHIFT
    for j in range(3):
        stones=table['fw47Stone'+str(j)]
        stones[:]=[a for a in stones if a[2]>START]
    data['flightSurvey']['academic']={'portal':DOOR,'eastZ':ENTRY,'islandZ':DOUBLE,
                                      'frames':[797,816,840,867,880,928,958,985,986,1016,1046]}


def surface(heights):
    for i in range(-316,-275):
        for j in range(275,293):
            heights[8192*i+j]=640
    for i in range(-297,-212):
        x=i*.25
        for j in range(-134,6):
            z=j*.25
            level=.047
            if x<=EDGE and NORTH<=z<=SIDE:
                level=.64
            if EDGE<x<=EDGE+5.6 and RAMP<=z<START:
                if z<TREAD:
                    level=.64-.60*(x-EDGE)/5.6
                else:
                    level=max(.042,.64-.15*(1+int((x-EDGE)/1.4)))
            heights[8192*i+j]=round(level*1000)


def clearance(grid,xx,zz):
    # Just the original entrance patch. Do not open the flanks inside
    # the bow, the planter, the water walk, or the hardware on the ramp.
    # Standing room in the new south reveal only, with the existing
    # inactive portal still mapped to the active east door in the journal.
    grid[np.ix_((zz>71.89-SETBACK)&(zz<72.87),(xx> -78.816)&(xx< -69.68))]=1
    rows=np.flatnonzero((zz> -33.49)&(zz<SIDE+.56))
    cols=np.flatnonzero((xx> -76.5)&(xx< -53.16))
    x,z=xx[cols][None,:],zz[rows][:,None]
    walk=grid[np.ix_(rows,cols)].copy()
    walk[(x> -71.89)&(z<NORTH-.22)]=1
    walk[(x<=-72.88)&(z>NORTH-.22)]=0
    inner=(z>=NORTH-.22)
    walk[inner&(x<=EDGE+.31)]=0
    # No side entry through a 64 cm vertical riser. Keep a dry
    # northern margin to reach the ramp from the plaza.
    apron=(z>NORTH+.37)&(z<SIDE-.45)&(x> -71.62)&(x<=EDGE+.31)
    walk[apron]=1
    walk[(z>START-.31)&(x> -64.32)&(x<EDGE+.4)]=0
    walk[(x>EDGE-.35)&(x<EDGE+.41)&(z<RAMP+.35)&(z>NORTH-.28)]=0
    walk[(x>-72.03)&(x<EDGE-.39)&(abs(z-NORTH)<.36)]=0
    walk[(abs(z-ENTRY)<1.41)&(x>=-72.33)&(x< -53.2)]=1
    for a,b,w,h in ((-64.22,-14.51,.89,3.12),(-65.25,-27.95,.96,1.48),
                    (-62.03,-28.63,.603,1.38),(-62.55,-28.22,.556,1.28)):
        walk[(abs(x-a)<w)&(abs(z-b-SHIFT)<h)]=0
    for a in (ENTRY-11.78-EXTRA,ENTRY+11.78+EXTRA):
        walk[(x>=-73.87)&(x< -67.58)&(abs(z-a)<.696)]=0
    for a in (-26.71,-31.64):
        walk[(x>EDGE-.54)&(x<EDGE+5.81)&(abs(z-a-SHIFT)<.309)]=0
    grid[np.ix_(rows,cols)]=walk
