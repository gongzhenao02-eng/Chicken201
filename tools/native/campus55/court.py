"""West water court, IMG_4146–4151. Local +Z faces the Conference Center."""
from .form import *
from north52 import BASIN, W, D, LIP
SITE=(*BASIN,0,1)
REF='IMG_4147–4150 / Aerial'
X,Z=W/2,D/2
U,V=X-LIP,Z-LIP

def stone(a):
    b=a.b;m=a.m
    m('花岗岩斜坡托住长池，墙脚向外放坡')
    b('797261',0,.198,0,W,.39,D)
    palette=('afa28d','b8ac98','b3a793','b8aa95','ab9f89')
    def stone_point(axis,side,t,h,ext):
        x,z=(X+ext)*t,(Z+ext)*side
        if axis:x,z=(X+ext)*side,(Z+ext)*t
        return x,h,z
    for side in pair:
        for axis,count in enumerate((32,12)):
            def point(t,h,ext):return stone_point(axis,side,t,h,ext)
            for i in range(count):
                lo,hi=2*i/count-1,2*(i+1)/count-1
                a.q(palette[(3*i+axis)%5],point(lo,.006,.354),point(hi,.006,.354),
                    point(hi,.418,0),point(lo,.418,0))
    m('池角通长对拼，短向压顶收在长边以内')
    for side in pair:
        for i in range(28):
            b(('a09685','a59a89','aca08c')[i%3],(i-13.5)*W/28,.465,
              side*(Z-LIP*.5),W/28-.006,.085,LIP+.036)
        for i in range(10):
            b('a79a87',side*(X-LIP*.5),.465,(i-4.5)*V/5,LIP+.036,.085,V/5-.006)
    m('斜墙石缝退成暗槽，消除板缝透光')
    for side in pair:
        for axis,count in enumerate((32,12)):
            for i in range(1,count):
                t=2*i/count-1
                a.beam('776d5f',.0054,stone_point(axis,side,t,.012,.354),
                       stone_point(axis,side,t,.418,.003))
    m('压顶下留水平阴缝和外挑滴水唇')
    for side in pair:
        b('514d44',0,.415,side*Z,W+.02,.022,.016)
        b('514d44',side*X,.415,0,.016,.022,D)
    m('暗色砂岩池底压住旧绿地及地坪')
    b('544f42',0,.36,0,2*U+.06,.061,2*V+.06)
    m('浅池内壁沿水线加深，降低露底的反光')
    for side in pair:
        b('716657',0,.42,side*V,2*U,.086,.04)
        b('655e50',side*U,.42,0,.04,.086,2*V)
    # IMG_4149: the wet seams run in parallel across each course. If both
    # axes alternate the neighbouring wet triangles form a dark square.
    # Tilt each return down to the water, with a shallower fall at the ends.
    m('斜向错行石面，折面从边缘缓落入水')
    seams=[]
    for i in range(24):
        for j in range(8):
            dx,dz=U/24,V/8
            x=(2*i-23)*dx;z=(2*j-7)*dz
            u=dx-.004
            v=dz-.004
            fall=min(1.,min(i+.8,23.8-i)/4.)
            wet=.432-.024*fall+.002*sin(i*1.076+j*.7)
            col=('aca18e','ae9f8c','b1a591','a99e8c','b4a893')[(3*i+j)%5]
            A0=(x-u,.456,z+v);B0=(x+u,.491,z+v);C0=(x+u,.448,z-v)
            a.q(col,A0,B0,C0)
            a.q('998d7c',(x-u,.447,z+v),(x-u,wet,z-v),(x+u,.438,z-v))
            a.q('605748',A0,C0,(x+u,.412,z-v),(x-u,.412,z+v))
            # Short visible nosings hide light leaks between tilted leaves.
            a.q('756959',A0,B0,(x+u,.427,z+v),(x-u,.427,z+v))
            a.q('695e50',B0,C0,(x+u,.422,z-v),(x+u,.422,z+v))
            seams.append((x,z,u,v))
    m('对角线湿边形成连续的折返水纹')
    for x,z,u,v in seams:
        a.q('796e5d',(x-u,.457,z+v),(x+u,.449,z-v),
            (x+u,.451,z-.946*v),(x-.946*u,.459,z+v))
    m('西端回水暗槽藏在抬起的石檐内')
    b('313934',-U+.042,.447,0,.081,.037,2*V)
    for i in range(22):b('827d6d',-U+.042,.468,(i-10.5)*.37,.077,.007,.036)
    m('东端与水庭相接的窄边界石')
    for j in range(10):
        b('afa58e',X+.479,.042,(j-4.5)*.971,.228,.084,.963)
    m('池前通铺深灰石砖，两端留窄缝排水')
    # Leave the existing terrain shader visible instead of stacking a
    # cream rectangle of boxes over the court.
    for side in pair:
        b('514f46',side*(X+.65),.023,0,.095,.029,D+.67)
        for j in range(45):
            b('837c6d',side*(X+.65),.039,(j-22)*.214,.1,.01,.029)
    m('底脚用深色刷面花岗石防溅带收住')
    for side in pair:
        b('867f74',0,.019,side*(Z+.407),W+.92,.036,.134)
        b('807667',side*(X+.407),.018,0,.134,.034,D+.68)

def pool(S,put,rows=None):
    make(S,put,[('fw52NorthBasin','会议中心西水庭',SITE,REF,stone,24),
        ('fw52StillWater','会议中心西水庭',SITE,REF,mirror,30)],rows)
def mirror(a):
    a.m('连续浅水在石面之间露出三角形倒影')
    tile(a.s,'736e5a',SITE[0],.433,SITE[1],2*U+.012,2*V+.012)

def gallery(a):
    from trellis69 import RUNS,PITCH,DECK,LEFT,RIGHT
    b=a.b
    # The centre of this batch is the midpoint of the east run.
    columns=[x+i*PITCH+282.37 for x,n in RUNS for i in range(n+1)]
    origin=RUNS[0][0]+282.37
    a.m('白柱内侧逐段包入窄金属侧条')
    for x in columns:
        for q in pair:
            b('afb3ad',x,1.952,q*(RIGHT-.079),.076,3.164,.021)
            b('656e70',x-.047,1.952,q*(RIGHT-.082),.011,3.164,.021)
    a.m('金属条接缝处留圆形固定件')
    for x in columns:
        for q in pair:
            for y in (.484,1.317,2.184,3.317):
                a.face('686c69',x,y,q*(RIGHT-.094),.015,.015,8)
    a.m('柱顶靠左伸出短灯架')
    for x in columns:
        a.beam('868885',.017,(x,3.491,LEFT+.039),(x,3.49,LEFT+.181),(x,3.402,LEFT+.195))
        b(A,x,3.548,LEFT+.083,.122,.058,.074)
    a.m('廊灯斜向下照入步道')
    for x in columns:
        a.beam('656765',.061,(x,3.416,LEFT+.194),(x,3.317,LEFT+.268))
        a.beam('deddd3',.052,(x,3.317,LEFT+.268),(x,3.305,LEFT+.278))
    a.m('踏步立面嵌扁长窄灯罩')
    x=origin-.42
    b('5e605b',x,.159,-.631,.024,.082,.323)
    for z in (-.803,-.459):b(A,x,.16,z,.027,.09,.019)
    a.m('踏步灯百叶水平排布')
    for j in range(4):
        b('abada9',x-.013,.127+.021*j,-.631,.013,.008,.333)
    a.m('圆管斜扶手顺两级平台上升')
    z=1.414
    a.beam('bfc2bd',.027,(origin-.923,.889,z),(origin+.053,1.102,z),
           (origin+.363,1.102,z))
    for t,base,h in ((-.699,.105,.938),(.161,DECK,1.102)):
        a.beam('959e9e',.026,(origin+t,base,z),(origin+t,h,z))
        a.circle('707472',origin+t,base+.015,z,.058,.027,10)
    a.m('扶手上端弧形收头止于立管')
    for u,y,h in ((.363,1.008,1.),(-.923,.795,-1.)):
        pts=[(origin+u+.094*h*sin(t*pi/8),y+.094*cos(t*pi/8),z) for t in range(9)]
        a.beam('bfc2bd',.027,*pts,(origin+(.161 if h>0 else -.699),y-.094,z))
    seats=[(x+(j+.5)*PITCH+282.37,PITCH-(.711 if j==0 else .495))
           for x,n in RUNS for j in range(n)]
    a.m('右篱沿线深棕木板分段铺设')
    for x,w in seats:
        for k in range(6):
            b(('573829','633c29','4d3024')[k%3],x,.589,.998+k*.089,w,.058,.079)
    a.m('木座靠两端下折至石板')
    for x,w in seats:
        for q in pair:
            for k in range(6):
                b('503326',x+q*(w/2-.032),.382,.998+k*.089,.061,.357,.078)
    a.m('木板底部设内收横托')
    for x,w in seats:
        for u in (-.391,0.,.391):
            b('423833',x+w*u,.532,1.218,.074,.057,.473)
            b('493f37',x+w*u,.362,1.218,.079,.302,.082)
    a.m('雨水顺落水边下缘的压条收口')
    for x,n in RUNS:
        mid=x+.5*n*PITCH+282.37
        for q in pair:
            b(A,mid,3.563,q*(RIGHT+.066),n*PITCH+.183,.046,.022)
            b('878f90',mid,3.541,q*(RIGHT+.076),n*PITCH+.183,.017,.036)


garden=[('fw55Colonnade','图二 · 水庭廊园',(-282.37,-58.826,0,1),'IMG_4146–4151',gallery,40)]
