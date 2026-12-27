"""East and service roofs. Dec 25 DJI flights reviewed 2026-12-27.

Distances in campus metres, x east, z south. Keep existing ground planes,
entrances, the bridge and roof datums. Survey coordinates constrain the
profiles. Exact ducts, subdivisions, gauges and colours are inferred.
"""
from math import ceil, cos, hypot, pi, sin

PALE='d4d1c9'
CAP='dfddd6'
WALL='979b9c'
DARK='4f575c'
DUCT='aaaead'
TRIM='7a8284'


def reshape(doc,binary):
    """Retain authored plinths and fold the old flat lids down onto them.

    Work in the same coordinate system as envelope.register, *after*
    employee_courts.roof_datums and the SC east-wing height correction.
    Preserve the surface IDs, material channels, UVs and all door meshes.
    """
    import numpy as np
    nodes=doc['nodes']
    def parts(i):
        return doc['meshes'][nodes[i]['mesh']]['primitives']
    def base(i,y,k):
        n=nodes[i]
        assert 'rotation' not in n
        n['translation'][1]=y+k*(n['translation'][1]-y)
        n['scale'][1]*=k
    for i,y in ((218,25.55),(219,16.012),(489,18.85),(490,23.45),(491,23.45)):
        assert nodes[i]['name'].startswith('Roof enclosure ')
        base(i,y,.063)
        # Exposed maintenance deck in the open enclosure.
        parts(i)[1]['material']=121
    assert nodes[528]['name']=='FD2 | 13 | Folded rooftop laps'
    for part in parts(528):
        a=doc['accessors'][part['attributes']['POSITION']]
        v=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and v.get('byteStride',12)==12
        p=np.frombuffer(binary,'<f4',3*a['count'],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
        n=nodes[528]
        b=n['translation'][1]
        k=n['scale'][1]
        y=p[:,1]*k+b
        floor=np.where(y<22.,18.85,23.45)
        p[:,1]=(floor+.063*(y-floor)-b)/k
        a.update(min=p.min(0).tolist(),max=p.max(0).tolist())
    # Thick charcoal screens with white copings define separate open wells
    # on all six staff wings. Keep the stepped old footprints at their feet.
    for i in range(16,130):
        name=nodes[i]['name']
        if name.startswith('Setback rooftop') or any(t in name for t in (
            'Utility base','Utility module','Service louver',
            'Service edge coping','Folded rooftop laps')):
            base(i,15.202 if i>=110 else 17.6,.119)
    # The second service centre has an open, louvred equipment garden
    # surrounding a smaller closed hut. Its raised north hall is independent.
    assert nodes[810]['name']=='Roof enclosure 758-251'
    base(810,4.50,.124)
    for i in (812,813,814,815,817,818):
        for part in parts(i):
            a=doc['accessors'][part['attributes']['POSITION']]
            v=doc['bufferViews'][a['bufferView']]
            assert a['componentType']==5126 and v.get('byteStride',12)==12
            p=np.frombuffer(binary,'<f4',3*a['count'],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
            n=nodes[i]
            x,y,z=(p*n['scale']+n['translation']).T
            selected=(x>-6.62)&(x<18.73)&(z<-175.90)&(z>-186.48)&(y>4.5)
            p[selected,1]+=(.124-1.)*(y[selected]-4.5)/n['scale'][1]
            a.update(min=p.min(0).tolist(),max=p.max(0).tolist())


def rim(f,a,b,c,d,y,h,col=WALL,cap=CAP,t=.21):
    """Outside coordinates. Keep the four corners flush."""
    for s in (-1,1):
        x=(a+b+s*(b-a-t))/2
        z=(c+d+s*(d-c-t))/2
        f.box((a+b)/2,y,z,b-a,h,t,col,cap)
        f.box(x,y,(c+d)/2,t,h,d-c-2*t,col,cap)


def joints(f,a,b,c,d,y,n,m,colour='818589',thick=.115):
    for i in range(1,n):
        f.rect(a+(b-a)*i/n,(c+d)/2,thick,d-c,y,colour,'M')
    for i in range(1,m):
        f.rect((a+b)/2,c+(d-c)*i/m,b-a,thick,y+.009,colour,'M')


def enclosure(f,a,b,c,d,y,h=2.91,side='999c9c'):
    rim(f,a,b,c,d,y,h,side,CAP,.30)
    # The inside has darker louvres bounded by uprights.
    for x in (a+.316,b-.316):
        f.box(x,y+.35,(c+d)/2,.056,h-.66,d-c-.69,TRIM,PALE,layer='M')
        count=max(2,round((d-c)/2.7))
        for k in range(1,count):
            f.box(x,y+.18,c+k*(d-c)/count,.13,h-.22,.13,PALE,layer='M')
    for z in (c+.316,d-.316):
        f.box((a+b)/2,y+.35,z,b-a-.70,h-.66,.058,TRIM,PALE,layer='M')
        count=max(2,round((b-a)/2.8))
        for k in range(1,count):
            f.box(a+k*(b-a)/count,y+.18,z,.13,h-.22,.13,PALE,layer='M')


def equipment(f,y,rows):
    for i,(x,z,w,d,h) in enumerate(rows):
        f.box(x,y,z,w,h,d,'a7abaa' if i%3 else '929897',CAP if i%2 else PALE)
        if min(w,d)>4.7:
            rim(f,x-w/2,x+w/2,z-d/2,z+d/2,y+h,.18,'aaadab',CAP,.165)
        else:
            f.box(x,y+.22,z+d*.5,w*.77,h*.48,.08,'5d666a',TRIM,layer='M')


def run(f,y,path,w=.93,depth=.62,col=DUCT):
    """Rectangular services with elbows and raised standing joints."""
    for (x,z),(u,v) in zip(path,path[1:]):
        a=f.sub(x,z,turn=0 if z==v else pi/2)
        length=(u-x) if z==v else v-z
        assert (z==v or x==u) and abs(length)>.24
        a.box(length/2,y,0,abs(length)+w,depth,w,col,'cbc9c2',True)
        if abs(length)>3.:
            a.box(length*.5,y-.01,0,.09,depth+.045,w+.055,TRIM,layer='M')


def bank(f,x,z,w,d,y,n,m,tilt=.16,colour='485462',bars=0):
    """Tilted collector cassettes, separate supports and open gaps."""
    from mesh83 import face
    for j in range(m):
        l=z+j*d
        t=l+d-.16
        top=y+tilt
        f.box(x+n*w/2,y-.27,l+.15,n*w-.16,.235+tilt,.14,TRIM,WALL,layer='M')
        f.box(x+n*w/2,y-.28,t-.09,n*w-.16,.24,.13,TRIM,WALL,layer='M')
        for i in range(n):
            a=x+i*w
            b=a+w-.13
            face([f.p(a,top,l),f.p(a,y,t),f.p(b,y,t),f.p(b,top,l)],colour,'L')
            face([f.p(a,top,l),f.p(b,top,l),f.p(b,top-.105,l),f.p(a,top-.105,l)],DARK,'M')
            face([f.p(a,y,t),f.p(b,y,t),f.p(b,y-.109,t),f.p(a,y-.109,t)],TRIM,'M')
            if bars:
                for k in range(1,bars+1):
                    s=a+(b-a)*k/(bars+1)
                    face([f.p(s,top+.018,l),f.p(s,y+.018,t),f.p(s+.053,y+.018,t),f.p(s+.053,top+.018,l)],'80878b','M')


def sports(f):
    # CCT&SC 16–25 s. The high wing has two full banks at the west end,
    # then only the row along the track. The lower east deck has no bank.
    y=25.55
    joints(f,230.2,322.7,-46.45,-10.87,y+.03,29,11)
    rim(f,229.91,322.95,-46.82,-10.50,y+.047,.38,PALE,CAP,.66)
    bank(f,231.51,-45.1,2.324,6.56,y+.48,6,5,.44,'434e5a',2)
    bank(f,245.59,-45.1,2.341,6.56,y+.48,32,1,.44,'434e5a',2)
    enclosure(f,246.69,319.28,-33.66,-14.20,y+.11,3.07)
    equipment(f,y+.13,[(249.6,-28.8,3.6,5.5,2.05),(250,-19.7,3,2.56,1.8),
        (261.2,-20.4,10.4,4.5,2.61),(271.1,-28.9,5.6,5,1.65),
        (281.5,-22.8,5.14,6.8,2.47),(295.8,-28.1,10.6,6.1,2.29),
        (310.3,-30.55,5.1,2.46,2.53),(314.2,-20.9,5.4,5.46,2.42)])
    for path in [[(249,-17),(256,-17),(256,-23),(264,-23)],
                 [(252,-31),(252,-26),(268,-26),(268,-22),(274,-22)],
                 [(272,-18),(279,-18),(279,-28),(284,-28)],
                 [(291,-28),(288,-28),(288,-20),(302,-20),(302,-26),(305,-26)],
                 [(305,-30),(305,-23),(309,-23),(309,-18),(314,-18)],
                 [(317,-29),(313,-29),(313,-26),(309,-26)]]:
        run(f,26.57,path,1.37,.88)
    for z in (-32.45,-31.97,-16.1,-15.62):
        f.box(282.7,25.92,z,66.4,.26,.25,TRIM,PALE,layer='M')
    # CCT&SC 24 s and reverse 38.59 s. Lower wing ends in a light grid
    # right up to the eastern coping; it does not continue the high rim.
    y=16.012
    f.box(352.10,y-.02,-28.10,58.24,.094,36.04,'aaa9a1','c6c5be')
    joints(f,323.12,381.37,-46.09,-10.17,y+.106,18,11,'73797e',.16)
    rim(f,323.03,381.51,-46.2,-10.03,y+.062,.48,WALL,CAP,.53)
    enclosure(f,326.65,360.84,-33.14,-14.73,y+.115,2.89)
    equipment(f,16.15,[(330,-19.1,3.4,6.9,2.17),(338,-27.3,6.4,7.3,2.28),
      (343,-25.2,2.65,11.3,2.4),(352,-24.7,4.06,3.5,1.93),(357.46,-24.74,4.3,8.72,2.25),
      (335.1,-40.77,7.98,7.03,.68)])
    run(f,17.08,[(334,-40),(344,-40),(344,-34),(349,-34),(349,-25)],1.38,.82)
    run(f,17.41,[(349,-30),(349,-18),(353,-18),(353,-22)],1.04,.7)
    run(f,17.78,[(334,-29),(328,-29),(328,-25),(337,-25),(337,-20)],1.1,.6)
    for j in range(3):
        run(f,16.57,[(329,-17.5-j*.45),(346,-17.5-j*.45),(346,-23.8)],.28,.23,TRIM)


def community(f):
    # CCT&SC 0–14 s. Two west-end ducts turn into three overhead runs
    # and step back to clear the sloped street side of the dining block.
    y=18.85
    rim(f,41.77,56.18,-32.84,-10.93,y+.021,1.32,WALL,CAP,.29)
    enclosure(f,55.75,116.25,-31.56,-16.83,18.95,2.74)
    joints(f,56.5,118.5,-16.72,-13.26,18.887,22,1)
    joints(f,42.2,54.5,-32.6,-11.21,18.894,4,7)
    equipment(f,18.995,[(46.7,-25.78,4.3,8.05,1.94),(50,-19.36,2.55,5.2,2.25),
       (68.5,-23.3,6.3,4.85,1.8),(79.5,-27.6,10,2.34,2.45),
       (82.2,-20.1,2.48,3.61,1.75),(94,-27.8,7.54,4.6,2.19),
       (100.2,-24.79,3.66,4.66,1.8),(109.6,-25.04,6.4,9.72,2.48)])
    for k in range(3):
        r=1.614*k
        run(f,20.37,[(46+r,-20.5),(46+r,-13.36-r),(53+r,-13.36-r),
                      (53+r,-18.91-r),(66,-18.91-r)],1.19,.73)
    run(f,20.64,[(58,-29.6),(72,-29.6),(72,-19),(77,-19),(77,-25)],1.24,.69)
    run(f,19.78,[(80,-26),(85,-26),(85,-23),(96,-23),(96,-19),(105,-19)],1.48,.83)
    for k in range(3):
        run(f,19.45,[(60,-27.4+k*.6),(70,-27.4+k*.6),(70,-22+k*.6)],.33,.41)
    # Across the lower bridge the western apron is exposed, with services
    # reaching into one larger enclosure on the east wing.
    joints(f,119.42,129.91,-25.18,-14.27,15.18,4,3)
    joints(f,130.43,162.19,-45.32,-14.77,23.5,11,10)
    joints(f,162.72,201.12,-42.78,-11.20,23.5,13,10)
    enclosure(f,147.03,198.83,-39.68,-14.73,23.56,3.04)
    equipment(f,23.612,[(133.37,-37.71,3.41,5.41,1.04),(140.1,-14,2.89,2.21,1.04),
        (150.4,-18.67,3,5.73,1.9),(151.2,-34.58,3.8,6.2,2.2),
        (163.39,-29.19,8.64,15.4,2.56),(175,-24.83,7.44,10.42,2.79),
        (184.38,-19.7,7.18,3.81,2.24),(193.75,-26.23,3.31,9.75,2.17)])
    for i in range(4):
        dz=i*3.81
        run(f,24.05,[(133.7+i*2,-40.9+dz),(139.1+i*1.34,-40.9+dz),
                       (139.1+i*1.34,-33.1+i*2.08),(149.51,-33.1+i*2.08)],1.04,.76)
    run(f,24.86,[(147.8,-24),(143,-24),(143,-17),(141,-17),(141,-13)],1.17,.82)
    run(f,25.20,[(168,-36),(182,-36),(182,-29),(190,-29),(190,-34),(189,-34)],1.3,.73)
    run(f,24.41,[(179,-23),(184,-23),(184,-33),(187,-33),(187,-26),(195,-26)],1.43,.78)
    for k in range(4):
        f.box(172.46,24.12,-16.14-k*.51,38.52,.29,.25,TRIM,PALE,layer='M')


def administration(f):
    # ADB 06.5 s and the reverse shot 19.27 s. Preserve the actual open
    # light court, including the small setback in the north parapet.
    y=24.45
    rim(f,221.43,238.54,48.73,71.29,y,.50,WALL,CAP,.29)
    enclosure(f,211,248.13,28.62,46.87,y,3.14,'a6a6a0')
    # Two walls turn back to expose the north-side balcony.
    for x in (222.06,228.71):
        f.box(x,y,31.14,.29,2.92,4.8,WALL,CAP)
    f.box(225.4,y,33.51,6.42,2.92,.29,WALL,CAP)
    equipment(f,y,[(226.4,40.01,8.7,6.32,2.36),(233.28,42,5.41,4.08,2.48),
      (239.7,31.2,4.8,3.1,1.83),(245.13,38,2.23,6.45,1.42)])
    run(f,25.46,[(212.3,38),(212.3,42),(220,42),(220,37),(224,37)],1.37,1.29)
    run(f,25.7,[(243,44),(243,35),(238,35),(238,41),(235,41)],1.68,1.02)
    run(f,26.02,[(235,33),(233,33),(233,30),(230,30),(230,36),(238,36)],1.39,.86)
    for x in (239.32,239.87,240.42,240.97):
        f.box(x,24.86,59.1,.25,.25,28.13,TRIM,PALE,layer='M')
    enclosure(f,215.94,242.97,73,82.67,y,2.88)
    equipment(f,y,[(219.34,78.32,4.31,6.66,2.29),(230.01,77.74,5.85,6.14,2.33)])
    run(f,25.78,[(241,78),(236,78),(236,80),(231,80)],1.31,.89)
    run(f,25.31,[(243,47),(243,53),(246,53),(246,70),(241,70),(241,75)],1.54,1.)
    run(f,25.44,[(218,67),(218,72),(214,72),(214,76),(217,76)],1.47,.91)
    bank(f,210.35,47.42,1.77,2.2,24.79,6,9,.17,'465467')
    bank(f,210.35,70.5,1.66,1.97,24.79,3,6,.17,'475567')
    # DKU square 2 s. Other end of the original open-centre blinds.
    from entry_arcade import OPEN_START,OPEN_END
    for i in range(OPEN_START,OPEN_END+1):
        f.box(250.607,7.58,120.123+i*(143.90-120.123)/106.,6.164,.13,.128,'777c7e','a2a4a1',True)
    for z in (124.01,133.25):
        f.box(230.568,7.46,z,34.05,.278,.24,DARK,WALL,True)
    joints(f,212.23,248.46,124.29,133.03,6.998,13,3,'858989',.069)


def staff(f):
    # The two long outer wings split into two screened plants. Short
    # transverse rooms carry an open-topped duct over each stairs core.
    # ADB 22–39 s; ring flight 194–216 s; DKU square start. U is along
    # the wing, V across it. Individual dimensions are estimates.
    for i,(x,z,turn,w,d,y) in enumerate((
        (299.9,151.15,0,23.42,8.6,17.6),(332.1,151.1,0,23.91,8.55,17.6),
        (370.20,125.24,pi/2,21.7,6.3,17.6),(297.2,109.7,0,15.96,6.4,17.6),
        (284.24,118.8,pi/2,19.3,6.7,17.6),(338.18,105.22,0,13.65,7.9,17.6),
        (371.71,47.34,pi/2,18.44,5.64,17.6),(339.74,72.38,0,16.12,6.5,17.6),
        (301.35,70.56,0,13.77,7.17,17.6),(288.63,28.58,0,23.,6.9,15.2),
        (320.18,28.58,0,23.,6.9,15.2),(279.86,39.81,pi/2,17.34,6.12,15.2))):
        a=f.sub(x,z,turn=turn)
        rim(a,0,w,0,d,y,2.52 if i!=4 else 2.87,DARK,CAP,.33)
        r=min(w*.29,5.24)
        a.box(w*.5,y+.22,d*.5,r,1.65,d*.56,'91989b','d5d5cf')
        a.box(2.31,y+.19,d*.45,2.4,1.17,d*.62,TRIM,PALE)
        a.box(w-2.32,y+.19,d*.55,2.63,1.15,d*.55,WALL,CAP)
        run(a,y+1.16,[(2.44,d*.66),(w*.34,d*.66),(w*.34,d*.26),
                       (w*.63,d*.26),(w*.63,d*.71),(w-2.26,d*.71)],1.03,.76)
        for j in range(3):
            a.box(w*.56,y+.57,d-1.41+j*.31,w*.66,.21,.18,'767d7d',PALE,layer='M')
        if i==11:
            for j in range(26):
                a.box(8.4+j*.265,y+2.6,d*.5,.104,.24,d+.51,TRIM,PALE)
        if w>20:
            a.box(w*.43,y+2.47,d*.5,.38,.32,d,PALE,CAP)
    # Red return frames are set back beneath the pale front surrounds.
    # Keep them tight to the existing reveals and off active portals.
    for x,z in ((305.9,82.235),(343.06,83.275),(342.62,118.0),(304.14,120.18)):
        f.box(x,2.83,z,2.68,.21,.64,'8c1525','ae2336',True)
        for u in (-1.28,1.28):
            f.box(x+u,.21,z,.12,2.63,.13,'992337')


def services(f):
    # SVB 35–52 s, 61–68 s; ring flight 58–66 s. Four rows, shorter
    # outer runs, with cross beams exposed at the east and west ends.
    for x in (-141.2,-137.3,-133.4,-78.1,-74.2,-70.3,-66.4):
        f.box(x,9.12,-181.11,.269,.47,20.92,TRIM,WALL)
        for z in (-188.31,-174.5):
            f.post(x,z,8.41,.73,.189,WALL,7)
    for z in (-190.64,-185.64,-173.25):
        for x,w in ((-137.82,10.5),(-70.06,14.64)):
            f.box(x,9.12,z,w,.475,.232,TRIM,WALL)
    for x,z,n in ((-128.6,-176.33,16),(-135.6,-180.11,21),
                  (-125.09,-183.73,13),(-131.6,-187.33,19)):
        bank(f,x,z,2.54,2.66,8.78,n,1,1.33,'484952',5)
    equipment(f,8.49,[(-137.1,-188.5,6.1,4.25,2.26),(-129,-183.2,2,2.13,1.2),
        (-89,-179,1.99,1.78,1.1),(-79.74,-186.23,2.7,1.55,1.32),(-82.9,-181.68,2.28,1.88,1.08)])
    for start,count in ((-119.4,6),(-99.3,6)):
        for j in range(count):
            x=start+j*2.39
            f.box(x,8.48,-189.91,2.19,1.33,1.31,WALL,PALE)
            for u in (-.51,.51):
                f.post(x+u,-189.91,9.81,.04,.433,DARK,9)
    for z in (-175.3,-179.25,-185.12):
        run(f,8.77,[(-64.3,z),(-70,z),(-70,z-2.11),(-76.53,z-2.11)],.89,.69)
    # Cooling fans on the north spur; small exposed service on the
    # separate flat northern roof, visible on the turn back at 86 s.
    for i in range(3):
        x=-113.695+i*3.682
        z=-196.72-i*.396
        f.post(x,z,7.36,.53,1.23,TRIM,14)
        f.post(x,z,7.898,.024,1.04,DARK,14)
        for j in range(3):
            f.sub(x,z,j*pi/3).box(0,7.94,0,1.95,.036,.18,TRIM,PALE,layer='M')
    run(f,6.15,[(-79,-193.5),(-79,-201.9),(-82,-201.9)],1.31,.77)
    for z in (-195.6,-196.65,-197.9):
        f.box(-81.4,5.841,z,7.66,.37,.281,TRIM,PALE)
    # SVB 42–51 s. A continuous white frame with green-grey vertical
    # lights along the angled south elevation. Retain the doorways.
    south=f.sub(-145.176,-166.742,-.01796)
    south.box(43.77,7.91,-1.76,87.93,.63,4.45,PALE,CAP,True)
    south.box(43.75,2.68,.464,84.87,.254,.21,PALE,CAP,True)
    for j in range(55):
        x=2.18+1.54*j
        south.box(x,2.93,.391,1.536,4.98,.089,
                  ('435457','748380','38494d','4b5958','83908b','3b494b','405255')[j%7],TRIM,True)
        south.box(x-.743,2.89,.462,.061,5.063,.08,TRIM,layer='M')
        if j%7==1:
            south.box(x-.54,2.89,.6,.113,5.05,.37,'aeb6b4',PALE,True,layer='M')
    for y in (3.57,5.48,7.17):
        south.box(43.77,y,.469,84.72,.069,.078,DARK,WALL,layer='M')
    for x in (.69,86.76):
        south.box(x,2.65,-1.85,1.29,5.26,4.75,PALE,CAP,True)
    f.box(-130.55,6.04,-192.308,23.21,.774,.11,'35474b',TRIM,True)
    for k in range(7):
        f.box(-130.55,6.84+.251*k,-192.32,23.32,.095,.135,'bdc4c4',PALE,True,layer='M')
    f.box(-60.85,7.95,-181.29,3.79,.61,21.65,PALE,CAP,True)
    for k in range(4):
        f.box(-60.85,5.79,-188.2+k*4.32,3.78,2.21,1.62,PALE,CAP,True)
    # White end fins and horizontal shades at the west service street.
    for z in (-190.1,-185.66,-181.22,-176.78,-172.34):
        f.box(-145.8,3.21,z,.7,5.59,.24,'a6a9a9',PALE,True)
        f.box(-144.98,8.58,z,2.15,.79,.25,PALE,CAP,True)
    for j in range(9):
        f.box(-146.03,3.33+j*.531,-181.22,.20,.095,17.86,PALE,CAP,True)
    # SVB 3–16 s. Open screen around an offset hut, with an independent
    # raised exhaust bank on the northern volume. No new door openings.
    y=4.77
    for u in (-6.39,18.49):
        for k in range(9):
            f.box(u,y+.25+k*.3,-181.21,.10,.119,10.3,TRIM,WALL,layer='M')
        for i in range(5):
            f.box(u,4.52,-186.39+2.56*i,.157,3.14,.16,TRIM,PALE)
    for z in (-186.28,-176.12):
        f.box(6.05,7.56,z,25.,.19,.19,TRIM,PALE)
        for k in range(9):
            f.box(6.05,y+.25+k*.3,z,24.92,.119,.10,TRIM,WALL,layer='M')
        for i in range(1,10):
            f.box(-6.39+2.488*i,4.52,z,.157,3.14,.16,TRIM,PALE)
    equipment(f,4.78,[(5.14,-179.82,9.28,5.07,2.13),(15.74,-183.6,3.36,3.55,1.83),
        (15.56,-178.59,3.47,2.64,1.71),(1.54,-184.55,2.04,1.52,2.02)])
    for i in range(4):
        f.box(-5+i*1.16,4.76,-184.81,.94,1.26,1.23,TRIM,CAP)
    for z in (-181.57,-179.53):
        run(f,5.66,[(8.85,z),(12.2,z),(12.2,z-2.15),(15,z-2.15)],1.12,.72)
    f.post(-5.66,-185.19,4.74,3.51,.303,WALL,9)
    f.box(-10.63,7.468,-198.31,29.41,.74,5.44,'999992','c5c2bb')
    for j in range(32):
        f.box(-24.91+j*.92,8.204,-198.31,.19,.10,5.45,TRIM,WALL,layer='M')
    joints(f,-30.65,25.16,-186.51,-164.01,4.55,14,5,'737677',.08)
    # Upper window bands terminate before the service corner. Project
    # over the existing solid volume only, above player clearance.
    a=f.sub(26.875,-163.566,-pi/2-.0545)
    a.box(21.,2.96,.34,22.8,.93,.12,'405052','586266',True)
    for i in range(17):
        a.box(9.59+1.426*i,2.94,.41,.061,1.,.07,TRIM,layer='M')
    for lo,hi in [(-29.0,-6.8),(6.78,23.21)]:
        f.box((lo+hi)/2,2.91,-163.248,hi-lo,1.03,.093,'375457','536265',True)
        count=ceil((hi-lo)/1.27)
        for i in range(count+1):
            f.box(lo+i*(hi-lo)/count,2.89,-163.15,.081,1.07,.18,'747f82',layer='M')


# In the ADB flight the circle is at screen left while looking south.
# The sand area is therefore WEST. Keep both footpaths and the entrance
# approaches clear. Coordinates use the recesses already modelled on site.
TOWERS=((321.65,136.38),(325.08,136.38),(328.87,136.38),(332.98,136.38))
BENCH=(332.76,127.27,18.31,1.04)
CIRCLE=(344.45,134.87)
SWING=(336.94,136.52)


def playground(f):
    from mesh83 import face
    # Thin surfaces only, the circulation band is level with the pavement.
    def panel(points,level,paint):
        face([f.p(x,level,z) for x,z in points],paint,'L')
    def strip(x,z,u,v,width,y,colour):
        s=hypot(x-u,z-v)
        dx=(v-z)/s*width/2
        dz=(x-u)/s*width/2
        panel([(x-dx,z-dz),(x+dx,z+dz),(u+dx,v+dz),(u-dx,v-dz)],y,colour)
    panel([(298,126.55),(298,140.55),(351.51,140.55),(351.51,126.55)],.053,'886b5e')
    panel([(299.32,127.65),(299.32,139.09),(308.69,139.09),(316.5,132.37)],.071,'d3b381')
    panel([(299.32,127.65),(316.5,132.37),(316.5,127.65),(299.32,127.65)],.071,'d3b381')
    panel([(310.34,139.49),(350.27,139.49),(350.27,130.67),(320.,130.67)],.069,'647245')
    for k in range(3):
        strip(343+k*1.3,127.52,343+k*1.3,130.78,.089,.087,'d2c6b6')
        strip(343+k*1.3,130.28-k*.64,319.16-k*.63,130.28-k*.64,.093,.088,'d2c6b6')
    strip(319.16,130.28,308.96,139.73,.105,.093,'d2c6b6')
    strip(317.92,129.02,306.58,139.78,.105,.093,'d2c6b6')
    for i in range(18):
        f.rect(336.42,126.73+i*.211,28.95,.031,.077,'695a51','M')
    x,z,w,d=BENCH
    f.box(x,.06,z,w,.37,d,'705040','925745')
    for i in range(6):
        f.rect(x,z-.39+i*.162,w,.023,.449,'583d36','M')
    # White perimeter climber on the round pad, ring rails and radial bays.
    x,z=CIRCLE
    f.circle(x,.084,z,3.02,'b4936d',True,24)
    for i in range(16):
        a=pi*i/8
        b=a+pi/8
        u,v=x+2.84*cos(a),z+2.84*sin(a)
        f.post(u,v,.078,1.58,.062,'dedbd2',6)
        for y in (.52,1.65):
            f.beam((u,y,v),(x+2.84*cos(b),y,z+2.84*sin(b)),.092,CAP)
        if 5<=i<11:
            f.beam((u,1.65,v),(x+1.02*cos(a),2.08,z+1.02*sin(a)),.114,CAP)
    for i,(x,z) in enumerate(TOWERS):
        for dx in (-.61,.61):
            for dz in (-.6,.6):
                f.post(x+dx,z+dz,.07,1.96,.079,'675447',6)
        f.box(x,1.08,z,1.57,.21,1.55,'8e6651','9b7862',True)
        if i in (0,2):
            f.box(x,2.01,z,1.62,.22,1.57,'655345','507577' if not i else 'ac5946',True)
        if i in (1,3):
            for k in range(-2,3):
                f.beam((x+k*.177,1.29,z-.64),(x+k*.177,.23,z-3.19),.18,'ae6651',.23 if abs(k)==2 else .083)
        if i:
            u=TOWERS[i-1][0]
            for j in range(8):
                f.box(u+(x-u)*(j+.5)/8,1.07,z,.235,.162,.831,'745f52','a3846b',True,layer='M')
            for dz in (-.43,.43):
                f.beam((u,1.64,z+dz),(x,1.64,z+dz),.104,CAP)
    x,z=SWING
    for dx in (-1.57,1.57):
        f.post(x+dx,z,.071,2.33,.084,DARK,6)
    f.beam((x-1.57,2.39,z),(x+1.57,2.39,z),.124,DARK)
    for dx in (-.65,.65):
        f.box(x+dx,.603,z,.67,.097,.34,'967c45','bf9e55',True)
        for u in (-.28,.28):
            f.post(x+dx+u,z,.673,1.70,.028,TRIM,5)
    for i in range(4):
        a=2*pi*i/5
        b=a+2*pi/5
        u,v=306.7+2.24*cos(a),134.9+2.24*sin(a)
        f.post(u,v,.072,.61,.111,CAP,6)
        f.beam((u,.677,v),(306.7+2.24*cos(b),.677,134.9+2.24*sin(b)),.138,PALE)


# SVB 19–26 s. survey_parts52.stone_shapes consumes these as local
# ellipsoids; the Web build starts from an older server navigation file.
# Apply only the added shapes locally, without reopening any source cells.
OUTLIERS=((-3.62,.421,.361,.39,.31),(-3.89,-.637,.29,.523,.36),
          (-2.78,1.424,.296,.274,.218),(-1.92,1.577,.319,.243,.307),
          (-1.363,-1.66,.485,.325,.47),(-.31,-1.815,.414,.273,.327),
          (.654,-1.676,.336,.262,.363),(2.72,1.535,.62,.244,.267))


def ground(grid,anchor,scale):
    """Stamp only the solid parts, including low equipment beneath a head."""
    import numpy as np
    u,v,cx,cz=anchor
    def mark(x,z,rx,rz,ellipse=False):
        col=u+(x-cx)*scale
        row=v+(z-cz)*scale
        j,i=np.mgrid[round(row-rz*scale-2):round(row+rz*scale+3),
                     round(col-rx*scale-2):round(col+rx*scale+3)]
        a=(i-col)/scale
        b=(j-row)/scale
        if ellipse:
            inside=(a/(rx+.27))**2+(b/(rz+.27))**2<=1
        else:
            inside=(abs(a)<rx+.25)&(abs(b)<rz+.25)
        grid[j[inside],i[inside]]=0
    # north52.STONES, north52.STONE_SCALE. The staged outdoor pass
    # does not have the authoring scripts or the cast framework.
    for dx,dz,rx,rz,_ in OUTLIERS:
        mark(6.24+1.66*dx,-106.08+1.66*dz,rx*1.66,rz*1.66,True)
    x,z,w,d=BENCH
    mark(x,z,w/2,d/2)
    mark(*CIRCLE,2.9,2.9,True)
    mark(*SWING,1.62,.186)
    for idx,(x,z) in enumerate(TOWERS):
        mark(x,z,.78,.78)
        if idx in (1,3):
            mark(x,z-1.94,.46,1.32)
        if idx:
            previous=TOWERS[idx-1][0]
            mark((previous+x)/2,z,(x-previous)/2,.46)
    for i in range(13):
        a=2*pi*i/15
        mark(306.7+2.24*cos(a),134.9+2.24*sin(a),.29,.29,True)


def build():
    from mesh83 import Frame
    f=Frame((0,0),layer='L')
    for draw in (community,sports,administration,staff,services,playground):
        draw(f)
