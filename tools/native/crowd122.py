"""Bake light Web outfits directly from the matching decoded character.

Keep original skeleton node indices, inverse binds, chart seams, skin weights,
texture colours and facing. No change to the source rig or network assets.
The runtime can swap just vertex buffers and the diffuse map on the SAME rig.
"""
import json
import struct
from io import BytesIO

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


def simplify(xyz, faces, uv):
    # Preserve discontinuous texture charts. Multiple UVs on a shared seam
    # use the same spatial representative and weights to avoid opening cracks.
    n = len(xyz)
    adj = coo_matrix((np.ones(len(faces)*3, dtype='i1'),
                      (faces.ravel(), np.roll(faces, 1, axis=1).ravel())), shape=(n, n))
    _, chart = connected_components(adj, directed=False)
    units = xyz / np.ptp(xyz[:, 1])
    # Denser sampling above the collar. It protects hair, glasses and faces.
    height = units[:, 1] - np.min(units[:, 1])
    step = np.where(height > .79, .013, .0205)[:, None]
    cells = np.column_stack((height > .79, np.round(units / step))).astype('i')
    _, group = np.unique(cells, axis=0, return_inverse=True)
    group = group.ravel()
    counts = np.bincount(group)
    centre = np.column_stack([np.bincount(group, w) for w in xyz.T])/counts[:, None]
    distance = np.sum((xyz-centre[group])**2, axis=1)
    order = np.lexsort((distance, group))
    representative = order[np.r_[True, np.diff(group[order]) != 0]]
    # Parallel chart components still need local texture coordinates. Avoid
    # collapsing across an atlas wrap or opposite sides of a narrow belt.
    keys = np.column_stack((group, chart, np.floor(uv*8))).astype('i')
    unique, inv = np.unique(keys, axis=0, return_inverse=True)
    inv = inv.ravel()
    order = np.lexsort((distance, inv))
    uv_rep = order[np.r_[True, np.diff(inv[order]) != 0]]
    corners = inv[faces]
    which = unique[corners, 0]
    valid = (which != np.roll(which, 1, axis=1)).all(1)
    # The thinnest straps can sit inside the same spatial cell as a jacket.
    # Never span two disjoint atlas islands with a new texture triangle.
    corners = corners[valid]
    used, indices = np.unique(corners, return_inverse=True)
    return representative[unique[used, 0]], uv_rep[used], indices.astype('<u2').reshape(-1, 3)


def compact(src, dst):
    binary = src.read_bytes()
    size, = struct.unpack_from('<I', binary, 12)
    g = json.loads(binary[20:20+size])
    if not g.get('skins'):
        return None
    start = 28+size
    prim, = g['meshes'][0]['primitives']
    acc, buffers = g['accessors'], g['bufferViews']

    def read(i):
        a = acc[i]
        v = buffers[a['bufferView']]
        dims = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        tp = np.dtype({5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}[a['componentType']])
        offset = start+v.get('byteOffset', 0)+a.get('byteOffset', 0)
        return np.ndarray((a['count'], dims), tp, binary, offset,
                          (v.get('byteStride', tp.itemsize*dims), tp.itemsize))

    attrs = {name: read(i) for name, i in prim['attributes'].items()}
    faces = read(prim['indices']).reshape(-1, 3)
    pos, chart, triangles = simplify(attrs['POSITION'], faces, attrs['TEXCOORD_0'])
    if len(pos) > 65535 or not len(triangles):
        raise ValueError(src)
    payload, views, out = bytearray(), [], []

    def append(data, target=None):
        payload.extend(bytes(-len(payload) % 4))
        view = dict(buffer=0, byteOffset=len(payload), byteLength=len(data))
        if target:
            view['target'] = target
        views.append(view)
        payload.extend(data)
        return len(views)-1

    def store(data, kind, target=None, normalized=False, bounds=False):
        t = {np.dtype('<f4'): 5126, np.dtype('<u2'): 5123, np.dtype('u1'): 5121}[data.dtype]
        entry = dict(bufferView=append(data.tobytes(), target), componentType=t, count=len(data), type=kind)
        if normalized:
            entry['normalized'] = True
        if bounds:
            entry.update(min=data.min(axis=0).tolist(), max=data.max(axis=0).tolist())
        out.append(entry)
        return len(out)-1

    for name, values in attrs.items():
        a = acc[prim['attributes'][name]]
        q = values[chart if name in ('TEXCOORD_0', 'NORMAL') else pos]
        prim['attributes'][name] = store(q, a['type'], 34962, a.get('normalized'), name == 'POSITION')
    prim['indices'] = store(triangles.ravel(), 'SCALAR', 34963)
    for skin in g['skins']:
        skin['inverseBindMatrices'] = store(read(skin['inverseBindMatrices']), 'MAT4')
    # Expressions remain on the full actor. The far body follows the same
    # joints and gait, without duplicating hundreds of face morph targets.
    prim.pop('targets', None)
    for key in ('weights', 'extras'):
        g['meshes'][0].pop(key, None)
    for node in g['nodes']:
        node.pop('weights', None)
    for image in g['images']:
        v = buffers[image['bufferView']]
        a = start+v.get('byteOffset', 0)
        with Image.open(BytesIO(binary[a:a+v['byteLength']])) as tex:
            tex.thumbnail((384, 384), Image.Resampling.LANCZOS)
            img = BytesIO()
            if 'A' in tex.mode:
                tex.save(img, format='PNG')
                image['mimeType'] = 'image/png'
            else:
                tex.convert('RGB').save(img, format='JPEG', quality=88, subsampling=0)
                image['mimeType'] = 'image/jpeg'
            image['bufferView'] = append(img.getvalue())
    payload.extend(bytes(-len(payload) % 4))
    g.update(accessors=out, bufferViews=views, buffers=[dict(byteLength=len(payload))])
    meta = json.dumps(g, separators=(',', ':')).encode()
    meta += b' '*(-len(meta) % 4)
    dst.write_bytes(struct.pack('<4sIII4s', b'glTF', 2, len(meta)+len(payload)+28, len(meta), b'JSON') +
                    meta + struct.pack('<I4s', len(payload), b'BIN\0') + payload)
    return len(faces), len(triangles), len(pos)


def bake(decoded, assets):
    root = assets / 'previews122'
    root.mkdir(parents=True, exist_ok=True)
    stats = []
    for f in sorted((decoded / 'models').glob('*.glb')):
        row = compact(f, root / f.name)
        if row:
            stats.append(row)
    print('Web skinned previews', len(stats), 'triangles', np.sum(stats, axis=0)[:2].tolist())
    return stats
