"""Check for long runs of near-1 Hz callbacks even on a visible, focused page.

This never changes the FPS denominator or filters intervals. An alarm describes
a timing signature. It does not assign a cause or identify actual presentation.
Accepts compressed profile captures from the route harness, including partials.
"""
import argparse
from bisect import bisect_right
from collections import Counter
from pathlib import Path
import gzip
import json
from statistics import median


def read(path):
    with (gzip.open(path, 'rt', encoding='utf-8') if path.name.endswith('.gz') else path.open('r', encoding='utf-8')) as f:
        return json.load(f)


def intervals(values, threshold):
    first = None
    for i in range(len(values)+1):
        if i < len(values) and 950 <= values[i] <= 1050:
            if first is None:
                first = i
        elif first is not None:
            if i-first >= threshold:
                yield first, i
            first = None


def band(samples):
    if not samples:
        return {'n': 0}
    return dict(n=len(samples), low=min(samples), median=median(samples), high=max(samples))


def inspect(data, threshold=8):
    raw, log = data['raw'], data.get('log', {})
    col = {k: i for i, k in enumerate(raw['fields'])}
    rows = raw['rows']
    # profile94.atMs starts when the profiler is constructed. UI capture,
    # document visibility and long tasks use performance.timeOrigin. Recover
    # the offset from paired markers before associating those observations.
    markers = [m for m in log.get('markers', []) if m.get('selected')]
    segments = [e for e in raw.get('events', []) if e['kind'] == 'segment']
    offset = None
    if markers and len(markers) == len(segments):
        offsets = [m['t'] - e['atMs'] for m, e in zip(markers, segments)]
        center = median(offsets)
        if all(abs(v - center) <= 3 for v in offsets):
            offset = center
    if offset is None:
        # Still report stalls but never attribute them to unrelated clicks.
        log = {}
    times = [r[col['atMs']] + (offset or 0) for r in rows]
    if any(a > b for a, b in zip(times, times[1:])):
        raise ValueError('Invalid callback timestamps')
    events = log.get('markers', [])
    stamps = [m['t'] for m in events]
    def label(t):
        i = bisect_right(stamps, t)-1
        return events[i]['name'] if i >= 0 else 'unmarked'
    def sample(src, field):
        return band([e[field] for e in src if e.get(field) is not None])
    base = data.get('start', {})
    info = data.get('info', {})
    notes = []
    callback = [r[col['callbackMs']] for r in rows]
    for first, stop in intervals(callback, threshold):
        origin = first-1
        # callbackMs may refer to an overwritten row on a full ring.
        start = times[origin] if origin >= 0 else times[0]-callback[0]
        end = times[stop-1]
        current = rows[first:stop]
        slots = [r[col['flags']] for r in current]
        def values(key):
            return band([r[col[key]] for r in current])
        ui = [s for s in log.get('ui', []) if start <= s['start'] < end]
        tasks = [duration for t, duration in log.get('long', []) if t < end and t+duration > start]
        visibility = log.get('visibility', [])
        prior = [s for s in visibility if s[0] <= start][-1:]
        visible = prior+[s for s in visibility if start < s[0] <= end]
        main = [r[col['frameCpuMs']] for r in rows[max(0, origin):stop-1]]
        if origin < 0:
            main = [None, *main]
        active = [bool(int(z) & raw['flags']['submitted']) for z in slots]
        phases = Counter(label(t) for t in times[first:stop])
        notes.append(dict(fromMs=start, toMs=end, totalMs=end-start, intervals=len(current),
            first=label(start), last=label(end), endsByAction=phases, submitted=sum(active),
            background=sum(bool(int(z) & raw['flags']['background']) for z in slots),
            visibility=visible, callbacksMs=values('callbackMs'), rafMs=values('rafMs'),
            precedingCpuMs=band([x for x in main if x is not None]),
            frameMsOver500=sum(v is not None and v > 500 for v in main),
            longTasksMs=band(tasks), uiEvents=len(ui), taskTimerMs=sample(ui, 'task'),
            nextRafMs=sample(ui, 'raf'), secondRafMs=sample(ui, 'two')))
    return dict(clock='document' if offset is not None else 'profile', profileOffsetMs=offset,
                browser=info.get('browser'), renderer=base.get('renderer'), focusedAtBoot=base.get('focus'), hiddenAtBoot=base.get('hidden'),
                rows=len(rows), overwritten=raw.get('overwritten'), longestCallbackMs=max(callback, default=None),
                alarms=notes)


def review(inputs, threshold):
    files = []
    for v in inputs:
        if v.is_dir():
            files.extend(sorted(v.glob('*.json.gz')))
        else:
            files.append(v)
    if not files:
        raise ValueError('No profile records')
    results = []
    for f in files:
        data = read(f)
        if not (isinstance(data, dict) and isinstance(data.get('raw'), dict)
                and {'fields', 'rows', 'flags'} <= data['raw'].keys()):
            raise ValueError(f'Not a route capture: {f}')
        result = inspect(data, threshold)
        result['file'] = '/'.join(f.parts[-3:])
        results.append(result)
    return dict(minimum=threshold, captures=len(results), totalAlarms=sum(len(r['alarms']) for r in results),
                results=results)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('captures', nargs='+', type=Path)
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--minimum', type=int, default=8)
    parser.add_argument('--strict', action='store_true', help='nonzero exit if an alarm is found')
    a = parser.parse_args()
    if a.minimum < 2:
        parser.error('Use at least two consecutive intervals')
    if a.out.resolve() in [f.resolve() for f in a.captures] or a.out.suffix != '.json':
        parser.error('Write to a separate JSON summary')
    result = review(a.captures, a.minimum)
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False), encoding='utf8')
    print(a.out, result['captures'], 'captures,', result['totalAlarms'], 'near-1 Hz sequences')
    if a.strict and result['totalAlarms']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
