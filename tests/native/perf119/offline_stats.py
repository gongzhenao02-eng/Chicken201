"""Offline activation time and the concurrent draw workload. Durations can overlap."""
from pathlib import Path
import argparse
import json
import re
import collections

from analyze import read, frames, spans, submit_clock, intervals, pct, wall_intervals


def operations(cache):
    # Probe copies only. Service worker timeOrigin and the document's timeOrigin differ.
    probe = cache['probed']
    events = {k: t - cache['timeOrigin'] for k, t in probe['events']}
    methods = collections.defaultdict(list)
    for item in probe['rows']:
        op, start, duration, url, *fields = item
        if start - cache['timeOrigin'] < events['activate']:
            methods[op].append((start-cache['timeOrigin'], duration, url, fields))
    by_method = {}
    for op, rows in sorted(methods.items()):
        durations = [v[1] for v in rows]
        by_method[op] = {
            'count': len(rows), 'sum': sum(durations), 'p95': pct(durations, .95),
            'max': max(durations), 'last': max(t+dt for t, dt, _, _ in rows),
            'largest': sorted(rows, key=lambda x: -x[1])[:6]
        }
        if op in ('read', 'digest', 'fetch'):
            by_method[op]['MiB'] = sum(fields[0] for _, _, _, fields in rows) / 2**20
        if op == 'match':
            by_method[op]['hits'] = sum(fields[0] for _, _, _, fields in rows)
    legacy = collections.defaultdict(list)
    for t, dt, u, _ in methods['put']:
        group = ('large' if re.search(r'\.(bin|glb|wav|png|json|stand|otf|jpg|webp)$', u) and
                 '/npc-director/assets/models/' not in u and '/gallery/' not in u else 'light')
        legacy[group].append(t+dt)
    return dict(events=events, methods=by_method, originalLanes={k: max(v) for k, v in legacy.items()})


def summarize(folder):
    d = read(folder/'raw.json.gz')
    cache = d['cache']
    ts = {}
    for k, t in cache['events']:
        ts.setdefault(k, t)
    raw, c, flags = frames(d)
    _, origin = spans(d)
    clock = submit_clock(raw, c, flags) + origin
    wall = wall_intervals(clock)
    first, last = ts['register'], ts['check']
    mask = (clock>=first) & (clock<=last) & (wall>0)
    during = intervals(wall[mask])
    out = dict(folder=folder.name, revision=d['revision'], cold=d['start']['ready'], timestamps=ts,
               afterReadyMs=first-d['start']['ready'], untilCheckMs=last-first,
               valid=cache['valid'], members=len(cache['members']), during=during,
               usageMiB=cache['storage']['usage']/2**20)
    if cache['probed']:
        out.update(operations(cache))
    (folder/'offline.json').write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding='utf8')
    print(folder.name, 'nav→register→check', *[round(v) for v in (first, last)], 'ready→register',
          round(out['afterReadyMs']), 'install window ms', round(last-first), 'draws', during.get('n',0),
          'MiB', round(out['usageMiB'], 2))
    for op, v in out.get('methods', {}).items():
        print(op, v['count'], *[round(v[k], 2) for k in ('sum', 'p95', 'max', 'last')],
              round(v.get('MiB', 0), 2))
    return out


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('folders', nargs='+', type=Path)
    for f in p.parse_args().folders:
        summarize(f)
