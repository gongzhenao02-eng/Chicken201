"""Exercise installed Windows launchers on two idle ports without opening personal profiles."""
import argparse
from contextlib import ExitStack, contextmanager
from hashlib import sha256
from http.client import HTTPConnection
import os
from pathlib import Path
import psutil
import socket
import subprocess
import time


def free(port):
    with socket.socket() as s:
        s.settimeout(.45)
        return s.connect_ex(('127.0.0.1', port)) != 0


def get(port, path):
    conn = HTTPConnection('127.0.0.1', port, timeout=3)
    try:
        conn.request('GET', path, headers={'Accept-Encoding': 'identity'})
        res = conn.getresponse()
        assert res.status == 200, (path, res.status)
        return res.read()
    finally:
        conn.close()


@contextmanager
def launch(root, folder, port, cmd):
    path = root / cmd
    assert path.is_file() and free(port), 'Test requires both loopback ports to be idle'
    args = [os.environ['COMSPEC'], '/d', '/c', cmd]
    proc = subprocess.Popen([*args, '--no-open'], cwd=root,
                            creationflags=subprocess.CREATE_NO_WINDOW)
    try:
        until = time.monotonic()+15
        while free(port) and time.monotonic() < until and proc.poll() is None:
            time.sleep(.08)
        assert not free(port) and proc.poll() is None, (folder, port, proc.poll())
        # A reuse check must terminate instead of spawning a second server.
        subprocess.run([*args, '--check'], cwd=root, check=True,
                       creationflags=subprocess.CREATE_NO_WINDOW, timeout=8)
        for name in ['native/sw.js', 'native/index.html', 'native/main.mjs',
                     'native/pack/campus.json', 'vendor/three.module.js']:
            body = get(port, '/' + name)
            assert body == (root / folder / name).read_bytes(), name
            print(folder, port, name, len(body), sha256(body).hexdigest())
        yield
    finally:
        if proc.poll() is None:
            # Only children of this exact hidden test process. Never kill a
            # listener by port, a global Node process or a user's host.
            workers = psutil.Process(proc.pid).children(recursive=True)
            for child in reversed(workers):
                if child.is_running() and child.name().lower() == 'node.exe':
                    child.terminate()
            try:
                proc.wait(timeout=4)
            except subprocess.TimeoutExpired:
                proc.terminate()
                proc.wait(timeout=3)
        assert free(port), f'Port {port} did not close. No outside process stopped.'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('--before', type=int, default=4391)
    parser.add_argument('--after', type=int, default=4392)
    parser.add_argument('--play', action='store_true', help='Also walk in Chrome and load both guest saves')
    args = parser.parse_args()
    root = args.root.resolve(strict=True)
    if os.name != 'nt':
        parser.error('This checks Windows .cmd launchers only.')
    assert args.before != args.after and free(args.before) and free(args.after)
    with ExitStack() as stack:
        stack.enter_context(launch(root, 'Original', args.before, '2-启动原版.cmd'))
        stack.enter_context(launch(root, 'Optimized', args.after, '1-启动优化版.cmd'))
        assert get(args.before, '/native/sw.js') != get(args.after, '/native/sw.js')
        # Negative cross-check. An unrelated V119 build must be refused.
        result = subprocess.run([str(root/'runtime/node.exe'), str(root/'Original/Open-Campus.cjs'), '--check'],
                                env={**os.environ, 'DKU_PORT': str(args.after)},
                                capture_output=True, timeout=5, creationflags=subprocess.CREATE_NO_WINDOW)
        assert result.returncode and b'belongs to a different service' in result.stderr
        if args.play:
            subprocess.run([str(root/'runtime/node.exe'), str(Path(__file__).with_name('launchplay.cjs')),
                            str(args.before), str(args.after)], check=True)
    print('Both launchers verified. Distinct origins, correct files, reuse and cross-check passed, ports closed.')


if __name__ == '__main__':
    main()
