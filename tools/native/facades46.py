"""Register the cut edges of each surveyed, untextured pane in the runtime GLB.

The reference mesh, material assignments, triangle indices, and collision map
are immutable. Only add two interpolants on disjoint glass quads. UV0 contains
the local unit square plus even integer offsets (finish, stable shade key).
UV1 contains the two edge lengths in metres. The skyline LOD, instanced props
and the photographed envelope keep their old UVs and have no pane address.
"""
from collections import Counter
import csv
import json
import struct
import numpy as np
from finish import classify

STYLES = ('vision', 'spandrel', 'entry', 'residential', 'return', 'light')
FIELDS = ('building','node','material','piece','style','center_x','center_y','center_z',
          'width','height','axis_x','axis_z','bottom','top','shade')


def kinds(name, node, width, height, base):
    result = np.zeros(len(width), dtype=int)
    if 'backpan' in name or 'spandrel' in name:
        result[:] = 1
    elif name.startswith(('OC |','DKU Residence |')):
        result[:] = 3
    elif 'door' in node or 'vestibule' in node or 'recessed glazing' in node:
        result[(base < .8) & (height > 1.6)] = 2
    result[(result == 0) & (height < 1.05)] = 5
    result[(width < .085) | (height < .085)] = 4
    return result


def panel_data(v, ix, node, material):
    # Every pair of triangles must form exactly one independent quadrangle.
    if len(ix)*4 != len(v) or len(np.unique(ix)) != len(v):
        raise ValueError('shared or unreferenced window vertices in '+node)
    order = np.sort(ix, axis=1)
    if np.any(np.count_nonzero(np.diff(order,axis=1),axis=1) != 3):
        raise ValueError('triangles no longer paired in '+node)
    points = v[ix]
    lo, hi = points.min(1), points.max(1)
    extent, mid = hi-lo, (lo+hi)*.5
    w, h = np.hypot(extent[:,0],extent[:,2]), extent[:,1]
    # Diagonal courtyard windows need the actual horizontal tangent, with a
    # repeatable sign. Orient +Z on side windows and +X on the front elevation.
    lower = points[:,:,[0,2]] - mid[:,None,[0,2]]
    axis = lower[np.arange(len(ix)),np.argmax((lower**2).sum(2),axis=1)]
    idx = np.argmax(abs(axis),axis=1)
    sign = np.where(axis[np.arange(len(ix)),idx] < 0, -1., 1.)
    axis *= (sign/np.maximum(np.linalg.norm(axis,axis=1),1e-8))[:,None]
    u = (lower*axis[:,None,:]).sum(2)/np.maximum(w[:,None],1e-6)+.5
    t = (points[:,:,1]-lo[:,1,None])/np.maximum(h[:,None],1e-6)
    role = kinds(material,node,w,h,lo[:,1])
    # Exclude non-rectangular caps and inclined cuts from the frame pass.
    error = np.maximum(abs(u-np.round(u)),abs(t-np.round(t))).max(1)
    role[error > .02] = 4
    key = np.rint(mid*2).astype('int64')
    shade = ((key[:,0]*73856093 ^ key[:,1]*19349663 ^ key[:,2]*83492791) % 101) % 16
    coord, metric = (np.zeros((len(v),2),dtype='<f4') for _ in range(2))
    coord[ix,0] = np.clip(u,0,1)+2*role[:,None]
    coord[ix,1] = np.clip(t,0,1)+2*shade[:,None]
    metric[ix] = np.column_stack([w,h])[:,None,:]
    records = np.column_stack([mid,w,h,axis,lo[:,1],hi[:,1],shade])
    return coord,metric,role,records


def register(path,report,sidecar):
    src = path.read_bytes()
    size, = struct.unpack_from('<I',src,12)
    doc = json.loads(src[20:20+size])
    buf = bytearray(src[28+size:])
    if len(doc['buffers']) != 1 or len(buf)%4:
        raise ValueError('unexpected runtime GLB layout')

    def array(i):
        a = doc['accessors'][i]
        view = doc['bufferViews'][a['bufferView']]
        dt = np.dtype({5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']])
        n = {'VEC3':3,'SCALAR':1}[a['type']]
        return np.ndarray((a['count'],n),dt,src,28+size+view.get('byteOffset',0)+a.get('byteOffset',0),
                          (view.get('byteStride',dt.itemsize*n),dt.itemsize))

    def append(a):
        view = dict(buffer=0,byteLength=a.nbytes,byteOffset=len(buf),target=34962)
        acc = dict(bufferView=len(doc['bufferViews']),componentType=5126,count=len(a),type='VEC2')
        doc['bufferViews'].append(view)
        doc['accessors'].append(acc)
        buf.extend(a.tobytes())
        return len(doc['accessors'])-1

    # The browser imports the compressed original to keep its native mesh
    # instances. Supply the same two streams by glTF mesh and primitive ID.
    streams = bytearray(b'F046')
    count,groups,seen = Counter(),Counter(),set()
    with report.open('w',encoding='utf-8-sig',newline='') as f:
        rows = csv.writer(f)
        rows.writerow(FIELDS)
        for obj in doc['nodes']:
            if 'mesh' not in obj:
                continue
            node = obj.get('name','')
            group = obj.get('extras',{}).get('Campus group','')
            for j,part in enumerate(doc['meshes'][obj['mesh']]['primitives']):
                m = doc['materials'][part['material']]
                if classify(m)!=9 or 'baseColorTexture' in m['pbrMetallicRoughness']:
                    continue
                if m['name']=='OC | clear pavilion glass': # replaced by the transparent ribbed shell
                    continue
                tag = (obj['mesh'],j)
                if tag in seen or 'rotation' in obj or 'matrix' in obj:
                    raise ValueError('unbaked glazing transform '+node)
                seen.add(tag)
                at = part['attributes']
                v = array(at['POSITION'])*obj.get('scale',[1]*3)+obj.get('translation',[0]*3)
                ix = array(part['indices']).reshape(-1,6)
                coord,metric,role,records = panel_data(v,ix,node,m['name'])
                at['TEXCOORD_0'],at['TEXCOORD_1'] = append(coord),append(metric)
                streams.extend(struct.pack('<III',*tag,len(v)))
                streams.extend(coord.tobytes())
                streams.extend(metric.tobytes())
                count.update(STYLES[i] for i in role)
                groups[group] += int(np.sum(role!=4))
                for k,record in enumerate(records.round(4).tolist()):
                    rows.writerow([group,node,m['name'],k,STYLES[role[k]],*record])
    sidecar.write_bytes(streams)
    doc['buffers'][0]['byteLength'] = len(buf)
    js = json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
    js += b' '*(-len(js)%4)
    path.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+
                     js+struct.pack('<II',len(buf),0x004e4942)+buf)
    return dict(parts=len(seen),faces=dict(count),groups=dict(groups))
