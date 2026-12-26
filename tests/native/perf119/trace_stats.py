"""Join DevTools Trace Event intervals to page-side marks and long submission gaps.
Chrome or Edge only. This is a cause probe, not a source of benchmark scores.
"""
from bisect import bisect_right
from collections import Counter, defaultdict
from pathlib import Path
import gzip
import json
import re
import sys


def events(path):
    # Decode the array incrementally. No dependency on one object per line.
    decoder = json.JSONDecoder()
    with gzip.open(path, 'rt', encoding='utf-8') as f:
        buf = f.read(2**18)
        match = re.search(r'"traceEvents"\s*:\s*\[', buf)
        if not match:
            raise ValueError('Missing traceEvents array')
        pos = match.end()
        while True:
            while pos < len(buf) and buf[pos] in ' \t\r\n,':
                pos += 1
            if pos < len(buf) and buf[pos] == ']':
                return
            try:
                ev, pos = decoder.raw_decode(buf, pos)
            except json.JSONDecodeError:
                chunk = f.read(2**18)
                if not chunk:
                    raise
                buf = buf[pos:] + chunk
                pos = 0
                continue
            yield ev


def analyze(directory):
    with gzip.open(directory/'timings.json.gz', 'rt', encoding='utf8') as f:
        data = json.load(f)
    log = data['log']
    perf = {r['name']: r['t'] for r in log['markers']}
    marks, threads, processes, costs, stack = {}, {}, {}, [], defaultdict(list)
    counters = Counter()
    for ev in events(directory/'timeline.json.gz'):
        name = ev.get('name', '')
        phase = ev.get('ph')
        pid, tid = ev.get('pid'), ev.get('tid')
        pair = pid, tid
        args = ev.get('args', {})
        if phase == 'M':
            if name == 'thread_name':
                threads[pair] = args['name']
            if name == 'process_name':
                processes[pid] = args['name']
            continue
        if name.startswith('dku104/'):
            marks[name[7:]] = (ev['ts'] / 1000, pair)
        if 'Swap' in name or 'Present' in name or 'FrameDisplayed' in name:
            counters[name] += 1
        if phase == 'B':
            stack[pair].append((name, ev['ts']))
        if phase == 'X':
            start, dur = ev['ts'], ev.get('dur', 0)
        elif phase == 'E' and stack[pair]:
            name, start = stack[pair].pop()
            dur = ev['ts'] - start
        else:
            continue
        if dur >= 1000:
            costs.append([start / 1000, dur / 1000, pair, name])
    ref, main = marks['trace-begin']
    offset = ref - perf['trace-begin']
    assert abs(offset - (marks['trace-end'][0] - perf['trace-end'])) < 2
    costs.sort()
    marks = sorted([(t-offset, name) for name, (t, _) in marks.items()])
    active = log['submits']
    gaps = []
    for (a, before), (b, after) in zip(active, active[1:]):
        if b-a < 16.667 or a < marks[0][0] - 50 or b > marks[-1][0] + 120:
            continue
        mark = max(0, bisect_right(marks, (b, '\uffff'))-1)
        entries, top = [], {}
        for t, dur, pair, name in costs:
            t -= offset
            if t >= b:
                break
            if t + dur < a:
                continue
            overlap = min(b, t+dur) - max(a, t)
            if overlap < 1:
                continue
            process = processes.get(pair[0], str(pair[0]))
            thread = threads.get(pair, str(pair[1]))
            category = 'game' if pair == main else process + '/' + thread
            record = dict(ms=round(dur, 2), offset=round(t-a, 2), overlap=round(overlap, 2),
                          lane=category, name=name)
            entries.append(record)
            if category not in top or top[category]['overlap'] < overlap:
                top[category] = record
        entries.sort(key=lambda e: -e['overlap'])
        relevant = [ev for ev in entries if ev['lane'] == 'game']
        gaps.append(dict(duration=round(b-a, 2), start=round(a, 2), before=before, after=after,
                         marker=marks[mark][1], fromMarker=round(b-marks[mark][0], 2),
                         main=relevant[:20], lanes=sorted(top.values(), key=lambda e: -e['overlap'])[:15],
                         events=entries[:100]))
    long = [dict(start=round(t-offset, 2), duration=round(ms, 2), name=name)
            for t, ms, pair, name in costs if pair == main and ms > 16.667]
    out = {'lost': data['lost'], 'gaps': gaps, 'loaf': log['loaf'], 'renderer': long, 'marks': marks,
           'indicators': dict(counters.most_common())}
    (directory/'analysis.json').write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf8')
    print(directory.name, len(gaps), 'gaps', len(long), 'long renderer intervals, lost', data['lost'])
    for row in sorted(gaps, key=lambda r: -r['duration'])[:14]:
        main = ','.join(v['name']+':'+str(v['ms']) for v in row['main'][:4])
        gpu = ','.join(v['name']+':'+str(v['ms']) for v in row['lanes'] if 'gpu' in v['lane'].lower())
        print(row['duration'], row['marker'], row['fromMarker'], 'renderer', main[:120], 'GPU process', gpu[:95])


if __name__ == '__main__':
    for folder in sys.argv[1:]:
        analyze(Path(folder))
