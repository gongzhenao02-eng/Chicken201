"""Shared survey datums (metres). No original plans or video frames shipped."""
import numpy as np

# F236, 325, 353, 383, 1431. The small post at the southern
# verge and a pale board by the diagonal walk. Retain the opening
# between the planting beds and the existing lantern farther north.
GROVE_POST=(104.846,145.146)
GROVE_BOARD=(110.67,136.29)
GROVE_BENCH=(109.362,123.425)
GROVE_YAW=-.742


# F928,941,958,985. Tie all parts of a tree to its foot, including
# the white trunk, mulch and three leaning braces. Keep the middle
# gap and the two very different sizes of the young and old trees.
NORTH_LAWN={(1.42,-31.63):(2.29,-41.415,.816),
            (-4.34,-34.85):(-10.781,-37.515,1.008),
            (-4.78,-43.41):(-24.374,-41.155,1.296),
            (.48,-47.83):(-23.839,-46.638,1.584)}



def soil(points):
    # The four mulch fans are merged in the original fw69Roots draw.
    # Their local origin is (-2,-40), independent of each canopy instance.
    pts=points[:,::2].copy()
    paired=np.zeros(len(pts),dtype=bool)
    for (x,z),(u,v,k) in NORTH_LAWN.items():
        old=np.array((x+2,z+40))
        m=np.linalg.norm(pts-old,axis=1)<1.091
        assert m.any() and not paired[m].any()
        paired|=m
        points[m,::2]=(pts[m]-old)*(.82+k*.16)+np.array((u+2,v+40))
    assert paired.all()
    return points


# F1088-1140. South curtain heights and projections are independent
# of the two original ground-level door planes. Existing posts stay put.
IB_WEST=2.777
IB_EAST=1.815

# Research institute north court. Joint fit of the gable and the lower
# gallery against AB and the grass axis in F928/941/958/985. Frame rows
# F004/035 and the warm western F093 confirm the unequal parapets.
WDR_HEAD=17.206
WDR_LINTEL=11.411
WDR_SCREEN_X=-6.488


# F060/093 and F1048/1052/1067/1082/1086. West face of the small
# projecting auditorium on the AB shore. Keep the jamb of the exterior
# stair fixed. The gallery wing to the north has its own roof datum.
BAY_SETBACK=5.431
BAY_DROP=1.054
OC_GLASS_DROP=2.622

def lake_front(mesh,p):
    x,y,z=p.T
    if mesh=='fw49NorthGlass':
        y-=OC_GLASS_DROP*np.clip((y-4.672)/(15.658-4.672),0.,1.)
    elif mesh in ('fw52Stairs','fw53Slot'):
        y-=BAY_DROP*np.clip((y-4.625)/(12.474-4.625),0.,1.)
    else:
        assert mesh in ('fw49LibraryBay','fw49AbWells')
        x0,z0=(-146,-49) if mesh=='fw49LibraryBay' else (-139,12)
        west=(x+x0< -158.9)&(z+z0< -26.)&(z+z0> -51.174)
        x[west]+=BAY_SETBACK*np.minimum(1.,(-158.9-x[west]-x0)/10.984)
        if mesh=='fw49LibraryBay':
            # The backing sheet, closure and returns sit above the
            # unaltered terrace floor. The 5 m colonnade is independent.
            y-=BAY_DROP*np.clip((y-4.625)/(12.474-4.625),0.,1.)
    return p

# Top profiles derived from the present flight. Existing entrance and
# ground-floor glazing coordinates are independent of both corrections.
AB_EDGE=-59.16
AB_RISE=1.35
AB_DEPTH=1.51
# Joint fit to the corner, goal line, number paint, net foot and two
# main poles in F1229, 1233, 1238, 1247 and 1255. F151 locates the other
# end of the straight. Roof tie heights at the far end are inferred.
# F266/F294/F320. The six pickup nets run along the long axes of
# the two basketball markings. The lamp feet are outside both end fences.
NET_STEP=7.351
NET_HALF=3.115
COURT_OFFSET=7.844
COURT_MASTS=(6.159,19.145,16.687)
def court_lights(p,t):
    # Retarget both LODs, retaining all socket, cradle and reflector indices.
    # Separate the four bases from the adjacent fence by triangle connectivity.
    y=p[:,1]
    z=y[t]
    mask=(z.max(1)>8.)&(z.min(1)<.22)
    assert mask.sum()==80
    pole=y>8.
    pole[t[mask]]=True
    x,z=p[:,0].copy(),p[:,2].copy()
    high=y>8.
    dx,dz,H=COURT_MASTS
    norm=np.hypot(.9794,.2018)
    c,s=.9794/norm,.2018/norm
    for a,b in ((-10.174,17.029),(-15.103,-10.889),(10.174,-17.028),(15.095,10.84)):
        use=pole&(abs(x-a)<1.)&(abs(z-b)<1.)
        u,v=dx*np.sign(a),dz*np.sign(b)
        # The original pair of heads looked across the narrow side.
        # Turn the cradle to face along the court, entirely clear of the mesh.
        direction=np.sign(a*b)
        l=(z[use]-b)*direction
        r=-(x[use]-a)*direction
        p[use,0]=c*(u+l)+s*(v+r)
        p[use,2]=c*(v+r)-s*(u+l)
    y[pole&high]+=H-8.825
    y[pole&~high]=.037
    return p


# Two double rows split by the existing islands in west69. The identity
# and occupancy of individual bays vary between F93 and F294. Use the
# sparse later group opposite the courts, leaving both aisles free.
PARK_SPANS=((37.666,47.839),(51.661,61.658),(65.363,75.514),(79.336,89.672))
PARK_DEPTHS=(15.732,25.956,30.893,41.861)
PARK_STALLS=((0,2,0,1,1),(0,3,2,0,-1),(0,2,2,1,1),
             (1,0,0,0,1),(1,0,1,2,-1),(1,0,2,0,1),(1,1,0,1,-1),
             (3,1,2,1,1),(3,2,2,0,-1),(3,3,2,1,-1),(3,0,0,0,-1))
def parking_positions():
    for span,stall,band,paint,sign in PARK_STALLS:
        a,b=PARK_SPANS[span]
        yield a+(b-a)*(stall+.5)*.25,PARK_DEPTHS[band],paint,sign


WEST_SLOPE=.1517
WEST_LAMPS=(23.,52.,81.,110.,139.,168.,197.)
def street_x(z):
    return -383.95+WEST_SLOPE*(max(0.,z-10.27)+min(0.,z+10.27))


def roadside():
    # F60,93,125. Parked rows separated from the gate and crosswalk.
    for side,positions in ((1,(16.,21.43,26.72,32.061,37.612,43.127,49.31,55.173,60.717,66.53,72.173)),
                           (-1,(17.18,23.37,28.752,35.59,61.19,108.841))):
        for i,z in enumerate(positions):
            paint=(0,1,1,0,0,2,2,1,1,1,0)[i] if side>0 else (2,1,0,2,1,0)[i]
            yield street_x(z)-5.548*side,z,paint,side


SCREEN_X=315.915
SCREEN_HALF=30.44
SCREEN_TOP=7.683
SCREEN_Z=(-191.947,-85.573)
PRACTICE=((282.643,-129.27,(0,1)),(349.219,-130.17,(0,-1)),(345.24,-193.183,(1,0)))
# F1178 to F1227. The low rectangular pedestal is turned clockwise
# from the path. The independent trim and journal mask use this frame.
SCULPT_X=361.763
SCULPT_Z=6.091
SCULPT_ANGLE=.267
# F1178–1227, F1233–1294 and F151. The pitch is beside
# a low east wing and a taller, screened gallery. Do not move the
# entrance lintel or anything that meets the walking surfaces.
SC_RISE=8.038
SC_JOINT=322.964
SC_RETURN=336.125
SC_BAY=346.164
SC_VISION=349.458
SC_CREST=21.122
SC_TURN=327.368
SC_RECESS=-14.378
def hall_height(y):
    if isinstance(y,np.ndarray):
        return y-SC_RISE*np.clip((y-3.937)/(23.1-3.937),0.,1.)
    return y-SC_RISE*min(1.,max(0.,(y-3.937)/(23.1-3.937)))


# F1344 and F1354–1410. Three upper levels over the retained
# colonnade. The 15A and D returns have one more at the same datum.
A_SCREEN_TOP=26.854
D_SCREEN_TOP=26.114
WING_TOP=18.329
WING_PITCH=4.432
# F672, 690/700/714, 733, 746/767. The tall screen folds across
# the top of the recessed doorway. The stone riser and lower glazing
# are further back than the thin white sill. Depth is an estimate.
LIB_SCREEN=122.098
LIB_FOLD=45.247
LIB_SOUTH=77.52
LIB_SILL=3.386
LIB_REACH=3.39
LIB_BAYS=33
LIB_PITCH=(76.795-28.34)/LIB_BAYS
LIB_SCALE=(123.06+LIB_REACH-57.299)/(123.06-57.299)

# F35 and F353 place the south doorway almost directly behind the spire.
# F640 locates it about 34 metres west of the eastern tip of the eaves.
# The ID, facade depth and interior end of the existing passage stay fixed.
CC_X=167.20
CC_DELTA=CC_X-179.28
CC_DOOR='door:community-center-e-south-2mh8w3'
# F353/F640: the two dark runs end either side of the dry entrance.
# F672 closes the west footprint. A joint fit to the library and reflected
# lower edge (F767) puts the second camera east of the entrance.
# The rear coping stops before the projecting return at z=-10.186.
BASIN=(124.56,-9.98,161.58,-2.79)
EAST_BASIN=(173.39,-7.40,199.97,-2.79)
BOLLARDS=((130.72,141.14,151.58,162.02),(172.29,180.71,190.49,200.17))


def cc_water(name,p):
    # Input is local to a placed instance. Retain all stone and water UVs.
    if name=='fw44Basin':
        both=[]
        for a,b,c,d in (BASIN,EAST_BASIN):
            v=p.copy()
            v[:,0]=(p[:,0]+164.01-142.5)*((c-a)/29.74)+a-164.01-CC_DELTA
            v[:,2]=(p[:,2]-2.69+10.24)*((d-b)/7.45)+b+2.69
            both.append(v)
        return np.vstack(both)
    origin=163. if name=='fw69PoolEdge' else 162.75
    idx=np.rint((p[:,0]+origin-154.8)/5.3).astype('i')
    assert idx.min()==0 and idx.max()==3
    both=[]
    for x in BOLLARDS:
        v=p.copy()
        # F623/640/657. The three clear posts south of the glazed wing
        # are 8-10 px tall at a scale of 18.5 px/m. F658/672 also
        # resolves the narrow caps on the west basin. Scale the body,
        # shade rings and foot about the same axis, keeping the existing
        # set-out. The two near silhouettes in F767 alone cannot fix it.
        radial=p[:,0]+origin-(154.8+5.3*idx)
        v[:,0]=np.take(x,idx)+.681*radial-origin-CC_DELTA
        centre=-.08 if name=='fw69PoolEdge' else 0.
        v[:,2]=centre+(p[:,2]-centre)*.681
        v[:,1]=.045+.759*(p[:,1]-.045)
        both.append(v)
    return np.vstack(both)
# Top face, riser pitch and south return of the VC landing. Rows are sampled
# at 25 cm by the actor's existing ground interpolation and stair IK.
VC_TOP=.507
VC_LIP=143.75
VC_PITCH=.375


# Matched in F454, F582 and F1158. The west face steps twice around
# the portico. Reduce the depth of the three blade banks independently.
# At 55 degrees the old deep blades visually closed the whole window.
# F1141/1158/1177, joint corner and edge fit. Upper screens have
# 25 equal centres. Eleven continue down to the foot of the first bank.
# Both lower banks wrap the opening without moving the west door.
OFFICE_FIN=29.688
OFFICE_PITCH=1.581
OFFICE_STEP=OFFICE_FIN+10*OFFICE_PITCH
OFFICE_PIER=OFFICE_FIN+24*OFFICE_PITCH
OFFICE_RETURN=73.56
OFFICE_SOUTH=86.831
OFFICE_HEAD=11.765
OFFICE_LOW=6.717
OFFICE_CORNER=17.034


def office_band(z):
    # Keep both door skins and the joint directly over the entrance.
    return np.interp(z,[19.,25.758,44.156,49.26,56.319,64.04,71.968,82.11,84.154,87.15],
                        [19.,25.758,OFFICE_STEP,49.26,56.319,OFFICE_PIER,OFFICE_RETURN,84.259,OFFICE_SOUTH,87.15])


def office_level(y):
    return np.interp(y,[0.,5.91,6.846,9.455,11.287,17.341,24.38,26.05,27.],
                        [0.,5.91,OFFICE_LOW,9.455,OFFICE_HEAD,OFFICE_CORNER,24.38,26.05,27.])


def office_face(x,z,y,visor=False):
    depth=np.where(z<55.4,.378,np.where(z<OFFICE_RETURN-.15,.231,.193))
    depth=np.where(y>11.16,np.where(z<OFFICE_PIER+.297,.378,.193),depth)
    in_portal=visor&(z>49.23)&(z<56.38)&(y>3.31)&(y<3.70)
    return np.where(in_portal,210.47+(x-210.47)*.59,
                    208.815+np.minimum(x-208.815,0.)*depth+np.maximum(x-208.815,0.))


def cc_face(x):
    # Rebuild the two return widths continuously from the end piers.
    return np.interp(x,[149.154,154.281,164.87,175.008,183.554,184.817,197.49,201.961,202.71],
                       [149.154,154.281,157.48,175.008+CC_DELTA,183.554+CC_DELTA,174.88,195.73,201.961,202.71])


# F797-867, F928-1046. Side, start and end (x), plank interval and
# axis Z. The east end turns across the view at the foot of the crest.
# Joint fit of both long edges, near rim, corner trees and cut lines.
QUAD_WEST=-29.174
QUAD_HALF=16.55
QUAD_DEPTH=1.25
QUAD_END=28.138
QUAD_SEATS=((-1,-5.62,27.512,9.91,27.474,7.101-QUAD_HALF-QUAD_DEPTH*.5),
            (1,-18.03,27.512,-13.52,4.169,7.101+QUAD_HALF+QUAD_DEPTH*.5))
QUAD_CAP=.318
QUAD_DECK=.389


def quad_ledge(x,z):
    for _,left,right,a,b,line in QUAD_SEATS:
        if left-.1<=x<=right and abs(z-line)<QUAD_DEPTH*.5+.038:
            return QUAD_DECK if a<=x<=b else QUAD_CAP
    if abs(x-QUAD_END)<QUAD_DEPTH*.5+.026 and abs(z-7.101)<QUAD_HALF+QUAD_DEPTH:
        return QUAD_DECK if z<=14.172 else QUAD_CAP
    return None


def entrance(data):
    door=next(d for d in data['doors'] if d['id']==CC_DOOR)
    if abs(door['sill']['east']-CC_X)<.001:return
    assert abs(door['sill']['east']-179.28)<.001
    u,v,x0,z0=data['anchor']
    x=u+(CC_X-x0)*data['meterScale']
    dx=x-door['sill']['x']
    for key in ('sill','outside','trigger','worldSill'):
        door[key].update(x=x,east=CC_X)
    door['localAnchor'][0]=CC_X
    for key in ('center','min','max'):
        door['model'][key][0]+=dx
    # Keep the event host off the new eastern coping and to the side
    # of the double doors. Retain the original number and order of slots.
    door['slots']=[dict(x=round(x+8.36),y=q['y']) for q in door['slots']]
    # Both meeting slots by LIB east were in the planted beds. Keep
    # the centre aisle clear, and their original order, either side of it.
    stacks=next(d for d in data['doors'] if d['id']=='door:library-east-1ujcrvu')
    assert len(stacks['slots'])==2
    for row,z in zip(stacks['slots'],[55.35,48.42]):
        row['y']=round(v+(z-z0)*data['meterScale'])
    # For old walkable cells more than 16 steps from the nearest
    # path, identify the public walk on the correct side of each bed.
    # No coordinates outside a migration run can use these bounds.
    def walk_edge(left,right,start,end,dry):
        t=data['meterScale']
        return [round(u+(i-x0)*t) for i in (left,right)]+[round(v+(j-z0)*t) for j in (start,end,dry)]
    dry_edges=[walk_edge(123.5,201.6,-13.55,-.616,-.615),
               walk_edge(354.96,366.956,15.991,31.369,15.208)]
    for t in data['targets'].values():
        if (t['id']==CC_DOOR or CC_DOOR in (t.get('doors') or ()) or
                t['id'] in ('door:community-center-e-east-2mgcv2','place:community-center-e')):
            if abs(t.get('x',0)-(x-dx))<.002:
                t['x']=x
    for key in ('fw44Basin','fw69PoolEdge','fw81063','fw47Community','fw67GuardAtriumCenter',
                'fw81060','fw81061','fw81062'):
        (row,)=data['iris']['campus'][key]
        row[0]=round(row[0]+CC_DELTA,4)
    # The old east-door lintel and its eight joint covers pierced the
    # outer glazing above the new drip. Recess the surround together,
    # retaining the glass door, stone jambs, portal plane and lamps.
    boxes=data['scenes']['campus']['boxes']
    trim=[r for col in ('e4e0d4','a0a3a0') for r in boxes[col]
          if abs(r[1]-3.6025)<.001 and 121.63<r[0]<122.27 and abs(r[2]-51.8847)<2.55]
    assert len(trim)==9
    for r in trim:r[0]=round(r[0]-.231,5)
    # The four disconnected wood boxes belong to these two raised
    # edges. The new seating is built into the stone in axis87._lawn.
    # Keep independent interactive seats and indoor furniture untouched.
    planks=data['scenes']['campus']['boxes']['ad684b']
    replaced=[r for r in planks if r[3]>14. and abs(r[1]-.5)<.001 and
              -22.<r[0]<4. and min(abs(r[2]+8.0965),abs(r[2]-22.2235))<.01]
    assert len(replaced)==4
    for board in replaced:planks.remove(board)
    # The eastern sun through the arcade and the western sun over
    # the track sit at different elevations from the two skyline cuts.
    # Keep one world direction at a time for the *whole* campus.
    data['pond']['sun']['mist']=[.884,.162,.438]
    data['pond']['sun']['gold']=[-.791,.29,.535]
    data['flightSurvey']=dict(frames=1450,portal=CC_DOOR,basin=[round(z,3) for z in BASIN],
                               eastBasin=list(EAST_BASIN),dryEdges=dry_edges,approach=[35,353,640,672,767],doorEast=CC_X,precision='visual estimate')
    # Map picks and local vehicles read the bank spans, independently of
    # the standing mask. Replace only the former CCTE oval, keeping the lake
    # to the west. Span coordinates include the half-cell origin offset.
    for z in range(-10,-2):
        row=data['banks'][str(z)]
        assert len(row)%2==0
        spans=[(a,b) for a,b in zip(row[::2],row[1::2]) if not 120<a<b<205]
        for a,north,b,south in (BASIN,EAST_BASIN):
            if round(north)<=z<=round(south):
                spans.append((round(a+.5,3),round(b+.5,3)))
        row[:]=[x for span in sorted(spans) for x in span]


def vc_height(x,z):
    # F562–622: the terrace runs across the glass, with the steps on its
    # outside edge. Keep a ramp into the adjoining paths at the open ends.
    if 203.25<=x<=254 and 118.5<=z<=145.25:
        if x>211.25 and z<136.25:return None
        h=VC_TOP
        if z>VC_LIP and x<213.48:
            h=max(.004,h-.125*int((z-VC_LIP)/VC_PITCH+1))
        elif z>143.75 and x>232.27:
            h=max(.004,h-.503*(z-143.75)/1.375)
        h=min(h,.004+.503*max(0.,min(1.,(x-203.25)/1.5,(254.-x)/4.5,(z-118.5)/4.)))
        return round(h*1000)
    return None


def parking_lips(heights):
    """Blend the quarter-metre shoe samples over the 13 cm kerb stones.

    Each island is ordinary lawn at the existing grade. Preserve that
    height inside and keep the 72 mm asphalt height outside the stones.
    """
    from exterior87.aprons import WEST, ISLANDS
    s=37**.5
    for a,b in ISLANDS:
        c,d=23.527,33.385
        x0,x1=WEST[0]+(a-6*d)/s,WEST[0]+(b-6*c)/s
        z0,z1=WEST[1]+(6*a+c)/s,WEST[1]+(6*b+d)/s
        for i in range(round(4*x0)-1,round(4*x1)+2):
            for j in range(round(4*z0)-1,round(4*z1)+2):
                x,z=i/4-WEST[0],j/4-WEST[1]
                u,v=(x+6*z)/s,(-6*x+z)/s
                inset=min(u-a,b-u,v-c,d-v)
                if -.09<=inset<.38:
                    # A 0.25 m sample spans both the narrow lip and grass.
                    heights[i*8192+j]=round(np.interp(inset,[-.09,.067,.38],[72,137,4]))


def walking_surface(data):
    # Only replace local tiles under the new stairs and thresholds. Keep custom thresholds, plinths and
    # terrain samples on all other parts of the campus, including interiors.
    heights={a+j:h for a,n,h in data['cast']['ground'] for j in range(n)}
    from exterior87.ab_court import surface
    surface(heights)
    for i in range(-74,117):
        for j in range(-44,101):
            y=quad_ledge(i/4,j/4)
            if y is not None:heights[8192*i+j]=round(1000*y)
    for i in range(813,1017):
        for j in range(474,582):
            q=vc_height(i/4,j/4)
            if q is not None:heights[8192*i+j]=q
    for i in range(654,733):
        for j in range(-37,-12):
            if abs(i*.25-179.28)<3.65:heights.pop(i*8192+j,None)
            if abs(i*.25-CC_X)<3.57:
                heights[i*8192+j]=17 if j<-28 else 86
    from exterior87.aprons import register
    register(data,heights)
    parking_lips(heights)
    # Flight F004. The two outside flights rise to a scenic landing beyond
    # the world boundary. Only the lower treads intersect the existing walk.
    for i in range(592,694):
        x=abs(i*.25-160.62)
        for j in range(1073,1090):
            z=j*.25-260.2
            if z<8.14 or x>12.59:continue
            if z>=11.83:value=1.296
            elif x<8.65:value=.058+(z-8.14)*(1.238/3.69)
            else:value=.11+.147*min(8,int((z-8.16)/.409))
            heights[i*8192+j]=round(value*1000)
    rows=[]
    for a,h in sorted(heights.items()):
        if rows and rows[-1][0]+rows[-1][1]==a and rows[-1][2]==h:
            rows[-1][1]+=1
        else:
            rows.append([a,1,h])
    data['cast']['ground']=rows


def threshold(grid,anchor,scale):
    # Local edits are made on the final eroded stand mask. Do not open the
    # building shell. The pool, stone cheeks and window bays remain solid.
    u,v,x0,z0=anchor
    xx=x0+(np.arange(grid.shape[1])-u)/scale
    zz=z0+(np.arange(grid.shape[0])-v)/scale
    from ab_court import clearance
    clearance(grid,xx,zz)
    grid[np.ix_(abs(zz+9.123)<.512,abs(xx-24.737)<.654)]=0
    # The long obsolete board in the northwest corner created a wall
    # across a flush walk. Free only the two former western tails.
    # Keep the old crossing gaps and the narrow standing ledges.
    for line,x1 in ((-8.0965,-10.96),(22.2235,-18.62)):
        grid[np.ix_(abs(zz-line)<1.534,(xx> -30.34)&(xx<x1))]=1
    j=np.flatnonzero((zz> -13.31)&(zz< -1.96))
    i=np.flatnonzero((xx>123.92)&(xx<202.1))
    x,z=xx[i][None,:],zz[j][:,None]
    old=grid[np.ix_(j,i)]
    patch=old.copy()
    # Reclaim the old entrance wall only in front of the jambs. The
    # two pools, facade, stone cheeks and bollards are separate solids.
    patch[(x>161.4)&(x<173.52)&(z> -7.06)]=1
    patch[(x>200.14)&(x<202.1)&(z> -7.06)]=1
    for a,b,c,d in (BASIN,EAST_BASIN):
        wet=(x>a-.47)&(x<c+.47)&(z>b-.41)&(z<d+.47)
        patch[wet]=0
    patch[(x>BASIN[2]+.54)&(x<EAST_BASIN[0]-.52)&(z> -5.46)]=1
    for row in BOLLARDS:
        for col in row:patch[(x-col)**2+(z+2.08)**2<.325**2]=0
    patch[(abs(x-CC_X)<2.22)&(z> -9.25)]=1
    patch[(abs(abs(x-CC_X)-3.922)<.59)&(z< -7.06)]=0
    patch[(x>172.84)&(z< -7.51)]=0
    # Behind the old east and west door positions are two vestigial
    # walkable patches entirely inside the solid ground-level glazing.
    patch[(x>130.11)&(x<141.11)&(z< -10.39)]=0
    grid[np.ix_(j,i)]=patch
    import entry_arcade
    entry_arcade.clearance(grid,xx,zz)
    import graduate
    graduate.clearance(grid,xx,zz)
    import sports_west
    sports_west.clearance(grid,xx,zz)


def field_access(grid,anchor,scale):
    # Retire the six older transversal stamps in field44.court_grid.
    # Their replacements sit on the visible feet. Both gates stay clear.
    u,v,x0,z0=anchor
    xx=x0+(np.arange(grid.shape[1])-u)/scale
    zz=z0+(np.arange(grid.shape[0])-v)/scale
    grid[np.ix_(abs(zz+204.262)<.361,abs(xx-265.587)<.359)]=0
    # The mask entering this pass is from the previous atlas. Clear
    # just the retired unrotated foot, leaving the path and pool alone.
    i=np.flatnonzero(abs(xx-SCULPT_X)<1.26)
    j=np.flatnonzero(abs(zz-SCULPT_Z)<2.23)
    x,z=xx[i][None,:]-SCULPT_X,zz[j][:,None]-SCULPT_Z
    co,si=np.cos(SCULPT_ANGLE),np.sin(SCULPT_ANGLE)
    patch=grid[np.ix_(j,i)]
    patch[(abs(x)<.726)&(abs(z)<1.976)]=1
    patch[(abs(x*co-z*si)<.455)&(abs(x*si+z*co)<1.981)]=0
    grid[np.ix_(j,i)]=patch
    i=np.flatnonzero(abs(xx+276.045)<20.)
    j=np.flatnonzero(abs(zz-128.975)<23.)
    dx,dz=xx[i][None,:]+276.045,zz[j][:,None]-128.975
    a=(.9794*dx-.2018*dz)/.9996
    b=(.174*dx+.9845*dz)/.9996
    patch=grid[np.ix_(j,i)]
    for z in (-10.492,0.,10.492):
        patch[(abs(abs(a)-6.916)<.576)&(abs(b-z)<3.82)]=1
    # The two baselined basketball courts use an orthonormal local frame.
    norm=np.hypot(.9794,.2018)
    x=abs(.9794*dx-.2018*dz)/norm
    z=abs(.2018*dx+.9794*dz)/norm
    patch[(abs(a)>12.41)&(abs(a)<13.04)&(abs(abs(b)-15.03)<1.37)]=1
    for centre in (0.,NET_STEP):
        patch[(abs(z-COURT_OFFSET)<.431)&(abs(x-centre)<NET_HALF+.253)]=0
    patch[(x-COURT_MASTS[0])**2+(z-COURT_MASTS[1])**2<.407**2]=0
    grid[np.ix_(j,i)]=patch
    # Keep only the occupied stalls solid. The other three sides of the
    # parking court and the bridge to the west path stay passable.
    i=np.flatnonzero((xx> -315.)&(xx< -261.))
    j=np.flatnonzero((zz>15.)&(zz<96.))
    dx,dz=xx[i][None,:]+270.708,zz[j][:,None]+6.25
    l=(dx+6*dz)/np.sqrt(37.)
    w=(-6*dx+dz)/np.sqrt(37.)
    patch=grid[np.ix_(j,i)]
    # Old pre-flight vehicles still stamped several now-empty stalls and
    # the west turning lane. Free the asphalt and low planted islands.
    # outdoor107 stamps only the actual trunks after this pass.
    from aprons import AISLES,ISLANDS
    # Two retired tree stamps straddled the eastern kerb. The remainder
    # outside the asphalt is an empty shoulder, clear of the current trunks.
    for a,b in ((-269.84,79.95),(-271.94,68.38)):
        patch[(abs(dx-270.708-a)<1.91)&(abs(dz-6.25-b)<1.91)]=1
    for a,b,c,d in AISLES:
        patch[(l>a)&(l<b)&(w>c)&(w<d)]=1
    for a,b in PARK_SPANS:
        patch[(l>a)&(l<b)&(w>23.52)&(w<33.39)]=1
    for a,b in ISLANDS:
        patch[(l>a-.19)&(l<b+.19)&(w>23.33)&(w<33.57)]=1
    # The clearance of the walking capsule is wider than the slot
    # between adjacent cars. No isolated half-grid squares between doors.
    for q,b,_,_ in parking_positions():
        patch[(abs(l-q)<1.31)&(abs(w-b)<2.53)]=0
    grid[np.ix_(j,i)]=patch
    i=np.flatnonzero((xx> -394.)&(xx< -338.))
    j=np.flatnonzero((zz>10.)&(zz<202.))
    patch=grid[np.ix_(j,i)]
    for x,z,_,_ in roadside():
        a,b=xx[i][None,:]-x,zz[j][:,None]-z
        patch[(abs(a-WEST_SLOPE*b)<1.153)&(abs(b+WEST_SLOPE*a)<2.489)]=0
    for z in WEST_LAMPS:
        x=street_x(z)+7.279
        patch[(xx[i][None,:]-x)**2+(zz[j][:,None]-z)**2<.37**2]=0
    grid[np.ix_(j,i)]=patch
    # Both nets end clear of the running lanes. The remaining walk around
    # each end is at least three metres wide, including the training frame.
    def block(x,z,a,b):
        grid[np.ix_(abs(zz-z)<b,abs(xx-x)<a)]=0
    for z in SCREEN_Z:
        block(SCREEN_X,z,SCREEN_HALF+.16,.34)
    for x,z,(ux,uz) in PRACTICE:
        block(x-.373*uz,z+.373*ux,.999 if ux else .567,.999 if uz else .567)
