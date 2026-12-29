"""Check a built Web tree, including sector vertex heights and walk-grid ties.

    python tests/native/aerial_1227.py [path/to/dku-online]
"""
import hashlib
import json
from pathlib import Path
import struct
import sys

import numpy as np


ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools/native/exterior87'))
from east1227 import OUTLIERS
from grounds1227 import ROUND, WELLS


def sectors(data):
    size = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + size])

    def read(accessor):
        attr = doc['accessors'][accessor]
        view = doc['bufferViews'][attr['bufferView']]
        width = {'VEC3': 3, 'SCALAR': 1}[attr['type']]
        dtype = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[attr['componentType']]
        offset = size + 28 + view.get('byteOffset', 0) + attr.get('byteOffset', 0)
        assert 'byteStride' not in view
        return np.frombuffer(data, dtype, attr['count'] * width, offset).reshape(-1, width)

    count = 0
    for node in doc['nodes']:
        if '_V87_' not in node.get('name', ''):
            continue
        assert not {'translation', 'matrix', 'rotation', 'scale'}.intersection(node)
        for part in doc['meshes'][node['mesh']]['primitives']:
            positions = read(part['attributes']['POSITION'])
            faces = read(part['indices']).reshape(-1, 3)
            assert np.isfinite(positions).all()
            # All these sector vertices are in metres in campus coordinates.
            # Catch accidental (x,z,y) calls, including the circular roof vents.
            y = positions[:, 1]
            assert y.min() > -5 and y.max() < 55, (node['name'], y.min(), y.max())
            a, b, c = positions[faces.T]
            assert np.all(np.linalg.norm(np.cross(b-a, c-a), axis=1) > 1e-9)
            count += len(faces)
    assert count > 0
    return count


def verify(web):
    pack = web / 'native/pack'
    campus = json.loads((pack / 'campus.json').read_bytes())

    def checked(key):
        data = (pack / key).read_bytes()
        assert hashlib.sha256(data).hexdigest() == campus['assets'][key]['sha256'], key
        return data

    count = sectors(checked('loop83.bin'))
    u, v, east, south = campus['anchor']
    scale = campus['meterScale']
    scene = campus['scenes']['campus']
    h, w = scene['h'], scene['w']
    data = np.frombuffer(checked('campus.stand'), dtype=np.uint8)
    grid = np.unpackbits(data, bitorder='little')[:h*w].reshape(h, w)

    def free(x, z):
        return bool(grid[round(v + (z-south)*scale), round(u + (x-east)*scale)])

    instances = campus['iris']['campus']
    for key in ('fwLime', 'canopy3'):
        assert set(WELLS) <= {(x, z) for x, _, z, *_ in instances[key]}
    for x, z in WELLS:
        assert not free(x, z) and free(-213.2, z)
    assert not free(*ROUND[:2])
    x, _, z, factor, _ = instances['fwCloud'][0]
    for dx, dz, *_ in OUTLIERS:
        assert not free(x+dx*factor, z+dz*factor)
    for x, z in ((324, 127.27), (344.45, 134.87), (328.87, 136.38), (336.94, 136.52)):
        assert not free(x, z)
    for z in (121.5, 122, 141.5, 142, 143, 145):
        assert all(free(x, z) for x in np.arange(298, 352.1, .25))
    doors = [d for d in campus['doors'] if d['active']]
    for door in doors:
        outside = door['outside']
        assert grid[round(outside['y']), round(outside['x'])], door['id']
    print(count, 'triangles,', len(doors), 'active thresholds, IB, stones and play area OK')


if __name__ == '__main__':
    verify(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'dku-online')
