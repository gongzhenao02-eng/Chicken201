"""Assemble web-only movement sounds after the legacy/shared sound bank.

The four historical URLs remain valid. Only the browser pack is replaced.
Altering the shared hashes would lock out existing room clients and saves.
"""
import json
from pathlib import Path
import hashlib
import wave
import numpy as np
from PIL import Image

ROOT = Path('dku-online/assets/foley122')
SURFACES = ('stone', 'turf', 'wood', 'hall')
VEHICLES = {
    'board122': ('roll-board', 'glide-board', 'push-board', 'joint', 'land-board'),
    'scooter122': ('roll-scooter', 'push-scooter', 'brake-scooter'),
    'bike122': ('tyre-bike', 'chain-bike', 'coast-bike', 'brake-bike')
}
RATE = 24000
MASK = 'footing122.bin'


def footing(pack):
    """Row runs of the same lawn channel as the shader, plus wooden paths."""
    from creek45 import local, path, PATHS
    from waterfront45 import DECKS, TONGUES

    mat = (np.asarray(Image.open(pack/'site57.png'))[:, :, 0] > 127).astype('u1')
    assert mat.shape == (1536, 2048)
    z, x = np.ogrid[:1536, :2048]
    x = (x+.5-1024)/2.5
    z = (z+.5-768)/2.5
    # Real west bank raised timber, not any walkway near a water POI.
    ix = np.ix_((z[:, 0] > 44) & (z[:, 0] < 156), (x[0] > -354) & (x[0] < -300))
    u, v = local(np.broadcast_to(x, mat.shape)[ix], np.broadcast_to(z, mat.shape)[ix])
    wood = (u > -9.91) & (u < 14.16) & (abs(v) <= 1.126)
    wood |= (v > 5.12) & (v < 9.02) & (u > 2.42) & (u < path(v, 1))
    for side, begin, end in PATHS:
        wood |= (v >= begin-.11) & (v <= end+.11) & (np.abs(u-path(v, side)) < 1.1)
    mat[ix] = np.where(wood, 2, mat[ix])
    for a, b, c, d in [*DECKS, *((a, b, -88.42, -81.26) for a, b in TONGUES)]:
        mat[(x >= a) & (x <= b) & (z >= c) & (z <= d)] = 2
    # A word is start column * 4 + class. A row always starts with column 0.
    rows, cols = np.nonzero(np.diff(mat, axis=1, prepend=9))
    offsets = np.searchsorted(rows, np.arange(1537)).astype('<u4')
    runs = (4*cols+mat[rows, cols]).astype('<u2')
    (pack/MASK).write_bytes(offsets.tobytes()+runs.tobytes())


def bake(pack, rules):
    added = []
    cues = {}
    paths = set()
    for group, actions in {**{k: (k,) for k in SURFACES}, **VEHICLES}.items():
        out = pack/('pond-'+group+'.wav')
        if group in VEHICLES:
            added.append(out.name)
        with wave.open(str(out), 'wb') as audio:
            audio.setparams((1, 2, RATE, 0, 'NONE', ''))
            for action in actions:
                takes = sorted(ROOT.glob(action+'*.wav'))
                assert len(takes) == 6 if group in SURFACES else len(takes) >= 1, action
                cues[action] = [group]
                for take in takes:
                    assert take not in paths, take
                    paths.add(take)
                    with wave.open(str(take), 'rb') as src:
                        assert (src.getnchannels(), src.getsampwidth(), src.getframerate()) == (1, 2, RATE)
                        n = src.getnframes()
                        cues[action].append([audio.tell()/RATE, n/RATE])
                        audio.writeframes(src.readframes(n))
                        # Buffer guard for browser resampling and stop ramps.
                        audio.writeframes(bytes(2*480))
        data = out.read_bytes()
        rules['assets'][out.name] = {'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
    assert paths == set(ROOT.glob('*.wav'))
    footing(pack)
    descriptor = 'export const cues122='+json.dumps(cues, separators=(',', ':'))+';\n'
    source = Path('dku-online/src/native87/foley-data122.mjs')
    if descriptor != source.read_text(encoding='utf-8'):
        raise ValueError('Update the cue offsets in '+str(source)+' for the remastered waves')
    (pack.parent/source.name).write_text(descriptor, encoding='utf-8')
    print('Foley:', len(paths), 'original takes in', len(SURFACES)+len(VEHICLES), 'banks')
    return [*added, MASK]


if __name__ == '__main__':
    import sys
    out = Path(sys.argv[1])
    rules = json.loads((out/'campus.json').read_bytes())
    bake(out, rules)
    (out/'campus.json').write_text(json.dumps(rules, separators=(',', ':'))+'\n', encoding='utf-8')
