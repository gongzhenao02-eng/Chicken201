"""The rolling shell and the west brook. Coordinates in the two original
frames, including the split courses of granite and the seven flat treads.
"""
from survey81.parts import *
from landmarks.dome_grade import CENTER, RIDGE, CREST, LANE, BANK, lawn_height
from meridian69 import ROW, CENTRES
from creek45 import world, flight, path, bank, C, SN, TREAD, BRIDGE, DECK, STEPS

def build(site):
    m=station(site)
    cx,_,cz=CENTER
    axis=RIDGE+.552
    radius=2.438
    def polar(t,r,y):
        return cx+r*sin(t),y,cz-r*cos(t)

    def arc(a,start,end,n,inner,outer,y,c,gap=.001):
        step=(end-start)/n
        for i in range(n):
            t=start+step*i+.5*gap
            k=t+step-gap
            quad(a.s,c[i%len(c)],[polar(v,r,y) for v,r in
                ((t,inner),(t,outer),(k,outer),(k,inner))],both=True)

    a=m('O31','天文台东轴 · 六片扇壳的端板铆点和轴承压环',
        cx+2.645,axis+.131,cz,E,1.32,'依官网侧影和现有扇壳的分角与半径，固定件为近似',side=.3)
    for q in (-1,1):
        for deg,r in ((26.9,2.496),(50.8,2.555),(76.7,2.616)):
            t=deg*pi/180
            for h in (.202,.269):
                x=q*h*cos(t)
                y=axis+h*sin(t)
                a.line('61645f',(x,y,r-2.63),(x,y,r-2.619),.021,7)
                a.line('c7c6ba',(x,y,r-2.619),(x,y,r-2.605),.013,6)
    for j in range(20):
        def p(i,d):return .15*sin(tau*i/20),axis+.15*cos(tau*i/20),d
        a.line('b1b3a9',p(j,-.016),p(j+1,-.016),.009,5)

    a=m('5133 5134','天文台小检修门 · 卷边铰链与折弯压柄',
        cx-.612,axis-.056,cz-2.36,N,1.28,'沿既有小门贴合圆筒曲面，铰链节数及压柄深度为推定',side=.25)
    def drum(x,y):
        return cz-sqrt(radius**2-x*x-max(0,y-axis)**2)
    for y in (RIDGE+.194,axis+.267):
        for i in (-1,0,1):
            h=y+i*.029
            z=drum(.853,h)
            a.s.reed('878b89' if i else 'c9cac1',(cx-.853,h-.013,z-.028),
                     (cx-.853,h+.013,z-.028),.016,7)
        for x in (.805,.899):
            box(a.s,'b7b9b1',cx-x,y,drum(x,y)-.019,.064,.048,.016)
    z=drum(.315,RIDGE+.526)
    for j in (-1,1):
        box(a.s,'737975',cx-.316-.036*j,RIDGE+.527,z-.048,.017,.026,.058)
    box(a.s,'b0b4aa',cx-.316,RIDGE+.527,z-.08,.098,.026,.016)

    a=m('O31 5133','天文台筒身 · 弧形勒脚折边及分段伸缩缝',cx+1.63,RIDGE+.068,
        cz-1.879,(.65,-.76),2.12,'参照白壳底缘的细灰线，按实有圆筒半径分段',rise=.34)
    for j in range(48):
        t=j*tau/48+.004
        k=t+tau/48-.008
        arc(a,t,k,2,2.437,2.481,RIDGE+.077,('b2b4ac',),0)
        quad(a.s,'888b84',[polar(v,2.492,h+RIDGE) for v,h in
            ((t,.021),(k,.021),(k,.052),(t,.052))],both=True)

    # Use the edge chord for Z, never radial distance as a walk coordinate.
    def edge(r):return sqrt(r*r-LANE*LANE)
    a=m('5134 5133','观测坡道 · 浅色花岗岩中缝与粗面石粒',
        cx,lawn_height(6.8),cz-edge(6.8),N,3.14,'按原十四道坡面分段，板缝与石粒明暗参考近照',rise=.396)
    rng=Random(5134)
    for i in range(14):
        r=CREST+(BANK-CREST)*i/14
        r1=r+(BANK-CREST)/14
        mid=.571*r+.429*r1
        def g(t,x,r0,r1):
            return cx+x,lawn_height(r0)*(1-t)+lawn_height(r1)*t+.007,cz-edge(r0)*(1-t)-edge(r1)*t
        quad(a.s,'807f75',[g(t,x,r,mid)for t,x in ((0,-.008),(1,-.008),(1,.008),(0,.008))],both=True)
        for j in range(24):
            x=rng.uniform(-.93,.93)
            t=rng.uniform(.077,.91)
            quad(a.s,rng.choice(('bfb8a6','8b8677','757366')),
                [g(t+u,x+v,mid,r1) for u,v in ((-.044,.008),(.019,.024),(.052,0),(.003,-.026))],both=True)

    a=m('5134','观测坡脚 · 入口前的横向暗沟和矩形格栅',
        cx,.067,cz-edge(11.595),N,2.26,'仅在现有沟内补暗色篦盖，孔型近似',rise=.473)
    a(0,.053,0,1.991,.013,.215,'403d39')
    for j in range(34):a((j-16.5)*.058,.063,0,.025,.014,.196,'77766f')
    for q in (-1,1):a(0,.066,q*.101,2.003,.015,.023,'99978d')

    a=m('5133 5134','草丘环道 · 扇面小砖与边带收口',*polar(.414,12.656,.078),
        (.402,-.916),3.759,'仅处理草丘东北侧原有环道，砖色参考入口实拍',side=.441,rise=.49)
    for i in range(6):
        arc(a,.096,.868,20+i%2,11.913+i*.272,12.17+i*.272,.076,
            ('a8a699','b4b1a2','aaa699','b3ab9f'))
    arc(a,.096,.868,12,13.592,13.704,.082,('c3bfaf','bcb6aa'))

    a=m('5134 5129','林道尽端 · 细方砖过渡到环道的短横排',cx,.079,155.13,N,
        3.61,'依近景砖行密度重新排布，收于原环路前',rise=.499,grade=28)
    paving(a,2.921,3.748,14,23,('ada995','aca694','b3ac9d','a39e90'))
    for j in range(12):a((j-5.5)*.242,.073,-1.949,.231,.021,.122,'bdb6a8')

    a=m('5131 5129','树阵西侧 · 草坪与低篱之间的枯叶带',cx-4.34,.108,126,
        E,2.798,'近照可见落叶堆积，范围控制于树列以外',side=.051,rise=.434,grade=51)
    for j in range(111):
        x,y,z=a.p(rng.uniform(-3.71,3.71),rng.uniform(.028,.066),rng.uniform(-.457,.364))
        a.s.leaf(rng.choice(('a47f39','946133','9d8747','8b6c32','bc995c')),
                 (x,y,z),2.391*j,rng.uniform(.099,.201),.023,.042,.016)

    a=m('5131','树阵东侧 · 树池外翻的弧形麦冬长叶',cx+ROW-.76,.239,CENTRES[-1],
        W,2.14,'依实拍下垂轮廓，复用最后两棵树的根心',side=-.597,rise=.467,grade=51)
    for z in CENTRES[-2:]:
        for j in range(51):
            t=2.399*j
            k=rng.uniform(.89,1.08)
            def blade(r,h,w):
                return cx+ROW+k*r*cos(t)+w*sin(t),k*h,z+k*r*sin(t)-w*cos(t)
            c=rng.choice(('4d6a3d','789049','587244','617840'))
            for (r,h),(p,y) in (((.26,.31),(.54,.421)),((.54,.421),(.774,.227)),((.774,.227),(.872,.056))):
                quad(a.s,c,[blade(r,h,-.014),blade(p,y,-.01),blade(p,y,.01),blade(r,h,.014)],both=True)

    def creek(ref,title,u,y,v,n,dist,note,**kw):
        x,z=world(u,v)
        return m(ref,title,x,y,z,n,dist,note,**kw)
    def xyz(u,y,v):
        x,z=world(u,v)
        return x,y,z
    east=(C,-SN)
    west=(-C,SN)
    north=(-SN,-C)

    a=creek('046 041','溪桥东引道 · 两侧纵木拼缝与端头暗榫',11.65,.168,.99,
        east,2.891,'沿原木台宽度，仅补行走面两侧收口，榫距为推定',side=-.222,rise=.53)
    for q in (-1,1):
        for i in range(7):
            u=(BRIDGE+(14.16-BRIDGE)*(i+.5)/7)
            b=Plane(a.s,*world(u,.99*q),*east)
            b(0,.15,0,.145,.029,1.097,'80563f' if i%2 else '926348')
            for d in (-.441,.441):
                b(0,.171,d,.071,.014,.052,'483831')

    a=creek('5128 046','西桥阶 · 木踏面前缘包角与锻铁短钉',-5.26,flight(5.26),0,
        west,2.825,'按西侧七级踏面中心取高，不改变现有台阶',rise=.367)
    for j in range(STEPS):
        u=-(BRIDGE-TREAD*(j+.5))
        b=Plane(a.s,*world(u,0),*west)
        y=flight(u)
        b(0,y-.028,.178,2.121,.052,.022,'795337')
        for q in (-1,1):
            b(q*.935,y-.036,.188,.182,.073,.016,'503d31')
            b.line('b2a284',(q*.941,y-.035,.197),(q*.941,y-.035,.212),.015,6)

    a=creek('5128','拱桥北立面 · 顺拱弯曲的层压木外沿与跨中拼条',0,flight(0)-.191,-1.16,
        north,4.875,'沿原木梁外表面细分，层压构造为类比',rise=.157)
    for i in range(48):
        u=BRIDGE*(i/24-1)+.008
        v=u+BRIDGE/24-.016
        for j in range(2):
            y=.157+.045*j
            quad(a.s,'76533f' if j==0 else '684333',
                [xyz(t,flight(t)-h,-1.128)for t,h in
                    ((u,y),(v,y),(v,y+.032),(u,y+.032))],both=True)
    for i in range(-3,4):
        u=i*BRIDGE/4
        b=Plane(a.s,*world(u,-1.213),*north)
        b(0,flight(u)-.19,-.014,.117,.214,.072,'624837')
        for j in (.124,.244):b.line('977853',(0,flight(u)-j,.022),(0,flight(u)-j,.041),.027,6)

    a=creek('041 5128','拱桥南栏 · 扶手磨痕和木纹开裂线',1.104,flight(1.104)+1.08,1.012,
        north,1.164,'木材色泽取自栈道实拍，磨损程度估算',rise=.613,side=.094)
    for i in range(48):
        u=(i-24)*.181
        z=1.012+rng.uniform(-.037,.037)
        w=rng.uniform(.004,.012)
        quad(a.s,rng.choice(('735244','c08d67','b18162')),
            [xyz(u+x,flight(u+x)+1.077,z+d) for x,d in
             ((0,-w),(.108,-w),(.172,w),(.054,w))],both=True)

    a=creek('046','观景木台 · 救生圈固定架与上部包绳',2.65,1.141,8.361,
        east,1.521,'沿用现有圈体外径，支架及扎带为近似',side=.318)
    for j in (-1,1):
        b=Plane(a.s,*world(2.48,8.361+j*.153),*east)
        b(0,1.185,0,.084,.012,.097,IRON)
        b(0,1.197,.077,.045,.022,.241,'938764')
        b(0,1.143,.195,.049,.127,.023,'806c50')
        b.line('c7b989',(0,1.139,.207),(0,1.139,.22),.016,6)

    a=creek('041 046','西溪木道北端 · 临水木桩的斜向短撑',path(-12,-1)+.997,.366,-12,
        east,2.922,'依原立柱分段计算，沉水部分不延伸',side=.59,rise=.286)
    n=round((49.5-1.081)/1.876)
    for j in range(n-8,n-3):
        v=-49.5+(49.5-1.081)*j/n
        u=path(v,-1)+.993
        for s in (-1,1):
            a.s.reed('553b2c',xyz(u,.562,v),xyz(path(v+.33*s,-1)+.986,.159,v+.33*s),.043,4)

    a=creek('041','西溪南栈道 · 扶栏接头的包边与长圆形栓眼',path(28.649,-1)+1.077,.802,28.649,
        east,1.684,'沿原栏杆上、下横木相接处，五金为推定',side=-.294)
    n=round((36-1.081)/1.876)
    for j in range(10,16):
        v=1.081+(36-1.081)*j/n
        b=Plane(a.s,*world(path(v,-1)+.993,v),*east)
        for y in (.786,1.135):
            b(0,y,.066,.247,.08,.023,'694933')
            for k in (-1,1):b.line('bba078',(k*.072,y,.08),(k*.072,y,.095),.017,6)

    a=creek('041 046','东岸木道南头 · 顺岸长叶和浅褐色穗梗',bank(43,1)-1.257,.282,43,
        west,3.309,'依木道侧面水草高度，穗形和密度类比',side=.536,rise=.386,grade=51)
    for j in range(38):
        v=39.83+j*.168
        u=bank(v,1)-rng.uniform(1.14,1.485)
        p=xyz(u,.012,v)
        for k in range(5):
            a.s.leaf(rng.choice(('6d7530','90974c','a0a356')),p,k*2.4+j,
                     .263,rng.uniform(.152,.627),.019,.016)
        if j%3==0:
            q=xyz(u-.1,.699+.162*sin(j),v+.044)
            a.s.reed('858342',p,q,.009,4)
            a.s.blob('b99a5e',q,(.021,.094,.021),4,2)

    a=creek('5128 041','拱桥北湾 · 贴水的小簇浮叶与暗色叶脉',-2.379,.057,-6.633,
        east,2.916,'按水面高程定位，叶形为同类水生植物估计',side=-.32,rise=.597,grade=52)
    for j in range(36):
        u=-2.338+.406*cos(j*2.45)+rng.uniform(-.296,.26)
        v=-6.601+(j-18)*.13+.223*sin(j)
        y=.048+(j%5)*.003
        k=rng.uniform(.067,.151)
        for h in range(7):
            def p(t,r):
                return xyz(u+k*r*cos(t+j),y+.012*r,v+.78*k*r*sin(t+j))
            t=h*.793
            quad(a.s,'718042' if h%3 else '84934a',
                [p(t,.036),p(t+.011,1),p(t+.78,1),p(t+.793,.036)],both=True)
