"""Join existing compileAsync events to the exact gameplay submission intervals.

These are wall-clock windows of *completed* calls, including scheduled waits.
They are neither GPU time nor proof that the driver was working throughout.
Do not drop overlaps from a benchmark. Use them to select a separate control.
"""
from argparse import ArgumentParser
from collections import defaultdict
import csv
import json
from math import isclose, isfinite
from pathlib import Path

import numpy as np

from analyze import frames, read, spans, submit_clock


def combine(pairs):
    merged = []
    for left, right in sorted(pairs):
        if not (isfinite(left) and isfinite(right) and right >= left):
            raise ValueError('Invalid compileAsync clock')
        if merged and left <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(right, merged[-1][1]))
        else:
            merged.append((left, right))
    return merged


def intersect(begin, end, windows):
    # The union is important. Four outstanding promises can cover a single gap.
    result = np.zeros_like(begin, dtype=float)
    for left, right in windows:
        result += np.maximum(0, np.minimum(right, end) - np.maximum(left, begin))
    if np.any(result > end - begin + 0.001):
        raise ValueError('Duplicate elapsed time')
    return result


def calculate(path, threshold):
    d = read(path)
    raw, c, flags = frames(d)
    ranges, offset = spans(d)
    at = submit_clock(raw, c, flags)
    calls = sorted((e['atMs'] - e['value'], e['atMs'])
                   for e in raw['events'] if e['kind'] == 'compile-async')
    lengthy = [(a, b) for a, b in calls if b - a >= threshold]
    scenes = defaultdict(list)
    for label, i, j, _ in ranges:
        if label.startswith('play/'):
            scenes[label[5:]].append((i, j))
            scenes['all'].append((i, j))
    playing = flags['submitted'] & ~(flags['background'] | flags['paused'] | flags['loading'])
    idx = np.flatnonzero(playing & (c['submitIntervalMs'] > 0))
    ends = at[idx]
    elapsed = c['submitIntervalMs'][idx]
    starts = ends - elapsed
    any_pending = intersect(starts, ends, combine(calls))
    long_pending = intersect(starts, ends, combine(lengthy))
    rows = []
    for key, runs in scenes.items():
        use = np.zeros(len(idx), dtype=bool)
        for i, j in runs:
            use[idx.searchsorted(i):idx.searchsorted(j)] = True
        ms = float(elapsed[use].sum())
        if ms == 0:
            continue
        overlap = float(long_pending[use].sum())
        significant = use & (elapsed > 50)
        rows.append(dict(scene=key, intervals=int(use.sum()), playMs=ms,
                         anyRecordedMs=float(any_pending[use].sum()),
                         longRecordedMs=overlap, longRecordedPct=100 * overlap / ms,
                         over50=int(significant.sum()),
                         over50Intersecting=int((significant & (long_pending > 0)).sum())))
    total = next(r for r in rows if r['scene'] == 'all')
    for k in ('intervals', 'playMs', 'anyRecordedMs', 'longRecordedMs', 'over50', 'over50Intersecting'):
        if not isclose(total[k], sum(r[k] for r in rows if r is not total), abs_tol=1e-4):
            raise ValueError(f'{path} overlapping scenes for {k}')
    return dict(file=path.name, calls=len(calls), longCalls=len(lengthy), scenes=rows,
                # Browser Performance timeline in ms, same clock as the markers.
                completed=[dict(startMs=a + offset, endMs=b + offset, ms=b - a) for a, b in calls])


def export(root, threshold):
    mode = json.loads((root / 'run.json').read_bytes())['options']['mode']
    paired = json.loads((root / (mode + '.json')).read_bytes())
    out = {'minimumMs': threshold, 'before': [], 'after': []}
    table = []
    for side in ('before', 'after'):
        files = sorted(f for f in (root / side).glob(mode + '-*.json.gz')
                       if f.name.removeprefix(mode + '-').removesuffix('.json.gz').isdigit())
        if not files or len(files) != len(paired[side]['runs']):
            raise ValueError(f'Incomplete {side} capture in {root}')
        for path in files:
            data = calculate(path, threshold)
            out[side].append(data)
            for r in data['scenes']:
                table.append(dict(side=side, file=data['file'], **r))
            all_play = next(r for r in data['scenes'] if r['scene'] == 'all')
            print(root.name, side, data['file'], data['longCalls'], 'long calls,',
                  round(all_play['longRecordedPct'], 1), '% of play overlapped')
        # Cross-check the grouped play denominator and count of slow intervals.
        def fingerprint(n, secs, stalls):
            return int(n), round(secs, 3), int(stalls)
        a = sorted(fingerprint(r['intervals'], r['playMs'] / 1000, r['over50'])
                   for item in out[side] for r in item['scenes'] if r['scene'] == 'all')
        b = sorted(fingerprint(t['scenes']['all']['n'], t['scenes']['all']['s'],
                               t['scenes']['all']['over50']) for t in paired[side]['runs'])
        if a != b:
            raise ValueError(f'Play time or stalls differ from original {root} {side}')
    (root / 'overlap.json').write_text(json.dumps(out, ensure_ascii=False, allow_nan=False), 'utf8')
    with (root / 'overlap.csv').open('w', newline='', encoding='utf-8-sig') as f:
        rows = csv.DictWriter(f, fieldnames=table[0].keys())
        rows.writeheader()
        rows.writerows(table)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folders', type=Path, nargs='+')
    parser.add_argument('--minimum-ms', type=float, default=5000)
    args = parser.parse_args()
    if not isfinite(args.minimum_ms) or args.minimum_ms < 0:
        parser.error('Choose a finite non-negative duration')
    for folder in args.folders:
        export(folder, args.minimum_ms)
