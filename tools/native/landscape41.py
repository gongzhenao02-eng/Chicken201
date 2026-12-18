"""Visual planting and small-scale construction calibrated to the December survey.
The setting outside the surveyed plinth is scenic and never added to the walk grid.
"""
from math import atan2, cos, sin, pi, hypot
import random
import numpy as np
from fieldwork import ROOT, box, quad, tone, tile

TAU=2*pi


def blades(s,rng,x,y,z,n,k):
    # Short arching strap leaves with individual curvature and shaded roots.
    colors=['496b3a','799443','6d8641','5f813d','92a650','a7ac68']
    for j in range(n):
        a=TAU*rng.random()
        u,v=cos(a),sin(a)
        l=k*rng.uniform(.107,.238)
        h=k*rng.uniform(.095,.274)
        w=k*rng.uniform(.012,.025)
        c=tone(rng.choice(colors),1.)
        def pt(t,b,d):
            return (x+t*l*u-v*w*d,y+b*h,z+t*l*v+u*w*d)
        tip=rng.uniform(.46,1.12)
        pts=[pt(.0,0,0),pt(.29,.81,-1),pt(.27,.86,.84),pt(.63,1.,-.63),pt(.62,1.,.69),pt(1.,tip,0)]
        faces=[(0,2,1),(1,2,3),(3,2,4),(3,4,5)]
        s.facet(pts,[c*g for g in (.27,.54,.7,.89,1.18,1.034)],faces+[(i,k,j)for i,j,k in faces])


def bed(S,low=False,marigolds=False):
    # The recessed beds on the bridge have two slightly different lengths.
    s=S()
    rng=random.Random(743 if marigolds else 742)
    for i in range(4):
        for j in range(4):
            x=(i-1.5)*.37+rng.uniform(-.04,.04)
            z=(j-1.5)*.364+rng.uniform(-.042,.042)
            h=(.091 if marigolds else .132)+rng.random()*.053
            s.bough((x,.19*h,z),.241,h,'2c472d','456c37','688644',i+j*1.72,True)
            if low:continue
            blades(s,rng,x,.034,z,8,1.01 if marigolds else 1.24)
            for t in range(5):
                a=rng.random()*TAU
                s.leaf(rng.choice(('5e8548','7c963f','a8b768')),(x,.41*h,z),a,.176,h*.83,.038,.019)
            if not marigolds and (i+j*3)%4!=1:
                a=rng.random()*TAU
                ax,az=x+.084*cos(a),z+.084*sin(a)
                s.reed('738346',(x,.117,z),(ax,h+.18,az),.007,4)
                for p in range(3):
                    s.spray((ax,h+.109+p*.042,az),('e9caad','f5ede2','fffcde')[p],.044-.004*p,a)
    return s


def cloud(s):
    # IMG_3972. Elliptical caps rise directly out of the lawn. Store analytic
    # unit normals in the shared colour stream for smooth porcelain highlights.
    domes=[(-2.72,.42,.58,.34),(-2.02,-.51,.96,.63),(-1.05,.55,1.11,.73),
           (-.217,-.24,1.42,1.15),(.81,.28,1.03,.74),(1.91,-.16,1.05,.67),
           (2.7,.5,.562,.324),(-2.26,1.31,.61,.31),(.72,1.34,.67,.39),
           (1.98,1.33,.44,.233),(3.12,-.5,.416,.23),(-3.68,-.71,.392,.26)]
    for x,z,r,h in domes:
        pts,colors,faces=[],[],[]
        n=38
        for i in range(14):
            a=(pi/2)*(i/13)
            for j in range(n):
                b=TAU*j/n
                u,v,w=cos(a)*cos(b),sin(a),cos(a)*sin(b)
                pts.append((x+r*u,h*v-.022,z+.87*r*w))
                normal=np.asarray([u/r,v/h,w/(.87*r)])
                colors.append(.5+.5*normal/np.linalg.norm(normal))
                if i<13:
                    a0=i*n+j
                    b0=i*n+(j+1)%n
                    faces.append((a0,a0+n,b0))
                    if i<12:faces.append((b0,a0+n,b0+n))
        s.facet(pts,colors,faces)


def lawn_sign(S):
    s=S()
    box(s,'938f83',0,.034,0,.313,.068,.232)
    s.reed('8b9594',(0,.048,0),(0,.603,0),.017,9)
    box(s,'b1b7b7',0,.647,0,.343,.285,.019)
    for sign in (-1,1):
        box(s,'263b48',0,.647,.012*sign,.315,.26,.004)
        for i in range(3):
            box(s,'bcc3bc',0,.59-i*.019,.016*sign,.181-i*.026,.006,.002)
        for u in (-1,1):
            s.reed('e0ded4',(0,.741,.018*sign),(.057*u,.651,.018*sign),.006,4)
        box(s,'e0ded4',0,.651,.018*sign,.113,.009,.002)
    return s


def secondary_entry(S):
    # On the back of the two narrow residential courts the opposing glass
    # bays are less than a path width apart. Hang the shelter from the wall.
    s=S()
    box(s,'732327',0,3.396,-.902,5.89,.138,1.389)
    box(s,'a92f27',0,3.493,-.194,5.98,.221,.126)
    for i in range(-3,4):
        box(s,'4e5555',i*.931,3.31,-.887,.051,.066,1.34)
        if i%2==0:s.disk('e5d5b9',i*.931,3.26,-.36,.064,.028,n=10)
    for sign in (-1,1):
        s.reed('667279',(2.55*sign,3.594,-.206),(2.55*sign,4.48,-1.74),.028,6)
    return s


def tufts(S):
    s=S()
    rng=random.Random(428)
    for i in range(28):
        x=rng.uniform(-.121,.123)
        z=rng.uniform(-.69,.69)
        blades(s,rng,x,.004,z,4,rng.uniform(.122,.355))
    return s


def city(S):
    s=S()
    # A recessed lift core and two narrow roof parapets break the skyline.
    box(s,'a9b2b2',0,11.,0,12.,22.,9.5)
    box(s,'7b8e98',2.3,11.2,0,1.41,22.4,9.86)
    box(s,'b1b6b5',0,22.13,0,12.4,.43,9.9)
    box(s,'929fa6',1.51,22.74,-.22,5.42,1.07,6.31)
    return s


def shelter(S,variant,low=False):
    # Perimeter trees are a separate low-cost silhouette group, exempt from
    # campus tree counts, route collision checks and tree-trunk shadows.
    s=S()
    rng=random.Random(441+variant)
    import waterside
    s.tree_family=0
    for i in range(5):
        x=(i-2)*2.46
        z=rng.uniform(-1.3,1.31)
        k=rng.uniform(.67,1.18)
        s.reed('5f5549',(x,-.68,z),(x+.14,k*4.7,z),.16*k,5)
        for j in range(7):
            a=TAU*j/6
            r=(1.28 if j!=6 else .0)*k
            y=k*(4.21+.62*sin(i+j*2.6)+(1.55 if j==6 else 0.))
            cx,cz=x+r*cos(a),z+r*sin(a)
            palette=['284336','355440','446443','557c4d','769155','82955b']
            if low:
                waterside.outline(s,cx,y,cz,1.55*k,1.39*k,a,palette,2,0,i*7+j,True)
            else:
                s.bough((cx,y,cz),1.12*k,1.061*k,palette[0],palette[2],palette[4],a,True)
                waterside.fronds(s,cx,y,cz,1.76*k,1.41*k,a,palette,2,True,0,i*7+j,True)
        for k in range(4):
            h=rng.uniform(.79,1.64)
            if not low or k%2==1:
                s.bough((x+.72*k-1.06,h*.44,z-.61*cos(i+k)),1.56,h,'193128','34563f','628347',i+k,True)
    return s


def margin(S):
    s=S()
    # The direction of each segment follows the clockwise campus footprint.
    quad(s,'55774e',[(-6.1,-.046,-22.),(-6.1,-.046,.79),(6.1,-.046,.79),(6.1,-.046,-22.)],1.,True)
    return s


def install(S,objects,add,layout,data):
    rng=random.Random(4107)
    flat=layout['campus']
    def prop(key,model,channel):
        objects[key]=model
        data['relief36'][key]=channel
    for label,short in [('v41Bed',False),('v41Skirt',True)]:
        objects[label]=bed(S,False,short)
        objects['far'+label]=bed(S,True,short)
    # Keep the 2.54 m clear span between the fluted planters and over the bridge.
    flat['fwBorder2'][:]=[row for row in flat['fwBorder2']
                           if not (abs(row[2]+58.)<.01 and abs(row[0]+211.4)<3.2)]
    for x in (-214.,-208.85):
        for i,z in enumerate((-45.10,-49.60,-54.90,-60.50)):
            add('v41Bed' if i in (1,3) else 'v41Skirt',x,z,1.,pi*(i%2),.367)
    for x,y,z,k,turn in flat['fwFluted']:
        for j in range(8):
            angle=j*pi*.25
            add('v41Skirt',x+1.075*cos(angle),z+1.075*sin(angle),.42,angle,.677)
    objects['v41GrassEdge']=tufts(S)
    # Short blades break the straight stone-to-lawn join only at close range.
    edge_rng=random.Random(771)
    for sign in (-1,1):
        for x,z0,z1,width in [(-237,113,154,1.58),(148,-224,-215,1.91)]:
            for z in range(z0,z1):
                if edge_rng.random()<.24:continue
                add('v41GrassEdge',x+sign*(width+.152),z+edge_rng.uniform(-.16,.16),
                    edge_rng.uniform(.62,1.),edge_rng.uniform(-.055,.055))
        for z in [118.4,122.7,127.3,132.8,141.4,146.2,151.7]:
            add('ginkgo',-237+sign*1.509,z,.48+edge_rng.random()*.161,edge_rng.random()*TAU,.036)
    # Long clipped borders sit behind the surveyed double row. Keep openings
    # at the cross paths. A low planted edge frames the residential crossing.
    for sign in (-1,1):
        for start,limit in ((115.1,121.7),(124.7,137.5),(140.2,152.8)):
            z=start
            while z<limit:
                add('v38Hedge',-237+sign*5.47,z,rng.uniform(.786,.872),pi*.5)
                z+=2.56
        for z in (-216.,-218.41,-220.82,-223.23):
            add('v38Ground',148+sign*3.41,z,.984,pi*.5)
        for i in range(6):
            add('fwBorder1' if i%3==0 else 'fwBorder0',148+sign*2.91,-214.63-1.673*i,.809,pi*.5)
        for i in range(8):
            add('v38Hedge',148+sign*(3.44+2.65*i),-239.15,.863,0.)
    add('fwWhiteLamp',143.87,-227.12)
    add('fwWhiteLamp',154.3,-238.6)
    prop('fwNote',lawn_sign(S),24)
    add('fwNote',32.871,-83.49,1.,2.76)
    # The white cloud group has a narrow pavement and bench on its north side.
    from survey37 import paving37
    prop('fwCloudWalk',paving37(S,2.2,False),23)
    for i in range(4):add('fwCloudWalk',23.74+3*i,-85.22,1.,0.,.003)
    for row in flat['fwSeatEdge']:
        if abs(row[0]-28.)<.05 and abs(row[2]+85.2)<.05:row[1]=.034
    # Work under the operable thresholds and door pads. Align the same paving
    # across opposite portals, keeping the original automatic doors untouched.
    forecourt=S()
    tile(forecourt,'c4c0b3',0,.013,2.23,10.2,8.06)
    prop('fwRedApron',forecourt,39)
    portals=flat['fwRedEntry'][:]
    prop('fwRedEntryCanopy',secondary_entry(S),38)
    flat['fwRedEntry']=[]
    for i,(x,y,z,k,turn) in enumerate(portals):
        opposite=any(abs(a-x)<6.1 and abs(b-z)<5. and t<.1 for a,_,b,_,t in portals)
        add('fwRedEntryCanopy' if turn>3. and opposite else 'fwRedEntry',x,z,k,turn)
        add('fwRedApron',x,z,k,turn,.001*(i%4))
    # Extend scenery past the physical plinth using the surveyed outline.
    # No invented off-campus destination or extra walkable area is introduced.
    prop('fwMargin',margin(S),35)
    prop('fwSkyline',city(S),34)
    for i in range(2):
        objects['v41Screen'+str(i)]=shelter(S,i)
        objects['farv41Screen'+str(i)]=shelter(S,i,True)
    border=next(line.split('\t')[3] for line in (ROOT/'data/campus-model/plans.tsv').read_text().splitlines()
                if line.startswith('G\t') and line.split('\t')[2]=='boundary')
    points=[(float(x),-float(y)) for x,y in [p.split(',') for p in border.split()]]
    for (x,z),(a,b) in zip(points,points[1:]+points[:1]):
        length=hypot(a-x,b-z)
        nx,nz=(a-x)/length,(b-z)/length
        turn=atan2(-nz,nx)
        count=max(1,round(length/12.))
        for j in range(count):
            u=x+(a-x)*(j+.5)/count
            v=z+(b-z)*(j+.5)/count
            add('fwMargin',u,v,length/(count*12.),turn)
            for distance in (3.6,11.74):
                shift=rng.uniform(-1.37,1.37)
                add('v41Screen'+str(rng.randrange(2)),u+nz*distance+nx*shift,
                    v-nx*distance+nz*shift,rng.uniform(.894,1.41),turn+rng.uniform(-.134,.134))
            if (v< -124 or u>370) and rng.random()<.46:
                distance=rng.uniform(41,79)
                add('fwSkyline',u+nz*distance,v-nx*distance,rng.uniform(.621,1.533),turn)
    # The plinth ends at the gate, while the south approach and spawn are
    # outside it. Leave space for the incoming camera and both road shoulders.
    entries=[(p['east'],-p['north']) for p in [*data['gates'],data['spawn']]]
    for i in range(2):
        belt=flat['v41Screen'+str(i)]
        belt[:]=[row for row in belt
                 if all(hypot(row[0]-x,row[2]-z)>31.+6.*row[3] for x,z in entries)]
