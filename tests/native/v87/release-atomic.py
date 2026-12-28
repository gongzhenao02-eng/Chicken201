"""Run both packaging scripts on disposable inputs, without a build or a server."""
from contextlib import redirect_stdout
import errno
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import runpy
import shutil
import struct
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch
from zipfile import BadZipFile, ZipFile, ZIP_DEFLATED, ZIP_STORED

ROOT = Path(__file__).resolve().parents[3]
RELEASE = Path('build/native/release')
WEB = RELEASE/'DKU-Web-91.zip'
DESK = RELEASE/'DKU-Web-116.zip'
JAR = RELEASE/'combined.jar'
HUB_WORKER = 'hub/worker116.js'
NATIVE = Path('dku-online/native')
STATIC = Path('build/native/static.json')


def put(path, data=b'fixture'):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return path


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def worker(files, revision=None):
    encoded = json.dumps(files)
    revision = revision or hashlib.sha256(encoded.encode()).hexdigest()
    return f'const revision="{revision}", files={encoded};\n// test worker\n'.encode()


def hub_worker(files, body=b'// desk\n'):
    data = files if isinstance(files, bytes) else json.dumps(files, separators=(',', ':')).encode()
    revision = hashlib.sha256(data+body).hexdigest()
    return f'const revision="{revision}",files='.encode()+data+b';\n'+body


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(work.name)
        RELEASE.mkdir(parents=True)
        self.addCleanup(self.no_leftovers)
        # The Web CLI changes directory relative to __file__. Run an exact
        # copy in a tiny source tree with the existing no-Git inventory.
        self.web_script = Path('tools/native/package.py').resolve()
        self.web_script.parent.mkdir(parents=True)
        shutil.copyfile(ROOT/'tools/native/package.py', self.web_script)
        put('tools/native/web-statics.txt', b'a.js\nz.txt\n')
        put('dku-online/a.js', b'// public')
        put('dku-online/z.txt')
        inputs = {'../assets/model.glb': b'model', '../vendor/lib.js': b'// vendor',
                  'index.html': b'campus', 'pack/campus.json': b'{"hub91":{"groups":[]}}',
                  'pack/iris86.json': b'{}', 'pack/loop83.bin': b'old',
                  'tablet/entry.mjs': b'// tablet\n'*250, 'test file.txt': b'space'}
        self.files = {name: digest(put(NATIVE/name, data)) for name, data in sorted(inputs.items())}
        manifest = dict(files=self.files, revision=hashlib.sha256(json.dumps(self.files).encode()).hexdigest(),
                        bytes=sum(map(len, inputs.values())))
        put(STATIC, json.dumps(manifest).encode())
        put(NATIVE/'sw.js', worker(self.files))
        for name in ['Start-DKU.cjs', 'Start-DKU.txt', 'Open-Campus.cjs', '启动DKU校园.cmd',
                     'release87/PLAY91.md', 'release87/performance85/README.md', 'release87/performance86/README.md']:
            put(Path('tools/native')/name)
        put('shared/cast/portraits/student.png')
        put('dku-online/design/language.js')
        put('server/src/main/resources/static/index.html', b'<head></head>')
        base = Path('server/target/dku-campus-1.0.0.jar')
        base.parent.mkdir(parents=True)
        with ZipFile(base, 'w') as z:
            z.writestr('META-INF/MANIFEST.MF', b'Manifest-Version: 1.0\r\nMain-Class: Loader\r\n\r\n')
            z.writestr('Loader.class', b'loader')
            z.writestr('BOOT-INF/lib/dependency.jar', b'dependency', ZIP_STORED)
            z.writestr('BOOT-INF/classes/old.class', b'old')
        with ZipFile('game.zip', 'w') as z:
            z.writestr('native/index.html', b'campus')
            z.writestr('native/tablet/entry.mjs', b'// tablet\n'*250)

    def build(self, target):
        with redirect_stdout(io.StringIO()):
            if target in (WEB, DESK):
                edition = '--v116' if target == DESK else '--v87'
                services = SimpleNamespace(FILES=('index.html', 'small116/01.webp'), catalog=lambda: None)
                with patch.object(sys, 'path', [str(ROOT/'tools/native'), *sys.path]), \
                     patch.object(sys, 'argv', [str(self.web_script), edition, '--web-only']), \
                     patch.dict(sys.modules, services92=services), \
                     self.assertRaises(SystemExit) as exit_status:
                    runpy.run_path(str(self.web_script), run_name='__main__')
                self.assertEqual(exit_status.exception.code, 0)
                return

            def compile_classes(cmd, check):
                self.assertEqual(cmd[0], 'java')
                self.assertTrue(check)
                put(cmd[cmd.index('-d')+1]/'campus/Campus.class', b'new')

            with patch.dict(os.environ, INCLUDE_GAME='game.zip', JOURNAL_NAME=target.name,
                            JOURNAL_OUTPUT=str(target.parent)), patch('subprocess.run', compile_classes), \
                 patch.object(sys, 'path', sys.path.copy()):
                runpy.run_path(str(ROOT/'tests/letters/package.py'), run_name='__main__')

    def previous(self, target):
        with ZipFile(target, 'w') as z:
            z.writestr('previous-release.txt', b'previous')
        target.chmod(0o750)
        return digest(target)

    def no_leftovers(self):
        self.assertFalse(set(RELEASE.iterdir()) - {WEB, DESK, JAR, RELEASE/'DKU-Resources-91.html'})

    def unchanged(self, target, expected):
        with ZipFile(target) as z:
            self.assertIsNone(z.testzip())
            print(target.name, 'before', expected, 'after', digest(target), 'entries', z.namelist()[:3])
            self.assertEqual(digest(target), expected)
            self.assertEqual(z.read('previous-release.txt'), b'previous')
        self.assertEqual(target.stat().st_mode & 0o777, 0o750)

    def test_late_missing(self):
        Path('dku-online/z.txt').unlink()
        Path('shared/cast/portraits').rename('omitted')
        for target in (WEB, JAR):
            with self.subTest(target=target):
                old = self.previous(target)
                with self.assertRaises(FileNotFoundError):
                    self.build(target)
                self.unchanged(target, old)

    def test_offline_mismatch(self):
        static = STATIC.read_bytes()
        for case in ('asset', 'revision', 'files', 'both wrong', 'rewritten game'):
            with self.subTest(case=case):
                put(STATIC, static)
                put(NATIVE/'pack/loop83.bin', b'old')
                put(NATIVE/'sw.js', worker(self.files))
                target = WEB
                if case == 'asset':
                    put(NATIVE/'pack/loop83.bin', b'new')
                elif case in ('revision', 'both wrong'):
                    put(NATIVE/'sw.js', worker(self.files, '0'*64))
                    if case == 'both wrong':
                        put(STATIC, json.dumps({**json.loads(static), 'revision': '0'*64}).encode())
                elif case == 'files':
                    put(NATIVE/'sw.js', worker({**self.files, 'pack/loop83.bin': '0'*64}))
                else:
                    self.build(WEB)
                    with ZipFile(WEB) as valid, ZipFile('game.zip', 'w') as rewritten:
                        for name in valid.namelist():
                            rewritten.writestr(name, b'new' if name == 'native/pack/loop83.bin' else valid.read(name))
                    with ZipFile('game.zip') as rewritten:
                        self.assertIsNone(rewritten.testzip())
                    target = JAR
                old = self.previous(target)
                with self.assertRaises((ValueError, BadZipFile)):
                    self.build(target)
                self.unchanged(target, old)

    def test_offline_paths(self):
        old = self.previous(WEB)
        original = STATIC.read_text()
        for key in ('../private.txt', '../../outside', '/absolute', 'pack/./loop83.bin',
                    'pack/../loop83.bin', 'pack/%2e%2e/file', 'pack\\file', 'pack/file?x', 'sw.js'):
            with self.subTest(key=key):
                files = {**self.files, key: '0'*64}
                put(STATIC, json.dumps({**json.loads(original), 'files': files}).encode())
                with self.assertRaisesRegex(ValueError, 'offline path'):
                    self.build(WEB)
                self.unchanged(WEB, old)
        entry = '"pack/loop83.bin": "' + self.files['pack/loop83.bin'] + '"'
        put(STATIC, original.replace(entry, entry+', '+entry).encode())
        with self.assertRaisesRegex(ValueError, 'Duplicate manifest key'):
            self.build(WEB)
        self.unchanged(WEB, old)

    def test_valid_and_legacy_worker(self):
        self.build(WEB)
        body = b'// legacy worker\n'
        revision = hashlib.sha256(json.dumps(self.files).encode()+body).hexdigest()
        legacy = worker(self.files, revision).splitlines()[0]+b'\n'+body
        for variant in ('current', 'legacy'):
            with self.subTest(variant=variant):
                with ZipFile(WEB) as web, ZipFile('game.zip', 'w') as game:
                    for name in web.namelist():
                        data = legacy if variant == 'legacy' and name == 'native/sw.js' else web.read(name)
                        game.writestr(name, data)
                self.build(JAR)
                with ZipFile(JAR) as jar, ZipFile('game.zip') as game:
                    for key in ['assets/model.glb', 'vendor/lib.js', 'native/test file.txt', 'native/sw.js']:
                        self.assertEqual(jar.read('BOOT-INF/classes/static/'+key), game.read(key))

    def test_duplicate_web_input(self):
        self.build(WEB)
        old = self.previous(JAR)
        for key in ('native/index.html', 'native/./index.html', HUB_WORKER):
            with self.subTest(key=key):
                shutil.copyfile(WEB, 'game.zip')
                with ZipFile('game.zip', 'a') as game:
                    if key == HUB_WORKER:
                        game.writestr(key, hub_worker({'index.html': [hashlib.sha256(b'campus').hexdigest(), 6]}))
                        game.writestr('hub/index.html', b'campus')
                    if key in game.namelist():
                        with self.assertWarns(UserWarning):
                            game.writestr(key, game.read(key))
                    else:
                        game.writestr(key, b'campus')
                with self.assertRaises(BadZipFile):
                    self.build(JAR)
                self.unchanged(JAR, old)

    def test_hub_actual_size(self):
        # A CRC can be valid even when both ZIP size fields agree with a
        # wrong Hub size. Count the actual bytes returned by the reader.
        old = self.previous(JAR)
        for method in (ZIP_STORED, ZIP_DEFLATED):
            with self.subTest(method=method):
                with ZipFile('game.zip', 'w', method) as game:
                    game.writestr('hub/index.html', b'good')
                    game.writestr(HUB_WORKER, hub_worker({'index.html': [hashlib.sha256(b'good').hexdigest(), 5]}))
                    game.writestr('native/index.html', b'campus')
                blob = bytearray(Path('game.zip').read_bytes())
                for header, offset in [(b'PK\x03\x04', 22), (b'PK\x01\x02', 24)]:
                    struct.pack_into('<I', blob, blob.index(header)+offset, 5)
                put('game.zip', blob)
                with ZipFile('game.zip') as game:
                    self.assertIsNone(game.testzip())
                    self.assertEqual(game.getinfo('hub/index.html').file_size, 5)
                    self.assertEqual(game.read('hub/index.html'), b'good')
                with self.assertRaisesRegex(BadZipFile, 'byte count'):
                    self.build(JAR)
                self.unchanged(JAR, old)

    def test_hub_input(self):
        # Independent tiny archive. Rewriting both entries updates their CRCs.
        # The JAR's freshly generated assets.tsv would also agree with bad input.
        good = [hashlib.sha256(b'good').hexdigest(), 4]
        files = {'index.html': good}
        valid = hub_worker(files)
        key = b'"index.html":' + json.dumps(good, separators=(',', ':')).encode()
        bad = {
            'same length': (valid, b'evil'),
            'byte count': (hub_worker({'index.html': [good[0], 5]}), b'good'),
            'boolean size': (hub_worker({'index.html': [hashlib.sha256(b'x').hexdigest(), True]}), b'x'),
            'bad SHA': (hub_worker({'index.html': ['invalid', 4]}), b'good'),
            'body': (valid+b'// edited', b'good'),
            'revision': (valid.replace(valid.split(b'"')[1], b'0'*64), b'good'),
            'empty body': (hub_worker(files, b''), b'good'),
            'wrong header': (valid.replace(b',files=', b', files='), b'good'),
            'noncompact': (hub_worker(json.dumps(files).encode()), b'good'),
            'duplicate': (hub_worker(b'{'+key+b','+key+b'}'), b'good'),
            'worker missing': (None, b'good'),
            'file missing': (valid, None),
        }
        for path in ('../native/index.html', '../design/private.js', '../assets/unknown.jpg',
                     '../native/gallery/21.webp', '../hub/index.html', '../../outside', './index.html',
                     '/index.html', 'index.html?x', 'index.html#x', 'a\\b', '%2e%2e/index.html', 'worker116.js'):
            bad[path] = hub_worker({**files, path: good}), b'good'
        for case, (script, data) in bad.items():
            with self.subTest(case=case):
                old = self.previous(JAR)
                with ZipFile('game.zip', 'w') as game:
                    game.writestr('native/index.html', b'good')
                    if script is not None:
                        game.writestr(HUB_WORKER, script)
                    else:
                        game.writestr('campus-files.json', json.dumps([HUB_WORKER]))
                    if data is not None:
                        game.writestr('hub/index.html', data)
                    if case.startswith(('../design/', '../assets/', '../native/gallery/')):
                        game.writestr(case[3:], b'good')
                with ZipFile('game.zip') as game:
                    self.assertIsNone(game.testzip())
                with self.assertRaises((ValueError, BadZipFile)):
                    self.build(JAR)
                self.unchanged(JAR, old)

    def test_optional_workers(self):
        for variant in ('neither', 'hub only'):
            with self.subTest(variant=variant):
                with ZipFile('game.zip', 'w') as game:
                    game.writestr('native/index.html', b'campus')
                    game.writestr('hub/index.html', b'good')
                    if variant == 'hub only':
                        game.writestr(HUB_WORKER, hub_worker({'index.html': [hashlib.sha256(b'good').hexdigest(), 4]}))
                self.build(JAR)
                with ZipFile(JAR) as jar:
                    self.assertEqual(jar.read('BOOT-INF/classes/static/hub/index.html'), b'good')
                    self.assertEqual('BOOT-INF/classes/static/'+HUB_WORKER in jar.namelist(), variant == 'hub only')

    def test_hub_candidates(self):
        # Run the real desk generator, including gallery, quiz and shared artwork.
        with patch.object(sys, 'path', [str(ROOT/'tools/native'), *sys.path]):
            from desk116 import SHARED_ASSETS
        put('tools/native/release87/PLAY116.md')
        put('tools/native/npc_server.py')
        put('dku-online/hub/index.html', b'good')
        put('dku-online/hub/small116/01.webp')
        extra = SHARED_ASSETS | {'native/finder113.'+ext for ext in ('html', 'js', 'css')}
        put('tools/native/web-statics.txt', '\n'.join(sorted(extra)).encode())
        for name in extra:
            asset = put(Path('dku-online')/name, b'// #atlas?to='+name.encode())
            if name.startswith('native/'):
                self.files[name[7:]] = digest(asset)
        files = dict(sorted(self.files.items()))
        put(NATIVE/'sw.js', worker(files))
        put(STATIC, json.dumps(dict(files=files, revision=hashlib.sha256(json.dumps(files).encode()).hexdigest(),
                                    bytes=sum((NATIVE/name).stat().st_size for name in files))).encode())
        self.build(DESK)
        shutil.copyfile(DESK, 'game.zip')
        self.build(JAR)
        with ZipFile(DESK) as web, ZipFile(JAR) as jar:
            script = web.read(HUB_WORKER)
            header, body = script.split(b'\n', 1)
            desk = json.loads(header.split(b',files=')[1][:-1])
            self.assertEqual(script, hub_worker(desk, body))
            for path in ('hub/small116/01.webp', 'native/gallery/01.webp', 'native/pack/atlas.png',
                         'design/bridge112.js', 'assets/avenue-desktop.jpg'):
                self.assertIn(path[4:] if path.startswith('hub/') else '../'+path, desk)
                self.assertEqual(web.read(path), jar.read('BOOT-INF/classes/static/'+path))

        # The native hash already passed. The Hub's own expectations still
        # have to match this same member, including on an unpinned Web input.
        shared = '../native/pack/atlas.png'
        sha, size = desk[shared]
        for spec, error in [(['0'*64, size], 'SHA-256'), ([sha, size+1], 'byte count')]:
            with self.subTest(shared=error):
                with ZipFile(DESK) as web, ZipFile('game.zip', 'w') as game:
                    for key in web.namelist():
                        data = hub_worker({**desk, shared: spec}, body) if key == HUB_WORKER else web.read(key)
                        game.writestr(key, data)
                old = self.previous(JAR)
                with self.assertRaisesRegex(BadZipFile, 'Hub '+error):
                    self.build(JAR)
                self.unchanged(JAR, old)
        shutil.copyfile(DESK, 'game.zip')

        write, writestr = ZipFile.write, ZipFile.writestr
        for name, value, error in [('hub/index.html', b'evil', 'SHA-256'),
                                   (HUB_WORKER, script+b'// different', 'revision'),
                                   (HUB_WORKER, hub_worker(desk, body+b'// new'), 'revision'),
                                   (HUB_WORKER, None, 'hub/worker116.js')]:
            def web_fault(z, path, key):
                if key != name:
                    return write(z, path, key)
                if value is not None:
                    writestr(z, key, value)

            def jar_fault(z, key, data, *args):
                if key != 'BOOT-INF/classes/static/'+name:
                    return writestr(z, key, data, *args)
                if value is not None:
                    writestr(z, key, value)

            for target, method, fault in [(DESK, 'write', web_fault), (JAR, 'writestr', jar_fault)]:
                with self.subTest(target=target, name=name, error=error):
                    old = self.previous(target)
                    with patch.object(ZipFile, method, fault), self.assertRaisesRegex(BadZipFile, error):
                        self.build(target)
                    self.unchanged(target, old)

    def test_changed_during_write(self):
        # The source and input ZIP stay valid. Only the bytes written to the
        # pending archive differ, and zipfile calculates a valid CRC for them.
        self.build(WEB)
        shutil.copyfile(WEB, 'game.zip')
        write, writestr = ZipFile.write, ZipFile.writestr
        asset = 'native/pack/loop83.bin'

        def change_file(z, path, name):
            if Path(name).as_posix() == asset:
                return writestr(z, name, b'new')
            return write(z, path, name)

        def change_member(z, name, data, *args):
            if name == 'BOOT-INF/classes/static/'+asset:
                data = b'new'
            return writestr(z, name, data, *args)

        for target, method, change in [(WEB, 'write', change_file), (JAR, 'writestr', change_member)]:
            with self.subTest(target=target):
                old = self.previous(target)
                with patch.object(ZipFile, method, change), self.assertRaisesRegex(BadZipFile, 'SHA-256'):
                    self.build(target)
                self.unchanged(target, old)

        def change_manifest(z, path, name):
            if Path(name).as_posix() == asset:
                spec = json.loads(STATIC.read_bytes())
                put(STATIC, json.dumps({**spec, 'revision': '0'*64}).encode())
            return write(z, path, name)

        old = self.previous(WEB)
        with patch.object(ZipFile, 'write', change_manifest), self.assertRaisesRegex(ValueError, 'manifest changed'):
            self.build(WEB)
        self.unchanged(WEB, old)

    def test_inconsistent_gzip(self):
        self.build(WEB)
        shutil.copyfile(WEB, 'game.zip')
        old = self.previous(JAR)
        wrong = gzip.compress(b'wrong content'*200, mtime=0)
        write = ZipFile.writestr
        for case, error in [('wrong decoded bytes', 'Decoded SHA-256'), ('wrong blob', 'Compressed SHA-256'),
                            ('wrong index', 'index changed'), ('worker body', 'Identity SHA-256')]:
            with self.subTest(case=case):
                def inject(z, name, data, *args):
                    if case == 'worker body' and name == 'BOOT-INF/classes/static/native/sw.js':
                        data = data.replace(b'// test worker', b'// next worker')
                    if isinstance(name, str) and name.startswith('BOOT-INF/classes/web115/'):
                        if case == 'wrong blob' and name.endswith('.gz'):
                            # Changing gzip MTIME preserves both length and decoded bytes.
                            data = data[:4] + bytes([data[4] ^ 1]) + data[5:]
                        if case == 'wrong index' and name.endswith('assets.tsv'):
                            data = data.replace(self.files['tablet/entry.mjs'], '0'*64)
                    return write(z, name, data, *args)

                fault = (patch('gzip.compress', return_value=wrong) if case == 'wrong decoded bytes'
                         else patch.object(ZipFile, 'writestr', inject))
                with fault, self.assertRaisesRegex(BadZipFile, error):
                    self.build(JAR)
                self.unchanged(JAR, old)

    def test_invalid_source(self):
        put('dku-online/a.js', b'FrameHost')
        put('game.zip', b'incomplete archive')
        for target in (WEB, JAR):
            with self.subTest(target=target):
                old = self.previous(target)
                with self.assertRaises(ValueError if target == WEB else BadZipFile):
                    self.build(target)
                self.unchanged(target, old)

    def test_incomplete_combined_inputs(self):
        old = self.previous(JAR)
        for missing in ('entry', 'listed asset', 'manifest'):
            with self.subTest(missing=missing):
                with ZipFile('game.zip', 'w') as game:
                    game.writestr('native/a.js', b'valid')
                    if missing != 'entry':
                        game.writestr('native/index.html', b'campus')
                    if missing == 'listed asset':
                        game.writestr('campus-files.json', b'["native/index.html","native/sw.js"]')
                if missing == 'manifest':
                    with ZipFile('server/target/dku-campus-1.0.0.jar', 'w') as base:
                        base.writestr('BOOT-INF/lib/dependency.jar', b'dependency')
                with self.assertRaises(BadZipFile):
                    self.build(JAR)
                self.unchanged(JAR, old)

    def test_finalization_failures(self):
        close = ZipFile.close

        def fail_on_close(z):
            writing = z.mode == 'w' and z.fp is not None
            close(z)
            if writing:
                raise OSError(errno.EIO, 'close failed')

        for target in (WEB, JAR):
            old = self.previous(target)
            for step, fault, exception in [
                ('close', patch.object(ZipFile, 'close', fail_on_close), OSError),
                ('flush', patch('os.fsync', side_effect=OSError(errno.ENOSPC, 'disk full')), OSError),
                ('CRC', patch.object(ZipFile, 'testzip', return_value='bad entry'), BadZipFile),
                ('rename', patch('os.replace', side_effect=PermissionError('busy')), PermissionError),
            ]:
                with self.subTest(target=target, step=step):
                    with fault, self.assertRaises(exception):
                        self.build(target)
                    self.unchanged(target, old)
                    self.no_leftovers()

    def test_disk_full(self):
        write = ZipFile.write

        def fail_after_write(z, *args, **kwargs):
            write(z, *args, **kwargs)
            raise OSError(errno.ENOSPC, 'disk full after entry')

        for target in (WEB, JAR):
            for existing in (False, True):
                with self.subTest(target=target, existing=existing):
                    old = self.previous(target) if existing else None
                    with patch.object(ZipFile, 'write', fail_after_write), self.assertRaises(OSError) as error:
                        self.build(target)
                    self.assertEqual(error.exception.errno, errno.ENOSPC)
                    if existing:
                        self.unchanged(target, old)
                    else:
                        self.assertFalse(target.exists())
                    self.no_leftovers()

    def test_success(self):
        open_entry = ZipFile.open
        candidates = set()
        default_mode = put('ordinary').stat().st_mode & 0o777
        for target in (WEB, JAR):
            for existing in (False, True):
                with self.subTest(target=target, existing=existing):
                    old = self.previous(target) if existing else None
                    writing = set()

                    def observe(z, name, mode='r', *args, **kwargs):
                        if mode == 'w':
                            self.assertEqual(digest(target) if target.exists() else None, old)
                            if existing:
                                with ZipFile(target) as previous:
                                    self.assertEqual(previous.read('previous-release.txt'), b'previous')
                            writing.add(Path(z.filename).resolve())
                        return open_entry(z, name, mode, *args, **kwargs)

                    with patch.object(ZipFile, 'open', observe):
                        self.build(target)
                    self.assertEqual(len(writing), 1)
                    candidate = writing.pop()
                    self.assertEqual(candidate.parent, RELEASE.resolve())
                    self.assertNotEqual(candidate, target.resolve())
                    self.assertNotIn(candidate, candidates)
                    candidates.add(candidate)
                    self.assertFalse(candidate.exists())
                    self.assertEqual(target.stat().st_mode & 0o777, 0o750 if existing else default_mode)
                    with ZipFile(target) as z:
                        self.assertIsNone(z.testzip())
                        self.assertNotIn('previous-release.txt', z.namelist())
                        if target == WEB:
                            self.assertEqual(z.read('z.txt'), b'fixture')
                            self.assertTrue(all(f.compress_type == ZIP_DEFLATED for f in z.infolist()))
                        else:
                            self.assertIn(b'Main-Class: Loader', z.read('META-INF/MANIFEST.MF'))
                            self.assertEqual(z.getinfo('BOOT-INF/lib/dependency.jar').compress_type, ZIP_STORED)
                            self.assertEqual(z.read('BOOT-INF/classes/campus/Campus.class'), b'new')
                            self.assertNotIn('BOOT-INF/classes/old.class', z.namelist())
                            self.assertEqual(z.read('BOOT-INF/classes/static/native/index.html'), b'campus')
                            sidecars = [f for f in z.infolist() if f.filename.endswith('.gz')]
                            self.assertTrue(sidecars and all(f.compress_type == ZIP_STORED for f in sidecars))
                    self.no_leftovers()


if __name__ == '__main__':
    unittest.main(verbosity=2)
