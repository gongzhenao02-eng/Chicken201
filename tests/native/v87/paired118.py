"""Read back real PNGs from rooms118.cjs, rejecting any change of viewpoint.
Call with an unfiltered control directory, filtered output and result file.
"""
from pathlib import Path
import sys,json
from PIL import Image
import numpy as np
control,filtered,save=map(Path,sys.argv[1:])
def read(folder):
    rows=json.loads((folder/'metrics.json').read_bytes())
    return {r['name']:r for r in rows}
def pixels(folder,key):
    with Image.open(folder/(key+'.png')) as im:
        return np.asarray(im,dtype=np.int16)
a,b=read(control),read(filtered)
assert a.keys()==b.keys() and list(a)==list(b) and a
groups={}; stats=[];fail=[]
for key,x in a.items():
    y=b[key]
    for f in ('pose','camera','projection','position','gl','clear','w','h'):
        assert x[f]==y[f],(key,f)
    assert not x['gl']
    diff=np.abs(pixels(control,key)-pixels(filtered,key))
    assert diff.shape[2]>=3
    maxDiff=diff.max(axis=2)
    item=dict(name=key,scene=x['pose']['scene'],before=x['triangles'],after=y['triangles'],
              calls=[x['calls'],y['calls']],walkable=x['clear'],pixels=maxDiff.size,
              changed=int((maxDiff>0).sum()),large=int((maxDiff>12).sum()),peak=int(maxDiff.max()),mae=float(diff[:,:,:3].mean()))
    stats.append(item)
    if item['large'] or item['mae']>.002 or y['triangles']>x['triangles']:fail.append(key)
    kind='arena' if key.startswith('gym-') else 'public' if x['pose']['grid'] else 'other'
    group=groups.setdefault(kind,dict(n=0,exact=0,before=0,after=0,changed=0,pixels=0,large=0))
    group['n']+=1
    group['exact']+=int(item['changed']==0)
    for f in ('before','after','changed','pixels','large'):group[f]+=item[f]
for v in groups.values():v['reduction']=round(100-100*v['after']/v['before'],3)
save.write_text(json.dumps(dict(groups=groups,failures=fail,pairs=stats),indent=1)+'\n')
print(json.dumps(groups))
for r in stats:
    if r['changed']:print(r['name'],r['changed'],r['large'],r['peak'],r['mae'])
assert not fail,fail
print('PASS',len(stats),'camera pairs')
