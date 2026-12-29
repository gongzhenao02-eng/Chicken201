"""V79. Test the decoded Web meshes, installed shaders and walk mask."""
import hashlib
import numpy as np
from portal51_check import data, layout, mesh, root, verts
from bridge69 import NORTH, RIGHT
from pavilion69 import X, Z, END, EAST_GLASS

# Match the runtime's row-major collision bits on twelve parallel transects.
# Lighting, gutter and paving changes must not cut off the V78 routes.
mask = (root/'public/campus.stand').read_bytes()
legacy = np.unpackbits(np.frombuffer(mask,np.uint8),bitorder='little').reshape(-1,data['scenes']['campus']['w'])
for row,l,r in data['parkingRecovery80']:
    assert not legacy[row,l:r+1].any()
    legacy[row,l:r+1]=1
assert hashlib.sha256(np.packbits(legacy,bitorder='little').tobytes()).hexdigest() == '89fd584f791f4a2e9f50d74164dbfc08b4a50501d85626b1fc7e4f1cab98f1a7'
u,v,x0,z0 = data['anchor']
scale = data['meterScale']
grid = np.unpackbits(np.frombuffer(mask,np.uint8),bitorder='little').reshape(-1,data['scenes']['campus']['w'])
cols = np.rint(u+(np.arange(130.9,203.49,.1)-x0)*scale).astype(int)
rows = np.rint(v+(np.arange(49,55,.5)-z0)*scale).astype(int)
assert grid[np.ix_(rows,cols)].all()

def near(points,x,y,z,eps=.002):
    assert np.max(np.abs(points-[x,y,z]),axis=1).min() < eps,(x,y,z)

# The bridge entrance is west of the planting. Leaf tips may lean over
# the wall but must never reach the walking strip or the turn.
garden = mesh('fw79WaterGarden')
assert garden[:,0].min()>RIGHT and garden[:,2].max()<NORTH+.35
assert garden[:,1].max()>1 and garden[:,1].min()<.02
for x,z in [(-207.8,-28.55),(-201.65,-27.87),(-194.24,-28.27)]:
    assert np.count_nonzero((abs(garden[:,0]-x)<.53)&(abs(garden[:,2]-z)<.49)&(garden[:,1]<.149))>50
end = mesh('fw69Pavilion')
# F1048, F1067, F1086: the east rim follows the recessed glass, not the roof tip.
assert (END,EAST_GLASS)==(10.527,8.212)
for sign,edge in ((-1,END),(1,EAST_GLASS)):
    for side in (-1,1):
        near(end,X+sign*(edge+.198+.043/2),1.574+.749/2,Z+side*(.136+.035/2))

# The window band has a bracket at each end and at each second bay.
hall = mesh('fw79Hall')
for j in range(0,19,2):
    x = 342.987+j*27.053/18
    for y in (5.994,7.211,8.422,9.605):
        assert np.any((np.abs(hall[:,0]-x-.0245)<.001)&(np.abs(hall[:,1]-y-.0445)<.001))
assert len(layout['fwShelter'])==7
wheels = verts('fwShelter')
for x in (-.403,.611):
    for z in (-2.817,-1.367,1.367,2.817):
        assert np.any((abs(wheels[:,0]-x)<.04)&(wheels[:,1]<.02)&(abs(wheels[:,2]-z)<.08))
# Optional batches are easy to accidentally drop when assembling the final
# pack. Exercise the index buffers as well as the position accessors.
for key in ('fw52Lawn','fwTunnel','fw69StandStair','fw49Asphalt05','fw48Quay','fw51Cobalt',
            'fw63Service','fw64Ramp','fw61Foyer','fw69TrackCast','fw67Stacks0','fw67Stacks1',
            'fw67Stacks3','fw67ServiceBay','fw68Arrival','fw69StacksSouth','fw63Admin',
            'fw69ServiceBeds','fw69BankD','fw69GalleryOak0','fw69GalleryOak1',
            *('fw62Bay15'+letter for letter in 'ABCDEFGH'),*('fw67Kerb'+str(i) for i in range(4))):
    assert layout[key] and np.isfinite(verts(key,with_centres=True)).all(),key
for web,gd,markers in [('surface','surface',('readingWalk79','straw79','dock79')),
                       ('shore','jet',('show79','triggered'))]:
    for path in (root/'app'/(gd+'.gdshader'),root/'../..'/'dku-online/native'/(web+'.mjs')):
        installed = path.read_text()
        assert all(marker in installed for marker in markers),path
print('PASS V79 courtyard links, glazing, reed line, gallery, wheels, shaders and',
      rows.size*cols.size,'walk samples')
