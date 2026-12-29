"""Stage the submitted rig and motion pack in the Web and Godot import layout."""
from pathlib import Path
from hashlib import sha256
import json
import shutil

PACK = Path('asset-packs/43 character and animation pack')
ORIGINAL = Path('dku-online/src/native/npc-director/assets')


def stage(destination, *, standalone=False):
    hashes = {}
    for line in (PACK/'SHA256SUMS.txt').read_text(encoding='utf-8').splitlines():
        digest, filename = line.split('  ',1)
        hashes[filename] = digest

    def checked(name):
        if Path(name).is_absolute() or '..' in Path(name).parts:
            raise ValueError('Invalid pack path: '+name)
        if name.startswith('models/'):
            path = ORIGINAL/name
        elif name.startswith('animations/'):
            path = ORIGINAL/Path(name).name
        else:
            path = PACK/name
        if sha256(path.read_bytes()).hexdigest() != hashes[name]:
            raise ValueError('Unexpected NPC character pack file: '+name)
        return path

    if standalone:
        destination.mkdir(parents=True, exist_ok=False)
        for name in hashes:
            src = checked(name)
            (destination/name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, destination/name)
        shutil.copyfile(PACK/'SHA256SUMS.txt', destination/'SHA256SUMS.txt')
        return

    rigs = json.loads(checked('cast.json').read_bytes())
    if len(rigs)!=43 or len({c['id'] for c in rigs})!=43:
        raise ValueError('Expected 43 distinct animated characters')
    (destination/'models').mkdir(parents=True,exist_ok=True)
    for row in rigs:
        name = row['file']
        if not row['skinned'] or name != 'models/'+row['id']+'.glb' or Path(name).parent!=Path('models'):
            raise ValueError('Invalid NPC rig entry')
        shutil.copyfile(checked(name),destination/name)
    for name in ('campus-motion.glb','gestures.json'):
        shutil.copyfile(checked('animations/'+name),destination/name)

    # Preserve the old roster order and the optional, unrigged mascots
    # so existing editor files still resolve. The pack manifest defines the human roster.
    by_id = {row['id']:row for row in rigs}
    roster = json.loads((ORIGINAL/'cast.json').read_bytes())
    if {row['id'] for row in roster if row['skinned']} != set(by_id):
        raise ValueError('NPC runtime roster and rig pack disagree')
    # A saved V117 editor document can still refer to this standalone
    # mascot. Preserve it even on a clean build with no prior assets.
    extra='models/deepseek-chibi-whale.glb'
    shutil.copyfile(ORIGINAL/extra,destination/extra)
    for row in roster:
        if not row['skinned']:
            shutil.copyfile(ORIGINAL/row['file'],destination/row['file'])
    (destination/'cast.json').write_bytes(json.dumps([by_id.get(row['id'],row) for row in roster],
                                                    ensure_ascii=False,indent=2).encode('utf-8'))


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description='Export the NPC pack from the repository root.')
    parser.add_argument('destination', type=Path)
    stage(parser.parse_args().destination, standalone=True)
