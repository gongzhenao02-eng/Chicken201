"""Make clean candidate distributions, separately from the working defaults."""
from pathlib import Path
import json,shutil,os,subprocess,sys
from release_archive import atomic_zip
from offline_manifest import offline_members, read_manifest, requested_web_version, verify_offline
os.chdir(Path(__file__).resolve().parents[2])
r=Path('build/native')
web=Path('dku-online')
release=r/'release'
requested=requested_web_version(sys.argv[1:])
manifest_path=r/'static.json'
rebuild='Run python3 tools/native/build.py'+(f' --v{requested}' if requested else '')
try:
    offline=read_manifest(manifest_path)
except (FileNotFoundError,ValueError) as error:
    if requested not in (117,118):
        raise
    raise SystemExit(f'Cannot read {manifest_path} ({error}). {rebuild}') from error
# Check before generating the catalog, guide or release files. Earlier
# releases may predate webVersion, but combined builds require an exact match.
actual=offline.get('webVersion')
if requested in (117,118) or 'webVersion' in offline:
    if type(actual) is not int or actual != (requested or 26):
        found=f'webVersion={actual!r}' if 'webVersion' in offline else 'no webVersion field'
        raise SystemExit(f'{manifest_path} has {found}, expected Web{requested or 26}. {rebuild}')
release.mkdir(exist_ok=True)
files=offline['files']
expected=dict(offline)
def validate_web(z):
    if read_manifest(manifest_path) != offline:
        raise ValueError('Offline manifest changed during packaging')
    verify_offline(z,expected,legacy=requested is None)
def archive(name,entries,*,validate=None):
    with atomic_zip(release/name,compresslevel=4,validate=validate) as z:
        for file,path in sorted(entries.items()):
            if file.is_absolute() or '..' in file.parts:
                raise ValueError(f'Invalid archive entry: {file}')
            if not path.is_file():
                raise FileNotFoundError(path)
            if path.is_symlink() or path.suffix in ('.jar','.java','.class'):
                raise ValueError(f'Invalid release input: {path}')
            if path.suffix in ('.js','.mjs','.html','.gd'):
                text=path.read_text()
                if any(v in text for v in ('FrameHost','application/x-dku-frame','/frame?','fetch(\'./frame\'')):
                    raise ValueError(f'Unexpected frame host in {file}')
            z.write(path,str(file))
webpaths={}
if Path('.git').exists():
    resources=map(Path,subprocess.check_output(['git','ls-files','dku-online'],text=True).splitlines())
else:
    # Offline source archives have no Git index. Never sweep the unpacked
    # directory, which could also contain the user's local configuration.
    names=Path('tools/native/web-statics.txt').read_text(encoding='utf-8').splitlines()
    resources=(web/name for name in names)
for path in resources:
    key=path.relative_to(web)
    if key.as_posix()=='assets/dku-campus.glb':continue
    if (len(key.parts)==1 or key.parts[0] in ('assets','design','forum','vendor')) and path.suffix.lower() in ('.js','.html','.css','.jpg','.png','.svg','.webp','.glb','.json','.txt','.woff2') and path.name not in ('walk.html','walk.js'):
        webpaths[key]=path
if requested and requested >= 118:
    # IPAD-01/02/03. Keep the small bookmark pages and social-hub.js
    # router. Pre-tablet shells are still inputs to older desktop builds.
    for name in ( 'campus-space.css campus-space.js space-directory.js space-bodies.css '
                  'channels.js channels.css workspace.css ocean.css reef.css current.css tides.css sky.css '
                  'social-hub.css social-posts.js social-live.css social-live.js lobby.js lobby.css' ).split():
        webpaths.pop(Path(name), None)
if requested and requested>=91:
    from services92 import FILES, catalog
    catalog()
    for name in FILES:
        webpaths[Path('hub') / name] = web / 'hub' / name
if Path('viewer.js') in webpaths:
    # The auxiliary standalone viewer in the release shares the native model.
    viewer=r/'viewer.js'
    original=webpaths[Path('viewer.js')].read_bytes()
    viewer.write_bytes(original.replace(b'./assets/dku-campus.glb',b'./assets/dku-campus-geometry.glb'))
    webpaths[Path('viewer.js')]=viewer
for key in [*offline_members(files),'native/sw.js']:
    path=Path(key)
    if (web/path).resolve() != web.resolve()/path:
        raise ValueError(f'Redirected offline asset: {key}')
    webpaths[path]=web/path
redirect=r/'walk.html'
redirect.write_text('<!doctype html><meta charset=utf-8><title>DKU Online</title><a href="./native/">DKU Online</a><script>location.replace("./native/"+location.search+location.hash)</script>')
webpaths[Path('walk.html')]=redirect
if requested and requested>=116:
    from desk116 import desk_worker
    expected['hub_revision']=desk_worker(webpaths,r)
manifest=r/'campus-files.json'
manifest.write_text(json.dumps(sorted(p.as_posix() for p in webpaths)))
webpaths[Path('campus-files.json')]=manifest
for launcher in ('Start-DKU.cjs','Start-DKU.txt','Open-Campus.cjs','启动DKU校园.cmd'):
    webpaths[Path(launcher)]=Path('tools/native')/launcher
if requested:
    if 'pack/iris86.json' not in files or 'pack/loop83.bin' not in files:
        raise SystemExit(f'Run python3 tools/native/build.py --v{requested} before packaging')
    from service_cards91 import export_guide
    guide=release/'DKU-Resources-91.html'
    export_guide(web/'native/pack/campus.json',guide)
    webpaths[Path(guide.name)]=guide
    notes=Path('tools/native/release87')
    version=max(91,requested)
    play=f'PLAY{version}.md'
    webpaths[Path(play)]=notes/play
    if version==118:
        webpaths[Path('PLAY117.md')]=notes/'PLAY117.md'
    if version>=104:
        webpaths[Path('npc_server.py')]=Path('tools/native/npc_server.py')
    for guide_dir in ('performance85','performance86'):
        key=Path(guide_dir)/'README.md'
        webpaths[key]=notes/key
    archive(f'DKU-Web-{version}.zip',webpaths,validate=validate_web)
    if '--web-only' not in sys.argv:
        app=r/'app87'
        data=json.loads((app/'pack/campus.json').read_bytes())
        current=json.loads((web/'native/pack/campus.json').read_bytes())
        if data['exterior87'] != current['exterior87'] or data['sourceAssets86']['loop83.bin'] != current['assets']['loop83.bin']:
            raise ValueError('Rebuild the Godot project with native87.py')
        paths={q.name for d in ('godot/native','godot/native87') for q in Path(d).iterdir() if q.is_file()}
        paths.update(['fieldbook.gd','journal_data.gd','journal.tres'])
        entries={Path(name):app/name for name in paths}
        entries.update({p.relative_to(app):p for p in (app/'pack').rglob('*') if p.is_file() and p.suffix in ('.bytes','.scn','.json','.res','.txt','.stand')})
        for guide in ('PLAY91.md','EXTERIOR87.md','PERFORMANCE86.md'):
            entries[Path(guide)]=notes/guide
        # Orientation is a Web-only release. Keep the Godot package on its original version.
        native_version=117 if version==118 else version
        archive(f'DKU-Godot-V{native_version}.zip' if version>=104 else 'DKU-Godot-91-project.zip',entries)
    print(f'Web V{version} packages in',release)
    raise SystemExit(0)
archive('DKU-Web-26.zip',webpaths,validate=validate_web)
app=r/'app'
clean=r/'desktop'
clean.mkdir(exist_ok=True)
paths={}
for p in [*Path('godot/native').iterdir(),Path('godot/fieldbook.gd'),Path('godot/journal_data.gd'),Path('godot/journal.tres'),app/'diagnostics94.gd',app/'campus.bin']:
    if p.suffix in ('.tscn','.gd','.tres','.cfg','.godot','.bin','.gdshader','.gdshaderinc'):
        paths[Path(p.name)]=app/p.name
for key in [*json.loads((app/'pack/campus.json').read_text())['assets'],'campus.json']:
    dest=key+'.bytes' if key.endswith(('.png','.wav','.bin')) else key
    paths[Path('pack')/dest]=app/'pack'/key
for name in ['npc-defaults.json','npc-cast.json','npc-gestures.json',*['npc-'+n['id']+'.bytes' for n in json.loads((app/'pack/npc-cast.json').read_text())]]:
    paths[Path('pack')/name]=app/'pack'/name
for name in ('CampusUI.otf.bytes','OFL.txt','landmarks.bin.bytes','sites58.json','elevations58.bytes'):
    paths[Path('pack')/name]=app/'pack'/name
for k,p in paths.items():
    (clean/k).parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(p,clean/k)
archive('DKU-Godot-26-project.zip',{k:clean/k for k in paths})
print('Clean candidate archives:',len(webpaths),'web files,',len(paths),'desktop project files')
