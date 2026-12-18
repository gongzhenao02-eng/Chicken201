"""Close the AB podium's east end. Coordinates come from the three edge
vertices of node 167. The other end is a solid occupied wing in campus.stand.
This is a fixed return, inferred from the adjacent bays, not a new entrance.
"""
from studio53 import Study
from survey_parts52 import joints, curtain, tile
from math import pi, cos, sin
from random import Random

X,Z=-75.66,-61.721
SITE=(X,Z,1,0)
STONE='d6d2c4'
CAP='beb8aa'
BRONZE='645844'
DARK='293235'
TRIM='9fa5a5'

def surfaces(lawn,street,uv):
    # The old turf strip was drawn through the solid volume and the apron.
    for pen in (lawn,street):
        pen.polygon([uv(x,z) for x,z in [(-106,-71.21),(-73.54,-71.21),
            (-70.61,-69.56),(-70.61,-67.38),(-68.93,-65.73),
            (-68.93,-53.3),(-106,-53.3)]],0)

def build(S,put):
    s=S()
    a=Study(s,SITE,None)
    # A closed spandrel behind the entire frame removes the line of sight
    # into the inside-out deck, including oblique views between jambs.
    a(0,2.693,-.225,15.452,5.46,.38,DARK)
    a(0,2.644,-.015,15.456,5.318,.098,'686960')
    a(0,.144,.14,15.564,.301,.45,'535754')
    a(0,.315,.227,15.544,.059,.417,CAP)
    a(0,5.149,.021,15.56,.57,.904,DARK)
    for i in range(3):
        u=(i-1)*5.128
        # Two different sill heights make the three bays read as fixed glazing.
        curtain(a,u,.13,4.68,3,[.36,3.426,4.884],TRIM)
        a(u,.433,.237,4.644,.168,.158,'425158')
        a(u,3.437,.229,4.677,.088,.202,'93999a')
        a(u,3.375,.298,4.666,.027,.068,DARK)
        a(u,4.84,.274,4.687,.114,.335,BRONZE)
        for j in range(5):
            d=.298+.042*j
            a(u,4.899,d,4.649,.056,.026,'b39871')
        for j in range(4):
            p=u+1.56*(j-1.5)
            a(p,2.595,.217,.054,4.534,.21,'424848')
            a(p,2.594,.329,.046,4.533,.024,TRIM)
            for h in (.664,3.283,3.573,4.656):
                a(p,h,.347,.042,.057,.016,'b5aea0')
        # Dot band made from horizontal runs of ceramic frit.
        for j in range(3):
            c=u+1.56*(j-1)
            for k in range(7):
                p=c+(k-3)*.172
                h=1.395+.056*sin((p+7.69)*pi/1.56)
                a(p,h,.178,.109,.024,.007,'b3caca')
    for i in range(4):
        p=(-1.5+i)*5.128
        w=.52 if i in (1,2) else .566
        joints(a,p,0,.526,w,4.996,.663,STONE,8,1)
        a(p,.128,.268,w+.083,.261,.649,'777671')
        a(p,.282,.363,w+.041,.043,.392,BRONZE)
        for sign in (-1,1):
            for j in range(1,8):a(p+sign*(w*.5+.002),.6245*j,.257,.009,.01,.539,'888886')
            a(p+sign*(w*.5-.036),2.657,.531,.011,4.596,.023,'b3afa2')
            a(p+sign*(w*.5+.013),2.66,.303,.032,4.577,.202,'535659')
    # Cover the exposed north-west end of the old trim and wrap its miter.
    joints(a,.068,5.001,.575,16.582,.484,1.253,STONE,1,10)
    a(.069,4.973,.436,16.561,.06,.364,BRONZE)
    a(.078,5.497,.101,16.633,.048,1.041,'9b9f9d')
    a(.087,5.451,.612,16.601,.043,.061,'eeeee5')
    a(7.895,2.626,-.042,.382,4.759,.839,STONE)
    a(8.131,2.629,-.109,.122,4.784,.89,'b6b2a8')
    # Small wing above the inside corner, flush with the adjoining glazing.
    a(-7.698,5.35,3.472,.163,.227,6.749,'b4b6b0')
    a(-7.613,5.207,3.479,.155,.062,6.729,DARK)
    a(-7.532,5.35,3.483,.033,.195,6.696,TRIM)
    for j in range(8):a(-7.508,5.347,.412+j*.833,.016,.186,.015,DARK)
    put('fw54Endwall',s,X,Z,38)
    s=S();a=Study(s,SITE,None)
    # A continuous paved reveal joins the existing plaza, with a recessed
    # channel at the foot of the facade. It stays inside the existing hull.
    a(0,.018,.677,15.965,.034,1.297,'8e8e88')
    for j in range(37):
        u=(j-18)*.431
        a(u,.04,.903,.424,.051,.711,('bdb8ac','b2b1a8','cbc6b8','b6b4a9')[j%4])
    a(0,.053,1.358,15.966,.036,.191,'434b47')
    for j in range(106):a((j-52.5)*.15,.077,1.355,.035,.015,.166,'a7a699')
    a(0,.039,1.535,15.905,.04,.173,CAP)
    # Steel landscape troughs along the face, without occupying the path.
    rng=Random(5149)
    for u in (-5.144,0,5.144):
        a(u,.196,.754,3.802,.231,.637,'504837')
        a(u,.103,.757,3.57,.138,.547,DARK)
        a(u,.323,.753,3.79,.023,.62,'503c27')
        a(u,.334,.756,3.711,.013,.551,'302e1d')
        for side in (-1,1):
            a(u,.318,.754+side*.31,3.81,.039,.035,'997858')
        for j in range(41):
            x=u+rng.uniform(-1.75,1.75)
            z=.76+rng.uniform(-.22,.22)
            a.tuft(x,.337,z,rng.uniform(.52,1.42),('425d39','749242','a0ac58'),8)
            if j%4==0:
                h=rng.uniform(.527,.813)
                a.line('73813b',(x,.337,z),(x+.026,h,z),.006,4)
                a.bloom(x+.026,h,z,rng.choice(('eee9da','ac9bda','8d7db9')),.048)
        a(u,4.964,.372,3.462,.025,.099,'44392f')
        a(u,4.941,.391,3.356,.019,.06,'ffe6ae')
    put('fw54Sedge',s,X,Z,40)
