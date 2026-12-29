"""Check the shipped vegetation, including the resident compressed mesh page.

Run after tools/native/build.py. Pass a pack directory for a staged build.
"""
import gzip
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root/'tools/native'))
from exterior87.planting_edges import walks


def verify(pack):
    data = json.loads((pack/'campus.json').read_bytes())
    flat = data['iris']['campus']
    manifest = json.loads((pack/'iris86.json').read_bytes())
    assert manifest['sha256'] == data['assets']['iris.bin']['sha256']
    core = manifest['chunks'][0]
    page = (pack/core['file']).read_bytes()
    if core.get('encoding') == 'gzip':
        page = gzip.decompress(page)
    assert hashlib.sha256(page).hexdigest() == core['sha256']
    glb = json.loads(page[20:manifest['header']-8])
    trees = {(x,z) for k,rows in flat.items() if k.startswith('canopy')
             for x,_,z,_,_ in rows}
    for key in ('fwFineTree','fwLime'):
        mesh = next(m for m in glb['meshes'] if m['name']==key)
        pos = mesh['primitives'][0]['attributes']['POSITION']
        attr = glb['accessors'][pos]
        region, start = manifest['slots'][attr['bufferView']]
        assert region == 0
        xyz = np.frombuffer(page,'<f4',attr['count']*3,start).reshape(-1,3)
        assert np.isfinite(xyz).all() and xyz[:,1].min()<=0
        radius = np.hypot(xyz[:,0],xyz[:,2]).max()
        assert .60 < radius < .71, (key,radius)
        for x,_,z,_,_ in flat[key]:
            assert (x,z) in trees, (key,x,z)

    turf = pack/'site57.png'
    assert hashlib.sha256(turf.read_bytes()).hexdigest() == data['assets'][turf.name]['sha256']
    lawn = np.asarray(Image.open(turf))[:,:,0]
    def sample(x,z):
        return lawn[int(768+2.5*z),int(1024+2.5*x)]
    # Inside the planted wedge, then the straight crossing and curved walk.
    for x,z in ((-227.93,157.01),(-224.2,160.),(-215.,157.)):
        assert sample(x,z)>200, (x,z)
    assert sample(116.8,-8.)>200
    for x,z in ((118.8,-6.4),(120.3,-8.2),(121.3,-7.4)):
        assert sample(x,z)<32, (x,z)
    for x,z in ((-226.5,153.7),(-227.,155.),(-214.,156.),(-226.5,162.),
                (253.886,-102.284),(258.154,-103.555)):
        assert sample(x,z)<32, (x,z)
        assert not any(abs(p[0]-x)<.1 and abs(p[2]-z)<.1 for p in flat['grass'])

    # Sample every deployed pavement tile at the centre and near its
    # longitudinal margins, including the north approach.
    for key,rows in flat.items():
        if not key.startswith('fwPath') or not key[6:].isdigit():
            continue
        for x,_,z,k,yaw in rows:
            width = k*int(key[6:])/200
            for t in (-.75,0.,.75):
                assert sample(x+width*t*np.sin(yaw),z+width*t*np.cos(yaw))<64, (key,x,z,t)

    # A raised bed can legitimately overlap a buried slab. Check only
    # ground-level bases and walkable planes, including all active doors.
    ax,az,nx,nz,length,width = np.array(list(walks(data))).T
    checked = 0
    for key,rows in flat.items():
        if not key.startswith(('canopy','v41Meadow57','v38','grass','fwFineTree','fwLime',
                               'v40Azalea','fwSedge','bed','rushes')):
            continue
        for x,y,z,k,yaw in rows:
            if y>.09:
                continue
            for p in ((-1.,0.,1.) if key=='v40Azalea' else (0.,)):
                u,v = x-ax+p*k*np.cos(yaw),z-az-p*k*np.sin(yaw)
                crossing = (abs(u*nx+v*nz)<length)&(abs(v*nx-u*nz)<width)
                assert not crossing.any(), (key,x,z,p)
            checked += 1
    print(f'{checked} bases clear of {len(ax)} walks and thresholds, {len(trees)} trees')


if __name__ == '__main__':
    verify(Path(sys.argv[1]) if len(sys.argv)>1 else root/'dku-online/native/pack')
