"""Check an unpacked Web or Portable release against the current built source.

One short-lived local launcher, one browser at a time. All saves and sign-in
sessions live in disposable browser contexts. No external URL is required.
"""
from pathlib import Path
import argparse
import hashlib
import json
import os
import socket
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
TESTS = ROOT / 'tests/native/v87'
GROUPS = ('integrity', 'offline', 'music', 'routes', 'interrupt', 'touch',
          'rooms', 'portable', 'tour', 'story')


def verify(root):
    manifest = json.loads((ROOT / 'build/native/static.json').read_bytes())['files']
    actual = {}
    for key, expected in manifest.items():
        p = (root / 'native' / key).resolve()
        if not p.is_relative_to(root):
            raise ValueError(key)
        with p.open('rb') as stream:
            actual[key] = hashlib.file_digest(stream, 'sha256').hexdigest()
        if actual[key] != expected:
            raise ValueError(f'Content differs from the current build in {key}')
    if (root / 'native/sw.js').read_bytes() != (ROOT / 'dku-online/native/sw.js').read_bytes():
        raise ValueError('The offline installer differs from this build')
    print('PASS', len(actual), 'release resources and worker match current build', flush=True)


def audit(web, portable, out, selected):
    verify(web)
    if selected == ['integrity']:
        return
    if set(selected) & {'portable', 'tour', 'story'}:
        if not portable or not (portable / 'index.html').is_file():
            raise ValueError('Supply the unpacked Portable root with --portable')
    # Refuse to mix results from runs with different clocks or assemblies.
    out.mkdir(exist_ok=True, parents=True)
    for name in selected:
        if (out / name).exists():
            raise FileExistsError(f'Choose an unused result folder for {name}')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    origin = f'http://127.0.0.1:{port}'
    url = origin + '/native/'
    env = {k: v for k, v in os.environ.items() if k not in
           {'ONLY118', 'WALK118', 'LAUNCH118', 'LANG118', 'NO_CULL', 'MODES',
            'QUALITY', 'FORMAT118', 'HEIGHT', 'WIDTH', 'SHOT118'}}
    env['TABLET_URL'] = url
    host = subprocess.Popen(['node', str(web / 'Start-DKU.cjs')], cwd=web,
                            env=dict(env, DKU_PORT=str(port)))
    try:
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        for _ in range(100):
            if host.poll() is not None:
                raise RuntimeError('Local web host exited')
            try:
                with opener.open(url, timeout=1) as response:
                    if response.status == 200:
                        break
            except OSError:
                time.sleep(.1)
        else:
            raise TimeoutError('Local host was not ready')
        for name in selected:
            if name == 'integrity':
                continue
            dest = out / name
            dest.mkdir()

            def run(script, *args, **options):
                cmd = ([sys.executable, str(TESTS / script)] if script.endswith('.py')
                       else ['node', str(TESTS / (script + '.cjs'))])
                print('Running', name, script, args, flush=True)
                with (dest / 'result.log').open('a', encoding='utf8') as log:
                    proc = subprocess.run(cmd + list(map(str, args)), cwd=ROOT,
                                          env=dict(env, SHOT118=str(dest), **options),
                                          stdout=log, stderr=subprocess.STDOUT)
                print((dest / 'result.log').read_text(encoding='utf8')[-720:], flush=True)
                proc.check_returncode()

            if name == 'offline':
                run('offline118', origin)
            elif name == 'rooms':
                run('rooms118', dest / 'filtered')
                run('rooms118', dest / 'control', NO_CULL='1')
                run('paired118.py', dest / 'control', dest / 'filtered', dest / 'pairs.json')
            elif name == 'music':
                run('music118', LANG118='zh', LAUNCH118='1')
            elif name == 'routes':
                run('music118', WALK118='1', LANG118='en')
            elif name == 'interrupt':
                run('interrupt118')
            elif name == 'touch':
                run('wayfinding118')
            elif name == 'portable':
                run('music118', portable, LANG118='zh', LAUNCH118='1')
            elif name == 'tour':
                run('music118', portable, WALK118='1', LANG118='en')
            elif name == 'story':
                run('story-camera117', portable)
            (dest / 'passed').write_text('PASS\n')
    finally:
        if host.poll() is None:
            host.terminate()
            try:
                host.wait(timeout=5)
            except subprocess.TimeoutExpired:
                host.kill()
                host.wait()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--web', type=Path, required=True)
    parser.add_argument('--portable', type=Path)
    parser.add_argument('--output', type=Path, default=Path('build/native/inspection118'))
    parser.add_argument('--checks', choices=GROUPS, nargs='+')
    args = parser.parse_args()
    checks = list(dict.fromkeys(args.checks or (GROUPS if args.portable else GROUPS[:-3])))
    audit(args.web.resolve(), args.portable and args.portable.resolve(), args.output.resolve(), checks)
