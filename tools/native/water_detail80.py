"""V80 | Conference Centre and reflecting pool. Local planes follow the existing facade axes."""
from math import sin,cos,tau
from random import Random
from survey_parts52 import Plane,box,quad,tile


def grid_returns(a,pitch,count,k):
    # 4045,4053: the white grid is a separate frame. The charcoal returns
    # terminate on the stone, leaving the lower narrow lights unobstructed.
    pier=min(pitch*.315,1.369)
    w=(pitch-pier)*.5-.218
    for j in range(count):
        left=(j-.5*count)*pitch
        x=left+(pitch-pier-w)*.5
        for h in (4.704,8.251,11.756):
            a(left+pitch*.5,h-.096,1.015,pitch-.026,.033,.219,'555857')
            a(left+pitch*.5,h+.061,1.117,pitch-.019,.037,.031,'f2f1e9')
            a(left,h,1.139,.141,.214,.047,'b1b6b5')
            a(left,h,1.167,.093,.143,.021,'e1e3df')
        for side in (-1,1):
            u=x+side*(.5*w-.052)
            a(u,2.407,.528,.046,3.198,.232,'383e40')
            a(u,2.407,.653,.023,3.202,.031,'888e8c')
        a(x,.813,.655,w+.033,.035,.111,'777b7a')
        a(x,3.991,.505,w-.038,.044,.257,'272f31')
        # The original propped-open vent is in the fourth bay.
        if k or j!=3:
            for y in (3.324,3.375):
                a(x,y,.412,w-.091,.028,.061,'606a6c' if y>3.35 else '313b3d')


def underplant(a):
    # 4059: one uneven golden margin on the near left of the silver sign.
    rng=Random(804059)
    for j in range(149):
        u=rng.uniform(-1.489,.852)
        d=rng.uniform(1.81,2.578)
        if (u+.4)**2+(d-1.65)**2<.212:continue
        y=.131+.112*cos((u+1.081)*1.11)+rng.uniform(-.036,.037)
        root=a.p(u,.087,d)
        for k in range(4):
            t=j*1.571+k*1.456
            h=rng.uniform(.04,.109)
            a.s.leaf(rng.choice(('74772e','6b712d','5f652c','7f7a32')),
                     root,t,.09,y+h-.111,.022,.013)
            a.s.leaf(rng.choice(('a69534','cba54c','848739','c7ac48','858135')),
                     a.p(u+.073*cos(t),y+h-.034,d+.073*sin(t)),t,.052,.041,.021,-.009)


def gallery_rail(s):
    # 4064. Slim posts and exposed glass clips on both recessed galleries.
    for i in range(5):
        x=-208.168+(i-2)*8.535
        for y in (4.979,10.065):
            box(s,'455258',x,y+.161,54.108,8.495,.052,.123)
            box(s,'dce1de',x,y+.201,54.076,8.495,.028,.078)
            box(s,'47555b',x,y+1.065,54.104,8.495,.034,.082)
            box(s,'d5dbd9',x,y+1.108,54.088,8.495,.058,.088)
            for j in range(8):
                u=x+(j-3.5)*1.218
                box(s,'d7d9d5',u,y+.639,54.086,.042,.9,.075)
                for h in (.287,.974):
                    box(s,'889292',u,y+h,54.056,.186,.058,.084)


def gallery_floor(s):
    # 4061: stone joints wrap from the treads onto the risers.
    for j in range(4):
        h=.117*(j+1)
        z=51.75+.25*j
        for i in range(4):
            x=-224.28+(i-1.5)*.727
            tile(s,'827f74',x,h+.005,z-.079,.718,.023)
            box(s,'f1ede3',x,h-.014,z-.135,.722,.031,.021)
            if i:
                box(s,'847f75',x-.3635,h-.058,z-.133,.009,.11,.015)
                tile(s,'908d84',x-.3635,h+.005,z,.009,.244)
    for x in (-225.71,-222.85):
        s.disk('747a79',x,.134,51.75,.093,.032,n=12)
        for z,y in ((51.75,.117),(52.64,.464),(53.731,.464)):
            s.disk('ced3d0',x,y+.064,z,.056,.051,n=10)
            s.disk('565e5e',x,y+.082,z,.059,.012,n=10)
    # 4065. Broad worn edge above a continuous shadow reveal, flush end grain.
    for l,r in ((-222.26,-214.323),(-209.073,-191.31)):
        n=round((r-l)/1.48)
        w=(r-l)/n
        for i in range(n):
            x=l+(i+.5)*w
            box(s,'49352d',x,.433,51.402,w-.008,.049,.059)
            box(s,('6b382c','753d2e','6a352c')[i%3],x,.484,51.389,w-.013,.076,.072)
            box(s,'a16549',x,.522,51.399,w-.013,.015,.082)
            for j in (-1,1):
                for z in (51.477,51.896):
                    s.disk('513830',x+j*(w*.5-.065),.531,z,.012,.006,n=6)


def west_glass(a):
    # 4127/4128. Folded edge channels return under the white overhang.
    for j in range(9):
        u=-8.313+j*1.6995
        bottom=3.705 if j<2 else 4.461
        mid=(bottom+15.33)*.5
        a(u,mid,1.278,.088,15.33-bottom,.126,'242e33')
        a(u+.017,mid,1.351,.031,15.33-bottom,.023,'657078')
    for y in (8.533,9.873,15.241):
        a(-1.17,y,1.266,14.239,.075,.077,'273235')
        a(-1.17,y+.027,1.314,14.239,.019,.032,'737c7d')
    for u in (-8.243,5.854):
        a(u,9.885,1.792,.114,10.819,1.148,'364045')
        a(u,9.885,2.38,.118,10.823,.045,'9a9f9d')


def west_soffit(a):
    # 4123: divide the projecting white stone head from the darker lining.
    a(1.012,3.587,2.474,11.373,.075,.093,'9c9f9b')
    a(1.012,3.546,2.421,11.373,.031,.092,'434a4b')
    a(1.012,3.535,1.432,11.372,.019,.027,'626563')
    for j in range(9):
        x=-4.073+j*1.269
        a(x-.631,3.536,1.421,.022,.022,2.071,'626764')
        if j in (1,3,5,7):
            a.s.disk('6c7272',*a.p(x,3.526,1.969),.127,.032,n=10)
            a.s.disk('ece6d5',*a.p(x,3.503,1.969),.094,.018,n=10)
    for j in range(7):
        a(-2.583+j*.861,2.829,.838,.823,.057,.061,'172126')
        a(-2.583+j*.861,2.868,.844,.824,.024,.052,'a5acac')


def west_vent(a,u,w,j,wing):
    # 4130. Separate top-hung panes in the strip below the upper string course.
    if wing<1:return
    pair=(j+wing)%2==1
    width=w*(.661 if pair else .546)
    inner=.439 if pair else .089
    half=width*.5-.064
    size=half-inner
    for q in (-1,1):
        x=u+q*(inner+half)*.5
        d=.956 if (j+wing+q)%3==1 else .728
        for edge in (-1,1):
            a.line('343a39',(x+edge*size*.48,11.652,.63),
                   (x+edge*size*.48,10.934,d),.024,5)
        quad(a.s,'475e67',[a.p(x+r*size*.478,h,v) for r,h,v in
             ((-1,10.937,d),(1,10.937,d),(1,11.652,.621),(-1,11.652,.621))],both=True)
        a(x,10.926,d,size-.009,.062,.073,'292f31')
        a(x,10.888,d,size-.006,.019,.076,'959d99')


def trellis_fixings(s):
    from trellis69 import Z,RUNS,PITCH,RIGHT
    for start,n in RUNS:
        for i in range(n+1):
            x=start+i*PITCH
            for side in (-1,1):
                z=Z+side*RIGHT
                box(s,'555e60',x,.238,z,.307,.053,.304)
                box(s,'b8bdb9',x,.367,z,.236,.031,.236)
                for dx in (-.122,.122):
                    for dz in (-.122,.122):
                        s.disk('838b8a',x+dx,.281,z+dz,.021,.03,n=6)
                box(s,'a8aeac',x,3.529,z,.324,.05,.181)
                box(s,'818a89',x,3.596,z-side*.084,.246,.131,.026)
                for dx in (-.081,.081):
                    box(s,'dfe1de',x+dx,3.597,z-side*.104,.034,.034,.024)
        for j in range(1,9):
            z=Z-RIGHT+j*2*RIGHT/9
            for x,d in ((start,1),(start+n*PITCH,-1)):
                box(s,'7e8889',x+d*.139,3.685,z,.159,.036,.034)


def petals(plant,p,t,r,h,i):
    # 4124. Attached to existing stalks so flower heads stay inside the kerb.
    x,y,z=p(r,h,t)
    col=('b62d26','c83e33','dc7660','9f2728','bb3021')[i//3%5]
    for j in range(5):
        theta=t+j*tau/5
        plant.leaf(col,(x,y+.023,z),theta,.071,.031+.018*sin(theta+i),.033,.009)
    plant.leaf('e8ab47',(x-.018,y+.037,z),.01,.043,.018,.018)
    plant.leaf('616f34',(x,y-.052,z),t,.086,.053,.04,.014)


def mud_point(t,f):
    # Derived from both long edges of Coping in shore.bin. Bury the first
    # centimetres in the existing stone and taper both ends into the water.
    z=-11.8+.2155*t
    width=1.27+.24*sin(.235*t)+.18*cos(.371*t)+.057*sin(1.11*t)
    width*=.11+.89*min(1.,t/9,(160-t)/9)
    x=-232.284+4*z/21+f*width
    return (x,.057-.075*f+.009*cos(.499*t)*f,z)


def drift(s):
    # 4047. Dry matted upper edge breaks into dark fine debris near the water.
    rng=Random(804047)
    for j in range(635):
        t=rng.uniform(6,154)
        depth=rng.uniform(.067,.896)
        x,y,z=mud_point(t,depth)
        if 3.32<z<6.47:continue
        for i in range(rng.randrange(3,7)):
            angle=rng.uniform(-1.1,2.8)
            color=rng.choice(('46362c','644d37','806443','665138') if depth>.63 else
                             ('99794e','ad9261','785638','836742'))
            s.leaf(color,(x,y,z),angle,rng.uniform(.085,.221),rng.uniform(.012,.063),.018,.007)
        if j%3==1:
            r=rng.uniform(.027,.078)
            s.blob(rng.choice(('584836','685844','675649')),(x,y+.003,z),(r*1.1,r*.71,r),5,3)


def braces(s,x,z,ties):
    for i,(dx,dz) in enumerate(ties):
        box(s,'454745',x+dx,.721,z+dz,.22,.041,.216)
        for h in (.994,1.077,3.519):
            f=1.-(h-.589)*.923/(3.782+.036*i-.589)
            c=(x+dx*f,h,z+dz*f)
            s.reed('b2b3aa',c,(c[0]-dx*.018,h+.061,c[2]-dz*.018),.058,7)
        for j in (-1,1):
            s.disk('a2a2a2',x+dx+j*.073,.745,z+dz,.019,.018,n=6)
        box(s,'555652',x+dx*.124,3.766,z+dz*.124,.12,.204,.111)


def frame_fold(a):
    # 5093. Thin metallic weather cap and a double reveal inside the dark frame.
    for q in (-1,1):
        a(q*8.385,6.227,1.04,.097,12.453,.062,'303635')
        a(q*8.406,6.227,1.084,.019,12.453,.037,'757c7c')
        a(q*7.158,9.988,.889,.109,2.934,.411,'353a38')
        for j in range(14):
            a(q*7.794,.457+j*.8906,1.027,1.116,.858,.026,
              ('484b48','50524e','494c4a','454946')[j%4])
    a(0,12.431,1.023,16.891,.073,.155,'868c88')
    a(0,11.487,1.042,14.391,.088,.098,'262e2e')
    for j in range(9):
        a((j-4)*1.591,11.951,1.039,1.57,.782,.047,'424745' if j%3 else '4a4f4e')


def hedge_front(s,l,r):
    rng=Random(round(-100*l))
    for i in range(round((r-l)*49)):
        x=rng.uniform(l,r)
        level=rng.uniform(.61,1.209)
        z=52.016+max(0,level-1.046)*.77+rng.uniform(-.051,.017)
        for j in range(2):
            s.leaf(rng.choice(('3d522a','424e2a','526328','697937','6a7639')),
                   (x,level,z),4.66+rng.uniform(-1.35,1.35),.106,rng.uniform(.024,.091),.041,.017)
