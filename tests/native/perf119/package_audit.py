"""Check two unpacked Web releases, including packaged files outside sw.js."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
import re
import zipfile


def digest(data):
    return sha256(data).hexdigest()


def read(folder):
    folder = folder.resolve(strict=True)
    hashes = {p.relative_to(folder).as_posix(): digest(p.read_bytes())
              for p in folder.rglob('*') if p.is_file()}
    native = folder / 'native'
    header = (native / 'sw.js').read_text(encoding='utf-8').splitlines()[0]
    revision = re.search('revision="([0-9a-f]{64})"', header)[1]
    manifest = json.loads(header.split(' files=', 1)[1][:-1])
    assert revision == digest(json.dumps(manifest).encode('utf-8')), 'Worker revision'
    for name, expected in manifest.items():
        path = (native / name).resolve().relative_to(folder)
        assert hashes[path.as_posix()] == expected, name
    served = json.loads((folder / 'campus-files.json').read_bytes())
    assert len(served) == len(set(served)) and set(served) <= hashes.keys()
    # /hub/ has its own independent offline worker. Verify its payload,
    # scope and script separately from the game's native worker.
    hub = folder / 'hub'
    raw, worker = (hub / 'worker116.js').read_bytes().split(b';\n', 1)
    head, data = raw.split(b',files=', 1)
    hub_revision = digest(data + worker)
    assert head == f'const revision="{hub_revision}"'.encode()
    assert worker == (Path(__file__).resolve().parents[3] / 'tools/native/hubworker116.js').read_bytes()
    desk = json.loads(data)
    for name, (expected, size) in desk.items():
        path = (hub / name).resolve()
        key = path.relative_to(folder).as_posix()
        assert key in served and hashes[key] == expected and path.stat().st_size == size, name
    archive = folder.with_suffix('.zip')
    if archive.exists():
        with zipfile.ZipFile(archive) as z:
            names = [entry.filename for entry in z.infolist() if not entry.is_dir()]
            assert len(set(names)) == len(names) and set(names) == hashes.keys()
            for path in names:
                assert hashes[path] == digest(z.read(path)), path
    return hashes, dict(folder=folder.name, files=len(hashes), offline=len(manifest),
                        revision=revision, deskRevision=hub_revision, deskFiles=len(desk),
                        zipVerified=archive.exists())



if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('releases', type=Path, nargs='+')
    args = parser.parse_args()
    for folder in args.releases:
        hashes, checks = read(folder)
        print(json.dumps(checks))
