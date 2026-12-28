"""AB service elevation, pitch and the paved apron south of the SVB bend.

AB 00:32–00:51, SVB 00:16–00:32 and 校园环路 00:53–01:02. Dimensions
are visual fits to existing metric landmarks, not a measured site survey.
+z is south. Trees and both the stand grid and field maps use the same frame.
"""
from math import atan2, cos, hypot, pi, sin
import numpy as np

# Stone walk between the south fence and double row of trees. The curb
# centres are shared with the field map so that a mip change cannot open
# little pockets of grass between the slabs.
WEST, EAST, NORTH, SOUTH = -117.2, -56.8, -146.8, -94.4
WALK_N, WALK_S = -92.4, -89.2
PITCH = ((WEST,NORTH),(EAST,NORTH),(EAST,SOUTH),(WEST,SOUTH))
GATES = ((-111.4,-108.4),(-67.2,-64.2))
BOLLARDS = ((-50.18,-152.24),(-48.61,-153.46),(-47.04,-154.68),
            (-45.47,-155.90),(-43.90,-157.12))
LAMPS = ((-62.86,-87.55),(-85.02,-87.55),(-106.71,-87.55))
BIKES = ((-103.72,-80.59),(-101.25,-80.59),(-98.78,-80.59))
MOVED = {(-108.275,-75.756):(-108.275,-82.38),
         (-92.606,-73.212):(-92.606,-82.24),
         (-95.713,-76.742):(-98.47,-84.02),
         (-100.76,-76.524):(-101.74,-84.33),
         (-86.408,-76.178):(-81.30,-83.78),
         (-120.165,-92.723):(-120.165,-95.26),
         (-49.62,-148.47):(-49.24,-145.85),
         (-55.25,-152.04):(-58.75,-148.26),
         (-65.374,-148.933):(-68.82,-148.62),
         (-107.73,-148.789):(-106.83,-148.63),
         (-50.295,-109.842):(-49.08,-113.47),
         (-49.983,-115.745):(-49.26,-117.88),
         (-50.801,-92.959):(-59.21,-84.13)}
# Straight stone edging folds into the field at all four corners. The
# pair of trees just outside the east walk grow in separate planting beds.
FIELD_EDGE = ((-118.4,-149.6),(-58.4,-149.6),(-55.2,-146.4),
              (-55.2,-95.6),(-58.4,WALK_N),(-118.4,WALK_N),
              (-122.,-96.),(-122.,-146.))
ISLAND = ((-118.4,WALK_S),(-58.4,WALK_S),(-55.2,-86.),(-55.2,-81.6),
          (-57.2,-79.6),(-118.8,-79.6),(-122.,-82.8),(-122.,-85.6))
SVB_EDGE = ((-41.6,-143.2),(-36.8,-148.),(-22.,-148.),
            (-22.,-101.2),(-38.,-101.2),(-41.6,-104.8))
TREE_STRIP = ((-50.8,-146.4),(-49.6,-147.6),(-48.4,-147.6),
              (-47.2,-146.4),(-47.2,-99.2),(-48.4,-98.),(-50.8,-98.))
SOIL = (FIELD_EDGE,ISLAND,SVB_EDGE,TREE_STRIP)
# Each gate has a flush landing cut out of the verge. Align the saw
# cuts with the 40 cm ground samples and keep the gateposts on turf.
LANDINGS = tuple((a+.2,b-.2) for a,b in GATES)


def ground_masks(grass, road):
    """Set only lawn and asphalt coverage, preserving light and AO channels.

    Samples are at texel centres in site57 (40 cm). The clipped corners
    use signed distance to the actual segments, not a staircase of tiles.
    """
    from PIL import Image
    from campus55 import B13_WALK_Z
    turf,tar=np.array(grass),np.array(road)
    def region(left,top,right,bottom):
        x0,x1=np.rint(1024+2.5*np.array([left,right])).astype(int)
        y0,y1=np.rint(768+2.5*np.array([top,bottom])).astype(int)
        x=(np.arange(x0,x1)[None,:]+.5-1024)*.4
        z=(np.arange(y0,y1)[:,None]+.5-768)*.4
        return x,z,turf[y0:y1,x0:x1],tar[y0:y1,x0:x1]

    def bed(poly):
        p=np.array(poly)
        x,z,g,r=region(*(p.min(0)-.4),*(p.max(0)+.4))
        distance=np.minimum.reduce([((z-b)*(c-a)-(x-a)*(d-b))/hypot(c-a,d-b)
                                    for (a,b),(c,d) in zip(poly,poly[1:]+poly[:1])])
        g[:]=np.maximum(g,np.clip(.5+distance/.4,0.,1.)*255)
        r[distance>=0]=0

    # The survey map still contained a freestanding rectangle of asphalt
    # under fwZebra, plus a triangular island of asphalt beside the bend.
    # Keep both actual loop carriageways and the west access drive.
    for box in ((-123.6,-154.8,-27.2,-79.6),(-124.,-79.6,-72.,-70.4),
                (-56.4,-158.8,-30.,-154.8),(-47.2,-162.,-39.6,-158.8)):
        x,z,g,r=region(*box)
        g[:]=0
        r[:]=0
    x,z,g,r=region(-130.,-152.,-122.,-78.4)
    # Keep the crosswalk clear at the end of the access drive. Its two
    # shoulders flare into the granite, and the other end joins the lane.
    shoulder=np.clip(-z-147.6,0.,1.2)+np.clip(z+80.8,0.,2.4)
    lane=(x>=-127.6)&(x< -124.+shoulder)&(z>=-149.6)
    r[:]=lane*255
    g[(x>=-128.)|(z< -147.6)]=0
    # Keep the B13 pavement through the two-metre verge. The drive itself
    # still follows the lane mask above, including both flared shoulders.
    north,south=B13_WALK_Z
    g[(x< -128.)&(z>=-147.6)&((z<north)|(z>south))]=255
    # Narrow service lane on the building side of the planted median.
    x,z,g,r=region(-128.,-78.4,-74.4,-70.4)
    lane=(z< -73.6)&(x>=-127.6)&(x< -77.2)&(x-z<-.8)
    r[:]=lane*255
    g[:]=0
    for boundary in SOIL:bed(boundary)
    for x0,z0,x1,z1 in ((-105.6,-81.6,-97.2,-79.6),(-50.8,-112.4,-47.2,-108.4),
                          *((a,c,b,d) for a,b in LANDINGS
                            for c,d in ((-149.6,NORTH),(SOUTH,WALK_N)))):
        x,z,g,r=region(x0,z0,x1,z1)
        g[:]=0
    return Image.fromarray(turf),Image.fromarray(tar)


def register(rules):
    # Web118 (3dbd10c) opened these 19 cells only when the detailed
    # outdoor grid arrived. They are absent from the diff between the
    # two startup grids. The new tree trunks and west fence occupy them.
    # Recover only these old stands, never a whole square around a tree.
    legacy=((370,680,680),(370,747,747),(386,674,674),(393,840,841),
            (415,841,841),(428,673,673),(449,841,841),(450,841,841),
            (475,673,673),*((y,677,677) for y in range(474,480)),
            (506,723,723),(507,723,723),(507,771,771))
    history=rules['siteRecovery77']
    recorded=set(map(tuple,history))
    history.extend(list(row) for row in legacy if row not in recorded)
    table=rules['iris']['campus']
    table['fwZebra'][:]=[row for row in table['fwZebra'] if (row[0],row[2])!=(-46,-144)]
    for k in ('canopy4','canopy0','fw50Wash'):
        for row in table[k]:
            key=row[0],row[2]
            if key in MOVED:row[0],row[2]=MOVED[key]
    for key in ('grass','v41Meadow57Sward','v41Meadow57Sorrel','v41Meadow57Liriope'):
        def keep(row):
            x,_,z=row[:3]
            return not ((-124.<x< -54. and -80.<z< -70.) or
                        (-124.<x< -54. and -93.4<z< -88.8) or
                        (-124.<x< -34. and -154.<z< -149.3) or
                        (-51.3<x< -41.4 and -150.<z< -98.5) or
                        (WEST<x<EAST and NORTH<z<SOUTH))
        table[key][:]=[row for row in table[key] if keep(row)]
    # Keep the placement pass repeatable when a preview is rebaked.
    def add(k,x,z,scale=1.,yaw=0.,y=0.):
        p=[round(x,4),y,round(z,4),scale,yaw]
        if p not in table[k]:table[k].append(p)
    for x,z in LAMPS:add('fwWhiteLamp',x,z,.85,1.571)
    for i,(x,z) in enumerate(BIKES):
        add('rack',x,z,.94)
        if i!=1:add('bicycle',x-.21,z-.22,.95,.25+i*.14)
    # The bicycle bays seen at 00:36 face the service road, behind
    # the hedge. They do not extend across the walkway to the pitch.
    for a,b in ((-118.6,-106.5),(-104.5,-91.),(-89.,-76.),(-73.,-58.8)):
        n=round((b-a)/3.22)
        for j in range(n):
            add('v38Hedge',a+(j+.5)*(b-a)/n,-86.55,round((b-a)/n/3.66,3),pi*(j%2))


def barriers():
    for z in (NORTH,SOUTH):
        start=WEST
        for a,b in GATES:
            yield (start,z),(a,z),1.42
            start=b
        yield (start,z),(EAST,z),1.42
    for x in (WEST,EAST):
        yield (x,NORTH),(x,-134.8),2.15
        yield (x,-134.8),(x,-106.4),5.25
        yield (x,-106.4),(x,SOUTH),2.15


def collision(grid,anchor,scale,table):
    u,v,e,s=anchor
    def rect(left,top,right,bottom,value):
        x0,x1=np.rint(u+(np.array([left,right])-e)*scale).astype(int)
        y0,y1=np.rint(v+(np.array([top,bottom])-s)*scale).astype(int)
        grid[y0:y1+1,x0:x1+1]=value
    # The old stand map had isolated 3 m squares for a handful of trees
    # only. Their centres predate the planting pass. Restore those squares,
    # then stamp the actual stems, including the ones flanking the gates.
    for x,z in ((-115.91,-150.42),(-84.33,-150.42),(-65.68,-150.42),
                (-55.15,-152.10),(-119.26,-141.09),(-119.74,-121.48),
                (-118.78,-98.52),(-39.36,-138.22),(-38.89,-127.70),
                (-38.41,-110.95),(-50.85,-110.95),(-95.34,-83.69),
                (-72.37,-83.69),(-110.65,-83.21),(-86.25,-76.99)):
        rect(x-1.5,z-1.7,x+1.5,z+1.7,1)
    for name in ('canopy0','canopy4','canopy5'):
        for x,_,z,*_ in table[name]:
            if -123.<x< -37.4 and -150.<z< -79.55:
                rect(x-.23,z-.23,x+.23,z+.23,0)
    for x,z in (*BOLLARDS,*LAMPS):
        rect(x-.19,z-.19,x+.19,z+.19,0)
    for x,z in BIKES:rect(x-1.14,z-.43,x+1.14,z+.34,0)
    for (x,z),(a,b),_ in barriers():rect(x-.14,z-.14,a+.14,b+.14,0)
    # Short goal returns only. The ball mouth and both pairs of gates stay open.
    for x,side in ((-114.2,-1),(-59.8,1)):
        back=x+side*1.39
        rect(back,-123.55,back,-117.65,0)
        for z in (-123.55,-117.65):rect(min(x,back),z,max(x,back),z,0)


def edging(f,points,closed=True,h=.077,w=.158):
    """Segmented granite coping. Its top is a few cm above the walk."""
    for (x,z),(a,b) in zip(points,points[1:]+points[:int(closed)]):
        g=f.sub(x,z,atan2(b-z,a-x))
        length=hypot(a-x,b-z)
        g.box(length*.5,0,0,length+.008,h,w,'787c76','b6b5ae')
        n=max(1,round(length/1.2))
        for j in range(1,n):g.rect(length*j/n,0,.014,w+.001,h+.002,'737573','F')


def fence(f):
    from mesh83 import face
    posts={}
    for a,b,height in barriers():
        x,z=a
        u,v=b
        length=hypot(u-x,v-z)
        n=round(length/(3.56 if height>3. else 2.62))
        g=f.sub(x,z,atan2(v-z,u-x))
        # An analytic, filtered wire pattern on the open panels avoids
        # thousands of subpixel triangles (and the solid wall they cast).
        face([g.p(s,y,0) for s,y in ((0,.135),(length,.135),(length,height-.045),(0,height-.045))],
             'ffffff','M_PitchMesh',2)
        for j in range(n+1):
            p=(round(x+(u-x)*j/n,4),round(z+(v-z)*j/n,4))
            posts[p]=max(posts.get(p,0.),height)
        for y in (.119,height-.056):
            g.box(length*.5,y,0,length,.042,.047,'325248','537767')
        if height>2.2:
            for h in (1.42,3.45):
                g.box(length*.5,h,0,length,.028,.026,'42695c',layer='M')
            for start,end in ((0,1),(n,n-1)):
                g.beam((length*start/n,.14,0),(length*end/n,3.45,0),.045,'426656',layer='M')
    for (x,z),height in posts.items():
        r=.057 if height>2.2 else .038
        f.post(x,z,.028,height,r,'305246',8)
        f.post(x,z,height+.028,.028,r*1.09,'789586',8,layer='M')
        f.box(x,0,z,.215,.105,.215,'8e9187','abab9f',layer='M')
    # Edge trim at the gate lets grass meet the path without growing
    # through the first fence post. Leave the low openings free of rails.
    for z in (NORTH,SOUTH):
        for a,b in GATES:
            for x in (a,b):f.box(x,.91,z,.096,.23,.096,'b6c0b8',layer='M')


def field(f):
    from mesh83 import face
    z=-120.6
    # Small sided pitch. Paint sits on the same flat turf, below the
    # hardware, and uses a low contrast off-white in winter.
    ink='cbcbb7'
    for y in (z-19.5,z+19.5):f.rect(-87,y,54.48,.078,.018,ink,'M')
    for x in (-114.2,-87,-59.8):f.rect(x,z,.078,39.,.018,ink,'M')
    for j in range(48):
        face([(-87+r*cos(a*pi/24),.018,z+r*sin(a*pi/24))
              for r,a in ((5.18,j),(5.18,j+1),(5.26,j+1),(5.26,j))],ink,'M')
    for x,side in ((-114.2,-1),(-59.8,1)):
        for end in (-1,1):
            f.rect(x-side*3.8,z+end*8.2,7.6,.078,.018,ink,'M')
            f.post(x,z+end*2.95,0,2.24,.055,'d6d8ce',8)
            for y,h in ((.083,.083),(2.24,1.63)):
                f.beam((x,y,z+2.95*end),(x+side*1.39,h,z+2.95*end),.051,'c2c7bc',layer='M')
        f.rect(x-side*7.6,z,.078,16.46,.018,ink,'M')
        for y,dx in ((2.24,0.),(1.63,1.39),(.083,1.39)):
            f.box(x+dx*side,y,z,.09,.09,5.95,'dadad2')
        for j in range(29):
            f.box(x+1.39*side,.08,z+(j-14)*.21,.012,1.55,.012,'d4d4c8',layer='F')
        for j in range(8):
            f.box(x+1.39*side,.24+j*.184,z,.012,.012,5.95,'d4d4c8',layer='F')


def corner(f):
    # The two crossings themselves are built in curb84 using its spline,
    # lowered kerbs and actual road width. No paint on the courtyard slabs.
    for x,z in BOLLARDS:
        f.post(x,z,0,.075,.172,'706f68',10)
        f.post(x,z,.075,.662,.095,'656966',12)
        for h in (.49,.624):f.post(x,z,h,.046,.098,'d6d3bb',12,layer='M')
        f.post(x,z,.737,.038,.104,'a0a19a',12,.075)
    g=f.sub(-49.68,-151.49,atan2(-1.22,1.57))
    g.box(3.98,.006,0,8.32,.018,.15,'4b504d','5a605c',layer='M')
    for i in range(110):g.rect(i*.075,0,.019,.144,.027,'929891','F')
    # The offset between the road-edge crossing and the long straight
    # footpath is a fan of pale granite, with a tactile warning course.
    for z in (-166.29,-165.98):
        for x in (-45.62,-45.32):
            f.rect(x,z,.298,.298,.129,'bb985f','M')


def build():
    from mesh83 import Frame
    f=Frame((0,0),layer='L')
    # Wrap the verge around the four landings without blocking the gates.
    for z,inner,direction in ((-149.6,NORTH,1),(WALK_N,SOUTH,-1)):
        for a,b in LANDINGS:
            for x in (a,b):edging(f,((x,z),(x,inner)),False)
            f.rect((a+b)*.5,inner-.09*direction,b-a,.181,.014,'979b92','M')
        edging(f,((LANDINGS[0][1],z),(LANDINGS[1][0],z)),False)
    edging(f,((LANDINGS[1][1],-149.6),)+FIELD_EDGE[1:5]+((LANDINGS[1][1],WALK_N),),False)
    edging(f,((LANDINGS[0][0],WALK_N),)+FIELD_EDGE[5:]+FIELD_EDGE[:1]+((LANDINGS[0][0],-149.6),),False)
    edging(f,ISLAND[:5]+((-97.2,-79.6),(-97.2,-81.6),(-105.6,-81.6),(-105.6,-79.6))+ISLAND[5:])
    edging(f,SVB_EDGE[3:]+SVB_EDGE[:3],False)
    edging(f,TREE_STRIP[:4]+((-47.2,-112.4),(-50.8,-112.4),TREE_STRIP[0]),False)
    edging(f,((-47.2,-108.4),)+TREE_STRIP[4:]+((-50.8,-108.4),(-47.2,-108.4)),False)
    fence(f)
    field(f)
    corner(f)
