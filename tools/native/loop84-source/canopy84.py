"""DKU V84. Rebuild the foliage inside the shared, uncompressed iris GLB.

No instance, material, season or visibility changes. Both clients derive leaf
mask and flutter from the UVs, and the smooth diffuse gradient from vertex
pigment, rather than sampling mesh normals. The index order on the reverse side
of a new leaf matters: the Web material culls back faces.
"""
from __future__ import annotations
import json
import mmap
import re
import struct
import zlib
from collections import Counter
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

DTYPES={5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}
WIDTH={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
CROWN=re.compile(r'(canopy|distant|horizon|ridge)[0-6]')
# Only the planted components of the old relief meshes are eligible for
# adjustment. Other scenery in a mixed batch is deliberately left alone.
ROW=re.compile(r'(?:far)?fw(?:69(?:Brook(?:Row|Bed|Tips)-?1|(?:Car|CourtRoad|Parking)Hedge|DormHedge[0-6]|BackHedge[0-3]|Shrub[0-8]|ServiceShrubs)|50WalkHedge[01]|42Hedge|68QuayHedge)')
CLIPPED={'v38Clipped','farv38Clipped'}
HEDGE={'v38Hedge','farv38Hedge'}

def groups(t, n):
    # No position weld. Coincident leaves may move separately in the wind.
    g=csr_matrix((np.ones(t.size,'u1'),(t.ravel(),np.roll(t,-1,axis=1).ravel())),shape=(n,n))
    k,component=connected_components(g,directed=False)
    sizes=np.bincount(component,minlength=k)
    tris=np.bincount(component[t[:,0]],minlength=k)
    order=np.argsort(component,kind='stable')
    start=sizes.cumsum()-sizes
    def subset(vertices,faces):
        rows=np.flatnonzero((sizes==vertices)&(tris==faces))
        return order[start[rows,None]+np.arange(vertices)]
    return subset

def unit(x):
    return x/np.maximum(1.e-9,np.linalg.norm(x,axis=-1,keepdims=True))

def cards(roots, tips, half, rgb, rng):
    """Double-sided sprays. The UV integer is a stable per-twig seed."""
    count=len(roots)
    shuffle=rng.uniform(.88,1.09,(count,1))
    vertices=np.stack([roots-half,roots+half,tips+half*shuffle,tips-half*shuffle],1)
    colors=rgb[:,None,:]*np.array([.697,.765,1.156,1.087])[None,:,None]
    uv=rng.integers(0,23,size=(count,1,1))*np.array([1.,0.])+np.array([[.01,0.],[.99,0.],[.99,1.],[.01,1.]])[None,:,:]
    indices=(np.arange(count)[:,None,None]*4+np.array([[0,1,2],[0,2,3],[2,1,0],[3,2,0]]))
    return vertices.reshape(-1,3),colors.reshape(-1,3),uv.reshape(-1,2),indices.reshape(-1,3)

def add_cards(p,c,u,t,extra):
    xyz,rgb,st,ix=extra
    return np.vstack((p,xyz)),np.vstack((c,rgb)),np.vstack((u,st)),np.vstack((t,ix+len(p)))

def hedge(far,rng,stats):
    """A contiguous 3.38-m clipped run with softly scalloped shoulders.

    The same surface function is evaluated at both resolutions. End caps
    tuck under the next section and the existing plinth hides the root.
    The near skin uses procedural twig cards without an extra draw call.
    """
    def roll(x,a):
        h=np.sin(4.02*x+.17)+.5*np.sin(10.1*x+1.5)+.31*np.sin(x*17.98+a)
        taper=np.clip((abs(x)-1.59)/.214,0,1)
        shoulder=1.-.51*taper**2
        def roundoff(t):
            return np.sign(t)*np.power(abs(t),.733)
        z=.383*roundoff(np.cos(a))*shoulder*(1.+.041*h)+.008*np.sin(1.67*x)
        y=.303+.294*roundoff(np.sin(a))*shoulder
        y+=.036*h*(y+.052)
        return np.stack((x,y,z),-1)
    n,m=(12,8) if far else (22,12)
    xx,aa=np.meshgrid(np.linspace(-1.77,1.80,n),np.arange(m)*2*np.pi/m,indexing='ij')
    p=roll(xx.ravel(),aa.ravel())
    p=np.vstack((p,[-1.798,.29,0],[1.84,.31,0]))
    ix=np.arange(n*m).reshape(n,m)
    a,b=ix[:-1].ravel(),np.roll(ix[:-1],-1,axis=1).ravel()
    # Along +x then along the section tangent, winding is outward.
    t=np.vstack((np.c_[a,a+m,b],np.c_[a+m,b+m,b],
                 np.c_[ix[0],np.roll(ix[0],-1),np.full(m,n*m)],
                 np.c_[ix[-1],np.full(m,n*m+1),np.roll(ix[-1],-1)]))
    x,y,z=p.T
    v=np.clip(y/.61,0,1)**1.34
    mottling=1.+.086*np.sin(8.3*x+5.17*z)+.095*np.sin(13.9*x-7.3*y+8.1*z)
    c=(np.array([5.1,17.,7.])+np.array([19.2,39.,7.7])*v[:,None])*mottling[:,None]
    u=np.zeros((len(p),2))
    if not far:
        # Jittered strata on both walls and across the top keep the ends
        # clear of the neighboring walk. The solid skin blocks interior holes.
        n=335
        x=((np.arange(n)+rng.random(n))/n-.5)*3.54
        a=rng.uniform(-.395,np.pi+.395,n)
        xyz=roll(x,a)
        radial=np.stack((np.zeros(n),np.sin(a),np.cos(a)),1)
        tangent=np.stack((np.zeros(n),np.cos(a),-np.sin(a)),1)
        along=np.array([1.,0.,0.])
        yaw=rng.uniform(-1.17,1.17,(n,1))
        stem=tangent*np.cos(yaw)+along*np.sin(yaw)
        stem*=np.where(a<np.pi*.5,1.,-1.)[:,None]
        half=(along*np.cos(yaw)-tangent*np.sin(yaw))*rng.uniform(.056,.134,(n,1))
        bases=xyz-.033*radial-.108*stem
        tips=xyz+rng.uniform(.015,.063,(n,1))*radial+.112*stem
        pigment=np.array([15.,38.,10.])+np.array([20.,29.,4.])*np.clip(xyz[:,1:2]/.6,0.,1.)
        pigment*=rng.uniform(.725,1.29,(n,1))
        p,c,u,t=add_cards(p,c,u,t,cards(bases,tips,half,pigment,rng))
        stats['hedgeSprays']+=n
    return p,c,u,t

def branches(name,p,c,u,t,rng,stats):
    """Soften spherical cores, keep bark and branch joints unchanged.

    Replace broad diamond leaves (especially willows) with masked, flexible
    sprays on the existing stems. Tiny leaves retain a solid folded midrib.
    """
    near=name.startswith('canopy') or name=='v38Clipped'
    willow=name in ('canopy1','distant1')
    clump=groups(t,len(p))
    for n in (7,12,14,44):
        balls=clump(n,2*n-4)
        if not len(balls): continue
        # Reject pole/trunk rings, even where the gray bark is green-tinted.
        last=p[balls]
        balls=balls[(last[:,0,1]<last[:,1,1]) & (last[:,:,1].min(1)>.88) &
                    (np.ptp(last,axis=1).min(1)>.195)]
        if not len(balls): continue
        last=p[balls]
        bounds=np.ptp(last,axis=1)[:,None,:]
        middle=.5*(last.max(1,keepdims=True)+last.min(1,keepdims=True))
        v=(last-middle)/(bounds*.5)
        # Keep the broad canopy volume at distance. Near the lens the deep
        # core recedes behind the existing filigree at the branch tips.
        size=(.818 if willow else .890) if near else (.943 if name.startswith('distant') else .996)
        if name in CLIPPED:size=.955 if near else 1.
        v=.62*v+.38*unit(v)
        p[balls]=middle+v*bounds*.5*size
        # Interpolated irradiance on the shell, darkening at ambient occlusion
        # pockets. This works with both season shaders, which ignore normals.
        old=c[balls]; avg=old.mean(1,keepdims=True)
        diffuse=(1.+v[:,:,1:2]*.44+.102*v[:,:,0:1]-.066*v[:,:,2:3])
        c[balls]=.51*old+.49*avg*diffuse
        stats['roundedCores']+=len(balls)
    # Existing UV sprays are never re-seeded. Vary the end span a little;
    # breaking parallel planes improves the silhouette against a bright sky.
    q=clump(4,4)
    if len(q):
        q=q[(u[q,0]>.004).all(1)]
        old=p[q]; outer=old[:,2:4].mean(1)
        v=old[:,2]-old[:,3]
        length=np.linalg.norm(outer-old[:,:2].mean(1),axis=1)
        f=rng.uniform(.807 if willow else .899,1.047,(len(q),1))
        side=unit(np.cross(v,outer-old[:,:2].mean(1)))
        curl=side*rng.uniform(-.038,.038,(len(q),1))*length[:,None]
        p[q[:,2]]=outer+.5*f*v+curl
        p[q[:,3]]=outer-.5*f*v+curl
        # Broad near sprays are a little cooler inside, with warm new tips.
        c[q]*=rng.uniform(.933,1.085,(len(q),1,1))
        c[q[:,2:4]]*=np.array([.973,1.018,.971])
        stats['bentSprays']+=len(q)
    ids=clump(5,8)
    if not len(ids):return p,c,u,t
    ids=ids[(p[ids,1].min(1)>.85)&(c[ids,1].mean(1)>c[ids,2].mean(1)*1.18)]
    if not len(ids):return p,c,u,t
    length=np.linalg.norm(p[ids[:,4]]-p[ids[:,0]],axis=1)
    chance=.65 if name in CLIPPED else (.85 if willow else .215)
    convert=(length>.244)|(rng.random(len(ids))<chance)
    leaves=ids[~convert]
    if len(leaves):
        # Pull the sharp shoulders toward the centreline, with a slight
        # asynchronous twist so a clump does not look cut from folded paper.
        axis=p[leaves[:,0]]*.47+p[leaves[:,4]]*.53
        p[leaves[:,1]]=.68*p[leaves[:,1]]+.32*axis
        p[leaves[:,3]]=.77*p[leaves[:,3]]+.23*axis
        c[leaves[:,2]]*=.912
    ids=ids[convert]
    if not len(ids):return p,c,u,t
    stats['replacedLeaves']+=len(ids)
    a,b=p[ids[:,0]],p[ids[:,4]]
    mid=p[ids[:,3]]-p[ids[:,1]]
    side=unit(np.cross(b-a,mid))
    factor=.96 if willow else 1.135
    half=.5*mid*factor+side*rng.uniform(-.016,.016,(len(ids),1))
    extra=cards(a-.076*(b-a),b+.076*(b-a),half,c[ids].mean(1),rng)
    keep=np.ones(len(p),bool)
    keep[ids]=False
    remain=t[keep[t[:,0]]]
    assert keep[remain].all()
    t=(keep.cumsum()-1)[remain]
    return add_cards(p[keep],c[keep],u[keep],t,extra)

def trim_row(name,p,c,u,t,stats):
    """Blend seams in the survey hedges, including the brook's two banks.

    Each side of a strip consists of independent quads. Displace in metre
    space so positions duplicated for the opposite side stay coincident.
    """
    clump=groups(t,len(p))
    q=clump(4,4)
    if len(q):
        rgb=c[q].mean(1)
        quads=q[(rgb[:,1]>.93*rgb[:,0])&(rgb[:,1]>rgb[:,2]*1.35)]
        if len(quads):
            ids=quads.ravel()
            coords,undo=np.unique(p[ids],axis=0,return_inverse=True)
            undo=undo.ravel()
            color=np.column_stack([np.bincount(undo,weights=v) for v in c[ids].T])/np.bincount(undo)[:,None]
            x,y,z=coords.T
            lift=np.clip((y-.101)*2.2,0.,1.)
            edge=np.sin(x*3.86+z*4.74)+.42*np.cos(x*6.93-z*9.75)
            cloud=.07*np.sin(x*5.64+z*12.7)+.053*np.cos(x*7.11-z*3.71)
            v=coords.copy()
            v[:,1]+=edge*.018*lift
            v[:,0]+=.012*lift*np.sin(x*8.09+z*5.16)
            v[:,2]+=.012*lift*np.cos(z*8.72-x*6.17)
            p[ids]=v[undo]
            c[ids]=(color*np.array([.748,.969,1.338])*(.82+.158*lift+cloud)[:,None]+np.array([0.,.8,2.4]))[undo]
            stats['softHedgeQuads']+=len(quads)
    # Individually folded foliage has a consistent five-vertex topology.
    a=clump(5,8)
    if len(a):
        rgb=c[a].mean(1)
        a=a[(rgb[:,1]>.92*rgb[:,0])&(rgb[:,1]>rgb[:,2]*1.26)]
        if len(a):
            roots=p[a[:,0]]
            tips=p[a[:,4]]
            x,y,z=roots.T
            sculpt=(.659+.147*np.cos(56.1*x-72.4*z+11.1*y))[:,None]
            axis=roots*.47+tips*.53
            for k in [1,3]:
                p[a[:,k]]=axis+sculpt*(p[a[:,k]]-axis)
            p[a[:,2]]=.41*axis+.59*p[a[:,2]]
            p[a[:,4]]=tips+.006*unit(tips-roots)+np.array([0.,.008,0.])
            c[a]*=np.array([.809,1.002,1.28])
            c[a]+=np.array([0.,0.,1.8])
            stats['softHedgeLeaves']+=len(a)
    return p,c,u,t

def parse(data):
    magic,version,length,n,jtype=struct.unpack_from('<4sIIII',data,0)
    assert (magic,version,length,jtype)==(b'glTF',2,len(data),0x4e4f534a)
    model=json.loads(data[20:20+n])
    size,tag=struct.unpack_from('<I4s',data,20+n)
    assert tag==b'BIN\0' and size==model['buffers'][0]['byteLength']==len(data)-28-n
    return model,28+n

def build(source=Path('../native/pack/iris.bin'),dest=Path('iris84.bin')):
    assert source.resolve()!=dest.resolve()
    stats=Counter()
    with source.open('rb') as f, mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ) as data:
        model,start=parse(data)
        access=model['accessors']
        views=model['bufferViews']
        changed={}
        def array(key):
            a=access[key]; v=views[a['bufferView']]
            assert not v.get('byteStride') and not a.get('byteOffset')
            return np.frombuffer(data,dtype=DTYPES[a['componentType']],count=a['count']*WIDTH[a['type']],offset=start+v['byteOffset']).reshape(a['count'],-1).copy()
        def update(key,values,bounds=False):
            a=access[key]
            values=np.ascontiguousarray(values,dtype=DTYPES[a['componentType']]).reshape(-1,WIDTH[a['type']])
            a['count']=len(values)
            if bounds or 'min' in a or 'max' in a:
                a['min']=values.min(0).tolist()
                a['max']=values.max(0).tolist()
            b=a['bufferView']
            assert b not in changed
            changed[b]=values.tobytes()
        for node in model['nodes']:
            name=node['name']
            if not (CROWN.fullmatch(name) or name in HEDGE|CLIPPED or ROW.fullmatch(name)):continue
            prim,=model['meshes'][node['mesh']]['primitives']
            attr=prim['attributes']
            assert set(attr)<={'POSITION','COLOR_0','TEXCOORD_0'}
            p=array(attr['POSITION']).astype(np.float64)
            rgb=array(attr['COLOR_0'])
            assert np.all(rgb[:,3]==255)
            c=rgb[:,:3].astype(np.float64)
            u=array(attr['TEXCOORD_0']) if 'TEXCOORD_0' in attr else np.zeros((len(p),2))
            t=array(prim['indices']).reshape(-1,3).astype(np.int32)
            stats['candidates']+=1
            oldcount=len(t)
            lo,hi=p.min(0),p.max(0)
            rng=np.random.default_rng(840000+zlib.crc32(name.encode()))
            if name in HEDGE:
                p,c,u,t=hedge(name.startswith('far'),rng,stats)
            elif name in CLIPPED or CROWN.fullmatch(name):
                p,c,u,t=branches(name,p,c,u,t,rng,stats)
            else:
                p,c,u,t=trim_row(name,p,c,u,t,stats)
            p=p.astype('<f4')
            assert np.isfinite(p).all() and np.isfinite(c).all() and np.isfinite(u).all()
            assert len(t)<=oldcount and len(p)==len(c)==len(u)
            assert len(p)<65536 and t.max()<len(p) and t.min()>=0
            assert (p.min(0)>lo-.19).all() and (p.max(0)<hi+.19).all(), name
            area=np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1)
            assert np.min(area)>1.e-11, (name, np.min(area))
            update(attr['POSITION'],p,True)
            update(attr['COLOR_0'],np.c_[np.clip(np.rint(c),1,255),np.full(len(p),255)])
            if 'TEXCOORD_0' not in attr and np.any(u[:,0]>.004):
                attr['TEXCOORD_0']=len(access)
                access.append(dict(bufferView=len(views),componentType=5126,type='VEC2'))
                views.append(dict(buffer=0,byteLength=0))
            if 'TEXCOORD_0' in attr:update(attr['TEXCOORD_0'],u)
            update(prim['indices'],t)
            for index in [*attr.values(),prim['indices']]:
                key=access[index]['bufferView']
                view=views[key]
                off=start+view.get('byteOffset',0)
                if changed[key]!=data[off:off+view['byteLength']]:
                    stats['beforeTriangles']+=oldcount
                    stats['afterTriangles']+=len(t)
                    stats['meshes']+=1
                    break
        # V83 shares byte spans across LOD variants. Resolve aliases by
        # span, not by view index. Never overwrite a shared original span.
        original={}
        payload=[]
        size=0
        for i,v in enumerate(views):
            if i in changed:
                blob=changed[i]
                v['byteLength']=len(blob)
            else:
                old=(start+v['byteOffset'],v['byteLength'])
                if old in original:
                    v['byteOffset']=original[old]
                    continue
                original[old]=size
                blob=old
            payload.append(blob)
            v['byteOffset']=size
            size+=(v['byteLength']+3)&~3
        model['buffers'][0]['byteLength']=size
        raw=json.dumps(model,separators=(',',':'),ensure_ascii=False).encode()
        raw+=b' '*(-len(raw)%4)
        with dest.open('wb') as out:
            out.write(struct.pack('<4sIIII',b'glTF',2,28+len(raw)+size,len(raw),0x4e4f534a))
            out.write(raw)
            out.write(struct.pack('<I4s',size,b'BIN\0'))
            for item in payload:
                blob=data[item[0]:item[0]+item[1]] if isinstance(item,tuple) else item
                out.write(blob)
                out.write(b'\0'*(-len(blob)%4))
        with dest.open('rb') as result, mmap.mmap(result.fileno(),0,access=mmap.ACCESS_READ) as final:
            check,base=parse(final)
            assert check==model
            assert all(v['byteOffset']%4==0 and v['byteOffset']+v['byteLength']<=size for v in views)
            for i,blob in changed.items():
                offset=base+views[i]['byteOffset']
                assert final[offset:offset+len(blob)]==blob
        stats['byteDelta']=dest.stat().st_size-source.stat().st_size
    return dict(stats)

if __name__=='__main__':
    print(json.dumps(build(),ensure_ascii=False,indent=2))
