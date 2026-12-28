"""Rebuild from source against the dependency layers of an existing Maven boot jar."""
from pathlib import Path
import gzip,hashlib,json,os,subprocess,sys,zipfile,tempfile
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'tools/native'))
from release_archive import atomic_zip
from offline_manifest import verify_bundle, verify_offline, web_names
root=Path(os.environ.get('JOURNAL_OUTPUT','build/letters'))
root.mkdir(parents=True,exist_ok=True)
target=root/os.environ.get('JOURNAL_NAME','DKU-Journal-04.jar')
offline=None
def validate_bundle(bundle):
    if offline is not None:
        verify_bundle(bundle,offline,indexed)
with tempfile.TemporaryDirectory() as tmp,zipfile.ZipFile('server/target/dku-campus-1.0.0.jar') as base:
    if 'META-INF/MANIFEST.MF' not in base.namelist() or b'Main-Class:' not in base.read('META-INF/MANIFEST.MF'):
        raise zipfile.BadZipFile('Missing launch manifest in the base JAR')
    cp=[]
    for name in base.namelist():
        if name.startswith('BOOT-INF/lib/') and name.endswith('.jar'):
            cp.append(base.extract(name,tmp))
    out=Path(tmp)/'classes'
    out.mkdir()
    subprocess.run(['java','-m','jdk.compiler/com.sun.tools.javac.Main','-proc:none','-parameters','-encoding','UTF-8','-d',out,'-cp',os.pathsep.join(cp),*sorted(Path('server/src/main/java').rglob('*.java'))],check=True)
    with atomic_zip(target,validate=validate_bundle) as z:
        z.writestr("BOOT-INF/classes/",b"")
        for directory in ("db","db/migration","geometry","static","META-INF","campus","static/journal","static/journal/language","static/journal/design"):
            z.writestr("BOOT-INF/classes/"+directory+"/",b"")
        for f in base.infolist():
            if not f.filename.startswith('BOOT-INF/classes/'):
                z.writestr(f,base.read(f))
        tablet=False
        if os.environ.get('INCLUDE_GAME'):
            public = {
                'walk.html', 'rooms.html', 'channels.js', 'channels.css', 'workspace.css',
                'ocean.css', 'reef.css', 'current.css', 'tides.css', 'sky.css', 'campus-space.html',
                'campus-space.css', 'campus-space.js', 'space-directory.js', 'space-bodies.css',
                'social.html', 'social-hub.css', 'social-hub.js', 'social-posts.js', 'social-live.css',
                'social-live.js', 'profile.html', 'lobby.css', 'lobby.js', 'world.html', 'world.css', 'world.js',
                'campus.css', 'gestures.js', 'forum/index.html', 'forum/styles.css', 'forum/market.js',
                'forum/assets/hero.jpg', 'DKU-Resources-91.html',
            }
            # Reserve sidecars for public, compressible resources. Never index
            # dynamic endpoints, student uploads or the private server classpath.
            mime = {'js':'text/javascript', 'mjs':'text/javascript', 'css':'text/css',
                    'bin':'application/octet-stream', 'glb':'model/gltf-binary',
                    'html':'text/html', 'json':'application/json', 'svg':'image/svg+xml',
                    'wasm':'application/wasm'}
            indexed, blobs = [], set()
            with zipfile.ZipFile(os.environ['INCLUDE_GAME']) as game:
                # A failed older packager could leave a valid but partial ZIP.
                # Older releases may predate the launcher's inventory.
                names=web_names(game)
                required={'native/index.html'}
                if 'campus-files.json' in names:
                    required.update(json.loads(game.read('campus-files.json')))
                if not required <= names:
                    raise zipfile.BadZipFile(f'Missing Web release entries: {sorted(required - names)}')
                if 'native/sw.js' in names:
                    offline=verify_offline(game)
                tablet='native/tablet/entry.mjs' in names
                for name in game.namelist():
                    if (name.startswith(('native/','assets/','vendor/','design/','hub/')) or name in public) and '..' not in name.split('/'):
                        data = game.read(name)
                        z.writestr('BOOT-INF/classes/static/'+name, data)
                        if not data or not name.startswith(('native/','assets/','vendor/','design/','hub/','forum/')):
                            continue
                        if any(c in name for c in '\t\n\r') or Path('server/src/main/resources/static', name).exists():
                            continue
                        kind = mime.get(name.split('.')[-1])
                        digest = hashlib.sha256(data).hexdigest()
                        packed, size = '-', 0
                        if kind and len(data) >= 800 and not name.endswith('.gz.bin'):
                            compressed = gzip.compress(data, compresslevel=6, mtime=0)
                            if len(compressed) < len(data)*0.85:
                                packed = hashlib.sha256(compressed).hexdigest()
                                size = len(compressed)
                                if packed not in blobs:
                                    z.writestr('BOOT-INF/classes/web115/'+packed+'.gz', compressed, zipfile.ZIP_STORED)
                                    blobs.add(packed)
                        indexed.append(f"{name}\t{digest}\t{packed}\t{size}\t{kind or 'binary'}\n")
            z.writestr('BOOT-INF/classes/web115/assets.tsv', ''.join(indexed))
            print('Indexed', len(indexed), 'public files with', len(blobs), 'distinct gzip streams')
        for folder in (out,Path('server/src/main/resources')):
            for f in folder.rglob('*'):
                if not f.is_file():continue
                key=f.relative_to(folder).as_posix()
                if tablet and key=='static/index.html':
                    page=f.read_text(encoding='utf-8').replace('<head>','<head><script type="module" src="/native/tablet/entry.mjs"></script>')
                    z.writestr('BOOT-INF/classes/'+key,page)
                else:
                    z.write(f,'BOOT-INF/classes/'+key)
        for f in Path('images').rglob('*'):
            if f.is_file() and (f.parent==Path('images') and f.suffix=='.png' or f.parent==Path('images/player-selection') and (f.suffix=='.png' or f.name=='south-gate.jpg')):
                z.write(f,'BOOT-INF/classes/static/journal/img/'+f.relative_to('images').as_posix())
        for f in Path('shared/cast/portraits').iterdir():
            z.write(f,'BOOT-INF/classes/static/journal/img/cast/'+f.name)
        for f in Path('dku-online/design').iterdir():
            if f.stem in ('finder','words','static-labels','language','watercourt','book','leaf','letters','postmark'):
                z.write(f,'BOOT-INF/classes/static/journal/language/'+f.name)
print('Rebuilt',target)
