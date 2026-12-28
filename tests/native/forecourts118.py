"""Check the corner louvers, paving, pickup door and east entrance after a Web118 build."""
from pathlib import Path
import json
import struct

import numpy as np
from PIL import Image


def vertices(path, name):
    data = Path(path).read_bytes()
    size, = struct.unpack_from('<I', data, 12)
    doc = json.loads(data[20:20 + size])
    node, = (n for n in doc['nodes'] if n.get('name') == name)
    part, = doc['meshes'][node['mesh']]['primitives']
    pos = doc['accessors'][part['attributes']['POSITION']]
    view = doc['bufferViews'][pos['bufferView']]
    assert 'byteStride' not in view and pos['componentType'] == 5126
    offset = 28 + size + view.get('byteOffset', 0) + pos.get('byteOffset', 0)
    return np.frombuffer(data, '<f4', pos['count'] * 3, offset).reshape(-1, 3)


hall = vertices('dku-online/assets/dku-campus-geometry.glb', 'SC | West hall | continuous shadow louvers')
# 3701 / 3705. Each horizontal extrusion has the same profile on both
# faces and turns before reaching the edge of either projecting slab.
x, y, z = hall.T
corner = hall[(x < 233) & (z > -19) & (y > 12.4)]
x, y, z = corner.T
assert x.min() > 226.55 and z.max() < -6.275
west = corner[z < -15]
south = corner[x > 231]
heights = np.unique(west[:, 1])
assert np.array_equal(heights, np.unique(south[:, 1]))
assert len(heights) == 2 * 8 and heights[7] < 17 and heights[8] > 18
for level in heights:
    row = corner[y == level]
    # Outer tip of the west run touches the back and nose of the return.
    assert set(row[row[:, 0] == x.min(), 2]) == {z.min(), south[:, 2].min(), z.max()}

# B13. A clear grid alone would miss a break in the visible paving.
site = np.asarray(Image.open('dku-online/native/pack/site57.png'))
for z in (-118, -117, -116):
    line = site[int(768 + 2.5 * z)]
    assert line[int(1024 - 195 * 2.5):int(1024 - 126 * 2.5), 0].max() < 32
    assert line[int(1024 - 126 * 2.5), 1] > 220  # Retain the cross street.

# IMG_3862. Testing the route alone cannot catch a missing 1003 room
# number. Check the four decal lines on the right sidelight after trimming
# the courtyard assembly, together with the red header and three notices.
pack = json.loads(Path('dku-online/native/pack/campus.json').read_bytes())
origin, = pack['iris']['campus']['fw48Bay15C']
door, = (d for d in pack['doors'] if d['no'] == 39)
portal = vertices('build/native/iris84.bin', 'fw48Bay15C')
x, y, z = (portal + origin[:3] - np.array(door['localAnchor'])).T
for row, width in enumerate((.132, .304, .434, .327)):
    line = (x > 1.24) & (x < 1.77) & (abs(y - (1.63 - .066 * row)) < .025)
    ink = x[line & (abs(z - .1) < .002)]
    assert len(ink) > 100 and np.ptp(ink) > width * .8, row
for u, v in ((-.453, 1.591), (.422, 1.712), (.422, 1.465)):
    assert np.count_nonzero((abs(x - u) < .17) & (abs(y - v) < .17) & (z > .09) & (z < .14)) > 50
assert np.ptp(x[(y > 3.54) & (z > .5)]) > 7.8

# 9008 / 9009. Check the post-registration width between both stone
# jambs and the solid header up to the soffit. fw62East is local to (172, -10).
east = vertices('build/native/iris84.bin', 'fw62East')
x, y, z = east.T
for lo, hi in ((4.602, 6.454), (9.705, 11.842)):
    panel = east[(x > 3) & (x < 24) & (z > .24) & (z < .31) & (y > lo - .01) & (y < hi + .01)]
    assert np.allclose(panel[:, :2].min(0), [3.76, lo], atol=.03)
    assert np.allclose(panel[:, :2].max(0), [23.77, hi], atol=.03)
print('PASS sports corner returns, residence paving, 1003 markings and east entrance panels')
