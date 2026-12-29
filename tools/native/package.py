"""Make clean candidate distributions, separately from the working defaults."""
from pathlib import Path
import json,zipfile,shutil,os,subprocess,sys
os.chdir(Path(__file__).resolve().parents[2])
r=Path('build/native')
web=Path('dku-online')
release=r/'release'
release.mkdir(exist_ok=True)
files=json.loads((r/'static.json').read_text())['files']
def archive(name,entries):
    with zipfile.ZipFile(release/name,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for file,path in sorted(entries.items()):
            assert not file.is_absolute() and '..' not in file.parts
            assert path.is_file() and not path.is_symlink(),path
            assert path.suffix not in ('.jar','.java','.class')
            if path.suffix in ('.js','.mjs','.html','.gd'):
                text=path.read_text()
                assert not any(v in text for v in ('FrameHost','application/x-dku-frame','/frame?','fetch(\'./frame\'')),file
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
requested=next((v for v in (*range(118,104,-1),104,93,92,91,90,89,88,87) if f'--v{v}' in sys.argv),None)
if requested is None:
    # Web26 has the standalone community but not the Web118 tablet shell.
    # Keep its bookmark router on the packaged community entry.
    key=Path('social-hub.js')
    router=r/'social-hub.js'
    router.write_text("document.currentScript.dataset.legacyNative='true';\n"+webpaths[key].read_text(encoding='utf-8'),encoding='utf-8')
    webpaths[key]=router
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
for key in [*files,'sw.js']:
    path=(web/'native'/key).resolve().relative_to(web.resolve())
    webpaths[path]=web/path
redirect=r/'walk.html'
redirect.write_text('<!doctype html><meta charset=utf-8><title>DKU Online</title><a href="./native/">DKU Online</a><script>location.replace("./native/"+location.search+location.hash)</script>')
webpaths[Path('walk.html')]=redirect
if requested and requested>=116:
    from desk116 import desk_worker
    desk_worker(webpaths,r)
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
    archive(f'DKU-Web-{version}.zip',webpaths)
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
archive('DKU-Web-26.zip',webpaths)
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
