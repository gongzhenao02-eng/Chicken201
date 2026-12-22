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
    (-19.2,-13.6,11.4,12.15),(-11.2,-6.9,12.21,12.8),(-5.7,-1.1,11.78,13.23),
    (0,6.4,12.27,12.85),(3.2,8.9,10.86,11.53),(10.4,14.8,11.41,12.95),(16.8,19.54,11.45,12.99))


def lecture(S,put):
    for tag,z,sign,slots in [('North',111.65,-1,NORTH_SLOTS),('South',154.78,1,SOUTH_SLOTS)]:
        s=S()
        a=Plane(s,-178.65,z,0,sign)
        masonry(a,-21.36,21.36,4.83,16.28,slots,.30)
        for opening in slots:ribbon(a,*opening)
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
    # Western return over the covered walk. Only the solid stone edge
    # above the soffit is legible in the oblique approach shot.
    a=Plane(s,-199.99,133.215,-1,0)
    masonry(a,-21.88,21.88,4.996,16.29)
    put('fw66WestEnd',s,-200,133,28)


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
        # C09 / C11. A recessed light well behind one transparent pane.
        # Fit the reveals in the gap before the imported atrium shell.
        glass=S()
        levels=(head,5.31,8.62,9.61,12.53,13.49,15.79)
        width=15.956
        for level,(lo,hi) in enumerate(zip(levels,levels[1:])):
            # 087 / 5019 / 4979. The top bay opens to a roof light,
            # not another opaque spandrel. Fit all returns inside the
            # 0.45 m pocket, behind the separate clear outer plane.
            roof=level==5
            lit=level in (1,3,5)
            a(mid,(lo+hi)/2,-.093,width,hi-lo,.064,'22292b' if not lit else '303839')
            if lit:
                opening=width*(.832 if roof else (.691 if level==1 else .773))
                a(mid,(lo+hi)/2,-.041,opening,hi-lo-(.26 if roof else .65),.033,'cadad6')
                for j in range(-6,7):
                    a(mid+j*opening/12,(lo+hi)/2,.016,.051,hi-lo-.21,.061,'293336')
                for q in (-1,1):
                    a(mid+q*(opening/2+.246),(lo+hi)/2,.081,.489,hi-lo,.313,'384446')
                if roof:
                    # Deep ribs in front of the high light and its two
                    # narrow cross rails, not painted on the outside lite.
                    for j in (-2,-1,0,1,2):
                        a(mid+j*opening/5,(lo+hi)/2,.142,.154,hi-lo,.285,'283333')
                    for h in (lo+.787,hi-.563):
                        a(mid,h,.106,opening,.068,.141,'435455')
                else:
                    for j in range(-5,6):
                        a(mid+j*1.016,hi-.383,.176,.103,.195,.419,'323c3e')
                    a(mid,hi-.172,.089,width,.271,.316,'303b3e')
                    a(mid,lo+.141,.164,width,.236,.361,'b9c4c2')
                    a(mid,lo+.298,.184,width,.057,.382,'343f43')
                    a(mid,lo+.84,.244,width,.037,.039,'506064')
                    for j in range(-4,5):
                        a(mid+j*width/10,lo+.566,.236,.027,.514,.031,'576165')
            else:
                # Storey stop and its recessed shadow joint.
                a(mid,hi-.083,.188,width,.079,.217,'454e4e')
                a(mid,lo+.061,.124,width,.071,.212,'141b1e')
        # Dark rubber shoulder behind each anodised cap. Keep a single
        # uninterrupted sheet so reflections do not reset at each bay.
        for j in range(11):
            a(mid+(j-5)*width/10,(head+15.79)/2,.414,.093,15.79-head,.042,'263233')
        for j in range(11):
            a(mid+(j-5)*width/10,(head+15.79)/2,.506,.046,15.79-head,.149,'b1b8b6')
        for h in levels:
            a(mid,h,.417,width,.089,.038,'202c2e')
            a(mid,h,.484,width,.049,.127,'aab3b2')
        quad(glass,'9badb6',[a.p(mid+u*width/2,h,.451)
             for u,h in ((-1,head),(1,head),(1,15.79),(-1,15.79))])
        put('fw67GuardAtrium'+tag,glass,a.x,a.z,38)
        for j in range(6):
            a(mid,15.875,1.1+j*.66,15.86,.036,.054,'474844')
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
            a(mid,16.17,.26+.142*j,16.1,.102,.14,('674332','694130','714333')[j%3])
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
    for sign,z in ((1,150.76),(-1,112.23)):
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
                if i%2:continue
                for delta in (-.093,.093):
                    a(u+delta,10.358,.391,.028,11.132,.449,'b6babc')
                    a(u+delta,10.358,.621,.044,11.132,.018,'c2c4c4')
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
