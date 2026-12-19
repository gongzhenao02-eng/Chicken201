"""AB, IB, Library, administration and the service court. Survey sheets 758–1106."""
from math import sin
from detail67 import Plane,box,tile,quad,curtain,joints,paving,racks,blades,rail,shades,STEEL,WHITE,DARK
from survey_parts52 import hedge
from wayfinding67 import text


def academic(S,put):
    s=S()
    a=Plane(s,-72.054,-20.90023,1,0)
    # 4960. The two rows seen through the right-hand glazing are the
    # school wordmark. The centre name is on the low, bevelled stone.
    for y,w,h,letters in [(2.111,2.36,.452,'D U K E'),(1.642,2.46,.289,'K U N S H A N')]:
        text(a,5.56,y,.04,letters,w,h,'777d7b')
    a=Plane(s,-65.25,-27.95,1,0)
    section=[(-1.195,.727),(1.195,.727),(.972,1.196),(-.953,1.35)]
    def rim(d):return [a.p(u,y,d) for u,y in section]
    front,back=rim(.374),rim(-.374)
    quad(s,'efefe9',front,both=True)
    quad(s,'cccac1',back,both=True)
    for j in range(4):
        quad(s,'deded9',[front[j-1],front[j],back[j],back[j-1]],both=True)
    text(a,0,1.037,.38,'中美（昆山）科创中心',1.714,.164,'212327')
    text(a,0,.852,.38,'Sino-US (Kunshan) Innovation Center for Science and Technology',1.921,.052,'282a2d')
    put('fw67Academic',s,a.x,a.z)
    s=S()
    a=Plane(s,-74.16,75.36,0,1)
    blades(a,-8.19,.82,1.47,2.538,.279,4965,.645)
    racks(a,-11.21,3.628,3)
    # Narrow masonry courses at the planter end adjoining the ramp.
    for j in range(4):
        a(-8.19,.119+j*.137,2.188,1.744,.129,.034,'b9b2a4')
        for q in (-1,1):
            a(-8.19+q*.421+.163*(j%2),.119+j*.137,2.207,.009,.127,.012,'847f77')
    put('fw67SouthGarden',s,-81,76)
    s=S()
    a=Plane(s,-109.64,21.84355,-1,0)
    paving(a,.49,10.23,15.21,9.18,.056,1.29,.614,False,'a3a19c')
    for t in (7.25,7.71,12.247,12.703):
        a(.49,.059,t,15.207,.003,.322,'cfcdc3')
    for i in range(5):a(-5.161+2.953*i,.061,10.23,.023,.005,9.18,'656460')
    for u in (-3.74,3.74):
        a(u,1.334,2.125,.062,1.62,.062,STEEL)
        a(u,1.944,2.125,.329,.376,.044,'244975')
        for j in range(3):a(u,2.024-.064*j,2.154,.224-.031*j,.018,.017,WHITE)
    a(5.854,2.176,1.346,.254,4.36,.154,'514538')
    put('fw67ABPlaza',s,-118,22,28)
    s=S()
    a=Plane(s,-109.64,49.1,-1,0)
    for q in (-1,1):
        x=q*1.357
        for y in (.887,.521):
            a.line(STEEL,(x,y,4.819),(x,y-.093,4.873),.028)
            a.line(STEEL,(x,y-.093,4.873),(x,y-.176,4.819),.028)
            a.line(STEEL,(x,y-.176,4.819),(x,y-.176,4.589),.028)
        for i in (0,2):a(q*1.074,.452-i*.13,3.334+i*.391,.199,.051,.015,DARK)
        for i in range(14):a(q*1.57,.568,2.23+.03*i,.143,.018,.016,DARK)
        for j in range(2):a(q*1.828,.559,3.58+j*.78,.415,.075,.768,'b4b3ab')
    put('fw67ABReturns',s,-113,49)


def innovation(S,put):
    # The north and south glass walls share a grid. The camera exists only
    # on the south cheek. The dot film is applied to the adjacent fixed lite.
    from innovation65 import TOP,LEFT,RIGHT
    for face,z,normal,foot in [('South',149.384,1,.68),('North',116.246,-1,TOP)]:
        s=S()
        a=Plane(s,-149.547,z,0,normal)
        a(0,15.763,.539,15.667,.265,.127,'353938')
        # The structural members and slab edges are behind the glass
        # in frontage66. Keep the weather seal on the outside.
        for q in (-1,1):
            a(.37*normal+q*7.926,10.011,.437,.072,11.469,.075,'394447')
        if normal>0:
            for j in range(15):
                for i in range(21):
                    if (i-10)**2+(j-7)**2<9:continue
                    a(6.189+i*.084,1.525+j*.094,.491,.019,.019,.009,'d5d7cf')
            a(0,3.697,.941,10.381,.052,.411,'614839')
            # 0881. Silhouette on the fixed pane right of the sliding doors.
            for line in (
                [(-.77,.09),(-.49,.16),(-.39,.22),(-.3,.234),(-.18,.193),(-.097,.103),
                 (.204,.034),(.589,-.12),(.662,-.165),(.272,-.14),(.17,-.23),
                 (-.087,-.244),(-.265,-.152),(-.316,.031),(-.404,.102),(-.77,.09)],
                [(-.181,.025),(.013,-.101),(.496,-.112)],
                [(.037,-.214),(.018,-.323),(.103,-.451)],
                [(.165,-.202),(.188,-.371),(.143,-.463)]):
                for (u,y),(v,h) in zip(line,line[1:]):
                    a.line('f4f2e6',(7.017+u,2.268+y,.518),(7.017+v,2.268+h,.518),.009,5)
            text(a,7.016,2.985,.518,'Save',.546,.164,'ebebe6')
            text(a,7.016,2.778,.518,'Birds',.582,.158,'ebebe6')
        else:
            for q in (-1,1):
                a(q*5.764,3.688,1.073,.149,.097,.246,'65696a')
                a.line('343635',(q*5.764,3.683,1.18),(q*5.764,3.683,1.24),.052,10)
        put('fw67Atrium'+face,s,a.x,a.z,38)
    s=S()
    from studio53 import Study
    from walk53 import welcome_sign, event_lanterns, checkin, drapes
    for key,z,sign,fixtures in (('North',116.246,-1,(welcome_sign,event_lanterns)),
                                ('South',149.384,1,(checkin,drapes))):
        kit=S()
        stage=Study(kit,(-149.547,z,0,sign),None)
        for fixture in fixtures:fixture(stage)
        put('fw67Event'+key,kit,-149.547,z,28)
    for f in (LEFT,RIGHT):
        a=Plane(s,f.x,f.z,f.nx,f.nz)
        for u in (-1.971,1.971):
            for i in (1,3):a(u,TOP-f.rise*(i+.5),f.run*i+.011,.209,.056,.029,'3f4343')
    for x in (-133,-125,-117,-109,-101,-93,-85,-77,-69):
        s.disk('b1ada2',x,2.262,112.91,.236,3.377,n=18)
        s.disk('5e5e59',x,.579,112.91,.237,.081,n=18)
        s.disk('505556',x,.223,112.91,.223,.636,n=18)
        s.disk('2f3637',x,.052,112.91,.228,.113,n=18)
        s.disk('888c89',x,.513,112.91,.244,.042,n=18)
    put('fw67IBPiers',s,-112,113)
    s=S()
    a=Plane(s,-126,93,0,-1)
    paving(a,0,2.096,19.8,4.21,.074,1.627,.61,c='999991')
    # Two pale strips along the shore approach end at the stone threshold.
    for u in (-.43,.53):a(u,.075,2.298,.133,.005,3.788,'d6d4cc')
    for j in range(10):
        tile(s,'bfbeb6',-133.218+j*1.606,.084,91.447,1.597,.579)
    # Leave all four runnels open. fw67GuardSluices carries the water.
    put('fw67IBRun',s,-126,94,28)


def library(S,put):
    # D13. Re-glaze only the opaque intermediate spandrels on the
    # north side. 44 modules, preserving the aluminium dividing posts.
    s=S()
    north=Plane(s,90.18,28.34,0,-1)
    pitch=65.76/44
    for j in range(44):
        u=(j-21.5)*pitch
        north(u,13.193,.032,pitch-.031,.876,.054,'587485')
        north(u,13.193,.078,pitch-.019,.049,.063,'a8adae')
        for level in (11.455,15.572):
            north(u,level,.094,pitch-.256,.032,.029,'cad2cf')
        for k in range(7):
            north(u,17.112+.129*k,.164,pitch-.013,.039,.111,'bec2c2')
        north(u,8.742,.333,pitch,.127,.49,'40474b')
        north(u+pitch*.5,13.193,.096,.055,.879,.061,'989e9f')
    put('fw67ReadingLights',s,90,28,38)
    for i,(x,z,nx,nz,w) in enumerate(((40.47,52.86,-1,0,44),(121.1,51.88,1,0,45),
                                    (85,77.31,0,1,64),(83,28.31,0,-1,62))):
        s=S()
        a=Plane(s,x,z,nx,nz)
        for j in range(-int(w*.39),int(w*.39)):
            u=j*1.209
            if i==3:
                # The north run has open bays under a single soffit.
                if j%4==0:
                    a(u,4.484,.827,.086,8.395,.208,'454d4d')
                continue
            if i<2 and abs(u)<5.866:continue
            for v in (u,u+.289):
                a(v,4.568,1.113,.071,8.231,.434,'a4a8a4')
                a(v+.046,4.568,1.343,.116,8.231,.041,'737b7e' if j%3 else '424c51')
        if i<2:
            paving(a,0,6.316,14.368,7.891,.059,1.38,.88,c='bbb9b3')
            for q in (-1,1):
                a(q*2.18,.061,6.316,.309,.004,7.89,'757779')
                lo,_,b=a.p(q*5.79,0,2.44)
                hi,_,e=a.p(q*13.63,0,2.44)
                hedge(s,(lo,b),(hi,e),.98,.568,977+i+q)
        if i==0:
            # Match the west entrance apron and the transverse path at x=13.
            paving(a,0,18.899,20.444,17.282,.059,1.38,.88,c='bbb9b3')
        if i==2:racks(a,-26,3.614,7)
        if i==3:
            a(0,8.596,1.176,62,.127,2.364,'3e4445')
            a(0,4.223,.171,62,.109,.243,'484e4f')
            for j in range(10):
                a((j-4.5)*6.06,8.521,1.591,4.981,.034,.055,'dedacb')
            for u in (-21,-8,6,21):
                blades(a,u,1.809,5.776,.856,.374,int(1022+u))
        put('fw67Stacks'+str(i),s,x,z,38)
    s=S()
    a=Plane(s,208.83,52.78,-1,0)
    for j in range(5,13):
        a(j*1.991,4.177,.848,1.708,8.284,.171,'313c40')
        a(j*1.991,4.182,1.025,1.719,.059,.191,STEEL)
    joints(a,9.113,.161,2.19,1.031,16.372,.189,'c9c8c1',21,1)
    a(8.441,8.24,2.162,.286,16.285,.073,'303539')
    for q in (-1,1):
        hedge(s,(205.338,52.78+q*5.161),(205.338,52.78+q*16.197),.736,.498,1022+q)
    put('fw67Admin',s,206,53,38)


def service(S,put):
    s=S()
    a=Plane(s,26.096,-185.114,1,-.043)
    a(.549,1.867,1.275,.369,.208,.023,'a6adb1')
    a(.549,1.867,1.294,.344,.18,.025,'214679')
    for j in range(2):a(.546,1.902-.069*j,1.316,.254-.047*j,.023,.012,WHITE)
    for j in range(29):a(-8.08+.163*j,4.063,.822,.092,1.477,.224,'787c7b')
    curtain(a,-5.806,.779,4.6,6,[4.81,5.529],STEEL)
    a(-5.814,4.784,1.028,4.731,.084,.689,STEEL)
    hedge(s,(27.78,-188.1),(27.682,-192.11),.832,.569,1030)
    put('fw67ServiceBay',s,a.x,a.z,38)
    s=S()
    from survey68 import service as ramp
    ramp(S,put)
    a=Plane(s,26.622,-172.896,1,-.043)
    for j in range(4):a(5.619,2.096,1.07+j*.469,.077,3.739,.026,STEEL)
    paving(a,1.442,6.166,8.241,4.56,.052,1.077,.591,c='b9b9b3')
    blades(a,-5.621,6.75,1.106,1.839,.28,1065)
    put('fw67ServiceApron',s,a.x,a.z,28)
    for i in range(4):
        s=S()
        x=151+i*31
        for j in range(31):
            box(s,'8d8e87',x-15+j,.112,-240.015,.985,.056,.181)
            for k in range(5):tile(s,'777369',x-15.43+j+.19*k,.148,-240.03+.053*sin(j*k),.066,.044)
        box(s,'b9b8ae',x,.057,-229.389,30.992,.107,.139)
        put('fw67Kerb'+str(i),s,x,-236,28)


def install(S,put):
    academic(S,put)
    innovation(S,put)
    library(S,put)
    service(S,put)
    import survey68
    survey68.install(S,put)
