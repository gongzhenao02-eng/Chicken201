"""Bake V87 Godot scenes from the matching Web and native inputs."""
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zlib


def record(path):
    with path.open('rb') as src:
        return {'bytes': path.stat().st_size, 'sha256': hashlib.file_digest(src, 'sha256').hexdigest()}


def night_field(campus):
    """Bake the Web nightField93 RG8 light/shadow grid once, outside gameplay."""
    width, height = 1024, 768
    field = bytearray(width * height * 2)

    def stamp(x, z, rx, rz, channel, gain):
        x, z = x * 1.25 + width / 2 - .5, z * 1.25 + height / 2 - .5
        rx, rz = rx * 1.25, rz * 1.25
        if min(rx, rz) <= 0:
            return
        for row in range(max(0, math.ceil(z - rz)), min(height, math.floor(z + rz) + 1)):
            dy = (row - z) / rz
            for col in range(max(0, math.ceil(x - rx)), min(width, math.floor(x + rx) + 1)):
                dx = (col - x) / rx
                fade = max(0., 1. - dx * dx - dy * dy)
                i = 2 * (row * width + col) + channel
                field[i] = max(field[i], int(gain * fade * fade + .5))

    for key, points in campus.items():
        if key.startswith('canopy'):
            for x, _, z, b, *_ in points:
                stamp(x - 1.85 * b, z + 3.98 * b, 2.93 * b, 4.41 * b, 1, 214)
                stamp(x, z, 1.41 * b, 1.52 * b, 1, 249)
        elif key in ('fw69TrackLamp', 'fw69CollegeLamp', 'fwWhiteLamp', 'fw42Light', 'lantern'):
            for x, _, z, b, *_ in points:
                size = (4.9 if key == 'lantern' else 7.1) * b
                stamp(x, z, size, size, 0, 223)
    return zlib.compress(field)


def gallery94(pack, assets, strict=True):
    gallery = Path('shared/gallery94')
    windows = Path('godot/native87/windows')
    target = pack / 'gallery94'
    target.mkdir(exist_ok=True)
    catalog = json.loads((gallery / 'catalog.json').read_bytes())
    ids = [side + f'{i:02}' for i in range(1, 10) for side in 'LR'] + ['END']
    if [art['id'] for art in catalog] != ids:
        raise ValueError('Unexpected gallery sequence')
    entries = [gallery / 'catalog.json']
    for row in catalog:
        for field in ('small', 'file'):
            name = row[field]
            if Path(name).name != name or not name.endswith('.webp'):
                raise ValueError('Invalid gallery filename')
            src = gallery / name
            if src.is_file() or strict or row['id'] == 'END':
                entries.append(src)
    for period in ('neutral', 'gold', 'night', 'starry'):
        entries.append(windows / (period + '.webp'))
    for i in range(3):
        entries.append(windows / f'card{i}.png')
    for src in entries:
        name = src.name
        shutil.copyfile(src, target / (name + '.bytes' if name.endswith(('.webp', '.png')) else name))
        assets['gallery94/' + name] = record(src)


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
        gallery94(pack, assets)
        relay = Path('shared/gallery94/relay105.json')
        shutil.copyfile(relay, pack / relay.name)
        assets[relay.name] = record(relay)
        # The panorama is an on-demand Web asset, outside the ordinary pack.
        # Keep identical image bytes in the native export and its checksum list.
        sky = web / 'src' / 'native87' / 'starry93.webp'
        shutil.copyfile(sky, pack / (sky.name + '.bytes'))
        assets[sky.name] = record(sky)
        lighting = pack / 'night93.bin.bytes'
        lighting.write_bytes(night_field(data['iris']['campus']))
        assets['night93.bin'] = record(lighting)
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
        bake('bake_speed94')
        for path in [pack/'starry94.res', *pack.glob('npc-*.scn')]:
            assets[path.name] = record(path)
        write_manifest()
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
