"""Shared, static V84 loop surface. World units in metres; +d faces campus.

The footpath centre, gates, signs, stops, entrance drives and collision grid are
survey inputs. Only the hardscape inside the V83 corridor is regenerated.
Every seam, ramp and camber belongs to the same periodic section profile.
"""
import random
import numpy as np
from scipy.ndimage import gaussian_filter1d

from lanes83 import L, curve, ped, garden, uv, STONE
from mesh83 import basis, counts, face, point
import streets83 as old

# These are the existing curbside walks and the five paths leading off the deck.
APRON = ((21,55), (135,192), (382,510), (872,883.8), (994,1007), (1074,1156),
         (1366,1452), (1686,1799), (1998,2074))
DECK = (11,49,77,105,135)
RAMP = 1.55
CROWN = .121
ASPHALT = .063
LEFT = -3.12
CROSS_HALF = 1.46
CROSS_DROP = 1.65
WARM = ('948878','978c7b','928572','908372','938673','968b7b')
COOL = ('95918a','98958e','949189','939189','908f89','96948d')
# Parking spaces and their curb cuts run alongside the sidewalk, not across it.
PARKING = ((468,9.16), (531,7.87), (2021,9.16))
# The spur at x=-247.1 in waters64.parking runs through the outside lip.
# Evaluate it on the current sections to preserve seeded furniture elsewhere.
NORTH_ENTRY = 434.1
NORTH_HALF = 3.48


# South screen. F325, 353 and 383 put the western zebra at x=125.1
# and the eastern one at x=206.3. Retain the original path sampling
# and random stream used for the street furniture outside this segment.
CROSSINGS=tuple({1690:1691.87,1767:1773.11}.get(t,t) for t in old.crossings)
# 校园环路 00:53–01:02. The second leg uses the existing lowered kerbs
# of the service junction at station 637. Do not resample the entire loop
# (including distant grates and planted beds) for paint inside this apron.
FIELD_WEST, FIELD_NORTH = 621., 637.


def left_edge(t):
    # The west verge meets a broad flush turning area at the gate. Ease
    # back onto the original section before the speed table at station 1780.
    return LEFT-np.interp(t,[1681.,1684.,1688.8,1693.5,1696.,1704.,1714.,
                                 1748.,1760.,1767.,1775.,1777.3,1779.4],
                            [0.,.372,2.654,2.674,2.324,1.722,1.613,
                             1.628,1.784,2.441,2.651,.782,0.],left=0.,right=0.)


def _spans(school):
    spans=list(old.junctions)+[(t,CROSS_DROP) for t in CROSSINGS]
    if not school:
        spans+=list(PARKING)+[(t,1.02) for t in DECK]
    return spans


def _knots():
    # Include all ramp and stripe ends in the tessellation. Straights need
    # one slab per bay. Tight bends get additional rings to avoid faceting.
    points={0.,float(L),*(float(x) for a,b in APRON for x in (a,b))}
    for t,d in _spans(False):
        points.update([t-d-RAMP,t-d,t+d,t+d+RAMP])
    for t in CROSSINGS:
        points.update([t-CROSS_HALF,t,t+CROSS_HALF])
    p=sorted(points)
    base=np.asarray(p)
    # Longitudinal spacing controls joint cadence. Compute curvature on a
    # fine lattice so that a sharp bend inside a long run is not missed.
    probe=np.linspace(0,L,round(L*5)+1)
    v=curve(probe,1)
    a=curve(probe,2)
    k=np.abs(v[:,0]*a[:,1]-v[:,1]*a[:,0])/np.linalg.norm(v,axis=1)**3
    density=np.maximum(1/1.21,k/.065)
    station=np.r_[0,np.cumsum((density[1:]+density[:-1])*.5*np.diff(probe))]
    s=np.interp(base,probe,station)
    sub=[np.linspace(a,b,max(1,round(b-a)),endpoint=False) for a,b in zip(s,s[1:])]
    return np.interp(np.r_[np.concatenate(sub),s[-1]],station,probe)


def _profile(ts):
    road=old.edge(ts)
    end=garden(ts)
    def slope(school):
        distance=np.minimum.reduce([np.abs(ts-t)-width for t,width in _spans(school)])
        # F236/353/1431. The forecourt fans into the loop in front of
        # three masts. A shallow flush gutter replaces the tall lawn curb.
        if not school:
            distance=np.minimum(distance,np.abs(ts-NORTH_ENTRY)-NORTH_HALF)
            distance=np.minimum(distance,np.maximum(1688.8-ts,ts-1775.43))
        return np.clip(distance/RAMP,0.,1.)
    return road,end,slope(False),slope(True)


def _legacy_layout():
    # V83 shared this RNG with unrelated roadside fixtures. Advance by the
    # original number of paving colour picks to preserve the later plantings.
    baseline=np.linspace(0,L,round(L/.89)+1)
    grate=[];covers=[]
    # The historical random sequence and inlet count predate the new landings.
    # Placement below snaps each inlet to the nearest level curb section.
    original={234:242,777:774,999.4:985,1096:1081}
    fixed=[({234:239,999.4:986}.get(t,t),r) for t,r in old.junctions]
    fixed.extend((original.get(t,t),1.85) for t in old.crossings)
    for i,t in enumerate((baseline[1:]+baseline[:-1])*.5):
        if any(abs(t-p)<r for p,r in fixed):
            continue
        for _ in range(3):
            old.rng.choice(WARM[:5])
        if i%17==5:
            grate.append(t)
        if i%43==11:
            covers.append(next(t+h for h in (0,-2,2,-4,4,-6,6,-10,10,-13,13) if not old.gap(t+h,.35) and not old.no_paint(t+h)))
    return np.array(grate),covers


def _section(p,n,offset,y):
    return point(p+offset*n,y)


def _dashes():
    # Clip once, by arc length. A stripe can span many mesh sections on a
    # curve. Reject short remnants only after clipping the whole stripe.
    exclusions=[(t-r-1,t+r+1) for t,r in old.junctions]
    exclusions+=[(t-3.15,t+3.15) for t in CROSSINGS]
    exclusions+=[(t-.78,t+.78) for t in old.tables]
    exclusions.append((FIELD_WEST+2.,FIELD_NORTH))
    stripes=[]
    for start in np.arange(0,L,8.012):
        pieces=[(start,min(start+3.56,L))]
        for lo,hi in exclusions:
            pieces=[(a,b) for x,y in pieces for a,b in ((x,min(y,lo)),(max(x,hi),y)) if b-a>.63]
        stripes.extend(pieces)
    return np.array(stripes).T


def paving_y(t):
    # Recess the backing underneath the retained north arcade brick courses.
    return CROWN-.025*np.clip(np.minimum(t-864.,995.-t)/2.4,0.,1.)


def _emit(ts,road,end,outer,inner,grates):
    pos,_,norm=uv(ts)
    rng=random.Random(84083)
    # Fixed order for deterministic rebakes. Inactive detail layers never
    # expose a gap because all pavement and curb solids live in L.
    breaks=np.array([(a,b) for a,b in APRON])
    # Ease into the two low entrance drives; keep their existing survey level.
    outside_y=.069+.019*np.clip(np.maximum(1688.8-ts,ts-1775.43)/1.20,0.,1.)
    outside_y=np.minimum(outside_y,.069+.019*np.clip((abs(ts-NORTH_ENTRY)-NORTH_HALF)/RAMP,0.,1.))
    spans=(ts[:-1]+ts[1:])*.5
    deck=np.any((spans[:,None]>breaks[:,0])&(spans[:,None]<breaks[:,1]),axis=1)
    drain={}
    for side,grade in ((-1,outer),(1,inner)):
        valid=(np.diff(ts)>.73)&(grade[:-1]>.999)&(grade[1:]>.999)
        sites=np.flatnonzero(valid)
        for t in grates:
            j=sites[np.argmin(abs(spans[sites]-t))]
            if (j,side) in drain:
                # A longer flush section can otherwise collapse several
                # distinct inlets into one bay. Keep the nearest free slab.
                free=[k for k in sites if (k,side) not in drain]
                j=min(free,key=lambda k:abs(spans[k]-t))
            drain[j,side]=True
    # Stable noise along the direction of travel, never recomputed at runtime.
    weather=gaussian_filter1d(np.array([rng.random() for _ in spans]),2.1,mode='wrap')
    starts,ends=_dashes()
    # Keep the joint with the two quarter circles on the existing
    # entrance island. The strip is wider outside the turning apron.
    reserve=np.interp(ts,[1684.,1688.8,1775.43,1779.67],[2.07,.59,.59,2.07])
    limits=left_edge(ts)
    levels=paving_y(ts)
    for i,t in enumerate(spans):
        south=1688.16<t<1775.97
        a,b=pos[i:i+2]
        u,v=norm[i:i+2]
        # Each endpoint is evaluated at exactly its own section coordinates.
        # Every shared vertex consequently has the same float32 representation.
        def pair(d,y):
            return _section(a,u,d[0],y[0]),_section(b,v,d[1],y[1])
        def band(near,far,c,layer='L',f=0.,g=1.):
            x0,x1=near
            z0,z1=far
            if f or g!=1.:
                def lerp(a,b,v):
                    return tuple(x+(y-x)*v for x,y in zip(a,b))
                x0,x1=lerp(x0,x1,f),lerp(x0,x1,g)
                z0,z1=lerp(z0,z1,f),lerp(z0,z1,g)
            face([x0,z0,z1,x1],c,layer)
        def line(d,y):
            return pair(d if isinstance(d,np.ndarray) else (d,d),
                        y if isinstance(y,np.ndarray) else (y,y))
        right=road[i:i+2]
        outside_edge=limits[i:i+2]
        center=(right+outside_edge)*.5
        length=ts[i+1]-ts[i]
        lo=max(0.,(FIELD_WEST+2.03-ts[i])/length)
        hi=min(1.,(FIELD_NORTH-2.03-ts[i])/length)
        if hi>lo:
            band(line(center-.052,.073),line(center+.052,.073),'d6ac4b','M',lo,hi)
        # Asphalt seam filler, dusty wheel-edge and a slightly buffed ridge.
        # The edge fade occupies real width in the base mesh, no floating strips.
        wear='53565a' if weather[i]<.426 else '55585b' if weather[i]<.608 else '575a5c'
        lfar=line(outside_edge,ASPHALT);rfar=line(right,ASPHALT)
        ls=line(outside_edge+.076,ASPHALT);rs=line(right-.076,ASPHALT)
        lm=line(outside_edge+.32,ASPHALT);rm=line(right-.32,ASPHALT)
        band(lfar,ls,'414449');band(ls,lm,wear)
        band(lm,rm,'5c5e62' if 1668<t<1786 else '595c60')
        band(rm,rs,wear);band(rs,rfar,'414449')
        j=np.searchsorted(ends,ts[i],side='right')
        while j<len(ends) and starts[j]<ts[i+1]:
            f=max(0.,(starts[j]-ts[i])/length)
            g=min(1.,(ends[j]-ts[i])/length)
            if (g-f)*length>.0001 and not 11.<t<122.:
                band(line(center-.047,.073),line(center+.047,.073),'927c52' if south else 'd6ac4b','M',f,g)
            j+=1
        for side,grade in ((-1,outer),(1,inner)):
            active=grade[i:i+2]
            anchor=outside_edge if side<0 else right
            # A 17 cm channel, darker toe, weathered vertical face and a
            # chamfer picking up raking light. Dropped curbs reach 7 mm
            # above the driving surface and ease up over 1.55 m on each side.
            crown=.070+active*(CROWN-.070)
            def at(d,y):
                return line(anchor+side*d,y)
            def ledge(x,y,c,layer='L',f=0.,g=1.):
                # South approach is flush asphalt up to the map forecourt.
                # Maintain the tiny lip and all seeded edge wear elsewhere.
                if side<0 and south and deck[i]:c='5c5e62'
                if side<0:
                    band(y,x,c,layer,f,g)
                else:
                    band(x,y,c,layer,f,g)
            toe=at(.145,.059)
            foot=at(.170,.059)
            bevel=at(.180,crown-.008)
            lip=at(.203,crown)
            cap=at(STONE,crown)
            ledge(lfar if side<0 else rfar,toe,'85827b' if i%7 else '838079')
            ledge(toe,foot,'48494a')
            ledge(foot,bevel,'807b70')
            ledge(bevel,lip,'b0a99c')
            ledge(lip,cap,rng.choice(('999588','a19d90','a4a092','9c978e')))
            # Stone ends are along the section normal, even on a tight turn.
            # They are cut into the actual profile, not axis-aligned in world space.
            if length>.33:
                ledge(at(.190,crown+.003),at(STONE,crown+.003),'736c64','F',0.,.013/length)
            if (i,side) in drain:
                slot=min(.815,length-.082)/length
                left=(1-slot)*.5
                ledge(at(.009,.065),at(.155,.063),'303738','F',left,1-left)
                for j in range(9):
                    c=left+slot*(j+.5)/9
                    ledge(at(.012,.068),at(.153,.066),'898b88','F',c-.015/length,c+.015/length)
                counts['grates']+=1
            if side<0:
                if deck[i]:
                    # Match the approach gutter and adjoining parking aprons.
                    y=outside_y[i:i+2]
                    inside=at(.414,y)
                    width=reserve[i:i+2]
                    outside=at(width,y)
                    ledge(cap,inside,'64696a' if south else '948e82')
                    ledge(inside,at(width-.114,y),'6a6c6e' if south else '979283' if i%4 else '98907e')
                    ledge(at(width-.114,y),outside,'676765' if south else 'a8a195')
                    ledge(outside,at(width+.009,.012),'7e7566')
                    if not south and length>.35:
                        ledge(at(.438,y+.003),at(1.95,y+.003),'88837b','F',0.,.013/length)
                    # Tapered caps at both ends keep the apron from floating.
                    for j,step in ((0,-1),(1,1)):
                        if not deck[(i+step)%len(deck)]:
                            # Follow all three grades instead of bridging the
                            # end with one diagonal from the cap to the toe.
                            toe=at(.424,.018)[j]
                            seam=at(width-.114,y)[j]
                            base=at(width-.114,.012)[j]
                            face([cap[j],inside[j],toe,at(.331,.051)[j]],'827869','L')
                            face([inside[j],seam,base,toe],'827869','L')
                            face([seam,outside[j],at(width+.009,.012)[j],base],'827869','L')
                else:
                    ledge(cap,at(.331,.051),'81796b')
                    ledge(at(.331,.051),at(.424,.018),'5f5b46')
                continue
            # Keep the near strip at the lip elevation. The recessed slab
            # under the north brickwork starts beyond this drainage course.
            far=end[i:i+2]
            join=right+STONE
            ramp=np.minimum(.55,(far-join)*.46)
            top=join+ramp
            inner0=line(join+.012,crown+(CROWN-crown)*.012/ramp)
            ledge(cap,inner0,'6f685f')
            palette=WARM if t<490 or t>1890 else COOL
            in_cross=any(abs(t-x)<CROSS_HALF for x in CROSSINGS)
            ledge(inner0,line(top,CROWN),rng.choice(palette) if not in_cross else 'bf914d')
            if in_cross:
                for row in (.36,.68):
                    for j in range(12):
                        f=(j+.30)/12;g=(j+.70)/12
                        ledge(line(join+ramp*(row-.073),.070+.051*(row-.073)+.004),
                              line(join+ramp*(row+.073),.070+.051*(row+.073)+.004),
                              'dcaf63','F',f,g)
                counts['warningSlabs84']+=1
            slab=levels[i:i+2]
            border=far-.081
            split=(top+border)*.5
            ledge(line(top,CROWN),line(top+.035,slab),'786f63')
            ledge(line(top+.035,slab),line(split,slab),rng.choice(palette))
            ledge(line(split,slab),line(border,slab),rng.choice(palette))
            ledge(line(border,slab),line(far,slab),'847e71')
            ledge(line(far,slab),line(far+.012,.035),'756e61')
            if length>.24:
                f=min(.013/length,.10)
                ledge(line(join+.027,crown+.004+(CROWN-crown)*.027/ramp),line(top,CROWN+.004),'71695f','F',0.,f)
                ledge(line(top+.035,slab+.004),line(far,slab+.004),'756d62','F',0.,f)
                ledge(line(split-.006,slab+.003),line(split+.006,slab+.003),'786f63','F')
    counts['sections']=len(ts)-1


def _cross(t,ts,road):
    # Every stripe is sampled against the same sections as the carriageway.
    # Fixed-width world rectangles on V83 crossed the gutter on narrow bends.
    inside=ts[(ts>t-CROSS_HALF+.001)&(ts<t+CROSS_HALF-.001)]
    sub=np.r_[t-CROSS_HALF,inside,t+CROSS_HALF]
    p,_,n=uv(sub)
    approach=1687.<t<1777.
    left=left_edge(sub)
    count=10 if approach else 8
    width=(np.interp(sub,ts,road)-left)/count
    bend=t in (FIELD_WEST, FIELD_NORTH)
    for j in range(count):
        a=left+(j+(.265 if approach else .19))*width
        b=left+(j+(.735 if approach else .81))*width
        x=p+n*a[:,None];y=p+n*b[:,None]
        # The last bars step back from the bend on the building side.
        # Clip in station space, keeping paint off the raised granite toe.
        trim=(.82,.39,.12)[j] if bend and j<3 else 0.
        lo=sub[0]+(trim if t==FIELD_NORTH else 0.)
        hi=sub[-1]-(trim if t==FIELD_WEST else 0.)
        for i in range(len(sub)-1):
            run=sub[i+1]-sub[i]
            start=max(0.,(lo-sub[i])/run)
            stop=min(1.,(hi-sub[i])/run)
            if stop<=start:continue
            def sample(q,s):
                return point(q[i]+(q[i+1]-q[i])*s,.079)
            face([sample(q,s) for q,s in ((x,start),(y,start),(y,stop),(x,stop))],'e8e5da','M')
    for side in (-1,1):
        if bend and (side>0)==(t==FIELD_WEST):continue
        u=t+side*2.6
        r=float(np.interp(u,ts,road))
        edge=float(left_edge(u))
        z=(edge+r)*.5
        width=(r-edge)*.5
        f=basis(u,z+(-side if approach or bend else side)*width*.5)
        f.rect(0,0,.21,width-.40,.079,'dbd9cf')
        if bend:
            corners=[(.44,0.),(1.59,-.55),(1.59,.55)]
            for a,b in zip(corners,corners[1:]+corners[:1]):
                f.beam((side*a[0],.078,a[1]),(side*b[0],.078,b[1]),.096,'dedbd0',.006)
    counts['paintedCrossings']+=1


def _speed(t,ts,road):
    # Low, continuous rubber table. Both drainage gaps follow the curb even
    # through turns. Alternating reflectors share the sloping top vertices.
    offsets=np.array([-.205,-.092,.092,.205])
    heights=ASPHALT+np.array([.001,.044,.044,.001])
    p,_,n=uv(t+offsets)
    a=LEFT+.17
    b=np.interp(t+offsets,ts,road)-.17
    cells=2*round((b.mean()-a)/.66)+1
    def row(j):
        d=a+(b-a)*(j/cells)
        return [point(x,y) for x,y in zip(p+d[:,None]*n,heights)]
    last=row(0)
    for j in range(cells):
        nxt=row(j+1)
        colors=('9d7735','d5a743','a9803b') if j%2 else ('343437','434246','303033')
        for k,c in enumerate(colors):
            face([last[k],nxt[k],nxt[k+1],last[k+1]],c,'M')
        if j==0 or j==cells-1:
            top=last if j==0 else nxt
            lo=[(x,ASPHALT,z) for x,_,z in top]
            for k in range(3):
                face([lo[k],lo[k+1],top[k+1],top[k]],'333337','M')
        last=nxt
    counts['speedTables']+=1


def surface():
    ts=_knots()
    road,end,outer,inner=_profile(ts)
    grates,covers=_legacy_layout()
    _emit(ts,road,end,outer,inner,grates)
    for t in covers:
        f=basis(t,-2.52,'F')
        f.circle(0,.071,0,.315,'414141',True)
        f.circle(0,.074,0,.274,'66655f',True)
        for j in range(-2,3):
            f.rect(0,j*.083,.37-.024*j*j,.018,.076,old.ink)
        counts['covers']+=1
    for t in (*CROSSINGS,FIELD_NORTH):
        # F1088–1106. A continuous grey drop-off surface behind the
        # eleven cones. Preserve both flush kerb transitions.
        counts['crossings']+=1
        if t==2040:counts['unmarkedDropOff']+=1
        else:_cross(t,ts,road)
    for t in old.tables:
        _speed(t,ts,road)
    for t in (198,278,415,608,738,857,1028,1235,1386,1574,1928,2090):
        old.roundel(t)
    for t in (138,218,426,504,659,791,926,1068,1128,1267,1374,1453,1679,1746,1970,2023,2136):
        old.arrow(t)
    counts['curbRamps84']=2*len(CROSSINGS)


if __name__=='__main__':
    # A seam test on the exact float32 values written to the glTF. The base
    # shell is only open underneath the toe, below both pavement elevations.
    from collections import Counter
    from mesh83 import groups
    surface()
    edges=Counter()
    for (name,_),items in groups.items():
        p=np.asarray([item[0] for item in items],dtype='<f4')
        assert np.isfinite(p).all()
        n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
        assert np.min(np.linalg.norm(n,axis=1))>1e-7,name
        if not name.startswith('L'):
            continue
        n2=np.cross(p[:,2]-p[:,0],p[:,3]-p[:,0])
        assert np.all(np.sum(n*n2,axis=1)>0),name
        for quad in p:
            for x,y in zip(quad,[quad[1],quad[2],quad[3],quad[0]]):
                edges[tuple(sorted((tuple(x.tolist()),tuple(y.tolist()))))]+=1
    assert max(edges.values())==2
    holes=[pair for pair,k in edges.items() if k==1 and max(v[1] for v in pair)>.036]
    assert not holes,holes[:1]
    ts=_knots()
    road,end,out,inside=_profile(ts)
    assert np.all(ped(ts)-road-STONE>.41) and np.all(end-ped(ts)>.41)
    assert np.all(end-road-STONE>1.2)
    assert np.ptp(road[(ts>790)&(ts<1070)])<.001
    assert np.all((end-road-STONE)[(ts>790)&(ts<1070)]>1.79)
    assert np.all((end-road-STONE)[(ts>=345)&(ts<390)]>1.73)
    assert np.all(road-left_edge(ts)>4.2)
    assert np.all(road[(ts>1689)&(ts<1775)]-left_edge(ts[(ts>1689)&(ts<1775)])>7.28)
    assert counts['crossings']==26 and counts['grates']==256
    assert counts['paintedCrossings']==25 and counts['unmarkedDropOff']==1
    for t in (*CROSSINGS,FIELD_NORTH):
        mask=(ts>=t-CROSS_HALF)&(ts<=t+CROSS_HALF)
        assert not np.any(inside[mask]) and not np.any(out[mask])
    print(dict(counts), 'triangles',sum(2*len(v) for v in groups.values()),
          'unmatched upper edges',len(holes))
