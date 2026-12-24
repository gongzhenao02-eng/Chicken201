"""Observatory avenue and western stream. Preserve both seven-step flights."""
from .parts import *
from creek45 import world, flight, path, bank, C, SN, TREAD, BRIDGE

def build(site):
    m=station(site)
    a=m('5129','天文台树径 · 树下压暗的灰砖与中部磨亮带',-237,.069,128.478,N,4.537,'按既有纵坡微调砖面标高，色斑参考实拍',rise=.46,grade=28)
    for i in range(18):
        z=a.z+(i-8.5)*.462
        b=Plane(a.s,a.x,z,0,1)
        b.y=.052+.031*(z-100)/57
        paving(b,2.869,.449,4,1,('a39c8e','b4aa99','bcb29e','9e978c'))
    a=m('5129 5131','林道西侧庭灯 · 遮光方帽和灯芯四面框',-241.774,.861,148.962,E,1.894,'沿三盏原灯位置，灯罩分格推定',side=.611)
    for z in [119.825,133.768,148.962]:
        box(a.s,IRON,a.x,.956,z,.249,.032,.243)
        for q in [-1,1]:
            for t in [-1,1]:
                box(a.s,'626963',a.x+.107*q,.876,z+.107*t,.018,.15,.016)
    a=m('5131','天文台东支路 · 草缝内的浅色石板短径',-233.216,.064,139.014,W,2.937,'按既有两道石边补板，单板尺寸为估计',rise=.508)
    paving(a,2.029,4.431,3,7,('ada895','b6afa2','a19b89'),False)
    a=m('5133 5134','草坡前横道 · 木色落叶与草缘收头',-239.761,.053,159.068,N,2.649,'只覆盖石挡边外的草地，叶量按秋冬近似',grade=51)
    bed(a,3.016,.479,27,1,.627)
    from landmarks.dome_grade import CENTER,LANE,lawn_height
    cx,_,cz=CENTER
    a=m('5134 O31','圆顶入口 · 花岗岩坡道两侧窄草缝和碎石',cx+.783,lawn_height(9.414),161.392,N,2.985,'实拍显示窄石道贴住草面，草石粒径和密度为推定',rise=.481,side=-.453,grade=52)
    rng=Random(5134)
    # Use the visible landmark mesh profile, including when the fallback
    # hill is disabled. Keep both edges outside the 2.03 m granite ramp.
    for sign in [-1,1]:
        for j in range(108):
            x=cx+sign*(LANE+rng.uniform(.093,.211))
            z=160.028+(j+rng.random())*.049
            y=lawn_height(hypot(x-cx,z-cz))
            if j%4==0:
                a.s.blob(rng.choice(('85836d','8b856e','a49c83')),(x,y,z),(.048,.022,.064),5,3)
            for k in range(5):
                a.s.leaf(rng.choice(('999550','83873e','62813a','696c39')),
                         (x,y-.006,z),2.395*k+j,rng.uniform(.033,.092),rng.uniform(.052,.142),.012,.009)
    def creek(ref,label,u,y,v,n,dist,note,**kw):
        x,z=world(u,v)
        return m(ref,label,x,y,z,n,dist,note,**kw)
    a=creek('5128','西溪桥顶 · 立柱双面穿销与深色束箍',0,flight(0)+.809,-1.012,(-SN,-C),2.693,'随拱顶曲面逐柱贴合，穿销构造近似',side=.5,rise=.24)
    for j in range(-4,5):
        u=j*BRIDGE/4
        for q in [-1,1]:
            x,z=world(u,q*1.012)
            b=Plane(a.s,x,z,SN*q,C*q)
            for h in (.535,1.021):
                y=flight(u)+h
                b(0,y,0,.174,.092,.174,'4b362b')
                b.line('baa17b',(0,y,.084),(0,y,.099),.025,7)
    a=creek('5128','东桥阶 · 踏面木条下的榫接板和防滑刻槽',5.079,flight(5.079),0,(C,-SN),2.627,'按七级台阶原高度，凹纹位置估算',rise=.31)
    for j in range(7):
        u=BRIDGE-TREAD*(j+.5)
        b=Plane(a.s,*world(u,0),C,-SN)
        for v in (-.07,.08):b(0,flight(u)+.006,v,1.927,.009,.017,'604033')
        for q in [-1,1]:b(q*.741,flight(u)-.067,.174,.095,.079,.029,'76503c')
    a=creek('046','东岸侧台 · 木板边角的钢护片与压头',2.473,.173,7.067,(-C,SN),2.378,'依侧台临水边缘布置，金属磨痕近似',side=.788,rise=.435)
    for j in range(5):
        b=Plane(a.s,*world(2.407,5.207+j*.939),-C,SN)
        b(0,.106,0,.158,.154,.024,'585546')
        b(0,.159,-.074,.156,.023,.149,'706759')
        b.line(AL,(0,.102,.012),(0,.102,.026),.019)
    a=creek('041 046','西岸近水木道 · 纵梁两段拼接与下缘挡木',path(-24,-1)+1.045,.301,-24,(C,-SN),3.352,'沿实际岸线按弯折转向，木榫长度推定',side=.557,rise=.315)
    for j in range(12):
        v=-28.7+j*.781
        x,z=world(path(v,-1)+1.029,v)
        b=Plane(a.s,x,z,C,-SN)
        b(0,.183,.015,.749,.064,.089,'966747' if j%3 else '80573b')
        b(0,.139,.021,.112,.083,.114,'514533')
    a=creek('041 5128','西溪南弯 · 岸线外露的浅色砾石与挺水叶',bank(17,1)-.318,.087,17,(-C,SN),3.298,'水岸形状取自原折线，石种与水草密度为类比',rise=.442,grade=52)
    rng=Random(5128)
    for j in range(57):
        t=13.031+.141*j
        x,z=world(bank(t,1)-rng.uniform(-.156,.524),t)
        a.s.blob(rng.choice(('6f6d5c','83816d','99947c')),(x,.042,z),(.147,.077,.122),6,3)
        if j%3==1:
            for k in range(6):a.s.leaf('667b4c' if k%2 else '7f9054',(x,.076,z),k*2.45,.172,.336*rng.random()+.107,.024)
