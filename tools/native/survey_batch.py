"""Close-up survey. Use the same baked vertices on both renderers."""
from importlib import import_module
from collections import defaultdict
import json
from pathlib import Path
import numpy as np

def assemble(S, package, areas, version, prefix):
    # Preserve registration order for repeatable mesh names and vertex ranges.
    records, groups = [], defaultdict(list)
    def station(refs, title, note, target, eye, profile=24, fov=45):
        key = f'{prefix}{len(records)+1:03d}'
        x, y, z = target
        record = dict(id=key, area=area, name=title, refs=refs.split(), estimate=note,
                      target=list(target), camera=[round(a+b,4) for a,b in zip(target,eye)], fov=fov)
        shape = S()
        groups[(round(x/19),round(z/19),profile)].append((record, shape))
        records.append(record)
        return shape

    for module, area in areas:
        import_module('.'+module, package).build(station)
    batches = {}
    def pack(profile, parts):
        key = f'fw{version}{len(batches):03d}'
        vs, cs, fs = [], [], []
        base = 0
        for record,v,c,f in parts:
            record.update(mesh=key, first=base, vertices=len(v), triangles=len(f),
                          bounds=np.concatenate([v.min(0),v.max(0)]).round(4).tolist())
            vs.append(v)
            cs.append(c)
            fs.append(f+base)
            base += len(v)
        v = np.vstack(vs)
        x,_,z = (v.min(0)+v.max(0))*.5
        obj = S()
        arrays = (v-[x,0,z],np.vstack(cs),np.vstack(fs))
        obj.shade = lambda: arrays
        batches[key] = (obj,round(float(x),5),round(float(z),5),profile)

    for (_,_,profile), entries in groups.items():
        parts, size = [], 0
        for record, shape in entries:
            v,c,f = shape.shade()
            if not len(v) or len(v)>60000 or not len(f):
                raise ValueError('Check geometry for '+record['id'])
            if size+len(v)>60000 and parts:
                pack(profile,parts)
                parts, size = [],0
            parts.append((record,v.astype(float),c,f.astype(np.int64)))
            size += len(v)
        if parts:
            pack(profile,parts)
    return records,batches

def register(bake,S,objects,add,layout,data):
    _,batches=bake(S)
    for key,(obj,x,z,profile) in batches.items():
        if key in objects or layout['campus'].get(key):
            raise ValueError('Duplicate detail cell '+key)
        objects[key]=obj
        data['relief36'][key]=profile
        add(key,x,z)

def write_manifest(bake, version):
    from bloom import Sculpture
    rows,_=bake(Sculpture)
    path=Path(__file__).resolve().parents[2]/f'docs/model-calibration/details-{version}.json'
    path.write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False) for r in rows)+'\n]\n',encoding='utf-8')
