"""Compact camera collision field in world space, independent of walk masks.

Use the SAME transformed triangles/retirements as the sunlight bake. A wall
next to a bench is different from a bench next to a pond. A balcony may be
walkable below and still intercept a raised camera. Store little-endian 32
height bits per occupied column in sparse 6.4 m squares, once per build.
"""
import gzip
import struct

import numpy as np
from .daylight import casters, geometry as meshes

FILE = 'camera122.bin'
PITCH = .20
LOW = .9
RISE = .3125
SIDE = 32
COLS, ROWS = 160, 112
X0, Z0 = -512., -358.4


def columns(tri, vox):
    # A separating-axis test against one vertical column. Each separating
    # plane supplies a height interval (or rejects the column outright).
    # Unlike centre samples this retains thin glazing at diagonal entrances.
    tri = tri.astype(np.float64)
    a = tri.min(1)
    b = tri.max(1)
    lo = np.floor((a[:, [0, 2]] - [X0, Z0])/PITCH).astype('i')
    size = 1 + np.floor((b[:, [0, 2]] - [X0, Z0])/PITCH).astype('i') - lo
    count = size[:, 0]*size[:, 1]
    if count.sum() > 240000 and len(tri) > 1:
        mid = len(tri)//2
        columns(tri[:mid], vox)
        columns(tri[mid:], vox)
        return
    source = np.repeat(np.arange(len(tri), dtype='i'), count)
    offset = np.arange(len(source), dtype='i') - np.repeat(count.cumsum(dtype='i')-count, count)
    iz, ix = np.divmod(offset, size[source, 0])
    ix += lo[source, 0]
    iz += lo[source, 1]
    x, z = X0 + (ix+.5)*PITCH, Z0 + (iz+.5)*PITCH
    keep = (ix >= 0) & (ix < vox.shape[1]) & (iz >= 0) & (iz < vox.shape[0])
    low = np.maximum(a[source, 1], LOW)
    high = np.minimum(b[source, 1], LOW + 32*RISE - 1e-6)
    edges = np.roll(tri, 1, axis=1) - tri
    axes = [np.cross(edges[:, 0], edges[:, 1])]
    for i in range(3):
        axes.extend(np.cross(edges[:, i], axis) for axis in np.eye(3))
    for axis in axes:
        v = np.einsum('ik,ijk->ij', axis, tri)
        x1, y1, z1 = axis[source].T
        centre = x1*x+z1*z
        pad = (abs(x1)+abs(z1))*(.5*PITCH) + 1.e-8
        lower = v.min(1)[source]-centre-pad
        upper = v.max(1)[source]-centre+pad
        flat = abs(y1) < 1.e-12
        keep &= ~flat | ((lower <= 0) & (upper >= 0))
        if np.all(flat):
            continue
        scale = np.where(flat, 1., y1)
        l, h = lower/scale, upper/scale
        np.maximum(low, np.minimum(l, h), out=low, where=~flat)
        np.minimum(high, np.maximum(l, h), out=high, where=~flat)
    keep &= low <= high+1.e-6
    first = np.clip((low[keep]-LOW)/RISE, 0, 31).astype('u4')
    last = np.clip((high[keep]-LOW)/RISE, 0, 31).astype('u4')
    bits = ((np.uint32(0xffffffff) >> (31-last)) & (np.uint32(0xffffffff) << first))
    np.bitwise_or.at(vox, (iz[keep], ix[keep]), bits)


def bake(pack, geometry, data, trees):
    walls, posts = casters(pack, geometry, data, trees)
    # Clear glass and the later entrance surveys aren't shadow casters.
    # They still intercept a camera. Exclude foliage and little props.
    extras = [walls, posts]
    layers = ('fwRed', 'fw44', 'fw48', 'fw50Loggia', 'fw51', 'fw55',
              'fw56', 'fw59Gallery', 'fw62', 'fw64', 'fw65', 'fw77')
    for name, p, t in meshes(trees):
        if not name.startswith(layers):
            continue
        for x, y, z, k, theta in data['iris']['campus'].get(name, ()):
            a, b = np.float32(np.cos(theta)*k), np.float32(np.sin(theta)*k)
            model = p @ np.array([[a, 0, -b], [0, k, 0], [b, 0, a]], 'f') + np.array([x, y, z], 'f')
            extras.append(model[t])
    surfaces = np.concatenate(extras)
    a, b, c = surfaces.transpose(1, 0, 2)
    area = np.linalg.norm(np.cross(b-a, c-a), axis=1)
    solid = surfaces[(surfaces[:, :, 1].max(1) > LOW) &
                     (surfaces[:, :, 1].min(1) < LOW+32*RISE) & (area > .056)]
    vox = np.zeros((ROWS*SIDE, COLS*SIDE), dtype='<u4')
    for off in range(0, len(solid), 12000):
        columns(solid[off:off+12000], vox)
    tiles = vox.reshape(ROWS, SIDE, COLS, SIDE).transpose(0, 2, 1, 3)
    keep = tiles.any((2, 3))
    ids = np.flatnonzero(keep).astype('<u2')
    header = struct.pack('<4sHHI5f', b'CAM1', COLS, ROWS, len(ids), X0, Z0, PITCH, LOW, RISE)
    # Long straight curtain walls and repeated empty margins share row data.
    # Keep a row dictionary on the client, without expanding a full 3-D grid.
    rows, lookup = np.unique(tiles[keep].reshape(-1, SIDE), axis=0, return_inverse=True)
    if len(rows) > 65536:
        raise ValueError('Camera row dictionary exceeds 16-bit indexing')
    blob = (header + ids.tobytes() + bytes(2*(len(ids) % 2)) +
            lookup.astype('<u2').tobytes() + rows.tobytes())
    (pack/FILE).write_bytes(gzip.compress(blob, compresslevel=5, mtime=0))
    print('Camera surfaces', len(solid), 'tiles', len(ids), 'compressed', (pack/FILE).stat().st_size)
