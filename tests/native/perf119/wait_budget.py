"""Independent waiting-time checks on completed run_suite folders, CPU submission clock only.

Run with python wait_budget.py /path/to/output /path/to/suite [another/suite ...].
Each input is a completed run_suite folder. Requires numpy.
"""
from bisect import bisect_right
import math
import json
import csv
from pathlib import Path
from statistics import median
from collections import Counter
from argparse import ArgumentParser
import numpy as np

from analyze import read, frames, spans, submit_clock

# Use exactly the same selection of playable samples as analyze.grouped().
# Additionally label crossings to quantify any boundary effect independently.
BUDGETS = dict(display60=1000/60, over33=33.3, over50=50., over100=100., over200=200.)
FEATURES = ['frameCpuMs', 'mainMs', 'reflect47Ms', 'floorReflectionMs', 'gpuMs', 'uploadMs',
            'compileMs', 'simulationMs', 'cameraMs', 'visibilityMs', 'npcMs', 'hudMs', 'calls', 'triangles']

def measured(ds):
    if not len(ds):
        return {}
    values = sorted(map(float, ds))
    if any(not math.isfinite(t) or t <= 0 for t in values):
        raise ValueError('Expected strictly positive finite submit gaps')
    # Deliberately use another implementation than analyze.intervals.
    # Nearest rank and slow-tail sizes are integer arithmetic. Summation
    # uses math.fsum. Keep every positive sample including zero excess.
    count = len(values)
    elapsed = math.fsum(values)

    def slow_fraction(parts):
        length = (count + parts - 1) // parts
        return 1000 * length / math.fsum(values[-length:])

    record = dict(n=count, s=elapsed/1000, fps=1000*count/elapsed,
                  low1=slow_fraction(100), low01=slow_fraction(1000), max=values[-1])
    for q in (50, 95, 99):
        record['p'+str(q)] = values[(q*count+99)//100 - 1]
    for label, limit in BUDGETS.items():
        first = bisect_right(values, limit)
        excess = math.fsum(x - limit for x in values[first:])
        record[label+'ExcessSecPerMinute'] = excess*60 / elapsed
        if label != 'display60':
            suffix = str(limit).removesuffix('.0')
            record['over'+suffix] = count - first
            record['per'+suffix] = (count - first)*60000 / elapsed
    return record

def phase(audit, key):
    # Endpoints, not inferred intermediate exposure.
    tags = [audit['surfaces'].get(part+'/'+key,{}).get('phase','?')
            for part in ('start','end')]
    return tags[0] if tags[0] == tags[1] else 'mixed'

def close(value, other, key):
    if not math.isclose(value, other, rel_tol=1e-7, abs_tol=.0001):
        raise ValueError((key,value,other))

def inspect_trial(path, trial, common):
    data = read(path)
    r, c, f = frames(data)
    ranges, origin = spans(data)
    times = submit_clock(r, c, f)
    idx = np.flatnonzero(np.isfinite(times))
    valid = f['submitted'] & ~(f['paused'] | f['background'] | f['loading']) & (c['submitIntervalMs'] > 0)
    selected = np.flatnonzero(valid)
    segment = np.full(len(times), -1, dtype=int)
    for n,(name,i,j,_) in enumerate(ranges):
        if name.startswith('play/'):
            segment[i:j] = n
    right = selected[segment[selected] >= 0]
    if not len(right):
        raise ValueError('No foreground gameplay intervals')
    left_pos = idx.searchsorted(right) - 1
    if (left_pos < 0).any():
        raise ValueError('Submitted interval without an observed start')
    left = idx[left_pos]
    ds = c['submitIntervalMs'][right]
    # Old profiler clocks are float32 deltas. Across reset boundaries we never
    # silently equate the current reported interval with the elapsed wall gap.
    boundary = segment[left] != segment[right]
    wall_ms = times[right] - times[left]
    discrepancies = np.abs(ds-wall_ms) > .1
    tags = np.array([ranges[i][0][5:] for i in segment[right]],dtype=object)
    phases = np.array([common[key] for key in tags], dtype=object)
    total = measured(ds)
    for k,v in trial['scenes']['all'].items():
        if k in total:
            close(total[k], v, k)
    if any(k not in trial['scenes']['all'] for k in total if not k.endswith('ExcessSecPerMinute')):
        raise ValueError('Missing gameplay metrics')
    scene_rows = {}
    for key in sorted(set(tags)):
        sel = tags == key
        observed = measured(ds[sel])
        for k,v in trial['scenes'][key].items():
            if k in observed:
                close(v,observed[k],k)
        scene_rows[key] = dict(material=phase(trial['audit'],key), matched=common[key],
                               crosses=int((boundary&sel).sum()), **observed)
    within = measured(ds[~boundary & ~discrepancies])
    by_material = {k:measured(ds[phases == k]) for k in sorted(set(phases))}
    if sum(a.get('n',0) for a in by_material.values()) != total['n']:
        raise ValueError('Unassigned intervals')
    # One row for every interval over 50 ms, plus the three largest for each run.
    slow = np.unique(np.r_[np.flatnonzero(ds > 50),np.argsort(ds)[-3:]])
    samples = []
    for rank in slow[np.argsort(-ds[slow])]:
        i = right[rank]
        witness = dict(file=trial['file'], scene=tags[rank], material=common[tags[rank]],
                       frame=int(i), atMs=float(times[i]+origin), intervalMs=float(ds[rank]),
                       wallGapMs=float(wall_ms[rank]), cross=bool(boundary[rank]), callbacksInBetween=int(i-left[rank]-1))
        witness.update({k:float(c[k][i]) for k in FEATURES})
        if witness['gpuMs'] <= 0:
            witness['gpuMs']=None
        samples.append(witness)
    info = data['info']
    notices = {k:info.get(k) for k in ('warnings','errors','httpErrors','failed','crashes')}
    warm = path.with_name(path.name.replace('.json.gz','-warm.json.gz'))
    if warm.is_file():
        q = read(warm)
        notices['warm'] = {k:q.get('info',{}).get(k) for k in ('warnings','errors','httpErrors','failed','crashes')}
        notices['warmStart'] = {k:q['start'].get(k) for k in ('renderer','size','hidden','focus','sw','timer')}
    counted_gpu = int((c['gpuMs'][right] > 0).sum())
    observed = dict(foregroundTimed=counted_gpu, submitted=len(ds), gpu=r.get('gpu'), storage=r.get('storage'),
                    notices=notices, tally=dict(Counter(m['scene'] for m in data['log'].get('checks',[]) if 'scene' in m)))
    return dict(file=trial['file'], total=total, insideBlock=within, observed=observed,
                crossingCount=int(boundary.sum()), differentGaps=int(discrepancies.sum()),
                differentGapLargestMs=float(np.abs(ds-wall_ms).max()),
                crossingTimeMs=float(ds[boundary].sum()), byMaterial=by_material,
                scenes=scene_rows, worst=samples[:3]), samples

def summary(entries):
    # Call only for parallel rows. A missing measurement is never zero.
    if not entries or not all(entries):
        return {}
    return {k:median(v[k] for v in entries) for k in entries[0] if all(k in e for e in entries)}

def export(folder, out):
    run = read(folder/'run.json')
    suite = read(folder / (run['options']['mode']+'.json'))
    groups = {side:suite[side]['runs'] for side in ('before','after')}
    trials = [r for rs in groups.values() for r in rs]
    if not all(len(group)==run['options']['rounds'] for group in groups.values()):
        raise ValueError('Incomplete trial series')
    scenes = set.union(*(set(t['scenes']) for t in trials)) - {'all'}
    common={}
    for name in sorted(scenes):
        phases = {phase(t['audit'], name) for t in trials}
        common[name] = next(iter(phases)) if len(phases)==1 and phases <= {'entry','light','full','other'} else 'mixed'
    output = dict(group=folder.name, issues=suite['issues'], common=common, budgets=BUDGETS)
    long_rows = []
    for side,rs in groups.items():
        entries = []
        for trial in rs:
            row,witness = inspect_trial(folder / trial['file'],trial,common)
            entries.append(row)
            long_rows.extend(witness)
        by = {k:summary([r['byMaterial'].get(k,{}) for r in entries]) for k in sorted(set(common.values()))}
        output[side] = dict(runs=entries, total=summary([r['total'] for r in entries]),
                            insideBlock=summary([r['insideBlock'] for r in entries]), byMaterial=by)
    out.mkdir(exist_ok=True,parents=True)
    (out/(folder.name+'.json')).write_text(json.dumps(output,ensure_ascii=False,indent=1,allow_nan=False),'utf8')
    with (out/(folder.name+'.csv')).open('w',encoding='utf-8-sig',newline='') as fd:
        csv_writer=csv.DictWriter(fd,fieldnames=list(long_rows[0]))
        csv_writer.writeheader()
        csv_writer.writerows(long_rows)
    print(folder.name, dict(Counter(common.values())), 'seconds/min above the 50 ms budget (A, B)',
          *(round(output[v]['total']['over50ExcessSecPerMinute'], 3) for v in groups))
    return output

if __name__=='__main__':
    p = ArgumentParser(description=__doc__)
    p.add_argument('output',type=Path)
    p.add_argument('folders',nargs='+',type=Path)
    args=p.parse_args()
    if len({folder.name.casefold() for folder in args.folders}) != len(args.folders):
        p.error('Use distinct input directory names to avoid overlapping CSV or JSON outputs.')
    for folder in args.folders:
        export(folder,args.output)
