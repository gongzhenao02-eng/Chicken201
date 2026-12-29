"""Conference wing. Align 4042–4067 with the moving view from
5060, 5068–5075. Upper and lower mullions share the surveyed oblique axis.
"""
from math import sin,cos,pi,hypot
from random import Random
from survey_parts52 import hedge,tone,ALU
from detail67 import Plane,box,tile,quad,joints,curtain,blades,paving
from study69 import OCHRE
from conference48 import LAGOON,RIVER


def stone_return(a):
    s=a.s
    # A tall jointed box return. Its left inner cheek carries one
    # small camera, the right cheek is plain throughout.
    for q in (-1,1):
        u=q*3.843
        a(u,7.429,-1.051,.672,14.156,5.787,'918f8c')
        for i in range(14):
            y=.445+(i+.5)*1.003
            a(u,y,1.874,.673,.996,.088,'e4e3de')
            for j in range(6):
                a(u-.313*q,y,1.435-j*.947,.075,.997,.937,'cecdc7')
                a(u+.313*q,y,1.435-j*.947,.077,.997,.937,'deddd9')
            if i in (0,2,6,9,12):
                for k in range(3):
                    h=.174+.081*sin(i+3*k)
                    a(u-.183+.054*k,y+.494-h*.5,1.919,.012+k*.009,h,.004,'cecec9')
        # Solid toes reach paving under the jambs.
        a(u,.226,-.886,.671,.452,5.562,'bcc0b9')
    a(0,14.814,-1.054,8.379,.704,5.788,'92918d')
    for j in range(9):
        u=(j-4)*.928
        a(u,14.829,1.876,.921,.716,.091,'e2e1dc')
        for i in range(5):a(u,14.445,1.313-i*1.16,.918,.049,1.15,'bdbbb4')
    a(0,15.222,-.978,8.467,.081,5.905,'e1e1df')
    a(-3.304,4.973,1.153,.464,.113,.104,'deddd6')
    s.disk('c3c5bd',*a.p(-3.153,4.852,1.153),.089,.199,n=12)
    s.blob('383f43',a.p(-3.153,4.759,1.153),(.081,.078,.087),11,5)
    a.line('929697',(-3.73,15.244,1.182),(-3.73,15.457,1.223),.027,8)
    a.line('a2a9a5',(-3.73,15.457,1.223),(-3.73,15.457,2.166),.027,8)
    a(-3.73,15.401,2.162,.129,.13,.259,'babcb7')
    a(-3.73,15.343,2.275,.104,.069,.064,'313535')
    # The white framing returns to the wall. No glazing on the outside
    # return adjacent to the access ramp. Keep the high-contrast slit.
    a(-4.191,7.844,-.095,.081,14.624,3.59,'dbd9d3')
    for j in range(1,6):
        a(-4.239,7.844,1.76-.617*j,.018,14.618,.018,'a2a29d')
    a(-4.364,7.707,.623,.236,14.483,.087,'374853')
    # Flush service cover and four triangular corners near the stone run.
    a(-4.956,.04,5.851,.849,.038,.841,'737069')
    a(-4.956,.061,5.851,.809,.012,.802,'b1aea4')
    for q in (-1,1):
        for r in (-1,1):
            p=a.p(-4.956+.39*q,.069,5.851+.39*r)
            a.s.facet([p,a.p(-4.956+.279*q,.069,5.851+.39*r),a.p(-4.956+.39*q,.069,5.851+.279*r)],
                      [tone('848686',1.)]*3,[(0,1,2),(2,1,0)])


def rail_turn(s,a):
    # A single return interrupts the top outside run. The inside stays
    # open to the entrance threshold. Use the same radii at both levels.
    def point(t,h):return a.p(-2.61+.2*sin(t),.555+h,3.78+.2*cos(t))
    for h in (.61,.912):
        a.line(ALU,(-3.66,.555+h,3.98),(-2.61,.555+h,3.98),.029,9)
        for j in range(10):
            s.reed(ALU,point(pi*j/20,h),point(pi*(j+1)/20,h),.029,9)
        a.line(ALU,(-2.41,.555+h,3.78),(-2.41,.555+h,3.47),.029,9)
        a.line('606368',(-2.41,.555+h,3.783),(-2.41,.555+h,3.752),.033,9)
    for u,d in ((-2.7,3.98),(-2.41,3.47)):
        s.disk('979998',*a.p(u,.576,d),.092,.043,n=15)
        s.disk(ALU,*a.p(u,1.017,d),.026,.907,n=10)
    # Long face under the top landing, kerb stops at the opening.
    for i in range(5):
        a(-2.556-.24*i,.271,3.973,.232,.542,.076,'bebdb1')
    rng=Random(4050)
    for i in range(13):
        s.leaf(rng.choice(('ae8b48','967546','927341')),a.p(rng.uniform(-5.52,-3.34),
               .561,rng.choice((2.141,3.774))+rng.random()*.065),rng.random()*6.28,.079,.009,.032)


def east(a):
    # 065. The inset opening tucks into the right edge of a bigger frame.
    for u in (-2.582,2.582):
        a(u,1.98,.687,.291,3.937,.781,'b5b4b0')
        a(u,1.982,1.109,.29,3.926,.089,'e3e1db')
    a(0,3.84,.902,5.51,.286,.587,'d4d4cf')
    a(0,3.658,.856,4.933,.082,.667,'686864')
    joints(a,3.456,.094,1.061,1.061,12.814,1.081,'d0ccc1',16)


def apron(S,put):
    # Granite strips run back to the door. The eastern pond starts at
    # x=-176.5, so the arrival paving stops at the existing coping.
    s=S()
    a=Plane(s,-186.204,70.582,1,0)
    paving(a,.18,5.128,7.688,7.638,.075,.287,1.126,True,'a6a6a2')
    for j in range(2):
        a(.18,.078,4.239+3.641*j,7.672,.016,.419,'c3c2bd')
    # Return the granite curb before the drain. The lamp stands on
    # the inside of the turn, 0.42 m behind its edge.
    for j in range(14):
        def p(i,r,h):
            angle=pi*i/28.
            return (-180.773+r*cos(angle),h,63.419+r*sin(angle))
        a0,b0=j+.013,j+.987
        quad(s,'bdb9ac',[p(a0,2.86,.176),p(a0,3.037,.176),p(b0,3.037,.176),p(b0,2.86,.176)],both=True)
        for r in (2.86,3.037):
            quad(s,'8b8983',[p(a0,r,.176),p(a0,r,.013),p(b0,r,.013),p(b0,r,.176)],both=True)
    put('fw69Arrival',s,-181.3,70.582,28)
    s=S()
    rng=Random(1107)
    for i in range(38):
        x=-181.346+rng.uniform(-.42,.318)
        z=75.288+rng.uniform(-1.154,1.139)
        for j in range(9):
            u=j*2.399+rng.random()
            s.leaf(rng.choice(('394a2f','435834','45623d','5e7745')),
                   (x,.077,z),u,rng.uniform(.287,.561),rng.uniform(.149,.371),.053,.071)
    put('fw69ArrivalGreen',s,-181.2,75.282,51)


def beds(S,put):
    # The low border stops on either side of the seat plinths. An open
    # section in front of the sign allows the silver face to be read.
    spaces=((.14,1.46),(4.344,5.513),(8.107,9.76),(10.19,12.813),
            (15.673,20.924),(23.211,26.787),(29.277,35.312),(36.61,38.933),(41.573,48.677))
    for i,(l,r) in enumerate(spaces):
        if r<=l:continue
        s=S()
        z=(l+r)*.5
        a=Plane(s,LAGOON+RIVER*z,z,1,-RIVER)
        length=(r-l)*hypot(1.,RIVER)
        a(0,.043,1.833,length,.084,1.487,'534939')
        hedge(s,a.p(-length*.5,0,2.024)[::2],a.p(length*.5,0,2.024)[::2],
              .949,.523+.044*cos(i),1905+i,OCHRE)
        rng=Random(i+4050)
        for j in range(round(length*7)):
            u=rng.uniform(-length*.48,length*.48)
            v=rng.uniform(1.091,2.422)
            s.leaf(rng.choice(('866537','86763e','715632')),a.p(u,.09,v),j*2.399,.076,.012,.034)
        if i in (0,4,7):
            x,_,z0=a.p(.02,.599,1.735)
            for u in (-.093,0,.085):
                s.reed('69543d',(x,.063,z0),(x+u,.733,z0+u*.7),.034,5)
            s.bough((x,.876,z0),.688,.556,'293920','35492a','4e6035',1.9)
            for j in range(111):
                u=2.4*j
                t=.5+.46*sin(j*3.11)
                s.leaf(rng.choice(('354328','344923','455626','3e592f')),
                       (x+.594*cos(u)*sin(pi*t),.361+t,z0+.588*sin(u)*sin(pi*t)),u,.113,.051,.03)
        put('fw69Shrub'+str(i),s,a.x,a.z,51)
    # Short darker crossing in front of the pair, ending at the curb.
    s=S()
    for i,z in enumerate((2.931,6.68)):
        a=Plane(s,LAGOON+RIVER*z,z,1,-RIVER)
        for j in range(5):
            a(.0,.064,3.024+j*1.174,2.489,.018,1.163,'8f8f88' if j%2==0 else '919087')
            for q in (-1,1):a(q*.603,.074,3.024+j*1.174,.011,.005,1.146,'676861')
    put('fw69QuayFlags',s,-238,5,28)


def wing(S,put,flat):
    from west_axes import LANDINGS
    from branch69 import limb
    x,z=LANDINGS[4]
    s=S()
    a=Plane(s,x,z,1,-RIVER)
    a(21.333,.05,2.513,33.879,.088,2.297,'433f30')
    a(21.333,.101,3.621,33.893,.206,.186,'b5b4aa')
    a(21.333,.111,3.718,33.893,.036,.041,'52534a')
    a(21.333,.224,3.639,33.893,.068,.267,'d2cdc5')
    for j in range(19):
        a(4.416+1.856*j,.229,3.669,.013,.07,.248,'868680')
    put('fw69WaterfrontBase',s,-248,-33,28)
    for i in range(4):
        s=S()
        a=Plane(s,x,z,1,-RIVER)
        lo=4.527+i*8.386
        for j in range(2):
            left=lo+4.189*j
            palette=OCHRE if (2*i+j) in (1,4,5) else None
            ends=[a.p(u,0,3.013)[::2] for u in (left,left+4.194)]
            hedge(s,*ends,.919,.581+.051*sin(i*7.+j),5070+2*i+j,*([palette] if palette else []))
        put('fw69LowBorder'+str(i),s,*a.p(lo+4.1,0,3.)[::2],51)
    # Bare, forked foreground row reaches only to the spandrel.
    for i,u in enumerate((6.314,10.791,15.3,19.951,24.493,28.829,33.166,36.84)):
        x,_,z=a.p(u,0,2.042+.096*sin(i*17.21))
        row=[round(x,3),.032,round(z,3),round(.802+.064*cos(i*4.705),3),round(i*2.399%6.283,3)]
        flat['canopy2'].append(row)
        flat['fw50Wash'].append(row.copy())
    # Low multiple stems rise from the same root as each canopy. The
    # taper keeps the painted and unpainted branches physically joined.
    # Use two small instanced forks, keyed to each tree's culling point.
    for i in range(2):
        s=S()
        t=1.317+i*2.691
        x,y,z,k=0.,0.,0.,1.
        for j in range(3):
            sign=-1 if j==1 else 1
            dx=(.72+.331*cos(t+j*3.313))*sign
            dz=(.174+.201*sin(7*t))*(j-1)
            hue=('4b392c','51453c','5f4c3c')[j]
            def at(dist,h):return (x+dx*dist*k,y+h*k,z+dz*dist*k)
            def arm(p,q,w,v,c):limb(s,p,q,w*k,v*k,c,7)
            base=at(.031,.259)
            seam=at(.481,1.797+.154*sin(17*t+j))
            fork=at(.631,2.067+.131*sin(13*t+2*j))
            branch=at(.947,2.599+.246*cos(19*t+1.4*j))
            arm(base,seam,.103,.076,'e9e9df')
            arm(seam,fork,.074,.063,hue)
            arm(fork,branch,.065,.041,hue)
            arm(branch,at(.631,3.914),.042,.017,hue)
            arm(branch,at(1.36,3.356),.042,.014,hue)
        s.disk('e0dfd4',0,1.356,0,.119,.862,.106,n=11)
        tag='fw69SeatFork'+str(i)
        put(tag,s,0.,0.,52)
        flat[tag]=[row.copy() for j,row in enumerate(flat['canopy0'])
                   if j%2==i and abs(row[2]-52.716)<.003 and -229.<row[0]<-191.]
