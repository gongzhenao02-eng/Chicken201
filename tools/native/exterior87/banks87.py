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
    broad = ('65914e','47743c','6f994b','598444','7e9f4b','4d753c')
    narrow = ('759637','779646','608538','91ad51','527844')
    for row, total in enumerate((55, 36)):
        for i in range(total):
            u = i/(total-1)
            x = (u-.5)*20.9 + rng.uniform(-.105, .105)
            z = .18 + .295*row + .064*sin(x*1.65) + rng.uniform(-.05,.055)
            h = (.68 + .087*sin(1.92*x) + rng.uniform(-.09,.125)) * (1-.37*row)
            # Slender rear blades, broader arching outer leaves.
            a = rng.random()*tau
            for j in range(8):
                reach = rng.uniform(.18,.38) if j < 6 else rng.uniform(.07,.19)
                blade(f, x,z,-.047, a+j*2.4, h*rng.uniform(.70,1.19),
                      reach, rng.uniform(.067,.132), rng.choice(broad), 'M' if j%3 else 'L')
    # Stop just short of the bridge returns, following the two cap edges.
    for x0, x1, z0, total in ((-187.32,-171.48,-21.59,32), (-227.71,-219.88,-14.49,13)):
        for j in range(total):
            x = x0+(x1-x0)*j/(total-1)
            z = z0 + rng.uniform(.12,.30)
            h = .62 + .095*sin(x*2.3)
            for i in range(6):
                blade(f, x-f.x, z-f.z, -.02, i*2.4+j*.97, h*rng.uniform(.56,1.26),
                      rng.uniform(.12,.37),rng.uniform(.046,.08),rng.choice(narrow))


def island(rng):
    # site57 red channel, connected component centered at (-139.6,187.4).
    # Deepest point of the oval faces the loop, leaving the carriageway open.
    f = Frame((-139.6,187.4))
    rx, rz = 4.65, 6.20
    def p(a, r, y):
        return f.p(rx*r*cos(a),y,rz*r*sin(a))
    def strip(a, b, lo, hi, col, layer='M'):
        corner = p(b,*hi) if hi[0] else p(b,*lo)
        face([p(a,*lo),p(a,*hi),corner,p(b,*lo)],col,layer)
    # Individual coping stones. Leave the reveal dark between stones.
    for i in range(40):
        a = i*tau/40
        b = a+tau/40
        strip(a,b,(1.003,.004),(1.003,.148),'767772')
        stone = rng.choice(('babbb3','c2c3b8','b8bbb8','b6b9b0'))
        strip(a+.0009,b-.0009,(1.006,.036),(1.006,.156),tint(stone,.88))
        strip(a+.0009,b-.0009,(1.006,.156),(.969,.164),stone)
        strip(a,b,(.969,.164),(.92,.128),'717367')
    # Different radial profiles: low edging, bright green collar, dark,
    # flat-topped inner hedge. Keep a continuous silhouette between sectors.
    profiles = [
        ([(.972,.113),(.946,.263),(.79,.327)],('436132','638336')),
        ([(.90,.204),(.882,.445),(.836,.564),(.592,.593)],('375226','618336','6b8737')),
        ([(.67,.435),(.663,1.084),(.629,1.274),(.565,1.364),(.30,1.406),(0,1.431)],
         ('34462a','47572a','53652c','53642d','4f602e'))]
    for profile, colors in profiles:
        for j, color in enumerate(colors):
            for i in range(48):
                a,b = i*tau/48, (i+1)*tau/48
                shade = tint(color,rng.uniform(.943,1.057))
                strip(a,b,profile[j],profile[j+1],shade,'L' if len(colors)>2 else 'M')
    # Small discontinuities in the clipped edges catch oblique sunlight.
    for r,y,col,count in ((.946,.24,'85a94d',125),(.851,.537,'739138',135),
                          (.66,1.104,'687537',98),(.575,1.36,'68783e',78)):
        for i in range(count):
            a = (i+rng.random())*tau/count
            scale = rng.uniform(.68,1.35)
            v = r+rng.uniform(.001,.011)
            face([p(a-.011,v-.001,y-.059),p(a-.008,v+.009,y+.035*scale),
                  p(a+.015,v+.002,y+.045*scale),p(a+.012,v-.002,y-.036)],
                  tint(col,rng.uniform(.72,1.21)),'F')
    # The road is at z=172–179. End the pavers at its edge and keep the
    # surrounding sidewalk unbroken. Stone coursing runs across the driveway.
    for row in range(22):
        z=(row-10.5)*.763
        for ix in range(24):
            x=(ix-11.5)*.677
            # Only expose the cut courses at the coping; no paving under hedge.
            if ((abs(x)+.34)/rx)**2+((abs(z)+.39)/rz)**2 < 1:continue
            if abs(x)>6.3 and abs(z)>7.15:continue
            c = rng.choice(('9fa5a5','a5aaa9','b2b6b3','a9afae','babdb9','a6aba9'))
            f.rect(x,z,.661,.748,.019,c,layer='F')
    # Two small inward facing metal boxes on the island corners. No road cones.
    for s in (-1,1):
        side = f.sub(s*3.21,-4.16,s*.43)
        side.box(0,.06,0,.117,.83,.12,'6e7675')
        side.box(0,.85,0,.27,.16,.18,'525959','8b908a',True)
        side.box(0,.96,-.09,.32,.055,.25,'5c6464','818884',True)
        side.rect(0,0,.26,.2,.18,'828780',layer='F')


def avenue(rng):
    # The original 'Courtyard' opening occupies x=41.85..51.08. The two
    # border walks lie outside z=.9..14.2. Neither route is obstructed.
    f = Frame((69,7.55),layer='L')
    for s in (-1,1):
        z = s*2.25
        f.box(0,.046,z,.415,.111,.394,'6e7472','a8aba2')
        f.box(0,.14,z,.24,.186,.242,'273331')
        f.box(0,.255,z,.146,4.018,.145,'1f292b')
    f.box(0,4.201,0,.184,.174,4.65,'20292a','3b4848',True)
    # Six pale upright forms share a single crosspiece in the final close view.
    # Suggest their varying contours, without painting an unreadable inscription.
    profile = [(0,.084),(.16,.071),(.58,.091),(.88,.137),(1.12,.115),
               (1.37,.176),(1.47,.156),(1.51,.072),(1.58,.108),(1.69,.101),(1.76,.061)]
    for i,z in enumerate((-2.05,-1.16,-.64,.44,1.05,2.04)):
        g = f.sub(0,z,rng.uniform(-.55,.55),layer='M')
        sc = (1,.91,.98,.93,1.01,.95)[i]
        def ring(h,r):
            return [g.p(.77*r*cos(j*tau/6),4.37+h*sc,r*sin(j*tau/6)+.033*sin(5.2*h+i))
                    for j in range(6)]
        rows = [ring(h,r) for h,r in profile]
        for j,(a,b) in enumerate(zip(rows,rows[1:])):
            for k in range(6):
                color = ('c8d4d1','dae1dd','d3dbd9','bacaca','d1d9d8','eef0e9')[k]
                face([a[k-1],b[k-1],b[k],a[k]],tint(color,.966 if j%3==0 else 1.0),'M',3)
        q = rows[-1]
        face([q[0],q[5],q[4],q[3]],'e4e8e1','M')
        face([q[3],q[2],q[1],q[0]],'e4e8e1','M')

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
    # East-facing ends 15B and 15C stop at y=15.808, with 36 mm roof seams.
    # The original red corner stops at y=15.943 on B only. Keep C cream.
    f = Frame((0,0),layer='L')
    for west,east,north,south in ((248.132,263.,-136.23,-120.43),
                                  (246.838,263.726,-161.686,-153.744)):
        x,z = (west+east)/2,(north+south)/2
        w,d = east-west,south-north
        # Parapet coping and a recessed shadow joint, inset from the red reveal.
        for s in (-1,1):
            f.box(x,15.791,z+s*(d/2-.128),w-.07,.189,.201,'a59f92','d6cfc0')
            f.box(x+s*(w/2-.129),15.794,z,.208,.183,d-.46,'99968e','cec9bc')
        if east==263.:
            # Ventilated screen aligned to the innermost roof bay, open at rear.
            for side in range(2):
                zz = north+1.65 if side==0 else south-1.65
                f.box(x,15.82,zz,w-2.65,1.741,.115,'776f62','958f7e')
                for k in range(24):
                    f.box(x+(k-11.5)*(w-2.79)/23,15.853,zz+(-.1 if side==0 else .1),
                          .065,1.705,.153,'9f998b','c7b9a3',layer='M')
                f.box(x,17.563,zz,w-2.54,.075,.43,'a69e8a','d5cdbc')
            xx=east-1.39
            f.box(xx,15.814,z,.115,1.75,d-3.38,'6e685d','9f9888')
            for k in range(24):
                f.box(xx+.11,15.848,z+(k-11.5)*(d-3.53)/23,.159,1.716,.076,
                      'a7a08e','d3c9b6',layer='M')
            f.box(xx,17.566,z,.42,.077,d-3.73,'b1a895','d2c9b4')
        # Small white rooftop volumes and blue-grey inset panels.
        for s in (-1,1):
            xx=x+s*3.18
            f.box(xx,15.812,z,4.62,1.15,3.96,'c0bcb1','d2cfc7')
            f.box(xx,16.951,z,4.74,.105,4.10,'aca898','dfdad0')
            f.rect(xx,z,3.41,2.86,17.07,'70888f')
            for i in range(4):
                f.rect(xx+(i-1.5)*.833,z,.04,2.87,17.09,'c8cbc6',layer='M')
            f.rect(xx,z,3.43,.054,17.10,'c8cbc6',layer='M')
    # Fine reveal to the track-side glazing. All pieces sit within the
    # original short wing's moulded red return.
    for y in (5.41,8.72,12.09,15.51):
        f.box(263.554,y,-134.412,.085,.052,3.265,'677274','94958a',layer='M')
        f.box(259.819,y,-136.736,5.934,.052,.085,'677274','96988d',layer='M')


def build():
    pavilion(Random(2261))
    island(Random(2344))
    avenue(Random(2523))
    residence()
