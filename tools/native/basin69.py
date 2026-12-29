"""North pond. Connect 032 at the entrance, 5061–64 at the steps,
5078–5095 at the bridge and 5097–5102 looking back from the timber edge.
Dimensions are estimates in the surveyed ground plane.
"""
from math import pi, sin, cos, sqrt
from random import Random
from survey_parts52 import Plane, box, quad, tile, joints, curtain, tone
from study69 import add_tree

AXIS=-211.45
WING=-187.099
FACE=-94.15


def wing(S,put):
    # 5092/93. The dark casing wraps the exposed gable at the west
    # edge of the southeast range. Inner limestone frame and window
    # openings are recessed, with the glass link one full bay farther back.
    s=S()
    a=Plane(s,WING,FACE,0,1)
    # Continuous return and lid. Avoid a freestanding rectangular frame
    # poking above the original twelve-metre parapet.
    box(s,'555552',WING,12.206,-101.518,16.22,.433,15.066)
    for sign in (-1,1):
        side=Plane(s,WING+sign*8.063,-101.403,sign,0)
        joints(side,0,.002,.411,15.938,12.433,.518,'4d5050',14,9)
        for j in range(9):
            side(-7.002+j*1.756,12.42,.218,1.747,.079,.471,'666663')
        joints(a,7.814*sign,.013,1.019,1.234,12.469,1.297,'4d4e4b',14)
        a(7.216*sign,6.129,.932,.073,12.186,.346,'30322f')
        a(7.041*sign,4.231,.888,.559,8.464,.759,'c9c4b7')
    joints(a,0,11.474,1.018,14.45,.997,1.921,'4c4c48',1,9)
    a(0,11.454,.936,14.294,.069,.338,'30312d')
    curtain(a,0,.416,14.396,12,[8.477,11.478],'909a96')
    a(0,11.393,.651,14.267,.109,.6,'424542')
    # Window pairs in each of three panels. The broad piers cover the
    # old glass floor joints. Each inset sits on its own stone sill.
    for j in (-1,0,1):
        u=4.49*j
        joints(a,u,.041,.627,4.49,7.948,.596,'d4cebc',10,3)
        for i in (0,1):
            h=.343+i*4.014
            for q in (-1,1):
                x=u+.978*q
                w=.633 if (j==1 and q==1) or (j==0 and q==1) else .832
                curtain(a,x,.721,w,1,[h,h+.799,h+2.967,h+3.416],'5c6162')
                for side in (-1,1):
                    a(x+side*(w/2+.033),h+1.709,.732,.069,3.453,.253,'a29d90')
                a(x,h+3.448,.733,w+.182,.087,.263,'898576')
                a(x,h-.036,.761,w+.167,.086,.336,'b6af9f')
    joints(a,0,7.863,.911,13.943,.681,.816,'d0c9b8',1,10)
    a(0,7.824,.779,13.715,.072,.305,'908c80')
    joints(a,0,3.843,.887,13.697,.444,.471,'dfd9cb',1,9)
    a(0,3.818,.746,13.587,.071,.393,'807f78')
    # Stepped reveal around the link. Preserve the existing entry at
    # -170.98 and keep all new sills clear of its outside approach.
    b=Plane(s,-175.812,FACE,0,1)
    curtain(b,0,.392,5.614,4,[.104,2.736,3.542,6.367,8.261,10.447],'727c7c')
    for sign in (-1,1):b(sign*2.862,5.324,.675,.138,10.64,.795,'424744')
    for h in (3.577,8.319,10.472):b(0,h,.548,5.722,.137,.318,'a8aba6')
    b(0,11.27,.347,5.951,1.423,.866,'5a5a55')
    b(0,10.543,.592,5.632,.056,.488,'343434')
    # Adjacent pale bays retain the existing top window. Added reveals
    # end at the glass link, rather than continuing across its mullions.
    for j in range(4):
        x=-165.163+j*8.254
        c=Plane(s,x,FACE,0,1)
        joints(c,0,11.351,.923,8.262,.679,1.188,'d2cdbf',1,6)
        for q in (-1,1):
            joints(c,3.947*q,.015,.915,.356,11.434,1.113,'c4beaf',12)
        joints(c,0,4.333,.714,7.69,6.921,.791,'d3cdbc',8,5)
        for u in (-2.21,1.759):
            curtain(c,u,.83,1.201,2,[4.84,7.291,7.781,10.359,10.768],'666c68')
            c(u,10.809,.886,1.343,.078,.316,'817e77')
        c(0,4.294,.638,7.931,.174,1.011,'7f8077')
        curtain(c,0,.399,7.677,5,[.227,2.855,4.26],'748083')
    from water_detail80 import frame_fold
    frame_fold(a)
    put('fw67NorthWing',s,WING,FACE,38)


def north_trees(flat):
    from clearance67 import discard_sites
    # Bare avenues, columns of dense evergreen along the wing and the two
    # whitewashed stems in 032. Replace the previous low row of willows.
    discard_sites(flat,lambda x,z:(-229.85<x<-195.69 and -114.64<z<-91.41)
                  or (-195.68<x<-153.41 and -93.9<z<-89.64))
    for x,z in ((-219.327,-120.386),(-219.327,-113.138)):
        add_tree(flat,3,x,z,1.163+.045*sin(z),2.174*z,'fw50Wash')
    for q in (-1,1):
        for j,(z,k) in enumerate(((-110.626,1.211),(-103.458,1.163),(-96.233,1.219),(-90.927,1.054))):
            x=AXIS+q*(5.468+.137*sin(j))
            add_tree(flat,3,round(x,3),z,k+.056*q,j*1.254+q,'fw50Wash')
        for j in range(4):
            x=AXIS+q*13.861
            z=-111.946+j*5.732
            add_tree(flat,0,round(x,3),round(z,3),1.157+.112*sin(j*1.274),j*1.709,'fw50Wash')
    for j,x in enumerate((-192.916,-186.523,-179.851,-174.893,-166.327,-159.704)):
        add_tree(flat,3 if j<4 else 4,x,-91.357,1.241+.052*cos(j*3.151),j*2.152,'fw50Wash')
    # The four trees in the planted terrace have stakes of their own.
    # Keep a single visible coat and a single crown at each surveyed root.
    from survey37 import WELLS
    for k in ('canopy4','fw50Wash'):
        for p in flat[k]:
            if (p[0],p[2]) in WELLS:p[3]=1.337 if p[2]<-51 else 1.431
    for k in ('v41Skirt','fwBorder2','rushes','v40Wetland'):
        if k not in flat:continue
        flat[k][:]=[p for p in flat[k] if not(-224.3<p[0]<-198. and -64.64<p[2]<-39.02)]
    # Cutouts in the north pier railing and the stone ledge are open.
    for k in ('shoreIris','rushes','v40Wetland','waterRose0','waterRose1','waterRose2'):
        if k in flat:
            flat[k][:]=[p for p in flat[k] if not(-223.5<p[0]<-147.9 and -87.6<p[2]<-52.)]


def bank_plots(S,put):
    from survey_parts52 import hedge
    s=S()
    for q in (-1,1):
        for j,z in enumerate((-110.626,-103.458,-96.233,-90.927)):
            x=AXIS+q*(5.468+.137*sin(j))
            tile(s,'59602d',x,.036,z,2.777,2.053)
            for sign in (-1,1):
                box(s,'a6a69c',x+sign*1.42,.034,z,.063,.022,2.183)
                box(s,'9c9d94',x,.034,z+sign*1.054,2.778,.022,.053)
        for j in range(3):
            x=AXIS+q*13.758
            z=-111.873+j*5.612
            hedge(s,(x,z),(x,z+5.457),2.119,.928,5091+j+q*17)
    put('fw69NorthBeds',s,AXIS,-101,51)
    s=S()
    for i,(left,right) in enumerate(((-195.163,-179.508),(-178.91,-173.813),
                                     (-168.982,-161.07),(-158.881,-154.17))):
        hedge(s,(left,-91.921),(right,-91.921),1.374,.661,5098+i)
    put('fw69WingBeds',s,-175,-92,51)

# The long walk has no step across it. The four risers in IMG_5089
# cross the walk on their way to the lower seating areas.
RAMP=((-86.25,.004),(-85.25,.042),(-67.,.042),(-63.75,.215))
WALK=((-61.75,.215),(-57.25,.425),(-47.75,.425),(-43.5,.215))
TIES=((-1.318,-1.276),(.139,1.51),(1.347,-.928))


def grade(points,z):
    for (a,h),(b,y) in zip(points,points[1:]):
        if z<=b:return h+(y-h)*min(1.,max(0.,(z-a)/(b-a)))
    return points[-1][1]


def grades(grid):
    from waters64 import pond_step
    # Retire the elevation stamps of the former flower pots and lamps,
    # including their footprints on each side of the walk.
    for i in range(-894,-794):
        x=i*.25
        u=abs(x-AXIS)
        if u<1.56:
            for j in range(-345,-254):
                grid[i*8192+j]=round(1000*grade(RAMP,j*.25))
        for j in range(-255,-172):
            z=j*.25
            if x<-212.73 and not (-62.05<=z<=-43.99 or u<=1.55):continue
            h=round(1000*grade(WALK,z)) if u<2.89 else 215
            if -52.91<=z<=-48.849 and u<4.13:h=pond_step(u)
            grid[i*8192+j]=h
    for a,b in ((-179.3,-174.2),(-163.65,-157.4)):
        for i in range(round(4*a),round(4*b)+1):
            for j in range(-349,-342):
                grid[i*8192+j]=round(4+82*min(1.,max(0.,(j+349)/5)))


def clear(mask,x,z):
    from survey37 import WELLS
    u=abs(x-AXIS)
    # Centre strip, both lateral flights and the old surveying stand.
    mask[(u<2.32)&(z>-60.64)&(z<-44.41)]=1
    mask[(u<1.088)&(z>-87.38)&(z<-42.26)]=1
    mask[(abs(z+50.88)<1.531)&(x>-222.81)&(x<-199.31)]=1
    for cx,cz in WELLS:
        mask[(abs(x-cx)<2.481)&(abs(z-cz)<2.408)]=0
    mask[(x>-158.69)&(x<-152.83)&(z>-82.61)&(z<-80.65)]=1
    mask[(u>1.191)&(u<5.627)&(z>-63.72)&(z<-60.72)]=0
    # Seat backs are inside the original collision boxes. Keep the legs
    # and the tree holes in the court out of the perpendicular thoroughfare.
    for q in (-1,1):
        for v in (-110.626,-103.458,-96.233,-90.927):
            mask[(abs(x-(AXIS+q*5.468))<1.663)&(abs(z-v)<1.32)]=0
        mask[(abs(x-(AXIS+q*3.645))<.487)&(abs(z+110.676)<1.478)]=0


def terrace(s):
    from waters64 import pond_step

    def slab(line,r):
        for (a,h),(b,y) in zip(line,line[1:]):
            def pt(q,z,v):return AXIS+r*q,v,z
            quad(s,'aaa79e',[pt(-1,a,h),pt(-1,b,y),pt(1,b,y),pt(1,a,h)])
            for q in (-1,1):
                base=-.119 if line is RAMP else .205
                quad(s,'8a887f',[pt(q,a,base),pt(q,b,base),pt(q,b,y),pt(q,a,h)],1.,True)
    slab(RAMP,1.583)
    tile(s,'b4b4ac',AXIS,.216,-63.694,3.168,.116)
    slab(WALK,2.89)
    # Full slabs on the lower level. Original west edge is inset 1.6 m.
    # Trim to the real edge, including its recess just clear of the bridge.
    for a,b,c,d in ((-223.615,-212.74,-62.025,-43.974),(-212.74,-198.779,-63.677,-43.184)):
        tile(s,'b8b8b0',(a+b)*.5,.218,(c+d)*.5,b-a,d-c)
    for q in (-1,1):
        x=AXIS+q*1.54
        # Continue the plain cap up the splayed landing, supported only
        # at each foot. The inner edge stays clear of the main run.
        for j in range(2):
            z=-66.954+j*1.61
            def pt(t,v,h):return x+v,grade(RAMP,t)+h,t
            for h,k,v,w,c in ((.133,.253,-.101,-.101,'a8a69e'),
                              (.253,.253,-.101,.101,'c6c3ba'),
                              (.253,.133,.101,.101,'a8a69e'),
                              (.133,.133,.101,-.101,'6e6d66')):
                quad(s,c,[pt(z,v,h),pt(z+1.6,v,h),pt(z+1.6,w,k),pt(z,w,k)],1.,True)
            for t in (z+.076,z+1.527):
                box(s,'8d8d85',x,grade(RAMP,t)+.068,t,.146,.149,.124)
            for t in (z,z+1.6):
                quad(s,'aeada4',[pt(t,v,h) for v,h in ((-.101,.132),(-.101,.253),(.101,.253),(.101,.132))],1.,True)
        # Tie the two landings into the bank with a flush granite sill.
        for a,b in ((-86.234,-86.056),(-63.693,-63.504)):
            y=grade(RAMP,(a+b)*.5)
            tile(s,'bcbab1',AXIS+q*.778,y+.004,(a+b)*.5,1.549,b-a)
        for j,(a,b) in enumerate(((2.89,3.51),(3.51,4.13))):
            x=AXIS+q*(a+b)*.5
            y=pond_step((a+b)*.5)/1000
            box(s,'b5b4ac',x,(y+.186)*.5,-50.875,b-a,y-.186,4.514)
            for offset in ((-.917,.239,1.395) if j==0 else (-1.473,-.31,.853,2.016)):
                z=-50.875+offset
                tile(s,'78766b',x,y+.002,z,b-a,.009)
                box(s,'747369',x+q*(b-a)/2,y-.041,z,.004,.081,.009)
            box(s,'c7c4b7',x+q*((b-a)*.5-.014),y-.009,-50.875,.036,.022,4.51)
    for x,z in ((-212.986,-71.813),(-209.918,-84.096)):
        tile(s,'ece9db',x,.296,z,.076,.145)
    for start,end in ((-179.3,-174.2),(-163.65,-157.4)):
        quad(s,'a7a49b',[(a,y,z) for a,y,z in
                ((start,.004,-87.25),(start,.087,-86.),(end,.087,-86.),(end,.004,-87.25))])
    # Shore edging follows the step in the plan behind the first bed.
    for a,b in ((-63.641,-48.779),(-44.514,-43.161)):
        box(s,'bdbbaf',-198.676,.116,(a+b)/2,.264,.224,b-a)
        box(s,'8a867d',-198.549,.007,(a+b)/2,.055,.308,b-a)
    for z in (-48.811,-44.491):
        box(s,'bdbbaf',-199.171,.128,z,1.297,.201,.108)
    box(s,'bdbbaf',-205.753,.129,-63.671,1.243,.205,.149)


def frame(s,wood):
    for q in (-1,1):
        x=AXIS-.085+q*5.115
        for z in (-46.65,-55.1):
            from water_detail80 import braces
            braces(s,x,z,TIES)
            for i,(dx,dz) in enumerate(TIES):
                # Three grey steel supports tied above the limed trunk.
                tip=(x+dx*.077,3.782+.036*i,z+dz*.077)
                s.reed(('828583','93918a','7b7d79')[i],(x+dx,.589,z+dz),tip,.039,8)
                s.reed('51524e',(x+dx,.657,z+dz),(x+dx*.917,.916,z+dz*.917),.048,7)
                s.reed('343636',tip,(x+dx*.11,3.643,z+dz*.11),.047,8)
            for y,r in ((3.707,.198),(3.763,.202),(3.819,.193)):
                s.disk('303332',x,y,z,r,.055,n=14)
            # Recessed stone seat support, mitred grey returns and a thin
            # dark reveal under the slats, open to the underside at the toes.
            for j in range(4):
                a=z-1.709+j*.855
                b=a+.842
                quad(s,'908e84',[(x-q*u,h,k) for u,h,k in
                    ((1.907,.216,a),(1.907,.216,b),(2.151,.656,b),(2.151,.656,a))],1.,True)
            for side in (-1,1):
                quad(s,'a19c90',[(x-q*u,h,z+side*1.706) for u,h in
                    ((1.747,.216),(1.907,.216),(2.151,.656),(1.747,.656))],1.,True)
                box(s,'c0beb1',x-q*1.954,.636,z+side*1.822,.452,.125,.211)
            box(s,'65594a',x-q*1.901,.648,z,.539,.047,3.412)
            for j in range(6):
                u=x-q*(1.728+j*.091)
                c=('573a2b','603e2c','563929','624232')[j%4]
                box(wood,c,u,.704,z,.085,.082,3.392)
                for sign in (-1,1):
                    box(wood,c,u,.602,z+sign*1.67,.085,.129,.051)
                    box(wood,'483126',u,.559,z+sign*1.66,.081,.037,.055)


def liriope(s,x,y,z,w,d,seed,low=False):
    # IMG_5093. The leaf bends back down after its shoulder, with the tips of
    # the outer fans just beyond the bed. A dark continuous core is visible
    # between the clumps, even from the high walk and at distance.
    rng=Random(seed)
    box(s,'444b22',x,y-.113,z,w,.227,d)
    n=round(w/(.476 if low else .319))
    m=round(d/(.472 if low else .322))
    for i in range(n):
        for j in range(m):
            u=x+w*((i+rng.uniform(.22,.78))/n-.5)
            v=z+d*((j+rng.uniform(.19,.81))/m-.5)
            phase=rng.uniform(-pi,pi)
            h=rng.uniform(.142,.25)
            for k in range(7 if low else 23):
                a=phase+k*2.39996+rng.uniform(-.29,.29)
                dx,dz=cos(a),sin(a)
                length=rng.uniform(.167,.384)
                lift=h*rng.uniform(.65,1.27)
                width=(.061 if low else .013)*rng.uniform(.63,1.19)
                col=rng.choice(('475123','566021','626c29','79803a','606e29','879346'))
                pts=[];rgb=[];tris=[]
                for t in ((0,.48,1.) if low else (0,.243,.591,.867,1.)):
                    reach=length*t**1.37
                    height=y-.027+lift*(4.18*t-4.04*t*t)
                    a0=width*(.91+.34*t-t*t)
                    p=len(pts)
                    for side in (-1,1):
                        pts.append((u+dx*reach+dz*a0*side,height+.007*side,v+dz*reach-dx*a0*side))
                        rgb.append(tone(col,.42+1.77*t-1.36*t*t+.047*side))
                    if p:
                        for tri in ((p-2,p-1,p),(p-1,p+1,p)):tris.extend((tri,tri[::-1]))
                s.facet(pts,rgb,tris)


def dock(S,put):
    from survey_parts52 import hedge
    from study69 import COPPER
    s=S()
    base=S()
    for i,(a,b) in enumerate(((-182.951,-179.832),(-173.567,-170.386),
                              (-169.953,-164.361),(-156.999,-152.64))):
        # Separate trimmed shrubs from the quay structure below them.
        # The two narrow returns sit over water and need a proper footing.
        hedge(s,(a,-84.512),(b,-84.512),1.451,.707,5101+i,COPPER)
        x=(a+b)*.5
        box(base,'605949',x,-.176,-84.454,b-a+.143,.419,1.668)
        for q in (-1,1):
            box(base,'a8a499',x,.025,-84.454+q*.81,b-a+.212,.232,.131)
            box(base,'c3bcae',x,.154,-84.454+q*.817,b-a+.243,.048,.155)
            box(base,'999285',x+q*((b-a)*.5+.037),.017,-84.454,.144,.299,1.541)
    # Tie all four pockets into the continuous curb and the rear edge
    # of the timber. Neither the soil nor the chairs sit over open water.
    for a,b in ((-183.058,-179.281),(-174.227,-163.638),(-157.412,-152.142)):
        x=(a+b)/2
        box(base,'807b6c',x,-.143,-84.746,b-a,.395,2.942)
        box(base,'a39f94',x,.057,-85.645,b-a,.066,1.223)
        box(base,'938c7f',x,.043,-83.397,b-a,.057,.218)
        for z in (-85.75,-85.348):
            box(base,'787669',x,.092,z,b-a,.011,.012)
    put('fw69DockWall',base,-168,-84,52)
    put('fw64Dock',s,-168,-84,51)
    # Groundcover is separate from the stone, so the seasonal colour is
    # visible only in the planting. The entrance remains free of leaves.
    for low,prefix in ((False,''),(True,'far')):
        for q in (-1,1):
            x=AXIS+q*3.332
            z=-62.204 if q==1 else -60.859
            s=S()
            liriope(s,x,.367,z,3.233,2.441,5093+q,low)
            put(prefix+'fw69BridgeTuft'+str(q),s,x,z,51)
        s=S()
        liriope(s,-201.593,.668,-46.65,5.921,3.748,5082,low)
        put(prefix+'fw69Toe',s,-201,-46,51)
