"""Exterior faces of the angled residence bays. IMG_3894, 3897, 3904, 3907.

The tall, splayed bays on the far sides of the two courts are independent
of the low reading rooms. Use the same origins as their surveyed supports.
"""
from math import cos, pi, sin

ENTRIES={
    '15B':(221.46,-115.03,-.32,9.0),
    '15D':(210.66,-202.65,-.32,7.3),
    '15H':(84.39,-192.73,.44,7.7),
    '15A':(213.25,-94.26,-2.76,7.5),
    '15E':(81.53,-88.93,2.68,8.4),
    '15C':(225.0995,-176.8035,-2.736738,7.04),
    '15F':(71.83,-110.1305,.436588,7.74),
    '15G':(81.5595,-167.598,2.729203,8.21),
}
LOGGIAS=('15B','15D','15H')
TALL=('15A','15D','15E','15H')
# Half width at the fold, ends of the left and right returns in bay space.
# The two angled cuts at B terminate at different limestone piers.
RETURNS={'15B':(5.14,-5.04,-1.96),'15C':(4.19,-4.17,-7.46),
         '15F':(4.45,-8.78,-2.74),'15G':(4.69,-7.62,-8.09),
         '15A':(4.365,-7.15,-7.14),'15D':(4.295,-8.87,-4.98),
         '15E':(4.83,-7.34,-7.09),'15H':(4.52,-2.18,-5.19)}
# Rear corner displacement of three trapezoidal roof slabs.
SPLAY={('15A',-1):.526,('15E',-1):.648,('15C',1):.152}
# Keep the original banded courts and their metal inlays. Each new strip
# stops at the first inlay, hedge or connecting path.
BANDS=((51.12,81.34,-104.94,-103.38),(62.40,107.,-172.35,-170.91),
       (188.14,234.78,-112.56,-111.),(215.96,228.72,-98.54,-96.98))
APRON={'15F':-104.94,'15G':-170.91,'15B':-112.56,'15A':-96.98,'15E':-97.49}


def register(rules):
    table=rules['iris']['campus']
    marks=table['fwLine']
    obsolete={(76.,z) for z in (-96.,-100.,-104.)}|{(x,-104.) for x in (224.,228.,232.)}
    marks[:]=[p for p in marks if (p[0],p[2]) not in obsolete]
    shoots=table['v38Ground']
    shoots[:]=[p for p in shoots if not (p[2]==-171. and 62.<p[0]<107.)]
    # The two surviving strips of the E/F footway ended at a vanished
    # planter. Re-space the same paving, leaving the inlaid court intact.
    roots=table['fw43Root0']
    roots[:]=[p for p in roots if not (p[2]==-97.606 and 61.<p[0]<65.)]
    # Stop the E planting before the free leg and its drainage bed.
    shrubs=table['fwBorder2']
    shrubs[:]=[p for p in shrubs if (p[0],p[2])!=(85.,-87.)]
    path=table['fwPath315']
    path[:]=[p for p in path if not (p[2]==-99.119 and 49.14<p[0]<80.094)]
    length=(80.094-49.14)/10
    for i in range(10):
        path.append([round(49.14+(i+.5)*length,5),.002,-99.119,round(length/3,5),0])


def landing(name):
    """Join a skewed threshold to the straight edge of the stone band."""
    x,z,turn,w=ENTRIES[name]
    c,s=cos(turn),sin(turn)
    k=w*.5+.16
    corners=[]
    for sign in (-1,1):
        u=sign*k
        edge=x+c*u
        # A diagonal extension at F would slice through the supported
        # tree at (77.16, -106.755). Square off at the shoe instead.
        pair=[(edge-s*2.735,z-c*2.735-s*u),(edge+s*.37,APRON[name])]
        corners.extend(pair if sign<0 else reversed(pair))
    return corners


def ground_masks(grass,road):
    from PIL import ImageDraw
    def pixels(points):
        return [(round(1024+x*2.5),round(768+z*2.5)) for x,z in points]
    tar,turf=ImageDraw.Draw(road),ImageDraw.Draw(grass)
    # Obsolete ends of the roadway mask. Preserve the actual campus loop.
    for box in ((49.,-108.25,84.5,-99.5),(81.,-96.,90.,-91.),
                (202.8,-113.5,246.5,-95.6),(64.3,-186.25,86.9,-166.3)):
        tar.rectangle(pixels((box[:2],box[2:])),0)
    for left,right,north,south in BANDS:
        turf.rectangle(pixels(((left,north),(right,south))),0)
    for name in APRON:
        turf.polygon(pixels(landing(name)),0)
    turf.rectangle(pixels(((61.,-100.64),(65.15,-97.6))),0)
    tar.rectangle(pixels(((61.,-100.64),(65.15,-97.6))),0)
    return grass,road


def collision(grid,anchor,scale):
    """Stop at the closed glazing and the tubes, keeping both flanks open."""
    import numpy as np
    a,b,e,n=anchor
    # The obsolete planter extended two grid rows past the south edge
    # of the slabs. Its clear grass verge was walkable after streaming.
    grid[round(b+(-100.65-n)*scale):round(b+(-96.60-n)*scale)+1,
         round(a+(60.98-e)*scale):round(a+(65.15-e)*scale)+1]=1
    radius=round(11.5*scale)
    for name,(x,z,turn,w) in ENTRIES.items():
        i,j=round(a+(x-e)*scale),round(b+(z-n)*scale)
        window=grid[j-radius:j+radius+1,i-radius:i+radius+1]
        dx=e+(i+np.arange(-radius,radius+1)[None,:]-a)/scale-x
        dz=n+(j+np.arange(-radius,radius+1)[:,None]-b)/scale-z
        c,s=cos(turn),sin(turn)
        u=abs(dx*c-dz*s)
        d=dx*s+dz*c
        # No playable door or new travel target here. These are the
        # outside faces of the lobbies, opposite the active court doors.
        lip=-2.61 if name in LOGGIAS else -2.33
        back=-6.72 if name in LOGGIAS else (-7.28 if name in TALL else -7.99)
        window[(u<w*.5+.153)&(d<lip)&(d>back)]=0
        # At head height the two tubes have already begun to splay.
        for k in (-1,1):
            window[(u-(w/2-.89+k*.137))**2+(d+.837-k*.314)**2<.543**2]=0


def folds(g,name,w):
    """Single-sided metal panels lap the existing roof, reveal and soffit."""
    from mesh83 import face
    from residence_court import RED,FOLD,JOINT
    half,left,right=RETURNS[name]
    roof=22.73 if name in TALL else 18.83
    low,top=4.194,roof+.255
    rows=14 if name in TALL else 11
    sill,head=5.323,roof-.863
    front=1.364
    opening=(w-.28)*.5-.034
    def plane(a,b,y,h,color,layer='L'):
        face([g.p(*p) for p in ((a[0],y,a[1]),(b[0],y,b[1]),
                                 (b[0],h,b[1]),(a[0],h,a[1]))],color,layer)
    def fascia(x0,x1,y,h,color,d=front,layer='L'):
        plane((x0,d),(x1,d),y,h,color,layer)
    def rim(q,d):
        back=left if q<0 else right
        return q*(half+SPLAY.get((name,q),0.)*(front-d)/(front-back))
    for q,back in ((-1,left),(1,right)):
        outer=q*half
        def edge(d):return rim(q,d)
        a,b=sorted((q*opening,outer))
        fascia(a,b,low,top,RED)
        def side(d0,d1,y,h,color,extra=0.,layer='L'):
            d,e=(d1,d0) if q>0 else (d0,d1)
            plane((edge(d)+q*extra,d),(edge(e)+q*extra,e),y,h,color,layer)
        side(back,front,low,top,RED)
        # Short folded edges close the gap to the original frame even
        # when looking almost parallel to the glazing.
        u=q*opening
        plane((u,front if q<0 else .89),(u,.89 if q<0 else front),sill,head,FOLD)
        # Cover only the exposed joint to the existing parapet. Let a
        # tapered return die into the wall, with no floating strip inside.
        face([g.p(edge(d)-q*r,top,d) for r,d in
              ((.374,back),(.374,-.26),(0,-.26),(0,back))[::q]],'b73446')
        inner=((edge(back)-q*.374,back),(edge(-.26)-q*.374,-.26))
        cap=((edge(back),back),(edge(back)-q*.374,back))
        plane(*inner[::q],roof,top,FOLD)
        plane(*cap[::q],low,top,FOLD)
        if back< -3.084:
            face([g.p(x,low,d) for x,d in ((u,back),(edge(back),back),
                  (edge(-3.084),-3.084),(u,-3.084))[::q]],FOLD)
        # Three full panels plus the narrow folded lip on the short side.
        d=front-.398
        while d>back+.25:
            side(d-.009,d+.009,low,top,JOINT,.006,'M')
            d-=1.292
        for j in range(1,rows):
            y=low+(top-low)*j/rows
            side(back,front,y,y+.018,JOINT,.006,'M')
            fascia(a,b,y,y+.018,JOINT,front+.005,'M')
    for a,b in ((low,sill),(head,top)):
        fascia(-opening,opening,a,b,RED)
        for i in (-1,0,1):
            x=i*(w-.28)/4
            fascia(x-.009,x+.009,a,b,JOINT,front+.005,'M')
    # Four independent lights and narrow aluminium caps remain visible.
    # Shade heights vary behind the glass, never over the mullions.
    pitch=(w-.28)/4
    for i,h in enumerate((.61,.89,.89,.53)):
        u=(i-1.5)*pitch
        fascia(u-pitch/2+.045,u+pitch/2-.045,head-h,head-.016,'858c8b',.866,'M')
        fascia(u-pitch/2+.045,u+pitch/2-.045,head-h,head-h+.042,'b0b5ad',.878,'M')
    face([g.p(rim(q,d),low,d) for q,d in
          ((-1,-3.084),(1,-3.084),(1,front),(-1,front))],'872838')
    face([g.p(u,head,d) for u,d in
          ((-opening,.863),(opening,.863),(opening,front),(-opening,front))],FOLD)
    def joint(x0,x1,d0,d1):
        face([g.p(u,low-.004,d) for u,d in ((x0,d0),(x1,d0),(x1,d1),(x0,d1))],JOINT,'M')
    for i in (-1,0,1):
        u=i*(w-.28)/4
        joint(u-.008,u+.008,-2.66,front)
    for d in (-1.951,-.69,.571):joint(-half,half,d-.008,d+.008)
    g.rect(0,1.104,opening*2,.52,sill,FOLD)
    face([g.p(rim(q,d),top,d) for q,d in
          ((-1,-.26),(-1,front),(1,front),(1,-.26))],'b73446')
    fascia(half,-half,roof,top,FOLD,-.26)


def shoes(g,name,w):
    for q in (-1,1):
        u=q*(w/2-.89)
        # Leave the original drainage bars on the three loggias uncovered.
        x=q*(round(w,1)/2-.791)
        if name in LOGGIAS:g.rect(x,-1.594,1.793,3.294,.0735,'575859')
        else:g.rect(x,-1.125,1.756,2.749,.0735,'575859')
        g.post(u,-.837,.075,.036,.382,'42464a',16,layer='M',smooth=True)
        g.post(u,-.837,.11,.032,.35,'94999a',16,layer='M',smooth=True)
    for u in (-1.914,0,1.914):
        g.diffuser(u,4.168,-1.604,.114,.114)


def vestibule(g,name,w):
    """Return the free edges of the door bank under the angled floor."""
    from residence_court import glass,SEAL,ALLOY
    if name in LOGGIAS:return  # Original lobby() already has both side walls.
    half=w*.5-.14
    front=-2.73
    g.box(0,.012,front,2*half+.092,.11,.153,'41474a')
    g.box(0,4.059,front,2*half+.092,.14,.183,SEAL,base=True)
    if name=='15F':
        # Jambs meet the original glazing here, 0.5 m beyond the doors.
        for q in (-1,1):
            g.box(q*(half+.251),.018,front,.553,4.164,.121,'455660')
            g.box(q*(half+.253),2.942,front+.064,.542,.055,.048,'8e989a')
        return
    back=-7.112 if name in TALL else -7.855
    mid,length=(front+back)*.5,front-back
    g.box(0,.018,back,2*half+.07,4.305,.128,'45515a')
    g.box(0,.007,mid,2*half,.076,length,'808788','999d98')
    g.box(0,4.118,mid,2*half,.191,length,'66737b',base=True)
    g.box(0,.056,mid,.196,4.073,length,'455058')
    for q in (-1,1):
        # The side lights have actual depth and a silver closing stile.
        h=g.sub(q*half,mid,-q*pi/2)
        glass(h,-length/2,length/2,.142,4.137,.012,'b5ced7','Outer')
        for i in range(4):
            x=(i/3-.5)*length
            h.box(x,.032,0,.078,4.191,.138,SEAL)
            h.box(x,.11,.078,.047,4.002,.029,'909da0',layer='M')
        for y,height in ((.034,.124),(2.938,.051),(4.068,.127)):
            h.box(0,y,0,length,height,.11,'737e83')
        h.box(0,3.972,-1.39,1.728,.049,.164,ALLOY,base=True,layer='M')
        h.diffuser(0,3.965,-1.39,1.684,.131)


def build():
    from mesh83 import Frame,face
    f=Frame((0,0),layer='L')
    for name,(x,z,t,w) in ENTRIES.items():
        g=Frame((x,z),(cos(t),-sin(t)),layer='L')
        folds(g,name,w)
        shoes(g,name,w)
        vestibule(g,name,w)
        if name in APRON:
            face([(a,.043,b) for a,b in landing(name)],'b9b9b2')
    for a,b,c,d in BANDS:
        f.rect((a+b)*.5,(c+d)*.5,b-a,d-c,.047,'5b5d61')
