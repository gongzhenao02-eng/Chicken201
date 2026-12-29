"""Check the shipped survey surfaces, not only the generator parameters."""
import gzip
import json
import struct

import numpy as np
from portal51_check import mesh, root, wall

def model(raw):
    n,=struct.unpack_from('<I',raw,12)
    g=json.loads(raw[20:20+n])
    def pieces(node):
        for part in g['meshes'][node['mesh']]['primitives']:
            a=g['accessors'][part['attributes']['POSITION']]
            v=g['bufferViews'][a['bufferView']]
            assert a['componentType']==5126 and a['type']=='VEC3'
            off=28+n+v.get('byteOffset',0)+a.get('byteOffset',0)
            p=np.ndarray((a['count'],3),'<f4',raw,off,(v.get('byteStride',12),4))
            yield p*node.get('scale',[1]*3)+node.get('translation',[0]*3)
    return {n['name']:n for n in g['nodes'] if 'mesh' in n},pieces

# Both copies of the old opaque windows must be behind the rear daylight
# planes, even when the height and the door coordinates are unchanged.
nodes,pieces=model((root/'app/campus.bin').read_bytes())
seen=0
for name,node in nodes.items():
    if name.startswith(('IB | North atrium | ','IB | South atrium | ')) or name=='Glazed atrium below roof lantern':
        for p in pieces(node):
            assert p[:,2].min()>124.45 and p[:,2].max()<141.18,name
        seen+=1
assert seen==7
nodes,pieces=model(gzip.decompress((root/'public/shore.bin').read_bytes()))
p,=pieces(nodes['Atrium'])
# The soffit must remain over the entrance while the pane field moves.
assert p[:,2].min()<113.3 and p[:,2].max()>125.75
assert not ((p[:,1]>4.92)&(p[:,1]<15.73)&(p[:,2]<124.45)&(p[:,0]>-156.97)&(p[:,0]<-141.4)).any()
print('PASS IB survey windows, central shell and waterfront overlay clear both light wells')

# An end bay has fewer carriers than a centre bay. Check the actual plate
# vertices against the 39 half-arc control points, including clipped ends.
roof=mesh('fw68AB')
def plane(y):
    return roof[abs(roof[:,1]-y)<.0004]
opal=plane(19.67)
assert len(opal)>16*4
for x,_,z in opal:
    assert min(abs(x+59.596),abs(x-wall(z)+.093))<.0005,(x,z)
ends=np.unique(plane(19.3375)[:,2])
centres=ends.reshape(-1,2).mean(axis=1)
assert len(centres)==17 and np.allclose(np.diff(centres),7.98,atol=.001)
support=plane(19.426)
for x,_,z in support:
    assert x>wall(z)-.114,(x,z)
assert len(np.unique(support[:,0].round(3)))==10
pad=mesh('fw47Sill')
lip=pad[(abs(pad[:,0]+67.42)<.0004)&(abs(pad[:,1]-.64)<.0004)]
joints=np.unique(lip[:,2])
assert len(joints)==20 and np.allclose(np.diff(joints)[1::2],.008,atol=.0005)
print('PASS AB curved roof, 17 radial beams, clipped carriers and ten island edge stones')
