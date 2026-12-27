"""Analyze non-blocking, individual GPU pass queries. Exclude incomplete frame groups."""
import gzip
import json
import statistics as st
import sys
from collections import defaultdict, Counter
from pathlib import Path


def average(lines, key, *, complete=False):
    xs = [r[key] for r in lines if r.get(key) is not None]
    if not xs or complete and len(xs) != len(lines):
        return None
    return round(st.mean(xs), 5)


def per_run(filename):
    with gzip.open(filename, 'rt', encoding='utf8') as f:
        raw = json.load(f)
    labels = defaultdict(list)
    for r in raw['rows']:
        if r['label'] not in ('load', 'change'):
            labels[r['label']].append(r)
    scenes = {}
    for label, rows in labels.items():
        passes = defaultdict(list)
        per_frame = defaultdict(list)
        for r in rows:
            passes[r['pass']].append(r)
            per_frame[r['frame']].append(r)
        groups = [v for v in per_frame.values() if sum(r['pass'] == 'main' for r in v) == 1]
        summed = [{key: sum(r[key] for r in v) if all(r[key] is not None for r in v) else None
                   for key in ('gpu', 'cpu', 'calls', 'triangles')} for v in groups]
        result = dict(frames=len(groups), passes={})
        for key, items in {**passes, 'sum': summed}.items():
            result['passes'][key] = {
                'n': len(items),
                'nGPU': sum(r['gpu'] is not None for r in items),
                'perMain': round(len(items) / len(groups), 5) if groups else None,
                'dimensions': Counter(f"{r['w']}x{r['h']}" for r in items if 'w' in r),
                **{k: average(items, k) for k in ['gpu', 'cpu', 'calls', 'triangles']}}
        scenes[label] = result
    return dict(file=filename.name, browser=raw['info']['browser'], driver=raw['start']['renderer'],
                skipped=raw['skipped'], disjoint=raw['disjoint'], pending=raw['pending'], scenes=scenes)


def median(runs):
    out = {}
    for name in runs[0]['scenes']:
        rows = [run['scenes'][name]['passes'] for run in runs]
        merged = {}
        for key in sorted(set().union(*(r.keys() for r in rows))):
            p = [r[key] for r in rows if key in r]
            merged[key] = dict(rounds=len(p))
            for k in ['n', 'nGPU', 'perMain', 'gpu', 'cpu', 'calls', 'triangles']:
                values = [q[k] for q in p if q[k] is not None]
                merged[key][k] = st.median(values) if values else None
        out[name] = merged
    return out


def analyze(directory):
    runs = [per_run(p) for p in sorted(directory.glob('passes-*.json.gz'))]
    assert runs
    out = median(runs)
    (directory/'analysis.json').write_text(json.dumps(dict(runs=runs, median=out), indent=2), encoding='utf8')
    print(directory.name, len(runs), 'runs', 'skipped', [r['skipped'] for r in runs])
    for key, r in out.items():
        sub = r.get('water') or r.get('floor') or {}
        print(key.ljust(14), 'gpu', r['main']['gpu'], '+', sub.get('gpu'), 'x', sub.get('perMain'),
              '=', r['sum']['gpu'], 'cpu', r['sum']['cpu'], 'calls', r['sum']['calls'],
              'triangles', round(r['sum']['triangles']))


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        analyze(Path(arg))
