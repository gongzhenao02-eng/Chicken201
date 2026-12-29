"""Public walks in metres, X east and Z south. All offsets are estimates."""
from math import cos, pi, sin, sqrt

# The north arcade, west stair and existing south return constrain one
# continuous crest. Breaks are at the planted wall ends, stair and ramp.
# No levelling data is available. Follow the same function under the trees.
STATIONS=((114.,.015),(117.,.047),(122.,.111),(130.,.241),(132.11,.255),
          (135.47,.255),(137.625,.238),(145.,.066),(146.625,.055),(149.,.045))
LEFT=-217.5
RIGHT=-204.625
WEST=(-270.708,-6.25)
# Rectangles partition the asphalt without painting over the planted islands.
# Basis is the tangent/normal pair of the conference building west wall.
AISLES=((7.68,98.82,33.385,39.432),
        (23.45,28.113,18.161,33.385),
        (28.113,95.45,18.161,23.527),
        (89.672,95.45,23.527,33.385),
        (31.277,89.672,13.303,18.161),
        (31.277,89.672,39.432,44.29))
ISLANDS=((28.113,37.666),(47.839,51.661),(61.658,65.363),(75.514,79.336))

def grade(x,z):
    for (a,h),(b,k) in zip(STATIONS,STATIONS[1:]):
        if a<=z<=b:
            top=h+(k-h)*(z-a)/(b-a)
            return .011+(top-.011)*min(1.,max(0.,(x-LEFT)/8.5))
    return .004

def register(data,heights):
    from exterior87.flight import PARK_SPANS
    table=data['iris']['campus']
    # Keep the entry's activity medallion above grade and entirely on dry
    # flags. Leave the interaction and map destination in the same place.
    for row in table.get('orbit',[]):
        if abs(row[0]-158.696)<.01 and abs(row[2]+1.878)<.01:
            row[1:4]=[.064,-.55,.875]
    # Replace just the 12 flat instances of survey37's ib-west run.
    table['fwPath320'][:]=[r for r in table['fwPath320']
                           if not(abs(r[0]+206.35)<.001 and 114.<r[2]<149.)]
    for name,rows in table.items():
        if not name.startswith(('canopy','fwLime','fwFineTree','fw50Wash','ginkgo','grass','fwWell','fwGrate')):continue
        for r in rows:
            x,_,z=r[:3]
            if LEFT<x<RIGHT and 114<z<149:
                r[1]=round(r[1]+grade(x,z)-(.026 if name in ('fwWell','fwGrate') else .004),4)
    # The existing terraced paths and stair heights outside this box stay put.
    for i in range(-870,-818):
        for j in range(456,597):
            x,z=i/4,j/4
            heights[i*8192+j]=round(grade(x,z)*1000)
    # Continue across the thin drainage margin to the two stone planters.
    # The stair strips in innovation65 already own the four central treads.
    for i in (-818,-817):
        for j in range(456,597):
            if not 132.11<=j/4<=135.47:
                heights[i*8192+j]=round(grade(i/4,j/4)*1000)
    for i in range(486,498):
        for j in range(-43,-24):
            heights[i*8192+j]=85
    for i in range(528,791):
        for j in range(-6,137):
            heights[i*8192+j]=63
    for i in range(655,684):
        for j in range(-15,-6):
            heights[i*8192+j]=round(63+16*min(1.,max(0.,(-1.697-j/4)/1.9525)))
    for i in range(-1250,-1040):
        for j in range(18,401):
            x,z=i/4-WEST[0],j/4-WEST[1]
            u,d=(x+6*z)/sqrt(37),(-6*x+z)/sqrt(37)
            if (any(a<=u<=b and c<=d<=e for a,b,c,e in AISLES) or
                (23.527<=d<=33.385 and any(a<=u<=b for a,b in PARK_SPANS))):
                heights[i*8192+j]=72
            elif 33.385<=d<=39.432 and 6.65<=u<=99.85:
                heights[i*8192+j]=round(8+64*min(u-6.65,99.85-u)/1.03)
    for i in range(-1001,-975):
        for j in (-635,-634,-633):
            dz=abs(j/4+158.445)
            heights[i*8192+j]=round(79+73*min(1.,max(0.,(.32-dz)/.23)))

def build():
    from mesh83 import face,Frame
    from flight import PARK_SPANS
    f=Frame((0.,0.),layer='L')
    # Saw-cut stones and a slim drain on the west edge. All runs share
    # exact breakpoints including the turn onto the raised vestibule.
    for (a,_),(b,_) in zip(STATIONS,STATIONS[1:]):
        for l,r,col in ((LEFT,-214.,'858893'),(-214.,-211.5,'858893'),
                        (-211.5,-209.,'858893'),(-209.,-208.13,'858893'),
                        (-208.13,-208.01,'74797a'),(-208.01,-207.95,'4b5050'),
                        (-207.95,-204.84,'898f9f'),(-204.84,RIGHT,'757984')):
            face([(x,grade(x,z),z) for x,z in ((l,a),(l,b),(r,b),(r,a))],col)
        face([(LEFT,grade(LEFT,a),a),(LEFT,.002,a),(LEFT,.002,b),(LEFT,grade(LEFT,b),b)],'858780')
        if a!=132.11:
            # Keep the drainage margin level up to the planter face.
            face([(RIGHT,grade(RIGHT,a),a),(RIGHT,grade(RIGHT,b),b),
                  (-204.18,grade(RIGHT,b),b),(-204.18,grade(RIGHT,a),a)],'767b84')
            face([(-204.18,grade(RIGHT,b),b),(-204.18,.002,b),
                  (-204.18,.002,a),(-204.18,grade(RIGHT,a),a)],'858780')
    for z,_ in (STATIONS[0],STATIONS[-1]):
        for l,r in ((LEFT,-209.),(-209.,-204.18)):
            edge=[(l,.002,z),(l,grade(l,z),z),(r,grade(r,z),z),(r,.002,z)]
            face(edge if z==114. else edge[::-1],'858780')
    # Separate tree grates. Openings leave the trunks at their own datum.
    for x,z in ((-210.609,122.52),(-210.569,137.862),(-209.456,142.23)):
        for l,r,c in ((.67,.84,'92938d'),(.22,.67,'574e3d')):
            for j in range(16):
                p=[]
                for k,rad in ((j,l),(j+1,l),(j+1,r),(j,r)):
                    u,v=x+cos(k*pi/8)*rad,z+sin(k*pi/8)*rad
                    p.append((u,grade(u,v)+(.023 if l>.5 else .014),v))
                face(p,c,'M')
    # The former bridge slab ends at x=124.209, west coping at 124.411.
    for j in range(6):
        f.box(124.298,.004,-10.335+j*.748,.177,.073,.742,'888981')
    # Make the 1.95 m transition from the existing entry mat to the
    # forecourt explicit. Keep both ends off the pool and its coping.
    for i in range(7):
        a=163.6335+i*1.019
        for j in range(3):
            def joint(x,n):
                return (x,.079-.016*n/3,-3.6495+1.9525*n/3)
            face([joint(a,j),joint(a,j+1),joint(a+1.019,j+1),joint(a+1.019,j)],
                 ('a7a79e','b1b0a7','acaba3')[(i+j)%3])
    for x in (163.6335,170.7665):
        edge=[(x,.079,-3.6495),(x,.004,-3.6495),(x,.004,-1.697),(x,.063,-1.697)]
        face(edge if x<167.2 else edge[::-1],'80837d')
    f=Frame(WEST,(1.,6.),'L')
    for a,b,c,d in AISLES:
        f.rect((a+b)/2,(c+d)/2,b-a,d-c,.072,'55595b')
    for a,b in PARK_SPANS:
        f.rect((a+b)/2,28.456,b-a,9.858,.072,'54595c')
    for a,b in ISLANDS:
        for d in (23.59,33.32):
            f.box((a+b)/2,.007,d,b-a,.147,.133,'91958e','b5b7b1')
        for u in (a+.066,b-.066):
            f.box(u,.007,28.455,.131,.147,9.594,'91958e','aeb1ab')
    for d in (13.23,44.37):
        for i in range(39):
            f.box(31.277+(i+.5)*1.497,.006,d,1.489,.134,.159,'929694','b6b6ae')
    for d in (20.844,36.408):
        for j in range(15):
            f.rect(31.86+j*4.1,d,1.81,.1,.083,'d6b96e')
    # Taper both exits into existing ground, independent of the ring road.
    for a,b in ((7.68,6.65),(98.82,99.85)):
        pts=[f.p(u,h,z) for u,h,z in ((a,.072,33.385),(a,.072,39.432),(b,.008,39.432),(b,.008,33.385))]
        face(pts if b>a else pts[::-1],'515659')
    # North lot. Bring the asphalt edge back to the existing end stops,
    # leave the raised spur and the independent speed table unobstructed.
    n=Frame((0.,0.),layer='L')
    for i in range(7):n.rect(-275.5+4.38*i,-167.57,1.83,.093,.09,'cbb170')
    for x in (-277.88,-243.08):
        for i in range(12):
            n.box(x,.005,-175.422+i*1.416,.17,.154,1.405,'878c8b','aeafa8')
    for i in range(4):
        n.rect(-247.1,-165.68+i*1.74,.11,.875,.091,'cbb170')
