"""Details registered to the actual 2.224 km sweep, including the return.
The R labels are photo groups. A reference is often a material analogy,
not proof that this fitting was photographed at this station.
"""
from .parts import *
from ring49 import Drive

def build(site):
    r=Drive()
    m=station(site)
    def at(n,t,side,offset,ref,title,note,y=.074,reach=3.32,heading=.74):
        d=r.width(t)+(r.layby(t) if side>0 else 0)
        x,_,z=r.pt(t,side*(d+offset),y)
        _,_,dx,dz=r.frame(t)
        # Look out from the carriageway. Tangent changes handedness
        # between the two sides. Signs are never transferred across it.
        a=m(ref,'R%02d · '%n+title,x,y,z,(side*dz,-side*dx),reach,
            '沿模型环路约 %d 米。%s，位置按模型推定'%(round(t),note),
            side=heading,rise=.46,grade=51 if y>.22 else 28)
        a.t=t
        a.side=side
        return a

    def seam(a,width,length,colors,offset=.26,high=.085,pitch=.734):
        # Subdivide bends before offsetting. Flip winding on the outside.
        count=round(length/pitch)
        def point(t,d):
            o=r.width(t)+(r.layby(t) if a.side>0 else 0.)
            return r.pt(t,a.side*(o+d),high)
        for i in range(count):
            u=a.t+length*(i/count-.5)+.011
            v=a.t+length*((i+1)/count-.5)-.011
            p=[point(u,offset),point(u,offset+width),point(v,offset+width),point(v,offset)]
            quad(a.s,colors[i%len(colors)],p if a.side>0 else p[::-1],both=True)

    def litter(a,w,d,n,seed):
        rng=Random(seed)
        for i in range(n):
            u=rng.uniform(-w/2,w/2)
            v=rng.uniform(-d/2,d/2)
            a.s.leaf(rng.choice(('997239','a88b4c','c09d60','7c7143','918247')),
                a.p(u,a.y+rng.random()*.013,v),rng.random()*tau,rng.uniform(.073,.158),
                .018,.023+rng.random()*.016,.009)

    def crossing(a):
        # A sequence of three close-set rows, outside the painted stop line.
        # Low-profile relief does not alter the walk samples.
        paving(a,2.186,.614,6,2,('b4ab90','b7ad95','c0b598'),False)
        for i in range(18):
            for j in (-1,0,1):
                a.s.disk('cbbb8f',*a.p((i-8.5)*.114,a.y+.009,j*.147),.031,.022,n=7)

    a=at(1,12,1,.527,'039 058','林道外弯疏松草肩','草地与路石接缝类比',.044)
    seam(a,.264,7.658,('726c54','767156','837c5c'),.241,.045,.61)
    bed(a,6.275,.296,48,0,.565)
    a=at(3,105,-1,-.405,'040 045','西溪树下路边卷叶和碎枝','叶色参考溪侧照片',.083,2.342)
    litter(a,4.012,.434,113,105)
    for j in (-1,0,1):a.line('806a4e',(j,.084,-.07),(j+.377,.089,.117),.009,4)
    a=at(5,r.at(-333,-30),1,.591,'059','西门弯前过街处浅色警示铺面','按模型人行横道衔接',.105)
    crossing(a)
    a=at(6,251,1,.846,'051 059','西北弯内侧短折花境','绿篱颜色类比',.226)
    bed(a,5.627,.553,37,2,1.117)
    a=at(7,303,-1,.574,'051 064','外弯路肩扇形分缝','石边尺寸参考沿线同类构件')
    seam(a,.686,11.263,('a09d91','b8b4a8','aca79b'),high=.079,pitch=.534)
    a=at(9,399,-1,-.118,'054 055','停车入口对面沿石渗水缝','按现有车场内侧排水断面推定',.09,2.65)
    drain(a,3.127,41,.164)
    a=at(11,505,1,-.175,'061 064','末排树下路缘沉砂口','篦盖规格参照北环道路',.091,2.032)
    a(0,.082,0,.94,.026,.301,'424341')
    for i in range(9):
        for j in [-1,1]:
            a.line('949690',((i-4)*.098,.105,0),((i-4.5)*.098,.104,j*.121),.014,5)
    for u in [-.421,.421]:a(u,.109,0,.037,.015,.29,AL)
    a=at(12,r.at(-128,-155),1,.75,'056 063','支路口两侧的浅色平坡过渡砖','仅补路面不改变横道线',.082,3.954)
    paving(a,3.077,1.319,5,3,('adada2','b1b1a9','bcb9ad'),False)
    for q in [-1,1]:a(q*1.518,.083,0,.049,.028,1.337,'74776f')
    a=at(14,656,1,.706,'061 064','设备楼外的灰石散水和窄收口','浅色支路作材质参照')
    seam(a,.876,7.891,('b1aea3','9d9e98','acaca4'),pitch=1.116)
    seam(a,.064,7.891,('797970','77756f'),1.151,.091,.557)
    a=at(16,743,-1,.742,'067 075','北向支路外侧落叶层','林缘按参考图插值',.056,3.118)
    litter(a,4.826,1.044,123,744)
    bed(a,5.374,.282,24,1,.688)
    a=at(17,804,-1,.091,'3754 3756 3757','宿舍对侧花岗石块错色与磨边','参考实拍连续矮石边',.194)
    seam(a,.168,11.152,('a29f91','aaa799','c4bfaf','bcb9aa'),.029,.196,.965)
    seam(a,.028,11.152,('cdc8b6',),.004,.194,.965)
    a=at(18,854,1,1.627,'3780 3781','车棚外侧低花境的浅色嫩叶','参照北环叶丛高度和疏密',.231)
    bed(a,5.394,.301,56,1,1.12)
    a=at(19,903,-1,-.172,'3767 3772','书院段路侧双槽格与底部暗缝','结合车棚边雨水槽作近似',.084)
    for v in (-.071,.071):
        a(0,.079,v,4.303,.021,.052,'383d3e')
        for j in range(22):a((j-10.5)*.193,.09,v,.024,.014,.058,'a5a59b')
    a=at(20,953,1,.704,'3761 3762','停车棚前的长条砖与短横石','沿现状停车棚方向校准',.119)
    paving(a,6.717,.818,10,3,('afa998','b6b1a2','aca896'))
    for u in (-3.397,3.397):a(u,.113,0,.058,.027,.85,'80817a')
    a=at(21,r.at(267,-233),1,.842,'3729 3753','网球场步道汇入口收头','沿原路口净空推算',.087,4.124)
    paving(a,2.76,1.602,4,3,('aea99c','b4b0a2','bcb6ac'),False)
    drain(a,2.739,33,.147)
    a=at(22,1052,-1,-.538,'3753 062','北直路 · 路肩检修盖与窄框','沿用北环矩形盖色调与扣眼比例',.09,1.696)
    a(0,.076,0,.784,.029,.488,INK)
    a(0,.094,0,.721,.023,.427,'696963')
    for i in range(11):a((i-5)*.059,.111,0,.023,.015,.266,'4c4d48')
    for t in [-1,1]:a(0,.107,t*.181,.204,.012,.03,INK)
    a=at(23,1107,1,.645,'060 061','东北弯由直转弧的楔形花岗岩','按当前缓和曲线逐片放样',.068,4.276)
    for i in range(3):
        seam(a,.338,9.321,('aca899','b4b1a4','bcb6a9'),.253+.359*i,.076,.514+.021*i)
    a=at(24,1158,1,.711,'3749 3751','看台后侧步道的浅色纵带','按同类窄路板宽近似',.083,4.612)
    seam(a,.391,13.75,('bab8ac','c4c2b5','b2b0a3'),.213,.099,1.21)
    seam(a,.152,13.75,('92938b','9d9e92'),.622,.099,.65)
    a=at(25,1207,1,1.957,'067 077','看台后侧绿篱脚的深色阔叶层','参照林缘草丛，未新增树木',.227,4.13)
    bed(a,7.138,.477,58,2,.961)
    a=at(27,1303,1,.741,'3727 3728','体育馆车道出口过渡铺地','纹理沿东墙步行通道',.106)
    paving(a,4.154,.973,8,2,('928f89','a4a29b','9c9a93'),False)
    for q in [-1,1]:a(2.165*q,.099,0,.112,.031,1.06,'c3c0b6')
    a=at(28,r.at(390,9),1,.474,'048 3727','喷泉广场斑马线边横排水沟','短沟止于两端木箱之前',.086,3.185)
    drain(a,2.876,38,.29)
    for u in (-1.508,1.508):a(u,.087,0,.126,.032,.302,'aba99d')
    a=at(31,1491,1,.85,'051 058','东南角贴草地边缘的两行弧砖','参照内弯石材过渡',.068,4.13)
    for j in range(2):seam(a,.598,10.04,('b1aea2','b9b3a7','c3bcaa'),.245+j*.621,.081,.76+.063*j)
    a=at(32,1544,1,-.191,'062 059','南侧沿墙路牙的窄缝盲沟','按植树带与路面的交界推定',.076,2.658)
    seam(a,.136,7.58,('676864','6c6d64'),-.265,.076,.333)
    seam(a,.042,7.58,('383c38',),-.214,.082,.338)
    a=at(34,1657,1,1.023,'047 061','访客中心外广场与弯道的接缝','沿实际道路边缘处理铺装衔接',.077,4.36)
    for j in range(3):seam(a,.47,8.279,('aea999','b5ae9f','a6a08e'),.238+.49*j,.083,.94-j*.064)
    a=at(36,1747,1,.628,'047 081','南门草坪 · 碎石滤带和疏草','材质参考门前近景',.069,3.286)
    rng=Random(1747)
    for j in range(65):
        a.s.blob(rng.choice(('958e7b','747269','ae9e84')),a.p(rng.uniform(-2.28,2.28),.056,rng.uniform(-.163,.164)),(.062,.051,.085),5,2)
    bed(a,4.519,.222,26,0,.674)
    a=at(41,1993,1,-.324,'078 080','南侧减速带旁 · 沥青补边与细碎叶片','补边色变和落叶仅作近景类比',.088,3.229)
    seam(a,.228,3.24,('4e504f','565755','535652'),-.442,.083,.797)
    litter(a,3.73,.242,45,1993)
    a=at(43,2144,-1,.464,'039 058','天文台外回弯 · 林下窄肩收边','照片仅作路肩参照，保留闭环线形',.076,4.123)
    seam(a,.366,10.174,('8a8875','8c8c76','888776'),.249,.083,.495)
    bed(a,6.124,.284,45,0,.633)
