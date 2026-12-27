"""Compare alternating GPU query blocks at locked views. Not normal play."""
import argparse
from collections import defaultdict
import gzip
import json
from pathlib import Path
import statistics


def stats(path):
    with gzip.open(path/'overdraw.json.gz','rt',encoding='utf8') as stream:
        obj=json.load(stream)
    assert not obj['info']['errors'] and not obj['info']['crashes']
    assert not obj['pending'] and not obj['dropped']
    grouped=defaultdict(lambda:defaultdict(list))
    for row in obj['rows']:
        assert row['gpu'] is not None
        grouped[row['key']][int(row['mode'])].append(row)
    modes=sorted(set(mode for camera in grouped.values() for mode in camera))
    ref=1 if len(modes)>2 else 0
    by_view={}
    for key,camera in grouped.items():
        assert modes==sorted(camera)
        assert len({tuple(row['view']) for rows in camera.values() for row in rows})==1
        assert all(len(rows)==int(obj['samples'])*2 for rows in camera.values())
        by_view[key]={mode:{k:statistics.median(r[k] for r in rows)
                            for k in ('gpu','cpu','calls','triangles')} for mode,rows in camera.items()}
    out={}
    print(path.name,len(by_view),'fixed cameras',len(obj['rows']),'GPU samples')
    print('mode',*modes)
    for spot in ['all',*obj['targets']]:
        views=[v for key,v in by_view.items() if spot=='all' or key.split('/')[0]==spot]
        means={m:{k:statistics.mean(v[m][k] for v in views)
                for k in ['gpu','cpu','calls','triangles']} for m in modes}
        for mode in modes:
            dt=[v[mode]['gpu']-v[ref]['gpu'] for v in views]
            means[mode].update(delta=statistics.mean(dt),median=statistics.median(dt),
                costlier=sum(x>.35 for x in dt),better=sum(x<-.35 for x in dt),worst=max(dt))
        out[spot]=means
        print(spot,*[f"{means[mode]['gpu']:.2f}" for mode in modes])
    for k in ['cpu','calls','triangles','better','costlier','worst']:
        print(k,*(round(out['all'][m][k],2) for m in modes))
    (path/'summary.json').write_text(json.dumps({'reference':ref,'stats':out,'views':by_view,
        'links':obj.get('links')},ensure_ascii=False,indent=1),encoding='utf8')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folders',type=Path,nargs='+')
    for folder in parser.parse_args().folders:stats(folder)
