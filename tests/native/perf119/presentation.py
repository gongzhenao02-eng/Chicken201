"""Compare callback, canvas submission and Chromium display feedback clocks.

Display::FrameDisplayed is a browser presentation-feedback event, not proof of
unique image content, a hardware scanout or an input-to-photon measurement.
On DComp several swaps can be acknowledged for one VSync. Count each distinct
feedback timestamp once, retain the unfiltered trace and disclose multiplicity.
"""
import sys
import json
import collections
from pathlib import Path

import numpy as np
from trace_stats import events
from analyze import read, intervals


def inspect(directory):
    data = read(directory / 'timings.json.gz')
    log = data['log']
    assert not data['lost'], 'Trace data loss'
    marks, feedback = {}, collections.defaultdict(list)
    for e in events(directory / 'timeline.json.gz'):
        name = e.get('name', '')
        if name == 'Display::FrameDisplayed':
            feedback[e['pid']].append(e['ts'])
        if name.startswith('dku104/'):
            marks[name[7:]] = e['ts'] / 1000
    if len(feedback) != 1:
        raise ValueError('Expected feedback from one isolated GPU process, got '+str(list(feedback)))
    page = {e['name']: e['t'] for e in log['markers']}
    offset = marks['trace-begin'] - page['trace-begin']
    assert abs(marks['trace-end'] - page['trace-end'] - offset) < 2
    raw = np.asarray(next(iter(feedback.values())), dtype=np.int64)
    clock = np.unique(raw).astype(float) / 1000 - offset
    clocks = dict(display=clock, submissions=np.array([e[0] for e in log['submits']]))
    if 'callbacks' in log:
        clocks['callbacks'] = np.asarray(log['callbacks'])
    bins = {key: [] for key in clocks}
    stats = {}
    cut = [(name[5:], t, page['tail/'+name[5:]]) for name, t in page.items() if name.startswith('play/')]
    # Within-segment intervals only. Keep cross-segment / menu gaps in "whole".
    for name, start, end in [*cut, ('whole', page['trace-begin'], page['trace-end'])]:
        row = stats[name] = {}
        for key, timestamps in clocks.items():
            delta = np.diff(timestamps[(timestamps >= start) & (timestamps < end)])
            assert len(delta) and np.all(delta > 0), (name, key)
            row[key] = intervals(delta)
            if name != 'whole':
                bins[key].extend(delta)
    if cut:
        stats['play'] = {key: intervals(np.array(values)) for key, values in bins.items()}
    result = dict(lost=data['lost'], observedAt=data['info']['time'], renderer=data['launch']['renderer'],
                  visibility=log['visibility'], feedbackEvents=len(raw), distinct=len(clock),
                  repeated=len(raw)-len(clock), below1ms=int((np.diff(clock) < 1).sum()),
                  segments=stats)
    (directory / 'presentation.json').write_text(json.dumps(result, indent=2), encoding='utf8')
    print(directory.name, len(raw), 'feedback events, distinct', len(clock), 'under 1 ms', result['below1ms'])
    for name in ('play', 'whole'):
        if name in stats:
            for key, row in stats[name].items():
                print(name, key, *(round(row[k], 3) for k in ('fps','low1','low01','p95','p99','max')))


if __name__ == '__main__':
    for folder in sys.argv[1:]:
        inspect(Path(folder))
