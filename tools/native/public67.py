"""AB, IB, Library, administration and the service court. Survey sheets 758–1106."""
from math import sin
from detail67 import Plane,box,tile,quad,curtain,joints,paving,racks,blades,rail,shades,STEEL,WHITE,DARK
from survey_parts52 import hedge
from wayfinding67 import text


def academic(S,put):
    s=S()
    a=Plane(s,-72.054,-20.90023,1,0)
    for y,w,h,letters in [(2.571,1.47,.164,'学术楼'),(2.265,2.171,.125,'ACADEMIC BUILDING')]:
        text(a,4.86,y,.067,letters,w,h,'adb2a9')
    put('fw67Academic',s,a.x,a.z)
    s=S()
    a=Plane(s,-74.16,75.36,0,1)
    blades(a,-7.145,.62,3.261,3.882,.297,4965,.645)
    hedge(s,(-82.84,73.09),(-79.92,73.09),.649,.951,4965)
    racks(a,-11.21,3.628,6)
    for h in (.56,.895):
        a.line(STEEL,(-5.47,.64+h,-1.11),(-5.47,.64+h,.021),.024)
        a.line(STEEL,(-5.47,.64+h,.021),(-5.47,.04+h,2.804),.024)
    for v,y in [(-1,.64),(.02,.64),(1.42,.34),(2.81,.04)]:
        a.line(STEEL,(-5.47,y,v),(-5.47,y+.895,v),.024)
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
        for h in (5.241,9.568):
            a(0,h,.47,15.49,.164,.092,'c9cac6')
        for x in (-6.36,-3.18,0,3.18,6.36):
            a(x,10.192,.437,.057,11.144,.067,'465051')
        for h in (5.467,9.758,13.607):
            for j in range(3):
                a(0,h+.11*j,.405,15.16-.718*j,.068,.022,'394746')
        if normal>0:
            for j in range(15):
                for i in range(21):
                    if (i-10)**2+(j-7)**2<9:continue
                    a(6.189+i*.084,1.525+j*.094,.396,.024,.024,.012,'dfdfd9')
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
    put('fw67IBPiers',s,-112,113)
    s=S()
    a=Plane(s,-126,93,0,-1)
    paving(a,0,2.096,19.8,4.21,.074,1.627,.61,c='999991')
    for d in (.364,.729):a(0,.075,d,19.802,.005,.183,'d6d4cc')
    for j in range(10):
        tile(s,'bfbeb6',-133.218+j*1.606,.084,91.447,1.597,.579)
    for j in range(19):
        box(s,'a6a49c',-130,.673,93.333+j*.54,.291,.039,.533)
    put('fw67IBRun',s,-126,94,28)


def library(S,put):
    for i,(x,z,nx,nz,w) in enumerate(((40.47,52.86,-1,0,44),(121.1,51.88,1,0,45),
                                    (85,77.31,0,1,64),(83,28.31,0,-1,62))):
        s=S()
        a=Plane(s,x,z,nx,nz)
        for j in range(-int(w*.39),int(w*.39)):
            u=j*1.209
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
