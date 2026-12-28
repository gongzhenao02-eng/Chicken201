"""Directional occluder heights, in ground-projected coordinates.

No colour or video data. Rasterise the installed geometry and the transformed
tree prototypes. Six sun directions share one optional Web texture.
The map is not needed by collision, streaming or the low-power renderer.
"""
import gzip
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter,maximum_filter

# F418/F1141–1177 and F1178–1227 are lower than the other morning
# and evening passes. These are separate times, not a light following
# the player. Base presets continue to control weather, lamps and rooms.
VARIANTS={
    'sunrise':dict(base='mist',sun=[.801,.212,.560],rim='#f6c489',label=['日出','Sunrise']),
    'sunset':dict(base='gold',sun=[-.833,.168,.527],rim='#ffc184',label=['日落','Sunset']),
}
MODES=('neutral','mist','gold','noon',*VARIANTS)
# At F1178 the ray from the drone intersects the ground plane
# 435 m east of centre even though the observer is inside the campus.
W,H=3200,1920
SCALE=3.5
FILE='daylight92.gz.bin'


def geometry(path,materials=False,world=None):
    raw=path.read_bytes()
    if raw.startswith(b'\x1f\x8b'):raw=gzip.decompress(raw)
    size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size])
    def array(index):
        a=doc['accessors'][index]
        v=doc['bufferViews'][a['bufferView']]
        tp=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
        n={'VEC4':4,'VEC3':3,'SCALAR':1}[a['type']]
        return np.ndarray((a['count'],n),tp,raw,28+size+v.get('byteOffset',0)+a.get('byteOffset',0),
                          (v.get('byteStride',n*tp.itemsize),tp.itemsize))
    for i in doc['scenes'][0]['nodes']:
        node=doc['nodes'][i]
        name=node.get('name','')
        if 'mesh' not in node:continue
        if world:
            # Retired in landmarks.install and the court/SC passes in view.ts.
            # The old tower otherwise fills the new arch and its reflections.
            if name in ('East fluted shell','West fluted shell','Stone plinth','FD2 | South | Plinth panel joints'):continue
            if name.startswith('DKU South Gate | ') and not name.startswith(('DKU South Gate | raised stainless','DKU South Gate | fountain nozzle')):continue
            if name in world['court47']['retire']:continue
            if node.get('extras',{}).get('Campus group')=='Athletics grandstand' and name in world['fieldReplace']:continue
        if name.startswith('H_') or name.startswith('F_'):continue
        for prim in doc['meshes'][node['mesh']]['primitives']:
            pos=array(prim['attributes']['POSITION'])*np.asarray(node.get('scale',[1,1,1]),np.float32)
            if 'rotation' in node:pos=Rotation.from_quat(node['rotation']).apply(pos).astype('f')
            pos+=node.get('translation',[0,0,0])
            idx=array(prim['indices']).reshape(-1,3) if 'indices' in prim else np.arange(len(pos)).reshape(-1,3)
            if materials:
                colors=prim['attributes'].get('COLOR_0')
                yield name,pos,idx,prim.get('material',0),array(colors) if colors is not None else None
            else:
                yield name,pos,idx


def casters(pack,geometry_path,data,trees):
    chunks=[]
    field=[]
    for path in (geometry_path,pack/'landmarks.bin',pack/'loop83.bin',pack/'shore.bin'):
        if not path.exists():continue
        for name,p,t in geometry(path,world=data):
            # A perforated ball stop is not a solid wall across the pitch.
            if name.startswith(('M_PitchMesh','L_CourtGlass')):continue
            # H00..H11 are scale-compressed horizon stand-ins. Casting
            # their silhouettes would shade several hectares of the pitch.
            if name.startswith('H') and name[1:].isdigit():continue
            if p[:,1].max()<.55:continue
            blocks=p[t]
            area=np.linalg.norm(np.cross(blocks[:,1]-blocks[:,0],blocks[:,2]-blocks[:,0]),axis=1)
            use=(area>.018)&(blocks[:,:,1].max(1)>.64)&(blocks[:,:,1].min(1)<37.)
            # Sub-texel posts need area sampling. Keep the surrounding
            # roofs and taller stadium masts in the normal height field.
            if (p[:,0].max()>280. and p[:,0].min()<351.5 and
                    p[:,2].max()>-195. and p[:,2].min()<-84.5):
                pts=blocks.mean(1)
                thin=((pts[:,0]>280.)&(pts[:,0]<351.5)&(pts[:,2]>-195.)&(pts[:,2]<-84.5)&
                      (pts[:,1]>.03)&(pts[:,1]<2.61)&(area>.0025))
                if np.any(thin):
                    field.append(blocks[thin])
                    use&=~thin
            if np.any(use):chunks.append(blocks[use])
    for name,p,t in geometry(trees):
        instances=data['iris']['campus'].get(name)
        if not instances:continue
        frame=name in ('fw60PostsNorth','fw60PostsSouth')
        # Roofs and entrance returns in the streamed meshes also cast
        # shadows on their steps. Skip decorative mullions, graphics and
        # leaf batches. Use the same registered transform as both clients.
        if not frame:
            if not name.startswith(('fw47','fw49','fw52','fw53','fw63','fw66',
                                    'fw67','fw68','fw69','fw79','fw92','fwLetters')):continue
            a,b,c=p[t].transpose(1,0,2)
            area=np.linalg.norm(np.cross(b-a,c-a),axis=1)
            t=t[(area>.055)&(p[t,1].max(1)>.33)]
            if not len(t):continue
        for x,y,z,k,theta in instances:
            a,b=np.float32(np.cos(theta)*k),np.float32(np.sin(theta)*k)
            pts=p@np.array([[a,0,-b],[0,k,0],[b,0,a]],'f')+np.array([x,y,z],'f')
            (field if frame else chunks).append(pts[t])
    return np.concatenate(chunks,axis=0),np.concatenate(field,axis=0)


def tree_sizes(name,p,rows):
    # Local scale before the instance yaw. Match the tall conifer belt
    # and the thinner crowns below the west hall in iris.ts for both
    # the height map and reflection captures.
    if name in ('canopy3','canopy5'):
        x,_,z=rows[:,:3].T
        if name=='canopy3':
            inside=(x>87.)&(x<130.)&(z>93.)&(z<146.)
            shape=(.516,.909,.538)
        else:
            inside=(x>111.)&(x<128.)&(z>214.)&(z<224.)
            shape=(.734,1.441,.695)
        if inside.any():
            yield p*np.asarray(shape,'f'),rows[inside]
            rows=rows[~inside]
    if len(rows):yield p,rows


def foliage(path,instances):
    # A silhouette sampled from each actual tree retains sparse crowns and
    # stems, including the narrower poplar and young court trees.
    groups=[]
    for name,p,t in geometry(path):
        if not name.startswith('canopy') or not instances.get(name):continue
        pts=np.vstack((p,p[t].mean(1)))
        # Voxelise once, before instance scale/rotation, for a bounded cost.
        pts=np.unique(np.rint(pts*5).astype('i2'),axis=0).astype('f')*.2
        rows=np.asarray(instances[name],dtype='f')
        groups.extend(tree_sizes(name,pts,rows))
    return groups


def crowns(groups,slope):
    out=np.zeros((H,W),dtype='u1')
    for p,rows in groups:
        for off in range(0,len(rows),96):
            x,y,z,scale,angle=rows[off:off+96,:5].T[:,:,None]
            a,b=scale*np.cos(angle),scale*np.sin(angle)
            h=y+p[:,1]*scale
            i=np.floor(W/2+SCALE*(x+p[:,0]*a+p[:,2]*b-h*slope[0])).astype('i')
            j=np.floor(H/2+SCALE*(z+p[:,2]*a-p[:,0]*b-h*slope[1])).astype('i')
            use=(i>=0)&(i<W)&(j>=0)&(j<H)&(h>.574)
            np.maximum.at(out,(j[use],i[use]),np.minimum(55,h[use]*4+.5).astype('u1'))
    return out


def transmit(solid,leaves):
    """Store crown density alongside height within the existing byte.

    The point samples used to cast completely dark isolated pixels into
    full sun. Average coverage over about half a metre, retaining the
    opaque roof, kiosk and wall shadows when a tree overlaps them.
    """
    mask=(leaves>0).astype('f')
    weight=gaussian_filter(mask,.938,truncate=2.15)
    # Only extend a very sparse fringe by one cell. A weighted height
    # behind or below the current solid surface cannot occlude it.
    top=np.minimum(maximum_filter(leaves,3),
                   gaussian_filter(leaves.astype('f'),.687,truncate=2.4)/
                   np.maximum(.089,gaussian_filter(mask,.687,truncate=2.4)))
    use=(solid<=1)&(top>1.72)&(weight>.153)
    height=np.clip(np.rint(top[use]/3.),1.,18.).astype('u1')
    density=(weight[use]>.43).astype('u1')+(weight[use]>.82).astype('u1')
    # At most 180 solid decimetre codes, then fine posts through 199.
    # 201..254 represent 3 densities x 18 heights at 75 cm per step.
    solid[use]=200+height+18*density


def raster(surface,slope,window=(0,0,W,H),samples=1):
    # Work in batches of similar projected areas, then evaluate the plane
    # at texel centres. Unlike projecting the roof alone, this retains the
    # openings beneath the library and the colonnades.
    plane=surface[:,:,(0,2)]-surface[:,:,1,None]*np.asarray(slope,dtype='f')
    x0,z0,width,height=window
    width*=samples
    height*=samples
    plane*=SCALE*samples
    plane+=np.asarray([(W*.5-x0)*samples-.5,(H*.5-z0)*samples-.5],'f')
    lo=np.maximum(np.ceil(plane.min(1)).astype('i'),0)
    hi=np.minimum(np.floor(plane.max(1)).astype('i'),[width-1,height-1])
    wh=hi-lo+1
    a,b,c=plane.transpose(1,0,2)
    dx,dy=(b-a).T
    ex,ey=(c-a).T
    area=dx*ey-dy*ex
    ids=np.flatnonzero(np.all(wh>0,axis=1)&(np.abs(area)>.061))
    count=wh[:,0]*wh[:,1]
    out=np.zeros(width*height,'u1')
    order=ids[np.argsort(count[ids])]
    for k in range(24):
        group=order[(count[order]>=1<<k)&(count[order]<2<<k)]
        batch=max(1,1600000>>(k+1))
        for off in range(0,len(group),batch):
            part=group[off:off+batch]
            def col(v):return v[part,None]
            n=np.arange(count[part[-1]],dtype='i')
            xx=n%col(wh[:,0])+col(lo[:,0])
            zz=n//col(wh[:,0])+col(lo[:,1])
            u=xx.astype('f')-col(a[:,0])
            v=zz.astype('f')-col(a[:,1])
            inv=1./col(area)
            m=(u*col(ey)-v*col(ex))*inv
            r=(v*col(dx)-u*col(dy))*inv
            use=(m>=-.0001)&(r>=-.0001)&(m+r<=1.0001)&(n<col(count))
            h0,h1,h2=surface[part,:,1].T[:,:,None]
            y=(h0+(h1-h0)*m+(h2-h0)*r)[use]
            np.maximum.at(out,(xx+width*zz)[use],np.clip(y*5.5+.5,0,180).astype('u1'))
    return out.reshape(height,width)


def field_shadows(grid,small,slope):
    # Coverage of thin poles on the running surface. Quantise at bake time,
    # so close-ups need no extra texture fetches, meshes or shadow passes.
    window=(W//2+824,H//2-813,579,623)
    x,z,w,h=window
    samples=6
    heights=raster(small,slope,window,samples)
    cover=(heights>0).reshape(h,samples,w,samples).sum((1,3))
    # Thin steel, pale nylon and the large white crossbars all occupy
    # less than one pixel. A small tent prefilter avoids detached black
    # dots in the projected line at grazing angles.
    from scipy.ndimage import gaussian_filter
    level=gaussian_filter(cover.astype('f'),sigma=.49,truncate=2.2)
    level=np.rint(level*(14./(samples*samples))).astype('u1')
    patch=grid[z:z+h,x:x+w]
    use=(patch==0)&(level>0)
    patch[use]=180+level[use]


def bake(pack,geometry_path,data,trees):
    faces,small=casters(pack,geometry_path,data,trees)
    vegetation=foliage(trees,data['iris']['campus'])
    channels=[]
    for mode in MODES:
        x,y,z=VARIANTS[mode]['sun'] if mode in VARIANTS else data['pond']['sun'][mode]
        slope=(x/y,z/y)
        solid=raster(faces,slope)
        leaves=crowns(vegetation,slope)
        transmit(solid,leaves)
        field_shadows(solid,small,slope)
        channels.append(solid)
    # Planar layout uploads directly to one WebGL 2 array texture.
    raw=np.stack(channels).tobytes()
    compressed=gzip.compress(raw,compresslevel=5,mtime=0)
    (pack/FILE).write_bytes(compressed)
    data['flightSurvey']['sunField']=dict(file=FILE,width=W,height=H,rate=SCALE,
        modes=list(MODES),variants=VARIANTS,bytes=len(compressed),sha256=hashlib.sha256(compressed).hexdigest())
    print('Directional occluders',len(faces),'faces',sum(len(r) for _,r in vegetation),'trees',len(compressed),'bytes')
