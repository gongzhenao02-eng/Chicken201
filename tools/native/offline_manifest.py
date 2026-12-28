"""Check the native worker's offline set against the bytes in a release."""
import gzip
import hashlib
import json
import re
from zipfile import BadZipFile, ZIP_STORED


def _unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f'Duplicate manifest key: {key}')
        result[key] = value
    return result


def read_manifest(path):
    manifest = json.loads(path.read_bytes(), object_pairs_hook=_unique)
    if not isinstance(manifest, dict) or not {'files', 'revision'} <= manifest.keys():
        raise ValueError(f'Missing offline manifest fields: {path}')
    return manifest


def _canonical(path):
    return (path == path.strip() and not re.search(r'[\\%:?#\x00-\x1f]', path)
            and all(part not in ('', '.', '..') for part in path.split('/')))


def web_names(archive, prefix=''):
    names = set()
    for entry in archive.infolist():
        name = entry.filename
        if not name.startswith(prefix):
            continue
        if entry.orig_filename != name or not _canonical(name[:-1] if entry.is_dir() else name):
            raise BadZipFile(f'Invalid Web archive path: {name!r}')
        if name in names:
            raise BadZipFile(f'Duplicate Web archive entry: {name}')
        names.add(name)
    return names


def offline_members(files):
    """Map URLs relative to /native/ to unambiguous Web ZIP names."""
    if not isinstance(files, dict) or not files:
        raise ValueError('Missing offline file hashes')
    members = {}
    for key, digest in files.items():
        name = key[3:] if key.startswith(('../assets/', '../vendor/')) else 'native/' + key
        if key != key.strip() or not _canonical(name) or name == 'native/sw.js' or name in members:
            raise ValueError(f'Invalid offline path: {key!r}')
        if not isinstance(digest, str) or not re.fullmatch('[a-f0-9]{64}', digest):
            raise ValueError(f'Invalid offline SHA-256: {key}')
        members[name] = digest
    return members


def _worker_manifest(source, legacy):
    header = source.readline().rstrip(b'\r\n')
    match = re.fullmatch(rb'const revision="([a-f0-9]{64})", files=(\{.*\});', header)
    if not match:
        raise BadZipFile('Invalid native/sw.js manifest header')
    revision = match[1].decode('ascii')
    files = json.loads(match[2], object_pairs_hook=_unique)
    # build.py hashes the sorted file map for Web87+. Earlier editions
    # include the worker body. A standalone Web input can use either format.
    modern = hashlib.sha256(json.dumps(dict(sorted(files.items()))).encode()).hexdigest()
    if legacy is True or revision != modern:
        if legacy is False:
            raise BadZipFile('Offline worker revision does not match its file list')
        old = hashlib.sha256(json.dumps(files).encode())
        for line in source:
            old.update(line.replace(b'\r\n', b'\n'))
        if old.hexdigest() != revision:
            raise BadZipFile('Offline worker revision does not match its file list or legacy body')
    return {'files': files, 'revision': revision}


def _sha256(source):
    digest = hashlib.sha256()
    for chunk in iter(lambda: source.read(1024 * 1024), b''):
        digest.update(chunk)
    return digest.hexdigest()


def verify_offline(archive, expected=None, *, prefix='', legacy=None):
    """Check a Web input or the closed candidate, never the loose source files."""
    names = web_names(archive, prefix)
    if prefix + 'native/sw.js' not in names:
        raise BadZipFile('Missing native/sw.js')
    with archive.open(prefix + 'native/sw.js') as source:
        manifest = _worker_manifest(source, legacy)
    if expected is not None and any(expected[k] != value for k, value in manifest.items()):
        raise BadZipFile('Worker and expected offline manifests differ')
    total = 0
    for name, expected_digest in offline_members(manifest['files']).items():
        member = prefix + name
        if member not in names:
            raise BadZipFile(f'Missing offline file: {member}')
        total += archive.getinfo(member).file_size
        with archive.open(member) as source:
            if _sha256(source) != expected_digest:
                raise BadZipFile(f'Offline SHA-256 mismatch: {member}')
    if expected is not None and 'bytes' in expected and total != expected['bytes']:
        raise BadZipFile('Offline byte count does not match the build')
    return manifest


def verify_bundle(archive, manifest, index):
    static = 'BOOT-INF/classes/static/'
    verify_offline(archive, manifest, prefix=static)
    verified = offline_members(manifest['files'])
    # WebAssets may serve the compressed representation instead of the
    # static member. Check both the ETag bytes and what the browser decodes.
    root = 'BOOT-INF/classes/web115/'
    names = web_names(archive, root)
    if root+'assets.tsv' not in names or archive.read(root+'assets.tsv') != ''.join(index).encode():
        raise BadZipFile('Web asset index changed during packaging')
    for row in index:
        name, raw, packed, size, _ = row.split('\t')
        # The worker itself is indexed but cannot include its own hash.
        # Reuse validated offline hashes to avoid rereading large models.
        if name not in verified:
            with archive.open(static + name) as source:
                verified[name] = _sha256(source)
        if verified[name] != raw:
            raise BadZipFile(f'Identity SHA-256 mismatch: {name}')
        if packed == '-':
            continue
        key = root + packed + '.gz'
        if key not in names:
            raise BadZipFile(f'Missing gzip for {name}')
        info = archive.getinfo(key)
        if info.file_size != int(size) or info.compress_type != ZIP_STORED:
            raise BadZipFile(f'Invalid gzip size or storage method: {name}')
        with archive.open(info) as source:
            if _sha256(source) != packed:
                raise BadZipFile(f'Compressed SHA-256 mismatch: {name}')
        with archive.open(info) as source, gzip.GzipFile(fileobj=source, mode='rb') as decoded:
            if _sha256(decoded) != raw:
                raise BadZipFile(f'Decoded SHA-256 mismatch: {name}')
