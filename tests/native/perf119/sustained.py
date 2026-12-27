"""Within-session stability of V119 soak runs, kept separate from paired.py.

The second loop is a long campus trip. After it, compare the recurring
play actions, excluding the one dorm that changes every lap. Every wall-time
gap remains in endurance.py's overall distribution and in the source clocks.
"""
import argparse
import csv
import json
from pathlib import Path

import numpy as np

from analyze import intervals, read
from endurance import trend


SHARED = [
    'gate', 'run', 'skate', 'spin-pitch-ramp', 'spin-brook-walk',
    'spin-library', 'spin-north-stop', 'spin-food-pickup-locker',
    'spin-bridge', 'spin-academic', 'first-floor', 'floor1', 'floor2',
    'floor0', 'hall-A', 'hall-H', 'water-gold', 'water-night',
    'water-noon', 'water-neutral',
]
COUNTERS = ['heapMiB', 'v8MiB', 'privateMiB', 'rssMiB', 'dedicatedMiB',
            'sharedMiB', 'geometries', 'textures', 'programs', 'objects',
            'dom', 'nodes', 'jsEventListeners', 'documents', 'WorkerGlobalScopes',
            'DetachedScriptStates', 'ArrayBufferContents']


def inspect(folder):
    base = read(folder / 'analysis.json')
    if base['incomplete']:
        raise ValueError(f'Incomplete run: {folder}')
    src = read(folder / 'raw.json.gz')
    info, log = src['info'], src['log']
    if (base['folder'] != info['folder'] or base['browser'] != info['browser']
            or base['cycles'] != src['lapCount'] or base['distance'] != src['end']['distance']):
        raise ValueError(f'Stale analysis: {folder}')
    marks = log['markers']
    names = [r['name'] for r in marks]
    times = np.array([r['t'] for r in marks])
    start, end = [times[names.index(s)] for s in ('soak/start', 'soak/stop')]
    clocks = np.fromfile(folder / 'submits.f64le', dtype='<f8')
    if (len(clocks) != src['end']['frame'] or np.any(np.diff(clocks) < 0)
            or np.any(np.diff(times) < 0) or not np.all(np.isfinite(clocks))):
        raise ValueError(f'Corrupt clock stream: {folder}')
    stamps = clocks[(clocks >= start) & (clocks <= end)]
    gaps = np.diff(stamps)
    full = base['submits']['all']
    if (len(gaps) != full['n'] or abs(max(gaps)-full['max']) > .001
            or abs((end-start)/1000-base['duration']) > .001):
        raise ValueError(f'Submission count or peak mismatch: {folder}')
    issues = [k for k in ('crashes', 'context', 'errors', 'invalidLoop') if base[k]]
    # The standalone static server has no authenticated account endpoint.
    # Record expected guest checks, but flag every other HTTP failure.
    guest = base['http'].count([404, '/api/me'])
    if guest != len(base['http']):
        issues.append('http')
    focus = log['visibility']
    at_start = [r for r in focus if r[0] <= start]
    visible = at_start[-1:] + [r for r in focus if start < r[0] < end]
    if (not at_start or any(s != 'visible' or not f for _, s, f in visible)
            or any(r['hidden'] or not r['valid'] or not r['focused'] for r in base['memory'])):
        issues.append('unfocusedOrInvalid')
    all_plays, shared, rows = [], [], []
    gates = base['gates']
    visits = [i for i, key in enumerate(names) if key.startswith('cycle/')]
    if not len(visits) == len(gates) == base['cycles']:
        raise ValueError('Incomplete return checkpoints')
    for k, j in enumerate(visits):
        if names[j] != f'cycle/{k}' or gates[k]['label'] != f'gate-{k}':
            raise ValueError('Unexpected loop numbering')
        finish = visits[k+1] if k+1 < len(visits) else names.index('soak/stop')
        plays = [i for i in range(j, finish) if names[i].startswith('play/')]
        dorm = 'BCDEFGH'[k % 7]
        expected = SHARED[:15] + ['hall-'+dorm] + SHARED[15:]
        if [names[i][5:] for i in plays] != expected:
            raise ValueError(f'Action sequence changed at loop {k}, review the matching rules')
        same, other = [], []
        for ix, i in enumerate(plays):
            a, b = np.searchsorted(stamps, times[i:i+2], side='left')
            dt = np.diff(stamps[a:b])
            if not len(dt):
                issues.append('emptyAction')
            (other if ix == 15 else same).append(dt)
        common = np.concatenate(same)
        all_dt = np.concatenate(same+other)
        if not issues and len(all_dt) != base['submits']['blocks'][k]['play']['n']:
            raise ValueError(f'Cross-check failed for interior play intervals, loop {k}')
        all_plays.append(len(all_dt))
        shared.append(common)
        g = gates[k]
        rows.append(dict(case=folder.name, cycle=k+1, variedDorm=dorm,
                         since=(times[j]-start)/1000, returnSec=g['sec'],
                         **intervals(common), **{c: g.get(c) for c in COUNTERS}))
    if not issues and sum(all_plays) != base['submits']['play']['n']:
        raise ValueError('Did not reconcile all recorded play intervals')
    recording = dict(case=folder.name, folder=base['folder'], issues=sorted(set(issues)),
                     seconds=base['duration'], distance=base['distance'], cycles=base['cycles'],
                     guestChecks404=guest, socialAttempts=len(base['social']),
                     socialErrors=[v['error'] for v in base['social'] if 'error' in v],
                     device=src['start']['renderer'], browser=info['browser'],
                     resolution=src['start']['size'], prefs=info['prefs'],
                     frames=full['n'], wholeMaxMs=full['max'], wholePer100=full['per100'],
                     play=base['submits']['play'], ring=base['submits']['ring'],
                     gcCheckpoints=[{k:v.get(k) for k in ['label','sec',*COUNTERS]}
                                    for v in base['memory'] if v['gc']])
    if issues:
        return recording, rows
    # At least two non-overlapping blocks. Use two loops at each end if possible.
    count = min(2, (len(rows)-2)//2)
    if count > 0 and base['submits']['blocks'][1]['ring'].get('s', 0) > 120:
        recording['windowCycles'] = count
        for k, offset in [('early',2), ('late',len(rows)-count)]:
            dt = np.concatenate(shared[offset:offset+count])
            recording[k] = dict(cycles=list(range(offset+1,offset+count+1)), **intervals(dt))
    # F contains the gallery. Its first visit and the campus ring change the
    # resident asset set. Don't project warm-up growth over the whole session.
    first_f = next((k for k, r in enumerate(rows) if r['variedDorm'] == 'F'), None)
    if first_f is not None:
        recording['galleryCycle'] = first_f + 1
        if len(gates) >= first_f + 2:
            recording['afterGallery'] = trend(gates[first_f:])
    return recording, rows


def export(out, sessions):
    seen, keys = set(), set()
    summary, rows = [], []
    for folder in sessions:
        if folder.resolve() in seen or folder.name in keys:
            raise ValueError('Use unique session folders')
        seen.add(folder.resolve())
        keys.add(folder.name)
        rec, laps = inspect(folder)
        summary.append(rec)
        rows.extend(laps)
        print(folder.name, len(laps), 'cycles', 'issues', rec['issues'],
              'windows', rec.get('windowCycles', 0), 'NPC timeouts/errors', len(rec['socialErrors']))
    out.mkdir(parents=True, exist_ok=True)
    with (out/'cycles.csv').open('w', newline='', encoding='utf-8-sig') as stream:
        keys = list(dict.fromkeys(k for item in rows for k in item))
        writer = csv.DictWriter(stream, fieldnames=keys)
        writer.writeheader()
        writer.writerows(rows)
    (out/'sessions.json').write_text(json.dumps(summary, ensure_ascii=False, allow_nan=False,
                                                indent=2), encoding='utf8')
    return summary


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('sessions', type=Path, nargs='+', help='Analyzed directories from endurance.py')
    args = parser.parse_args()
    export(args.output, args.sessions)
