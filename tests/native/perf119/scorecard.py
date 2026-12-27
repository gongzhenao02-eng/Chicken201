"""Generate a self-contained browser report from paired.py and optional endurance.py outputs."""
from argparse import ArgumentParser
from pathlib import Path
import json
import numpy as np

from analyze import frames, read, spans, submit_clock
from paired import PLAY, TOTAL, SCENES, CHANGES

TRIAL = ['s', 'n', 'fps', 'low1', 'low01', 'p95', 'p99', 'max', 'over50', 'over100', 'frameCpuMs', 'gpuMs']
MEMORY = {
    'heapMiB': 'V8 已用堆 MiB', 'privateMiB': '进程树私有提交 MiB', 'rssMiB': '工作集之和 MiB',
    'dedicatedMiB': 'GPU 专用内存 MiB', 'sharedMiB': 'GPU 共享内存 MiB', 'geometries': '几何体数',
    'textures': '纹理数', 'programs': '程序数', 'nodes': 'DOM 节点', 'jsEventListeners': '监听器数'
}
SIDES = ('before', 'after')


def trim(row, keys):
    return {k: row[k] for k in keys if k in row}


def timeline(path):
    """Use actual submit endpoints, preserving the largest gap in each 100ms bin.

    A long gap appears once (at its end). Timestamps are relative to the first
    recorded submission. Do not mask pause, load, map, tail or no-render waits.
    """
    d = read(path)
    raw, c, flags = frames(d)
    steps, _ = spans(d)
    clock = submit_clock(raw, c, flags)
    ids = np.flatnonzero(np.isfinite(clock))
    if len(ids) < 2:
        raise ValueError('Missing submissions in ' + str(path))
    times = clock[ids] - clock[ids[0]]
    delta = np.diff(times)
    if np.any(delta < 0) or abs(delta.sum()-times[-1])>.01:
        raise ValueError('Counters diverged in ' + str(path))
    titles = ['startup']
    labels = np.zeros(len(clock), np.int32)
    for i, (name, start, end, _) in enumerate(steps, 1):
        titles.append(name)
        labels[start:end] = i
    # Keep empty bins empty. A missing submission can never look like a fast one.
    bins = np.floor(times[1:] / 100).astype(np.int32)
    peaks = np.full(1 + int(bins[-1]), -1.)
    np.maximum.at(peaks, bins, delta)
    worst = []
    for j in np.argsort(-delta)[:8]:
        a, b = ids[j], ids[j + 1]
        marks = [k for k in ('loading', 'waiting', 'paused', 'background') if flags[k][a+1:b+1].any()]
        worst.append([round(times[j] / 1000, 3), round(float(delta[j]), 2),
                      titles[labels[a]], titles[labels[b]], marks])
    return dict(peak=[round(float(x), 2) if x >= 0 else None for x in peaks], worst=worst,
                seconds=round(float(times[-1]) / 1000, 3))


def capture(file, root, name):
    d = json.loads(file.read_bytes())
    summary = dict(title=name, issues=d['issues'], settings=d['before']['runs'][0]['audit']['settings'])
    keys = [k for k, _ in PLAY] + TRIAL + ['gpuMsN', 'reflectN', 'floorN']
    for side in SIDES:
        m = d[side]['median']
        runs = []
        for r in d[side]['runs']:
            p = Path(r['file'])
            # Prefer adjacent data when reports have been moved.
            rawfile = (root or file.parent) / p.parent.name / p.name
            runs.append(dict(play=trim(r['scenes']['all'], TRIAL), total=trim(r['totals'], ['ready', 'warm']),
                             sizes=r['audit']['sizesMs'], **timeline(rawfile)))
        if not runs:
            raise ValueError('Expected at least one sample per side.')
        summary[side] = dict(runs=runs, scenes={k: trim(v, keys) for k, v in m['scenes'].items()},
                             total=trim(m['totals'], [k for k, _ in TOTAL]), changes=m['changes'])
    return summary


def soak(file):
    d = json.loads(file.read_bytes())
    out = trim(d, ['folder', 'browser', 'duration', 'cycles', 'distance', 'warps', 'loopChecks', 'incomplete'])
    out['capture'] = file.parent.name
    raw = file.parent / 'raw.json.gz'
    if raw.is_file():
        run = read(raw)
        start, info = run['start'], run['info']
        if info['browser'] != d['browser'] or info['folder'] != d['folder']:
            raise ValueError(f'Stale endurance summary: {file}')
        out['device'] = dict(gpu=start['renderer'], size=start['size'], viewport=start['viewport'],
                             prefs=info['prefs'], browser=info['browser'], headless=info['headless'],
                             thirdPerson=info.get('thirdPerson'))
    out['memory'] = [trim(row, ['sec', 'gc', 'label', *MEMORY]) for row in d['memory']]
    out['submits'] = trim(d['submits'], ['all', 'play', 'ring', 'change', 'ui', 'boundary', 'away'])
    out['blocks'] = [dict(cycle=row['cycle'], sec=row['sec'], play=trim(row['play'], TRIAL))
                     for row in d['submits']['blocks']]
    out['social'] = sum('error' not in visit for visit in d.get('social', []))
    out['attempts'] = len(d.get('social', []))
    out['issues'] = [key for key in ['incomplete', 'errors', 'crashes', 'invalidLoop', 'context'] if d.get(key)]
    for k in ['hidden', 'unfocused', 'invalid']:
        if any({'hidden': r['hidden'], 'unfocused': not r['focused'], 'invalid': not r['valid']}[k] for r in d['memory']):
            out['issues'].append(k)
    if out['submits']['away'] or any(state != 'visible' or not focus for _, state, focus in d.get('focusLog', [])):
        out['issues'].append('出现后台或失焦')
    if out['attempts'] != out['social']:
        out['issues'].append('部分重复寻人或对话未完成')
    return out


def soak_pairs(paths):
    result, seen, counts = [], set(), {}
    for before, after in paths or []:
        if before.resolve() == after.resolve() or seen.intersection([before.resolve(), after.resolve()]):
            raise ValueError('Use distinct endurance sessions for each recording')
        seen.update([before.resolve(), after.resolve()])
        a, b = soak(before), soak(after)
        device = a.get('device')
        if a['browser'] != b['browser'] or device != b.get('device'):
            raise ValueError(f'Inconsistent settings for {before} / {after}')
        key = json.dumps(device, sort_keys=True) if device else a['browser']
        counts[key] = counts.get(key, 0) + 1
        gpu = device['gpu'] if device else ''
        short = next((k for k in ('NVIDIA', 'Intel', 'AMD', 'Apple') if k in gpu), '')
        title = (short or a['browser']) + ' · 第 ' + str(counts[key]) + ' 对'
        result.append(dict(pair=[a, b], title=title))
    return result


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument('output', type=Path)
    p.add_argument('--pair', nargs=2, action='append', metavar=('LABEL', 'RESULT_JSON'), required=True)
    p.add_argument('--soak', nargs=2, action='append', type=Path, metavar=('BEFORE_JSON', 'AFTER_JSON'))
    p.add_argument('--raw-root', type=Path, help='default: directory containing each pair file')
    p.add_argument('--label', default='DKU Online · Web V119')
    a = p.parse_args()
    series = [capture(Path(f), a.raw_root, title) for title, f in a.pair]
    stress = soak_pairs(a.soak)
    data = dict(sets=series, soak=stress, play=PLAY, total=TOTAL, scenes=SCENES, changes=CHANGES,
                trial=TRIAL, memory=MEMORY, title=a.label)
    raw = json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
    html = Path(__file__).with_suffix('.html').read_text(encoding='utf8')
    if html.count('__DKU_REPORT__') != 1:
        raise ValueError('Invalid report template')
    html = html.replace('__DKU_REPORT__', raw.replace('<', r'\u003c').replace('&', r'\u0026'))
    a.output.parent.mkdir(exist_ok=True, parents=True)
    a.output.write_text(html, encoding='utf8')
    print(a.output, a.output.stat().st_size, 'bytes, pairs', len(series), 'soak', bool(stress))


if __name__ == '__main__':
    main()
