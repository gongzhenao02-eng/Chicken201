"""Check matching Web and combined releases, optionally including loopback HTTP routes."""
import argparse
import os
import base64
import hashlib
import json
from pathlib import Path
import re
import socket
import subprocess
import tempfile
import time
import urllib.request
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
version = parser.add_mutually_exclusive_group()
version.add_argument('--v117', dest='version', action='store_const', const=117)
version.add_argument('--v118', dest='version', action='store_const', const=118)
parser.set_defaults(version=118)
parser.add_argument('--archives-only', action='store_true', help='Compare the archives without starting Java')
args = parser.parse_args()
release = Path('build/native/release')
jar = Path(os.environ.get('DKU_TEST_JAR',release/f'DKU-Campus-{args.version}.jar')).resolve()
static = 'BOOT-INF/classes/static/'
with ZipFile(jar) as bundled, ZipFile(release/f'DKU-Web-{args.version}.zip') as web:
    pack = json.loads(web.read('native/pack/campus.json'))
    if pack['contentRevision'] != json.loads(bundled.read('BOOT-INF/classes/geometry/pond.json'))['contentRevision']:
        raise ValueError('Web and server campus revisions differ')
    for path in web.namelist():
        if path.startswith(('native/', 'assets/', 'vendor/', 'design/', 'forum/', 'hub/')):
            with web.open(path) as source, bundled.open(static + path) as target:
                if hashlib.file_digest(source, 'sha256').digest() != hashlib.file_digest(target, 'sha256').digest():
                    raise ValueError(f'Web and combined JAR differ at {path}')
if args.archives_only:
    print(f'PASS Web{args.version} archive assets and server revision in {jar.name}')
    raise SystemExit(0)

client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
with tempfile.TemporaryDirectory() as tmp:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    origin = f'http://127.0.0.1:{port}'
    app = subprocess.Popen(['java', '-jar', str(jar), '--server.address=127.0.0.1', f'--server.port={port}',
                            '--spring.datasource.url=jdbc:h2:mem:v91;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1'],
                           cwd=tmp, stdout=subprocess.DEVNULL)
    try:
        for _ in range(120):
            if app.poll() is not None:
                raise RuntimeError('Combined server exited before startup')
            try:
                with client.open(origin+'/api/me', timeout=2) as response:
                    assert not json.load(response).get('id')
                break
            except OSError:
                time.sleep(.5)
        else:
            raise TimeoutError('Server startup')
        routes = ['/native/community/app.js', '/native/community/boot.js', '/native/community/campusMesh.js',
                  '/native/community/facultySeed.js', '/native/community/g01.jpg', '/native/tablet/preferences.mjs',
                  '/hub/', '/native/resolution.mjs', '/native/npc-director/src/routines.mjs', '/native/npc-director/src/chat.mjs', '/native/gallery94.mjs', '/native/?ab=visit', '/native/main.mjs', '/native/ab/academic.glb', '/native/lab/',
                  '/native/lab/index.html', '/native/lab/workbench.mjs',
                  '/native/npc-director/editor.html', '/native/community.html', '/native/sw.js',
                  '/DKU-Resources-91.html', '/world.js', '/social-hub.js', '/forum/', '/forum/market.js',
                  '/walk.html?target=place:library', *('/'+page for page in pack['links'].values())]
        for route in routes:
            with client.open(origin+route, timeout=15) as response:
                expected = route.replace('/walk.html', '/native/index.html')
                assert response.status == 200 and response.url == origin+expected, (route, response.url)
                body = response.read()
                assert body, route
                if route.endswith(('.js', '.mjs')):
                    assert 'javascript' in response.headers.get_content_type(), route
                if response.headers.get_content_type() == 'text/html':
                    policy = response.headers['Content-Security-Policy'] or ''
                    if b'<base href=' in body:
                        assert "base-uri 'self'" in policy, route
                    for script in re.findall(r'<script[^>]*>(.*?)</script>', body.decode().replace('\r\n','\n'), re.S):
                        if script.strip():
                            digest = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
                            assert "'sha256-"+digest+"'" in policy, route
        print(f'PASS Web assets, server revision, fresh guest and {len(routes)} public routes including inline script hashes')
    finally:
        app.terminate()
        app.wait(timeout=30)
