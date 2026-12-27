"""Reconcile destination-click timing without changing the suite statistics.

For each recorded action, keep the route marker, actual event, first draw
matching the target scene ID, first regular submission and explicit state check.
The latter includes test harness/animation frame waits; it is not input latency.
"""
from argparse import ArgumentParser
from collections import Counter
import csv
import json
from pathlib import Path
import numpy as np
from analyze import read, frames, spans, submit_clock


def label(action):
    kind, which = action.split('/', 1)
    if which.startswith('gym'):
        return 'arrived/' + which
    if kind == 'jump':
        return 'arrival/' + which
    if kind == 'enter':
        return 'entered/' + which
    if kind == 'exit' and which.startswith('dorm-'):
        return 'outside/' + which[5:]
    return action


def check(path, run):
    d = read(path)
    raw, c, flags = frames(d)
    marks, offset = spans(d)
    markers = iter(m for m in d['log']['markers'] if m['selected'])
    recorded = iter(run['arrivals'])
    submits = submit_clock(raw, c, flags) + offset
    foreground = flags['submitted'] & ~flags['background']
    regular = foreground & ~(flags['paused'] | flags['loading'] | flags['held'] | flags['waiting'])
    scene = c['scene'].astype(int)
    for n, (key, i, j, begin) in enumerate(marks):
        m = next(markers)
        if not key.startswith(('jump/', 'enter/', 'floor/', 'exit/')):
            continue
        row = next(recorded)
        if row['action'] != key or abs(begin - row['atMs']) > .001:
            raise ValueError(f'Action order differs in {path} near {key}')
        start = m['t']
        stop = marks[n + 1][3] + offset if n + 1 < len(marks) else float('inf')
        event = next((e for e in d['log']['ui'] if start <= e['start'] < stop), None)
        proof = next((q for q in d['log']['checks'] if start <= q['t'] < stop + 1
                      and q['label'] == label(key)), None)
        issues = []
        target = row['target']
        if not proof:
            issues.append('no-check')
        elif proof['scene'] != target or not proof['valid']:
            issues.append('check-differs')
        if not event:
            issues.append('no-event')
        if row.get('missing') or row.get('crossedMarker'):
            issues.append('first-outside')
        # Scope a same-scene action to the actual click, not the preceding
        # Playwright call. Use the next submit after the click even if the
        # original marker happened just before an extra update.
        click = event['start'] if event else None
        first = ordinary = None
        witness=row.get('mainDraw')
        if click is not None and (target in raw['scenes'] or witness):
            if row.get('row') is not None and submits[row['row']] < click - .15:
                issues.append('draw-before-event')
            index=raw['scenes'].index(target) if target in raw['scenes'] else -1
            earliest=max(click,witness['t']) if witness else click
            mask = (scene[i:j] == index) & (submits[i:j] >= earliest - .15)
            times = submits[i:j]
            later = times[mask & foreground[i:j]]
            regular_times = times[mask & regular[i:j]]
            if len(later):
                first = float(later[0] - click)
            if len(regular_times):
                ordinary = float(regular_times[0] - click)
        if first is None:
            issues.append('no-draw-after-event')
        if ordinary is None:
            issues.append('no-regular-in-segment')
        yield dict(file=path.name, action=key, target=target, markerMs=start,
                   clickMs=click, markerToDrawMs=row.get('firstMs'), clickToDrawMs=first,
                   clickToRegularMs=ordinary, event=event and event['key'],
                   clickToCheckMs=proof['t'] - click if proof and click is not None else None,
                   check=proof and proof['label'], floor=proof and proof.get('floor'),
                   pausedAtCheck=proof and proof.get('paused'), review=','.join(issues))
    if next(recorded, None) is not None:
        raise ValueError('Unexpected trailing arrival')


def report(folder):
    options = read(folder / 'run.json')['options']
    paired = read(folder / (options['mode'] + '.json'))
    results = []
    for side in ('before', 'after'):
        for n, run in enumerate(paired[side]['runs'], 1):
            if not run['arrivals']:
                continue
            path = folder / side / Path(run['file']).name
            rows = list(check(path, run))
            assert len(rows) == len(run['arrivals'])
            results.extend(dict(side=side, trial=n, **row) for row in rows)
    reviews = Counter(code for r in results for code in r['review'].split(',') if code)
    output = dict(reviews=reviews, actions=results)
    (folder / 'arrivals.json').write_text(json.dumps(output, indent=1, allow_nan=False), 'utf8')
    if results:
        with (folder / 'arrivals.csv').open('w', newline='', encoding='utf-8-sig') as f:
            writer = csv.DictWriter(f, fieldnames=results[0].keys())
            writer.writeheader()
            writer.writerows(results)
    print(folder.name, len(results), 'actions', dict(reviews))
    return output


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folders', type=Path, nargs='+')
    for p in parser.parse_args().folders:
        report(p)
