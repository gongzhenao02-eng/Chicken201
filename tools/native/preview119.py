r"""Give two unpacked Web builds separate, persistent loopback origins.

python tools/native/preview119.py D:\DKU-Online-V119-Performance --runtime
The stock archives remain byte-for-byte intact. Use only on a local machine.
"""
import argparse
import hashlib
import shutil
from pathlib import Path


def install(path, blob):
    if path.exists():
        if not path.is_file() or path.read_bytes() != blob:
            raise FileExistsError(f'Refusing to replace {path}')
        return
    with path.open('xb') as f:
        f.write(blob)


def launcher(folder, port):
    # ASCII content allows use from both GBK and UTF-8 command prompts.
    body = f"""@echo off
setlocal
cd /d "%~dp0"
set "DKU_PORT={port}"
set "DKU_NODE=%~dp0runtime\\node.exe"
if not exist "%DKU_NODE%" set "DKU_NODE=node.exe"
title DKU Online V119 - {folder} - {port}
echo DKU Online V119 / {folder} / http://127.0.0.1:{port}/native/
echo Keep this window open while playing. Press Ctrl+C to stop.
"%DKU_NODE%" "%~dp0{folder}\\Open-Campus.cjs" %*
if errorlevel 1 (
  echo Could not start this edition. Check the message above.
  if "%~1"=="" pause
  exit /b 1
)
endlocal
"""
    return body.replace('\n', '\r\n').encode('ascii')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path, help='Parent of Original and Optimized')
    parser.add_argument('--runtime', action='store_true', help='Copy installed Windows Node with its license')
    parser.add_argument('--before', type=int, default=4391)
    parser.add_argument('--after', type=int, default=4392)
    args = parser.parse_args()
    if args.before == args.after or not all(1024 <= n <= 65535 and n != 4173 for n in [args.before, args.after]):
        parser.error('Use distinct ports between 1024 and 65535. The stock host uses 4173.')
    root = args.root.resolve(strict=True)
    builds = [('Optimized', args.after, '1-启动优化版.cmd'), ('Original', args.before, '2-启动原版.cmd')]
    for folder, port, _ in builds:
        site = root / folder
        for name in ('Open-Campus.cjs', 'Start-DKU.cjs', 'native/sw.js', 'native/index.html'):
            if not (site / name).is_file():
                raise FileNotFoundError(site / name)
        digest = hashlib.sha256((site / 'native/sw.js').read_bytes()).hexdigest()
        print(folder, port, 'sw.js', digest)
    if args.runtime:
        exe = shutil.which('node.exe')
        if not exe:
            parser.error('Cannot locate the installed Windows node.exe')
        node = Path(exe)
        license_data = node.with_name('LICENSE').read_bytes()
        runtime = root / 'runtime'
        runtime.mkdir(exist_ok=True)
        install(runtime / 'LICENSE', license_data)
        install(runtime / 'node.exe', node.read_bytes())
    for folder, port, name in builds:
        install(root / name, launcher(folder, port))


if __name__ == '__main__':
    main()
