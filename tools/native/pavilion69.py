"""Waterfront, 037 and 5056–5090. Never edit the archived shore GLB.

The positions of the ribs and the survey grid of the roof, not the old
interior partitions, define the three full arches on each broad elevation.
"""
from math import pi,sin,cos
import numpy as np
from survey_parts52 import Plane,quad,box

X,Z=-200.09,-15.78
BAY=5.786
GLASS=5.922
END=10.527
# F1048, F1067, F1086. The far fork of the eastern bay is silhouetted
# against open water. Its post sits OUTSIDE the east glazing. The former
# end wall at the fascia hid that entire column. Keep the west entrance,
# connecting deck, north threshold and the existing eight feet fixed.
EAST_GLASS=8.212
TRUSS=6.512
DARK='454d50'
PALE='d0d0c9'
WHITE='deded7'


def roof(x):
    """Interpolated height of the panel backing the overhanging metal."""
    t=abs((x/BAY)%1-.5)*2
    return 4.648+1.227*t*t


def glass():
    # Continuous glazing between the four principal divisions. The previous
    # pane stream contained punched holes for the dense fan of radial bars.
    pts,normals,triangles=[],[],[]
    def panel(a,l,r,base,h1,h2):
        j=len(pts)
        pts.extend((a.p(l,base,0.),a.p(r,base,0.),a.p(r,h2,0.),a.p(l,h1,0.)))
        normals.extend([(a.nx,0.,a.nz)]*4)
        triangles.extend(((j,j+1,j+2),(j,j+2,j+3)))
    for q in (-1,1):
        edge=EAST_GLASS if q>0 else END
        a=Plane(None,X+q*edge,Z,q,0)
        for j in range(4):
            u=(j-2)*GLASS*.5
            panel(a,u,u+GLASS*.5,.558,roof(edge)-.032,roof(edge)-.032)
        a=Plane(None,X,Z+q*GLASS,0,q)
        # Follow the actual roof valleys at +/-2.893 and +/-8.679.
        # The two long elevations have opposite horizontal axes.
        lo,hi=(-END,EAST_GLASS) if q>0 else (-EAST_GLASS,END)
        ends=[lo]+[j*BAY/12 for j in range(-21,22) if lo<j*BAY/12<hi]+[hi]
        for l,r in zip(ends,ends[1:]):
            panel(a,l,r,.558,roof(l)-.032,roof(r)-.032)
    return pts,normals,triangles


def shell(doc,raw):
    """Replace generated glass and retire the old fan, gilt strip and
    rectangular trough patches. Keep all original curved columns."""
    def batch(name):
        node,=[n for n in doc['nodes'] if n['name']==name]
        prim,=doc['meshes'][node['mesh']]['primitives']
        def read(key):
            i=prim['indices'] if key=='indices' else prim['attributes'][key]
            a=doc['accessors'][i]
            v=doc['bufferViews'][a['bufferView']]
            dtype=np.dtype({5121:'u1',5123:'<u2',5126:'<f4'}[a['componentType']])
            size={'VEC4':4,'VEC3':3,'SCALAR':1}[a['type']]
            values=np.ndarray((a['count'],size),dtype,raw,
                8+v.get('byteOffset',0)+a.get('byteOffset',0),
                strides=(v.get('byteStride',dtype.itemsize*size),dtype.itemsize))
            return a,values
        return read
    def index(read,faces):
        a,stream=read('indices')
        change=int((stream.size-faces.size)//3)
        assert change>=0 and int(faces.max())<read('POSITION')[0]['count']
        stream[:faces.size,0]=faces.ravel()
        a['count']=int(faces.size)
        a['min']=[int(faces.min())]
        a['max']=[int(faces.max())]
        return change

    # Deliberately keep metal separate from the glazed surface. Each
    # of the four curved sheets has its own valley and normals.
    read=batch('Zinc')
    _,p=read('POSITION')
    _,paint=read('COLOR_0')
    paint[:,:3]=[15,16,16]
    _,normal=read('NORMAL')
    t=((p[:,0]-X)/BAY)%1-.5
    front=normal[:,1]>.22
    slope=-8.994*t[front]/BAY
    length=np.hypot(1.,slope)
    normal[front,0]=slope/length
    normal[front,1]=1./length
    normal[front,2]=0.
    # The skirting followed the earlier bank right across the opening.
    a,p=batch('Coping')('POSITION')
    x,y,z=p.T
    south=(abs(z+19.46)<.247)&(x>-236.42)&(x<-158.6)
    z[south]-=2.65+.006*(x[south]+236.17)
    north=(abs(z+24.72+.01295*(x+211.45))<.811)&(x>-238.46)&(x<-169.148)
    y[north|south]=np.minimum(y[north|south],.024)
    cross=(x>-213.29)&(x<-209.61)&(z>-86.56)&(z<-65.43)
    y[cross]=np.minimum(y[cross],-.012)
    for start,end in ((-179.3,-174.2),(-163.65,-157.4)):
        tongue=(x>start-.11)&(x<end+.11)&(z>-86.61)&(z<-85.73)
        y[tongue]=np.minimum(y[tongue],.007)
    a['min']=p.min(0).tolist()
    a['max']=p.max(0).tolist()
    read=batch('Canopy')
    a,p=read('POSITION')
    p[:,0]=np.clip(p[:,0],X-11.657,X+11.657)
    a['min']=p.min(0).tolist()
    a['max']=p.max(0).tolist()
    _,paint=read('COLOR_0')
    _,stream=read('indices')
    faces=stream.reshape(-1,3)
    rgb=paint[:,:3]
    # These pigments identify complete members in the surveyed mesh.
    # Adjacent columns and the flat fascia have different materials.
    retire=np.zeros(len(rgb),bool)
    for swatch in ('74898b','687b7d','697b7d','697c7e','687a7c',
                   'f09730','191f1f','3c5158','3a4f56','2a373c',
                   '253236','263237'):
        retire|=np.all(rgb==np.frombuffer(bytes.fromhex(swatch),dtype='u1'),axis=1)
    dropped=retire[faces].any(1)
    if dropped.sum()!=4400:raise ValueError('Unexpected pavilion member palette')
    change=index(read,faces[~dropped])
    read=batch('PavilionGlass')
    pts,normals,tris=glass()
    for key,data in (('POSITION',pts),('NORMAL',normals),('COLOR_0',[(44,67,74,255)]*len(pts))):
        a,target=read(key)
        target[:len(pts)]=data
        a['count']=len(pts)
        if key=='POSITION' or 'min' in a:
            a['min']=target[:len(pts)].min(0).tolist()
            a['max']=target[:len(pts)].max(0).tolist()
    change+=index(read,np.asarray(tris,dtype='<u2'))
    # Keep the standing seams inside the end cap at the two wing tips.
    a,p=batch('Seams')('POSITION')
    _,paint=batch('Seams')('COLOR_0')
    paint[:,:3]=[112,114,113]
    p[:,0]=X+(p[:,0]-X)*.9959
    p[:,2]=Z+(p[:,2]-Z)*.9953
    a['min']=p.min(0).tolist()
    a['max']=p.max(0).tolist()
    return change


def sideframe(s,q):
    a=Plane(s,X,Z+q*GLASS,0,q)
    # Set the centre door back from the outside of the white structure.
    # Each arch has a flat upper light and a separate pointed head.
    for j in (-1,0,1):
        u=j*BAY
        for x in (-1.716,-.89,0.,.89,1.716):
            h=2.889 if x==0. else (3.104 if abs(x)>1.2 else 4.474)
            a(u+x,(h+.551)/2,.052,.042 if x else .067,h-.551,.096,DARK)
            a(u+x,(h+.551)/2,.108,.039,h-.551,.021,'d6d9d4')
        a(u,2.877,.052,4.732,.107,.105,DARK)
        a(u,2.945,.064,4.712,.029,.064,'abb4b2')
        for height,w in ((3.118,4.453),(3.709,3.737),(4.447,2.597)):
            a(u,height,.041,w,.072,.093,DARK)
            a(u,height+.015,.097,w,.039,.026,'d0d4d0')
        for d in (-1.,1.):
            # Cut the angled frame back from the edge of the branching rib.
            path=((2.334,2.879),(2.191,3.153),(1.833,3.704),
                  (1.297,4.447),(.722,5.03),(0.,5.522))
            for (x,h),(y,k) in zip(path,path[1:]):
                a.line('465154',(u+x*d,h,.073),(u+y*d,k,.073),.04,6)
                a.line('93a0a0',(u+x*d,h,.111),(u+y*d,k,.111),.012,4)
        for d in (-1,1):
            a(u+.092*d,1.495,.164,.025,.644,.028,'a9b3b3')
            for h in (1.227,1.777):a(u+.092*d,h,.114,.032,.031,.096,'858b8e')
    a(-9.623*q,2.769,.038,.043,4.386,.07,DARK)
    a(-9.504*q,2.904,.04,1.974,.079,.084,DARK)
    a(q*(EAST_GLASS-END)/2,.578,.057,END+EAST_GLASS-.012,.096,.09,'373e40')
    # Through-open triangular fork below each curved transverse tie, 5085.
    for j in range(4):
        u=(j-1.5)*BAY
        a(u,.59,TRUSS-GLASS,.493,.076,.427,'686e70')
        for k in range(18):
            def pt(i,dy,d):
                t=i/9-1.
                return a.p(u+1.092*t,4.291+.224*t*t+dy,TRUSS-GLASS+d)
            for dy,d,y,e,col in ((0.,.156,.197,.156,WHITE),(.197,-.148,0.,-.148,PALE),
                                   (0.,-.148,0.,.156,'9c9f9b'),(.197,.156,.197,-.148,'c0c2bd')):
                quad(s,col,[pt(k,dy,d),pt(k+1,dy,d),pt(k+1,y,e),pt(k,y,e)],both=True)


def profile(s,q):
    edge=EAST_GLASS if q>0 else END
    a=Plane(s,X+q*edge,Z,q,0)
    from detail79 import rim
    rim(a)
    # The four-panel end in 037 and 5056 is independent of the outward
    # leaning white branches under the overhang.
    for k in range(-2,3):
        u=k*GLASS/2
        w=.208 if k==0 else (.156 if abs(k)==2 else .114)
        h=roof(edge)-.55
        a(u,.55+h/2,.034,w,h,.135,PALE)
        a(u,.55+h/2,.106,w*.767,h-.03,.024,'e0e0da')
        if abs(k)<2:
            for r in (-1,1):a(u+r*(w/2+.017),2.081,.054,.022,3.041,.047,DARK)
    for h,w,d,c in ((.591,.098,.092,DARK),(3.717,.191,.119,WHITE),
                    (3.841,.042,.079,'6f797a'),(roof(edge)-.065,.162,.126,'535c5e')):
        a(0,h,.06,11.964,w,d,c)
    # The beam remains at the tip of the wing, independently of the glass.
    a=Plane(s,X+q*END,Z,q,0)
    # The end face is deep enough to hide the edges of the standing seams.
    a(0,5.903,1.077,14.814,.632,.166,'4a5052')
    a(0,6.228,1.058,14.859,.062,.224,'383d3e')
    a(0,5.581,1.049,14.833,.055,.233,'414549')
    for j in range(33):
        u=(j-16)*.443
        a(u,5.907,1.166,.023,.588,.019,'373a3c')
        a(u+.017,5.907,1.176,.012,.587,.016,'8b9190')
    for t in (-1,1):
        a(t*TRUSS,5.491,1.008,.412,.149,.328,'bbbdb8')
        a(t*TRUSS,5.548,1.005,.465,.054,.348,WHITE)
        a(t*TRUSS,5.411,.891,.296,.118,.292,'b8b9b4')
    # End cap is closed below as well as above. There is no luminous gap.
    a(0,5.548,1.089,14.626,.062,.211,'bcbcb6')


def enclosure(S,put):
    s=S()
    for q in (-1,1):
        profile(s,q)
        sideframe(s,q)
    # Underside of the curved canopy. Independent normals in each valley
    # keep the grey returns darker than the ceramic ribs under backlight.
    for k in range(144):
        u=(k/36-2)*BAY
        v=u+BAY/36
        def p(x,d):return X+x,roof(x)-.017,Z+d
        quad(s,'abaeab',[p(u,-7.36),p(u,7.36),p(v,7.36),p(v,-7.36)],.832,True)
        for q in (-1,1):
            quad(s,'434847',[p(u,q*7.361),p(v,q*7.361),
                 (X+v,roof(v)+.169,Z+q*7.362),(X+u,roof(u)+.169,Z+q*7.362)],1.,True)
    put('fw69Pavilion',s,X,Z,28)
