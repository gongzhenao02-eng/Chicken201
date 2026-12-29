"""The link from the track through the C planting bed (3860–3882).

The shot starts facing the two low red rooms. Turning towards the track
reveals the side of the stone edge and a separate line of dark slabs.
The column, service wall and broad leaves fix the direction of the turn.
"""
from math import sin,cos,pi
from random import Random
from detail67 import Plane,box,tile,paving
from survey_parts52 import hedge,tone
from study69 import OCHRE,COPPER

# Cell centres in east/south metres. Use the same surfaces for the stone,
# soil imprint, avatar feet and walks, including between the stepping stones.
CUT=259.526
NEAR=-144.016
FAR=-154.043
EAST=267.648
EDGE=246.823
WALK=3.212
BORDER=((247.059,CUT-.548),(CUT+.548,267.443))


def surfaces(lawn,street,uv):
    def rect(l,r,b,f,grass):
        lawn.rectangle((uv(l,b),uv(r,f)),255 if grass else 0)
        street.rectangle((uv(l,b),uv(r,f)),0)
    rect(EDGE,267.63,-153.98,NEAR,True)
    rect(235.,EAST,NEAR,NEAR+WALK,False)
    rect(233.21,236.114,-145.738,NEAR+.47,False)
    rect(CUT-.461,CUT+.461,FAR,NEAR,False)
    rect(CUT-.794,263.882,-157.313,-155.674,False)


def blocks(mask,x,z):
    # The old diagonal and its sign were still stamped into the stand
    # grid beside the red room. Keep its wall and door approach intact.
    mask[(x>=233.21)&(x<=EAST)&(z>=NEAR)&(z<NEAR+WALK)]=1
    mask[(x>=233.226)&(x<235.584)&(z>=-145.473)&(z<NEAR+.116)]=1
    mask[(x>EDGE)&(x<EAST)&(z<NEAR)&(z>-153.935)]=0
    mask[(abs(x-CUT)<.623)&(z>=-156.817)&(z<=NEAR+.187)]=1
    mask[(x>=CUT-.452)&(x<264.981)&(z>=-157.324)&(z<=-155.679)]=1
    mask[(x>264.453)&(x<267.796)&(z>=-157.255)&(z<-155.696)]=1
    for u,v in ((262.337,-154.981),(262.337,-158.151),(265.291,-152.518),(266.69,-154)):
        mask[(x-u)**2+(z-v)**2<.459**2]=0


def heights(grid):
    for i in range(928,1076):
        for j in range(-631,-555):
            x,z=i*.25,j*.25
            y=None
            if 233.22<x<EAST and NEAR<=z<=NEAR+WALK:y=51
            if 233.292<x<235.225 and -146.28<z<NEAR:y=54
            if abs(x-CUT)<.52 and -156.779<=z<=NEAR:y=65
            if CUT-.584<x<EAST and -157.302<=z<=-155.681:y=64
            if y is not None:grid[i*8192+j]=y


def ledge(s,x0,x1,z):
    # 3857–59, 3860. A slot between feet is visible below each cap.
    count=max(1,round((x1-x0)/1.412))
    span=(x1-x0)/count
    for j in range(count):
        x=x0+(j+.5)*span
        box(s,'bdbbb3',x,.171,z,span-.008,.089,.196)
        box(s,'c9c7bf',x,.216,z,span-.011,.008,.183)
    for j in range(count+1):
        x=x0+.081+(x1-x0-.162)*j/count
        box(s,'878781',x,.08,z,.143,.116,.148)


def path(S,put):
    s=S()
    a=Plane(s,0,0,0,1)
    # The room ends at 246.8. Leave the whole entrance clear right
    # through to the junction with the outer walk beside the track.
    paving(a,(EAST+233.24)/2,NEAR+WALK/2,EAST-233.24,WALK,.051,1.232,.456,c='c2c1bb')
    paving(a,234.36,-144.884,2.24,1.734,.052,.542,.844,c='c2c1bb')
    for l,r in BORDER:ledge(s,l,r,NEAR-.117)
    ledge(s,247.059,265.185,NEAR+WALK+.112)
    # Continuous pale cap across the narrow opening, seen looking
    # down in 3882. It sits flush so feet do not step onto a barrier.
    box(s,'c2c2b9',CUT,.055,NEAR-.117,1.091,.036,.194)
    # A circular inspection lid at the foot of the path, flush with the
    # adjoining slabs. No barrier across the opening to the running track.
    for r,y,c in ((.324,.054,'454b49'),(.311,.058,'808079'),(.28,.061,'646660')):
        s.disk(c,254.293,y,-141.827,r,.004,n=28)
    for i in range(-5,6):
        tile(s,'92938d',254.293,.065,-141.827+i*.043,.522*(1.-.024*i*i),.013)
    put('fw69CApproach',s,250.,-142.4,28)
    # Cast shadows onto white stone chips between the narrow grey treads.
    s=S()
    rng=Random(3882)
    count=21
    step=(NEAR-FAR)/count
    box(s,'918979',CUT,.025,(NEAR+FAR)/2,.937,.047,NEAR-FAR)
    for j in range(count):
        z=NEAR-(j+.5)*step
        box(s,('868786','7e7e80','838585')[j%3],CUT,.044,z,.875,.052,step-.132)
        tile(s,'949597',CUT,.071,z+.5*step-.073,.853,.009)
        v=z-.5*step+.014
        for r in range(3):
            for c in range(20):
                x=CUT+(c-9.5)*.044+rng.uniform(-.007,.007)
                length=rng.uniform(.016,.031)
                z0=v+r*.043+rng.uniform(-.008,.008)
                d=rng.uniform(.015,.027)
                h=rng.uniform(.054,.067)
                col=rng.choice(('dedace','bab8a6','ebe6d6','c0baac','d7d0bb'))
                # A low convex chip rather than a horizontal white stripe.
                s.facet([(x-length,.046,z0),(x,.046,z0+d),(x+length,.046,z0),(x,.046,z0-d),
                         (x+.003,h,z0-.003)],
                        [tone(col,gain) for gain in (.74,.81,.93,.91,1.091)],
                        [(0,1,4),(1,2,4),(2,3,4),(3,0,4)])
    # The opposite end runs behind the piers on a fine exposed-aggregate
    # surface. The short side aisle uses contrasting basketweave pavers.
    box(s,'a69f93',CUT,.03,-154.86,1.349,.068,1.644)
    box(s,'a39d91',261.371,.029,-156.49,5.033,.069,1.615)
    for j in range(18):
        for k in range(7):
            x=264.012+j*.211
            z=-157.137+k*.211
            for m in (-1,1):
                if (j+k)%2:tile(s,'8e8d83',x+.0528*m,.065,z,.102,.208)
                else:tile(s,'a29f94',x,.065,z+.0528*m,.208,.102)
    put('fw69CSlabs',s,CUT,-149.86,28)


def palmate(s,root,t,r,c):
    # 3882 close-up: radial, glossy palmate leaves with five to nine
    # lobes, v-shaped sinuses, folded midrib and a drooping margin.
    x,y,z=root
    def polar(u,h):
        return (x+r*h*cos(u),y+r*(.19*h-.51*h*h),z+r*h*sin(u))
    points=[root];colours=[tone(c,1.137)]
    faces=[]
    for i in range(15):
        angle=t+(i-7)*.299
        size=(.998-.067*abs(7-i))*(.467 if i%2==0 else 1.)
        points.append(polar(angle,size))
        colours.append(tone(c,.761+.16*sin(angle)+(.191 if i%2 else 0)))
        if i:faces.extend(((0,i+1,i),(0,i,i+1)))
    s.facet(points,colours,faces)
    for i in (-4,0,4):
        u=t+i*.299
        s.leaf('99a264',root,u,r*(.82-.051*abs(i)),-.116*r,.005,.004)


def flowering(s,x,z,rng,low):
    for j in range(5 if low else 23):
        t=j*2.399
        y=rng.uniform(.399,.796)
        p=x+.311*cos(t),y,z+.304*sin(t)
        if low:s.leaf('465929',p,t,.254,-.042,.112)
        else:
            s.reed('6b6c37',(x,.052,z),p,.008,4)
            palmate(s,p,t,rng.uniform(.237,.393),rng.choice(('405025','4e612f','36512c','637043')))
    if low:return
    for j in range(3):
        ang=j*2.399
        p=x+.115*cos(ang),rng.uniform(.823,1.024),z+.115*sin(ang)
        s.reed('9d974f',(x,.378,z),p,.009,4)
        for k in range(5):
            t=k*2.399
            bud=(p[0]+.081*cos(t),p[1]+.028*sin(k*3.913),p[2]+.091*sin(t))
            s.reed('b0aa77',p,bud,.004,4)
            s.blob(('c6b98b','d0c99b','c0be93')[k%3],bud,(.028,.029,.028),5,2)
            for m in range(6):
                s.leaf('eee6be',bud,2.4*m,.046,.006+.024*(m%2),.008)


def borders(S,put,flat):
    # 3880–82. The yellow-green margin, silver grass, woody shrubs
    # and palmate leaves sit at different distances from the walk.
    # Keep the basketweave exit free. The older hedge crossed it.
    for k in ('fwBorder0','fwBorder1','fw43Root1','fw43Root0'):
        flat[k][:]=[p for p in flat[k] if not (263.885<p[0]<267.615 and -158.46<p[2]<-154.32)]
    for k in ('grass','fw43Root1','fw43Root0'):
        flat[k][:]=[p for p in flat[k] if not(247.<p[0]<267.5 and -155.<p[2]<-140.22)]
    for low in (True,False):
        s=S();rng=Random(3878)
        for l,r in BORDER:
            box(s,'5c543d',(l+r)/2,.02,-148.906,r-l,.039,9.244)
            hedge(s,(l+.48,NEAR-.91),(r-.463,NEAR-.91),1.064,.479,3876,OCHRE,low)
            hedge(s,(l+.425,-148.87),(l+.425,-151.987),.963,.471,3880,COPPER,low)
        # Short woodland groundcover gives way to tall, strap-shaped
        # leaves towards the north. Each blade bends over its own stem.
        for j in range(5 if low else 22):
            x=260.485+.07*sin(1.92*j);z=-145.889-7.21*j/(4 if low else 21)
            for k in range(6 if low else 19):
                u=2.399*k+.637*j
                h=rng.uniform(.285,.591)*(.56+.062*abs(z+145.889))
                l=rng.uniform(.27,.377)
                a,b=cos(u),sin(u)
                t0=(x,.059,z)
                t1=(x+a*l*.31,.06+h,z+b*l*.31)
                t2=(x+a*l,.037+h*.611,z+b*l)
                colour=('637037','798947','a1a858','666f41')[k%4]
                pts=[t0,(t1[0]-.026*b,t1[1],t1[2]+.026*a),
                     (t1[0]+.026*b,t1[1],t1[2]-.026*a),t2]
                s.facet(pts,[tone(colour,t) for t in (.53,1.22,.891,.954)],
                        [(0,1,2),(1,3,2),(0,2,1),(1,2,3)])
        for k in range(8):
            x=261.117+.374*sin(2.12*k)
            z=-146.21-1.13*k
            s.bough((x,.351,z),.531,.361,'33412a','486139','617344',k*.712,low)
            for t in range(7 if low else 37):
                u=2.399*t
                s.leaf(rng.choice(('59672f','778143','788a41','47512c')),
                       (x+.254*sin(u),.277,z+.221*cos(u)),u,rng.uniform(.217,.433),
                       rng.uniform(.14,.49),.027,.098)
        for j in range(12):
            x=258.477+.146*sin(j*2.13);z=-145.968-j*.622
            s.bough((x,.163,z),.372,.136,'445228','566d36','697b44',j,low)
            for k in range(4 if low else 19):
                t=k*2.399
                s.leaf('67773c',(x+.277*sin(t),.134,z+.232*cos(t)),t,.193,.116,.032)
            if not low and j%3==1:
                for k in range(10):
                    u=k*2.399
                    s.leaf('b26482' if k%2 else 'ca7290',(x,.331,z),u,.052,.034,.019)
        for x,z in ((260.752,-153.91),(260.943,-154.671),(261.72,-154.739),
                    (262.83,-154.639),(263.658,-154.778),(258.321,-153.872)):
            s.bough((x,.233,z),.431,.267,'233c23','3e532c','617136',x,low)
            flowering(s,x,z,rng,low)
        for j in range(9):
            x=257.99-j*.918
            z=-153.63+.193*sin(j*3.14)
            s.bough((x,.256,z),.526,.325,'253621','4c5e32','87954c',j*.742,low)
            if not low:
                for k in range(14):
                    t=2.398*k
                    palmate(s,(x+.316*cos(t),.387+.33*rng.random(),z+.258*sin(t)),t,.312,'5c7237')
        # Low, round leaves spill against the edge of the shorter
        # basketweave walk. Yellow buds rise on sparse, slender stems.
        for j in range(15):
            x=264.041+.756*(j%5)
            z=-155.343+.552*(j//5)
            s.bough((x,.152,z),.429,.163,'263321','414d29','738148',j,low)
            for k in range(5 if low else 26):
                t=2.399*k+j
                p=(x+.276*sin(t),.244+.081*cos(6*t),z+.192*cos(t))
                s.leaf(('4d6332','698054','5c7243')[k%3],p,t,.158,.035,.069,.014)
            if not low and j in (0,5,7,9):
                for k in range(4):
                    t=k*2.399
                    p=(x+.121*sin(t),.543+.126*cos(7*t),z+.141*cos(t))
                    s.reed('7d8542',(x,.127,z),p,.004,4)
                    for m in range(7):s.leaf('ddbe41',p,m*2.399,.043,.009,.01)
        for x,z,h in ((248.318,-150.138,1.747),(254.635,-147.887,1.479),(263.144,-147.321,1.97),
                      (255.724,-151.619,1.089),(250.183,-146.738,.687),(262.649,-151.618,1.071)):
            for j in range(6):
                t=j*2.39
                p=(x+.43*cos(t),h*(.73+.153*sin(1.711*j)),z+.43*sin(t))
                s.reed('594a35',(x,.017,z),p,.022,5)
                s.bough(p,.425,h*.24,'3f4c28','647439','939c51',j*.511,low)
                if not low:
                    for k in range(19):
                        a=k*2.399
                        s.leaf('869548',(p[0]+.297*cos(a),p[1]+.198*sin(a*3.14),p[2]+.297*sin(a)),
                               a,.145,.054,.034)
        put(('far' if low else '')+'fw69CLeaves',s,257.,-150.,51)
