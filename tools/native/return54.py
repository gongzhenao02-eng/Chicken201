"""Close the AB podium's east end. Coordinates come from the three edge
vertices of node 167. The other end is a solid occupied wing in campus.stand.
This is a fixed return, based on IMG_4955, not a new entrance.
"""
from studio53 import Study
from math import cos, sin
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
    # IMG_4955. The east face steps down below the atrium roof. The
    # narrow pair at its south end is fixed scenery, not another route.
    a(0,5.55,-.36,15.7,11.13,.54,'5e605b')
    for start,end,y,bands in ((-7.85,-7.28,.02,19),(-5.04,7.85,.02,19),(-7.28,-5.04,3.53,13)):
        n=max(1,round((end-start)/1.31))
        w=(end-start)/n
        for i in range(bands):
            for j in range(n):
                c=('ccc8bb','d1cdbf','d3d0c5','d1cdc3')[(i*61+j*41+i*j)%4]
                a(start+w*(j+.5),y+.585*(i+.5),.035,w-.017,.569,.238,c)
    a(0,11.196,.02,15.84,.121,.51,'a5a69f')
    a(0,11.067,.158,15.74,.038,.055,'62665d')
    a(0,8.26,-.584,15.57,5.667,.431,STONE)
    a(7.74,8.242,-.449,.214,5.68,.935,STONE)
    a(-6.16,1.868,-.026,2.246,3.325,.081,'202d31')
    for side in (-1,1):
        u=-6.16+side*.506
        for y,h in ((1.042,1.302),(2.559,1.517)):
            a(u,y,.026,.918,h,.049,'426278')
        for y,h in ((.324,.148),(1.747,.105),(3.388,.083)):
            a(u,y,.062,1.013,h,.094,'9da8a7')
        for dx in (-.49,.49):a(u+dx,1.839,.058,.066,3.18,.096,'8f999a')
        a(u-side*.387,1.568,.141,.029,.552,.056,'deddd1')
    a(-5.65,2.106,.079,.458,.199,.02,'f3f0db')
    a(0,.121,1.037,15.81,.232,2.232,'bdb8aa')
    for j in range(3):a(-6.15,.04*(3-j),2.344+j*.368,3.28,.08*(3-j),.379,'d5d3cb')
    for i in range(10):
        a(1.608+(i-4.5)*1.264,.266,2.42,1.245,.516,.292,'bcb8ab')
    a(1.61,.533,2.428,12.69,.064,.316,'e3e0d5')
    # Return the curtain wall around the visible edge. Keep the back
    # above the podium within the original span and under its coping.
    end=Study(s,(-68.91,-55.455,0,-1),None)
    for i in range(24):
        u=(i+.5)*1.667
        low=.18 if i<4 else 5.492
        for h,t in zip((low,8.637,10.22,13.397,15.16,18.348),
                       (8.637,10.22,13.397,15.16,18.348,19.782)):
            end(u,(h+t)/2,.064,1.661,t-h,.104,'496576' if t-h>2 else '354a56')
            end(u,t,.167,1.673,.05,.116,'59646b')
        end(u-.8335,(low+19.78)/2,.21,.059,19.78-low,.17,'414e57')
        end(u-.8335,(low+19.78)/2,.302,.039,19.78-low,.022,'9eabb0')
        if i<4:
            for y in (3.44,5.203):end(u,y,.194,1.669,.066,.122,'3d4a54')
    put('fw54Endwall',s,X,Z,38)
    s=S()
    a=Study(s,SITE,None)
    rng=Random(4955)
    a(1.606,.281,1.716,12.437,.212,1.078,'4d4935')
    for i in range(39):
        u=-4.42+i*.318
        s.bough(a.p(u,.707,1.79),.377,rng.uniform(.326,.434),'1e3626','304c2c','486036',i*2.36,True)
        for j in range(11):
            a.leaf(rng.choice(('526f35','455e33','375433')),u,.954,1.81,j*2.4,.224,.137,.077)
    for u in (-1.91,4.136):
        a.circle('e0dfd1',u,1.05,1.117,.108,1.61,9,.082)
        a.line('565041',(u,1.785,1.117),(u+.121,3.534,1.09),.079)
        for j in range(12):
            f=j*2.396
            p=(u+.121,2.23+.106*j,1.09)
            for r in range(4):
                q=(p[0]+.39*cos(f+r*.32),p[1]+rng.uniform(.294,.562),p[2]+.226*sin(f+r*.33))
                a.line('52493b',p,q,.031-.006*r,5)
                a.line('625547',q,(q[0]+.331*sin(f),q[1]+.393,q[2]+.166*cos(f)),.011,4)
                p=q
    put('fw54Sedge',s,X,Z,40)
