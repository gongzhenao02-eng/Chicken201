"""Small place-specific meshes made from the campus palette, in metres."""
from math import sin, cos, pi
from mesh import pigment

TAU=2*pi
INK='233d46'
BRASS='ca9c58'
IVORY='fff1c7'
RED='c15339'
JADE='347565'
SILVER='9aafaf'

def props(S):
    from branch69 import meshes
    def box(s,c,x,y,z,w,h,d):
        s.blob(c,(x,y,z),(w*.5,h*.5,d*.5),8,4,p=.114)
    def cycle(c,basket='bb8050'):
        s=S()
        for side in [-1,1]:
            x=.541*side
            for i in range(24):
                a,b=TAU*i/24,TAU*(i+1)/24
                def rim(u,r=.334):return (x+r*cos(u),.356+r*sin(u),0)
                s.reed('22313c',rim(a),rim(b),.027,5)
                s.reed(SILVER,rim(a,.311),rim(b,.311),.008,4)
                if i%2==0:s.reed('adc5c6',(x,.356,0),rim(a,.311),.005,3)
            s.blob(BRASS,(x,.356,0),(.046,.044,.065))
        points=[(-.541,.356,0),(-.053,.343,0),(-.149,.844,0),(.363,.832,0),(.541,.356,0),(.304,1.027,0)]
        for a,b in [(0,1),(0,2),(1,2),(1,3),(2,3),(3,4),(3,5)]:s.reed(c,points[a],points[b],.029)
        s.reed(SILVER,points[2],(-.177,.952,0),.022)
        s.blob('703f30',(-.176,.955,0),(.139,.049,.085),8,4,p=.59)
        s.reed(INK,(.302,1.035,-.223),(.302,1.035,.223),.021)
        for side in [-1,1]:
            s.reed('935431',(.302,1.036,side*.213),(.203,1.082,side*.243),.024)
            s.reed(SILVER,points[1],(-.05+side*.089,.343+.09*side,.073*side),.012)
            box(s,INK,-.05+side*.089,.343+.09*side,.097*side,.092,.027,.086)
        s.blob(IVORY,(.438,.884,0),(.069,.051,.049))
        box(s,basket,.585,.826,0,.247,.046,.274)
        for j in range(4):
            box(s,basket,.585,.861+.048*j,0,.263+j*.017,.025,.297+.014*j)
        return s
    def rack():
        s=S()
        for z in [-.21,.21]:s.reed(INK,(-1.13,.052,z),(1.13,.052,z),.034)
        for x in [-.99,-.53,-.07,.39,.85]:
            for z in [-.21,.21]:s.reed(SILVER,(x,0,z),(x,.408,z*.67),.027)
            s.reed(SILVER,(x,.408,-.141),(x,.408,.141),.027)
        return s
    def booth(name):
        s=S()
        if name=='bins':
            for i,c in enumerate(['286886',JADE]):
                x=i*.609-.305
                box(s,INK,x,.475,0,.562,.903,.46)
                box(s,c,x,.573,.224,.506,.632,.064)
                box(s,'779592',x,.967,0,.569,.106,.48)
                box(s,'182f38',x,.802,.257,.346,.131,.041)
                s.bloom(x,.491,.268,.082,'d7e5c4')
            return s
        if name=='parcel':
            box(s,INK,0,1.,0,2.49,1.99,.528)
            for i in range(6):
                for j in range(5):
                    x,y=i*.404-1.01,j*.368+.258
                    box(s,['5c8b88','b9d0bd','ded6ad','7aa19c'][(i*2+j)%4],x,y,.27,.386,.344,.084)
                    box(s,INK,x+.119,y,.317,.05,.03,.023)
            box(s,BRASS,0,2.03,0,2.59,.094,.649)
            return s
        if name=='vending':
            box(s,JADE,0,.944,0,1.178,1.88,.732)
            box(s,IVORY,0,1.232,.359,.991,1.089,.072)
            for i in range(5):
                for j in range(3):
                    x,y=-.36+i*.177,.894+j*.304
                    s.disk([RED,'65996e','f2b349','537c9a'][i*j%4],x,y,.432,.047,.189)
                    s.disk(SILVER,x,y+.093,.432,.049,.024)
                    box(s,INK,x,y-.108,.427,.177,.035,.141)
                    box(s,IVORY,x,y-.139,.468,.082,.023,.031)
            box(s,INK,-.103,.321,.365,.599,.206,.062)
            box(s,BRASS,.362,.466,.369,.15,.281,.066)
            box(s,'f1c45e',0,1.89,0,1.19,.072,.793)
            return s
        for sign in [-1,1]:
            x=sign*.764
            s.reed(INK,(x,0,0),(x,2.108,0),.064)
            s.disk(BRASS,x,.092,0,.087,.173)
            s.blob(BRASS,(x,2.141,0),(.085,.086,.085))
        box(s,INK,0,1.384,0,1.516,1.164,.102)
        for y in [.829,1.963]:box(s,BRASS,0,y,0,1.77,.047,.178)
        # Three pinned programmes: a concert, a life drawing and a book reading.
        for j,c in enumerate(['f6d58d','dedfcc','60a8a0']):
            x=j*.443-.443
            y=1.375+.067*sin(j*7)
            box(s,c,x,y,.059,.393,.739,.016)
            s.blob(RED,(x,y+.303,.084),(.023,.024,.016))
            for i in range(3):box(s,INK,x-.022*i,y-.13-i*.068,.081,.294-i*.044,.014,.008)
            if j==1:
                s.bloom(x,y+.108,.086,.102,'bd5735',6)
            else:
                for i in range(5):box(s,[JADE,RED,IVORY][j],x-.113+.055*i,y+.075,.079,.036,.21+.115*cos(i*1.32),.018)
        return s
    def grove(wide=False):
        s=S()
        for j in range(38):
            a=j*2.399
            x,z=(.24+.82*(j%11)/10)*cos(a),(.21+.14*sin(a*3))*sin(a)
            for k in range(4):
                u=a+k*1.568
                s.leaf(['457454','628c4e','7f9d4c','b4b465'][(j+k)%4],(x,.003,z),u,.106+.17*sin(u*.5)**2,(.176+.17*(.5+.5*cos(u*7)))*(.88 if not wide else 1.84),.019+.014*(k%2),.014)
            if j%4==1:
                h=.684+.148*cos(3.*a) if wide else .35+.08*sin(a)
                s.reed('7d9854',(x,0,z),(x+.103,h,z),.009,3)
                s.reed('93623e' if wide else 'e3d590',(x+.103,h,z),(x+.129,h+.135,z),.027 if wide else .016,4)
        return s
    def mulch(autumn):
        s=S()
        for i in range(62 if autumn else 31):
            u=i*2.399
            v=sin(3.65*i+.618)
            x,z=1.32*cos(u)*v,1.15*sin(u)
            c=['e6a13d','d9b256','bc672b','936035','f9c441'] if autumn else ['ffdfd2','f5c8c1','ffe7d9','f0bbad','f6d8be']
            size=.119 if autumn else .081
            s.leaf(c[i%5],(x,.005+(i%6)*.001,z),u+2.35*v,size+.025*v,.012+.008*v,.048 if autumn else .039,.006)
        return s
    def duck():
        s=S()
        s.blob('a58a64',(0,.089,0),(.181,.144,.354),16,8)
        s.blob('633e37',(0,.129,.174),(.179,.159,.192))
        s.blob('d4b382',(0,.173,-.254),(.112,.068,.196))
        s.blob('2e4139',(0,.251,.217),(.083,.103,.085),10,6)
        s.disk(IVORY,0,.226,.217,.087,.023)
        s.blob('3c3a35',(0,.187,-.389),(.09,.037,.084),8,4)
        s.blob('185440',(0,.352,.241),(.104,.114,.124),14,9)
        s.blob('e2a43d',(0,.316,.385),(.073,.025,.113))
        for side in [-1,1]:
            s.blob(INK,(side*.092,.382,.294),(.016,.017,.019))
            s.blob('d9cab0',(side*.162,.162,-.075),(.046,.081,.232),12,7)
            s.blob('25568a',(side*.189,.156,-.166),(.023,.043,.109))
        return s
    def wings(insect):
        s=S()
        s.blob(INK,(0,0,0),(.017,.015,.091) if insect else (.074,.078,.228))
        if not insect:
            s.blob('e5ddc3',(0,-.031,.056),(.071,.065,.153))
            s.blob('323e49',(0,.045,.187),(.084,.087,.094))
            s.blob(BRASS,(0,.048,.283),(.034,.028,.059))
        for sign in [-1,1]:
            if insect:
                for z in [-.032,.051]:
                    s.blob(INK,(sign*.072,.018,z),(.082,.008,.056),8,2,sign*.31)
                    s.blob('ffbc4d' if z>0 else 'ef8441',(sign*.068,.026,z),(.065,.014,.047),8,2,sign*.31)
                    s.blob(IVORY,(sign*.106,.047,z+.016),(.012,.013,.013),5,2)
                s.reed(INK,(.0,0,.061),(.032*sign,.05,.104),.004,3)
            else:
                s.leaf(INK,(.0,.028,.086),sign*.01+(pi if sign<0 else 0),.497,.084,.115,.028)
                for j in range(5):
                    s.leaf(['243d4a','455d68'][j%2],(sign*(.099+.062*j),.044+.01*j,.051),-1.57+sign*(.72+j*.096),.231+.109*j/4,.032,.048,.011)
                s.leaf(INK,(.0,0,-.077),-1.57+sign*.24,.275,.056,.056)
        return s
    def umbrella(fabric,edge):
        s=S()
        s.reed(INK,(-.217,1.04,.231),(-.217,2.232,.231),.014)
        s.blob(BRASS,(-.217,2.235,.231),(.038,.062,.038))
        s.reed(BRASS,(-.217,1.04,.231),(-.217,1.04,.178),.024)
        for i in range(10):
            angle=TAU*i/10
            def pt(t,r,y):
                a=angle+TAU*t/10
                return (-.217+r*sin(a),y,.231+r*cos(a))
            for k in range(4):
                a,b=k/4,(k+1)/4
                def profile(t):
                    lip=sin(pi*t)
                    return [pt(t,0,2.218),pt(t,.36,2.165),pt(t,.653,2.01),pt(t,.697-.027*lip,1.951+.044*lip)]
                l,r=profile(a),profile(b)
                for j in range(3):
                    c=pigment(edge if j==2 else fabric)*(.91+.13*sin(angle)+.058*(i%2))
                    s.facet([l[j],r[j],l[j+1],r[j+1]],[c*1.03,c,c*.93,c*.91],[(0,1,2),(1,3,2),(2,1,0),(2,3,1)])
            s.reed(IVORY,pt(0,0,2.22),pt(0,.36,2.168),.005,4)
            s.reed(IVORY,pt(0,.36,2.168),pt(0,.654,2.012),.005,4)
            s.blob(BRASS,pt(0,.697,1.95),(.018,.018,.018),5,3)
        return s
    return {'parasol':umbrella('278b87','fff1cc'),'saffron':umbrella('ed9140','ffdd86'),'ginkgo':mulch(True),'petals':mulch(False),'bicycle':cycle('348479'),'bicycleOchre':cycle(RED),
            'bicycleGraphite':cycle('374348','4a5053'),'bicycleSilver':cycle('939b98','777f7e'),'rack':rack(),'bins':booth('bins'),
            'vending':booth('vending'),'parcel':booth('parcel'),'posters':booth('posters'),
            'grass':grove(),'rushes':grove(True),**meshes(S),
            'duck':duck(),'bird':wings(False),'butterfly':wings(True)}

def arrange(add,layout,x,z):
    # Seasonal litter follows real crown positions in vegetation38.
    # No improvised bicycle stand, sign, vending machine or decorative
    # flock on the arrival walk. Authored objects come from the site data.
    for px,pz in [(x,z-41.),(-196.,-62.),(-186.,8.),(122.,51.)]:
        for i in range(6):
            add('bird',px+2.77*i,pz+sin(i*4)*7.68,1.+.237*cos(i*2),.83,10.284+i*.69+sin(i*2.8)*1.19)
    for px,pz,heading in [(-197.,10.,1.1),(-190.,4.,2.84),(-187.5,-37.,.2),(-193.,-57.,1.79),(-160.,95.4,1.)]:
        # The wake and the local movement share these three transforms.
        for dx,dz,size,yaw in ((0.,0.,.781,0.),(-.816,.834,.626,.217),(-1.687,-.253,.594,-.147)):
            add('duck',px+dx,pz+dz,size,heading+yaw,.008)
    for px,pz in [(-229,10),(-171,32),(-182,-9),(-203,-43),(-198,-59),(-169,94)]:
        add('rushes',px,pz,1.118,.455)
    for kind,rows in list(layout['campus'].items()):
        if not kind.startswith('canopy'):continue
        for i,(a,b,c,k,u) in enumerate(rows):
            if i%4==1 or abs(a-x)<9.3 and abs(c-z)<34:
                add('grass',a+.539*cos(u),c+.739*sin(u),.903+k*.126,u)
