"""Stadium sections, in metres. X faces the back of the stand, Z south."""
from math import sin,cos,pi
from survey_parts52 import Plane,box,quad,tile
from wayfinding67 import text,logo,arrow

# 3748–51: the west shelter is beside the north road across from
# the tennis court, reached by the spur at the high end of the roof.
ROAD_PIT=(278.716,-217.541)
# 3573–75 enters from the ring, 3641 looks north (screen on left).
# Keep their plan offsets in sync with the ground cutouts in surface.ts.
SOUTH_PIT=(369.41,-69.002)
BACK_PIT=(382.196,-123.391)
PITS=(ROAD_PIT,SOUTH_PIT,BACK_PIT)
TOP=.036
RISE=.168
N=12
PITCH=.307
FIRST=-2.29

def gauge(S,road=False,field=False):
    # 132–141. The high end is the approach. Terminate at the visible
    # landing without extrapolating an underground floor plan.
    s=S()
    for j in range(3):
        for q in (-1,0,1):
            box(s,'c6c2bb',q*.871,TOP-.056,-3.17+.351*j,.867,.112,.348)
    for j in range(4):tile(s,'554f47',0,TOP+.003,FIRST-.066-.031*j,2.46,.012)
    for j in range(N):
        z=FIRST+PITCH*(j+.5)
        top=TOP-(j+1)*RISE
        box(s,'817e77',0,top-.101,z,2.61,.202,PITCH+.001)
        box(s,'b5b1a8',0,top-.014,z-PITCH/2+.026,2.59,.028,.051)
        tile(s,'403f3a',0,top+.003,z-.075,2.53,.012)
    box(s,'4b4a46',0,TOP-N*RISE-.066,2.24,2.62,.132,1.705)
    box(s,'151b1d',0,-.857,3.071,2.665,2.31,.138)
    box(s,'3a4141',0,.552,3.09,2.66,.526,.128)
    if not road and not field:
        a=Plane(s,0,2.996,0,-1)
        a(0,.412,.041,1.341,.275,.059,'982b27')
        text(a,0,.412,.081,'人防工程',.992,.183)
    for k in (-1,1):
        x=k*1.34
        box(s,'484e51',x,-.656,0,.16,2.96,6.38)
        if road:
            # The first two treads project west from the open landing.
            s.reed('455155',(x,2.721,-3.087),(x,.877,.712),.069,8)
            s.reed('525d60',(x,2.352,-1.458),(x,.898,2.678),.052,8)
            box(s,'aeb5b1',x,1.744,-3.061,.069,1.915,.053)
            box(s,'414948',x,2.76,-3.088,.172,.127,.197)
        for i in range(6):box(s,'363d40',x-k*.077,.586-i*.431,0,.016,.014,6.36)
        box(s,'989c99',x,.843,0,.183,.061,6.39)
        for j in range(5):
            z=(j-2)*1.55
            h=2.071-.216*z
            box(s,'515e60',x,(.834+h)/2,z,.072,h-.834,.073)
            if j<4:box(s,'7e8889',x,.901,z+.775,.052,.054,1.55)
        s.reed('657174',(x,2.743,-3.13),(x,1.402,3.13),.048,6)
        s.reed('b9bdbd',(k*1.208,1.018,FIRST),(k*1.208,-1.001,FIRST+N*PITCH),.029)
    for i in range(5):
        z=(i-2)*1.55
        box(s,'697576',0,2.071-.216*z,z,2.76,.087,.074)
    s.reed('364447',(0,2.744,-3.136),(0,1.399,3.136),.044,6)
    if road:
        for x in (-1.332,1.333):box(s,'4c5557',x,1.361,-4.645,.13,2.746,.14)
        for j in range(4):box(s,'6e7777',0,2.743,-4.693+.482*j,2.791,.106,.079)
        for x in (-1.34,0.,1.34):box(s,'50595a',x,2.758,-3.911,.079,.137,1.712)
        box(s,'586167',1.328,1.038,-3.877,.052,2.113,.097)
        box(s,'5e6567',0,.176,-4.656,2.726,.346,.091)
        box(s,'404846',0,1.489,-4.651,2.785,.062,.068)
        box(s,'b3b3ae',0,-.081,-4.018,2.731,.233,1.374)
        box(s,'b3b3ae',0,-.09,-2.719,2.676,.185,.812)
        for j in range(2):
            x=-1.724+.297*j
            h=-.251+.136*j
            box(s,'aeadab',x,h-.093,-3.592,.302,.184,2.136)
            box(s,'d2d1cc',x,h-.02,-3.592,.309,.041,2.121)
            for delta in (-.089,-.055,-.018):tile(s,'555553',x+delta,h+.002,-3.592,.013,1.97)
        return s
    if field:return s
    for y,w,h,c in [(.032,.296,.417,'a9392b'),(.368,.246,.088,'fffae2')]:
        box(s,c,-1.237,y,-.37,.066,h,w)
    box(s,'7d807a',-1.201,.077,-.37,.019,.044,.123)
    return s


def glazing(S,road=False):
    s=S()
    if road:
        quad(s,'96b3b9',[(-1.332,.303,-4.66),(1.332,.303,-4.66),
                           (1.332,2.742,-4.66),(-1.332,2.742,-4.66)],both=True)
        quad(s,'96b3b9',[(1.33,.037,-4.659),(1.33,.037,-3.064),
                           (1.33,2.752,-3.064),(1.33,2.752,-4.659)],both=True)
        quad(s,'96b3b9',[(-1.34,2.753,-4.706),(1.34,2.753,-4.706),
                           (1.34,2.753,-3.093),(-1.34,2.753,-3.093)],both=True)
    for j in range(4):
        z=-3.1+j*1.55
        quad(s,'96b3b9',[(x,2.063-.216*v,v) for x,v in
              [(-1.34,z),(1.34,z),(1.34,z+1.55),(-1.34,z+1.55)]],both=True)
        for x in (-1.34,1.34):
            quad(s,'96b3b9',[(x,.85,z),(x,2.063-.216*z,z),
                 (x,2.063-.216*(z+1.55),z+1.55),(x,.85,z+1.55)],both=True)
    return s


def shelter_glass(S):
    s=S()
    def point(t,b):return (.92*cos(t)-.05,1.39+.94*sin(t),b)
    for j in range(10):
        u,v=j*.202,(j+1)*.202
        quad(s,'387d87',[point(u,-3),point(u,3),point(v,3),point(v,-3)],both=True)
    quad(s,'205162',[(.872,y,z)for y,z in [(.29,-3),(.29,3),(1.39,3),(1.39,-3)]],both=True)
    return s


def tunnel_directions(side):
    """IMG_3629, south wall only. U increases towards the track."""
    ink='17191b'
    # Flat markings under the first high window. Keep them just clear
    # of the wall and its end cap, without adding a projecting sign box.
    def mark(points,colour=ink):
        quad(side.s,colour,[side.p(u,y,.014) for u,y in points])

    def stroke(x,y,u,v,width):
        scale=width/(2*((u-x)**2+(v-y)**2)**.5)
        a,b=(y-v)*scale,(u-x)*scale
        mark([(x-a,y-b),(u-a,v-b),(u+a,v+b),(x+a,y+b)])

    # CampusUI lacks the diagonal arrow. Rotate the same three strokes
    # for the two directions, keeping both tips aligned at the right.
    def left(y,angle):
        def point(u,v):
            return 3.235+u*cos(angle)+v*sin(angle),y-u*sin(angle)+v*cos(angle)
        stroke(*point(-.084,0),*point(.092,0),.023)
        for sign in (-1,1):
            stroke(*point(-.091,0),*point(-.003,sign*.078),.024)

    text(side,2.264,2.066,.014,'E/F/G/D01/D02',1.609,.205,ink)
    left(2.066,pi/4)
    left(1.769,0)
    # Paired restroom pictograms, right-aligned beneath the last code.
    for x,skirt in ((2.887,False),(3.023,True)):
        ring=[(x+.021*cos(i*pi/4),1.849+.021*sin(i*pi/4)) for i in range(8)]
        for i in (0,2,4,6):
            mark([(x,1.849),ring[i],ring[i+1],ring[(i+2)%8]])
        w=.05 if skirt else .031
        mark([(x-w,1.725),(x+w,1.725),(x+.026,1.816),(x-.026,1.816)])
        for sign in (-1,1):
            u=x+sign*.016
            stroke(u,1.727,u,1.665,.023)
            stroke(x+sign*.031,1.810,x+sign*(.058 if skirt else .045),1.744,.017)

    # The separate blue arrow points left. Its small print is illegible.
    mark([(-.075,1.831),(.137,1.668),(.137,1.994),(.031,1.913)],'15386a')
    mark([(.137,1.733),(.672,1.733),(.672,1.929),(.137,1.929)],'15386a')


def tunnel(S):
    s=S()
    from detail79 import tunnel_exit
    tunnel_exit(s)
    box(s,'a39d93',.7,4.086,0,12.05,1.222,10.04)
    box(s,'c0bbb0',-5.349,4.097,0,.389,1.342,10.09)
    box(s,'64635e',-5.202,3.432,0,.755,.075,9.961)
    a=Plane(s,0,0,-1,0)
    for sign in (-1,1):
        # Return walls, recessed transoms and the dark lower course.
        z=sign*3.917
        box(s,'c5c0b7',.612,1.727,z,12.241,3.454,.341)
        box(s,'565754',.612,.19,z-sign*.174,12.224,.291,.039)
        box(s,'b2aca0',-5.266,1.757,sign*4.389,.546,3.507,1.298)
        for j in range(4):
            x=-3.995+j*2.91
            box(s,'414748',x,2.793,z-sign*.19,2.39,.731,.063)
            for u in (-.574,.574):box(s,'394f5f',x+u,2.789,z-sign*.232,1.099,.631,.037)
        side=Plane(s,-1.986,z-sign*.178,0,-sign)
        if sign>0:
            tunnel_directions(side)
        else:
            # MOV_3635 shows 02 on the opposite wall behind the umbrellas.
            side(0,2.113,.065,1.517,.297,.041,'194271')
            arrow(side,-.596,2.11,.099,"left")
            arrow(side,.534,2.11,.099,True)
            text(side,1.786,2.012,.061,'02',.291,.146,'55595a')
        for k in range(6):
            for y in (.379,1.278,2.307,3.332):
                d=k*1.931-2.87
                side.line('878581',(d,y,-.015),(d,y,.012),.018,7)
        for j in range(6):
            a(sign*4.37,.531+.532*j,5.549,1.22,.012,.013,'777573')
            for p in (-.36,.36):
                a.line('7e7972',(sign*4.352+p,.257+.531*j,5.549),
                       (sign*4.352+p,.257+.531*j,5.556),.021,8)
        box(s,'4e5352',.599,3.286,sign*2.176,12,.219,.116)
        s.reed('9c9e97',(-4.899,3.096,sign*2.759),(6.63,3.096,sign*2.759),.048,7)
        for j in range(6):
            x=-4.59+j*2.16
            s.reed('646664',(x,3.103,sign*2.758),(x,3.411,sign*2.758),.013,5)
            s.disk('373f42',x,3.125,sign*2.15,.091,.049,n=9)
            s.disk('d8d4bb',x,3.102,sign*2.15,.064,.018,n=9)
    for i in range(6):
        x=-4.581+2.16*i
        box(s,'8c8b83',x,3.35,0,.223,.205,7.691)
        for q in (-1,1):
            # Suspended conduits underneath the longitudinal beams.
            s.reed('a4a49e',(x,3.163,q*1.55),(x,3.314,q*1.55),.012,5)
    for q in (-1,1):
        s.reed('c7c5be',(-4.82,3.168,1.55*q),(6.58,3.168,1.55*q),.037,7)
        for j in range(4):
            a(4.31*q,3.745+j*.236,5.55,.025,.028,.009,'777974')
            a(4.31*q,3.686+j*.236,5.548,.008,.087,.006,'9b8878')
    box(s,'726f68',.589,.012,0,12.139,.044,7.54)
    for j in range(25):
        for i in range(14):
            x=-5.277+i*.907+.45*(j%2)
            tile(s,('a89e8e','a2988b','9f988e')[(i*2+j)%3],x,.04,.30*(j-12),.899,.292)
    tile(s,'d8d4c4',-5.49,.046,0,.166,7.48)
    logo(a,-1.137,4.126,5.562,.816)
    for txt,y,h,w in [('昆山杜克大学',4.424,.247,2.314),('DUKE KUNSHAN',4.087,.159,2.225),
                      ('UNIVERSITY',3.824,.145,1.794)]:
        text(a,w/2-.554,y,5.572,txt,w,h,'172f58')
        text(a,w/2-.548,y-.007,5.553,txt,w,h,'253047')
    for j in range(8):a(.0,3.543+.163*j,5.546,10.067,.004,.004,'9b9689')
    for u in (-4.331,4.331):
        for j in range(2):
            a(u,.525+j*.167,5.584,.25,.143,.076,'414345')
            a(u,.536+j*.167,5.631,.159,.04,.024,'ffeed2')
    # Table lane and drinking fountain on the right as seen from the field.
    for j in range(3):
        x=-3.95+1.953*j
        for p in range(7):box(s,'264d43',x,.823,3.26+.083*(p-3),1.87,.038,.074)
        for p in (-.797,.797):
            for z in (3.071,3.481):s.reed('515657',(x+p,.048,z),(x+p,.808,z),.025)
            s.reed('515657',(x+p,.799,3.071),(x+p,.799,3.481),.025)
    box(s,'a7aca8',1.95,.537,3.449,.939,1.013,.53)
    box(s,'5c6364',1.95,.547,3.177,.833,.794,.014)
    for x in (1.734,2.16):box(s,'858986',x,.543,3.162,.401,.779,.018)
    for j in range(4):box(s,'474c4b',1.738,.261+.049*j,3.149,.277,.027,.015)
    box(s,'c7cfcf',1.95,1.211,3.683,.931,.53,.065)
    s.disk('333d3d',1.95,1.052,3.399,.194,.02,n=20)
    s.torus('d3d8d8',1.95,1.067,3.399,.184,.014,20)
    s.disk('838a87',1.95,1.065,3.399,.054,.014,n=12)
    s.reed('eadfca',(1.95,1.337,3.516),(1.95,1.337,3.393),.021,8)
    s.reed('d1d3cd',(1.95,1.336,3.393),(1.95,1.256,3.393),.021,8)
    s.disk('c4cbc7',1.95,1.193,3.525,.024,.324)
    for j in range(3):
        x=-4.22+j*1.089
        for u in (-.17,.17):
            for v in (-.17,.17):box(s,'373c40',x+u,.113,-3.289+v,.33,.145,.33)
        s.reed('474e51',(x-.207,.159,-3.29),(x-.207,2.47,-3.29),.028)
        s.reed('474e51',(x-.207,2.47,-3.29),(x,2.573,-3.29),.028)
        s.skin('a','1c4a72' if j==0 else '244137',[(.95,.194,.194,x,-3.29),(1.5,.145,.145,x,-3.29),
               (2.19,.195,.195,x,-3.29),(2.58,.032,.032,x,-3.29)],13)
        for i in range(9):
            t=2*pi*i/9
            for h,b,r0,r1 in ((.95,1.48,.20,.15),(1.48,2.18,.15,.201),(2.18,2.56,.201,.032)):
                s.reed('233345',(x+r0*cos(t),h,-3.29+r0*sin(t)),(x+r1*cos(t),b,-3.29+r1*sin(t)),.009,4)

    return s


def back_panel(S):
    s=S()
    for q in (-1,1):
        def side(z,y):return 6.542,y,q*z
        quad(s,'999c9a',[side(z,y) for z,y in
             ((3.788,.045),(3.788,3.427),(2.278,3.427),(3.554,.045))],both=True)
        # Return the perforated sheet along its sloping inner edge and
        # underneath the soffit. A completely flat triangle loses both
        # of these faces when walking towards the east exit.
        a,b=side(3.55,.042),side(2.275,3.424)
        c,d=(5.516,3.424,q*2.275),(5.516,.042,q*3.55)
        quad(s,'838786',[a,b,c,d],both=True)
        for low,high in ((a,b),(b,c),(c,d),(a,d)):
            s.reed('545751',low,high,.024,5)
    quad(s,'999b96',[(6.544,y,z) for z,y in ((-2.51,2.85),(2.51,2.85),(2.32,3.418),(-2.32,3.418))],both=True)
    for j in range(4):
        v=5.496+.261*j
        w=2.514
        quad(s,'838685',[(v,2.852,-w),(v+.26,2.852,-w),(v+.26,2.852,w),(v,2.852,w)],both=True)
        box(s,'555a5a',v,2.842,0,.028,.039,5.028)
    for y in (2.851,3.411):box(s,'61635f',6.544,y,0,.074,.045,4.757)
    for j in range(-2,3):
        box(s,'505559',6.544,3.131,.91*j,.07,.583,.041)
        box(s,'676763',6.011,2.848,.91*j,1.093,.036,.033)
    return s


def pennant(S):
    s=S()
    a=Plane(s,0,0,-1,0)
    a(0,5.381,5.406,9.951,.98,.089,'303665')
    a(0,4.957,5.459,9.927,.053,.012,'b4914e')
    logo(a,-4.11,5.407,5.461,.746,True)
    logo(a,4.11,5.407,5.461,.746,True)
    text(a,0,5.604,5.467,'校内田径赛',2.38,.312)
    text(a,0,5.242,5.467,'INTRAMURAL TRACK MEET',5.681,.199)
    return s
