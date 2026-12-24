"""Bake V87 Godot scenes from the matching Web and native inputs."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


def record(path):
    with path.open('rb') as src:
        return {'bytes': path.stat().st_size, 'sha256': hashlib.file_digest(src, 'sha256').hexdigest()}


def build(web, source, support, output, engine):
    version = subprocess.check_output([engine, '--version'], text=True).strip()
    if not version.startswith('4.8.'):
        raise RuntimeError('Godot 4.8 required. Got ' + version)
    if output.is_symlink() or (output.exists() and not (output/'pack/campus.json').is_file()):
        raise FileExistsError('Expected a generated app87 folder: ' + str(output))
    output.parent.mkdir(parents=True, exist_ok=True)
    public = web / 'native' / 'pack'
    data = json.loads((public / 'campus.json').read_bytes())
    if 'exterior87' not in data:
        raise ValueError('Missing V87 scene manifest')
    with tempfile.TemporaryDirectory(prefix='.dku87-', dir=output.parent) as build_dir:
        temp = Path(build_dir)
        app = temp / 'app'
        app.mkdir()
        files = {'fieldbook.gd', 'journal_data.gd', 'journal.tres'}
        for folder in ('godot/native', 'godot/native87'):
            files.update(p.name for p in Path(folder).iterdir() if p.is_file())
        for name in files:
            shutil.copyfile(source/name, app/name)
        pack = app / 'pack'
        pack.mkdir()
        iris = output.parent / 'iris84.bin'
        assets = data['assets']
        raw = ['people05.bin', 'cats05.bin', 'atelier29.bin', 'shore.bin', 'horizon36.bin', 'loop83.bin']
        for name, item in assets.items():
            if Path(name).name != name:
                raise ValueError('Invalid pack entry ' + name)
            src = iris if name == 'iris.bin' else public / name
            if record(src) != {k: item[k] for k in ('bytes', 'sha256')}:
                raise ValueError('Invalid Web input ' + name)
            if name in raw or name == 'iris.bin':
                continue
            # Reuse the project's local audio, art and collision data verbatim.
            dest = name if name.endswith('.stand') else name + '.bytes'
            shutil.copyfile(src, pack / dest)
        for src, dst in [('landmarks.bin', 'landmarks.bin.bytes'), ('npc-defaults.json', 'npc-defaults.json')]:
            shutil.copyfile(public / src, pack / dst)
        ui = web / 'native' / 'design'
        shutil.copyfile(ui / 'CampusUI.otf', pack / 'CampusUI.otf.bytes')
        shutil.copyfile(ui / 'OFL.txt', pack / 'OFL.txt')
        npc = web / 'native' / 'npc-director' / 'assets'
        for f in ('cast.json', 'gestures.json'):
            shutil.copyfile(npc / f, pack / ('npc-' + f))
        for actor in json.loads((npc / 'cast.json').read_bytes()):
            name = 'npc-' + actor['id'] + '.bytes'
            if Path(name).name != name:
                raise ValueError('Invalid NPC filename')
            shutil.copyfile(support / name, pack / name)
        for name in ('sites58.json', 'elevations58.bytes'):
            shutil.copyfile(support / name, pack / name)
        sites = json.loads((pack / 'sites58.json').read_bytes())
        if (sites['revision'] != data['contentRevision'] or
                sites['modelHash'] != record(pack / 'landmarks.bin.bytes')['sha256'] or
                sites['heightHash'] != record(pack / 'elevations58.bytes')['sha256']):
            raise ValueError('Run the matching base build to obtain the correct landmarks pack')
        data['sourceAssets86'] = {name: assets.pop(name) for name in raw}
        del assets['iris.bin']
        manifest = pack / 'campus.json'

        def write_manifest():
            manifest.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

        def bake(name, *args):
            cmd = [engine, '--headless', '--path', str(app), '--script', 'res://' + name + '.gd']
            if args:
                cmd.extend(['--', *map(str, args)])
            subprocess.run(cmd, check=True, env=dict(os.environ, XDG_DATA_HOME=str(temp / 'userdata')))

        write_manifest()
        bake('bake_campus86', web / 'assets' / 'dku-campus-geometry.glb')
        bake('bake_scenes86', public)
        bake('bake_meshes85', iris)
        stage = pack / 'iris85.bin.bytes'
        data['sourceAssets86']['iris85.bin'] = record(stage)
        write_manifest()
        bake('bake_iris86')
        bake('bake_court87')
        subprocess.run([sys.executable, str(app / 'sync86.py')], check=True)
        stage.unlink()
        bake('test_loop83')
        if output.exists():
            output.rename(temp/'previous')
        try:
            app.rename(output)
        except OSError:
            if (temp/'previous').exists():
                (temp/'previous').rename(output)
            raise
        print('Ready', output)


if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parents[2])
    root = Path('build/native').resolve()
    build(Path('dku-online').resolve(), root/'app', root/'app/pack', root/'app87',
          os.environ.get('GODOT', 'godot'))
