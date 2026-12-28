"""Check the native and opt-in Hub offline sets against the bytes in a release."""
import gzip
import hashlib
import io
import json
import re
import zlib
from zipfile import BadZipFile, ZIP_STORED

if __package__:
    from .desk116 import SHARED_ASSETS
else:
    from desk116 import SHARED_ASSETS

HUB_WORKER = 'hub/worker116.js'


def requested_web_version(args):
    """Use the same build profile for resource selection and publishing."""
    flags = [arg for arg in args if arg.startswith('--v')]
    if not flags or flags == ['--v26']:
        return None
    profiles = {f'--v{v}': v for v in (*range(87, 94), *range(104, 119))}
    if len(flags) != 1 or flags[0] not in profiles:
        raise SystemExit(f'Expected one supported Web version, got {flags}')
    return profiles[flags[0]]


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


def _hub_manifest(script):
    header, _, body = script.partition(b'\n')
    match = re.fullmatch(rb'const revision="([a-f0-9]{64})",files=(\{.*\});', header)
    if not match or not body:
        raise BadZipFile('Invalid hub/worker116.js manifest or body')
    files = json.loads(match[2], object_pairs_hook=_unique)
    if not files or json.dumps(files, separators=(',', ':')).encode() != match[2]:
        raise BadZipFile('Invalid Hub file list')
    # desk116.py hashes the compact JSON in insertion order, then the exact
    # worker body. The header delimiter and newline are not part of the hash.
    revision = hashlib.sha256(match[2])
    revision.update(body)
    if revision.hexdigest() != match[1].decode('ascii'):
        raise BadZipFile('Hub revision does not match its file list and body')
    members = {}
    for key, spec in files.items():
        if key.startswith('../') and key[3:] in SHARED_ASSETS:
            name = key[3:]
        elif _canonical(key):
            name = 'hub/' + key
        else:
            raise ValueError(f'Invalid Hub path: {key!r}')
        if name == HUB_WORKER or name in members:
            raise ValueError(f'Invalid Hub path: {key!r}')
        if (not isinstance(spec, list) or len(spec) != 2
                or not isinstance(spec[0], str) or not re.fullmatch('[a-f0-9]{64}', spec[0])
                or type(spec[1]) is not int or spec[1] < 0):
            raise ValueError(f'Invalid Hub SHA-256 or byte count: {key}')
        members[name] = spec
    return revision.hexdigest(), members


class _HashingReader:
    """Count bytes and hash a member as it is consumed, including during gunzip."""
    def __init__(self, source):
        self.source = source
        self.sha = hashlib.sha256()
        self.size = 0

    def read(self, size=-1):
        data = self.source.read(size)
        self.size += len(data)
        self.sha.update(data)
        return data

    def digest(self, expected_size=None):
        if expected_size is not None and self.size != expected_size:
            raise BadZipFile(f'Incorrect ZIP byte count: {self.source.name}')
        return self.sha.hexdigest()


def _sha256(source, expected_size=None):
    reader = _HashingReader(source)
    while reader.read(1024 * 1024):
        pass
    return reader.digest(expected_size)


class WebFiles:
    """Share hashes across both workers and the index, never across archives."""
    def __init__(self, archive, prefix=''):
        self.archive = archive
        self.prefix = prefix
        self.names = {name[len(prefix):] for name in web_names(archive, prefix)}
        self._digests = {}
        self._scripts = {}
        if 'campus-files.json' in self.names:
            inventory = json.loads(archive.read(prefix + 'campus-files.json'))
            if (not isinstance(inventory, list) or not all(isinstance(name, str) for name in inventory)
                    or len(inventory) != len(set(inventory))):
                raise BadZipFile('Invalid or duplicate entries in campus-files.json')
            missing = set(inventory) - self.names
            if missing:
                raise BadZipFile(f'Missing Web release entries: {sorted(missing)}')

    def read(self, name):
        """Hash the very bytes being copied to the JAR. Retain only the workers."""
        if name in self._scripts:
            return self._scripts[name]
        member = self.archive.getinfo(self.prefix + name)
        data = self.archive.read(member)
        if len(data) != member.file_size:
            raise BadZipFile(f'Incorrect ZIP byte count: {member.filename}')
        self._digests[name] = hashlib.sha256(data).hexdigest()
        if name in ('native/sw.js', HUB_WORKER):
            self._scripts[name] = data
        return data

    def digest(self, name):
        if name not in self.names:
            raise BadZipFile(f'Missing offline file: {self.prefix}{name}')
        if name not in self._digests:
            member = self.archive.getinfo(self.prefix + name)
            with self.archive.open(member) as source:
                self._digests[name] = _sha256(source, member.file_size)
        return self._digests[name]

    def verify(self, expected=None, *, legacy=None, require_native=True):
        manifest = {}
        if 'native/sw.js' in self.names:
            manifest = _worker_manifest(io.BytesIO(self.read('native/sw.js')), legacy)
            if expected is not None and any(expected.get(k) != v for k, v in manifest.items()):
                raise BadZipFile('Worker and expected offline manifests differ')
            total = 0
            for name, digest in offline_members(manifest['files']).items():
                if self.digest(name) != digest:
                    raise BadZipFile(f'Offline SHA-256 mismatch: {self.prefix}{name}')
                total += self.archive.getinfo(self.prefix + name).file_size
            if expected is not None and 'bytes' in expected and total != expected['bytes']:
                raise BadZipFile('Offline byte count does not match the build')
        elif require_native:
            raise BadZipFile('Missing native/sw.js')
        if HUB_WORKER in self.names:
            revision, members = _hub_manifest(self.read(HUB_WORKER))
            for name, (digest, size) in members.items():
                if self.digest(name) != digest:
                    raise BadZipFile(f'Hub SHA-256 mismatch: {self.prefix}{name}')
                if self.archive.getinfo(self.prefix + name).file_size != size:
                    raise BadZipFile(f'Hub byte count mismatch: {self.prefix}{name}')
            manifest['hub_revision'] = revision
        if expected is not None and 'hub_revision' in expected:
            if HUB_WORKER not in self.names:
                raise BadZipFile(f'Missing {HUB_WORKER}')
            if expected['hub_revision'] != manifest['hub_revision']:
                raise BadZipFile('Hub revision changed during packaging')
        return manifest


def verify_offline(archive, expected=None, *, prefix='', legacy=None):
    """Check a Web input or the closed candidate, never the loose source files."""
    return WebFiles(archive, prefix).verify(expected, legacy=legacy)


def verify_bundle(archive, manifest, index):
    static = 'BOOT-INF/classes/static/'
    web = WebFiles(archive, static)
    web.verify(manifest, require_native='files' in manifest)
    # WebAssets may serve the compressed representation instead of the
    # static member. Check both the ETag bytes and what the browser decodes.
    root = 'BOOT-INF/classes/web115/'
    names = web_names(archive, root)
    if root+'assets.tsv' not in names or archive.read(root+'assets.tsv') != ''.join(index).encode():
        raise BadZipFile('Web asset index changed during packaging')
    decoded_hashes = {}
    for row in index:
        name, raw, packed, size, _ = row.split('\t')
        if web.digest(name) != raw:
            raise BadZipFile(f'Identity SHA-256 mismatch: {name}')
        if packed == '-':
            continue
        key = root + packed + '.gz'
        if key not in names:
            raise BadZipFile(f'Missing gzip for {name}')
        info = archive.getinfo(key)
        if info.file_size != int(size) or info.compress_type != ZIP_STORED:
            raise BadZipFile(f'Invalid gzip size or storage method: {name}')
        if packed not in decoded_hashes:
            with archive.open(info) as source:
                compressed = _HashingReader(source)
                try:
                    with gzip.GzipFile(fileobj=compressed, mode='rb') as decoded:
                        decoded_hashes[packed] = _sha256(decoded)
                except (gzip.BadGzipFile, EOFError, zlib.error) as error:
                    raise BadZipFile(f'Invalid gzip for {name}') from error
                if compressed.digest(info.file_size) != packed:
                    raise BadZipFile(f'Compressed SHA-256 mismatch: {name}')
        if decoded_hashes[packed] != raw:
            raise BadZipFile(f'Decoded SHA-256 mismatch: {name}')
