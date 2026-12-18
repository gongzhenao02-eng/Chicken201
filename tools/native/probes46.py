"""Regenerate the runtime light field using only local campus renders.

Run after a native build from the repository root. The generated capture script
uses the project's real offscreen camera and high quality game render path.
The atlas has power-of-two dimensions, a small integer address area at the
top, and eight rows of rectilinear 84-degree vertical-FOV reflection probes.
"""
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image

PROBES=json.loads(Path('shared/campus/probes46.json').read_text())
AXES={'N':(0,-1),'S':(0,1),'E':(1,0),'W':(-1,0)}


def camera(folder):
    shots=[]
    for i,(x,z,normal) in enumerate(PROBES):
        a,b=AXES[normal]
        shots.append(['probe%02d'%i,[x,2.65,z],[x+a*20,2.65,z+b*20],84])
    text=Path('tests/native/landscape_album.gd').read_text()
    text=text[:text.index('    var spots=[')]+'    var spots='+json.dumps(shots)+'\n'+text[text.index('    for row in spots:'):]
    text=text.replace('    for i in 1:','    for i in 0:')
    folder.mkdir(parents=True,exist_ok=True)
    (folder/'probes.gd').write_text(text)


def encode(folder):
    assert len(PROBES)==64
    atlas=np.zeros((2048,4096,3),dtype='uint8')
    for i in range(len(PROBES)):
        path=folder/('probe%02d-high.png'%i)
        rgba=np.asarray(Image.open(path))
        assert rgba.shape[:2]==(320,512)
        # Keep the 84-degree projection. Pack the vertical axis more
        # tightly to retain the existing 4096 x 2048 GPU allocation.
        x,y=i%8*512,128+i//8*240
        atlas[y:y+240,x:x+512]=np.asarray(Image.fromarray(rgba[:,:,:3]).resize(
            (512,240),Image.Resampling.LANCZOS))
    # Find the most relevant capture per normal and cell, offline. Store a
    # signed offset to the camera in metres, so the projection is continuous
    # when crossing cells served by the same capture.
    z,x=np.mgrid[-318:318:6,-429:430:6]
    for slot,(orientation,(nx,nz)) in enumerate(AXES.items()):
        page=atlas[:106,slot*144:slot*144+144]
        best=np.full(x.shape,89.)
        for i,(u,v,direction) in enumerate(PROBES):
            if direction!=orientation:
                continue
            cost=np.hypot(u-x,v-z)+abs((u-x)*nx+(v-z)*nz)*1.32
            winning=cost<best
            page[winning]=np.stack((np.full_like(x,i+1),u-x+128,v-z+128),axis=-1)[winning]
            best=np.minimum(best,cost)
    Image.fromarray(atlas).save('shared/campus/reflect46.png',compress_level=6)


if __name__=='__main__':
    {'camera':camera,'encode':encode}[sys.argv[1]](Path(sys.argv[2]))
