"""Rebuild the Web V87 outdoor layers from the pristine shared V82 asset pack.

Run after tools/native/build.py prepares public/ and the Web landmark mesh.
All model compilation takes place under build/native, never over its inputs.
"""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

tools = Path(__file__).resolve().parent
root = tools.parents[1]
build = root/'build/native'
source = build/'public'
target = root/'dku-online/native/pack'


def run(directory, *options):
    subprocess.run([sys.executable, '-B', *options], cwd=directory, check=True)


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def compile_outdoors(stage):
    loop = stage/'loop84-source'
    exterior = stage/'exterior87'
    # The two generators have separate geometry helpers with the same name.
    # Isolate their imports and keep all relative intermediate files temporary.
    for folder in (loop, exterior):
        folder.mkdir()
        for script in (tools/folder.name).glob('*.py'):
            shutil.copyfile(script, folder/script.name)
    for name in ('flight.py','ab_court.py','entry_arcade.py','graduate.py','north_yard.py','sports_west.py'):
        shutil.copyfile(exterior/name,loop/name)
    if str(tools.parent/'cast') not in sys.path:
        sys.path.insert(0,str(tools.parent/'cast'))
    from exterior87.ab_court import profiles
    profiles(loop/'ab92.npz')
    shutil.copyfile(tools/'loop84-source/signs84.png', loop/'signs84.png')
    original = loop/'original'
    original.mkdir()
    pack = stage/'native/pack'
    pack.mkdir(parents=True)
    for name in ('campus.json', 'campus.stand'):
        shutil.copyfile(source/name, original/name)
    for name in ('site57.png', 'relief57.png', 'iris.bin'):
        shutil.copyfile(source/name, pack/name)
    shutil.copyfile(target/'landmarks.bin', pack/'landmarks.bin')
    run(loop, 'inputs83.py')
    run(loop, 'canopy84.py')
    run(loop, 'bake84.py')
    # Bake the moved doorway before calculating the streaming bounds. Keep
    # area coordinates, links and interactive scene ids in one registration.
    from exterior87.flight import entrance, walking_surface
    file=pack/'campus.json'
    rules=json.loads(file.read_bytes())
    entrance(rules)
    from exterior87 import entry_arcade
    entry_arcade.register(rules)
    from exterior87 import graduate
    graduate.register(rules)
    from exterior87 import sports_west
    sports_west.register(rules)
    from exterior87.ab_court import register
    register(rules)
    walking_surface(rules)
    file.write_text(json.dumps(rules,separators=(',',':'),ensure_ascii=False),encoding='utf-8')
    # Partition before the supplementary greenery (instances only).
    run(stage, tools/'regions86.py', 'split', pack)
    run(exterior, 'build.py')
    return pack


def recover_v88(path):
    # Inclusive [row, start, end] runs from the final V88-to-V89 mask
    # difference. Both clients use this existing relocation table and
    # move only saves that are still blocked when they are loaded.
    data = json.loads(path.read_bytes())
    closed = json.loads((tools/'closed89.json').read_bytes())
    table = data['siteRecovery77']
    table.extend(run for run in closed if run not in table)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


def upgrade(compress=True):
    if not (source/'campus.json').is_file() or not (target/'landmarks.bin').is_file():
        raise SystemExit('Build the shared campus and Web landmarks before running upgrade87.py.')
    with tempfile.TemporaryDirectory(prefix='v87-', dir=build) as tmp:
        stage = Path(tmp)
        pack = compile_outdoors(stage)
        recover_v88(pack/'campus.json')
        campus = json.loads((pack/'campus.json').read_bytes())
        regions = json.loads((pack/'iris86.json').read_bytes())
        if regions['sha256'] != campus['assets']['iris.bin']['sha256']:
            raise ValueError('Campus model and streaming manifest disagree')
        pages = [entry['file'] for entry in regions['chunks']]
        for name, record in ([(k, campus['assets'][k]) for k in ('loop83.bin','campus.stand')] +
                             [(c['file'], c) for c in regions['chunks']]):
            if (pack/name).stat().st_size != record['bytes'] or digest(pack/name) != record['sha256']:
                raise ValueError('Generated asset check failed: '+name)
        if compress:
            from transport88 import encode
            encode(pack)
            regions = json.loads((pack/'iris86.json').read_bytes())
            pages = [entry['file'] for entry in regions['chunks']]
        for name in [*pages, 'iris86.json', 'loop83.bin', 'campus.stand', 'campus.json']:
            (pack/name).replace(target/name)
        for path in target.glob('iris86-??*.bin'):
            if path.name not in pages:
                path.unlink()
        # Retain the exact monolithic source for the native Godot baker.
        (pack/'iris.bin').replace(build/'iris84.bin')
        (target/'iris.bin').unlink(missing_ok=True)
        (stage/'loop84-source/signs84.png').replace(build/'signs84.png')
        for name in ('loop84-source/stats84.json', 'exterior87/metrics.json'):
            (stage/name).replace(build/Path(name).name)
        print('Web V105' if '--v105' in sys.argv else 'Web V104' if '--v104' in sys.argv else 'Web V93' if '--v93' in sys.argv else 'Web V92' if '--v92' in sys.argv else 'Web V91', len(pages), 'regions', campus['exterior87']['triangles'], 'outdoor triangles')


if __name__ == '__main__':
    upgrade()
