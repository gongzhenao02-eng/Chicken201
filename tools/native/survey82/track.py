"""V82. Layered track furniture, rain protection and court hardware."""
from survey81.parts import *
from oval69 import world, SKEW, WEST_MAST, CX, CZ
from stands67 import BACK_PIT
from terrace69 import RAMP_A, slope


def build(site):
    m=station(site)

    # The steel support below the coloured bucket is a continuous channel.
    # Mount to the first row of the middle bank, preserving all the glyphs.
    a=m('3597 3595','浅绿座首排 · 白搪瓷座托和底部黑胶垫',366.851,2.426,-153.5,W,2.516,
        '按实拍浅色托座断面，座宽取旧座位中心距，垫片厚度估计',side=.37,rise=.303)
    for j in range(24):
        u=(j-11.5)*.5928+(.066 if j==0 else 0)
        a(u,2.404,-.114,.503,.049,.374,'c3c2b9')
        a(u,2.388,.054,.492,.017,.044,INK)
        for q in [-1,1]:
            a(u+q*.205,2.417,.068,.062,.06,.04,MILK)
            a.line(IRON,(u+q*.205,2.418,.086),(u+q*.205,2.418,.096),.011,6)

    a=m('3587 3593','看台前廊北段 · 原落水槽分段压框和提盖拉片',364.276,2.067,-172.136,E,1.719,
        '保留原有六孔沟板，按原块长估算压框和提手尺寸',rise=.834,side=.66)
    pitch=17/37
    for j in range(-9,10):
        u=j*pitch-1.636
        for q in (-1,1):
            a(u,2.057,q*.119,pitch-.009,.023,.029,'848885')
            a(u,2.067,q*.121,pitch-.018,.012,.014,AL)
        a(u+pitch*.5,2.061,0,.016,.017,.237,'aaa99f')
        if j%3==0:
            a(u,2.06,0,.062,.016,.208,'4d504e')
            a(u,2.074,0,.024,.022,.137,'979992')
            for q in (-1,1):a(u,2.076,q*.078,.047,.022,.038,'acb1ab')

    a=m('3597 3601','绿色看台中间过道 · 踏面白色补痕与两侧填缝',370.207,3.586,-118.,W,2.624,
        '按照片的浅色修补带，缺损轮廓与落点近似',rise=.096,side=.127)
    # Ragged continuous repairs (3597) step down the risers rather
    # than spreading disconnected bright rectangles over the aisle.
    rng=Random(3597)
    for j in range(20):
        x=366.90+.47*j
        y=2.1935+j*.1865
        for q in (-1,1):
            box(a.s,'6a665d',x+.241,y+.006,a.z+q*.987,.448,.014,.032)
        for k in (-1,1):
            if k<0 and 4<j<11:continue
            def seam(t):
                return a.z+k*(.388+.181*sin(t*.594))+.048*sin(t*.96)
            def tread(t):
                z=seam(j+t)
                r=rng.uniform(.033,.079)
                return [(x+.47*t,y+.013,z+d*r) for d in (-1,1)]
            start=tread(0)
            quad(a.s,'908e85',[(x-.025,h,seam(j)+r) for h,r in
                ((y-.168,-.045),(y-.168,.045),(y,.059),(y,-.056))],both=True)
            for i in range(3):
                end=tread((i+1)/3)
                quad(a.s,'c8c4b8',start+end[::-1],both=True)
                start=end

    a=m('3591 O12','蓝座顶排 · 背板上沿石帽接缝与下翻滴边',376.747,6.972,-187.573,W,2.917,
        '按蓝色背板原模型顶高分块，滴水边为近似',side=.598,rise=.375)
    for i in range(12):
        u=(i-5.5)*1.414
        a(u,7.049,-.188,1.396,.035,.453,'cbc8bd')
        a(u,7.005,.04,1.397,.088,.033,'9c9b91')
        a(u,6.958,.028,1.398,.018,.058,INK)

    a=m('3587','看台南侧折返坡道 · 顺坡分段防滑条和边缘细沟',369.163,slope(369.163,RAMP_A),RAMP_A,E,2.671,
        '按现有折返坡道高差贴合，横纹间隔为估计',rise=.484,side=.025)
    for j in range(19):
        x=366.085+j*.504
        for k in range(2):
            xx=x+k*.061
            box(a.s,'77756b' if not k else 'd3cfc0',xx,slope(xx,a.z)+.008,a.z,.028,.011,1.458)
    for q in (-1,1):
        def edge(x):
            return (x,slope(x,a.z)+.009,a.z+q*.762)
        a.s.reed('6d6b61',edge(365.92),edge(375.431),.016,5)

    # Photo 3631 shows short yellow inserts on a darker backing alongside
    # the curved sprint lane. Keep the other white race lines uninterrupted.
    tx,tz=world(36.0682,31.48)
    a=m('3631 3633','接力直道 · 黄短标两端橡胶压缝及深色底边',tx,.023,tz,W,2.922,
        '沿既有黄虚线坐标布置，压缝宽度按照片估计',rise=.662,side=.294)
    for i in range(15):
        x,z=world(36.0682,21.5+i)
        b=Plane(a.s,x,z,-1,SKEW)
        b(0,.012,0,.343,.016,.113,'562d2e')
        b(0,.023,0,.288,.006,.076,'e8b93d')

    a=m('3626','替补席中段 · 不锈钢脚踏板和上面压筋',362.019,.234,-169.,W,2.378,
        '参照替补席推定横向踏板位置，棱条数量推定',rise=.326,side=.574)
    for j in range(4):
        u=(j-1.5)*1.45
        a(u,.232,-.126,1.431,.044,.341,'a6b3ae')
        for k in range(5):
            a(u,.26,-.256+k*.067,1.422,.018,.029,'d0d6d1')
        a(u,.225,.048,1.438,.061,.025,'e1e2dc')

    a=m('3624 3626','南侧双联棚 · 中间拱肋的双面压片及橡胶隔条',362.422,1.463,-93.933,W,2.602,
        '按双棚侧挡相邻断面推算套接宽度，保持拱弧',rise=.106,side=.352)
    for q in [-1,1]:
        for j in range(4):
            y=.432+j*.538
            a(q*.054,y,.103,.105,.107,.106,'e5e5dc')
            a.line(IRON,(q*.054,y,.155),(q*.054,y,.177),.018,6)
    a(0,1.302,.112,.051,1.962,.054,'364445')
    for j in range(10):
        def arc(k):
            t=.202*k
            return (362.76+.948*cos(t),1.391+.968*sin(t),a.z)
        a.s.reed('788486',arc(j),arc(j+1),.036,6)

    # Entrance and the recessed fittings use the tunnel origin (371,-140).
    a=m('3634 3628','通道北侧折伞 · 束伞织带、扣环和底座拉片',367.869,1.31,-143.29,S,2.155,
        '保留三把已有收伞，织带与底座按照片深色细节拟合',rise=.074,side=.448)
    for j in range(3):
        x=366.78+j*1.089
        a.s.disk('233b44',x,1.34,a.z,.182,.103,n=14)
        a.s.disk('829397',x,1.377,a.z,.186,.012,n=14)
        a(x-a.x,1.341,.18,.076,.064,.029,'abbab6')
        a(x-a.x,1.342,.195,.045,.033,.014,INK)
        a(x-a.x,.191,.182,.673,.035,.051,IRON)
        for q in (-1,1):a(x-a.x+.284*q,.084,.34,.054,.093,.028,AL)

    a=m('3634','通道饮水台 · 接水格栅、冲孔面和龙头侧压柄',372.95,1.045,-136.777,N,1.529,
        '饮水台沿用原模型，近景格栅和压柄采用同类装置尺度',side=-.49,rise=.326)
    for j in range(-5,6):
        span=2*sqrt(.151**2-(j*.026)**2)
        a(j*.026,1.078,-.176,.012,.016,span,'bdc7c4')
    for k in range(2):
        for j in range(6):
            a(-.208,.306+k*.251+j*.029,.087,.264,.014,.018,IRON)
    a.line(AL,(-.136,1.342,-.29),(.022,1.342,-.29),.022)
    a(-.137,1.349,-.264,.072,.048,.139,'a9babb')

    a=m('3634','通道顶部 · 横梁下双排管箍和悬挂支点',371.249,3.173,-141.55,S,2.316,
        '按顶管过梁点取位，连接片尺寸参照可见管径',rise=-.525,side=.53)
    for j in range(6):
        x=366.419+2.16*j-a.x
        for off in (0,3.1):
            a(x,3.139,off,.126,.039,.184,'686f72')
            for q in (-1,1):a(x,3.211,off+q*.073,.117,.151,.028,AL)
            a.line(MILK,(x-.061,3.168,off),(x+.061,3.168,off),.054,9)

    a=m('3634','东出口斜撑 · 两侧三角加劲片和下锚座',377.776,1.394,-136.785,E,2.158,
        '逐段对准出口钢架，接头钢板和固定件为推定',side=.582,rise=.169)
    for sign in (-1,1):
        for x in (376.938,377.637):
            box(a.s,'4e5452',x,.141,-140+3.595*sign,.289,.214,.294)
            for y in (.286,1.394,2.468):
                z=-140+sign*(3.595-(y-.189)*.777/2.462)
                box(a.s,'757b79',x,y,z,.292,.208,.207)
                for q in (-1,1):
                    quad(a.s,'616869',[(x+q*.149,y+dy,z+dz*sign) for dy,dz in
                         ((-.103,.111),(-.103,-.194),(.173,-.194),(.173,-.157))],both=True)
                    for v in (-.056,.056):
                        a.s.reed('c4c6b9',(x+q*.144,y+v,z),(x+q*.165,y+v,z),.027,6)

    # Match stadium31's local longitudinal coordinate and fixed edge.
    tx=363.234
    pitch=.497*(1+SKEW**2)
    tz=CZ-SKEW*(tx-CX)-pitch*2.5
    a=m('3634','跑道外侧接缝 · 过道前的排水孔口与灰石嵌砖',tx,.017,tz,E,2.082,
        '沿原跑道着色器的短孔轴线，套圈与过渡砖厚度为近似',side=.876,rise=.778)
    for j in range(-7,8):
        a(j*pitch,.007,0,.258,.014,.073,'69443c')
        a(j*pitch,.016,0,.217,.009,.043,'352f2d')
        for k in (-1,1):
            a(j*pitch,.017,.03*k,.226,.009,.011,'71524b')
    for j in (-1,1):a(j*3.559,.043,1.377,.341,.021,.303,'706e67')

    x,z=BACK_PIT
    a=m('3641','看台后坡梯 · 沿墙扶手回弯和分段托耳',x-1.208,.659,z+3.1,E,1.639,
        '以原斜扶手高差为准，托耳间距推定',side=-.861,rise=.423)
    for q in [-1,1]:
        for j in range(6):
            u=x+q*1.211
            v=z+3.805-1.376*j
            h=1.001-1.376*j*3.492/7.568
            box(a.s,'707774',u,h-.096,v,.119,.163,.079)
            a.s.reed(AL,(u-.01*q,h,v-.043),(u-.01*q,h,v+.043),.042,7)
        a.s.reed(AL,(u,1.,z+3.805),(u,.985,z+4.389),.037,8)
        a.s.reed(AL,(u,.985,z+4.389),(u,.682,z+4.389),.037,8)

    a=m('3641','玻璃坡棚 · 平接夹座与窗下挡水边',x+1.343,1.019,z+2.536,W,1.623,
        '夹具从原八根立杆定位，底部导水边用浅色金属',rise=.248,side=.656)
    for j in range(7):
        u=1.687*j-5.905+.8435-2.536
        a(u,.958,.047,1.585,.058,.079,'878f87')
        for k in [-.67,.67]:
            a(u+k,1.016,.061,.128,.171,.084,'757d7f')
            a.line('dadbd0',(u+k,1.042,.102),(u+k,1.042,.119),.021,8)

    a=m('3638 3643','后墙筛孔板 · 底部折面踢脚及阴缝',378.682,.256,-169.74,E,2.316,
        '按折板现状的锯齿形基线放样，高度由底部透光带估计',rise=.471,side=.665)
    for j in range(8):
        def foot(k,y):
            return (377.70+.747+.187*y+.114*(k%2)+.044,y,-179+k*2.125)
        quad(a.s,'7a7e7e',[foot(j,.048),foot(j+1,.048),foot(j+1,.262),foot(j,.262)],both=True)
        a.s.reed('bec6c0',foot(j,.272),foot(j+1,.272),.022,5)

    a=m('3619 3724','西南灯塔腰台 · 检修网板与分区线槽',WEST_MAST[0],11.994,WEST_MAST[1],E,2.922,
        '按照片环形平台缩放，检修孔隙分区为估计',rise=.556,side=.52)
    for j in range(16):
        def p(k,r,h=11.974):
            return a.p(r*cos(k*pi/8),h,r*sin(k*pi/8))
        a.s.reed('98a2a2',p(j,.226),p(j,.841),.022,5)
        if j%4==1:a.s.reed(IRON,p(j,.247,12.02),p(j,.766,12.02),.047,5)
        for ring in (.38,.481,.592,.689,.788):
            a.s.reed('acb4b6',p(j,ring),p(j+1,ring),.014,5)

    a=m('3619','北弯灰色设备房 · 短墙端部双折包角和水平接缝',352.423,2.491,-221.406,W,2.745,
        '按短墙六格分段，包角宽度及压片层数推定',side=-.726,rise=.271)
    pitch=8.311/6
    for j in range(6):
        u=(j+.5)*pitch-.671
        a(u,2.496,.011,pitch-.018,.044,.061,'4b5154')
        for k in (.322,2.363,3.849):
            a(u+pitch*.5-.069,k,.019,.084,.088,.043,AL)
            a(u+pitch*.5-.069,k,.044,.028,.031,.016,IRON)
    for j in range(4):
        a(-.66,j+.501,.026,.189,.985,.097,'74777a')
        a(-.726,j+.501,-.102,.075,.985,.347,'8a8e8d')
        a(-.592,j+.501,.078,.024,.981,.029,'a7b3b4')

    a=m('O15 O14','北场网顶白带 · 对折包边与穿绳铆钉',257.478,.923,-204.088,N,1.642,
        '用原绳高随跨中下垂，包边宽度取常见网带比例',side=.627,rise=.298)
    for j in range(20):
        def head(i):return .917+.148*abs((i-10)/10)
        x=(j-10)*.6538
        for q in (-1,1):
            quad(a.s,'e4e5dd',[a.p(x+.6538*dx,head(j+dx)+dy,.021*q)
                 for dx,dy in ((0,-.055),(1,-.055),(1,.021),(0,.021))],both=True)
        a.line(AL,(x,head(j)-.038,-.035),(x,head(j)-.038,.035),.012,6)

    a=m('3729 3723','南场深绿围布 · 中部搭接压带和双头扣',266.023,1.169,-79.426,W,2.204,
        '沿原布网分跨留接缝，套扣形状和金属色按同类围网推定',rise=.227,side=-.47)
    for j in (-1,0,1):
        u=j*3.0458
        a(u,1.122,.027,.151,1.829,.068,'264937')
        for k in range(5):
            a(u,.342+k*.38,.071,.162,.062,.047,'53715c')
            for q in (-1,1):
                a.line('acb8ac',(u+.052*q,.342+k*.38,.09),(u+.052*q,.342+k*.38,.109),.012,6)

    a=m('O15','北场尽端 · 绿色挡布上沿拉绳和固定钩',257.77,1.798,-221.646,S,2.963,
        '沿底线外原围挡，弧垂和吊钩节距推定',rise=.093,side=.562)
    for j in range(5):
        for k in range(6):
            def end(i):return ((j-2.5+i/6)*2.916,1.825-.047*sin(pi*i/6),-.011)
            a.line('527a60',end(k),end(k+1),.022,6)
            if k%2==1:
                u,h,d=end(k)
                a.line(AL,(u,h-.111,d),(u,h+.099,d),.013,5)
                a(u,h-.119,d,.07,.074,.06,'598069')

    a=m('3729 3723','球场外西向走道 · 沿网散落的棕色叶片和细枝',267.57,.073,-88.565,E,1.788,
        '按围网脚下碎叶估计分布范围，叶片密度随拍摄季节近似',rise=.793,side=.54,grade=51)
    rng=Random(3723)
    for j in range(82):
        u=rng.uniform(-3.79,3.79)
        d=rng.uniform(-.097,.51)
        a.s.leaf(rng.choice(('976733','946136','ac854a','907041')),a.p(u,.069,d),u*3,.141,.029,.034,.017)
        if j%9==0:a.line('836751',(u,.076,d),(u-.288,.071,d+.151),.009,4)
