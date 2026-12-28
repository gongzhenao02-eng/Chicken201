"""Pin only public, static service assets. The worker never caches API responses."""
from pathlib import Path
import hashlib,json


# Shared by the generator and release verification. All other desk URLs
# must stay inside this registration's /hub/ directory.
SHARED_ASSETS = frozenset({
    'design/bridge112.js', 'design/bridge112.css', 'design/pavilion.svg',
    'native/pack/atlas.png', 'assets/avenue-desktop.jpg', 'assets/campus-wide.jpg',
    *(f'assets/stop-{name}.jpg' for name in ('library', 'sports', 'water', 'community')),
    *(f'native/gallery/{n:02d}.webp' for n in range(1, 21)),
    *(f'native/gallery/court{n}.webp' for n in range(4)),
})


def desk_worker(webpaths, build):
    here=Path(__file__).parent
    missing=SHARED_ASSETS-{k.as_posix() for k in webpaths}
    if missing:
        raise RuntimeError('Incomplete desk artwork '+repr(missing))
    # A document outside /hub/ is outside this registration's scope. Reuse
    # the map-only quiz and its gallery without registering a site-wide worker.
    from portable87.light114 import patch
    quiz=build/'desk-quiz'
    quiz.mkdir(exist_ok=True)
    for suffix in ('js','css','html'):
        name='finder113.'+suffix
        data=patch('native/'+name,webpaths[Path('native')/name].read_bytes())
        if suffix=='js':
            data=data.replace(b"'gallery/",b"'../native/gallery/")
        (quiz/name).write_bytes(data)
        webpaths[Path('hub')/name]=quiz/name
    manifest={}
    for file,source in sorted(webpaths.items()):
        path=file.as_posix()
        if file.parts[0]=='hub':
            name=path[4:]
        elif path in SHARED_ASSETS:
            name='../'+path
        else:
            continue
        data=source.read_bytes()
        manifest[name]=[hashlib.sha256(data).hexdigest(),len(data)]
    worker=(here/'hubworker116.js').read_bytes()
    data=json.dumps(manifest,separators=(',',':')).encode()
    revision=hashlib.sha256(data+worker).hexdigest()
    output=build/'worker116.js'
    output.write_bytes(f'const revision="{revision}",files='.encode()+data+b';\n'+worker)
    webpaths[Path('hub/worker116.js')]=output
    print('Offline desk',len(manifest),'files',sum(v[1] for v in manifest.values()),'bytes')
    return revision
