"""Reconcile every cold-route submission gap, including held or paused backgrounds."""
from argparse import ArgumentParser
import json
from pathlib import Path
from statistics import median

import numpy as np

from analyze import frames, read, spans, submit_clock, intervals


LABELS = {
    'all': '全部相邻提交',
    'away': '后台',
    'entry': '第一次提交后至允许操作',
    'crossing': '跨两个操作区段',
    'change': '跳转、进出与换层',
    'ui': '界面或暂停背景',
    'load': '加载、等待或分区保护',
    'play': '同一游玩段内',
    'other': '其余准备和收尾',
}


def classify(label):
    if label.startswith(('jump/', 'enter/', 'exit/', 'floor/', 'return/')):
        return 'change'
    if label.startswith(('menu/', 'map/', 'floor-map/', 'ui/', 'quality/')):
        return 'ui'
    if label.startswith('play/'):
        return 'play'
    return 'other'


def summary(durations):
    if not len(durations):
        return {'n': 0, 's': 0, 'over33.3': 0, 'over50': 0, 'over100': 0, 'over200': 0}
    d = intervals(durations)
    # Thresholds in the entire span are useful. A frame rate while the UI
    # deliberately holds the background is not useful as a play measurement.
    return {k: v for k, v in d.items() if k not in ('fps', 'low1', 'low01')}


def reconcile(path):
    d = read(path)
    raw, c, flags = frames(d)
    phases, zero = spans(d)
    t = submit_clock(raw, c, flags) + zero
    ids = np.flatnonzero(flags['submitted'])
    assert len(ids) > 1 and len(phases)
    prev, curr = ids[:-1], ids[1:]
    delta = t[curr] - t[prev]
    if np.any(delta < 0) or abs(delta.sum()-(t[ids[-1]]-t[ids[0]]))>.01:
        raise ValueError('Submission counter mismatch in ' + str(path))
    titles = ['startup']
    codes = np.zeros(len(t), dtype=np.int32)
    for name, start, end, _ in phases:
        codes[start:end] = len(titles)
        titles.append(name)
    key = np.array([classify(v) for v in titles], dtype=object)[codes[curr]]
    # Flag any callback between endpoints, not just the incoming draw.
    def any_flag(k):
        a = np.concatenate(([0], np.cumsum(flags[k], dtype=np.int64)))
        return a[curr + 1] > a[prev]

    state = {k: any_flag(k) for k in ('paused', 'background', 'waiting', 'loading', 'held')}
    key[state['waiting'] | state['loading'] | state['held']] = 'load'
    key[state['paused']] = 'ui'
    key[np.array([classify(x) == 'change' for x in titles])[codes[curr]]] = 'change'
    key[codes[prev] != codes[curr]] = 'crossing'
    key[t[prev] < d['start']['ready']] = 'entry'
    key[state['background']] = 'away'
    buckets = {name: summary(delta if name == 'all' else delta[key == name]) for name in LABELS}
    total = buckets['all']
    n = sum(v['n'] for name, v in buckets.items() if name != 'all')
    elapsed = sum(v['s'] for name, v in buckets.items() if name != 'all')
    assert n == total['n'] == len(ids)-1
    assert abs(elapsed * 1000 - (t[ids[-1]] - t[ids[0]])) < .01
    for k in ['over33.3', 'over50', 'over100', 'over200']:
        assert total[k] == sum(v[k] for name, v in buckets.items() if name != 'all')
    stalls = []
    for j in np.flatnonzero(delta > 50):
        a, b = int(prev[j]), int(curr[j])
        stall = dict(startMs=float(t[a]), endMs=float(t[b]), gapMs=float(delta[j]),
                     earlier=a, later=b, skippedCallbacks=b-a-1, group=key[j],
                     fromPhase=titles[codes[a]], toPhase=titles[codes[b]],
                     observed=[k for k, values in state.items() if values[j]],
                     peakCallbackMs=float(c['callbackMs'][a+1:b+1].max()),
                     peakGameMs=float(c['frameCpuMs'][a+1:b+1].max()))
        stalls.append(stall)
    callbacks = c['callbackMs'][1:]
    # Keep any time after the last draw through the last recorded game callback
    # as an open interval. Never fabricate a final submission to close the gap.
    until = max(float(c['atMs'][-1]+c['frameCpuMs'][-1]+zero),
                max((r['t'] for r in d['log']['markers']), default=0))
    return dict(file=path.name, firstMs=float(t[ids[0]]), readyMs=d['start']['ready'],
                lastMs=float(t[ids[-1]]), tailMs=max(0, until - t[ids[-1]]),
                timelineMs=until, nonSubmitting=int((~flags['submitted']).sum()),
                buckets=buckets, stalls=stalls, callbacks=summary(callbacks[callbacks > 0]))


def collect(root):
    cfg = json.loads((root/'run.json').read_bytes())['options']
    runs = {}
    for side in ('before','after'):
        runs[side] = [reconcile(root/side/(cfg['mode']+'-'+str(n)+'.json.gz'))
                      for n in range(1, int(cfg['rounds']) + 1)]
    return runs


def markdown(results):
    lines = [
        '# 每次主画面提交之间的所有间隔', '',
        '逐轮重建从首次到末次提交的时间线，按每个间隔归入且只归入一类。跨段含操作前等待。'
        '若停在菜单中时背景按设计保留，较长的提交间隔也计入。界面自身是否无响应要看浏览器回调、主线程任务和输入记录。'
        '首次提交前的启动时间、末次提交后尚未闭合的区间另列。没有将它们虚构成一帧。', '',
        '分类按表中顺序优先。以允许操作之前开始的间隔归到入口，其余看两个端点的操作标记。'
        '同一区段内先看切换操作，再看界面与暂停、加载与等待，最后是游玩或其他。游戏函数和回调的用时可能跨过提交端点。', '',
        '下表取各轮中位数。各分类分别取中位数后不一定能还原总时长，原始数据逐轮核对了间隔数、时长和四档卡顿计数。', '',
        '|版本|区间|秒|间隔数|>33.3 ms|>50 ms|>100 ms|>200 ms|最长 ms|',
        '|---|---|---:|---:|---:|---:|---:|---:|---:|'
    ]
    for k, label in LABELS.items():
        for side, title in (('before', '原版'), ('after', '优化')):
            rows = [r['buckets'][k] for r in results[side]]
            m = [median(r.get(f,0) for r in rows)
                 for f in ('s','n','over33.3','over50','over100','over200')]
            if not any(r['n'] for r in rows):
                continue
            peak = f"{median(r['max'] for r in rows):.2f}" if all('max' in r for r in rows) else '—'
            lines.append(f'|{title}|{label}|{m[0]:.3f}|'+'|'.join(f'{v:g}' for v in m[1:6])+f'|{peak}|')
    lines += ['', '## 首尾与全部回调', '',
              '|版本与轮次|导航至首交 ms|导航至可动 ms|导航至末交 ms|末交后记录 ms|最长回调间隔 ms|回调 >50 ms 次数|无提交回调数|',
              '|---|---:|---:|---:|---:|---:|---:|---:|']
    for side, title in (('before','原版'),('after','优化')):
        for n, r in enumerate(results[side], 1):
            values = [r[k] for k in ('firstMs','readyMs','lastMs','tailMs')] + [r['callbacks']['max']]
            lines.append(f'|{title} {n}|'+'|'.join(f'{v:.2f}' for v in values)+
                         f'|{r["callbacks"]["over50"]}|{r["nonSubmitting"]}|')
    lines += ['', '## 各轮最长的五个超过 50 ms 的间隔', '',
              '|版本与轮次|开始 s|间隔 ms|前一区段|后一区段|期间无提交回调数|最长回调间隔 ms|最大游戏函数 ms|',
              '|---|---:|---:|---|---|---:|---:|---:|']
    for side, title in (('before','原版'),('after','优化')):
        for n, run in enumerate(results[side], 1):
            for x in sorted(run['stalls'],key=lambda v:-v['gapMs'])[:5]:
                lines.append(f'|{title} {n}|{x["startMs"]/1000:.3f}|{x["gapMs"]:.2f}|{x["fromPhase"]}|'
                             f'{x["toPhase"]}|{x["skippedCallbacks"]}|{x["peakCallbackMs"]:.2f}|{x["peakGameMs"]:.2f}|')
    return '\n'.join(lines) + '\n'


def report(root):
    results = collect(root)
    (root/'gaps.json').write_text(json.dumps(results, ensure_ascii=False, separators=(',',':')), encoding='utf8')
    (root/'gaps.md').write_text(markdown(results), encoding='utf8', newline='\n')
    print(root.name, [(k, len(rows), sum(len(r['stalls']) for r in rows)) for k,rows in results.items()])


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, nargs='+')
    for value in parser.parse_args().folder:
        report(value)
