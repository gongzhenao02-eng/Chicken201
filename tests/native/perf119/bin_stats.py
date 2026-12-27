"""Aggregate sampled GPU timer groups. Reject partial or disjoint frame totals."""
from collections import defaultdict
import statistics as st
import gzip
import json
import sys
from pathlib import Path


def stats(folder):
    with gzip.open(folder/'gpu.json.gz', 'rt', encoding='utf8') as f:
        data = json.load(f)
    frames = defaultdict(lambda: defaultdict(list))
    for r in data['rows']:
        frames[r['label']][r['frame']].append(r)
    out = {}
    print(folder.name, 'missing', data['missed'], 'disjoint', data['lost'])
    for name, rows in frames.items():
        complete = [r for r in rows.values() if all(q['us'] is not None for q in r)]
        if not complete:
            print(name, 'no complete groups')
            continue
        n = len(complete)
        bins = defaultdict(lambda: [0., 0., 0.])
        for frame in complete:
            for r in frame:
                entry = bins[r['bin']]
                entry[0] += r['us']/n
                entry[1] += r['calls']/n
                entry[2] += r['triangles']/n
        total = st.mean(sum(v['us'] for v in r) for r in complete)
        draw = st.mean(sum(v['calls'] for v in r) for r in complete)
        ranked = dict(sorted(bins.items(), key=lambda a: -a[1][0]))
        out[name] = {'sampled': len(rows), 'complete': n, 'us': total, 'calls': draw, 'bins': ranked}
        print(name, n, round(total), *(str(k)+':'+str(round(v[0])) for k, v in list(ranked.items())[:6]))
    (folder/'analysis.json').write_text(json.dumps(out, indent=2), encoding='utf8')


if __name__ == '__main__':
    for d in sys.argv[1:]:
        stats(Path(d))
