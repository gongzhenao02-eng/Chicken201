"""Community Center west return, F060/093/125 plus F796..798."""
from math import hypot
import numpy as np


def west(doc,put):
    # The west end has two broad light cheeks and a continuous glazed
    # strip between. The underlying mullions stay inside the new reveal.
    # Follow the actual skew and wall endpoints, not an axis-aligned box.
    node=doc['nodes'][496]
    assert node['name']=='CC | West dining wing | parapets'
    assert len(set(node['scale']))==1 and 'rotation' not in node
    mesh=doc['meshes'][node['mesh']]
    assert len(mesh['primitives'])==1
    faces={214:[],215:[]}
    length=hypot(.526,26.3)
    tx,tz=-.526/length,26.3/length
    def pt(u,y,depth):
        return (41.028+tx*u-tz*depth,y,-34.19+tz*u+tx*depth)
    def piece(key,l,r,b,h,near,out):
        assert r>l and h>b and out>near
        p=[pt(l,b,out),pt(r,b,out),pt(r,h,out),pt(l,h,out),
           pt(l,b,near),pt(r,b,near),pt(r,h,near),pt(l,h,near)]
        for side in ((0,1,2,3),(1,5,6,2),(4,0,3,7),(3,2,6,7),(4,5,1,0)):
            faces[key].append([p[i] for i in side])

    # The north strip stops before the entire original western sill
    # (z = -26.237 .. -21.234). Retain glazing at the centre and the
    # southern blade's return. Use the existing CC limestone family.
    for left,right,cols in ((.016,7.645,5),(19.485,length-.018,5)):
        piece(214,left,right,.012,18.704,-.064,.183)
        for j in range(16):
            for k in range(cols):
                u0=left+(right-left)*k/cols
                u1=left+(right-left)*(k+1)/cols
                b=.188+18.518*j/16
                h=.188+18.518*(j+1)/16
                piece(215,u0+.009,u1-.009,b+.009,h-.009,.182,.252+(k+j)%3*.0015)
        piece(214,left-.02,right+.02,18.702,18.854,-.035,.285)
    for key,group in faces.items():
        assert doc['materials'][key]['name'].startswith('CC | ')
        p=np.asarray(group,dtype=np.float64)
        n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
        area=np.linalg.norm(n,axis=1)
        assert area.min()>1.e-4 and len(p)*4<65536
        normals=np.repeat(n/area[:,None],4,axis=0)
        pos=p.reshape(-1,3)
        uv=np.column_stack([pos[:,2]*tz+pos[:,0]*tx,pos[:,1]])
        indices=np.arange(len(p))[:,None]*4+[0,1,2,0,2,3]
        attrs=dict(POSITION=put(((pos-node['translation'])/node['scale']).astype('<f4'),'VEC3',True),
                   NORMAL=put(normals.astype('<f4'),'VEC3'),
                   TEXCOORD_0=put(uv.astype('<f4'),'VEC2'))
        mesh['primitives'].append(dict(attributes=attrs,indices=put(indices.ravel().astype('<u2'),'SCALAR'),
                                       material=key,mode=4))
    # The two dark roof returns are bordered by the existing metal
    # coping. Keep the setback, existing mechanical enclosure and seams.
    for i,j in ((487,0),(489,1)):
        n=doc['nodes'][i]
        p=doc['meshes'][n['mesh']]['primitives'][j]
        assert p['material']==1
        p['material']=121
