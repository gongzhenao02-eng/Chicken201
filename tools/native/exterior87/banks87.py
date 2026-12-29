"""Details from shots 2261–2624 and 2875–2991. All coordinates in world metres."""
from math import sin, cos, tau, pi, sqrt
from random import Random

from mesh83 import Frame, face, tint

# Use small bent blades with no crossed planes. The two sections share the
# wide part of the leaf. Winding on both sections follows the upper surface.
def blade(f, x, z, y, a, height, reach, width, color, layer='M'):
    u, v = cos(a), sin(a)
    def point(along, up, across):
        return f.p(x + u*along - v*across, y+up, z + v*along + u*across)
    root = point(0, 0, width*.19), point(0, 0, -width*.19)
    knee = point(.32*reach, .72*height, width*.53), point(.32*reach, .72*height, -width*.47)
    tip = point(reach, height, .10*width)
    face([root[0], knee[0], knee[1], root[1]], tint(color, .76), layer)
    face([knee[0], tip, knee[1], knee[1]], color, layer)


def pavilion(rng):
    # Base mesh south deck edge z=-7.995. Preserve the two shoreIris
    # plantings at its corners and the existing deep-water Lotus rafts.
    f = Frame((-200.09, -7.995))
    # F1048 to F1086. A continuous dark root mass masks the concrete
    # edge. Two broken rows extend above it with separate outer tips.
    broad = ('465926','344b29','627138','495b2a','667844','3c552e')
    narrow = ('566432','6d7545','5a632d','8a9347','395127')
    # Keep the planted toe irregular along the water. Group the distant
    # profile in one LOD. It must also survive the reflected camera.
    def section(i):
        x=-11.852+22.978*i/86
        h=.514+.063*sin(x*1.48)+.052*cos(7.115*x)+.047*cos(14.417*x)
        u=.523+.047*cos(x*3.71)
        return [f.p(x,y,z)for y,z in ((-.082,u*.79),(h*.691,u),(h,.283),(h*.84,.009),(.02,.017))]
    prev=section(0)
    for j in range(86):
        row=section(j+1)
        for k,c in enumerate(('263820','36492a','48542a','3a4926')):
            face([prev[k],row[k],row[k+1],prev[k+1]],tint(c,1.+.089*sin(91.53*j)),'L')
        prev=row
    for row, total in enumerate((108, 87)):
        for i in range(total):
            u = i/(total-1)
            x = -.356+(u-.5)*22.756 + rng.uniform(-.105, .105)
            z = .252 + .265*row + .064*sin(x*1.65) + rng.uniform(-.05,.055)
            h = (.883 + .064*sin(1.92*x) + rng.uniform(-.07,.112)) * (1-.156*row)
            # Slender rear blades, broader arching outer leaves.
            a = rng.random()*tau
            for j in range(8):
                reach = rng.uniform(.18,.38) if j < 6 else rng.uniform(.07,.19)
                blade(f, x,z,-.047, a+j*2.4, h*rng.uniform(.70,1.19),
                      reach, rng.uniform(.082,.126), rng.choice(broad), 'M' if j%2 else 'L')
    # Stop just short of the bridge returns, following the two cap edges.
    for x0, x1, z0, total in ((-187.925,-176.705,-21.59,83), (-227.71,-219.88,-14.49,31)):
        for j in range(total):
            x = x0+(x1-x0)*j/(total-1)
            z = z0 + rng.uniform(.12,.30)
            h = .693 + .096*sin(x*2.3)
            # F1048–1086. A thin rim of stems under the east crossing.
            # Keep the pale kerb and the gaps between its supports visible.
            if x0>-190.:
                h=(.291+.045*sin(x*3.731)+.033*cos(x*9.21))*min(1.,.41+min(j,total-1-j)*.13)
            # Tangential, wind-leaning smaller reeds at the far side.
            if j:
                xb=x-(x1-x0)/(total-1)
                face([(xb,.009,z0+.093),(x,.009,z0+.093),(x,h*.55,z0+.068),(xb,h*.47,z0+.079)],
                     '394424','L')
            for i in range(6):
                blade(f, x-f.x, z-f.z, -.02, i*2.4+j*.97, h*rng.uniform(.56,1.26),
                      rng.uniform(.12,.37),rng.uniform(.046,.08),rng.choice(narrow))


def island(rng):
    # 1088-1106. The oval, southern portal and high opening are coaxial.
    # Deepest point of the oval faces the loop, leaving the carriageway open.
    from fronts import ISLAND
    f = Frame(ISLAND[:2])
    rx, rz = ISLAND[2:]
    def p(a, r, y):
        # Small undulations across the hedge, continuous at each seam.
        if y>.21:
            y+=r*(.024*sin(a*13.)+.017*cos(a*21.+r*12.))
            r*=1.+.007*sin(19.*a+4.*r)+.005*cos(a*14.)
        return f.p(rx*r*cos(a),y,rz*r*sin(a))
    def strip(a, b, lo, hi, col, layer='M'):
        corner = p(b,*hi) if hi[0] else p(b,*lo)
        # Blend leaf normals across sectors, leaving the coping hard.
        face([p(a,*lo),p(a,*hi),corner,p(b,*lo)],col,layer,3 if hi[1]>.2 else 0)
    # Individual coping stones. Leave the reveal dark between stones.
    for i in range(40):
        a = i*tau/40
        b = a+tau/40
        strip(a,b,(1.003,.004),(1.003,.148),'767772')
        stone = rng.choice(('797f81','798183','7b8080','737b7f'))
        strip(a+.0009,b-.0009,(1.006,.036),(1.006,.156),tint(stone,.88))
        strip(a+.0009,b-.0009,(1.006,.156),(.969,.164),stone)
        strip(a,b,(.969,.164),(.92,.128),'717367')
    # Different radial profiles: low edging, bright green collar, dark,
    # flat-topped inner hedge. Keep a continuous silhouette between sectors.
    profiles = [
        ([(.972,.113),(.946,.263),(.79,.327)],('394c2e','546336')),
        ([(.908,.204),(.881,.535),(.834,.692),(.557,.746)],('405728','50662e','596f38')),
        ([(.621,.441),(.606,1.281),(.582,1.529),(.533,1.673),(.32,1.761),(0,1.791)],
         ('39422b','434c2d','505132','514d34','535339'))]
    for profile, colors in profiles:
        for j, color in enumerate(colors):
            for i in range(48):
                a,b = i*tau/48, (i+1)*tau/48
                shade = tint(color,rng.uniform(.974,1.026))
                strip(a,b,profile[j],profile[j+1],shade,'L' if len(colors)>2 else 'M')
    # Do not line the shoulders with upright rectangular cards. Keep a
    # sparser irregular fringe of tapered tips with upward-facing normals.
    for r,y,col,count in ((.946,.24,'697f38',125),(.851,.651,'657538',135),
                          (.602,1.302,'585329',98),(.539,1.667,'5e522c',78)):
        for i in range(count):
            a = (i+rng.random())*tau/count
            scale = rng.uniform(.68,1.35)
            v = r+rng.uniform(.001,.011)
            shade=tint(col,rng.uniform(.93,1.11))
            if not i%3:continue
            a+=.019*cos(i*19.1)
            y0=y+.042*sin(i*4.2)
            blade(f,rx*(v-.006)*cos(a),rz*(v-.006)*sin(a),y0-.032,
                  a+.93*sin(i*2.37),.058*scale,.101*scale,.043,shade,'F')
    # New growth is spread over the full top, rather than a ring of
    # equidistant dark squares. Use bent leaves from the nearby lakeshore.
    foliage=Random(1095)
    for k,(r0,r1,h0,h1,count,palette) in enumerate((
            (0.,.533,1.811,1.696,524,('535136','5b5738','49512d','484329','655d41')),
            (.612,.838,.755,.687,322,('627435','708444','40552a','819041')),
            (.533,.599,1.673,1.413,225,('525436','707244','565f38','665732')))):
        for i in range(count):
            a=foliage.random()*tau
            v=foliage.random()
            b=sqrt((1.-v)*r0*r0+v*r1*r1)
            y=h0+(h1-h0)*((b-r0)/(r1-r0))
            x=rx*b*cos(a)
            z=rz*b*sin(a)
            for u in range(2):
                blade(f,x,z,y-.042,a+1.9*u,foliage.uniform(.048,.085),
                      foliage.uniform(.071,.138),foliage.uniform(.026,.065),
                      foliage.choice(palette),'M' if u==0 else 'F')
    # The drive is one continuous coursed surface in the ground
    # material. A second square patch here cut across the joints.
    # Small inward facing metal boxes on the island corners. No road cones.
    for s in (-1,1):
        side = f.sub(s*4.02,-4.25,s*.43)
        side.box(0,.06,0,.117,.83,.12,'6e7675')
        side.box(0,.85,0,.27,.16,.18,'525959','8b908a',True)
        side.box(0,.96,-.09,.32,.055,.25,'5c6464','818884',True)
        side.rect(0,0,.26,.2,.18,'828780',layer='F')


def avenue(rng):
    # 778 and 1178 have different neighbours. Only the SPC end has the
    # six figures, already modeled at (361.763,6.091) in plaza69. Keep
    # this sightline clear and put the pale open sculpture near the library.
    f=Frame((0,0))
    # Keep the older north planting beds. Detail the tips, outside of the
    # recessed entrances. The south edge gets separate small tufts.
    for north, runs in ((True,((46,54),(57,64),(82,91),(98,114))),
                        (False,((57,68),(72,84),(88,96),(100,116)))):
        z = -5.62 if north else 20.73
        for start, end in runs:
            mid = (start+end)/2
            if not north:
                # Paving continues beyond the south walk. The existing library
                # troughs start at z=24.152, a clear 2.9 m behind these beds.
                f.box(mid,.002,z,end-start+.384,.18,.994,'928d80','c5c1b4')
                f.rect(mid,z,end-start+.188,.825,.194,'614f39')
                # Stagger the dark understory, with shorter tips toward the walk.
                for j in range(12):
                    size=(end-start)/12
                    x=start+(j+.5)*size
                    top=.252+.035*sin(x*1.42)
                    f.box(x,.187,z+.026,size+.018,top-.187,.705,
                          '465834','617840' if j%2 else '5b723b')
            for j in range(9):
                x = start+(j+rng.random())*(end-start)/9
                h = rng.uniform(.225,.482)
                a = rng.random()*tau
                c = rng.choice(('84994b','6a8e4b','778d43','9d9e56','afaa68'))
                for k in range(5):
                    blade(f,x,z+rng.uniform(-.14,.14),.337 if north else .204,
                          a+k*2.4,h*rng.uniform(.63,1.28),rng.uniform(.19,.398),
                          rng.uniform(.064,.126),c,'F')
            z1 = -5.03 if north else 19.96
            for sign in (-1,1):
                f.box(mid+sign*1.03,.026,z1,.188,.337,.391,'85877b')
            for k in range(3):
                f.box(mid,.358,z1+(k-1)*.149,2.79,.069,.139,
                      '834931',('ab663d','b47045','aa673f')[k],layer='M')


def residence():
    # Facing the track. F1354–1410 show the full length of the screen
    # on B, two staggered service caps on C, and the corners of A and D.
    from flight import WING_TOP
    from math import ceil
    f=Frame((0,0),layer='L')
    def screen(x1,x2,z1,z2,y,h):
        # Open centre and visibly separated ribs with a dark inner lip.
        for x,z,dx,dz in ((x1,z1,x2-x1,0.),(x2,z1,0.,z2-z1),
                          (x2,z2,x1-x2,0.),(x1,z2,0.,z1-z2)):
            a=Frame((x,z),(dx,dz),layer='L')
            w=abs(dx+dz)
            a.box(w/2,y,.088,w,.162,.262,'615b55','969288')
            a.box(w/2,y+h-.119,0,w+.134,.119,.214,'8f897f','c6c3b7')
            for yy in (.28,.647):
                a.box(w/2,y+yy*h,.076,w,.057,.083,'676561',layer='M')
            count=ceil(w/.264)
            for i in range(count):
                u=(i+.5)*w/count
                a.box(u,y+.086,0,.088 if i%5 else .133,h-.162,.169,
                      ('858179','aaa694','717068','959281','888780')[i%5],layer='M')
    def cap(x,z,y,w,d,h,kind=0):
        f.box(x,y,z,w+.19,.141,d+.189,'424549','5f615f')
        f.box(x,y+.119,z,w,h,d,'a8a79e','979790')
        f.box(x,y+h+.117,z,w+.112,.092,d+.097,'bdb7a8','cbc8bd')
        f.rect(x,z,w-.422,d-.407,y+h+.222,'68777b' if not kind else '747675')
        for i in range(1,4):
            f.rect(x+(i-2)*(w-.6)*.25,z,.047,d-.378,y+h+.235,'bfc3bd',layer='M')
        f.rect(x,z,w-.446,.043,y+h+.24,'c8c7c3',layer='M')
        for u in (-1,1):
            for j in range(1,5):
                f.box(x+u*(w*.5+.012),y+.106+j*h/6,z,.039,.033,d-.205,'737773',layer='M')
    for west,east,north,south in ((248.132,263.,-136.23,-109.984),(246.838,263.726,-168.922,-153.744)):
        x,z=(west+east)/2,(north+south)/2
        w,d=east-west,south-north
        for s in (-1,1):
            f.box(x,WING_TOP-.04,z+s*(d/2-.128),w-.07,.189,.201,'858076','b9b3a7')
            f.box(x+s*(w/2-.129),WING_TOP-.043,z,.208,.183,d-.46,'716e64','b5b0a4')
    screen(249.066,261.681,-135.487,-112.613,WING_TOP-.03,3.057)
    # The east strip behind B's screen is open at the centre. Three
    # visible light housings stand back from the first bank of fins.
    for i in range(3):
        cap(251.764+3.177*i,-115.097,WING_TOP,2.863,2.686,1.815,1)
    cap(252.234,-130.02,WING_TOP,5.674,6.168,1.637)
    f.rect(255.421,-123.884,12.627,22.888,WING_TOP-.019,'595a59')
    cap(251.782,-119.94,WING_TOP,3.842,4.182,1.998,1)
    cap(255.156,-161.109,WING_TOP,7.421,8.926,2.949)
    cap(258.782,-157.261,WING_TOP,3.846,4.937,2.112,1)
    for sign in (-1,1):
        f.box(259.027,WING_TOP+1.997,-161.562+sign*.625,.391,.131,.106,'69655e')
    f.box(259.371,WING_TOP+2.11,-161.562,1.183,.111,1.695,'989082','c3bdb1')
    # F623–657. Thin ties between every other pair of upper windows
    # on the south side of A. Avoid the glazed stair and the ground
    # entrance. Each top bar returns to a joint of the existing cladding.
    for x in (226.911,233.82):
        f.box(x,9.593,-70.439,.078,13.047,.092,'938677','bdb19d',layer='M')
        for y in (9.644,14.333,19.015,22.554):
            f.box(x,y,-70.961,.077,.078,1.111,'645849','ab9e85',layer='M')
    for y in (9.613,14.338,19.01,22.542):
        f.box(230.365,y,-70.482,6.931,.071,.071,'7d7162','cabaa1',layer='M')

    # F640. Pale upright ties and the projecting head are visible in
    # front of the horizontal blades. Reuse the existing roof enclosure.
    from flight import A_SCREEN_TOP
    for i in range(6):
        x=224.489+i*(240.299-224.489)/5.
        f.box(x,23.052,-72.609,.127,A_SCREEN_TOP-23.052,.129,'a39f91','cac5b5')
    f.box(232.394,A_SCREEN_TOP-.086,-72.747,16.042,.117,.392,'b4b0a5','dad9cc')
    # The western edge steps in twice. Do not carry the cap across
    # the open air at x=224.49 beyond the first 11.4 m.
    for x,z,w,d in ((224.456,-78.498,.348,11.43),(226.253,-84.198,3.542,.334),
                    (228.016,-84.758,.322,1.141),(233.379,-85.317,10.748,.334),
                    (238.743,-89.23,.36,7.873),(239.521,-93.143,1.569,.327)):
        f.box(x,A_SCREEN_TOP-.086,z,w,.117,d,'a4a39a','d5d4c6')
    # Close the line cut at A's step. Its original front edge had
    # ended in open air between the tall screen and the two service roofs.
    f.box(240.283,23.052,-82.97,.157,A_SCREEN_TOP-23.052,20.358,'746e64','a79f92')
    f.box(240.319,A_SCREEN_TOP-.083,-82.97,.327,.118,20.558,'b1ac9e','d2d0bf')
    for i in range(12):
        f.box(240.423,23.156+i*.313,-82.97,.148,.105,20.342,'9c978a','aeaba2',layer='M')
    cap(228.774,-77.317,23.246,3.178,3.021,4.043,1)
    # F1344, 1383 and 1410. Thin posts and coping above the east front.
    from flight import D_SCREEN_TOP
    f.box(247.168,D_SCREEN_TOP-.081,-210.282,.374,.096,26.489,'9e9788','d2cdbc')
    for i in range(10):
        f.box(247.377,23.051,-197.25-2.895*i,.154,D_SCREEN_TOP-23.05,.125,
              'a79d87','c7bfad')
    f.box(242.981,D_SCREEN_TOP-.081,-197.221,8.6,.096,.331,'988f7f','d2cdbc')
    cap(244.319,-82.193,23.03,6.219,7.752,3.116,1)
    cap(246.998,-77.436,23.027,4.087,3.662,2.236,1)
    # The dark well visible between the louvers replaces the flat white
    # roof lid. Limit infill to the legible volumes in the overhead run.
    for x,z,y,w,d,h in [
        (240.16,-128.91,19.346,7.41,7.226,1.05),
        (222.31,-129.6,19.346,4.15,6.03,.827),
        (212.27,-129.18,19.346,7.79,5.973,.991),
        (187.52,-128.77,19.346,6.673,6.427,1.096),
        (242.046,-161.392,19.346,5.114,7.228,1.141),
        (219.427,-161.32,19.346,8.142,6.178,1.024),
        (201.816,-216.45,23.247,8.121,7.6,.811),
        (242.089,-210.48,23.247,6.528,13.17,2.346),
        (234.018,-78.89,23.247,6.36,6.511,1.053),
        (205.4,-78.91,23.247,7.84,6.808,.971)]:
        cap(x,z,y,w,d,h)
    # The corner transoms travel with the stair in trackside69.
    # Blue-black infill and the narrow red grid on the low courtyard
    # rooms. Preserve the actual apertures and ground-level access.
    for x0,x1,z0,z1 in ((235.974,246.782,-152.54,-144.65),(208.668,220.438,-145.176,-137.114)):
        x,z=(x0+x1)/2,(z0+z1)/2
        w,d=x1-x0,z1-z0
        f.box(x,4.307,z,w,.088,d,'9e1a37','772138')
        for i in range(4):
            for j in range(3):
                u=x0+.472+(i+.5)*(w-.944)/4
                v=z0+.416+(j+.5)*(d-.832)/3
                f.rect(u,v,(w-.944)/4-.073,(d-.832)/3-.057,4.421,
                       ('354854','475964','344048','445260')[(i+2*j)%4])
        for s in (-1,1):
            f.box(x+s*(w/2-.093),4.381,z,.191,.097,d,'a82038','c52543')
            f.box(x,4.381,z+s*(d/2-.093),w-.205,.097,.185,'af1e3f','cd3146')


def build():
    pavilion(Random(2261))
    island(Random(2344))
    avenue(Random(2523))
    residence()
    import graduate
    graduate.details()
    import north_yard
    north_yard.service()
