"""Photo-led vegetation zoning for V38.

The source survey was made in December. Species groups are inferred from crown
habit, bark, planting geometry and evergreen/deciduous state. Exact cultivars
are not claimed where a photograph does not show diagnostic leaves or fruit.
"""
from math import cos, sin, pi, hypot
import random


TAU = 2*pi


def hedge(S, low=False):
    """Clipped evergreen hedge with a broken, maintained top line."""
    s=S()
    # A single hedge has a continuous wall of small leaves. Keep the same
    # silhouette and hue at both levels rather than striped solid lobes.
    rng=random.Random(382)
    for i in range(9):
        x=(i-4)*.345
        h=.587+.023*sin(i*2.17)
        s.bough((x,h*.482,.018*cos(i)),.433,h*.552,
                '274632','436437','607d42',i*1.049,True)
    if not low:
        for j in range(255):
            x=rng.uniform(-1.56,1.56)
            t=rng.uniform(-pi*.48,pi*.48)
            a=.387*sin(t)
            h=.253+.297*cos(t)+rng.uniform(-.041,.046)
            u=rng.uniform(-.69,.69)+(pi*.5 if a>0 else -pi*.5)
            color=rng.choice(('547535','628338','486c36','809747','4b763c'))
            s.leaf(color,(x,h,a),u,.107,.063,.034,.012)
    return s


def groundcover(S, low=False):
    """Dense liriope/evergreen groundcover used below residence trees."""
    s=S()
    colors=('31543d','426947','557d4b','769255','9aa85c')
    n=20 if low else 58
    for i in range(n):
        a=i*2.399
        r=.22+1.05*((i%17)/16)**.72
        x,z=r*cos(a),.76*r*sin(a)
        w=.07+.025*(i%4)
        s.leaf(colors[i%5],(x,.02,z),a+.15*sin(i),.22+.13*(i%5)/4,.16+.09*cos(i*1.3),w,.018)
    return s


def clipped_tree(S, low=False):
    """Small round evergreen used around the pond and formal courts."""
    s=S()
    s.skin('a','675444',[(0,.16,.19,0,0),(1.16,.11,.12,0,0),(1.72,.055,.06,.02,0)],5 if low else 8)
    colors=('244a39','315d42','487448','648c4f','8ca45a')
    rings=3 if low else 6
    for j in range(rings):
        f=j/(rings-1)
        y=1.46+.9*f
        radius=1.02-.283*abs(f*2.-1.)
        for i in range(5 if low else 9):
            a=TAU*i/(5 if low else 9)+j*.47
            x,z=.55*radius*cos(a),.55*radius*sin(a)
            k=min(2,round(2*f))
            s.bough((x,y+.047*sin(4*a),z),.58*radius,.337,colors[k],colors[k+1],colors[k+2],a,True)
            if not low:
                for l in range(5):
                    u=a+l*.83-1.66
                    s.leaf(colors[k+1+l%2],(x+.416*radius*cos(u),y+.112,z+.416*radius*sin(u)),u,.213,.114*cos(u*7),.064)
    return s


def ornamental_grass(S, low=False):
    """Winter ornamental grass, including the pale plumes in the dome garden."""
    s=S()
    n=12 if low else 31
    for i in range(n):
        a=i*2.399
        r=.16+.5*(i%9)/8
        x,z=r*cos(a),r*sin(a)
        h=.62+.52*(.5+.5*sin(i*1.71))
        s.reed(('73814f','8c8f58','a29a67')[i%3],(x,0,z),(x+.11*cos(a),h,z+.11*sin(a)),.012,3)
        for j in range(1 if low else 3):
            s.leaf(('536c41','7e9149','a1a450')[j],(x,.004,z),a+j*2.4,.271+.103*sin(a),h*(.479+.124*j),.022,.009)
        if i%3==0:
            dx,dz=cos(a),sin(a)
            s.reed('cfb778',(x+.11*dx,h,z+.11*dz),(x+.17*dx,h+.2,z+.17*dz),.011,3)
            if not low:
                for j in range(7):
                    r1=.11+j*.008
                    s.leaf(('d7bf85','f1dcaa')[j%2],(x+r1*dx,h+.026*j,z+r1*dz),a+j*2.4,.063-.006*j,.089,.014)
    return s


def azalea(S, low=False):
    """Low red-green residence border based on the December frontage beds."""
    s=S()
    colors=('3f633f','597647','725341','8d493f','a94e42','c3634d')
    n=8 if low else 24
    for i in range(n):
        a=i*2.399
        x=-1.12+2.24*(i%8)/7
        z=.24*sin(a)
        h=.25+.14*(.5+.5*cos(i*1.73))
        s.bough((x,h,z),.385,h+.02,colors[0],colors[1+i%3],colors[2+i%4],a,True)
        if not low:
            for j in range(7):
                u=a+j*.898
                s.leaf(colors[(i+j)%6],(x+.223*cos(u),h+.11,z+.201*sin(u)),u,.167,.117+.062*sin(2*u),.056)
        if not low and i%4==0:
            s.spray((x,h+.19,z),('e8b58e','d98c78','f1d0a4')[i%3],.055,a)
    return s


def wetland(S, low=False):
    """Sedge and rush clump for planted pond margins, not open paving."""
    s=S()
    n=10 if low else 34
    for i in range(n):
        a=i*2.399
        r=.12+.58*(i%11)/10
        x,z=r*cos(a),.62*r*sin(a)
        h=.48+.58*(.5+.5*sin(i*1.31))
        s.reed(('476b48','5f7d4b','819055','9da064')[i%4],(x,0,z),(x+.12*cos(a),h,z+.08*sin(a)),.01,3)
        for j in range(1 if low else 3):
            s.leaf(('346243','4f8049','8e9f52')[j],(x,-.049,z),a+j*2.177,.269+.096*j,h*(.86-.125*j),.022,.017)
        if not low and i%7==0:
            u,v=x+.12*cos(a),z+.08*sin(a)
            s.reed('80623d',(u,h-.046,v),(u+.022,h+.182,v+.015),.028,6)
            s.reed('b29a5d',(u+.022,h+.181,v+.015),(u+.028,h+.249,v+.019),.006,3)
    return s


def species(x,z,scale,index):
    """Return a photo-matched crown family from site geometry, never chance."""
    # IMG_5082 shows upright, open crowns in the four raised wells.
    # Select by measured centre before applying the general waterside zone.
    from survey37 import WELLS
    if (x,z) in WELLS:return 4
    # Willow is restricted to low, waterside ground. It no longer appears on
    # dormitory streets or on the observatory axis.
    if x < -135 and -112 < z < 96:
        if x < -180 or z < 25:
            return 1
        return 0

    # Double rows observed around residences, sports roads and the dome use
    # upright deciduous crowns. Mature woodland remains evergreen/mixed.
    if -270 < x < -205 and 96 < z < 186:
        return 3
    if 32 < x < 272 and -245 < z < -43:
        # Flowering ornamentals occur only in small courtyards, not as a random
        # proportion of every row.
        if (42 < x < 88 and -105 < z < -48 and index%9==0) or (185 < x < 230 and -170 < z < -125 and index%13==0):
            return 2
        return 4 if (index+round(x*.2)+round(z*.17))%5 else 0
    if x > 205 and -255 < z < 28:
        return 4 if index%4 else 0
    if -165 < x < 42 and -180 < z < 165:
        if 12 < x < 72 and -96 < z < 18 and index%11==0:
            return 2
        if index%13==0 and scale<1.1:
            return 5
        return 4 if index%3 else 0

    # Narrow conical deciduous trees reinforce the wetter western woodland and
    # distant shelter belts without being mistaken for clipped broadleaf trees.
    if x < -285 and -190 < z < 115:
        return 6 if index%3==0 else 0

    # Campus woodland and perimeter shelter belts are primarily evergreen.
    return 0 if (index+round(x*.08)-round(z*.06))%4 else 3


def _reclassify(flat):
    trees=[]
    for key in tuple('canopy'+str(i) for i in range(7)):
        for row in flat.get(key,[]):
            trees.append(row)
        flat[key]=[]
    trees.sort(key=lambda r:(round(r[2],3),round(r[0],3),round(r[1],3)))
    counts=[0]*7
    for i,row in enumerate(trees):
        kind=species(row[0],row[2],row[3],i)
        flat['canopy'+str(kind)].append(row)
        counts[kind]+=1
    return counts


def install(S,objects,add,layout,data):
    """Install V38 meshes, zones and deterministic planting composition."""
    flat=layout['campus']
    counts=_reclassify(flat)
    objects['v38Hedge']=hedge(S)
    objects['farv38Hedge']=hedge(S,True)
    objects['v38Ground']=groundcover(S)
    objects['farv38Ground']=groundcover(S,True)
    objects['v38Clipped']=clipped_tree(S)
    objects['farv38Clipped']=clipped_tree(S,True)
    objects['v38Grass']=ornamental_grass(S)
    objects['farv38Grass']=ornamental_grass(S,True)
    objects['v40Azalea']=azalea(S)
    objects['farv40Azalea']=azalea(S,True)
    objects['v40Wetland']=wetland(S)
    objects['farv40Wetland']=wetland(S,True)

    # Residence frontage. Beds stay behind the photographed pavement edge.
    for x in range(62,239,8):
        add('v38Hedge',x,-187.1,.92,0)
    for x,z in [(218,-111),(227,-111),(236,-111),(93,-171),(105,-171),(117,-171),(129,-171)]:
        add('v38Ground',x,z,1.26,(x+z)*.03)
    for x,z,a in [(218,-107,0),(226,-107,0),(234,-107,0),(263,-121,pi*.5),(263,-111,pi*.5),(263,-101,pi*.5)]:
        add('v40Azalea',x,z,1.08,a)

    # Academic courts. Continuous low planting is broken at every entrance.
    for x,z,a in [(-62,31,pi*.5),(-62,42,pi*.5),(-62,53,pi*.5),(-18,-43,0),(-7,-43,0),(4,-43,0)]:
        add('v38Hedge',x,z,.88,a)
    for x,z in [(-30,-34),(-16,-34),(-2,-34),(-120,7),(-116,23),(-112,39)]:
        add('v38Ground',x,z,1.12,(x-z)*.07)

    # Pond-facing formal planting. These are clipped evergreen crowns, not
    # full-height shade trees or flowering scatter.
    for x,z in [(-207,-61),(-195,-61),(-183,-61),(-171,-61),(-159,-61),(-147,-61),(-132,72),(-117,72),(-102,72)]:
        add('v38Clipped',x,z,.72,(x+z)*.02)
    for x,z,a in [(-279,-92,0),(-266,-92,0),(-253,-92,0),(-240,-92,0),(-150,79,0),(-136,79,0)]:
        add('v38Hedge',x,z,.95,a)
    for x,z in [(-132,101),(-126,101),(-120,101),(-291,-79),(-284,-79),(-277,-79)]:
        add('v40Wetland',x,z,1.16,(x-z)*.03)

    # Observatory axis. Circular masses sit under the two photographed rows,
    # with winter grasses outside the clear central walk.
    for z in range(108,154,9):
        for x in (-244.1,-229.9):
            add('v38Ground',x,z,1.06,(x+z)*.04)
        if z%18==0:
            add('v38Grass',-250.2,z,1.08)
            add('v38Grass',-223.8,z,1.08)

    # Whitewash and tripod braces are restricted to rows where the December
    # survey shows them. Existing survey37 instances are retained without
    # duplication.
    lime=flat.setdefault('fwLime',[])
    occupied={(round(r[0],1),round(r[2],1)) for r in lime}
    braced=0
    for kind in ('canopy3','canopy4'):
      for row in flat[kind]:
        x,y,z,size,angle=row
        observed=(32<x<272 and -245<z<-43) or (-270<x<-205 and 96<z<186) or (-165<x<42 and -55<z<72)
        key=(round(x,1),round(z,1))
        if observed and size>.62 and key not in occupied:
            add('fwLime',x,z,min(1.18,max(.78,size*.82)),angle,y)
            occupied.add(key)
            braced+=1

    # Seasonal ground cues are sparse and tied to the matching species.
    # The clients reveal these only in autumn or spring respectively.
    for i,row in enumerate(flat['canopy3']):
        if i%4==0:add('ginkgo',row[0],row[2],min(1.18,row[3]*.68),row[4],row[1]+.012)
    for row in flat['canopy2']:
        add('petals',row[0],row[2],min(1.05,row[3]*.61),row[4],row[1]+.012)

    data['vegetation38']={
        'state':'December survey structure with season-responsive foliage',
        'speciesFamilies':[
            ['canopy0','evergreen camphor / broadleaf shelter tree'],
            ['canopy1','waterside willow'],
            ['canopy2','flowering magnolia / ornamental'],
            ['canopy3','ginkgo'],
            ['canopy4','London plane / avenue tree'],
            ['canopy5','sweet osmanthus'],
            ['canopy6','dawn redwood']
        ],
        'crownCounts':counts,
        'newBracedTrees':braced,
        'finishPass':{'azaleaBorders':6,'wetlandClumps':6,'speciesGroundCues':len(flat['canopy3'])//4+len(flat['canopy2'])},
        'evidence':[
            ['sports and residence roads','IMG_3579, IMG_3652, IMG_3735, IMG_3943'],
            ['academic courts','IMG_4954–IMG_4975'],
            ['pond and formal waterfront','IMG_5027–IMG_5103'],
            ['observatory axis','IMG_5129']
        ],
        'inference':'Cultivar-level identity and photo blind spots remain authored estimates.'
    }
