"""Sports Complex envelope, walking 3644 to 3729 clockwise from the ramp.

Dimensions are an alignment to the roof and paving in the orthophoto, not
a survey. The published GLB and its distant proxy use the same elevations.
The original download and its door IDs remain intact.
"""
from collections import defaultdict
from math import ceil, cos, pi, sin
import numpy as np

from exterior87 import sports_west
from exterior87.flight import (hall_height,SC_JOINT,SC_RETURN,SC_RECESS,
    SC_BAY,SC_VISION,SC_CREST,SC_TURN)

SOUTH=281.514
WEST=-21.064
EAST=-20.064
WALL=-9.994
BACK=-46.313
LEFT=224.602
RIGHT=380.298
CROWN=23.1
FORECOURT=(271.076,294.04)
LEDGE=13.462
BELT=4.181
SHORT=9.206
SLOPE=(310.007,326.798)

# SC source finish names. Keep the three stone tones distinct on alternate
# courses. Do not promote the aerial photo to a drawing texture.
DARK='charcoal aluminum'
CAP='silver caps'
SOFFIT='metal soffit'
PIER='pale limestone'
IVORY='ivory limestone'
COOL='cool limestone'
STONE='stone joints'
JOINT='gray facade panels'
CONCRETE='slab and columns'
LIGHT='warm white strips'
VENT='tinted louver blades'
BACKPAN='blue spandrel'
PALE='atrium backing'
WING='Concourse'
HIGH='Upper halls'
SKIN='full-height glazing'


def align(rules,targets):
    """Align these two web entrances with the openings, including the
    exterior destinations used on returning from the indoor scene."""
    from gymcourt69 import POOL_X,POOL_Z,POOL_RX,POOL_RZ,SCALE_X,SCALE_Z
    rules['sportsPool']=dict(x=POOL_X,z=POOL_Z,rx=POOL_RX,rz=POOL_RZ,sx=SCALE_X,sz=SCALE_Z)
    a,b,u,v=rules['anchor']
    k=rules['meterScale']
    def point(x,z):
        return dict(x=a+(x-u)*k,y=b+(z-v)*k,east=x,north=-z)
    for door in rules['doors']:
        no=door['no']
        if no not in (66,67):continue
        x,z=(SOUTH,WALL) if no==66 else (LEFT,WEST)
        nx,nz=door['normal']
        sill=point(x,z)
        old=door.get('photoAlignment',{}).get('previous',door['localAnchor'])
        approach=point(x+nx*7/k,z+nz*7/k)
        door.update(sill=sill,worldSill=sill,localAnchor=[x,0,z],outside=approach,
                    trigger=point(x+nx*3/k,z+nz*3/k),contactOffset=3.,
                    arrivalAxis=dict(x=x,z=z,scope='photo-aligned-game-axis'),
                    photoAlignment=dict(previous=old,images=[3690,3691,3693] if no==66 else [3704,3705]))
        # Distance from the obsolete GLB door was an error estimate for
        # the previous opening only. Never present it as a new measurement.
        if no==66:
            door['newError']=None
            door['evidence']=dict(door['evidence'],field='south-forecourt')
        for key,t in targets.items():
            if key==door['id'] or (t.get('kind')=='PLACE' and t.get('doors',[])[:1]==[door['id']]):
                t.update(x=approach['x'],y=approach['y'])


class Skin:
    """Quads grouped by finish and storey. The glass has disjoint vertices
    so facades46 can address its true edge lengths, including the returns."""
    def __init__(self):
        self.low_wing=False
        self.north_side=False
        self.areas=defaultdict(lambda:defaultdict(list))

    def face(self,finish,points,tier=None):
        if tier is None:
            tier='West hall frame | individually jointed cladding' if finish in (PIER,IVORY,COOL,STONE) else (
                'Perimeter | folded edge metal' if finish in (DARK,CAP) else
                'Concourse | ceiling lights behind glass' if finish==LIGHT else
                'West hall | continuous shadow louvers' if finish==VENT else
                'Concourse | visible structure')
        if self.low_wing:
            points=[(x,hall_height(y),z) for x,y,z in points]
        if not self.north_side:
            points=[(x+sports_west.offset(x) if x<247.08 else x,y,z) for x,y,z in points]
        self.areas[tier][finish].append(points)

    def column(self,x,z,r,lo,hi,n=16,finish=CONCRETE):
        def p(i,y):return (x+r*cos(i*2*pi/n),y,z+r*sin(i*2*pi/n))
        for j in range(n):
            self.face(finish,[p(j,lo),p(j,hi),p(j+1,hi),p(j+1,lo)])

    def apply(self,doc,extra):
        from colleges69 import stream
        materials={m['name'][5:].split(' •')[0]:i for i,m in enumerate(doc['materials'])
                   if m['name'].startswith('SC | ')}
        # Use the original, stable mesh and primitive IDs for the pane sidecar.
        panes={}
        for node in doc['nodes']:
            name=node.get('name','')
            if name.startswith('SC | ') and name.endswith(SKIN):
                panes[name[5:]]=[doc['materials'][p['material']]['name'][5:]
                                 for p in doc['meshes'][node['mesh']]['primitives']]
        used=set()
        for node in doc['nodes']:
            name=node.get('name','')
            if name in ('Upper halls and horizontal glazing','Glazed concourse and pool level',
                        'FD2 | 12 | Soffit panel joints'):
                node.pop('mesh',None)
            if not name.startswith('SC | ') or name.startswith(('SC | East plaza','SC | Roof')):continue
            label=name[5:]
            if label not in self.areas:
                node.pop('mesh',None)
                continue
            if label in used:raise ValueError('duplicate sports hall section '+label)
            used.add(label)
            mesh=doc['meshes'][node['mesh']]
            assert sum(n.get('mesh')==node['mesh'] for n in doc['nodes'])==1
            for field in ('rotation','matrix','scale','translation'):node.pop(field,None)
            groups=self.areas[label]
            order=panes.get(label,list(groups))
            assert set(order)==set(groups),(label,order,list(groups))
            parts=[]
            for tag in order:
                faces=np.array(groups[tag],dtype=np.float64)
                assert len(faces)*4<65536,(label,tag,len(faces))
                s=faces[:,1]-faces[:,0]
                t=faces[:,3]-faces[:,0]
                normals=np.cross(s,t)
                lengths=np.linalg.norm(normals,axis=1)
                assert lengths.min()>1e-7,(tag,faces[lengths.argmin()])
                normals=np.repeat(normals/lengths[:,None],4,axis=0)
                coord=faces.reshape(-1,3)
                dirs=np.argmax(abs(normals),axis=1)
                uv=np.column_stack((np.where(dirs==0,coord[:,2],coord[:,0]),
                                    np.where(dirs==1,coord[:,2],coord[:,1])))
                indices=(np.arange(len(faces))[:,None]*4+np.array([0,1,2,0,2,3])).reshape(-1)
                attrs=dict(POSITION=stream(doc,extra,coord),NORMAL=stream(doc,extra,normals))
                if not (tag.startswith('pane ') or tag==BACKPAN):
                    attrs['TEXCOORD_0']=stream(doc,extra,uv)
                parts.append(dict(material=materials[tag],attributes=attrs,
                                  indices=stream(doc,extra,indices,True),mode=4))
            mesh['primitives']=parts
        assert set(self.areas)==used,set(self.areas)-used


class Wall:
    """U increases to the viewer's right. D increases toward the viewer."""
    def __init__(self,g,x,z,nx,nz):
        self.g=g
        self.x,self.z,self.nx,self.nz=x,z,nx,nz

    def p(self,u,y,d):return self.x+self.nz*u+self.nx*d,y,self.z-self.nx*u+self.nz*d

    def panel(self,a,b,lo,hi,d,finish,tier=None):
        assert b>a and hi>lo,(a,b,lo,hi)
        self.g.face(finish,[self.p(u,y,d) for u,y in ((a,lo),(b,lo),(b,hi),(a,hi))],tier)

    def block(self,a,b,lo,hi,back,front,finish,tier=None):
        assert a<b and lo<hi and back<front,(a,b,lo,hi,back,front)
        v=[self.p(u,y,d) for d in (front,back) for u,y in ((a,lo),(b,lo),(b,hi),(a,hi))]
        for q in ((0,1,2,3),(5,4,7,6),(4,0,3,7),(1,5,6,2),(3,2,6,7),(4,5,1,0)):
            self.g.face(finish,[v[i] for i in q],tier)

    def pane(self,a,b,lo,hi,d=0.,pane=None):
        tier=HIGH if lo>8.85 else WING
        name=pane or 'pane '+str(int(abs(a*551.67+hi*169.37))%5)
        self.panel(a,b,lo,hi,d,name,tier+' | '+SKIN)

    def seam(self,a,b,h,d,depth=.082,height=.047,finish=CAP):
        self.block(a,b,h-height*.5,h+height*.5,d-.019,d+depth,finish)

    def strip(self,a,b,lo,hi,d=0.,n=1,rails=(),panels=(),pitch=.048):
        """Tall lights, with bars only at observed breaks."""
        for i in range(n+1):
            u=a+(b-a)*i/n
            if i<n:
                y=lo
                for base,top in (*panels,(hi,hi)):
                    if base>y:self.pane(u,u+(b-a)/n,y,base,d)
                    if top>base:self.pane(u,u+(b-a)/n,base,top,d,BACKPAN)
                    y=top
            self.block(u-pitch/2,u+pitch/2,lo,hi,d-.093,d+.048,CAP)
        for y in (lo,*rails,hi):
            self.seam(a,b,y,d,.049,.038)
        for lo1,hi1 in panels:
            for y in (lo1,hi1):
                if y not in (lo,hi):self.seam(a,b,y,d,.044,.031,DARK)

    def stone(self,a,b,lo,hi,back,front,rows=None,cols=None,shade=PIER):
        """Broad returns share coursing on the reveal and face."""
        self.block(a,b,lo,hi,back,front,shade)
        m=rows or round((hi-lo)/.739)
        k=cols or round((b-a)/1.538)
        for i in range(max(1,m)):
            y=lo+(hi-lo)*i/max(1,m)
            top=lo+(hi-lo)*(i+1)/max(1,m)
            if i:
                self.panel(a,b,y-.0075,y+.0075,front+.005,JOINT)
                for x in (a-.003,b+.003):
                    self.g.face(JOINT,[self.p(x,h,d) for h,d in
                                       ((y-.008,back),(y-.008,front),(y+.008,front),(y+.008,back))])
            for j in range(1,k+(i%2 if k>1 else 0)):
                u=a+(j-.5*(i%2))*(b-a)/k
                self.panel(u-.006,u+.006,y,top,front+.004,STONE)


def head(w,a,b,d):
    # 3646 and 3649. The pale upper half has a ceramic frit.
    w.strip(a,b,LEDGE,CROWN,d,round((b-a)/1.489),(19.56,),pitch=.045)
    w.seam(a,b,CROWN-.061,d,.109,.095,SOFFIT)


def east(g):
    g.low_wing=True
    # North is to the right when one faces the east end. The ribs
    # terminate a full bay short of the corner glass in 3578.
    w=Wall(g,RIGHT,0.,1,0)
    head(w,8.94,47.34,1.052)
    w.block(9.51,46.71,13.012,LEDGE,-.19,1.479,IVORY)
    w.block(9.719,46.322,12.929,13.018,-.07,1.374,DARK)
    w.stone(9.07,10.172,.046,13.018,-.725,1.45,17)
    w.stone(10.172,11.701,.046,13.018,-.38,1.04,17)
    # The low fixed pane and the tight door bank sit on the same plane.
    mid=(4.697,6.817)
    fascia=(10.913,12.967)
    w.strip(11.701,18.929,.302,12.966,.138,5,panels=(mid,fascia))
    w.strip(18.929,21.199,3.733,12.966,.138,2,panels=(mid,fascia))
    w.strip(21.199,22.136,.302,12.966,.138,1,panels=(mid,fascia))
    w.block(11.701,18.929,0.,.309,-.14,.205,COOL)
    w.block(21.199,22.447,0.,.309,-.14,.205,COOL)
    # 3647–50: seven pairs of tall lights between eight stone blades.
    for j in range(8):
        u=22.136+j*2.489
        w.stone(u-.262,u+.262,.019,13.019,-.19,1.35,17,1,IVORY if j in (0,6) else PIER)
        if j==7:break
        w.strip(u+.241,u+2.248,.074,12.966,.057,2,panels=(mid,fascia))
        w.block(u+.237,u+2.252,.031,.258,-.059,.138,JOINT)
        # Drilled plugs in the pilasters are not another line of glazing.
        for k in (1,3,6,7,11,14):
            for i in (-.162,.162):
                y=.327+k*.765
                w.panel(u+i-.013,u+i+.013,y-.014,y+.014,1.353,STONE)
    w.stone(39.821,43.819,.04,13.015,-.411,1.364,17,3)
    w.strip(43.819,46.313,.262,12.966,0.,2,panels=(mid,fascia))
    w.block(43.819,46.313,.019,.272,-.199,.129,JOINT)
    w.block(43.791,46.313,12.934,LEDGE,-.081,1.322,PIER)
    for z in (13.61,18.011,24.625,32.092,39.559,44.299):
        g.column(RIGHT-1.572,-z,.259,.04,13.027)
    g.low_wing=False


def ramp_front(g):
    g.low_wing=True
    # From the corner towards the dark garage mouth, the widths
    # alternate: broad glass, a full storey-height pier, then two openings.
    w=Wall(g,0.,BACK,0,-1)
    head(w,-381.35,-326.856,1.027)
    w.block(-381.75,-326.856,12.977,LEDGE,-.152,1.383,IVORY)
    w.block(-381.73,-326.855,12.93,12.978,-.091,1.364,DARK)
    w.block(-381.35,-380.295,12.971,LEDGE,-.437,.69,PIER)
    piers=[(374.571,369.955),(359.945,358.391),(348.221,346.98),
           (337.124,335.855),(327.986,324.118)]
    last=RIGHT
    for i,(p,q) in enumerate(piers):
        w.strip(-last,-p,.349,12.933,0.,round((last-p)/1.498),panels=((4.697,6.817),(10.913,12.929)))
        w.block(-last,-p,.014,.352,-.372,.158,JOINT)
        w.stone(-p,-q,.012,12.982,-.27,1.357,17,round((p-q)/1.548))
        w.block(-last,-p,12.859,12.938,-.17,1.327,DARK)
        for t in (p+.764,last-.764):g.column(t,BACK+1.433,.263,.02,13.069)
        last=q
    # 3726–28. The glass between the two framed elevations is full height.
    w.strip(-326.856,-324.118,12.966,CROWN,1.025,2,(18.217,))
    g.low_wing=False
    w.strip(-324.118,-264.983,SHORT,LEDGE,1.019,39,(11.451,))
    w.strip(-324.118,-SC_JOINT,LEDGE,hall_height(CROWN),1.019,1)
    # IMG_3568. Two banks of windows separated by a dark spandrel
    # inside the high stone frame. Leave the clerestory uninterrupted.
    w.strip(-SC_JOINT,-264.983,LEDGE,CROWN,1.019,39,panels=((17.49,19.12),))
    w.block(-324.118,-264.983,SHORT-.21,SHORT,-.068,1.599,PIER)
    w.block(-323.926,-264.983,SHORT-.264,SHORT-.21,-.068,1.554,DARK)
    last=324.118
    for j,(p,q) in enumerate(((308.662,307.176),(292.184,290.69),(270.789,265.343))):
        low=277.873 if j==2 else p
        w.strip(-last,-low,.297,SHORT-.26,.074,round((last-low)/1.489),panels=((3.97,5.074),(7.884,SHORT-.26)))
        w.block(-last,-low,.018,.303,-.76,.14,JOINT)
        if j==2:
            # 3726–28, entrance immediately to the left of the end pier.
            w.strip(-low,-p,3.868,SHORT-.26,.074,5,panels=((3.971,5.074),(7.884,SHORT-.26)))
            w.block(-low,-p,3.677,3.886,.121,4.477,SOFFIT)
            w.block(-low,-p,3.741,4.224,4.42,4.612,IVORY)
            w.block(-low,-p,3.992,4.281,2.073,4.416,JOINT)
            for x in (-low,-p):
                w.block(x-.064,x+.064,3.757,4.214,.121,4.416,COOL)
        w.stone(-p,-q,.018,SHORT-.205,-.305,1.58,12)
        last=q
    # F1233/1255 at the north bend, F1274/1294 along the straight.
    # Three broad limestone piers interrupt the dark clerestory. The
    # lower stone divisions and the ramp below remain on their axes.
    for left,right in ((322.924,320.871),(307.447,303.115),
                       (282.768,279.11),(259.174,255.443),(232.49,230.12)):
        w.stone(-left,-right,LEDGE,25.446,1.032,2.492,16,round((left-right)/1.43))
    w.block(-322.924,-224.62,LEDGE,13.879,1.022,2.483,IVORY)
    w.block(-322.924,-224.62,24.204,25.506,1.022,2.483,PIER)
    w.block(-322.924,-224.62,23.031,24.205,1.022,2.174,JOINT)
    w.seam(-322.924,-224.62,25.504,1.037,1.569,.093,IVORY)
    # Return of the high volume, visible over the low wing. The metal
    # fins terminate at the corner of the roof plant behind it.
    end=Wall(g,SC_JOINT,0.,1,0)
    end.block(-SC_RECESS,47.55,hall_height(CROWN),24.166,-.437,.016,DARK)
    end.block(32.824,47.55,24.159,25.493,-.178,.071,SOFFIT)
    for j in range(39):
        u=32.965+.377*j
        end.block(u,u+.116,17.13,25.349,.029,.296,CAP if j%3 else JOINT)
    end.stone(47.39,48.798,13.43,25.469,-.853,.11,15,1)


def northwest(g):
    # The western elevations are continuous round the corner in 3709–3712.
    w=Wall(g,0.,BACK,0,-1)
    w.strip(-265.343,-259.131,.21,SHORT,0.,4,(3.608,5.538))
    w.block(-259.131,-247.095,.013,4.362,-.373,.241,DARK)
    for j in range(9):
        h=.289+.433*j
        w.block(-259.128,-247.081,h,h+.13,.211,.723,SOFFIT)
        w.seam(-259.128,-247.08,h+.074,.71,.062,.082,IVORY)
    w.strip(-259.131,-247.095,4.361,SHORT,0.,8)
    w.block(-265.343,-257.761,.018,.215,-.23,.104,JOINT)
    w.strip(-247.095,-232.26,4.516,SHORT,.016,10)
    w.strip(-232.26,-sports_west.SILL,.218,SHORT,0.,2,panels=((3.898,5.422),(8.102,SHORT)))
    w.block(-232.26,-sports_west.SILL,.005,.219,-.328,.068,JOINT)
    # F1294/1344. Three standard lights come out of each head band.
    # Seat the shortened end on the original side of the north stair.
    take=sports_west.TAKE
    w.block(-265.34,-223.58-take,8.982,SHORT,-.023,1.065,PIER)
    w.strip(-264.983,-223.55-take,SHORT,LEDGE,1.018,25,(10.058,12.803))
    w.block(-264.983,-223.45-take,LEDGE-.233,LEDGE,1.022,1.09,IVORY)
    w.strip(-264.983,-223.55-take,LEDGE,CROWN,1.021,25,(16.519,20.278),((16.681,18.094),(21.071,CROWN)))
    # Narrow fixed window slab over the side entrance and its two risers.
    w.block(-232.615,-232.139,.016,4.522,-.27,.498,IVORY)
    for x in (226.178+take,232.65,243.262,251.886,261.074):
        g.column(x,BACK+1.989,.251,0.,LEDGE)


def blade(w,a,b,y,d,r=.637,height=.123):
    # Dark sloping extrusion with a separate rolled metal nose. Its top
    # catches daylight while the deeper soffit stays in shadow.
    w.block(a,b,y-height,y-.026,d,d+r,VENT)
    w.block(a,b,y-.026,y,d,d+r,CAP)
    w.panel(a,b,y-height,y-.052,d+r+.003,DARK)


def blades(w,a,b,lo,hi,d,r,count,hanger=None):
    for i in range(count):
        blade(w,a,b,lo+(hi-lo)*i/(count-1),d,r)
    if hanger is None:hanger=r*.421
    for j in range(1,ceil((b-a)/3.68)):
        x=a+j*(b-a)/ceil((b-a)/3.68)
        w.block(x-.024,x+.024,lo-.123,hi,d-.026,d+hanger,DARK)


def sunroom(g):
    g.low_wing=True
    # 3657–3674. The grey insert belongs to the folded stone corner
    # and does not continue across the bank of low windows.
    w=Wall(g,0.,WALL,0,1)
    # F1178, F1189, F1203, F1216, F1227. A full-height length
    # of curtain precedes the recessed louver box. Its left jamb is
    # well to the east of the step in the roof, not directly below it.
    w.strip(SC_RETURN,381.354,LEDGE,CROWN,1.054,31)
    w.strip(SC_RETURN,SC_BAY,.258,LEDGE,1.054,7,(6.411,))
    w.block(SC_RETURN,SC_BAY,.013,.261,-.16,1.079,DARK)
    w.block(SC_BAY,381.741,13.02,LEDGE,-.08,1.925,IVORY)
    w.block(SC_BAY+.024,381.698,12.936,13.021,-.032,1.738,DARK)
    w.stone(379.388,381.737,.028,13.025,-.061,1.902,17,2)
    w.stone(370.29,375.914,.028,13.025,-.252,1.902,17,4)
    w.stone(SC_BAY,SC_VISION-.276,.024,13.025,-.29,1.905,17,2)
    w.block(375.913,379.391,.011,.416,-.108,1.692,COOL)
    w.block(375.913,379.391,.393,12.966,-.163,1.388,DARK)
    for i in range(2):
        for j in range(6):
            u=375.914+i*1.737
            y=.414+j*2.088
            w.panel(u+.011,u+1.728,y+.014,y+2.073,1.396,JOINT,HIGH+' | '+SKIN)
    w.panel(377.709,378.184,.152,.314,1.697,DARK)
    for a,b in ((SC_VISION-.276,SC_VISION),(370.04,370.29)):
        w.block(a,b,.064,12.939,-.175,.263,DARK)
    a,b=SC_VISION,370.04
    w.block(a,b,.02,.71,-.094,.401,PIER)
    w.block(a,b,.684,.799,.178,.414,DARK)
    w.strip(a,b,.799,4.229,.15,18,(2.036,3.057),pitch=.059)
    w.strip(a,b,5.876,9.59,.152,18,(7.031,8.266))
    for y,h in ((4.224,5.889),(9.584,12.959)):
        w.block(a,b,y,h,-.127,.161,DARK)
        for j in range(18):
            u=a+(b-a)*j/18
            w.panel(u+.009,u+(b-a)/18-.009,y+.014,h-.014,.246,SOFFIT)
    blades(w,a,b,5.972,9.665,.216,.777,4)
    for j in range(24):
        u=a+(b-a)*j/24
        w.g.face(JOINT,[w.p(x,12.933,d) for x,d in
                         ((u,.219),(u+.013,.219),(u+.013,1.71),(u,1.71))])
    for u,v in ((SC_VISION-.235,370.229),(375.946,379.292)):
        w.block(u,v,12.913,13.027,1.717,1.826,LIGHT)
    for x in (350.313,357.069,363.767,368.946):
        g.column(x,WALL-1.787,.228,.047,12.986)
    g.low_wing=False


def loft(w,a,b,lo,hi,split):
    """Two horizontal banks with a matte, unglazed waist."""
    w.strip(a,b,lo,hi,1.049,round((b-a)/1.568),(split-.624,split+.658))
    for start,end in ((lo,lo+.99),(split-.691,split+.694),(hi-1.029,hi)):
        w.block(a,b,start,end,1.059,1.431,DARK)
        count=ceil((b-a)/1.612)
        for j in range(count):
            u=a+j*(b-a)/count
            w.panel(u+.009,u+(b-a)/count-.009,start+.016,end-.016,1.448,SOFFIT)
    for low,high in ((lo+1.06,split-.589),(split+.751,hi-.926)):
        blades(w,a,b,low,high,1.17,1.208,5 if hi-lo>9 else 4)


def southwest_loft(g):
    """3701, 3705. Turn each course at its own depth inside the stone frame."""
    west=Wall(g,LEFT,0.,-1,0)
    south=Wall(g,0.,WALL,0,1)
    start,end=-18.697,227.337
    # Butt the short return against the long face. Extending the glazing
    # or blades to the slab edge left exposed ends beyond the corner.
    def runs(back,front):
        return ((west,start,WALL+back),(south,LEFT-front,end))

    for w,a,b in runs(1.049,1.049):
        w.strip(a,b,12.741,24.399,1.049,round((b-a)/1.568),(16.85,18.6,22.15))
    # Heights estimated against the existing head and sill in 3705.
    for lo,hi in ((16.85,18.6),(22.15,24.399)):
        for w,a,b in runs(1.059,1.431):
            w.block(a,b,lo,hi,1.059,1.431,DARK)
        for w,a,b in runs(1.448,1.448):
            count=ceil((b-a)/1.612)
            width=(b-a)/count
            for j in range(count):
                w.panel(a+j*width+.009,a+(j+1)*width-.009,lo+.016,hi-.016,1.448,SOFFIT)
    for w,a,b in runs(1.17,2.378):
        for lo,hi in ((13.21,16.78),(18.85,22.08)):
            blades(w,a,b,lo,hi,1.17,1.208,4,hanger=.091)


def frame(w,a,b,lo,hi,d,back=1.011,trim=None):
    # The faces of the return are continuous with the head. The reveal
    # is fully capped, including the underside seen in 3690 and 3701.
    w.block(a,b,hi-.395,hi,back,d,IVORY)
    w.block(a,b,lo,lo+.42,back,d,IVORY)
    for y in (lo-.003,hi-.399):
        for j in range(1,round((b-a)/1.196)):
            u=a+(b-a)*j/round((b-a)/1.196)
            w.g.face(JOINT,[w.p(x,y,t) for x,t in
                         ((u,back-.001),(u+.014,back-.001),(u+.014,d),(u,d))])
        for t in (1.837,2.639):
            w.g.face(JOINT,[w.p(x,y,z) for x,z in ((a,t),(b,t),(b,t+.013),(a,t+.013))])
    # Sill and head trims meet at the glazing return, inside the overhang.
    if trim is not None:a,b=trim
    w.seam(a,b,lo+.463,1.062,.641,.094,DARK)
    w.seam(a,b,hi-.443,1.062,.715,.092,DARK)


def south_frames(g):
    # The central break is a single two-module strip of glass, not an
    # additional solid pier. Its left and right frames have different heads.
    w=Wall(g,0.,WALL,0,1)
    edge=223.582
    end=273.176
    lo=12.321
    high=24.794
    frame(w,edge,end,lo,high,3.719,trim=(LEFT-1.777,end))
    w.block(edge,end,CROWN-.185,high-.365,-.622,1.164,SOFFIT)
    # Close the narrow top return to the main roof shell.
    w.block(edge,end,high-.22,high,-.645,1.041,PIER)
    w.stone(227.337,230.824,lo+.403,high-.39,1.027,3.694,8,2,IVORY)
    w.stone(267.191,270.937,lo+.402,high-.39,1.023,3.693,14,3)
    w.stone(272.818,end,lo+.409,high-.381,1.015,3.691,14,1)
    w.block(270.931,272.818,lo+.404,high-.389,1.012,3.128,DARK)
    for j in range(5):
        y=lo+.419+j*2.327
        w.panel(270.954,272.793,y,y+2.302,3.139,JOINT)
    southwest_loft(g)
    loft(w,230.824,267.191,lo+.419,high-.394,18.424)
    w.strip(end,276.916,lo,CROWN,1.048,3,(15.085,19.043))
    # End cap on the extra head height of the western hall.
    w.block(end-.189,end,23.051,24.794,-.601,1.045,PIER)
    # The two frames either side of the south door belong to
    # different floor levels. The lower, eastern frame is recessed
    # behind the leading edge of the western one. It reaches just
    # past the top of the sloping arcade.
    split=306.859
    w.strip(276.916,split,20.561,CROWN,1.05,20)
    w.strip(split,SC_JOINT,18.178,CROWN,1.047,11)
    w.strip(SC_JOINT,SC_TURN,18.178,SC_CREST,1.047,3)
    w.strip(SC_TURN,SC_RETURN,SHORT,SC_CREST,1.047,6)
    a,b,base,top=276.916,split,SHORT,20.561
    frame(w,a,b,base,top,3.377)
    w.stone(a,277.472,base+.414,top-.389,1.013,3.363,13,1)
    w.stone(b-1.021,b,base+.414,top-.389,1.012,3.353,13,1)
    w.block(b-.019,b+.131,base+.411,top-.391,1.029,3.351,JOINT)
    for j in range(1,6):w.seam(b-.014,b+.137,base+.415+j*1.751,2.99,.021,.02,DARK)
    # Above the door a wide porcelain-clad panel interrupts the blades.
    w.block(282.185,288.029,base+.393,top-.392,1.029,3.034,STONE)
    for i in range(3):
        for j in range(4):
            u=282.185+i*1.948
            v=base+.422+j*2.636
            w.panel(u+.009,u+1.938,v+.009,v+2.62,3.046,IVORY)
    for a,b in ((277.472,282.185),(288.029,split-1.021)):
        loft(w,a,b,base+.42,top-.396,14.768)
    a,b=split,SC_TURN
    front,head=2.028,18.178
    w.block(a,b,head-.381,head,.907,front,IVORY)
    w.block(a,b,base,base+.357,.915,front,IVORY)
    w.block(a,a+.388,base+.356,head-.38,1.015,front,IVORY)
    w.stone(a+.388,a+3.854,base+.356,head-.38,1.026,front-.073,10,3)
    w.stone(b-4.097,b-1.983,base+.356,head-.38,1.018,front-.019,10,2)
    w.block(b-1.983,b-.423,base+.356,head-.38,1.014,1.768,JOINT)
    w.block(b-.423,b,base+.356,head-.38,1.018,front,IVORY)
    for j in range(1,6):w.seam(b-1.982,b-.424,base+.358+j*1.352,1.761,.023,.018,DARK)
    loft(w,a+3.854,b-4.097,base+.361,head-.389,13.594)
    # The side of the raised clerestory is a narrow glazed return.
    side=Wall(g,SC_RETURN,0.,1,0)
    side.strip(8.948,-SC_RECESS,hall_height(CROWN),SC_CREST,.014,4)
    side.seam(8.931,-SC_RECESS,SC_CREST-.027,.006,.073)
    w.strip(276.916-3.74,276.916,SHORT,lo,1.048,3)


def concrete_rake(w,a,b,p,q,d0,d1,rise):
    """Continuous sloping plate with closed edges and soffit joints."""
    v=[w.p(u,h+offset,d) for offset in (0.,-rise)
       for u,h,d in ((a,p,d1),(b,q,d1),(b,q,d0),(a,p,d0))]
    for face,finish in (((0,1,2,3),COOL),((5,4,7,6),SOFFIT),((4,5,1,0),IVORY),
                        ((7,4,0,3),PIER),((5,6,2,1),PIER),((6,7,3,2),JOINT)):
        w.g.face(finish,[v[i] for i in face])
    # 049 / 3699, the exposed lip has two parallel light-catching
    # arrises and a dark recessed drip. Follow the exact sloped plate,
    # including the end where the horizontal entrance canopy takes over.
    if d1>3.3:
        for lo,hi,d,col in ((-.071,-.012,.033,IVORY),(-rise+.036,-rise+.071,.018,JOINT),
                            (-rise,-rise+.036,.026,PIER)):
            w.g.face(col,[w.p(u,h+s,d1+d) for u,h,s in
                          ((a,p,lo),(b,q,lo),(b,q,hi),(a,p,hi))])
        w.g.face(JOINT,[w.p(u,h-rise-.006,d) for u,h,d in
                        ((a,p,d1-.123),(a,p,d1-.078),(b,q,d1-.078),(b,q,d1-.123))])
    n=round((b-a)/1.342)
    for j in range(1,n):
        u=a+(b-a)*j/n
        h=p+(q-p)*j/n-rise-.008
        w.g.face(JOINT,[w.p(x,h,z) for x,z in
                        ((u,d0),(u,d1),(u+.013,d1),(u+.013,d0))])


def rake(w,a,b,p,q,head,n,d,cap,back,base=False):
    # The cut at the foot of the glass crosses its vertical divisions.
    concrete_rake(w,a,b,p,q,back,cap,.316)
    # 3699. The lower plate projects past the glass on the west and
    # south. Turn the corner at the actual west glazing plane.
    if not base:
        start=LEFT+1.857
        p+=(q-p)*(start-a)/(b-a)
        a=start
        n-=2
    for i in range(n+1):
        u=a+(b-a)*i/n
        y=p+(q-p)*i/n
        w.block(u-.026,u+.026,y,head,d-.067,d+.054,CAP)
        if i==n:break
        v=a+(b-a)*(i+1)/n
        t=p+(q-p)*(i+1)/n
        tier=HIGH if head>CROWN-.2 else WING
        w.g.face('pane '+str(i%5),[w.p(x,h,d) for x,h in
                  ((u,y),(v,t),(v,head),(u,head))],tier+' | '+SKIN)
        if base:
            # Pairs of staggered joints terminate at, rather than cross, the rake.
            w.g.face(PIER,[w.p(x,h,d-.297) for x,h in
                      ((u,0.),(v,0.),(v,t-.309),(u,y-.309))])
            for j in range(1,ceil((y-.321)/.586)):
                h=j*.586
                edge=min(v,u+(v-u)*(y-.321-h)/(y-t))
                if edge<=u:continue
                w.panel(u,edge,h-.007,h+.007,d-.285,STONE)
                if j%2==i%2 and min(t-.328,h)>h-.586:
                    w.panel(u,u+.011,h-.586,min(t-.328,h),d-.281,STONE)
        else:
            y0=y-.312
            if 227.6<u<261.954 and (u<245.47 or i%2==0):
                # IMG_3699 looks between these tall, narrow piers. The
                # same piers line the raked ceiling over the planted bank.
                w.stone(u-.211,u+.211,.012,y0,-4.584,-3.517,round(y0/.79),1)
                w.block(u-.247,u+.247,y0-.141,y0,-4.594,-3.476,PIER)
                w.block(u-.245,u+.245,y0-.158,y0-.141,-4.592,-3.476,JOINT)
    w.seam(a,b,head,d,.072,.047)


def lobby(g):
    w=Wall(g,0.,WALL,0,1)
    a,b=223.584,267.709
    # An open gallery, a recessed bicycle alcove, then the entry mat.
    # In 3697–3703 the soffit continues round the end of the building.
    rake(w,a,b,7.165,BELT,12.321,30,1.041,3.372,-5.092)
    w.seam(LEFT+1.857,b,9.571,1.041,.034,.031,CAP)
    w.block(LEFT+1.857,273.17,12.071,12.323,-.165,1.071,IVORY)
    w.strip(b,273.176,BELT,12.321,1.045,4,(7.213,9.579))
    w.strip(273.176,SLOPE[0],BELT,SHORT,1.047,25)
    w.block(273.17,SLOPE[0],SHORT-.27,SHORT,.15,1.119,SOFFIT)
    # Full glass behind the arcade, then a blank stone rear wall at the racks.
    w.strip(227.257,262.811,.129,6.957,-4.539,22,(3.005,),((3.941,4.539),))
    w.stone(262.826,276.151,.006,BELT,-4.944,-4.387,8,10,COOL)
    w.block(276.038,276.198,.018,3.977,-4.417,.361,CONCRETE)
    w.block(b,276.217,-.135,.014,-4.61,1.877,CONCRETE)
    w.block(b,276.231,BELT-.356,BELT,-4.752,3.372,SOFFIT)
    w.block(276.231,SLOPE[0],BELT-.356,BELT,-4.805,2.634,IVORY)
    w.block(276.213,SLOPE[0],3.715,BELT-.353,-4.638,2.59,SOFFIT,'Main entry | canopy and landing')
    for i in range(16):
        u=276.59+i*1.851
        w.block(u,u+.038,3.691,3.722,.647,1.487,LIGHT,'Main entry | canopy and landing')
    for u,v,n in ((276.179,SOUTH-2.404,2),(SOUTH+2.404,SLOPE[0],17)):
        w.strip(u,v,.054,3.74,.46,n)
        w.block(u,v,.012,.129,.352,.528,DARK)
        for i in range(n):
            x=u+(v-u)*i/n
            w.panel(x+.035,x+(v-u)/n-.035,1.323,1.409,.502,COOL)
    for x in (274.664,278.986,285.352,291.738,298.058,304.478):
        g.column(x,-11.776,.313,BELT,8.993)
        if x>276:g.column(x,-11.776,.26,.012,3.719)
    # Paired strips run into the depth of the hall, not on the outside.
    for j in range(12):
        for e in (-.167,.167):
            x=273.821+2.999*j+e
            for d in (-6.73,-3.373):
                w.block(x-.032,x+.032,8.33,8.424,d,d+1.816,LIGHT)
                w.block(x-.042,x+.042,8.424,8.467,d,d+1.816,DARK)
    w.block(272.686,SLOPE[0],8.477,8.617,-7.325,.627,JOINT)
    for base,top in ((BELT,BELT+.747),(8.148,8.964)):
        # The perforations are resolved in the glass shader at close range.
        w.panel(267.695,SLOPE[0],base,top,1.007,JOINT)
    # End of the horizontal curb, followed by its long sloping return.
    w.stone(294.549,SLOPE[0],.049,3.843,.489,1.973,7,11)
    rake(w,*SLOPE,BELT,.485,SHORT,11,1.99,2.443,.31,True)
    w.strip(SLOPE[1],SC_RETURN,.482,SHORT,1.991,6,(4.781,))
    w.block(SLOPE[1],SC_RETURN,.023,.489,.36,2.257,PIER)
    w.block(SLOPE[1],SC_RETURN,.066,.163,.025,2.269,JOINT)
    w.block(SLOPE[0],SC_RETURN,SHORT-.306,SHORT,.588,2.432,IVORY)
    w.block(SC_RETURN-.093,SC_RETURN+.001,.026,SHORT,-.126,2.419,COOL)
    for x in (312.636,319.772,327.202,335.103):
        g.column(x,-11.42,.257,.033,8.99)


def west(g):
    w=Wall(g,LEFT,0.,-1,0)
    # 3709. Upper ribs start one bay before the lower row on approach
    # from the playing field. The continuous central window turns north.
    w.strip(-46.31,-25.047,.198,SHORT,0.,15,panels=((3.898,5.422),(8.102,SHORT)))
    w.strip(-25.047,-23.285,3.384,SHORT,0.,1,panels=((3.898,5.422),(8.102,SHORT)))
    w.block(-46.311,-25.047,.019,.202,-.297,.117,JOINT)
    w.block(-46.782,-23.185,SHORT-.253,SHORT,-.015,1.327,IVORY)
    w.strip(-47.34,-23.285,SHORT,LEDGE,1.048,16,(10.058,12.803))
    w.block(-47.34,-23.246,LEDGE-.271,LEDGE,.569,1.498,IVORY)
    w.strip(-47.34,-23.285,LEDGE,CROWN,.841,16,panels=((16.681,18.094),(21.071,CROWN)))
    w.block(-47.37,-23.281,CROWN-.358,CROWN,.573,1.987,IVORY)
    for j in range(12):
        z=-43.715+j*1.842
        w.stone(z-.195,z+.195,LEDGE-.008,CROWN-.344,.824,1.89,14,1)
    for j in range(10):
        z=-40.747+j*1.931
        w.stone(z-.231,z+.231,.026,SHORT-.219,-.129,1.297,12,1)
    w.block(-23.522,-23.281,8.994,CROWN-.006,.816,1.889,IVORY)
    w.block(-47.34,-46.328,LEDGE,CROWN,0.,.843,SOFFIT)
    # The upper and lower fins stop against the glass stair bay in 3705.
    w.strip(WEST-1.936,WEST+1.936,3.857,CROWN,.421,3,
            (5.485,6.965,7.138,11.106,11.679,12.918,15.746,19.728),pitch=.046)
    for x in (WEST-2.133,WEST+2.133):
        w.stone(x-.19,x+.19,.022,9.33,-.053,1.287,12,1)
        w.block(x-.116,x+.116,9.33,CROWN,-.022,.54,JOINT)
    # One recessed non-interactive leaf next to the stair, not another
    # opening or trigger. The narrow gold strip has no legible lettering.
    w.block(-25.047,-23.388,.033,3.394,-.31,-.145,DARK)
    w.panel(-24.943,-23.475,.201,2.899,-.129,VENT)
    w.block(-24.945,-23.484,2.998,3.126,-.179,-.038,COOL)
    w.block(-24.477,-23.926,3.021,3.123,-.035,.006,LIGHT)
    for s in (-24.991,-23.481):
        w.block(s-.063,s+.063,.141,3.218,-.184,.208,CAP)
    w.block(-25.16,-23.387,.009,.187,-.247,1.534,COOL)
    w.block(-25.16,-23.387,.004,.082,1.534,1.987,IVORY)
    # Double cantilever. The short return of the two banks of horizontal
    # blades aligns with the courses on the south face.
    w.stone(-18.944,-15.223,.012,6.947,-6.282,1.267,10,2)
    # The return slab meets the sloping edge. Trim its overlap instead
    # of letting the horizontal slab cross the first couple of panes.
    w.block(-19.021,-15.086,6.839,7.165,-3.862,1.812,IVORY)
    w.block(-15.086,-6.622,6.849,7.165,1.018,1.812,IVORY)
    corner=7.165+(BELT-7.165)*(LEFT+1.857-223.584)/(267.709-223.584)
    w.strip(-18.907,-15.086,7.165,12.321,-1.857,3,(9.571,))
    w.strip(-15.086,-8.953,corner,12.321,-1.857,4,(9.571,))
    w.block(-18.983,-8.927,12.07,12.328,-2.04,.877,COOL)
    projection=2.85  # Estimated overhang beyond the blade noses.
    w.block(-18.951,-18.697,12.315,24.786,-1.281,projection,IVORY)
    w.block(-18.968,-18.691,7.132,12.315,-1.868,.357,JOINT)
    frame(w,-18.697,WALL+3.719,12.321,24.794,projection,back=LEFT-223.582,
          trim=(-18.697,WALL+1.043))
    # Deep reveal visible from the west walk (MOV_3703).
    w.block(-15.284,-15.038,.019,6.968,-6.596,1.096,COOL)
    # The horizontal seams turn into the reveal, with a clear view
    # along the underside. No vertical fins against the return wall.
    for j in range(1,10):
        y=.019+7.02*j/10
        w.block(-15.03,-15.024,y-.005,y+.005,-6.48,1.085,STONE)
    w.block(-18.88,-18.812,7.132,CROWN,-1.926,.968,COOL)


def core(g):
    # A shadowed shell and continuous underside stop sight lines through
    # two walls. Only structure visible from the exterior is represented.
    w=Wall(g,0.,WALL,0,1)
    w.block(224.615,380.289,-.152,.012,-36.28,-.006,JOINT)
    # Intersect the roof, soffit, floor slabs, and non-walkable backing
    # with the same two roof outlines. A half-height strip at the south
    # return would be visible from both the fountain and the track.
    for x0,x1,z0,z1,low in (
            (223.34,SC_JOINT,-47.55,-8.732,False),
            (SC_JOINT,SC_RETURN,-47.55,SC_RECESS,True),
            (SC_RETURN,381.56,-47.55,-8.732,True)):
        g.low_wing=low
        a,b=z0-WALL,z1-WALL
        w.block(x0,x1,22.983,23.078,a,b,SOFFIT)
        if x0>=SC_JOINT:
            # The original western fascia is retained in the base mesh.
            w.block(x0,x1,23.078,24.05,a,b,COOL)
            w.block(x0,x1,24.05,24.084,a,b,JOINT)
            for z in (a,b):
                w.block(x0,x1,24.036,24.12,z-.06,z+.06,CAP)
                w.block(x0,x1,23.304,23.332,z-.031,z+.031,DARK)
        if a<-7.272:
            w.block(max(x0,230.47),min(x1,374.925),.004,22.982,max(-31.054,a),min(b,-7.272),DARK)
        for j,y in enumerate((4.471,9.843,14.013,19.724)):
            end=min(b,-8.22 if j==0 else -3.316)
            if a<end:w.block(max(x0,228.473),min(x1,379.374),y-.228,y,max(a,-35.352),end,JOINT)
    g.low_wing=False
    # The south gallery is lower than the screened volume behind.
    # Keep the latter independent from the flat roof to the east.
    recess=SC_RECESS-WALL
    w.block(SC_JOINT,SC_RETURN,hall_height(CROWN)-.06,SC_CREST,recess,recess+.291,DARK)
    w.block(SC_JOINT,SC_RETURN,SC_CREST-.092,SC_CREST+.061,recess,1.082,DARK)
    w.seam(SC_JOINT,SC_RETURN,SC_CREST+.063,1.005,.141,.057,CAP)
    w.block(SC_JOINT+.18,SC_RETURN-.113,SC_CREST+.061,SC_CREST+1.526,recess+.033,-1.348,JOINT)
    w.block(SC_JOINT+.15,SC_RETURN-.084,SC_CREST+1.526,SC_CREST+1.571,recess+.032,-1.318,CAP)
    w.block(SC_JOINT-.389,SC_JOINT,SC_CREST,24.053,recess,1.262,JOINT)
    # Dark closure above the lower wing and below the ledge of the high return.
    w.block(SC_RETURN-.023,SC_RETURN+.013,hall_height(CROWN),hall_height(24.08),recess,1.059,DARK)
    w.block(SC_JOINT,SC_RETURN,14.84,15.015,recess,1.003,SOFFIT)
    w.block(SC_JOINT,SC_RETURN,9.01,9.15,recess,.462,JOINT)
    w.block(225.134,379.349,7.335,7.521,-35.362,-29.793,SOFFIT)
    for z in (-43.171,-39.611,-35.291,-30.981,-26.669,-23.134):
        g.column(226.944,z,.25,.014,22.9)
    for x in range(273,372,8):
        g.column(x,BACK+2.993,.26,.014,hall_height(22.812) if x>SC_JOINT else 22.812)
    w.block(226.025,227.39,.002,7.061,-5.33,-5.027,COOL)


def install(doc,extra):
    g=Skin()
    for part in (core,east,ramp_front,northwest,south_frames,sunroom,lobby,west):
        g.north_side=part is northwest
        part(g)
    g.apply(doc,extra)
    from gymcourt69 import pool_plan
    pool_plan(doc)
