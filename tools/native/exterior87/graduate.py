"""South and west faces of the Graduate Student Center, current flight.

A common west end is visible in the north-facing F004/035/058, F353/383,
the oblique F093/125 and the west-facing F986/1016/1046. The original
corner extended about three full window bays beyond the image edge of
the building. Delete those bays, preserving the spacing of the remaining
openings, the east return, south entry, roof footprint and room ids.
"""
import numpy as np

# Original case centres are spaced a little more widely on the north.
# Translate each end of the west wall by three pitches, accounting for
# the small skew of the plan. Keep every point on the same wall plane.
SOUTH=-65.224
NORTH=-85.212
RUN_S=3*3.47164
RUN_N=3*3.589
WEST=-35.242+RUN_S
W_N=-35.768+RUN_N
LEVEL=4.54
TOP=20.89
BAND=LEVEL+(TOP-LEVEL)*.5
DOOR='door:graduate-student-center-west-17sbx18'
WEST_DOOR_Z=-74.9926585


def shift(z):
    t=(z-NORTH)/(SOUTH-NORTH)
    return RUN_N+(RUN_S-RUN_N)*t


def advance(z):
    return -.0101*RUN_S*(z-NORTH)/(SOUTH-NORTH)


def height(y):
    # The service screen rises behind the dark roof edge in F986.
    return np.interp(y,(0.,LEVEL,22.70,24.33),(0.,LEVEL,TOP,TOP+2.54))


def front_height(y):
    # In F986 four tall window rows come close to the floor bands.
    # Move the reveals, glazing, adjacent jambs and sills in one pass.
    t=np.maximum(0.,y-LEVEL)
    base=np.floor(t/LEVEL)*LEVEL
    up=base+np.interp(t-base,(0.,.78,3.754,LEVEL),(0.,.311,4.221,LEVEL))
    return np.where(y>LEVEL,LEVEL+up,y)


def shell(doc,binary,put):
    def unpack(i):
        a=doc['accessors'][i]
        b=doc['bufferViews'][a['bufferView']]
        n={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']]
        dt={5126:'<f4',5123:'<u2'}[a['componentType']]
        stride=b.get('byteStride',np.dtype(dt).itemsize*n)
        return np.ndarray((a['count'],n),dt,binary,b.get('byteOffset',0)+a.get('byteOffset',0),
                          (stride,np.dtype(dt).itemsize)).copy()

    # All operations are on decoded copies. No changes to the authored GLB.
    cut=[]
    hidden=[]
    for i in range(550,560):
        n=doc['nodes'][i]
        assert n['name'].startswith(('East projecting bay','Graduate apartments',
                                     'Roof enclosure 731-449','14 |','FD2 | 14 |'))
        scale=np.array(n['scale'])
        origin=np.array(n['translation'])
        assert 'rotation' not in n and 'matrix' not in n
        for pr in doc['meshes'][n['mesh']]['primitives']:
            attr=pr['attributes']
            pos=unpack(attr['POSITION'])*scale+origin
            x,y,z=pos.T
            if i==551:
                # Solid slab and both faces of the wall.
                sel=x< -35.
                x[sel]+=shift(z[sel])
                z[sel]+=advance(z[sel])
            elif i in (555,556,557):
                triangles=unpack(pr['indices']).reshape(-1,3)
                cx,cy,cz=pos[triangles].mean(1).T
                west=(cx< -35.229)&(cz< -65.30)&(cz> -85.18)
                south=(cz> -65.80)&(cx> -35.24)
                north=(cz< -84.9)&(cx> -35.76)
                trim=(cx< -24.863)&(south|north)
                assert not np.intersect1d(triangles[west],triangles[~west]).size
                assert not np.intersect1d(triangles[south],triangles[~south]).size
                # Two existing entrances overlap ground-storey cases
                # on the south face. Retire those cases and the glass
                # behind the door leaves without touching room data.
                if i in (556,557):
                    leaf=south&(cy<4.16)&(np.minimum(abs(cx+12.68),abs(cx+5.74))<1.54)
                    assert not np.intersect1d(triangles[leaf],triangles[~leaf]).size
                    hidden.append(int(leaf.sum()))
                    trim|=leaf
                end=np.unique(triangles[west])
                x[end]+=shift(z[end])
                z[end]+=advance(z[end])
                # Find room for the existing west jamb between two lights.
                # Keep the glass, frame and casing nested, preserve their
                # reveal depth and follow the slight skew of the elevation.
                low=end[y[end]<4.16]
                a=z[low]
                b=np.interp(a,(-86.,-79.,-78.08,-75.76,-74.77,-72.45,-71.46,-65.),
                             (-86.,-79.,-78.09,-76.74,-73.25,-71.9,-71.46,-65.))
                x[low]+=(b-a)*(WEST-W_N)/(SOUTH+advance(SOUTH)-NORTH)
                z[low]=b
                face=np.unique(triangles[south&~trim])
                y[face]=front_height(y[face])
                use,remap=np.unique(triangles[~trim],return_inverse=True)
                assert len(use)<65536 and remap.size
                if i==557:
                    # panes46.bin addresses glass by original vertex index.
                    # Cull whole faces, retain the stream order, and give the
                    # unused vertices a valid location inside the new bounds.
                    unused=np.ones(len(pos),dtype=bool)
                    unused[use]=False
                    pos[unused]=pos[use[0]]
                    pr['indices']=put(triangles[~trim].ravel(),'SCALAR')
                else:
                    for key,j in attr.items():
                        if key!='POSITION':
                            attr[key]=put(unpack(j)[use],doc['accessors'][j]['type'])
                    pos=pos[use]
                    pr['indices']=put(remap.ravel().astype('<u2'),'SCALAR')
                cut.append(int(trim.sum()))
            elif i==559:
                # The joints belong to two separate roofs. Stretch the laps
                # inside the outer edge only. Leave the raised screen alone.
                f=np.clip((-20.73-x)/(35.242-.0263*(z-SOUTH)-20.73),0.,1.)
                x+=shift(z)*f
                z+=advance(z)*f
            pos[:,1]=height(pos[:,1])
            attr['POSITION']=put(((pos-origin)/scale).astype('<f4'),'VEC3',True)
    assert hidden==[16,16,16,4,16,4,8,0,0,0]
    assert cut==[96,264,256,256,256,64,256,36,128,12,12,4]


def register(data):
    door=next(t for t in data['doors'] if t['id']==DOOR)
    scale=data['meterScale']
    sill=door['sill']
    old_x,old_z=sill['east'],-sill['north']
    assert abs(old_x+35.49907)<.001 and abs(old_z-WEST_DOOR_Z)<1.e-6
    dx=float(shift(old_z))
    for k in ('sill','worldSill','trigger','outside'):
        q=door[k]
        q['x']+=dx*scale
        q['east']+=dx
    door['localAnchor'][0]+=dx
    for q in door['slots']:
        q['x']=round(q['x']+dx*scale)
    assert data['targets'][DOOR]['scene']=='campus'
    data['targets'][DOOR]['x']=door['outside']['x']
    for q in data['scenes']['campus']['boxes']['638c89']:
        if abs(q[0]-old_x+.52)<.003 and abs(q[2]-old_z)<.003:
            q[0]+=dx
    # Keep the small jamb parts on the moved window, not in the gap or
    # across the horizontal shadow rail. The new south reveals are full height.
    table=data['iris']['campus']
    for name,items in table.items():
        if not name.startswith('fwFineReveal'):
            continue
        result=[]
        for row in items:
            x,y,z,sz,angle=row
            if -36.25<x<26.75 and -85.78<z< -64.77:
                if x< -35.2:
                    row[0]=round(x+shift(z),4)
                    row[2]=round(z+advance(z),4)
                elif x< -24.86 or (z> -66. and x<16.84):
                    continue
                row[1]=round(float(height(y)),4)
                row[3]=round(sz*(TOP-LEVEL)/(22.70-LEVEL),5)
            result.append(row)
        items[:]=result
    # The former planting clump directly intersects the service walk
    # once the approach is open. Put it in the existing street tree pit.
    (clump,)=[p for p in table['grass'] if p[0]==-33.665 and p[2]==-76.84]
    clump[0],clump[2]=-37.924,-77.625
    # The tuft at mid-lake covers the clear reflection in F1048.
    # Retain the plant at the eastern margin of the same water surface.
    tuft,=[p for p in table['rushes'] if p[0]==-171. and p[2]==32.]
    tuft[0]=-153.962
    # A second isolated tuft was directly in front of the short east wing.
    tuft,=[p for p in table['rushes'] if p[0]==-182. and p[2]==-9.]
    tuft[0],tuft[2]=-187.671,-20.834


def clearance(grid,xx,zz):
    # The new walk is restricted to the former west end. Preserve every
    # tile outside that apron and stop 0.61 m short of the visible wall.
    j=np.flatnonzero((zz> -86.19)&(zz< -64.49))
    i=np.flatnonzero((xx> -36.79)&(xx< -24.60))
    x=xx[i][None,:]
    z=zz[j][:,None]
    west=W_N+(WEST-W_N)*(z-NORTH)/(SOUTH+advance(SOUTH)-NORTH)
    grid[np.ix_(j,i)]=(x<west-.61).astype(np.uint8)


def details():
    from mesh83 import Frame
    # F986 and F1016 resolve light piers, a continuous dark intermediate
    # band and alternating single and paired panels at the western end.
    # Each bay follows the retained opening in the original elevation.
    pitch=3.47164
    origin=(-23.0906-pitch*.5,-65.286+pitch*.00505)
    f=Frame(origin,(1.,-.0101),layer='L')
    run=12*pitch
    pier='adaba3'
    trim='e0ded2'
    seal='555651'
    for j in range(13):
        x=pitch*j
        # The two inner rows read through one vertical face.
        for lo,hi in ((LEVEL,BAND-.102),(BAND+.182,TOP-.203)):
            f.box(x,lo,.163,.756,hi-lo,.372,pier,'bebcb4')
            f.box(x,lo,.382,.484,hi-lo,.155,'ccc9bf',trim)
            for sign in (-1,1):
                f.box(x+sign*.36,lo,.379,.068,hi-lo,.078,'848479',layer='M')
    for j in range(12):
        x=(j+.5)*pitch
        for y in (LEVEL+(BAND-LEVEL)/2,BAND+(TOP-BAND)/2):
            f.box(x,y-.256,.194,pitch-.56,.509,.215,'d2d0c7',trim)
            f.box(x,y-.296,.194,pitch-.695,.047,.235,seal,layer='M')
        for a,b in [(LEVEL+.06,BAND-.078),(BAND+.106,TOP-.201)]:
            if j%2==0:
                f.box(x,a,.118,.222,b-a,.264,'c6c7bb',trim)
                f.box(x,a,.27,.148,b-a,.053,trim)
            for sign in (-1,1):
                f.box(x+sign*1.168,a,.251,.192,b-a,.156,'d4d3c8',trim)
                f.box(x+sign*1.044,a,.188,.049,b-a,.182,'71746e',layer='M')
        for y in (BAND,TOP-.236):
            f.box(x,y-.122,.383,pitch-.014,.238,.594,'62676a','9d9e99',base=True)
            f.box(x,y-.128,.694,pitch-.024,.036,.049,'454b4c',layer='M')
    for y in (LEVEL,TOP-.514):
        f.box(run*.5,y-.089,.246,run+.598,.246,.439,'d0cdc0',trim)
    # Return the two band ends on the west side without crossing the
    # game entrance. A short dark coping is legible above the white frame.
    west=Frame((WEST,SOUTH+advance(SOUTH)),(W_N-WEST,NORTH-SOUTH-advance(SOUTH)),layer='L')
    for y in (BAND,TOP-.236):
        west.box(9.861,y-.122,-.339,20.801,.238,.607,'606668','919691',base=True)
    f.box(run*.5,TOP-.078,.095,run+.488,.235,.332,'544f49','929391')
    f.box(run*.5,TOP+.143,.113,run+.522,.057,.381,'adafa8','cdcbbd')
    # Low apron kept flush with the existing western approach. It ends
    # before the two street trees and before the south running path.
    a=Frame((0,0),layer='L')
    a.rect(-30.65,-75.199,11.913,19.632,.008,'b2ada1')
    for j in range(13):
        a.rect(-36.193+.926*j,-75.199,.021,19.629,.011,'84847f',layer='M')
    for j in range(21):
        a.rect(-30.65,-84.436+.92*j,11.906,.016,.012,'8c8983',layer='M')
