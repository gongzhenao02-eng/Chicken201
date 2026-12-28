"""Static reflection proxies for the rolled steel, inclined map and large panes.

The same source meshes and installed tree transforms used by the game are
projected from known outdoor points. Store diffuse colours and radial distance,
not an image of the sky, sunlight, people, text or any camera footage. Lighting
and parallax are resolved per view. The Web fallback does not depend on this.
"""
import gzip
import hashlib

import numpy as np
from PIL import Image

from .daylight import geometry,tree_sizes

FILE='surround92.gz.bin'
# Order shared with the shader. Metres, east / up / south.
POINTS=(
    (166.11,12.42,145.0), (166.11,3.13,145.0),  # steel
    (166.06,1.96,184.61),                        # south map
    (127.04,9.04,51.61), (92.03,9.87,27.32),     # library E, N
    (231.62,3.5,137.89),                         # visitor centre
    (186.27,7.54,-6.27), (206.11,9.1,54.04),    # CC E, AD
    (-67.34,9.18,7.85), (-149.3,6.46,174.9),    # AB, IB
    (330.21,7.32,6.17), (378.13,.76,6.08),      # east avenue, fountain
    (320.3,5.31,-63.51),                        # SC
    (49.,14.,-65.22),                           # residences, orthographic
    (3.19,9.13,78.51),                         # WDR north
    (219.904,12.062,-69.473),                   # 15A glazed stair
    (264.389,11.57,-127.861),                   # 15B facing the field
    (253.182,13.892,-211.767),                  # 15D facing the court
)
WIDTH,HEIGHT=640,320
FACE=256
NEAR=.37


def colours(prim,surface,material,vertex,rules):
    if vertex is not None:
        # GLTF stores linear colours as normalised unsigned bytes.
        rgb=vertex[prim[:,0],:3].astype('f')
        if vertex.dtype==np.uint8:rgb/=255.
        return np.power(np.maximum(0.,rgb),1./2.2)
    row=rules['finishes'][material]
    hue=row[-3:]
    if row[1]==9:hue=(.185,.249,.292)
    if row[1]==4:hue=(.812,.794,.763)
    return np.broadcast_to(np.array(hue,'f'),(len(surface),3))


def mesh_bank(pack,geometry_path,data,trees):
    """Flat materials and major folds. Cull sub-pixel hardware before projection."""
    blocks=[]
    def append(p,t,mat,vertex,kind):
        v=p[t]
        n=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
        area=np.linalg.norm(n,axis=1)
        keep=(area>(.019 if kind!=2 else .13))&(v[:,:,1].max(1)>.15)
        if not np.any(keep):return
        v=v[keep]
        n=n[keep]/area[keep,None]
        rgb=colours(t[keep],v,mat,vertex,data)
        # Indirect illumination only, without a fixed solar direction.
        light=.736+.155*n[:,1]+.072*n[:,0]-.044*n[:,2]
        light*=.823+.177*np.minimum(1.,v[:,:,1].mean(1)*.355)
        if kind==2:rgb=rgb*np.array([.765,.926,.695],'f')
        blocks.append((v,np.clip(rgb*light[:,None]*255.,0,255).astype('u1'),np.full(len(v),kind,'u1')))
    for path in (geometry_path,pack/'landmarks.bin',pack/'loop83.bin',pack/'shore.bin'):
        if not path.exists():continue
        for name,p,t,mat,vertex in geometry(path,True,world=data):
            if name.startswith(('DKU South Gate | ','M_PitchMesh','L_CourtGlass')):continue
            if p[:,1].max()<.15:continue
            append(p,t,mat,vertex,1 if name.startswith('Gate.') else 0)
    # A reduced copy of each actual far canopy and a few larger authored trims.
    instances=data['iris']['campus']
    for name,p,t,mat,vertex in geometry(trees,True):
        canopy=name.startswith('distant')
        if canopy:
            key=name.replace('distant','canopy')
        elif name.startswith(('fw68','fw56','fw63','fw44','fw67','fw69','fw82','fw65')):
            key=name
        else:continue
        rows=instances.get(key)
        if not rows:continue
        a,b,c=p[t].transpose(1,0,2)
        area=np.linalg.norm(np.cross(b-a,c-a),axis=1)
        order=np.argsort(area)
        t=t[order[-222:]] if canopy else t[area>.15]
        if not len(t):continue
        # Compact local prototypes prior to rotating the visible instances.
        use,t=np.unique(t,return_inverse=True)
        t=t.reshape(-1,3)
        p=p[use];vertex=vertex[use]
        for shape,subset in tree_sizes(key,p,np.asarray(rows,dtype='f')):
            for offset in range(0,len(subset),108):
                x,y,z,k,angle=subset[offset:offset+108][:,:5].T[:,:,None]
                a,b=k*np.cos(angle),k*np.sin(angle)
                pts=np.stack((x+a*shape[:,0]+b*shape[:,2],y+k*shape[:,1],z+a*shape[:,2]-b*shape[:,0]),axis=-1)
                indices=t[None,:,:]+len(p)*np.arange(len(k))[:,None,None]
                append(pts.reshape(-1,3),indices.reshape(-1,3),mat,np.tile(vertex,(len(k),1)),2 if canopy else 0)
    xyz,rgb,kind=(np.concatenate(parts) for parts in zip(*blocks))
    a,b,c=xyz.transpose(1,0,2)
    area=np.linalg.norm(np.cross(b-a,c-a),axis=1)
    return xyz,rgb,kind,xyz.mean(1),area


def clip(v,rgb):
    """Cut triangles crossing the pinhole plane. A clipped quad uses two fans."""
    keep=v[:,:,2]>=NEAR
    count=keep.sum(1)
    pieces=[v[count==3]]
    colours=[rgb[count==3]]
    for n in (1,2):
        mask=count==n
        if not np.any(mask):continue
        q=v[mask]
        first=np.argmax(keep[mask]==(n==1),axis=1)
        row=np.arange(len(first))
        a,b,c=[q[row,(first+i)%3] for i in range(3)]
        def cut(t):
            f=(NEAR-a[:,2])/(t[:,2]-a[:,2])
            return a+(t-a)*f[:,None]
        d,e=cut(b),cut(c)
        fans=[(a,d,e)] if n==1 else [(b,c,d),(c,d,e)]
        for tri in fans:
            pieces.append(np.stack(tri,axis=1))
            colours.append(rgb[mask])
    return np.concatenate(pieces),np.concatenate(colours)


def face(v,rgb,width=FACE,height=FACE,ortho=False):
    v,rgb=clip(v,rgb)
    extent=np.asarray([width,height],dtype='f')
    p=v[:,:,:2] if ortho else v[:,:,:2]/v[:,:,2:]
    p=(p+1.)*(extent*.5)-.5
    lo=np.maximum(0,np.ceil(p.min(1)).astype('i'))
    hi=np.minimum(extent.astype('i')-1,np.floor(p.max(1)).astype('i'))
    wh=hi-lo+1
    u,w,r=p.transpose(1,0,2)
    dx,dy=(w-u).T
    ex,ey=(r-u).T
    area=dx*ey-dy*ex
    count=np.prod(wh,axis=1)
    ids=np.flatnonzero(np.all(wh>0,axis=1)&(np.abs(area)>.029))
    image=np.zeros(width*height,dtype=np.int64)
    z=1./v[:,:,2]
    # Packed reciprocal depth plus a stable triangle index for deterministic ties.
    for k in range((width*height).bit_length()):
        group=ids[(count[ids]>=1<<k)&(count[ids]<2<<k)]
        size=max(1,430000>>(k+1))
        for i in range(0,len(group),size):
            chunk=group[i:i+size]
            def col(t):return t[chunk,None]
            n=np.arange(count[chunk].max(),dtype='i')
            x=col(lo[:,0])+n%col(wh[:,0])
            y=col(lo[:,1])+n//col(wh[:,0])
            a=x.astype('f')-col(u[:,0])
            b=y.astype('f')-col(u[:,1])
            m=(a*col(ey)-b*col(ex))/col(area)
            l=(b*col(dx)-a*col(dy))/col(area)
            on=(m>=-.0001)&(l>=-.0001)&(m+l<=1.0001)&(n<col(count))
            z0,z1,z2=z[chunk].T[:,:,None]
            iz=(z0+m*(z1-z0)+l*(z2-z0))[on]
            tri=np.broadcast_to(chunk[:,None],on.shape)[on]
            weight=np.rint(iz*1.e7).astype(np.int64)
            np.maximum.at(image,(x+y*width)[on],(weight<<28)+tri+1)
    idx=(image&0xfffffff)-1
    depth=(image>>28).astype('f')/1.e7
    return depth,rgb[np.maximum(0,idx)]


def directions():
    yaw=(np.arange(WIDTH,dtype='f')+.5)*(np.pi*2/WIDTH)-np.pi
    pitch=((np.arange(HEIGHT,dtype='f')+.5)*(np.pi/HEIGHT)-np.pi*.5)[:,None]
    rays=np.stack((np.cos(pitch)*np.sin(yaw),np.broadcast_to(-np.sin(pitch),(HEIGHT,WIDTH)),
                   -np.cos(pitch)*np.cos(yaw)),axis=-1).reshape(-1,3)
    return rays


def northern_elevation(bank):
    # The red bay moves across the research institute between F928 and
    # F985. One direction of a 640x320 panorama samples too sparsely to
    # resolve the actual apartment reveals at 146 m. Project the existing
    # mesh as an elevation, retaining the depth of both recessed floors.
    vertices,colours,kind,centre,area=bank
    x,y,z=centre.T
    mask=(z< -54.)&(z> -90.)&(x> -49.)&(x<143.)&(kind==0)&(y>.01)&(area>.022)
    p=vertices[mask].copy()
    p[:,:,0]=(p[:,:,0]-49.)/90.
    p[:,:,1]=(14.-p[:,:,1])/17.
    p[:,:,2]=-54.-p[:,:,2]
    depth,rgb=face(p,colours[mask],WIDTH,HEIGHT,True)
    seen=depth>1./36.
    tile=np.zeros((len(depth),4),dtype='u1')
    tile[seen,:3]=rgb[seen]
    tile[seen,3]=np.clip(7./depth[seen]+.5,1.,255.).astype('u1')
    return tile.reshape(HEIGHT,WIDTH,4)


def panel(bank,index,site,rays):
    if index==13:return northern_elevation(bank)
    eye=np.asarray(POINTS[index],dtype='f')
    vertices,colours,kind,centre,area=bank
    dist2=np.sum((centre-eye)**2,axis=1)
    mask=(area>dist2*.000011)&((dist2<218.**2)|(area>45.))
    if index<2:mask&=kind!=1
    v=vertices[mask]-eye
    rgb=colours[mask]
    nearest=np.argmax(abs(rays),axis=1)
    z=np.full(len(rays),1.e5,dtype='f')
    out=np.zeros((len(rays),4),dtype='u1')
    for axis in range(3):
        u,w=(axis+1)%3,(axis+2)%3
        for sign in (-1,1):
            forward=v[:,:,axis]*sign
            take=(forward.max(1)>NEAR)&np.all(
                np.stack([np.any(forward>scale*v[:,:,a],axis=1) for a in (u,w) for scale in (-1,1)]),axis=0)
            q=v[take][:,:,[u,w,axis]]
            q[:,:,2]*=sign
            if not len(q):continue
            depth,tint=face(q,rgb[take])
            select=(nearest==axis)&(rays[:,axis]*sign>0.)
            r=rays[select];mag=abs(r[:,axis])
            xy=np.clip(((r[:,[u,w]]/mag[:,None]+1.)*(FACE*.5)).astype('i'),0,FACE-1)
            pixel=xy[:,0]+FACE*xy[:,1]
            z[select]=1./np.maximum(.00001,depth[pixel]*mag)
            out[select,:3]=tint[pixel]
    floor=eye[1]/np.maximum(-rays[:,1],.00001)
    low=(floor<z)&(floor<240.)
    if np.any(low):
        z[low]=floor[low]
        x,_,s=(rays[low]*floor[low,None]+eye).T
        w,h=site.shape[1],site.shape[0]
        pix=site[np.clip((s*2.5+h/2).astype('i'),0,h-1),np.clip((x*2.5+w/2).astype('i'),0,w-1)]
        light=(1.-.33*pix[:,2,None])
        grass=pix[:,0,None]
        road=pix[:,1,None]
        flat=np.array([144.,142.,136.])*(1.-road)+np.array([64.,65.,69.])*road
        colour=(1.-grass)*flat+np.array([69.,88.,36.])*grass
        out[low,:3]=np.clip(colour*light,0,255)
    seen=z<254.
    out[~seen,:3]=0
    out[seen,3]=np.clip(255.*z[seen]/(z[seen]+18.)+.5,1,254).astype('u1')
    return out.reshape(HEIGHT,WIDTH,4)


def bake(pack,geometry_path,data,trees):
    bank=mesh_bank(pack,geometry_path,data,trees)
    site=np.asarray(Image.open(pack/'site57.png'),dtype='f')/255.
    rays=directions()
    atlas=np.stack([panel(bank,i,site,rays) for i in range(len(POINTS))])
    compressed=gzip.compress(atlas.tobytes(),compresslevel=6,mtime=0)
    (pack/FILE).write_bytes(compressed)
    data['flightSurvey']['surround']=dict(file=FILE,width=WIDTH,height=HEIGHT,points=POINTS,
        bytes=len(compressed),sha256=hashlib.sha256(compressed).hexdigest())
    print('Reflection probes',len(atlas),len(bank[0]),'faces',len(compressed),'bytes')
