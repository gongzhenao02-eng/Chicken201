"""3760–3800. The line of sight west from the tennis fence passes
the cycle shelter, stair tower, flower border, open corner and crossing,
in that order. The transverse offsets are estimates in survey metres.
"""
from math import pi,sin,cos
from random import Random
from detail67 import Plane,box,quad,tile,curtain,paving,blades
from survey_parts52 import hedge
from study69 import add_tree,OCHRE

# Separate from light meshes in the travel lane. The posts are rooted
# in the last strip of grey brick inside the kerb.
POLES=(159.417,186.831,203.926,245.248)
STONE='bfbcb1'
CORNERS=((158.85,-224.39,-1),(250.38,-224.60,1))
CUT=162.315
EDGE=-227.898
RISE=.069
GOING=.351


def blocks(mask,x,z):
    # Reclaim the former scooter row first. All new footprints refer
    # to the same EDGE as the metal canopy, the border and the paving.
    mask[(x>153)&(x<259)&(z>-229.68)&(z<=EDGE)]=1
    mask[(x>157.9)&(x<203.49)&(z>EDGE)&(z<-224.61)]=0
    mask[(x>209.43)&(x<234.15)&(z>EDGE)&(z<-224.84)]=0
    mask[(x>234.11)&(x<259)&(z>EDGE)&(z<-224.76)]=0
    # 3787: the stones rise onto the open portion of the colonnade.
    mask[(abs(x-CUT)<.647)&(z>EDGE-.28)&(z<-224.39)]=1
    mask[(x>159.22)&(x<174.64)&(z>=-225.08)&(z<-222.69)]=1
    mask[(x>158.955)&(x<161.479)&(z>=-222.76)&(z<-214.647)]=1
    mask[(x>150.)&(x<158.999)&(z>-227.83)&(z<-214.37)]=0
    mask[(x>150.)&(x<156.8)&(z>=-214.37)&(z<-191.815)&(abs(z+211.573)>1.416)]=0
    for u,v in ((159.295,-219.682),(159.295,-214.942)):
        mask[(x-u)**2+(z-v)**2<.524**2]=0
    for u in (159.295,165.981):
        mask[(x-u)**2+(z+225.822)**2<.51**2]=0
    for u in POLES:
        mask[(x-u)**2+(z+229.31)**2<.34**2]=0
    mask[(x>153)&(x<260)&(z>-238.73)&(z<-236.947)]=0
    import stairwell69
    stairwell69.blocks(mask,x,z)
    import dwing69
    dwing69.blocks(mask,x,z)


def heights(grid):
    import stairwell69
    stairwell69.heights(grid)
    import dwing69
    dwing69.heights(grid)
    for i in range(630,1044):
        x=i*.25
        for j in range(-919,-853):
            z=j*.25
            if abs(x-CUT)<.59 and EDGE<=z<-225.08:
                y=.113+RISE*min(8,1+int((z-EDGE)/GOING))
            elif 159.14<x<174.481 and -225.08<=z<-222.5:y=landing(x)
            elif 158.583<x<161.722 and -222.5<=z<-214.33:y=west_grade(z)
            elif -229.62<z<EDGE:y=.113
            elif -229.92<=z<=-229.62:y=.086
            else:continue
            grid[i*8192+j]=round(y*1000)


def outer_hedge(s,x,i):
    # The wet channel itself belongs to ring49 and follows the asphalt
    # normal. Immediately beyond it is a low fringe and one deep hedge.
    hedge(s,(x-15.5,-237.99),(x+15.5,-237.99),1.428,1.514,i+3757,
          ('293920','52642d','73743a','32472b','534833','666c31'))
    rng=Random(3757+i)
    for j in range(463):
        u=x-15.5+(j+.5)*31/463
        for k in range(3):
            y=rng.uniform(.34,1.36)
            s.leaf(rng.choice(('657544','4a562c','663e32','777b36','586d44')),
                   (u,y,-237.322-.082*max(0.,(y-1.15)*4.)),1.58+rng.uniform(-.75,.75),
                   rng.uniform(.112,.183),rng.uniform(.02,.126),.033,.016)


def walkway(s,x):
    from detail79 import north_walk
    north_walk(s,x)
    # Staggered taupe pavers, a single pale granite edge. Kept back
    # from the drive (z -229.71) along its full length.
    a=Plane(s,x,0,0,1)
    paving(a,0,-228.486,31,1.177,.113,.538,.211,True,'9b9389')
    # The continuous loop supplies the dropped granite edge, including ramps.
    # Leave only the brick bed and its garden-side restraint at this level.
    box(s,'756e64',x,.054,-228.486,31,.102,1.177)
    for j in range(31):
        box(s,'97938a',x-15+j,.066,EDGE,.986,.132,.086)


def corner(s,origin,z,q):
    # Both full height panes meet at a common mullion. The cap returns
    # over the glass, without closing the open ground-floor arcade.
    x=origin+q*.927
    front=z-.927
    lo=4.73
    hi=23.227
    for side in (False,True):
        w=5.85 if side else 6.194
        if side:a=Plane(s,x,front+w/2,q,0)
        else:a=Plane(s,x-q*w/2,front,0,-1)
        end=-q if side else q
        pitch=w/4
        a(0,(hi+lo)/2,-.227,w,hi-lo,.273,'2f373c')
        for j in range(4):
            u=(j-1.5)*pitch
            for k in range(4):
                b=lo+.37+k*4.456
                a(u,b+2.035,-.065,pitch-.022,4.064,.115,'658392')
                a(u,b+.477,.013,pitch-.023,.867,.055,'435863')
                for y in (b-.012,b+.926,b+4.061):
                    a(u,y,.028,pitch,.047,.082,'495256')
                a(u,b+4.17,.007,pitch,.224,.119,'485965')
        for j in range(1,4):
            a((j-2)*pitch,(lo+hi)/2,.031,.043,hi-lo,.106,'50595e')
        for y,t in ((lo,.417),(hi,.384)):
            a(0,y,-.299,w+.22,t,1.069,'9c2831')
            a(0,y+.5*t,-.299,w+.22,.042,1.077,'b94343')
            for j in range(1,6):a((j-3)*w/6,y,.241,.012,t,.018,'7c292c')
        u=end*w*.5
        a(u,(lo+hi)/2,-.33,.464,hi-lo,1.131,'ae3438')
        a(u+end*.234,(lo+hi)/2,-.33,.042,hi-lo,1.15,'993231')
        for i in range(15):
            a(u,lo+.746+i*1.21,.241,.47,.014,.02,'772727')
        # The pale lintel behind the red cap closes the soffit.
        a(0,4.374,-.596,w+.14,.416,1.431,'d3cfc8')
        a(0,4.132,-.58,w+.127,.076,1.413,'424547')
    box(s,'677375',x,(lo+hi)/2,front,.111,hi-lo,.112)
    # Seal the small mitre below and above the outside corner.
    for y in (lo,hi):box(s,'a12c32',x+q*.081,y,front-.081,.302,.386,.302)


def field_frame(s):
    # F1304 / 1344 and reverse from above in F1383 / 1410. The dark
    # double-height grid stays on the first four windows, independent
    # of the court poles. Short returns at slab levels hold the grid
    # off the limestone so that the light still catches the inner faces.
    near,far=-197.598,-212.587
    bottom,top=4.879,20.977
    uprights=(near,.5*(near+far),far)
    levels=(bottom,12.858,top)
    x=251.539
    for z in uprights:
        box(s,'47433b',x,.5*(bottom+top),z,.252,top-bottom+.224,.168)
        box(s,'736859',x+.132,.5*(bottom+top),z,.018,top-bottom+.199,.152)
        for y in (*levels,8.868,16.926):
            box(s,'554d3f',250.936,y,z,1.102,.112,.113)
            box(s,'7c7261',250.438,y,z,.084,.268,.236)
            box(s,'8f8066',251.563,y,z,.167,.122,.212)
    for y in levels:
        for i in (0,1):
            z=.5*(uprights[i]+uprights[i+1])
            d=abs(uprights[i+1]-uprights[i])-.166
            box(s,'504637',x,y,z,.25,.188,d)
            box(s,'90836c',x,y+.094,z,.26,.018,d)
            box(s,'6c6353',x+.127,y-.033,z,.016,.072,d)
            box(s,'404036',x-.122,y-.089,z,.033,.069,d)
    # Piers against dark common room glass, visible through the mesh
    # fence. Keep the full courtyard fence and north gallery untouched.
    from colleges69 import pier,roof
    roof(s,249.38,250.378,-224.598,-198.378)
    for z in (-199.362,-205.827,-212.244,-218.635,-223.971):
        pier(s,250.006,z)
    box(s,'56564f',249.835,2.02,-198.387,1.052,4.059,.119)


def leaf_plate(s,x,z,y,theta,scale,colour):
    # 3780/3795 palmate leaves. The narrow stem branches into five
    # separate lobes with tips slightly below the centre rib.
    r=.142*scale
    p=(x,y,z)
    s.leaf('4f5936',p,theta,r,r*.51,.019,.004)
    centre=(x+r*cos(theta),y+r*.51,z+r*sin(theta))
    for k in (-2,-1,0,1,2):
        s.leaf(colour,centre,theta+.514*k,scale*(.183-.019*abs(k)),
               scale*(-.087-.026*abs(k)),.047*scale,.023*scale)


def foliage(s,l,r,seed):
    # Low grass along the paving, then the uneven pink fringe and
    # broad yellow-green leaves. Gaps in the back row show the piers.
    rng=Random(seed)
    w=r-l
    box(s,'534c35',(l+r)/2,.091,-226.865,w,.165,2.002)
    for i in range(round(w/.142)):
        x=l+.073+i*.142
        hh=rng.uniform(.12,.231)
        for j in range(10):
            a=rng.random()*6.283
            s.leaf(rng.choice(('5c662e','465528','646f36','757638')),
                   (x,.161,-227.756),a,rng.uniform(.091,.213),hh,.014,.058)
    for j in range(round(w/.322)):
        x=l+.14+j*.322
        h=.347+.057*sin(j*1.461)
        z=-227.331+.054*sin(j)
        s.blob('455131',(x,h-.065,z),(.279,.187,.294),7,4)
        flower=.49+.38*sin(j*.49)
        for k in range(16):
            a=k*2.396
            b=rng.uniform(.07,.25)
            p=(x+b*cos(a),h+.149-.276*b,z+b*sin(a))
            s.leaf(rng.choice(('425834','536949','36492a','55652f')),
                   p,a,.096,rng.uniform(-.016,.075),.036,.018)
            if rng.random()>flower*.57:continue
            hue=rng.choice(('aa2543','bd3e57','c64463','df7790'))
            for m in range(3):
                s.leaf(hue,p,a+2.094*m,.041,.033,.022,.006)
    for j in range(round(w/.487)):
        x=l+.2+j*.487
        if j%10 in (0,8):continue
        z=-226.686+.093*sin(j*.68)
        y=.686+.085*sin(j*.84)
        s.blob('485735',(x,y-.228,z),(.378,.341,.339),7,4)
        for k in range(9):
            t=k*2.397
            leaf_plate(s,x+.077*cos(t),z+.077*sin(t),y+.084*cos(k*1.38),t,
                       rng.uniform(.77,1.11),rng.choice(('74813e','869842','65763d','556634','8b9247')))


def landing(x):
    return .03+(.113+8*RISE-.03)*max(0.,min(1.,(174.481-x)/8.068))


def west_grade(z):
    return .048+(.113+8*RISE-.048)*max(0.,min(1.,(-214.35-z)/8.15))


def bank(s):
    rng=Random(3787)
    for l,r in ((158.569,CUT-.466),(CUT+.466,166.413)):
        for j in range(8):
            b=EDGE+j*GOING
            h=.109+j*RISE
            quad(s,'515334',[(l,h,b),(l,h+RISE,b+GOING),
                (r,h+RISE,b+GOING),(r,h,b)],both=True)
        for x in (l,r):
            quad(s,'4c4d30',[(x,.008,EDGE),(x,.109,EDGE),(x,.109+8*RISE,EDGE+8*GOING),
                             (x,.008,EDGE+8*GOING)],both=True)
        colours=('67663c','474f2b','5e5b39','3e5034','736c37','556036')
        for i in range(int(242*(r-l))):
            x=rng.uniform(l+.014,r-.014)
            v=rng.uniform(.012,8*GOING)
            z=EDGE+v
            y=.108+v*RISE/GOING
            h=.045+.039*sin(1.63*x+z)+.013*cos(z*6.4)
            for j in range(4):
                t=1.57*j+rng.random()
                s.leaf(rng.choice(colours),(x,y,z),t,rng.uniform(.045,.133),h+.022,.019,.011)
        for j in range(round((r-l)*12)):
            x=l+.03+j*.0833
            for k in range(12):
                s.leaf(rng.choice(colours),(x,.112,EDGE+.082),.524*k,
                       rng.uniform(.09,.264),.062+.05*rng.random(),.013,.057)
    for k in range(6):
        x=164.08+.324*k
        z=-225.117
        s.blob('425338',(x,.821,z),(.315,.306,.352),8,5)
        for j in range(14):
            leaf_plate(s,x,z,.965+.096*sin(j*1.77),j*2.397,1.26,
                       rng.choice(('536536','6c8048','5d7039','465829')))


def stones(s):
    # Small square steps lie between the two outer supports, not in
    # front of a column. Both margins rise with the stone nosings.
    for i in range(8):
        h=.113+(i+1)*RISE
        z=EDGE+(i+.5)*GOING
        box(s,'c6c3b6',CUT,h*.5,z,.895,h,GOING-.013)
        box(s,'d1cec3',CUT,h-.015,z-GOING*.5,.901,.027,.032)
    box(s,'928e82',162.495,.312,-223.784,7.834,.621,2.613)
    box(s,'aea99c',162.495,.639,-223.776,7.836,.052,2.676)
    # The landing dies back into the covered walk. Its plane is
    # interpolated identically by heights() and the visual stone apron.
    for j in range(8):
        l=166.413+j*1.0085
        r=l+1.0085
        quad(s,'a5a196',[(l,landing(l),-222.438),(r,landing(r),-222.438),
             (r,landing(r),-225.114),(l,landing(l),-225.114)],both=True)
        quad(s,'808279',[(l,.003,-225.114),(r,.003,-225.114),
             (r,landing(r),-225.114),(l,landing(l),-225.114)],both=True)
    # 3795. The dark service wall begins *behind* the outer pier,
    # leaving a through passage back towards the court.
    for i in range(5):
        u=162.182+i*.946
        box(s,'383a3b',u,2.393,-222.433,.939,3.471,.134)
        for j in range(1,6):box(s,'2e3030',u,.663+.582*j,-222.504,.945,.017,.025)
    for x in (162.555,164.066,165.577):
        box(s,'d3d2cb',x,1.765,-222.528,1.071,2.21,.077)
        box(s,'878784',x,1.763,-222.569,.017,2.212,.018)
        for q in (-1,1):box(s,'6b6b67',x+.081*q,1.602,-222.602,.027,.128,.071)


def west_return(s):
    # 3789/3790/3800. Follow the slatted ceiling all the way round
    # to the flat termination above the entrance.
    from survey_parts52 import joints
    from colleges69 import roof
    x0,x1=158.578,161.716
    z0,z1=-222.438,-214.351
    roof(s,x0,x1,z0,z1)
    box(s,'c9c8bd',158.75,4.404,-218.446,.423,.57,8.312)
    for j in range(10):
        box(s,'9c9b90',158.532,4.387,-222.496+j*.829,.017,.566,.012)
    a=Plane(s,x1,(z0+z1)*.5,-1,0)
    joints(a,0,.014,.006,z1-z0,4.133,.162,'404142',7,8)
    for j in range(12):
        l=z0+(z1-z0)*j/12
        r=z0+(z1-z0)*(j+1)/12
        h,k=west_grade(l),west_grade(r)
        quad(s,'9c9a90',[(x0,h,l),(x0,k,r),(x1,k,r),(x1,h,l)],both=True)
        quad(s,'7b796e',[(x0,.009,l),(x0,.009,r),(x0,k,r),(x0,h,l)],both=True)
        box(s,'7d7b74',(x0+x1)/2,h,l,x1-x0,.004,.012)
    for z in (-219.682,-214.942):
        y=west_grade(z)
        for c,r,b,f in [('99978b',.322,y-.037,y+.143),('60615e',.321,y+.143,y+.168),
                        ('b0b0aa',.308,y+.168,4.032),('666961',.335,3.988,4.079)]:
            s.disk(c,159.295,(b+f)*.5,z,r,f-b,n=24)


def install(S,put,flat):
    register_trims(flat)
    # 3789–91. The left edge of the opening is an unobstructed slope.
    # The old row put an evergreen directly over the west landing.
    for k in ('canopy0','fwLime','fw50Wash','fwFineTree'):
        flat[k][:]=[p for p in flat[k] if not(153.31<p[0]<153.49 and -226.61<p[2]<-226.39)]
    # Do not substitute the footprint of the opposite red study bay.
    for x,z,q in CORNERS:
        s=S()
        corner(s,x,z,q)
        if q>0:field_frame(s)
        put('fw69Corner'+('W' if q<0 else 'E'),s,x,z,38)
    for k in ('v38Hedge','fwGrate','fwWell','fwRedApron','fwRedEntryDrain'):
        flat[k][:]=[r for r in flat[k] if not(152<r[0]<260 and -240<r[2]<-224.01)]
    for i,(l,r) in enumerate(((166.331,175.448),(175.448,183.418),(183.418,192.844),(192.844,203.272))):
        s=S()
        foliage(s,l,r,3778+i)
        put('fw69BorderD'+str(i),s,(l+r)*.5,-227,51)
    s=S()
    bank(s)
    from detail79 import foothold
    foothold(s)
    put('fw69BankD',s,CUT,-225,51)
    s=S()
    stones(s)
    west_return(s)
    put('fw69CutD',s,CUT,-225,28)
    s=S()
    hedge(s,(234.587,-226.698),(256.937,-226.698),1.894,.498,3764,OCHRE)
    put('fw69CourtD',s,246,-226,51)
    s=S()
    a=Plane(s,221.792,0,0,1)
    paving(a,0,-226.284,24.908,3.231,.041,1.089,1.626,c='aba9a2')
    # Leave the end bays open and connect the entrance step to the brick footway.
    # The tread and brick landing in stairwell69 already cover the gap.
    # Do not leave a larger buried pad underneath their side planting.
    put('fw69ParkD',s,221.792,-226,28)
    import stairwell69
    stairwell69.planting(S,put,flat)
    stairwell69.west_planting(S,put,flat)
    for i,x in enumerate((236.391,242.232,248.024,254.687)):
        add_tree(flat,0,x,-227.137,(.862,.978,.935,.883)[i],.47+i*2.09,'fwLime')
    for i,(x,k) in enumerate(((168.45,5),(174.332,0),(180.39,4),(186.98,5),
                              (192.62,0),(198.927,5),(202.697,0),(208.437,0))):
        add_tree(flat,k,x,-227.079,.626 if k==5 else .879,i*1.86,
                 None if k==5 else 'fwLime' if k==4 or x>202 else 'fw50Wash')
    # 3754–57. The taller, nearly continuous crowns behind the hedge
    # are still green in late autumn. Preserve the gaps in the lower row.
    for p in list(flat['canopy4']):
        if 150<p[0]<269 and -248<p[2]<-240 and int(p[0])%4!=1:
            flat['canopy4'].remove(p)
            flat['canopy0'].append(p)

# Keep the two original corner cases behind the north red return.
# For the six visible columns, rectify the face between the step and
# the red post in F1304, 1344 and 1410. The pitches differ from those
# of the rooms around the corner. Preserve every original opening.
EAST_CASES=((-222.831,-223.396,.773),(-219.290,-221.204,.779),
            (-215.749,-217.409,.707),(-212.208,-213.826,.737),
            (-208.667,-210.325,.804),(-205.126,-206.601,1.087),
            (-201.585,-202.973,1.087),(-198.044,-199.301,1.087))
FIELD_LEVELS=tuple((6.642+j*4.687,6.817+j*4.061,1.) for j in range(4))
NORTH_CASES=((235.305,235.305,1.),(238.654,238.962,.964),(242.003,242.838,.67),
             (245.353,246.431,.756),(248.702,248.919,.718))


def register_cases(doc,raw,offset,extra):
    import numpy as np
    from colleges69 import stream,source_reader
    read=source_reader(doc,raw,offset)
    def controls(cases,radius,low,high):
        source=[low]
        target=[low]
        for old,new,factor in cases:
            source.extend((old-radius,old+radius))
            target.extend((new-factor*radius,new+factor*radius))
        source.append(high)
        target.append(high)
        assert min(np.diff(source))>0 and min(np.diff(target))>0
        return source,target
    east=controls(EAST_CASES,1.25,-224.585,-196.761)
    levels=controls(FIELD_LEVELS,1.563,4.304,23.048)
    north=controls(NORTH_CASES,1.175,233.642,250.355)
    removed={'D':0,'H':0}
    for node in doc['nodes']:
        name=node.get('name','')
        # The low ends have a separate roof and solid cladding up
        # to the real step. Recede the high shell with its roof screen,
        # including the ridge seams. Original window streams are trimmed
        # below using their unscaled, unclipped centres.
        roof=(name.startswith('Screened roof plant ') and name.endswith('.003'))
        whole=roof or name in ('Residential floors.003','15D | roof plant louver slats',
                               'FD2 | 15D | Folded rooftop laps')
        if not whole and not name.startswith(('15D | ','15H | ')):continue
        tag=name[2]
        case=name[6:] in ('projecting limestone window cases','satin frames and glazing')
        if not whole and not case and name!='15D | articulated limestone panels':continue
        scale=np.array(node.get('scale',[1.]*3))
        shift=np.array(node.get('translation',[0.]*3))
        for p in doc['meshes'][node['mesh']]['primitives']:
            attr=p['attributes']
            world=read(attr['POSITION'])*scale+shift
            x,y,z=world.T
            left=(x>250.38)&(z>=east[0][0])&(z<=east[0][-1])
            right=(z< -224.534)&(x>=north[0][0])&(x<=north[0][-1])
            if tag=='D' and (left.any() or right.any()):
                z[left]=np.interp(z[left],*east)
                if not whole:
                    y[left]=np.interp(y[left],*levels)
                    if case:
                        # Extend the returns of the three wider lights.
                        lip=left&(z>-208.19)&(x>250.601)
                        x[lip]+=.217
                x[right]=np.interp(x[right],*north)
            if whole or not case:
                from dwing69 import step_roof
                step_roof(x,z,roof or name.endswith('roof plant louver slats'))
            positions=(world-shift)/scale
            # The two entrance cores occupy whole bays. Drop their legacy
            # casements together with each sill, liner, head and satin trim.
            # Preserve all four vertices of every surviving vision lite.
            if case:
                cut=core_mask(x,z,tag)
                faces=read(p['indices']).reshape(-1,3)
                gone=cut[faces]
                assert np.all(gone.all(1)==gone.any(1)),name
                if gone.any():
                    kept,local=np.unique(faces[~gone.any(1)],return_inverse=True)
                    removed[tag]+=int(gone.all(1).sum())
                    for k,idx in attr.items():
                        if k!='POSITION':attr[k]=stream(doc,extra,read(idx)[kept])
                    p['indices']=stream(doc,extra,local,True)
                    positions=positions[kept]
            attr['POSITION']=stream(doc,extra,positions)

    assert removed=={'D':640+15*4*40,'H':480},removed


def core_mask(x,z,tag):
    if tag=='H':return (x>85.951)&(x<96.991)&(z< -214.38)&(z> -215.)
    entrance=(x>194.102)&(x<208.21)&(z< -224.377)&(z> -225.05)
    end=(((x>159.49)&(x<170.36)&(z>-203.581))|
         ((x>237.486)&(x<249.638)&(z>-196.142)))&(z<-188.31)
    slit=(x>186.835)&(x<190.33)&(z>-209.265)&(z<-208.836)
    return entrance|end|slit


def register_trims(flat):
    for name,rows in flat.items():
        if name.startswith('fwFineReveal'):
            rows[:]=[r for r in rows if not any(core_mask(r[0],r[2],tag) for tag in 'DH')]
    source=flat['fwFineReveal8x11']
    for row in source[:]:
        x,y,z,size,angle=row
        east=abs(x-250.437)<.019
        if not east and abs(z+224.663)>.019:continue
        for old,new,scale in EAST_CASES if east else NORTH_CASES:
            if abs((z if east else x)-old)>.031:continue
            source.remove(row)
            # The first two original reveals sit entirely behind the
            # continuous red corner, on both faces.
            if not (new< -219.62 if east else new>245.12):
                if east:
                    level=min(FIELD_LEVELS,key=lambda t:abs(t[0]-y))
                    assert abs(y-level[0])<.021
                    item=[x,round(y+level[1]-level[0],4),new,size,angle]
                else:item=[new,y,z,size,angle]
                flat['fwFineReveal'+str(round((8.434 if east else 7.89)*scale))+'x11'].append(item)
            break
