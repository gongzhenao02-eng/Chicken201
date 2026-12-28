"""15F / 15G and shared construction details for the two residence courts.

本科生宿舍 00:28–00:37 fixes the two staggered study rooms, the
planting strip and the red upper end bays. IMG 3855–59 supplies the open
arcade. 3862–78 shows analogous door, stair and glazing details, not the
position of another entrance here. Dimensions are estimates in Web metres.
"""
from math import cos, pi, sin
import numpy as np

# The upper storeys keep their footprint. The ground beneath them is a
# colonnade, open at the ends and at the through bays, with discrete
# enclosed lobbies. Liner is the inner edge of the covered walk.
F_EDGE,G_EDGE = -128.345,-144.123
F_WALL,G_WALL = -126.58,-146.00
F_LINER,G_LINER = -122.96,-148.77
F_FRONT,G_FRONT = -136.60,-134.08
INSET=.82
F_DOOR='door:undergraduate-student-residence-courtyard-iii-north-1h74caa'
G_DOOR='door:undergraduate-student-residence-courtyard-iv-south-1ib6674'
F_X,G_X=88.072,93.224923913
F_EXTENT=(86.15,97.99)
G_EXTENT=(61.45,72.26)
G_LOBBY=(87.294,109.814)
F_BAY=(119.49,7.21)
G_BAY=(131.52,6.88)
# East limits follow the existing jambs on the opposite elevations.
# Each opening continues right across to the neighbouring courtyard.
F_OPEN=((51.433,64.57,-114.59),(99.293,109.529,-114.429))
G_OPEN=((57.736,60.814,-157.553),(109.814,121.606,-157.426))
F_COLS=(31.63,38.12,45.2,52.28,59.36,66.44,73.52,80.60,101.84,108.92,116.,122.46)
G_COLS=(45.13,51.38,58.26,75.42,81.79,87.78,98.05,104.81,111.,117.96,124.83,131.68,134.41)
FRONT=tuple((x,F_EDGE+.28) for x in F_COLS)+tuple((x,G_EDGE-.28) for x in G_COLS)
INNER=tuple((x,F_LINER-.41) for x in (31.63,45.2,52.28,59.36,80.60,101.84,108.92,116.,122.46))+\
      tuple((x,G_LINER+.38) for x in (45.13,51.38,58.26,75.42,81.79,111.,117.96,124.83,131.68,134.41))
REAR=tuple((x,back+offset) for openings,xs,offset in ((F_OPEN,F_COLS,-.34),(G_OPEN,G_COLS,.34))
           for x0,x1,back in openings for x in xs if x0+.4<x<x1-.4)
COLUMNS=FRONT+INNER+REAR
# Lower tree frames and the upper leaf displays have separate prototypes.
# Keep matching coordinates, including for the evergreen at the east end.
REMOVE_TREES=(105.19,109.35,112.702,100.963,85.602,121.812,123.21,80.29)
OLD_RED=('fwRed7x107x38b1t1','fwRed7x98x38b1t1','fwRed11x169x38b1t1',
         'fwRed17x265x38b1t1','fwRedEntryDrain','fwRedApron','fwRedEntryCanopy')
BEDS=((98.8,-138.4,104.4,-130.4),(106.8,-138.4,134.4,-130.4),
      (99.6,-144.,113.2,-141.2),(116.,-144.,134.4,-141.2),
      (74.,-144.,87.2,-141.2),(74.,-138.4,84.4,-132.4),
      (44.4,-142.8,60.,-134.),(44.4,-132.8,72.4,-130.4))
# Short openings at the walk-throughs and either side of the hydrant.
HEDGES=((99.9,107.2,-143.12),(109.2,113.1,-143.12),(116.15,133.7,-143.12),
        (74.3,82.05,-143.12),(99.4,103.98,-131.26),(107.,112.1,-131.26),
        (113.4,122.3,-131.26),(45.2,58.28,-143.23),(74.1,83.8,-133.3))
STEEL='9ba6a8'
SEAL='414d53'
ALLOY='c0c6c5'
RED='a42b3d'
FOLD='852635'
JOINT='5f1b28'


def reshape(doc,binary):
    """Replace the projecting solid aprons with the recessed back walls.

    Keep all 688 regional root IDs and the addresses of every glazed
    primitive. Other elevations can share the same indexed glass sheet.
    """
    from .envelope import mesh_writer
    from . import east_court as east
    put=mesh_writer(doc,binary)
    # Each low mesh owns one rectangular receiving wall. Retain it only
    # behind a glazed pavilion, the G lobby or its stair. No wall or
    # glass belongs between the free columns.
    # Discard only the apron, its lid and its continuous red outer skirt.
    for i,wing,left,right,z in (
            (631,'F',F_EXTENT[0]+.433,F_EXTENT[1]-.433,F_WALL-.28),
            (701,'G',G_LOBBY[0],101.84,G_WALL-2.07),
            (702,'G',101.84,G_LOBBY[1],G_WALL-2.07),
            (703,'G',G_EXTENT[0]+.433,G_EXTENT[1]-.433,G_WALL+.28),
            (592,'B',east.B_EXTENT[0]+.433,east.B_EXTENT[1]-.433,east.B_WALL-.28),
            (667,'C',east.C_EXTENT[0]+.433,east.C_EXTENT[1]-.433,east.C_WALL+.28)):
        node=doc['nodes'][i]
        assert node['name'].startswith('Low entrance pavilion')
        assert node['extras']['Campus group'].startswith('15'+wing+' ')
        mesh=doc['meshes'][node['mesh']]
        wall,=[p for p in mesh['primitives'] if
               doc['materials'][p['material']]['name']=='DKU Residence | recess backing']
        assert doc['accessors'][wall['attributes']['POSITION']]['count']==4
        half=(right-left)*.5
        if wing in 'FB':half=-half
        node['translation']=[(left+right)*.5,2.08,z]
        node['scale']=[1.,1.,1.]
        corners=np.array([[-half,-2.048,0],[half,-2.048,0],[half,2.,0],[-half,2.,0]],'<f4')
        wall['attributes']['POSITION']=put(corners,'VEC3',True)
        mesh['primitives']=[wall]

    def read(i,kind,width,component):
        a=doc['accessors'][i]
        v=doc['bufferViews'][a['bufferView']]
        stride=width*np.dtype(kind).itemsize
        assert a['componentType']==component and v.get('byteStride',stride)==stride
        off=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(binary,kind,a['count']*width,off).reshape(-1,width).copy()

    banks={'F':(629,634,638,639,640,643),'G':(699,705,710,711,712,715),
           'B':(590,597,601,602,603,604,605,606),'C':(665,669,673,674,675,676,677,678)}
    for wing,i in ((wing,i) for wing,ids in banks.items() for i in ids):
        node=doc['nodes'][i]
        south=wing in 'GC'
        side=1 if south else -1
        edge,openings={'F':(F_EDGE,F_OPEN),'G':(G_EDGE,G_OPEN),
                       'B':(east.B_EDGE,east.B_OPEN),'C':(east.C_EDGE,east.C_OPEN)}[wing]
        assert node['extras']['Campus group'].startswith('15'+wing+' ')
        scale,at=np.array(node['scale']),np.array(node['translation'])
        assert 'rotation' not in node and 'matrix' not in node
        for part in doc['meshes'][node['mesh']]['primitives']:
            a=part['attributes']
            original=read(a['POSITION'],'<f4',3,5126)
            p=original*scale+at
            idx=read(part['indices'],'<u2',1,5123).reshape(-1,3)
            m=doc['materials'][part['material']]['name']
            t=p[idx].mean(1)
            x,y,z=t.T
            offset=(z-edge)*side
            remove=np.zeros(len(idx),bool)
            if i in (639,640,711,712,602,603,674,675):
                # These meshes also own upper lounges on the other side.
                remove=(y<4.30)&(offset>-.22)
            elif i in (638,710,601,673) or (i in (629,699,590,665) and ('backing' in m or m=='Glass')):
                # Remove the court-facing glass, infill and old short returns.
                # Keep the slab above and the active side-door vestibules.
                if wing=='C':
                    # The C wing has a jog at the short link by the track.
                    # Keep the track-facing end and its own door assembly.
                    remove=(x<246.805)&(z>east.C_LINER+.04)
                    mask=p[:,0]<174.
                    p[mask,2]=np.minimum(p[mask,2],east.C_LINER)
                elif wing=='G':
                    remove=z>G_LINER+.04
                else:
                    remove=offset>(-.345 if wing=='B' else -.245)
                    # Move the ends of the two side walls to the inner
                    # column line. The wall by door 44 stays in place.
                    p[:,2]=np.maximum(p[:,2],F_LINER if wing=='F' else east.B_LINER)
                for lo,hi,back in openings:
                    # Trim the bottom rail, glass and backing at the same
                    # rear jamb. A single old backing quad can span several
                    # bays. Shorten that quad without moving the next jamb.
                    tri=p[idx]
                    flat=np.max(abs(tri[:,:,2]-back),axis=1)<.224
                    span=flat&(np.ptp(tri[:,:,0],axis=1)>hi-lo+.38)
                    if np.any(span):
                        ids=np.unique(idx[span])
                        if x[span].mean()<(lo+hi)*.5:
                            p[ids,0]=np.minimum(p[ids,0],lo)
                        else:
                            p[ids,0]=np.maximum(p[ids,0],hi)
                    remove|=flat&~span&(x>lo+.032)&(x<hi-.032)
                tri=p[idx]
                remove|=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)<1e-8
            elif wing in 'BC':
                remove=east.upper_cut(i,m,p,idx,x,z)
            elif i in (634,705):
                # Keep limestone cladding, but give the original opaque
                # cement backing a metre of depth behind the clear sash.
                if 'cement' in m:
                    recess(p,idx,edge,side*1.19)
            elif 'glazing' in m:
                remove=abs(offset-.06)<.006
            if remove.any():
                assert (~remove).any(),(i,m)
                part['indices']=put(idx[~remove].ravel(),'SCALAR')
            if not np.allclose(p,original*scale+at,rtol=0,atol=.000001):
                a['POSITION']=put(((p-at)/scale).astype('<f4'),'VEC3',True)


def recess(p,idx,edge,depth):
    """Only inset the backing sheet, leaving adjacent end walls intact."""
    flat=np.all(abs(p[idx,2]-edge)<.003,axis=1)
    vertices=np.unique(idx[flat])
    assert len(vertices) and not np.intersect1d(vertices,idx[~flat]).size
    p[vertices,2]-=depth


def place_tree(table):
    # The west wall of G now meets a 1.45 m paved return. Set the small
    # tree back into the adjacent garden before baking its contact shadow.
    for row in table['canopy0']:
        if (row[0],row[2])==(60.834,-137.209):
            row[0],row[2]=57.6,-140.8


def register(rules):
    table=rules['iris']['campus']
    place_tree(table)
    def remove(k,test):
        table[k][:]=[r for r in table[k] if not test(r[0],r[2])]
    # Delete these specific misplaced instances; identical props at other
    # residence entrances and cycle parking on the service drive stay put.
    for k in ('rack','bicycle','parcel'):
        remove(k,lambda x,z:98.6<x<108. and -139.1<z< -137.5)
    for k in OLD_RED:remove(k,lambda x,z:60.<x<135. and -143.<z< -133.)
    # Both of the old gallery strips project out onto the former lawn.
    # The new columns are on the actual structural line instead.
    for letter in 'FG':
        table['fw59Gallery'+letter].clear()
    # Exchange only the matching face's generic deep reveals. The old
    # stone openings and operable sashes remain part of the shared GLB.
    for k in ('fwFineReveal8x11','fwFineReveal9x11'):
        remove(k,lambda x,z:(31.<x<124. and abs(z-F_EDGE+.06)<.005) or
                             (44.<x<135. and abs(z-G_EDGE-.06)<.005))
    for k in ('fwLime','canopy4','canopy0'):
        remove(k,lambda x,z:x in REMOVE_TREES and -141.<z< -129.)
    remove('fw43Root0',lambda x,z:81.<x<122. and -142.<z< -132.)
    for k in ('grass','v41Meadow57Sward','v41Meadow57Sorrel','v41Meadow57Liriope'):
        remove(k,lambda x,z:43.<x<135. and -146.<z< -127. and
               not any(a+.36<x<b-.36 and c+.36<z<d-.36 for a,c,b,d in BEDS))
    # Replace the old detached planter top and high-backed seat with the
    # long low bench against the planting, visible in IMG_3855 and 3859.
    remove('bed2',lambda x,z:abs(x-83.178)<.01 and abs(z+138.751)<.01)
    remove('bench',lambda x,z:abs(x-86.049)<.01 and abs(z+138.751)<.01)
    for k,x,z in (('fwDirectory',98.51,-142.86),('fw48Way1',98.51,-142.86),
                  ('fwHydrant',108.22,-143.15)):
        for row in table[k]:
            if 82.<row[0]<109. and -144.<row[2]<-136.:
                row[0],row[2]=x,z

    # Keep the room, save ID and door width. Translate both interaction
    # planes along their original normals with the glass. The destination
    # and the thin strip on the ground must not stay on the retired wall.
    for key,front in ((F_DOOR,F_FRONT+INSET),(G_DOOR,G_WALL)):
        door=next(d for d in rules['doors'] if d['id']==key)
        x,_,old=door['localAnchor']
        if abs(front-old)<.001:continue
        assert door['model'] is None and abs(old-(-137.286 if key==F_DOOR else -142.578))<.001
        for field in ('sill','worldSill','trigger','outside'):
            p=door[field]
            p['y']+=(front-old)*rules['meterScale']
            p['north']-=front-old
        door['localAnchor'][2]=front
        rules['targets'][key]['y']=door['outside']['y']
        strip,=[p for p in rules['scenes']['campus']['boxes']['638c89']
                if abs(p[0]-x)<.001 and abs(p[2]-old)<.53]
        strip[2]+=front-old


def ground_masks(grass,road):
    from PIL import Image
    turf,tar=np.array(grass),np.array(road)
    def set_rect(a,c,b,d,value=0):
        i,j=np.rint(1024+np.array((a,b))*2.5).astype(int)
        k,l=np.rint(768+np.array((c,d))*2.5).astype(int)
        turf[k:l,i:j]=value
        tar[k:l,i:j]=0
    # The footpath is a continuous pale strip. It opens onto a broad
    # threshold between the two doors, then bends round the west lobby.
    set_rect(43.6,G_LINER,135.2,F_LINER)
    set_rect(30.8,-129.6,43.6,F_LINER)
    for lo,hi,back in F_OPEN:set_rect(lo,F_LINER,hi,back+.8)
    for lo,hi,back in G_OPEN:set_rect(lo,back-.8,hi,G_LINER)
    for box in BEDS:set_rect(*box,255)
    return Image.fromarray(turf),Image.fromarray(tar)


def courtyard_trunks(grid,anchor,scale,table):
    """Restore tree footprints on the first map after cutting the arcades.

    Use the loaded map's radii from outdoor107, including the clearance
    for the player. Keep this limited to the two courts and their joint.
    """
    u,v,e,s=anchor
    for key,rows in table.items():
        if not key.startswith('canopy'):continue
        for x,_,z,size,_ in rows:
            if not (29<x<137 and -147<z< -123 or 169<x<248 and -158<z< -131 or
                    139<x<168 and -144<z< -120):continue
            radius=(.29+min(.225,max(.09,.112*size)))*scale
            i,j=u+(x-e)*scale,v+(z-s)*scale
            lo,top=int(np.ceil(i-radius)),int(np.ceil(j-radius))
            hi,bottom=int(i+radius)+1,int(j+radius)+1
            area=grid[top:bottom,lo:hi]
            area[(np.arange(lo,hi)-i)**2+(np.arange(top,bottom)[:,None]-j)**2<=radius**2]=0


def collision(grid,anchor,scale):
    u,v,e,s=anchor
    i0,i1=np.rint(u+(np.array([29.,137.])-e)*scale).astype(int)
    j0,j1=np.rint(v+(np.array([-159.,-112.])-s)*scale).astype(int)
    x=e+(np.arange(i0,i1)[None,:]-u)/scale
    z=s+(np.arange(j0,j1)[:,None]-v)/scale
    a=grid[j0:j1,i0:i1]
    # Only clear the old projecting fronts and the misregistered row
    # of objects. Do not clear the side streets or any neighbouring room.
    a[(x>29.75)&(x<124.26)&(z>=-130.81)&(z<F_LINER-.32)]=1
    a[(x>43.2)&(x<136.25)&(z>G_LINER+.32)&(z<=-141.1)]=1
    for openings,liner in ((F_OPEN,F_LINER),(G_OPEN,G_LINER)):
        for lo,hi,back in openings:
            through=(z>min(liner,back)-1.)&(z<max(liner,back)+1.)
            a[(x>lo+.31)&(x<hi-.31)&through]=1
    a[(x>60.3)&(x<111.04)&(z> -141.2)&(z< -129.4)]=1
    a[(x>118.8)&(x<124.36)&(z> -139.)&(z< -129.3)]=1
    a[(x>G_LOBBY[0]-.28)&(x<G_LOBBY[1]+.28)&(z<G_WALL+.27)&(z>G_LINER-.3)]=0
    for (lo,hi),side,front,wall in ((F_EXTENT,-1,F_FRONT,F_LINER),(G_EXTENT,1,G_FRONT,G_LINER)):
        inner=(x>lo+.81)&(x<hi-.81)
        stop=np.where(inner,front-side*INSET,front)
        a[(x>lo-.25)&(x<hi+.25)&(side*(z-wall)>-.1)&(side*(z-stop)<.27)]=0
    # Round pillars, not a solid barrier, support the projecting slab.
    for px,pz in COLUMNS:
        a[(x-px)**2+(z-pz)**2<.588**2]=0
    for px,pz,rx,rz in ((98.51,-142.86,.56,.36),(108.22,-143.15,.39,.37),
                        (81.58,-138.14,2.87,.48),
                        (76.74,-136.84,.54,.54),(82.795,-135.631,.48,.48),
                        (79.64,-133.58,.35,.35),(117.96,-136.59,.42,.42)):
        a[(abs(x-px)<rx)&(abs(z-pz)<rz)]=0


def glass(f,x0,x1,bottom,top,z,tint='d9edea',batch='Lobby'):
    from mesh83 import face
    face([f.p(x,y,z) for x,y in ((x0,bottom),(x1,bottom),(x1,top),(x0,top))],
         tint,'L_CourtGlass_'+batch,2)


def curtain(f,left,right,door=None):
    """Full-height panes in a continuous receiving channel at local z=0."""
    def screen(a,b):
        if b-a<.08:return
        n=max(1,round((b-a)/1.46))
        glass(f,a,b,.122,4.075,0)
        for j in range(n+1):
            x=a+(b-a)*j/n
            f.box(x,.085,-.011,.075,4.02,.131,SEAL)
            f.box(x,.09,.066,.047,4.012,.028,ALLOY,layer='M')
        f.box((a+b)*.5,1.073,.012,b-a,.027,.046,'b3c1c2',layer='M')
        # Sparse small dots on the contrast strip in front of the stairs.
        count=max(1,round((b-a)/.39))
        for j in range(count):
            f.rect(a+(b-a)*(j+.5)/count,.027,.075,.032,1.107,'ccd4cd','F')
    f.box((left+right)/2,4.056,-.022,right-left,.148,.184,'627177',ALLOY)
    if door is None:
        screen(left,right)
        spans=((left,right),)
    else:
        spans=((left,door-1.171),(door+1.171,right))
        for a,b in spans:screen(a,b)
        glass(f,door-1.158,door+1.158,.066,4.05,0,'e2f1ed')
        # Fixed sidelights and a slender central meeting stile. The pulls
        # sit in front of the glass rather than coplanar with the jambs.
        for x in (-1.15,0.,1.15):
            f.box(door+x,.041,.051,.078 if x else .055,3.993,.106,ALLOY)
        for y,h in ((.049,.114),(2.69,.097),(2.833,.151)):
            f.box(door,y,.036,2.34,h,.164,'b2babc',ALLOY)
        for s in (-1,1):
            x=door+s*.19
            f.post(x,.187,.703,1.056,.023,'d6d9d6',8,layer='M')
            for y in (.772,1.685):
                f.box(x,y,.135,.038,.039,.103,STEEL,layer='M')
            f.box(door+.93*s,1.11,.071,.374,.053,.021,ALLOY,layer='M')
        f.box(door,2.792,.145,.386,.112,.091,SEAL,layer='M')
        f.box(door,.003,.365,2.296,.042,.65,'616767','4b5152')
        for j in range(10):f.rect(door,.091+j*.058,2.29,.012,.047,'737977','F')
        f.box(door,.01,.821,3.10,.02,.158,'575d59','515653',layer='M')
        for j in range(28):
            f.rect(door-1.473+.109*j,.821,.051,.152,.032,'a3a7a2','F')
    for a,b in spans:
        f.box((a+b)*.5,.008,-.013,b-a,.126,.198,'78807d','a6aeac')


def stairs(f,x,z,side,width=1.315,ceiling=3.994,floor=.067):
    # Two parallel flights and a common landing. Clip the return rails
    # to the soffit, including their uprights, under the open roof louvres.
    run=12*.291
    climb=(ceiling-floor)/2
    rise=climb/12
    pitch=width+.081
    rail=width*.5-.033
    guard=1.022
    for level in range(2):
        g=f.sub(x,z-pitch*level,0. if side*(1-2*level)>0 else pi)
        base=floor+level*climb
        for j in range(12):
            y=base+j*rise
            u=(j-5.5)*.291
            g.box(u,y,0,.293,rise+.004,width,'8b9490','c7c5bc',layer='M')
            g.box(u-.128,y+rise,0,.035,.008,width+.003,'d6d3c3',layer='F')
        for s in (-1,1):
            g.beam((-run/2,base-.044,s*rail),(run/2,base+climb-.044,s*rail),
                   .081,'7b8281',.158)
            for h in (.272,.511,.747,guard):
                main=h==guard
                length=min(1.,(ceiling-base-h-.018)/climb)
                g.beam((-run/2,base+h,s*rail),(run*(length-.5),base+h+length*climb,s*rail),
                       .044 if main else .017,'ccd0c8' if main else 'abb4b3',layer='L' if main else 'F')
            for j in range(0,12,2):
                u=(j-5.5)*.291
                y=base+(j+1)*rise
                g.box(u,y,s*rail,.032,min(guard-rise*.5,ceiling-y),.032,'afb7b4',layer='M')
        g.beam((-run/2,base-.087,0),(run/2,base+climb-.087,0),width-.04,'737e7c',.135)
    # The return ends on a real slab, behind the upper reveal.
    f.box(x-side*2.376,ceiling-.208,z-pitch,1.272,.208,width+.042,'9ca2a0',base=True)
    level=floor+climb
    landing=2*width+.081
    f.box(x+side*(run/2+.651),level-.197,z-pitch/2,1.31,.197,landing,'999f9e','c6c8bd',base=True)
    end=x+side*(run/2+1.263)
    for s in (-1,1):
        edge=z-pitch/2+s*(pitch/2+rail)
        f.box(end,level,edge,.042,guard,.042,ALLOY,layer='M')
        f.box(end-.632*side,level+guard-.02,edge,1.264,.046,.047,ALLOY)
    for h in (.272,.511,.747,guard):
        f.box(end,level+h-.02,z-pitch/2,.044,.038,landing-.05,ALLOY,layer='M')
    f.box(end,level,z-pitch/2,.035,guard,.035,ALLOY,layer='M')


def shaded_floor(f,xs,zs,y,color,light):
    """Interpolate a baked falloff on the paving, with no floating decals."""
    from mesh83 import face
    x,z=np.meshgrid(sorted(xs),sorted(zs))
    scale=np.rint(100*light(x,z)).astype(int)*.01
    points=[[f.p(a,y,b) for a,b in zip(row,depth)] for row,depth in zip(x,z)]
    for j in range(1,len(z)):
        a,b=points[j-1],points[j]
        m,n=scale[j-1],scale[j]
        for i in range(1,len(a)):
            face([a[i-1],b[i-1],b[i],a[i]],color,f.layer,
                 shade=(m[i-1],n[i-1],n[i],m[i]))


def paving(f,x0,x1,start,end,columns,cores):
    """Keep the joints continuous at the transition into a through bay."""
    lo,hi=sorted((start,end))
    xs={x0,x1}
    zs={lo,hi}
    nearby=[(x,z) for x,z in columns if x0-1.1<x<x1+1.1 and lo-1.1<z<hi+1.1]
    for x,z in nearby:
        for v in (-1.15,-.598,-.302,0.,.302,.598,1.15):
            if x0+.01<x+v<x1-.01:xs.add(x+v)
            if lo+.01<z+v<hi-.01:zs.add(z+v)
    for a,c,b,d in cores:
        for v in (-.86,-.24,0.,.24,.86):
            for x in (a,b):
                if x0+.01<x+v<x1-.01:xs.add(x+v)
            for z in (c,d):
                if lo+.01<z+v<hi-.01:zs.add(z+v)
    def light(x,z):
        # Cover falls away smoothly outside each contact footprint.
        distance=np.full_like(x,10.)
        for px,pz in nearby:
            distance=np.minimum(distance,np.hypot(x-px,z-pz)-.33)
        for a,c,b,d in cores:
            distance=np.minimum(distance,np.hypot(x-np.clip(x,a,b),z-np.clip(z,c,d)))
        return 1.-.72*np.exp(-np.maximum(0.,distance)/.238)
    shaded_floor(f,xs,zs,.026,'85888b',light)


def covered_walk(f,x0,x1,start,end,columns,cores,outer=False):
    """A clear span below the concrete slab, with a ribbed metal soffit."""
    depth=abs(end-start)
    width=x1-x0
    z=.5*(start+end)
    x=.5*(x0+x1)
    # Shade is on the soffit and ground, never on an upright proxy.
    # loop83 shades the metal ribs and paving joints at these elevations.
    # Use one continuous surface across the columns and the through bays.
    f.box(x,4.181,z,width,.108,depth,'656c70',base=True)
    paving(f,x0,x1,start,end,columns,cores)
    if outer:
        f.box(x,4.117,start,width,.171,.159,'7e8485','a1a6a7',base=True)
        f.box(x,4.06,start,width,.055,.142,'313938')
    count=max(1,round(width/7.))
    for j in range(count):
        px=x0+(j+.5)*width/count
        f.box(px,4.118,z,1.032,.071,.161,'444b4b',base=True,layer='M')
        f.diffuser(px,4.103,z,.981,.112)


def arcade(f,left,right,edge,liner,openings,columns=COLUMNS):
    """Hold up the residential wing without sealing the space below it."""
    side=1 if edge>liner else -1
    slots=[(lo,hi,back) for lo,hi,back in openings if left<=lo<hi<=right]
    banks=zip([left]+[b for a,b,z in slots],[a for a,b,z in slots]+[right])
    # Shared wall segments prevent a hard shadow break across a threshold.
    cores=[(a,liner,b,liner) for a,b in banks if b-a>.01]
    cores.extend((x,min(liner,back),x,max(liner,back))
                 for lo,hi,back in slots for x in (lo,hi))
    covered_walk(f,left,right,edge,liner,columns,cores,True)
    def core(a,b):
        if b-a<.01:return
        x=(a+b)/2
        # Only the stair/service cores stop the view. The side facing
        # the walk sits a full structural bay behind the first columns.
        f.box(x,.011,liner-side*.087,b-a,4.266,.174,'596065')
        wall=f.sub(x,liner,0 if side>0 else pi)
        liner_panels(wall,b-a)
        if b-a>5.:
            x=a+.37*(b-a)
            f.box(x,.04,liner+side*.036,1.85,2.762,.081,'30393c')
            for k in (-1,1):
                f.box(x+k*.437,.073,liner+side*.092,.856,2.61,.045,'495157')
                f.box(x+k*.105,.911,liner+side*.149,.038,.374,.052,'b7bdbc',layer='M')
    cursor=left
    for lo,hi,back in slots:
        core(cursor,lo)
        covered_walk(f,lo,hi,liner,back,columns,cores)
        for x,w in ((lo,-1),(hi,1)):
            f.box(x+.059*w,.006,(liner+back)/2,.118,4.284,abs(liner-back),'59646b')
            liner_panels(f.sub(x,(liner+back)/2,w*pi/2),abs(liner-back))
            f.box(x,.007,back,.238,4.27,.204,'969d9e')
        cursor=hi
    core(cursor,right)


def liner_panels(f,width):
    """Continue the recessed charcoal joints round the corner of each core."""
    from mesh83 import face
    f.box(0,.017,.013,width,.174,.035,'41494b','737979')
    f.box(0,.195,.009,width,.035,.023,'313a3f',layer='M')
    count=max(1,round(width/1.56))
    for i in range(1,count):
        x=(i/count-.5)*width
        face([f.p(x+dx,y,.007) for dx,y in ((-.01,.23),(.01,.23),(.01,4.17),(-.01,4.17))],
             '374248','M')
    for height in (1.525,2.801,4.066):
        face([f.p(u*width,height+y,.009) for u,y in ((-.5,0),(.5,0),(.5,.017),(-.5,.017))],
             '3c494d','M')


def glazed_stair(f):
    # Only the common entrance and stair core are glazed. Leave clear
    # passages under the building on both sides, including the red corner.
    left,right=G_LOBBY
    covered_walk(f,left,right,G_EDGE,G_WALL,COLUMNS,[(left,G_WALL,right,G_WALL)],True)
    g=f.sub(0,G_WALL)
    curtain(g,left,right,G_X)
    middle=(left+right)/2
    g.box(middle,.003,-1.043,right-left,.062,2.092,'707571','8f9996')
    g.box(middle,4.045,-1.026,right-left,.168,2.08,'626967',base=True)
    for x in (left,right):
        g.box(x,.025,-1.384,.154,4.21,2.77,'69777b')
    for x in (90.1,96.48,101.41):
        g.box(x,.076,-1.066,.183,4.012,1.923,'74807e')
        g.box(x+1.44,3.93,-1.172,2.66,.056,.168,'e3dec3',layer='M')
        g.diffuser(x+1.44,3.928,-1.172,2.61,.142)
    for x in (88.6,94.8,99.08):
        g.box(x,.124,-1.982,2.26,2.751,.091,'40525b')
        for u in (-1.13,0,1.13):g.box(x+u,.115,-1.911,.052,2.851,.062,STEEL,layer='M')
        g.box(x,2.861,-1.923,2.35,.073,.075,STEEL,layer='M')
    stairs(g,105.92,-.556,1,width=.91,ceiling=4.045)


def study_roof(g,half,depth,exposed):
    """00:30.89 and 00:32.23. The screen sits INSIDE a red fold.

    The leading apron is much broader than the two side returns.
    Stop the roof at the facade rather than clipping the first window.
    """
    g.box(0,4.162,-depth*.5,2*half+.032,.101,depth+.06,'852334','762432',base=True)
    apron,side,back=1.64,.63,.56
    width,length=2*(half-side),exposed-apron-back
    mid=-apron-length*.5
    cap='bd394b'
    g.box(0,4.251,-apron*.5,2*half+.044,.075,apron+.04,RED,cap)
    for s in (-1,1):
        g.box(s*(half-side*.5),4.251,mid,side+.034,.075,length,RED,cap)
    # The short link at the back crosses a break in the red edge.
    neck=1.84
    for s in (-1,1):
        g.box(s*(half+neck*.5)*.5,4.251,-exposed+back*.5,half-neck*.5,
              .075,back,RED,cap)
    g.box(0,4.253,-exposed+back*.5,neck,.046,back+.014,'505456','797f80')
    # Recessed grey screen with two wider bearers and finer cross rails.
    # Fine perforations come from loop83, so they converge at a distance.
    g.box(0,4.251,mid,width,.038,length,'3c4144','515867')
    for j in range(4):
        g.box(0,4.288,-apron-length*j/3,width,.024,.093 if j in (0,3) else .224,
              '7c8180','939695')
    for j in range(6):
        g.box((j/5-.5)*width,4.288,mid,.071,.027,length,'757b7d','8a8e91')
    for i in range(1,9):
        g.rect((i/9-.5)*2*half,-apron*.5,.014,apron,4.329,'902235','M')
    for s in (-1,1):
        for j in range(6):
            g.rect(s*(half-side*.5),-apron-j*length/5,side,.014,4.329,'902235','M')


def study_table(f,x,z,variation):
    """Furniture visible through the study room's courtyard glazing."""
    g=f.sub(x,z,layer='M')
    g.box(0,.773,0,2.88,.075,1.158,'b49371','e2c29c',base=True)
    for s in (-1,1):
        for v in (-.447,.447):
            g.box(s*1.298,.065,v,.062,.711,.066,'686e6d')
        g.box(s*1.298,.066,0,.064,.039,.964,'555b5e')
        g.box(0,.693,s*.494,2.742,.081,.044,'8d765e')
    g.box(0,.84,0,2.264,.094,.103,'636766','abb2ad')
    for u in (-.733,.733):
        for w in (-1,1):
            # Powder-coated sled legs with a slight rake to the backrest.
            offset=.82 if (u>0)==(w>0) else .956
            q=g.sub(u,w*offset,0 if w>0 else pi)
            seat=('43676b','495358','657479')[(variation+int(u>0)+2*w)%3]
            q.box(0,.484,0,.473,.072,.493,seat,base=True)
            q.beam((0,.526,.197),(0,.986,.283),.443,seat,.065)
            q.box(0,.975,.283,.443,.027,.07,seat)
            for side in (-.201,.201):
                q.beam((side,.079,-.19),(side,.503,-.139),.029,'545e60')
                q.box(side,.065,0,.031,.031,.412,'545e60')
                q.beam((side,.079,.193),(side,.506,.156),.029,'545e60')
    # Shallow fixtures suspended from the ceiling, kept clear of the glass.
    for u in (-1.,1.):
        g.box(u,3.213,0,.016,.79,.017,'666c69')
    g.box(0,3.13,0,2.478,.099,.168,'d6d5ca',base=True)
    g.diffuser(0,3.118,0,2.408,.137,reading=True)


def study_floor(room,span,length,desks,rows):
    """Bake the shadow of the desks, sled legs and skirting into the slab."""
    xs={-span*.5,span*.5}
    zs={0.,-length}
    for u in desks:
        for v in (-1.78,-1.29,-.733,0.,.733,1.29,1.78):
            if abs(u+v)<span*.5-.01:xs.add(u+v)
    for z in rows:
        for v in (-1.426,-.881,-.47,0.,.47,.881,1.426):zs.add(z+v)
    def light(x,z):
        shade=np.zeros_like(x)
        for u in desks:
            a=abs(x-u)
            for v in rows:
                b=abs(z-v)
                shade=np.maximum(shade,.43*np.exp(-.63*a**4-1.62*b**2)+
                                     .39*np.exp(-14*(a-.733)**2-16*(b-.875)**2))
        return (1-shade)*(1-.28*np.exp(-np.minimum(span*.5-abs(x),length+z)/.3))
    shaded_floor(room,xs,zs,.064,'b8ac96',light)


def study_room(room,half,length,door):
    """The red boxes are study spaces. The glazed stair is a separate bay.

    Furniture spacing is approximate. Keep the approach to existing
    portal 42 and its continuation into the residence free of furniture.
    """
    span=2*half-.86
    room.box(0,.006,-.034,span,.056,.068,'847e72','b8ac96')
    room.box(0,3.994,-length*.5,span,.115,length,'777c78',base=True)
    room.box(0,.052,-length+.162,span,3.956,.173,'b3b1a6')
    for s in (-1,1):
        room.box(s*(half-.435),.067,-length*.5,.053,3.925,length-.092,'90918c')
        room.box(s*(half-.413),.067,-length*.5,.062,.103,length-.096,'4d5755')
    center=-1.211 if door is not None and abs(door)>1 else 0.
    spacing=2.86 if door==0. else 1.809
    desks=(center-spacing,center+spacing)
    rows=(-1.955,-5.421)
    study_floor(room,span,length,desks,rows)
    for i,u in enumerate(desks):
        for row,z in enumerate(rows):
            study_table(room,u,z,i+row)
        # Rear writing boards and narrow trays. No ground-to-roof stairs.
        room.box(u,.992,-length+.287,3.113,1.485,.091,'677270')
        room.box(u,1.036,-length+.34,3.026,1.391,.027,'c6cfcb')
        room.box(u,.984,-length+.403,2.956,.044,.147,'757e7d')
    if door is not None:
        room.box(door,.06,-length+.321,2.262,2.86,.123,'414949')
        for s in (-1,1):
            room.box(door+s*.549,.077,-length+.404,1.06,2.787,.055,'606d6d')
            room.box(door+s*.109,1.017,-length+.445,.033,.344,.064,'bfc5c4')


def pavilion(f,bounds,front,wall,edge,side,door=None):
    """Red study room with a recessed glazed facade, open arcade alongside."""
    from mesh83 import face
    left,right=bounds
    mid=(left+right)/2
    g=f.sub(mid,front,0 if side>0 else pi)
    depth=abs(front-wall)
    half=(right-left)*.5
    opening=None if door is None else (door-mid)*side
    # Structural red is limited to the two end walls and visor. A tall
    # entrance cut has no waist-high red panel below the glass.
    for s in (-1,1):
        g.box(s*(half-.216),.009,-depth*.5,.432,4.182,depth,RED,FOLD)
        g.box(s*(half-.414),.064,-INSET*.5,.055,3.679,INSET,FOLD)
        g.box(s*(half-.021),.017,-depth*.5,.041,.167,depth,'7b2630')
        n=round(depth/1.257)
        # The side is a continuous powder-coated return. Only its narrow
        # reveals take a darker colour. Don't tile it with different reds.
        for k in range(1,4):
            h=k*1.021+.032
            g.box(s*(half-.216),h,0,.432,.013,.011,JOINT,layer='M')
            face([g.p(s*(half+.009),h+v,z) for v,z in
                  ((0,0),(.017,0),(.017,-depth),(0,-depth))],'7b2031','M')
        for i in range(1,n):
            face([g.p(s*(half+.013),y,-i*depth/n+dz) for dz,y in
                  ((-.009,.174),(-.009,4.158),(.009,4.158),(.009,.174))],'7b2031','M')
    g.box(0,3.737,-.466,2*half,.488,.941,RED,FOLD,base=True)
    g.box(0,3.687,-.412,2*half-.838,.056,.842,'862331',base=True)
    study_roof(g,half,depth,abs(front-edge))
    for i in range(1,9):
        g.box((i/9-.5)*2*half,3.744,.012,.014,.422,.013,JOINT,layer='M')
    room=g.sub(0,-INSET)
    curtain(room,-half+.44,half-.44,opening)
    # 3862–64: a slim darker transom behind the mullions and a flush
    # circular downlight in the red soffit above each pair of leaves.
    room.box(0,3.21,-.052,2*half-.89,.504,.086,'3f3336')
    room.box(0,3.18,-.05,2*half-.89,.038,.083,'292e33')
    for x in (-half*.56,half*.56):
        g.post(x,-.408,3.661,.031,.126,'c0c3ba',12,layer='M')
        g.diffuser(x,3.659,-.408,.152,.15)
    study_room(room,half,depth-INSET,opening)
    if opening:
        room.box(opening-1.296,1.185,.104,.172,.302,.077,'293f44','687474',layer='M')
        room.box(opening-1.296,1.388,.146,.092,.054,.015,'98cbb9',layer='F')


def upper(f,edge,side,banks,bay=None):
    """3859 shows groups of three shallow or deep aluminium window cases."""
    from mesh83 import face
    def joint_bed(a,b,h,t):
        # The stone modules have real 24 mm gaps. Close the joints from
        # behind without covering the glazing or projecting past the corner.
        if b-a>.001:
            face([f.p(x,y,edge) for x,y in ((a,h),(b,h),(b,t),(a,t))],'596065','L')
    for left,right,n,w in banks:
        pitch=(right-left)/n
        for j in range(n):
            x=left+(j+.5)*pitch
            a,b=x-pitch*.5,x+pitch*.5
            if bay and abs(x-bay[0])<bay[1]*.5:
                joint_bed(a,b,4.30,19.15)
                continue
            x0,x1=x-w*.5+.015,x+w*.5-.015
            joint_bed(a,x0,4.30,19.15)
            joint_bed(x1,b,4.30,19.15)
            for k in range(4):
                bottom=4.30 if k==0 else 8.19+4.95*(k-1)
                top=19.15 if k==3 else 5.36+4.95*k
                joint_bed(x0,x1,bottom,top)
            g=f.sub(x,edge,0 if side>0 else pi)
            depth=.675 if (j//3)%2==0 else .331
            # Silver return folds over the original shallow limestone lip.
            # Keep the operable leaf and its own transom in the GLB.
            span=w+.368
            reach=depth-.237
            offset=.237+.5*reach
            for k in range(3):
                h=5.34+4.95*k
                glass(g,-w*.5,w*.5,h,h+2.87,.061,'d3e8ef','Upper')
                # A deep jamb and partially drawn shades, behind the
                # adjacent operable sash, instead of an opaque blue card.
                # The interior is only seen from the court. One face for
                # each lining gives the reveal depth without hidden boxes.
                g.rect(0,-.535,w+.24,1.169,h+.018,'939895')
                g.rect(0,-.535,w+.24,1.169,h+2.853,'777e80')
                face([g.p(s*(w*.5+.105),h+v,-1.072) for s,v in
                      ((-1,-.045),(1,-.045),(1,2.951),(-1,2.951))],
                     ('354f55','405153','4a575b','37444c','56615d')[(j+2*k)%5],'L')
                for s in (-1,1):
                    face([g.p(s*(w*.5-.012),h+v,d) for v,d in
                          ((-.018,-1.1),(2.921,-1.1),(2.921,.05),(-.018,.05))],'717c7b','L')
                    g.box(s*(span*.5-.062),h-.056,offset,.124,2.984,reach,'92999f','bbc0c3')
                    g.box(s*(w*.5+.002),h-.027,.148,.062,2.906,.184,SEAL,layer='M')
                g.box(0,h+2.928,offset,span,.132,reach,'9da5af','c2c7ca',base=True)
                g.box(0,h-.19,offset,span,.134,reach,'949ca4','a6afb7',base=True)
                face([g.p(s*span,h+v,depth+.018) for s,v in
                      ((-.5,-.185),(.5,-.185),(.5,-.162),(-.5,-.162))],'606772','M')
                length=(.22,.50,.15,.78,.31)[(j*3+k)%5]
                if (j+k)%5:
                    cx=(w-length)*(.5 if j%2 else -.5)
                    face([g.p(cx+s*length,h+v,-.34) for s,v in
                          ((-.5,.091),(.5,.091),(.5,2.796),(-.5,2.796))],
                         '849396' if j%3 else '9c9d96','M')


def lounge(f,x,edge,side,width):
    """Upper corner bay projects from the stone, open below the soffit."""
    g=f.sub(x,edge,0 if side>0 else pi)
    half=width*.5
    low,top=4.30,18.83
    for s in (-1,1):
        # Keep the returns within the projection so no red can show
        # through the open joints of the adjacent end elevation.
        g.box(s*(half-.207),low,.834,.414,top-low,1.646,RED,'b83b46',base=True)
        g.box(s*(half-.414),low+.51,1.431,.059,top-low-1.15,.441,FOLD)
        for i in range(1,13):
            y=low+(top-low)*i/13
            g.box(s*(half-.207),y,1.661,.415,.015,.019,JOINT,layer='M')
            g.box(s*half,y,.844,.016,.015,1.624,JOINT,layer='M')
    for y,h in ((low,.719),(top-.686,.686)):
        g.box(0,y,.834,width-.804,h,1.646,RED,FOLD,base=True)
        for j in range(1,5):
            g.box((j/5-.5)*(width-.81),y,1.66,.018,h,.011,JOINT,layer='M')
    g.box(0,4.222,.83,width,.082,1.681,FOLD,base=True)
    g.box(0,top-.042,.743,width+.058,.069,1.912,RED,'bb3545')
    # Reception wall of the projecting bay hides the old flat windows.
    g.box(0,5.009,.324,width-.797,13.19,.074,'344752')
    for j in range(4):
        g.box((j-1.5)*(width-.811)/4,5.05,.41,(width-.95)/4,13.11,.026,
              ('374952','2a404b','415861','344851')[j])
    glass(g,-half+.41,half-.41,5.017,18.154,1.187,'cedee8','Corner')
    for j in range(5):
        u=(j/4-.5)*(width-.817)
        g.box(u,5.016,1.187,.081,13.143,.187,SEAL)
        g.box(u,5.016,1.285,.058,13.143,.039,'aab4b4')
    for y in (9.463,13.866):
        g.box(0,y-.165,.693,width-.872,.27,.934,'687276','a9abaa',base=True)
        g.box(0,y-.269,1.11,width-.87,.516,.096,'869499')
        g.box(0,y,1.234,width-.86,.073,.101,ALLOY)
    for y in (6.064,10.476,14.891):
        g.box(0,y,1.24,width-.82,.044,.038,STEEL)
        g.box(0,y+2.597,.8,width-.947,.063,.095,'c9c7b4',base=True,layer='M')


def garden_edge(f,a,c,b,d):
    """A slim granite cap on short blocks above an open drainage slot."""
    for x,z,turn,length in ((a,c,0,b-a),(b,c,pi/2,d-c),(b,d,pi,b-a),(a,d,-pi/2,d-c)):
        g=f.sub(x,z,turn)
        # Stop opposite runs at the inside of each mitre.
        start=.077 if turn in (pi/2,-pi/2) else -.077
        n=max(1,round(length/1.22))
        g.box(length/2,.085,0,length-2*start,.067,.154,'989794','c3c1b8',base=True)
        g.box(length/2,.008,.042,length-.148,.076,.038,'43443f',layer='M')
        for j in range(n):
            u=length*j/n
            g.box(u,.005,0,.213,.082,.131,'89887e',layer='M')
            if j:g.rect(u,0,.012,.154,.154,'62655f','M')


def bench(f):
    g=f.sub(81.58,-138.14)
    for j in range(6):
        x=(j-2.5)*1.036
        g.box(x,.018,0,.069,.409,.257,'646c6f')
        g.box(x,.386,0,.083,.048,.483,'58615e')
        g.box(x,.018,0,.142,.034,.326,'757c78',layer='M')
    for j in range(5):
        g.box(0,.431,(j-2)*.102,5.31,.069,.089,'74503d',
              ('996e50','9f7354','986d51')[j%3],base=True)


def shrubs(f,hedges=HEDGES):
    """Undulating broadleaf beds under the eaves, finer leaves up close."""
    from mesh83 import face
    rng=np.random.default_rng(3859)
    def leaf(x,h,z,angle,rise,reach,half,col):
        dx,dz=cos(angle),sin(angle)
        u,v=x+.54*dx*reach,z+.54*dz*reach
        y=h+rise*.72
        face([f.p(x,h,z),f.p(u-dz*half,y,v+dx*half),
              f.p(x+dx*reach,h+rise,z+dz*reach),f.p(u+dz*half,y,v-dx*half)],col,'F')
    sides=('374936','304437','344537','3d4f3d','344531')
    tops=('425640','4e6443','42553e','405344','516741')
    for a,b,z in hedges:
        n=round((b-a)/.276)
        prev=None
        for j in range(n+1):
            x=a+(b-a)*j/n
            scale=(.18,.72,.936,1.)[min(j,n-j,3)]
            crown=scale*(.741+.114*sin(x*2.336)+.078*sin(x*4.53)+rng.uniform(-.064,.092))
            w=scale*rng.uniform(.422,.591)
            centre=z+.069*sin(x*3.59)
            # Unequal shoulders at the two edges and a rounded, tapering
            # end. Smooth adjacent normals without smoothing the leaf tips.
            p=[f.p(x,wgt*crown+.023,centre+u*w) for u,wgt in
               ((-.57,0),(-.963,.44),(-.78,rng.uniform(.69,.904)),(-.23,1.),
                (.39,rng.uniform(.81,1.07)),(.93,.68),(.94,.36),(.55,0))]
            if prev:
                for k in range(7):
                    palette=sides if k in (0,1,5,6) else tops
                    face([prev[k],prev[k+1],p[k+1],p[k]],palette[(j//4+k//2)%5],'M',3)
            if j in (0,n):
                for k in range(1,7):face([p[0],p[k],p[k+1],p[0]],sides[1],'M')
            prev=p
            for side in (-1,1):
                for v in (.19,.52,.82):
                    origin=x+rng.uniform(-.119,.119)
                    h=crown*(1.-.52*v*v)+rng.uniform(-.073,.037)
                    for angle in (.41,1.48,2.67):
                        leaf(origin,h,centre+side*w*v,side*(angle+rng.uniform(-.49,.49)),
                             rng.uniform(.049,.246),rng.uniform(.108,.249),.051,tops[rng.integers(5)])
            # Smaller tufts towards the open court, clear of the paving.
            if rng.random()<.49:
                direction=1 if (z< -149 if x>150 else z< -140) else -1
                v=z+direction*rng.uniform(.709,.947)
                for turn in range(11):
                    leaf(x+rng.uniform(-.093,.093),.018,v,turn*2.4,rng.uniform(.113,.361),
                         rng.uniform(.077,.264),.022,('586639','717440','566239')[turn%3])


def columns(f,locations):
    for x,z in locations:
        f.post(x,z,.017,4.238,.329,'626971',16,smooth=True,cap=False)
        f.post(x,z,.017,.117,.348,'52595f',16,layer='M',smooth=True)
        f.post(x,z,4.087,.104,.349,'747a7c',16,layer='M',smooth=True,cap=False)


def build():
    from mesh83 import Frame
    f=Frame((0,0),layer='L')
    columns(f,COLUMNS)
    arcade(f,31.034,F_EXTENT[0],F_EDGE,F_LINER,F_OPEN)
    arcade(f,F_EXTENT[1],123.084,F_EDGE,F_LINER,F_OPEN)
    arcade(f,44.512,G_EXTENT[0],G_EDGE,G_LINER,G_OPEN)
    arcade(f,G_EXTENT[1],G_LOBBY[0],G_EDGE,G_LINER,G_OPEN)
    arcade(f,G_LOBBY[1],134.953,G_EDGE,G_LINER,G_OPEN)
    glazed_stair(f)
    for (left,right),wall,liner in ((F_EXTENT,F_WALL,F_LINER),(G_EXTENT,G_WALL,G_LINER)):
        f.box((left+right)*.5,.007,(liner+wall)*.5,right-left,4.269,abs(liner-wall),'545f62')
    pavilion(f,F_EXTENT,F_FRONT,F_WALL,F_EDGE,-1,F_X)
    pavilion(f,G_EXTENT,G_FRONT,G_WALL,G_EDGE,1)
    upper(f,F_EDGE,-1,((31.034,123.084,26,2.11),),F_BAY)
    upper(f,G_EDGE,1,((44.511,82.297,11,2.036),(87.294,105.212,5,2.14),
                      (107.528,134.954,8,2.03)),G_BAY)
    for (x,width),edge,side in ((F_BAY,F_EDGE,-1),(G_BAY,G_EDGE,1)):
        lounge(f,x,edge,side,width)
    for bed in BEDS:garden_edge(f,*bed)
    bench(f)
    shrubs(f)
