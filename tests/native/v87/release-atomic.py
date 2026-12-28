"""Run both packaging scripts on disposable inputs, without a build or a server."""
from contextlib import redirect_stdout
import errno
import hashlib
import io
import json
import os
from pathlib import Path
import runpy
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch
from zipfile import BadZipFile, ZipFile, ZIP_DEFLATED, ZIP_STORED

ROOT = Path(__file__).resolve().parents[3]
RELEASE = Path('build/native/release')
WEB = RELEASE/'DKU-Web-91.zip'
JAR = RELEASE/'combined.jar'


def put(path, data=b'fixture'):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return path


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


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
        files = ['pack/iris86.json', 'pack/loop83.bin']
        put('build/native/static.json', json.dumps({'files': files}).encode())
        for name in [*files, 'sw.js']:
            put(Path('dku-online/native')/name)
        put('dku-online/native/pack/campus.json', b'{"hub91":{"groups":[]}}')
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
            if target == WEB:
                with patch.object(sys, 'path', [str(ROOT/'tools/native'), *sys.path]), \
                     patch.object(sys, 'argv', [str(self.web_script), '--v87', '--web-only']), \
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
        self.assertFalse(set(RELEASE.iterdir()) - {WEB, JAR, RELEASE/'DKU-Resources-91.html'})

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
