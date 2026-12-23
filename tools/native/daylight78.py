"""IB. The daylight court is a volume between the original two door axes.
Depth and section are estimates from 087, 4979, 5019 and the DKU gallery.
"""
import numpy as np
from survey_parts52 import quad

# The older north and south screens have different setbacks. Move the
# converted copies behind the new returns. Keep the archived survey intact.
NORTH=9.20
SOUTH=6.25

def recess(nodes):
    seen=[]
    for node in nodes:
        name=node.get('name','')
        if name=='Glazed atrium below roof lantern':
            assert node['scale'][2]>(NORTH+SOUTH)/2
            node['scale'][2]-=(NORTH+SOUTH)/2
            node['translation'][2]+=(NORTH-SOUTH)/2
        elif name.startswith('IB | North atrium | '):
            node['translation'][2]+=NORTH
        elif name.startswith('IB | South atrium | '):
            node['translation'][2]-=SOUTH
        else:
            continue
        seen.append(name)
    assert len(seen)==7,seen

def shore_recess(doc,raw):
    # The shore layer combines the north screen and projecting soffit.
    # Preserve complete connected faces around the canopy, including
    # the returns that extend behind the plane of the old screen.
    node,=[n for n in doc['nodes'] if n.get('name')=='Atrium']
    part,=doc['meshes'][node['mesh']]['primitives']
    a=doc['accessors'][part['attributes']['POSITION']]
    v=doc['bufferViews'][a['bufferView']]
    assert a['componentType']==5126 and a['type']=='VEC3'
    pts=np.ndarray((a['count'],3),'<f4',raw,
        8+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4))
    idx=doc['accessors'][part['indices']]
    view=doc['bufferViews'][idx['bufferView']]
    dt={5123:'<u2',5125:'<u4'}[idx['componentType']]
    tri=np.frombuffer(raw,dt,count=idx['count'],
        offset=8+view.get('byteOffset',0)+idx.get('byteOffset',0)).reshape(-1,3)
    fixed=pts[:,2]<116.61
    while True:
        before=fixed.sum()
        fixed[tri[fixed[tri].any(1)]]=True
        if fixed.sum()==before:break
    assert 0<before<len(pts) and not np.any(fixed[tri].any(1)^fixed[tri].all(1))
    pts[~fixed,2]+=NORTH
    a['min']=pts.min(0).tolist()
    a['max']=pts.max(0).tolist()

def lightwell(a,mid,head,width):
    """Local depth is positive toward the observer. The outer lite is at .451."""
    # Sill and side cheeks mask the joins to the first storey and wings.
    a(mid,(head+4.93)/2,.135,width,4.93-head,.176,'313a3c')
    a(mid,4.896,-3.96,width,.113,8.37,'647173')
    for side in (-1,1):
        u=mid+side*7.897
        a(u,10.37,-3.958,.156,11.12,8.43,'425054')
        # Framed internal gallery windows in the return walls, visible
        # through the glass at a grazing angle from the two approaches.
        for y in (7.195,11.015):
            a(u-side*.092,y,-4.16,.021,1.73,7.39,'859799')
            for j in range(6):
                a(u-side*.13,y,-.47-j*1.475,.061,1.78,.067,'273334')
            a(u-side*.20,y-.89,-4.16,.25,.113,7.56,'b6beb9')
    # Roof light and orthogonal lattice have distinct depths. Neither is
    # projected onto the facade. Look up close to see the roof foreshorten.
    quad(a.s,'cbd7d8',[a.p(mid+x,15.90,d) for x,d in
         ((-7.87,.28),(7.87,.28),(7.87,-8.16),(-7.87,-8.16))],both=True)
    for j in range(-2,3):
        u=mid+j*2.607
        a(u,15.637,-3.96,.163,.396,8.35,'374144')
        a(u,15.435,-3.96,.208,.033,8.35,'535e60')
    for j in range(7):
        a(mid,15.783,.19-j*1.369,15.75,.194,.089,'4a5657')
    # Shaded spandrels, distant glazing and solid slab edges. The second
    # gallery stands further back, opening the view into the upper lantern.
    a(mid,10.371,-8.184,width,11.1,.129,'222e31')
    for lo,hi,half,front in ((6.39,8.32,5.54,3.82),(10.17,12.19,6.05,5.15),(13.91,15.88,6.69,None)):
        quad(a.s,'cbd7d8',[a.p(mid+x,y,-8.1) for x,y in
             ((-half,lo),(half,lo),(half,hi),(-half,hi))],both=True)
        for j in range(-6,7):
            a(mid+j*half/6,(lo+hi)/2,-8.02,.064,hi-lo,.118,'293638')
        a(mid,hi-.16,-8.016,2*half,.044,.138,'374143')
        if front is None:continue
        a(mid,lo-.207,-(front+8.15)/2,width,.386,8.15-front,'465053')
        a(mid,lo-.166,-front+.042,width,.304,.094,'ced1c9')
        a(mid,lo-.346,-front+.028,width,.041,.124,'1e292d')
        a(mid,lo+.809,-front-.115,width,.053,.071,'536566')
        for j in range(-5,6):
            a(mid+j*1.418,lo+.394,-front-.118,.031,.799,.037,'627475')
        for j in range(-3,4):
            a(mid+j*2.034,lo-.415,-front-1.05,1.576,.025,.059,'f3e5c3')
