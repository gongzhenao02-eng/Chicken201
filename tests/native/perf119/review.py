"""Report *possible* regressions from completed run_suite directories.

No filtering of individual frames or rounds. Thresholds order an engineering
review, never determine publishability or statistical significance.
"""
from argparse import ArgumentParser
import csv
import json
from math import isfinite
from pathlib import Path
from statistics import median

from paired import SCENES, CHANGES


def read(path):
    return json.loads(path.read_bytes())


def decision(left, right, larger_is_better, ratio, absolute):
    """Return medians and count paired directions; no guesses for missing trials."""
    if not left or len(left) != len(right) or not all(
            v is not None and isfinite(v) for v in left + right):
        return None
    before = median(left)
    after = median(right)
    sign = -1 if larger_is_better else 1
    n = sum(sign * (y - x) > 0 for x, y in zip(left, right))
    if n <= len(left) // 2 or sign * (after - before) <= max(before * ratio, absolute):
        return None
    return before, after, n


def inspect(folder, fps=.05, p99=.10, min_ms=2):
    cfg = read(folder / 'run.json')['options']
    pair = read(folder / (cfg['mode'] + '.json'))
    versions = ['before', 'after']
    runs = [pair[k]['runs'] for k in versions]
    if len(runs[0]) != len(runs[1]) or len(runs[0]) < 3:
        raise ValueError(f'Need at least three complete pairs in {folder}')
    host = read(folder / 'host-load.json') if (folder / 'host-load.json').exists() else None
    flags = set()
    if host is None:
        flags.add('缺整机计数')
    else:
        flags.update(f for k in versions for r in host[k] for f in r['review'])
    if pair['issues']:
        flags.add('条件有差异')
    waits = read(folder / 'overlap.json') if (folder / 'overlap.json').exists() else None
    overlap = {} if waits is None else {
        (k, r['file'], scene['scene']): scene['longRecordedPct']
        for k in versions for r in waits[k] for scene in r['scenes']}

    def field(r, key, part):
        return r['scenes'].get(part, {}).get(key)

    def stages(r, scene):
        probes = r['audit'].get('surfaces', {})
        tags = tuple(probes.get(i + scene, {}).get('phase', '?') for i in ('start/', 'end/'))
        return tags[0] if tags[0] == tags[1] else '→'.join(tags)

    def examine(part, metric, values, bigger, fraction, minimum, label):
        result = decision(*values, bigger, fraction, minimum)
        if not result:
            return
        a, b, n = result
        line = dict(组=folder.name, 场景=label, 键=part, 指标=metric, 原版=a, 优化版=b,
                    变化百分比=(b / a - 1) * 100 if a else None,
                    变差轮数=n, 配对数=len(runs[0]), 复核标记=' '.join(sorted(flags)) or '无')
        for side, trials, heading in zip(versions, runs, ['原版', '优化版']):
            obs = [overlap.get((side, Path(t['file']).name, part)) for t in trials]
            points = [field(r, 'n', part) for r in trials]
            line[heading+'间隔数中位'] = median(points) if all(points) else None
            line[heading+'材质各轮'] = ' '.join(stages(r, part) for r in trials) if part != 'all' and all(points) else None
            line[heading+'长等待重合百分比中位'] = median(obs) if None not in obs else None
        line['长调用阈值毫秒'] = waits and waits['minimumMs']
        yield line

    scenes = sorted(set().union(*(r['scenes'] for group in runs for r in group)))
    for scene in scenes:
        measures = [('fps', True, fps, 0), ('p99', False, p99, min_ms)]
        if scene == 'all':
            measures += [('low1', True, .1, 0), ('per50', False, .1, 1),
                         ('frameCpuMs', False, .1, .5), ('gpuMs', False, .1, .5)]
        for metric, bigger, fraction, minimum in measures:
            values = [[field(r, metric, scene) for r in group] for group in runs]
            yield from examine(scene, metric, values, bigger, fraction, minimum,
                               '全部游玩' if scene == 'all' else SCENES.get(scene, scene))
    keys = sorted(set().union(*(r['changes'] for group in runs for r in group)))
    for key in keys:
        values = [[median(r['changes'][key]) if r['changes'].get(key) else None for r in group] for group in runs]
        yield from examine(key, 'changeMs', values, False, .20, 15, CHANGES.get(key, key))


def report(folder, **kwargs):
    hints = list(inspect(folder, **kwargs))
    (folder / 'review.json').write_text(json.dumps(hints, ensure_ascii=False, indent=1), 'utf-8')
    with (folder / 'review.csv').open('w', encoding='utf-8-sig', newline='') as dest:
        if hints:
            writer = csv.DictWriter(dest, fieldnames=hints[0].keys())
            writer.writeheader()
            writer.writerows(hints)
        else:
            csv.writer(dest).writerow(['没有触发提示。仍需检查原始数据及未配对、缺测和极端单帧。'])
    print(folder.name, len(hints), 'items to review')
    return hints


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folders', type=Path, nargs='+')
    parser.add_argument('--fps', type=float, default=.05, help='Fractional FPS drop')
    parser.add_argument('--p99', type=float, default=.10, help='Fractional P99 rise')
    parser.add_argument('--min-ms', type=float, default=2, help='Absolute P99 rise in ms')
    args = parser.parse_args()
    if any(not isfinite(x) or x < 0 for x in (args.fps, args.p99, args.min_ms)):
        parser.error('Thresholds must be finite and non-negative')
    for path in args.folders:
        report(path, fps=args.fps, p99=args.p99, min_ms=args.min_ms)
