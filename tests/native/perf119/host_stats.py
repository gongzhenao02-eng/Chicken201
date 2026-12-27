"""Audit foreground GPU context alongside matching 5 s host counters. Keep all samples."""
from argparse import ArgumentParser
import json
from pathlib import Path
from statistics import median
from collections import defaultdict

import numpy as np
from analyze import read, frames, spans, submit_clock, wall_intervals


def summary(values):
    x = [float(v) for v in values if v is not None and np.isfinite(v)]
    if not x:
        return None
    return dict(n=len(x), mean=sum(x)/len(x), median=median(x), maximum=max(x), minimum=min(x))


def audit(path):
    name=path.name.removesuffix('-host-load.json')
    f=path.with_name(name+'.json.gz')
    d=read(f)
    report=json.loads(path.read_bytes())
    raw, c, flags=frames(d)
    wall=wall_intervals(submit_clock(raw,c,flags))
    _, offset=spans(d)
    first=d['start']['ready']
    last=c['atMs'][-1]+offset
    origin=d['start']['originMs']
    at=c['atMs']+offset
    samples=[]
    for r in report['samples']:
        end=r['time']*1000-origin
        if end<first or end>last:
            continue
        # This window checks for possible observer interference. Do not remove
        # its frames from the run and never label a coincident stall causal.
        mask=flags['submitted'] & (at>=end-r['elapsedMs']-100) & (at<=end+100)
        ticks=wall[mask]
        samples.append(dict(**r,t=end,peakNearMs=float(ticks.max()) if len(ticks) else None))
    rows=[r for r in samples if r['engines'] is not None]
    keys={k for r in rows for k in r['engines'] if k.lower().endswith('/3d')}
    table={}
    for key in sorted(keys):
        v=[r['engines'].get(key,(0,0)) for r in rows]
        table[key]={'pageGroup':summary(x for x,y in v),'other':summary(y for x,y in v)}
    # The trial might copy between GPUs. Keep all engine summaries and
    # identify only the busiest attributed 3D engine, not the physical display.
    primary=max(table,key=lambda key:table[key]['pageGroup']['mean'],default=None)
    end_group=(d.get('metrics1',{}).get('processMemory') or {}).get('list',[])
    def gpu_ids(group):
        return {p['id'] for p in group if p['type']=='GPU'}
    initial=gpu_ids(d['info']['processes'])
    end=gpu_ids(end_group)
    # Triage labels are for choosing a *whole* repeat, never an instruction to
    # discard individual frames/rounds. The compositor is part of "other".
    review=[]
    if primary is not None and table[primary]['pageGroup']['mean']>0:
        bg=[r['engines'].get(primary,(0,0))[1] for r in rows]
        if table[primary]['other']['mean']>=25 or any(min(a,b)>=50 for a,b in zip(bg,bg[1:])):
            review.append('same-engine')
        if any(v['other']['mean']>=40 for k,v in table.items() if k!=primary):
            review.append('another-engine')
    else:
        review.append('unavailable')
    if initial and end and initial!=end:
        review.append('changed-gpu-process')
    if any(r['availableMiB']<1536 for r in samples):
        review.append('memory')
    return dict(file=f.name,review=review,initialGPUUnchanged=(initial==end if initial and end else None),
                byInitialGroup=sum(r.get('initialBrowserGroup',False) for r in samples),renderer=d['start']['renderer'],browser=d['info']['browser'],primary=primary,
                engines=table,active=len(rows),durationMs=float(last-first),
                cpu=summary(r['cpu'] for r in samples),availableMiB=summary(r['availableMiB'] for r in samples),
                collectionMs=summary(r['elapsedMs'] for r in samples),
                peakNearMs=summary(r['peakNearMs'] for r in samples),
                sampleErrors=report.get('sampleError'),samples=samples)


def group(root):
    data=defaultdict(list)
    for side in ('before','after'):
        for path in sorted((root/side).glob('*-host-load.json')):
            d=audit(path)
            data[side].append(d)
            key=d['primary']
            engine=d['engines'].get(key)
            print(side,d['file'],d['active'],key or 'no counters',
                  [round(z['mean'],2) for z in engine.values()] if engine else [],
                  'min free MiB', d['availableMiB'] and round(d['availableMiB']['minimum']),*d['review'])
    if not data:
        raise FileNotFoundError('No samples under before or after. Use run_suite.py --observe-load.')
    return dict(data)


def write(root):
    rows=group(root)
    (root/'host-load.json').write_text(json.dumps(rows,indent=2),encoding='utf8')
    return rows


if __name__=='__main__':
    ap=ArgumentParser(description=__doc__)
    ap.add_argument('folder',type=Path,nargs='+')
    for folder in ap.parse_args().folder:
        write(folder)
