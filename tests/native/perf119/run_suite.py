"""Run matched, isolated Web release pairs in AB BA order. Python 3.10+."""
from argparse import ArgumentParser
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys

from package_audit import read as inspect_release
from paired import collect, write_report

HERE = Path(__file__).resolve().parent
EMULATION = {'cpu4': ('dynamic', '1080'), 'cpu6': ('dynamic', '1080'),
             'touch': ('mobile', 'auto'), 'retina': ('dynamic', 'auto'), 'retina4': ('dynamic', 'auto')}
STANDALONE = ('environment', 'sports', 'gallery', *EMULATION)
MODES = ('normal', 'settled', 'stream', 'spin', 'short', 'sizes', 'interiors', *STANDALONE)


def options():
    p = ArgumentParser(description=__doc__)
    p.add_argument('before', type=Path, help='extracted baseline (contains Open-Campus.cjs)')
    p.add_argument('after', type=Path)
    p.add_argument('output', type=Path, help='new directory per comparison')
    p.add_argument('--mode', choices=MODES, default='normal')
    p.add_argument('--rounds', type=int, default=3)
    p.add_argument('--browser', type=Path, default=os.environ.get('CHROME'), required='CHROME' not in os.environ)
    p.add_argument('--resolution', choices=['720', '1080', '1440', '2160', 'auto'], default='1080')
    p.add_argument('--quality', choices=['dynamic', 'high', 'low', 'mobile'], default='dynamic')
    p.add_argument('--gpu', default=os.getenv('DKU_GPU_NAME', ''), help='required substring of the actual renderer')
    p.add_argument('--luid', default=os.getenv('DKU_GPU_LUID', ''), help='optional Windows DXGI LUID e.g. 0,1234')
    p.add_argument('--third-person', action='store_true')
    p.add_argument('--port', type=int, default=4184)
    p.add_argument('--settle-ms', type=int, default=90000, help='minimum wait after entry in settled, sizes and environment')
    p.add_argument('--reverse', action='store_true', help='start BA AB')
    p.add_argument('--observe-load', action='store_true', help='sample aggregate machine load and Windows GPU engines from the test runner every five seconds')
    p.add_argument('--report', action='store_true', help='also generate a local HTML comparison, frame tails and review.csv')
    p.add_argument('--resume', action='store_true', help='skip complete pairs, require the same configuration')
    p.add_argument('--check', action='store_true', help='verify dependencies and both releases, no browser session')
    args = p.parse_args()
    if args.rounds < 1 or args.settle_ms < 0 or not 1024 <= args.port <= 65535:
        p.error('invalid rounds, delay or port')
    if args.luid and not args.gpu:
        p.error('--luid requires --gpu')
    if not args.browser.is_file():
        p.error('provide a local Chrome or Edge executable with --browser')
    if args.mode in EMULATION and (args.quality, args.resolution) != EMULATION[args.mode]:
        quality, resolution = EMULATION[args.mode]
        p.error(f'{args.mode} requires --quality {quality} --resolution {resolution}')
    if args.mode in ('sports', 'gallery') and (args.quality, args.resolution) != ('dynamic', '1080'):
        p.error('sports and gallery use dynamic / 1080')
    if args.mode in ('sizes', 'environment', 'settled') and args.quality not in ('dynamic', 'high'):
        p.error('these modes wait for the full daylight program, use high on pressure-limited devices')
    if args.mode == 'sizes' and args.resolution != '1080':
        p.error('the sizes sweep starts and ends in 1080')
    return args


def config(a):
    env = {k: v for k, v in os.environ.items() if not k.startswith('DKU_')
           and k not in ('ALLOW_SOFTWARE', 'HEADLESS', 'REALTIME_BOARD')}
    env.update(CHROME=str(a.browser.resolve()), PYTHON=sys.executable, DKU_GPU_NAME=a.gpu,
               DKU_GPU_LUID=a.luid, DKU_BENCH_PORT=str(a.port), DKU_SETTLE_MS=str(a.settle_ms),
               DKU_THIRD_PERSON=str(int(a.third_person)))
    node = subprocess.check_output(
        ['node', '-p', "process.version+' '+require('playwright/package.json').version"],
        env=env, cwd=HERE, text=True).strip()
    manifest = {}
    for key in ('before', 'after'):
        folder = getattr(a, key).resolve()
        if not (folder / 'Open-Campus.cjs').is_file() or a.output.resolve().is_relative_to(folder):
            raise ValueError(f'Check release root or overlapping output: {folder}')
        hashes, m = inspect_release(folder)
        m['hashes'] = hashlib.sha256(json.dumps(hashes, sort_keys=True).encode()).hexdigest()
        manifest[key] = m
    inputs = ('route.cjs', 'session.cjs', 'drive.cjs', 'scene.cjs', 'environment.cjs',
              'sports.cjs', 'gallery_walk.cjs', 'visual.cjs', 'analyze.py', 'paired.py',
              'memory.py', 'gaps.py')
    if a.mode in EMULATION:
        inputs += ('pressure.cjs',)
    if a.observe_load:
        inputs += ('machine_load.py', 'host_stats.py')
    scripts = {name: hashlib.sha256((HERE / name).read_bytes()).hexdigest() for name in inputs}
    conf = {k: str(v.resolve()) if isinstance(v, Path) else v for k, v in vars(a).items()
            if k not in ('resume', 'check', 'report', 'output')}
    return env, dict(options=conf, releases=manifest, scripts=scripts, node_playwright=node)


def arguments(a, n):
    if a.mode in EMULATION:
        return 'pressure.cjs', [a.mode, str(n)]
    if a.mode == 'environment':
        return 'environment.cjs', [str(n), '3800', a.resolution, a.quality]
    if a.mode == 'gallery':
        return 'gallery_walk.cjs', [str(n), '1']
    if a.mode == 'sports':
        return 'sports.cjs', [str(n), '2200']
    return 'route.cjs', [a.mode, str(n), '1', a.resolution, a.quality]


def summarize(folder, mode):
    """Optional post-processing only. Never open a browser or change the captures."""
    import tails
    import review
    import overlap
    import arrival_checks
    tails.report(folder)
    overlap.export(folder, 5000)
    arrival_checks.report(folder)
    review.report(folder)
    page = folder / 'report.html'
    subprocess.run([sys.executable, '-B', HERE / 'scorecard.py', page, '--pair', mode,
                    folder / (mode + '.json')], check=True)
    print('Local report:', page.resolve(), flush=True)


def record(a, env, side, n):
    stamp = datetime.now(timezone.utc).isoformat()
    print(stamp, a.mode, side, n, flush=True)
    folder = a.output.resolve() / side
    label = f'{a.mode}-{n}'
    main = folder / (label + '.json.gz')
    if main.exists():
        if not a.resume or (a.mode not in STANDALONE and
                            not (folder / (label + '-warm.json.gz')).is_file()):
            raise RuntimeError(f'Incomplete/existing data. Preserve it and use a fresh output directory: {main}')
        return
    script, rest = arguments(a, n)
    command = ['node', str(HERE / script), str(getattr(a, side).resolve()), str(folder), *rest]
    log = a.output / f'{side}-{label}.log'
    with log.open('ab') as f:
        f.write((stamp + ' ' + json.dumps(command) + '\n').encode())
        f.flush()
        if a.observe_load:
            import machine_load
            machine_load.record(command, env, f, folder / (label + '-host-load.json'))
        else:
            subprocess.run(command, env=env, stdout=f, stderr=subprocess.STDOUT, check=True)
    if not main.is_file():
        raise FileNotFoundError(main)


def main():
    a = options()
    env, conf = config(a)
    for side, info in conf['releases'].items():
        print(side, info['revision'], 'files', info['files'], flush=True)
    if a.check:
        print('Dependency and release checks passed.', conf['node_playwright'])
        return
    a.output.mkdir(parents=True, exist_ok=True)
    meta = a.output / 'run.json'
    if a.resume:
        if json.loads(meta.read_bytes()) != conf:
            raise ValueError('Configuration, test or release changed. Use a fresh output directory.')
    else:
        if any(a.output.iterdir()):
            raise FileExistsError('Use an empty directory or --resume')
        meta.write_text(json.dumps(conf, indent=2, ensure_ascii=False), encoding='utf8')
    sides = ('before', 'after')
    for n in range(1, a.rounds + 1):
        for side in sides if (n % 2 == 1) != a.reverse else reversed(sides):
            record(a, env, side, n)
    comparisons = [collect(a.output / side, a.mode) for side in sides]
    if any(len(c['runs']) != a.rounds for c in comparisons):
        raise ValueError('Unexpected sample count. Check output directory.')
    write_report(a.output, a.mode, *comparisons)
    from gaps import report as write_gaps
    write_gaps(a.output)
    if a.observe_load:
        from host_stats import write as write_load
        write_load(a.output)
    if a.report:
        summarize(a.output, a.mode)
    issues = json.loads((a.output / (a.mode + '.json')).read_bytes())['issues']
    if issues:
        print('Review comparison warnings before interpretation.', file=sys.stderr)
        raise SystemExit(2)


if __name__ == '__main__':
    main()
