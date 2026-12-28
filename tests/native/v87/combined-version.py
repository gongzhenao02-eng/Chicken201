"""Exercise the real combined launcher without starting services or compiling Java."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[3]
RELEASE = Path('build/native/release')


class CombinedVersion(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        tools = self.root/'tools/native'
        tools.mkdir(parents=True)
        for name in ('launch.sh', 'package.py'):
            shutil.copyfile(ROOT/'tools/native'/name, tools/name)
        self.output = self.root/RELEASE
        self.output.mkdir(parents=True)
        self.record = self.root/'commands'
        self.env = dict(os.environ, PATH=str(self.root)+os.pathsep+os.defpath,
                        PYTHONPATH=str(ROOT/'tools/native'), REAL_PYTHON=sys.executable)
        self.env.pop('DKU_TEST_JAR', None)
        for name in ('python3', 'mvn', 'godot'):
            stub = self.root/name
            stub.write_text('''#!/bin/sh
printf '%s %s' "$(basename "$0")" "$*" >> commands
if [ "$1" = tests/letters/package.py ]; then
    printf ' %s %s %s' "$INCLUDE_GAME" "$JOURNAL_OUTPUT" "$JOURNAL_NAME" >> commands
fi
printf '\\n' >> commands
if [ "$RUN_PACKAGER" = yes ] && [ "$1" = tools/native/package.py ]; then
    exec "$REAL_PYTHON" -B "$@"
fi
''')
            stub.chmod(0o700)

    def launch(self, *args, real=False):
        self.record.write_text('')
        result = subprocess.run(['bash', 'tools/native/launch.sh', *args], cwd=self.root,
                                env=dict(self.env, RUN_PACKAGER='yes' if real else 'no'),
                                text=True, capture_output=True, timeout=15)
        return result, self.record.read_text().splitlines()

    def test_web_and_combined(self):
        result, commands = self.launch('web')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(commands, ['python3 tools/native/build.py --v118', 'python3 tools/native/npc_server.py'])
        for flags, version in [((), 118), (('--v118',), 118), (('--v117',), 117)]:
            for args in dict.fromkeys([flags, ('--built', *flags), (*flags, '--built')]):
                with self.subTest(flags=args):
                    result, commands = self.launch('combined', *args)
                    self.assertEqual(result.returncode, 0, result.stderr)
                    build = [] if '--built' in args else [f'python3 tools/native/build.py --v{version}']
                    self.assertEqual(commands, build + [
                        f'python3 tools/native/package.py --v{version} --web-only',
                        'mvn -B -f server/pom.xml package',
                        f'python3 tests/letters/package.py {RELEASE}/DKU-Web-{version}.zip '
                        f'{RELEASE} DKU-Campus-{version}.jar'])

    def test_bad_flags_do_nothing(self):
        for args in [('--v119',), ('--build',), ('--built', 'extra'), ('--built', '--built'),
                     ('--v117', '--v118'), ('--v118', '--v118'), ('--v117', '--built', '--v117')]:
            with self.subTest(flags=args):
                result, commands = self.launch('combined', *args)
                self.assertEqual(result.returncode, 2)
                self.assertIn('combined', result.stderr)
                self.assertEqual(commands, [])

    def test_archive_check_uses_the_matching_pair(self):
        for version in (117, 118):
            pack = json.dumps({'contentRevision': 'shared'})
            with ZipFile(self.output/f'DKU-Web-{version}.zip', 'w') as web, \
                 ZipFile(self.output/f'DKU-Campus-{version}.jar', 'w') as jar:
                jar.writestr('BOOT-INF/classes/geometry/pond.json', pack)
                for path, data in [('native/pack/campus.json', pack), ('hub/index.html', str(version))]:
                    web.writestr(path, data)
                    jar.writestr('BOOT-INF/classes/static/'+path, data)

        def check(*args, **env):
            # Keep Java unavailable even if a future regression ignores --archives-only.
            return subprocess.run([sys.executable, '-B', str(ROOT/'tests/native/v87/combined91.py'),
                                   '--archives-only', *args], cwd=self.root, timeout=10,
                                  env=dict(self.env, PATH=str(self.root), **env), text=True, capture_output=True)

        for flags, version in [((), 118), (('--v118',), 118), (('--v117',), 117)]:
            with self.subTest(flags=flags):
                result = check(*flags)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertIn(f'DKU-Campus-{version}.jar', result.stdout)
        mismatch = check(DKU_TEST_JAR=str(self.output/'DKU-Campus-117.jar'))
        self.assertNotEqual(mismatch.returncode, 0)
        self.assertIn('hub/index.html', mismatch.stderr)

    def test_reuse_rejects_wrong_or_unmarked_build_before_writing(self):
        for version in (117, 118):
            for name in (f'DKU-Web-{version}.zip', f'DKU-Campus-{version}.jar'):
                with ZipFile(self.output/name, 'w') as previous:
                    previous.writestr('previous', name)
        (self.output/'DKU-Resources-91.html').write_bytes(b'previous guide')
        before = {p.name: p.read_bytes() for p in self.output.iterdir()}
        static = self.root/'build/native/static.json'
        for version, flags in [(118, ()), (117, ('--v117',))]:
            other = 117 if version == 118 else 118
            for marker in (other, None, str(version), float(version), True,
                           'unmarked', 'absent', 'duplicate', 'truncated'):
                with self.subTest(version=version, marker=marker):
                    spec = dict(files={'index.html': '0'*64}, revision='0'*64)
                    if marker == 'absent':
                        static.unlink(missing_ok=True)
                    elif marker == 'truncated':
                        static.write_text('{"webVersion":')
                    elif marker == 'duplicate':
                        static.write_text(f'{{"webVersion":{other},"webVersion":{version},'+json.dumps(spec)[1:])
                    else:
                        if marker != 'unmarked':
                            spec['webVersion'] = marker
                        static.write_text(json.dumps(spec))
                    result, commands = self.launch('combined', '--built', *flags, real=True)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn(f'build.py --v{version}', result.stderr)
                    self.assertIn('static.json', result.stderr)
                    if marker == 'unmarked':
                        self.assertIn('no webVersion field', result.stderr)
                    if marker == other:
                        self.assertIn(f'webVersion={other}', result.stderr)
                    self.assertEqual(commands, [f'python3 tools/native/package.py --v{version} --web-only'])
                    self.assertEqual(before, {p.name: p.read_bytes() for p in self.output.iterdir()})


if __name__ == '__main__':
    unittest.main(verbosity=2)
