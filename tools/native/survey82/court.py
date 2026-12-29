"""Conference centre and the water garden. Retain the glass, the through
bridge and its gaps. The new fascia is sampled on the existing roof grids.
"""
from survey81.parts import *
from pavilion69 import X,Z,BAY,TRUSS,GLASS,END,EAST_GLASS,roof
from bridge69 import rise, NORTH, RIGHT, SPINE
from basin69 import AXIS, grade, RAMP
from waters64 import X as RX, Z as RZ, RIVER, rise as ramp
from west69 import frame
from trellis69 import Z as TZ, RUNS, RIGHT as TZ_SIDE

def build(site):
    m=station(site)
    # O29. The upright folds read silver in sunlight, with a dark seam
    # around the upper edge. Short facets stay on the original parabola.
    a=m('O29 5085','湖心亭卷檐 · 顺曲面拼接的银灰立缝檐板',
        X,5.928,Z-7.383,N,7.083,'比照官网日景的竖缝、暗顶边和浅色折面，板宽按拱距匀分',rise=-.357)
    for q in (-1,1):
        def end(x,h,d):
            return X+x,roof(x)+h,Z+q*d
        for j in range(144):
            l=(j/36-2)*BAY
            r=l+BAY/36
            for h,k,d,col,gap in [(.003,.128,7.383,('b5bdbd','c1c5c3','b8bdbc')[j//3%3],.013),
                                  (.131,.168,7.384,'626c70',.0)]:
                u=l+(gap if j%3==0 else 0)
                v=r-(gap if j%3==2 else 0)
                quad(a.s,col,[end(x,y,d) for x,y in ((u,h),(v,h),(v,k),(u,k))],both=True)
            quad(a.s,'c4c8c5',[end(x,h,d)for x,h,d in
                ((l,.003,7.383),(r,.003,7.383),(r,-.019,7.36),(l,-.019,7.36))],both=True)

    a=m('O29 5075','湖心亭南檐 · 枝状白拱与屋谷之间的短腹板',
        X+BAY*.5,4.563,Z+TRUSS,S,2.167,'依据官网三角镂空内的白色竖肋，按模型弯梁间隙限高',rise=-.252)
    for j in (-1.5,-.5,.5,1.5):
        b=Plane(a.s,X+j*BAY,Z+TRUSS,0,1)
        b(0,4.559,0,.079,.149,.198,'bec3bf')
        b(0,4.614,0,.173,.037,.224,'e1e3de')
        for q in (-1,1):
            b(0,4.588,q*.116,.036,.211,.035,'e8e9e5')
            b(q*.117,4.492,.025,.116,.024,.253,'929da2')

    a=m('O29 5084','水庭北缘 · 高低交错的挺水阔叶与黄绿茎秆',
        X,.696,NORTH-.764,N,5.485,'官网正面可见密集下露茎秆，叠加在原种植带外沿，种类未确认',rise=.146,grade=51)
    rng=Random(5084)
    for j in range(105):
        u=(j-52)*.175
        d=.076*sin(u*2.219)+rng.uniform(-.15,.128)
        h=rng.uniform(.549,.884)-max(0,abs(u)-8.41)*.3
        tip=a.p(u+.081,h,d+.059)
        a.s.reed(rng.choice(('787442','9a9450','646b31')),a.p(u,-.01,d),tip,.012,4)
        for i in range(3):
            a.s.leaf(rng.choice(('597b37','56723f','87a251','72904a','a3b571')),
                     tip,j*1.99+i*2.094,rng.uniform(.19,.362),rng.uniform(.046,.26),.058,.016)

    a=m('O29 5084','北拱倒影前 · 小片断续浮叶与透水间隙',
        -204.658,.105,-29.032,N,2.831,'依官网浮叶分布补窄带，避开已有三簇及中轴倒影',rise=.531,grade=52)
    for i in range(42):
        u=(i-20.5)*.131
        v=.367*sin(i*.514)+rng.uniform(-.231,.223)
        r=rng.uniform(.07,.185)
        y=.083+.023*sin(i*1.768)
        def pt(t,k):
            return a.p(u+r*k*cos(i+t),y+.015*k*cos(t*2),v+.78*r*k*sin(i+t))
        for j in range(8):
            t=.701*j
            quad(a.s,rng.choice(('758f45','758a43','7d9447','849b50')),
                 [pt(t,.021),pt(t+.021,1),pt(t+.679,1),pt(t+.701,.021)],both=True)

    a=m('5075 5084','北拱西柱 · 救生圈外绕绳、四处束带和挂点',
        X-1.5*BAY,1.851,Z-TRUSS-.366,N,1.759,'依已有橙白圈位置，绳径及绳扣为估算',side=.391)
    def cord(t,r,d):
        return r*cos(t),1.842+r*sin(t),d
    for j in range(40):
        def knot(i):
            t=tau*i/40
            return cord(t,.389+.017*sin(4*t),.045)
        a.line('d2bb87',knot(j),knot(j+1),.012,5)
        if j%10==0:
            a.line('ad9265',cord(tau*j/40,.298,.055),knot(j),.019,5)
    a(0,2.185,-.106,.106,.041,.263,'656765')
    a(0,2.151,.037,.084,.116,.031,'777d79')

    a=m('037 5056','湖心亭东面 · 玻璃底部压条及开扇下角护片',
        X+EAST_GLASS+.129,.749,Z,E,2.706,'沿原四分格门窗，控制金属压边在框内',rise=.27)
    for j in range(4):
        u=(j-1.5)*GLASS/2
        a(u,.672,.011,GLASS/2-.161,.037,.048,'c2cbc6')
        for q in (-1,1):
            a(u+q*1.289,.725,.012,.194,.103,.027,'848d8c')
            a.line('c9cfcc',(u+q*1.289,.723,.026),(u+q*1.289,.723,.039),.013,5)

    a=m('O30 037','西翼檐下 · 端梁内侧分段暖白灯槽',
        X-END-1.073,5.502,Z,W,5.92,'参考夜景端部亮线，日间仅保留扩散板和连接件',rise=-.549)
    strip(a,14.328,12,.003)
    for i in range(13):a((i-6)*1.194,5.487,.006,.043,.094,.257,'a3a79f')

    a=m('037 5084','会议中心侧引桥 · 两色纵向板缝与深色过桥接缝',
        -220.9,rise(-220.9,-23.657)+.01,-23.657,W,4.284,'西坡各板独立取高，两端按原桥宽留空',rise=.472)
    for i in range(14):
        x=-226.864+.865*i
        for j in range(7):
            z=-26.096+.68*j
            quad(a.s,('a5a49b','b1b0a7','bbb8b1','aea99f')[(i*3+j*7)%4],
                 [(x+u,rise(x+u,z+v)+.014,z+v) for u,v in
                 ((0.,0.),(0.,.665),(.848,.665),(.848,0.))])
    a(0,rise(a.x,a.z)+.018,0,4.756,.015,.057,'77786f')

    a=m('5084 5085','水庭纵桥 · 坡面两侧的浅灰导边及石板压缝',
        AXIS,rise(AXIS,-32.843)+.014,-32.843,S,4.294,'按十余米引坡实际标高逐板放样，宽度比照石桥侧边',rise=.469)
    for i in range(17):
        z=SPINE+.06+i*.796
        for lo,hi,c in [(-1.268,-1.078,'c3bcaf'),(-1.062,-.014,'b0aea7'),
                        (0,1.05,'aeaba2'),(1.065,1.265,'c3bdaf')]:
            quad(a.s,c,[(AXIS+x,rise(AXIS,z+d)+.015,z+d)
                        for x,d in ((lo,0),(lo,.777),(hi,.777),(hi,0))])

    # The bearing positions are defined by bridge69.substructure, which uses
    # three spans along this short section and two supports per span.
    span=(NORTH-SPINE)/round((NORTH-SPINE)/4.83)
    z0=SPINE+2.5*span
    a=m('5084 5075','纵桥东侧 · 双墩间的钢托座与分层垫板',
        RIGHT-.179,.193,z0+.447,E,1.277,'按原桥最后一跨双墩间距补托座轮廓，水下高度不作推断',rise=-.018,side=.32)
    for j in (-.447,.447):
        z=z0+j
        h=rise(RIGHT,z)
        x=RIGHT-.105-.293
        box(a.s,'6c706b',x,h-.279,z,.421,.019,.436)
        box(a.s,'77766f',x,h-.243,z,.454,.053,.464)
        box(a.s,'acaba2',x,h-.204,z,.441,.023,.428)

    a=m('5091','北池石桥 · 中缝两侧的三列灰板和窄嵌线',
        AXIS,.058,-73.641,N,4.65,'两侧保留原桥压顶与灯具，板宽和切缝按实拍估算',rise=.394)
    paving(a,2.552,11.812,3,12,('a7a499','b1aea4','aaa89f','b8b6ae'),False)
    for q in (-1,1):a(q*1.284,.052,0,.022,.016,11.81,'7d7c74')

    a=m('5082 5093','北池东岸 · 沿水石板的粗面镶边与浅色压顶',
        -198.52,.154,-54.431,E,3.893,'按现有码头岸线反推板宽，朝水方向做阴角',side=.681,rise=.28)
    for i in range(15):
        u=(i-7)*.712
        a(u,.133,-.017,.698,.152,.026,('9e9e92','a3a396','96968c')[i%3])
        a(u,.226,-.146,.696,.023,.296,'c4c1b6')
        a(u,.071,.002,.696,.026,.014,'747570')

    tx=AXIS-.085+5.115
    a=m('5061 5082','北池树阵 · 木坐面端部倒角和两排暗钉',
        tx-2.136,.748,-55.1,W,2.387,'沿东侧原六根木条排布，紧固件间距以坐板长度推定',side=.668,rise=.519)
    for i in range(6):
        x=tx-(1.728+i*.091)
        for d in (-1,1):
            a.s.disk('47342a',x,.747,-55.1+1.494*d,.018,.008,n=7)
            box(a.s,'966a4e',x,.738,-55.1+1.69*d,.077,.026,.023)
        for j in range(6):
            tile(a.s,'906246' if j%2 else '754d36',x+.024*sin(i+j*2),.75,
                 -55.1+(j-2.5)*.491,.008,.316)

    a=m('5082','北池树阵 · 白干上方的三向抱箍和接头',
        tx,3.773,-46.865,N,1.817,'按原斜撑顶端间距，箍圈尺寸为估计',rise=-.463,side=.006)
    for y in (3.68,3.839):a.s.disk('85867c',tx,y,-46.65,.211,.029,n=16)
    for j in range(3):
        t=j*tau/3
        b=Plane(a.s,tx+.192*sin(t),-46.65-.192*cos(t),sin(t),-cos(t))
        b(0,3.756,.027,.097,.154,.037,IRON)
        for h in (3.715,3.801):b.line(AL,(0,h,.03),(0,h,.064),.021,6)

    a=m('5093','北池木平台 · 顺水错缝与边板铜色沉头',
        -177.625,.098,-84.222,S,2.784,'按原临水侧板范围和木面高度，固定件作同材质类比',rise=.517)
    for j in range(26):
        u=(j-12.5)*.332
        a(u,.093,.497,.316,.015,.084,'79573f' if j%3 else '856548')
        for v in (-.346,.333):a.s.disk('796047',*a.p(u,.097,v),.014,.011,n=5)
        if j%3==1:a(u,.093,-.003,.021,.013,.866,'614537')

    quay=Plane(None,RX,RZ,1,-RIVER)
    a=m('4042 4043','会议中心东门 · 白石立框脚的防溅板和细凹口',
        *quay.p(3.843,.43,1.941),(1,-RIVER),2.434,
        '利用原东门石框的实际外沿，分格与踢脚高度为估计',side=.101,rise=.394)
    b=Plane(a.s,RX,RZ,1,-RIVER)
    # The other cheek is covered by the top landing.
    u=3.843
    b(u,.242,1.913,.672,.392,.051,'bab9af')
    b(u,.448,1.944,.679,.021,.038,'858882')
    b(u,.475,1.938,.661,.026,.027,'d5d6cc')
    for j in (-1,1):b(u+j*.309,.244,1.946,.019,.364,.018,AL)

    a=m('4050 4049','无障碍坡道 · 扶手接驳套环和双层钢管托片',
        *quay.p(-8.76,ramp(8.76)+.797,3.98),(1,-RIVER),2.261,
        '依据栏杆原有两档高度，沿坡逐处定位接点，托片厚度估计',side=-.656,rise=.16)
    b=Plane(a.s,RX,RZ,1,-RIVER)
    for d,lo in ((2,4.49),(3.98,3.66)):
        for i in range(1,8):
            v=lo+(13.86-lo)*i/8
            for h in (.61,.912):
                p=ramp(v)+h
                b(-v,p-.039,d,.086,.084,.063,'8e9796')
                b.line('c5cbc8',(-v-.064,p-.004,d),(-v+.064,p+.004,d),.039,7)

    a=m('4061 4064','南廊入口 · 四级台阶的横向防滑槽与端部浅边',
        -224.28,.263,52.141,N,2.368,'按既有四级分高，保留中心指示灯和两边扶手',rise=.453)
    for i in range(4):
        y=.117*(i+1)
        z=51.75+i*.25
        for j in range(3):box(a.s,'777973',a.x,y+.004,z-.089+j*.038,2.738,.01,.012)
        for q in (-1,1):box(a.s,'b8b5aa',a.x+q*.946,y+.005,z,.014,.011,.227)

    a=m('4065 4066','南廊树下 · 通长木座的前沿面板和端头铜钉',
        -203.141,.487,51.343,N,2.264,'按东段坐墙宽度等分，端头颜色参考实拍',rise=.418)
    length=17.763
    for j in range(12):
        x=-209.073+length*(j+.5)/12
        box(a.s,'865a43' if j%2 else '83523d',x,.482,51.348,length/12-.017,.066,.017)
        for q in (-1,1):
            x1=x+q*.661
            a.s.reed('baa585',(x1,.483,51.342),(x1,.483,51.326),.013,6)

    f=frame(None)
    a=m('4127 4123','西门外挑白檐 · 分块压缝和檐底滴水线',
        *f.p(.981,3.795,2.519),(-1,1/6),4.211,'按原九格白檐分带，比照实拍接缝深浅',rise=-.424)
    b=frame(a.s)
    for j in range(9):
        x=-4.073+j*1.269
        b(x,3.673,2.517,1.254,.064,.054,'c1c4be')
        b(x,3.633,2.511,1.259,.019,.072,'7d8584')
        b(x-.626,4.037,2.511,.019,.702,.013,'a3a6a1')

    a=m('4123 4128','西门玻璃侧翼 · 竖框斜向折边和金属收头',
        *f.p(-6.471,1.882,1.268),(-1,1/6),3.333,'依西翼左侧既有三列竖框，收头深度按阴影推定',rise=.107)
    b=frame(a.s)
    # Seat the far jamb against the plaque return, with no cantilevered transom.
    for x in (-8.301,-6.471,-4.706):
        b(x,1.537,1.264,.074,2.831,.053,'889492')
        b(x-.022,1.53,1.305,.021,2.82,.032,'ced1cb')
        for y in (.188,2.812):b(x,y,1.277,.127,.113,.072,'a7aca9')

    start=RUNS[0][0]
    a=m('4146 4145','棚架西端 · 双级台阶压边和端面接缝',
        start-.623,.121,TZ,W,2.783,'依照片双低阶，接缝按既有四块拼石对齐',rise=.413)
    for i in range(2):
        for j in range(4):
            y=(i+1)*.1055
            z=TZ+(j-1.5)*.786
            box(a.s,'aaa99f',start-.84+i*.416,y-.054,z,.024,.087,.759)
            box(a.s,'d2cdbc',start-.752+i*.416,y+.005,z,.033,.012,.766)

    a=m('4146 4145','棚架东段 · 钢丝网两端的张紧套和螺栓',
        RUNS[1][0]+.29,3.681,TZ,E,3.136,'保留透空网格，连接套长度依据梁间距推定',rise=-.574)
    x=RUNS[1][0]
    for i in range(1,9):
        z=TZ-TZ_SIDE+i*2*TZ_SIDE/9
        a.s.reed('727a79',(x+.217,3.685,z),(x+.457,3.685,z),.022,7)
        for u in (.263,.397):
            a.s.reed('c4c8c2',(x+u,3.685,z),(x+u+.033,3.685,z),.032,6)
