"""Entrance screen, carved coping, raised type and three campus standards."""
from geometry import *
import pavilions
CENTER=(166.1,0,172.39)
HALF=28.50
REACH=10.10
THICKNESS=.31
HIGH=2.397
LOW=1.697
PITCH=1.93
FLAGTOP=12.25
FLAG_Z=-3.88
GRADE=.124
CROWN=(124,117,101)
KEY=(56,49,39)
LIGHT=(185,177,161)
POLISHED=(189,190,185)
# Four groups of rough cut stone from the camera-facing face of the wall.
QUARRY=[(190,133,88),(159,84,55),(132,64,44),(194,172,148),(204,187,164),
        (163,149,132),(189,177,158),(183,167,135),(137,74,49),(164,144,117),
        (208,196,175),(154,117,96),(203,199,185),(120,105,87),(145,109,79),
        (182,167,136),(145,138,123),(161,132,103),(142,74,41),(194,167,128)]

def improve_caps(points,triangles):
    """Flip long narrow diagonals of the lettering without moving its outline."""
    out=[tuple(t) for t in triangles]
    def area(i,j,k):
        a,b,c=points[i],points[j],points[k]
        return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    for iteration in range(4):
        edges={};changed=False
        for ix,t in enumerate(out):
            for a,b,c in zip(t,(t[1],t[2],t[0]),(t[2],t[0],t[1])):
                edges[(a,b)]=(c,ix)
        done=set()
        for (a,b),(c,i) in edges.items():
            if (b,a) not in edges or i in done:continue
            d,j=edges[(b,a)]
            if j in done:continue
            prev=min(area(a,b,c),area(b,a,d))
            alt=min(area(c,d,b),area(d,c,a))
            if prev<.00008 and alt>max(1.12*prev,.000002):
                out[i],out[j]=(c,d,b),(d,c,a)
                done.update((i,j));changed=True
        if not changed:break
    return out

def relief(target,glyphs,l,r,y,h,z,depth,color,kind):
    points=[p for group in glyphs for paths,tris in group for path in paths for p in path]
    left,bottom=map(min,zip(*points));right,top=map(max,zip(*points))
    def point(p,d):
        return (lerp(l,r,(p[0]-left)/(right-left)),lerp(y-h/2,y+h/2,(p[1]-bottom)/(top-bottom)),z+d)
    for group in glyphs:
        for paths,tris in group:
            points=[p for path in paths for p in path]
            for tri in improve_caps([point(p,0) for p in points],tris):
                face=[point(points[i],depth) for i in tri]
                if mag(cross(sub(face[1],face[0]),sub(face[2],face[0])))<1e-9:continue
                target.face(face,kind,color,(0,0,1))
            for path in paths:
                # The back of each letter is fixed into the ashlar.
                for a,b in zip(path,path[1:]+path[:1]):
                    # Short angled returns support the raised bronze above
                    # individual quarry faces, including deep mortar joints.
                    n=(b[1]-a[1],a[0]-b[0],0)
                    rear=(.0024,.0024,-.006)
                    target.face([vadd(point(a,0),rear),vadd(point(b,0),rear),point(b,.030),point(a,.030)],
                                kind,tint(color,.54),n,ao=(.45,.45,.67,.67))
                    target.face([point(a,.030),point(b,.030),point(b,depth),point(a,depth)],
                                kind,tint(color,.726),n,ao=(.67,.67,.94,.94))
def emblem(target,x,y,w,z):
    # Two overlapping blue fields and a pale upper peak. The logomark
    # geometry is entirely local. No pixels from the campus shots are used.
    def P(x1,y1,t):return (x+x1*w,y+(y1-.42)*w,z+t)
    width=.5;a=.866;d=.061
    def arc(t):return .05+sqrt(max(0,.365**2-(.365*t)**2))
    for side,rgb in [(-1,(47,89,114)),(1,(32,29,83))]:
        def vertex(t):return P(side*width*t,arc(1.-t)*(.87-.23*t),d)
        def peak(t):return P(side*width*t,a*(1-t),d)
        center=P(0,.12,d)
        prev=vertex(0)
        cut=.0
        for i in range(1,501):
            if peak(i/500)[1]<=vertex(i/500)[1]:
                cut=i/500;break
        for i in range(1,13):
            t=cut*i/12
            cur=vertex(t);tip=peak(0)
            target.face([tip,cur,prev],EMBLEM,(145,201,189),(0,0,1))
            bottom=P(side*width*t,0,d)
            prior=P(side*width*cut*(i-1)/12,0,d)
            target.face([prev,cur,bottom,prior],EMBLEM,rgb,(0,0,1))
            prev=cur
        target.face([prev,P(side*width*cut,0,d),P(side*width,0,d)],EMBLEM,rgb,(0,0,1))
        for u,v in [((side*width,0),(0,a)),((0,0),(side*width,0))]:
            target.face([P(*u,0),P(*v,0),P(*v,d),P(*u,d)],TYPE,KEY,(side*.7,.5 if v[1] else -1.,0))
def wall():
    body=Batch('Entrance.Stone','entry','body',CENTER)
    typeface=Batch('Entrance.Inscription','entry','sign',CENTER)
    body.part('Bedded masonry')
    rng=random.Random(8997)
    r=REACH
    # The central screen stands three courses above the two flanking walls.
    h=(HIGH-.069)/11
    for i in range(11):
        y0=.012+i*h;y1=.012+(i+1)*h
        if i<8:L=HALF;U=HALF
        else:
            L=r+(11-i)*h*1.04;U=r+(10-i)*h*1.04
        left=-L
        while left<L-.001:
            right=left+rng.choice([.247,.323,.372,.454,.512,.619,.68,.785,.893])*(.54 if left==-L and i%2 else 1)
            if left==-L and L!=U:right=max(right,-U+.1)
            if L-right<.29:right=L
            dye=rng.choice(QUARRY)
            # Sloping end blocks are cut to follow the coping.
            a=left if left!=-L else -U
            b=right if right!=L else U
            side=.0032
            for sign in (-1,1):
                surface=sign*(THICKNESS+rng.uniform(.000,.015))
                points=[(left+side,y0+side,surface),(right-side,y0+side,surface),
                        (b-side,y1-side,surface),(a+side,y1-side,surface)]
                body.face(points,ASHLAR,dye,(0,0,sign),ao=(.865,.86,1.,1.))
                for k in range(4):
                    v1=points[k];v2=points[(k+1)%4]
                    body.face([v1,v2,(v2[0],v2[1],sign*.293),(v1[0],v1[1],sign*.293)],ASHLAR,tint(dye,.86),
                              [(0,-1,0),(1,0,0),(0,1,0),(-1,0,0)][k])
            left=right
    def course(a,b,u,v):
        """Dark pointing behind the blocks, with separate bevelled top stone."""
        for sign in (-1,1):
            body.face([(a,-.02,sign*.298),(b,-.02,sign*.298),(b,v,sign*.298),(a,u,sign*.298)],
                      REVEAL,(69,61,53),(0,0,sign))
            body.face([(a,u-.012,sign*.364),(b,v-.012,sign*.364),(b,v+.053,sign*.364),(a,u+.053,sign*.364)],
                      CORNICE,CROWN,(0,0,sign),ao=(.76,.76,1,1))
            body.face([(a,u+.053,sign*.364),(b,v+.053,sign*.364),(b,v+.062,sign*.354),(a,u+.062,sign*.354)],
                      CORNICE,(156,150,138),UP)
            body.face([(a,u-.012,sign*.364),(b,v-.012,sign*.364),(b,v-.012,sign*.293),(a,u-.012,sign*.293)],
                      REVEAL,KEY,DOWN)
        body.face([(a,u+.062,-.354),(b,v+.062,-.354),(b,v+.062,.354),(a,u+.062,.354)],CORNICE,CROWN,UP)
    body.part('Sloped coping')
    s=REACH+h*3*1.04
    top=.012+11*h;low=.012+8*h
    course(-r,r,top,top)
    for sign in [-1,1]:
        course(sign*r,sign*s,top,low);course(sign*s,sign*HALF,low,low)
        x=sign*HALF
        body.face([(x,-.02,-.316),(x,-.02,.316),(x,low-.012,.316),(x,low-.012,-.316)],ASHLAR,(151,136,117),(sign,0,0))
        body.face([(x,low-.012,-.364),(x,low-.012,.364),(x,low+.062,.364),(x,low+.062,-.364)],CORNICE,CROWN,(sign,0,0))
    inscription=json.loads((HERE/'inscription.json').read_text())
    typeface.part("Chinese inscription")
    relief(typeface,inscription['chinese'],-.71*r,-.09*r,1.531,.997,.301,.092,KEY,TYPE)
    typeface.part("English inscription")
    relief(typeface,inscription['english'],-.048*r,.853*r,1.427,.498,.301,.085,KEY,TYPE)
    typeface.part("Enamel emblem")
    emblem(typeface,-.827*r,1.539,1.179,.319)
    # Thin water film over a falling tiled plane. The original polished
    # continent relief and the jets are lifted onto this plane by the client.
    body.part("Granite cascade")
    front=189.78-CENTER[2];back=179.48-CENTER[2]
    def surface(a,ha,b,hb,w,k,dye):
        body.face([(-w-.04,ha,a),(w-.04,ha,a),(w-.04,hb,b),(-w-.04,hb,b)],k,dye,UP)
    hi=.075+GRADE*(front-back)
    # F206/236/263 and F325/353/383: the dark slab is wider than
    # the middle field. Two longitudinal stone side channels flank
    # the warm wet granite. Keep the outlets and outer slopes intact.
    surface(back,hi,front,.075,19.70,CASCADE,(162,148,127))
    for sign in (-1,1):
        def flank(x0,x1,level,dye):
            a,b=sign*x0-.04,sign*x1-.04
            body.face([(a,hi+level,back),(b,hi+level,back),
                       (b,.075+level,front),(a,.075+level,front)],SLATE,dye,UP)
        flank(17.038,17.119,.011,(178,155,112))
        flank(17.119,17.274,.012,(68,63,51))
        flank(17.274,17.341,.012,(159,146,115))
        flank(17.341,19.699,.009,(66,69,70))
    # A narrow transverse slot just below the head of the fall.
    surface(back+.126,hi-.006,back+.279,hi-.024,17.041,REVEAL,(52,47,39))
    surface(back+.283,hi-.024,back+.332,hi-.030,17.041,CORNICE,(160,139,99))
    surface(front,.075,front+.155,.067,20.66,SLATE,(107,108,99))
    surface(front+.155,.067,front+.202,.053,20.66,REVEAL,(63,66,62))
    surface(front+.202,.053,front+.264,.076,20.66,SLATE,(134,133,129))
    surface(front+.264,.076,front+1.43,.061,20.66,PLAZA,(161,158,147))
    surface(front+1.43,.061,front+3.55,.06,20.66,PLAZA,(130,130,124))
    surface(front+3.55,.06,front+4.44,.053,20.66,PLAZA,(161,157,150))
    surface(front+4.44,.053,pavilions.DRIVE['apron'],.054,20.66,SLATE,(140,138,131))
    surface(back-.15,hi+.012,back,hi,19.70,SLATE,(123,119,111))
    surface(back-3.55,.053,back-.15,hi+.012,19.70,PLAZA,(121,111,99))
    surface(.34,.053,back-3.55,.053,20.66,PLAZA,(159,158,148))
    for side in [-1,1]:
        x=-.04+side*19.70;edge=x+.17*side;low=x+.96*side
        # Canted spillway returns. The fall at either end stays inside the old lawn.
        for a,ha,b,hb in [(back-3.55,.053,back-.15,hi+.012),(back-.15,hi+.012,back,hi),(back,hi,front,.075)]:
            body.face([(x,ha,a),(x,hb,b),(edge,hb-.005,b),(edge,ha-.005,a)],SLATE,CROWN,UP)
            body.face([(edge,ha-.005,a),(edge,hb-.005,b),(low,.044,b),(low,.044,a)],PLAZA,(132,129,123),UP)
            body.face([(low,.044,a),(low,.044,b),(low,-.05,b),(low,-.05,a)],SLATE,CROWN,(side,0,0))
    body.part('Inground plaza lights')
    for i in range(-11,12):
        x=i*1.66
        body.lathe((x,.063,front+2.42),UP,[(.098,0,None,None),(.086,.005,GRILLE,KEY),
                   (.077,.006,STAFF,POLISHED),(.069,.007,GRILLE,CROWN),(0,.008,LENS,(151,150,143))],12)
    flags=Batch('Entrance.Standards','entry','body',CENTER)
    for i in (-1,0,1):
        x=PITCH*i
        z=FLAG_Z
        height=FLAGTOP
        flags.part('Mast '+str(i+2))
        flags.lathe((x,0,z),UP,[(.222,-.042,None,None),(.222,.101,CORNICE,KEY),
                 (.195,.133,STAFF,POLISHED),(.141,.148,STAFF,LIGHT),(.134,.437,STAFF,(142,144,143)),
                 (.095,.506,STAFF,POLISHED),(.065,.519,STAFF,CROWN),(.032,height,STAFF,(196,201,200)),
                 (.047,height+.039,STAFF,LIGHT),(.064,height+.072,STAFF,POLISHED),
                 (.048,height+.116,STAFF,LIGHT),(0,height+.136,STAFF,POLISHED)],12)
        flags.part('Halyards '+str(i+2))
        for y in [height-.072,height-1.183]:
            flags.lathe((x,y,z),UP,[(.056,-.014,None,None),(.056,.014,STAFF,KEY),(.041,.015,STAFF,LIGHT)],8)
            flags.box(x+.076,y,z,.071,.026,.027,STAFF,KEY)
        flags.part('Flag '+str(i+2))
        # The fixed and free ends share a material. The hoist is motionless.
        def point(u,v):
            t=4.9*u+1.8*i
            side=(.113*sin(1.32*t-.95*v)+.033*sin(12.5*u+v*2.4+i))*u
            return (x+.089+1.792*u,height-.069-1.107*v-.095*u*u+.028*sin(t+v)*u,z+side)
        for row in range(12):
            for col in range(32):
                tex=[(col/32,row/12),((col+1)/32,row/12),((col+1)/32,(row+1)/12),(col/32,(row+1)/12)]
                flags.face([point(u,v) for u,v in tex],BANNER,(64,58,128),(0,0,1),ao=tex)
def build():
    wall()
    checkpoints=pavilions.lay_out(CENTER)
    return dict(approach=checkpoints,drive=pavilions.DRIVE,center=CENTER,half=HALF,high=HIGH,flat=REACH,low=LOW,
                flag=FLAGTOP,pitch=PITCH,flagZ=FLAG_Z,grade=GRADE,relief=json.loads((HERE/'map-heights.json').read_text()))
