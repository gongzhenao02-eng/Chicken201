"""Additional source-based release checks for the local Web118 playtest.

Keep resources1228.json and the A-D release comparisons immutable. Only the
new stage opts into this inventory and must reproduce all of its bakes.
"""
from pathlib import Path
import json
from tempfile import TemporaryDirectory
import shutil
import subprocess
import sys

MODULES = """
atlas119 atrium111 atriums102 wings102 campus119 community119 court118 field111 gallery94
gsc119 hallways107 ib119 lib119
mobility120 people120 playbook111 student-peers student-ik floor111
courts122 camera122 stairs122 spiral122 windows122 foley122
""".split()
TYPES = ['deck', 'passage', 'site', 'travel']
WHEELS = ('pond-board122.wav', 'pond-scooter122.wav', 'pond-bike122.wav')
NEW = {'foley-data122.mjs', 'pack/camera122.bin', 'pack/footing122.bin',
       *('pack/'+n for n in WHEELS), *(n+'.mjs' for n in MODULES if n.endswith('122'))}


def additions(web):
    root = 'npc-director/assets/'
    actors = json.loads((web/root/'cast.json').read_bytes())
    paths = {root+'previews122/'+Path(a['filename']).name for a in actors if a.get('skinned')}
    assert len(paths) == 43
    return NEW | paths


def verify(root, web, files):
    native = root/'tools/native'
    sys.path.insert(0, str(native))
    from foley122 import bake as sounds
    from crowd122 import bake as people
    from exterior87.camera122 import bake as camera
    pack = web/'pack'
    build = root/'build/native'
    source = root/'dku-online/src/native87'
    covered = set()
    with TemporaryDirectory(prefix='playtest122-', dir=build) as tmp:
        stage = Path(tmp)
        out = stage/'pack'
        out.mkdir()
        for n in ('campus.json', 'campus.stand', 'landmarks.bin', 'shore.bin', 'loop83.bin', 'site57.png'):
            shutil.copyfile(pack/n, out/n)
        shared = json.loads((out/'campus.json').read_bytes())
        for n in ('site', 'courts122', 'outdoor107'):
            shutil.copyfile(web/(n+'.mjs'), stage/(n+'.mjs'))
        subprocess.run(['node', str(native/'landmarks/bake107.cjs'), str(stage)], check=True, cwd=root)
        people(build/'npc-decoded', stage/'npc-director/assets')
        camera(out, web.parent/'assets/dku-campus-geometry.glb', shared, build/'iris84.bin')
        sounds(out, shared)
        assert shared == json.loads((pack/'campus.json').read_bytes())
        # Copied modules are checked against the source tree by resources1228.
        # Only the cue sheet, mesh previews and packs come from these bakes.
        copied = {name+'.mjs' for name in MODULES}
        baked = additions(web) - copied
        baked.update({'outdoor107.mjs', *('pack/pond-'+k+'.wav' for k in ['stone','wood','turf','hall'])})
        for key in sorted(baked):
            assert key in files and (stage/key).read_bytes() == (web/key).read_bytes(), 'Stale bake '+key
            covered.add(key)
        names = [source/file for file in ('style.css','hud90.css','resource-hub91.css','relay105.css')]
        names.append(web/'npc-director/dialogue.css')
        css = '\n'.join(path.read_text(encoding='utf-8') for path in names)
        assert (web/'style.css').read_text(encoding='utf-8') == css
        covered.add('style.css')
    return covered
