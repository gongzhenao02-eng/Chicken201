"""Photo elevations in campus metres. The control points are doorway axes,
the bridge and the path clearances. The photographs are not texture maps.
"""
from math import cos, sin
from random import Random
from survey_parts52 import Plane, box, quad, tile, curtain, IVORY, GLASS
from innovation65 import TOP

REVEAL='373b3b'
SILL='babbb6'
STONE=('d5d3cb','d8d5ce','d0d0cb','d9d8d0','d2d0ca','cfcec9')
INK='2b3031'


def masonry(a,left,right,bottom,top,openings=(),depth=.18,course=.39):
    """Running bond clipped around actual openings, including both jambs.
    Each opening gives the two edges and its sill and head in facade metres.
    """
    n=round((top-bottom)/course)
    pitch=(top-bottom)/n
    cuts={round(bottom+i*pitch,5) for i in range(n+1)}
    for _,_,lo,hi in openings:cuts.update((lo,hi))
    cuts=sorted(cuts)
    a((left+right)/2,(top+bottom)/2,0,right-left,top-bottom,.056,'7c7d78')
    for lo,hi in zip(cuts,cuts[1:]):
        if hi-lo<.004:continue
        y=(lo+hi)*.5
        row=int((y-bottom)/pitch)
        borders=[left]
        for p,q,u,v in sorted(openings):
            if u<=y<v:borders.extend([p,q])
        borders.append(right)
        for l,r in zip(borders[::2],borders[1::2]):
            # A shallow return and one individually toned outward face per
            # stone. Internal walls of adjacent blocks are never submitted.
            a((l+r)/2,y,depth/2,r-l,hi-lo,depth,'90918c')
            i=0
            x=l
            while x<r-.01:
                x1=x+(1.34 if i or row%2==0 else .67)
                if x1>r-.32:x1=r
                colour=STONE[(row*7+i*13+(i*row)%5)%len(STONE)]
                points=[a.p(u,v,depth+.006) for u,v in
                        ((x+.006,lo+.006),(x1-.006,lo+.006),(x1-.006,hi-.006),(x+.006,hi-.006))]
                quad(a.s,colour,points)
                i+=1
                x=x1


def ribbon(a,l,r,sill,head):
    # Deep shadowed lintel, recessed glass and narrow inset mullions.
    u=(l+r)*.5
    a(u,(sill+head)/2,.056,r-l,head-sill,.04,REVEAL)
    w=r-l-.19
    h=head-sill-.162
    a(u,(sill+head)/2,.089,w,h,.021,GLASS)
    n=max(1,round(w/1.55))
    for j in range(1,n):a(l+.095+j*w/n,(sill+head)/2,.118,.049,h,.047,'84888a')
    a(u,sill+.029,.191,r-l,.058,.271,SILL)
    a(u,head-.035,.162,r-l,.07,.213,INK)


# West lecture elevations seen from the pond (4076, 4087, 5015) and the
# south lawn (4975, 4977). Windows are discontinuous and staggered by course.
NORTH_SLOTS=(
    (-20,-16.6,7.03,8.48),(-14.8,-11.2,7.42,8.01),(-10.1,-5.1,6.45,7.12),
    (-3.9,1.7,7.42,8.01),(2.4,6.1,6.84,8.09),(8.2,12.9,7.81,8.45),(14.1,19.3,6.84,7.39),
    (-20,-17.6,11.31,13.15),(-15.4,-9.8,11.65,12.27),(-8.7,-2.6,12.45,13.04),
    (-1.8,2.6,11.23,11.78),(4.9,10.4,12.1,12.71),(11.4,14.3,10.9,11.81),(16.1,19.7,11.65,12.22))
SOUTH_SLOTS=(
    (-20.1,-16.24,6.61,7.62),(-15.6,-11.6,7.83,8.48),(-10,-3.9,6.81,7.42),
    (-2.9,1.6,7.52,8.23),(2.5,6.7,6.75,8.04),(8.3,12.7,7.51,8.12),
    (13.4,19.8,6.71,7.36),(15.8,19.2,8.17,8.72),
    # F1088, F1095 and F1106. Window jambs move independently of
    # the foreground lamp. A narrow stone pier splits the left pair.
    (-16.48,-12.43,13.019,13.39),(-11.82,-7.76,13.019,13.39),
    (-10.62,-7.88,11.425,12.813),(-7.16,-4.68,11.425,12.813),
    (-3.624,-2.287,11.425,12.813),(-.719,1.027,11.425,12.813),
    (2.238,4.384,12.875,13.458),(5.124,7.715,12.875,13.458),
    (6.302,10.485,11.833,12.233),(11.349,15.391,11.451,13.051),
    (17.374,20.112,11.451,13.051),(-18.412,-12.61,10.624,11.173),
    (3.232,6.192,10.788,11.274))


from exterior87.flight import IB_WEST,IB_EAST


def lecture(S,put):
    for tag,z,sign,slots in [('North',111.65,-1,NORTH_SLOTS),('South',154.78+IB_WEST,1,SOUTH_SLOTS)]:
        s=S()
        a=Plane(s,-178.65,z,0,sign)
        masonry(a,-21.36,21.36,4.83,16.28,slots,.30)
        for opening in slots:ribbon(a,*opening)
        if sign==1:
            for l,r,y in ((-16.71,-5.993,13.381),(-.914,4.384,13.496),
                          (4.398,7.715,13.814),(17.323,20.117,13.483)):
                a((l+r)*.5,y,.348,r-l,.087,.231,'706d69')
        a(0,16.304,.177,42.81,.085,.341,SILL)
        a(0,4.761,.154,42.76,.087,.298,REVEAL)
        # Return the piers to the recessed atrium. Do not run the courses
        # over the full-height glazed lobby.
        x=-157.26
        end=116.25 if sign<0 else 149.384
        span=abs(z-end)+.318
        side=Plane(s,x,(z+sign*.318+end)/2,1,0)
        masonry(side,-span/2,span/2,4.82,16.28)
        put('fw66Lecture'+tag,s,-178,z,38)
    s=S()
    # F093, looking down over the western forecourt.
    from exterior87.returns import lecture as west_end
    west_end(Plane(s,-199.99,133.215,-1,0))
    # Extend the short stone return to the new front. The glazing bands
    # still terminate at the existing outer pier.
    side=Plane(s,-199.99,155.083+IB_WEST*.5,-1,0)
    masonry(side,-IB_WEST*.5,IB_WEST*.5,4.82,16.28,depth=.695)
    side(0,16.294,.356,IB_WEST,.117,.842,SILL)
    put('fw66WestEnd',s,-200,133,38)


def atrium(S,put):
    # One uninterrupted glazing plane above each bank. The deep overhead
    # return is timber, while the reveals beside the glass are stone.
    for tag,z,sign,grade in [('South',149.384,1,.68),('North',116.246,-1,TOP)]:
        s=S()
        a=Plane(s,-149.547,z,0,sign)
        head=grade+3.552
        mid=.37*sign
        for q in (-1,1):
            w=2.21+q*mid
            curtain(a,q*(5.76+w*.5),.339,w,2,[grade,head],'888c8b')
            a(q*5.81,grade+1.77,.456,.088,3.55,.224,REVEAL)
        from daylight78 import lightwell
        glass=S()
        levels=((head,5.31,9.064,10.314,13.327,14.804,15.79) if sign==1
                else (head,5.31,8.62,9.61,12.53,13.49,15.79))
        width=15.956
        lightwell(a,mid,head,width)
        # Dark rubber shoulder behind each anodised cap. Keep a single
        # uninterrupted sheet so reflections do not reset at each bay.
        # F1107, F1126 and F1140. Twelve equal panes at the south
        # entrance, alternating silver caps and darker intermediate posts.
        bays=12 if sign==1 else 10
        for j in range(bays+1):
            centre=mid+(j-bays*.5)*width/bays
            a(centre,(head+15.79)/2,.414,.087,15.79-head,.042,'263233')
            dim=sign==1 and j%2
            a(centre,(head+15.79)/2,.506,.041 if dim else .056,
              15.79-head,.149,'424e53' if dim else 'd1d6d8')
        for h in levels:
            a(mid,h,.417,width,.089,.038,'202c2e')
            a(mid,h,.484,width,.049,.127,'626a6d' if h>14 else 'bac1c3')
        if sign==1:
            # Short, dark folded soffit behind the timber reveal. Slope the
            # closure into the transom, leaving the centre of the glass clear.
            for i in range(bays):
                p=mid+width*(i/bays-.5)
                q=p+width/bays-.017
                quad(s,'424447' if i%3 else '49494a',
                     [a.p(x,y,d) for x,y,d in ((p,15.848,.521),(q,15.848,.521),
                                      (q,16.109,1.77),(p,16.109,1.77))],both=True)
                a(q+.007,15.991,1.146,.026,.266,1.25,'353634')
            a(mid,15.805,.534,width,.141,.144,'283238')
            # A recessed, light grey return abuts the eastern glass, with
            # the outer blades attached to the laboratory bay beyond it.
            a(mid+7.964,10.323,1.101,.46,11.405,1.38,'b8b9b7')
            a(mid+8.067,10.313,2.489,.135,11.447,1.507,'344853')
            for h in (7.763,11.845,15.416):
                a(mid+7.978,h,2.567,.127,.057,1.524,'858a8b')
        quad(glass,'9badb6',[a.p(mid+u*width/2,h,.451)
             for u,h in ((-1,head),(1,head),(1,15.79),(-1,15.79))])
        put('fw67GuardAtrium'+tag,glass,a.x,a.z,38)
        for j in range(6):
            # F1126. Seat the support channels above the visible cedar.
            a(mid,16.218 if sign==1 else 15.875,1.1+j*.66,15.86,.036,.054,'474844')
        a(mid,16.495,1.97,16.32,.563,5.6,'d9d8cf')
        a(mid,16.83,4.716,16.35,1.12,.233,IVORY)
        # 4982: single small round camera at the right corner of the
        # south reveal, not repeated at every entrance.
        if sign==1:
            a(5.87,3.982,1.064,.138,.198,.329,'cdcec6')
            a(5.87,3.931,1.128,.171,.066,.219,'e1e0d9')
            s.disk('ecebe4',*a.p(5.87,3.842,1.151),.131,.116,n=12)
            s.blob('21282a',a.p(5.87,3.774,1.151),(.106,.106,.106),10,5)
        put('fw66Atrium'+tag,s,-149,z,38)
        s=S()
        a=Plane(s,-149.547,z,0,sign)
        for j in range(32):
            a(mid,16.17,.26+.142*j,16.1,.102,.142 if sign==1 else .14,
              ('674332','694130','714333')[j%3])
        put('fw66Cedar'+tag,s,-149,z,26)
    # 313 / 319: narrow continuous plant-storey head behind the two
    # screens, with the recessed glazed band between pale margins.
    for sign,z in ((1,149.02),(-1,113.85)):
        s=S()
        a=Plane(s,-149.3,z,0,sign)
        a(0,18.724,.05,17.44,3.156,.146,'d4d4cc')
        curtain(a,0,.181,16.02,13,[17.42,19.476],'959994')
        put('fw66Clerestory'+str(sign),s,-149,z,38)


def lab(S,put):
    # 4980 / 4989 / 5011. Recessed warm soffit, a narrow dark floor
    # band, full-height glass and paired, projecting silver sun blades.
    for sign,z in ((1,150.76+IB_EAST),(-1,112.23)):
        tag='S' if sign>0 else 'N'
        for j in range(4):
            x=-130.97+19.979*j
            s=S()
            a=Plane(s,x,z,0,sign)
            curtain(a,0,.103,19.98,12,[4.781,5.167,8.086,8.927,11.765,12.672,15.744,16.1],'7a8284')
            for i in range(12):
                u=(i-5.5)*1.665
                if i%3==1:
                    a(u,10.47,.179,1.584,11.05,.033,'526977')
                    for h in (5.2,8.1,8.95,11.8,12.67,15.69):
                        a(u,h,.218,1.58,.028,.06,'868e90')
                for h in (8.51,12.226):
                    a(u,h,.218,1.55,.53,.07,'657780')
                if sign==1:
                    # F1095 + F1126: paired dark vertical blades stand
                    # proud of the alternating light and vision panels.
                    for yh in (5.096,9.154,12.953):
                        a(u,yh,.266,1.577,.074,.103,'48535a')
                    if i%3!=1:
                        a(u,15.717,.263,1.578,.524,.037,'b6c5cc')
                        if i%3==0:
                            for yh in (7.725,11.517,15.013):
                                a(u-.006,yh,.268,1.537,.463,.046,'a1adb1')
                if i%2:continue
                for delta in (-.093,.093):
                    a(u+delta,10.358,.391,.028,11.132,.449,'647580' if sign==1 else 'b6babc')
                    a(u+delta,10.358,.621,.044,11.132,.018,'485766' if sign==1 else 'c2c4c4')
                for y in (5.08,8.42,12.13,15.66):
                    a(u,y,.421,.267,.094,.448,'5a6064')
            a(0,4.722,.042,19.984,.135,.535,REVEAL)
            a(0,16.245,.064,19.984,.288,.693,'d4d4cd')
            put('fw66Lab'+tag+str(j),s,x,z,38)
    s=S()
    # 4978–4983. Both wings terminate at the existing soffit line.
    # The east corner pier is under the lab, not on a freestanding porch.
    s.disk('a4a5a1',-140.63,2.31,150.309,.332,4.55,n=32)
    s.disk('565b59',-140.63,.115,150.309,.338,.119,n=24)
    s.disk('777a76',-140.63,4.51,150.309,.344,.119,n=24)
    # 4983 looking east. Glazing sits well behind the round column line.
    for i in range(10):
        x=-137.1+7.96*i
        s.disk('8e9191',x,2.31,150.309,.332,4.55,n=32)
        s.disk('585c5a',x,.109,150.309,.349,.113,n=18)
        s.disk('757875',x,4.516,150.309,.344,.114,n=18)
        box(s,'bcbdb8',x,.432,149.64,7.953,.76,.249)
        box(s,'4a4f4c',x,.842,149.65,7.956,.063,.295)
    put('fw66SouthColonnade',s,-101,150,24)
    s=S()
    for i in range(14):
        box(s,('814933','77432f','7e452f')[i%3],-100.96,4.536,149.321+i*.118,79.91,.078,.116)
    for i in range(19):
        s.disk('eee6d4',-135.82+3.846*i,4.491,150.248,.082,.028,n=9)
    put('fw66SouthOak',s,-101,150,26)


def pond_border(S,put):
    # 4087. Taller broad leaves against the glass, clipped strip in front.
    rng=Random(4087)
    s=S()
    for i in range(28):
        x=-194.42+.862*i
        h=rng.uniform(1.29,1.85)
        for j in range(3):
            t=rng.uniform(-.34,.34)
            p=(x+t,h*rng.uniform(.75,1.03),115.76+.1*sin(j+i))
            s.reed('544337',(x,.39,115.7),p,.019,5)
            s.bough(p,.266,.32,'202b21','314630','556540',t,True)
            for m in range(12):
                s.leaf(rng.choice(('425734','394e32','54673d')),
                       (p[0]+.23*sin(m),p[1]+.25*cos(m*3.1),p[2]-.157),
                       -1.6+sin(m*2.4),rng.uniform(.08,.16),rng.uniform(.06,.17),.042)
    put('fw66PondBorder',s,-183,115,27)


def service_corner(S,put):
    # 4991–4993, looking west. A slit with rising treads beside a large
    # intake grille. This is an exterior recess, not another game portal.
    s=S()
    a=Plane(s,-57.98,148.61,1,0)
    masonry(a,-2.27,3.22,.041,16.71,[(-.93,.64,.04,6.03),(1.18,3.21,1.71,4.23)],.219,.421)
    # Return the courses to the laboratory band, closing the side of the
    # masonry at ground level where it meets the path.
    south=Plane(s,-59.451,150.88,0,1)
    masonry(south,-1.486,1.486,.041,16.71,course=.421)
    north=Plane(s,-58.349,145.39,0,-1)
    masonry(north,-.574,.574,.041,16.71,course=.421)
    # Close the return inside the covered walk. Fit the backing to the
    # footprint of the stone jamb, behind the grille and stair recess.
    box(s,'858781',-58.483,8.366,148.15,.935,16.65,5.49)
    a(-.145,2.616,.071,1.552,5.144,.034,'222524')
    for j in range(7):
        a(-.145,.116+j*.172,.989-j*.124,1.547,.172,.178,'727673')
        a(-.145,.201+j*.172,1.032-j*.124,1.552,.027,.13,'a6aaa5')
    for side in (-.93,.64):a(side,.64,.595,.066,1.211,1.,'a3a29d')
    for lo,hi,u,w,n in [(1.71,4.23,2.195,2.01,12),(4.65,6.03,-.145,1.552,14)]:
        a(u,(lo+hi)/2,.077,w,hi-lo,.056,'343b3d')
        for j in range(n):a(u,lo+(hi-lo)*(j+.5)/n,.164,w,(hi-lo)*.34/n,.172,'939995')
    for i in range(7):
        tile(s,'aaa8a2',-55.047,.056,148.756+(i-3)*.24,3.723,.229)
    put('fw66EastRecess',s,-57,149,28)


def install(S,put):
    lecture(S,put)
    atrium(S,put)
    lab(S,put)
    pond_border(S,put)
    service_corner(S,put)
