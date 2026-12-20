"""IMG_4146 through IMG_4151, north mirror court. Local +Z south."""
from .form import *
SITE=(-281.66,-72.25,0,1)
REF='IMG_4147–4150'
def stone(a):
    b=a.b;m=a.m
    m('花岗岩斜坡托住台面，外圈不再竖直悬空')
    b('6e705f',0,.189,0,10.03,.377,5.24)
    for k in pair:
        for axis in (0,1):
            w,h=(5.04,2.64) if not axis else (2.64,5.04)
            def p(f,y,r):return (f*(w+r),y,k*(h+r)) if not axis else (k*(h+r),y,f*(w+r))
            n=11 if axis==0 else 6
            for i in range(n):
                l=2*i/n-1+.0012;r=2*(i+1)/n-1-.0012
                a.q(('c4b79f','cabfab','b8ae9c','bfb49e')[(i+axis)%4],p(l,.01,.32),p(r,.01,.32),p(r,.397,0),p(l,.397,0))
    m('池角通长对拼，短向压顶收在长边以内')
    for k in pair:
        for i in range(10):b('b5ad9e',1.009*(i-4.5),.431,k*2.535,1.002,.077,.231)
        for i in range(5):b('aaa396',k*4.926,.431,(i-2)*.966,.228,.077,.956)
    m('斜墙石缝退成暗槽，消除板缝透光')
    for side in pair:
        for i in range(1,11):
            u=i/5.5-1
            a.beam('7f7666',.007,(5.35*u,.018,side*2.95),(5.039*u,.406,side*2.635))
        for i in range(-2,3):
            a.beam('7f7666',.007,(side*5.357,.018,2.95*i/3),(side*5.04,.406,2.638*i/3))
    m('压顶下留水平阴缝和外挑滴水唇')
    for side in pair:
        b('73685a',0,.396,side*2.641,10.09,.021,.015)
        b('756c60',side*5.045,.396,0,.014,.021,5.282)
    m('暗色砂岩池底压住旧绿地及地坪')
    b('514f43',0,.363,0,9.72,.079,4.93)
    m('浅池内壁沿水线加深，降低露底的反光')
    for side in pair:
        b('7c7768',0,.41,side*2.431,9.683,.091,.052)
        b('736f61',side*4.825,.41,0,.056,.091,4.851)
    # The installed piece is folded paving. Every flat pair meets along
    # the diagonal at the water plane. There are no free standing blades.
    m('斜向错行石面，折面从边缘缓落入水')
    for j in range(5):
        for i in range(10):
            x=(i-4.5)*.96;z=(j-2)*.96
            q=(-1)**(i+j)
            A0=(x-.476,.462,z-q*.476);B0=(x+.476,.457,z-q*.476)
            C0=(x+.476,.437,z+q*.476)
            a.q(('b1aaa1','a69d8e','bdb4a1','aca798')[(i+3*j)%4],A0,B0,C0)
            for u,v in [(A0,B0),(B0,C0),(C0,A0)]:
                a.q('756e60',u,v,(v[0],.391,v[2]),(u[0],.391,u[2]))
    m('对角线湿边形成连续的折返水纹')
    for j in range(5):
        for i in range(10):
            x=(i-4.5)*.96;z=(j-2)*.96;q=(-1)**(i+j)
            a.q('938e81',(x-.476,.463,z-q*.476),(x+.476,.438,z+q*.476),(x+.46,.438,z+q*.476),(x-.476,.463,z-q*.46))
    m('西端回水暗槽藏在抬起的石檐内')
    b('313934',-4.776,.449,0,.061,.034,4.788)
    for i in range(13):b('827d6d',-4.775,.468,(i-6)*.362,.077,.007,.036)
    m('东端与水庭相接的窄边界石')
    for j in range(7):
        b('aea592',5.499,.023,(j-3)*.894,.231,.044,.879)
        b(G,5.627,.025,(j-3)*.894,.017,.048,.877)
    m('池前换回通铺灰砖和顺直分界缝')
    for i in range(14):
        for j in range(4):
            b(('b7b2a6','b3afa8','aba99e')[(j+2*i)%3],(i-6.5)*.78,.014,3.341+.704*j,.774,.029,.7)
    m('底脚用深色刷面花岗石防溅带收住')
    for side in pair:
        b('948e84',0,.021,side*3.024,10.861,.044,.141)
        b('8a8478',side*5.421,.022,0,.141,.042,5.991)

def pool(S,put,rows=None):
    make(S,put,[('fw52NorthBasin','图二 · 几何浅池',SITE,REF,stone,24),
        ('fw52StillWater','图二 · 几何浅池',SITE,REF,mirror,30)],rows)
def mirror(a):
    a.m('连续浅水在石面之间露出三角形倒影')
    tile(a.s,'797967',SITE[0],.433,SITE[1],9.68,4.88)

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
