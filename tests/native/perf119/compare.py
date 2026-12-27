"""Compare whole, unscaled WebGL readbacks. Do not alter or crop source PNGs."""
import argparse, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image


def compare(left, right, name):
    a = json.loads((left/'cameras.json').read_bytes())['frames'][name]
    b = json.loads((right/'cameras.json').read_bytes())['frames'][name]
    env = ('scene', 'pos', 'mode', 'weather', 'season', 'stars', 'quality', 'resolution', 'floor')
    changed = [k for k in env if a['state'].get(k) != b['state'].get(k)]
    camera = np.abs(np.array(a['camera']+a['projection'])-np.array(b['camera']+b['projection']))
    x, y = left/(name+'.png'), right/(name+'.png')
    same_file = hashlib.sha256(x.read_bytes()).digest() == hashlib.sha256(y.read_bytes()).digest()
    with Image.open(x) as p, Image.open(y) as q:
        assert p.size == q.size == tuple(a['buffer']) == tuple(b['buffer'])
        px = np.asarray(p.convert('RGB'), dtype=np.int16)
        py = np.asarray(q.convert('RGB'), dtype=np.int16)
    delta = np.abs(px-py)
    peak = delta.max(axis=2)
    rows = {
        'key': name, 'fixed': a['buffer'], 'changedSettings': changed, 'cameraDelta': float(camera.max()),
        'match': not changed and float(camera.max()) < 1e-7, 'samePNG': same_file,
        'sameRGB': not bool(peak.any()), 'meanAbs': float(delta.mean()), 'peak': int(peak.max()),
        'rmse': float(np.sqrt(np.square(delta, dtype=np.float32).mean())),
        'stdev': [float(px.std()), float(py.std())],
        'triangles': [a['triangles'], b['triangles']], 'calls': [a['calls'], b['calls']],
        'changedPx': {str(k): int(np.count_nonzero(peak > k)) for k in (0, 1, 4, 12, 25, 64)},
        'worstTile': None
    }
    if peak.any():
        w = 48
        tiles = np.add.reduceat(np.add.reduceat(peak > 12, np.arange(0,peak.shape[0],w), axis=0),
                                np.arange(0,peak.shape[1],w), axis=1)
        j,i = np.unravel_index(np.argmax(tiles), tiles.shape)
        rows['worstTile'] = [int(i*w),int(j*w),int(tiles[j,i])]
    return rows


def main():
    c = argparse.ArgumentParser()
    for key in ['left','right','out']:
        c.add_argument(key,type=Path)
    a = c.parse_args()
    frames = json.loads((a.left/'cameras.json').read_bytes())['frames']
    assert set(frames) == set(json.loads((a.right/'cameras.json').read_bytes())['frames'])
    rows = [compare(a.left,a.right,name) for name in frames]
    results = {'left':a.left.name,'right':a.right.name,'frames':rows,
               'count':len(rows),'match':sum(q['match'] for q in rows),'sameRGB':sum(q['sameRGB'] for q in rows)}
    a.out.parent.mkdir(parents=True,exist_ok=True)
    a.out.write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    print(results['count'],'frames, matching camera and settings',results['match'],'same RGB',results['sameRGB'])
    for r in sorted(rows,key=lambda item:-item['meanAbs']):
        if r['match'] and r['sameRGB']:
            continue
        print(r['key'],r['changedSettings'],'cam',round(r['cameraDelta'],7),'mae',round(r['meanAbs'],5),
              'pixels>12',r['changedPx']['12'],'max',r['peak'],'tile',r['worstTile'])


if __name__ == '__main__':
    main()
