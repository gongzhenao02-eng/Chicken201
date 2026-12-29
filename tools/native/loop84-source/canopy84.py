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
from flight import AB_EDGE, AB_RISE, AB_DEPTH, LIB_REACH
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

DTYPES={5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}
WIDTH={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
# The additional sparse sprays are clipped by the Web vertex shader in
# winter. These are the three existing silhouette levels of the same tree.
OCTOBER={'bare3':237,'farbare3':127,'ridgebare3':62}
CROWN=re.compile(r'(canopy|distant|horizon|ridge)[0-6]')
# Only the planted components of the old relief meshes are eligible for
# adjustment. Other scenery in a mixed batch is deliberately left alone.
ROW=re.compile(r'(?:far)?fw(?:69(?:Brook(?:Row|Bed|Tips)-?1|(?:Car|CourtRoad|Parking)Hedge|DormHedge[0-6]|BackHedge[0-3]|Shrub[0-8]|ServiceShrubs|TrackHedge[0-2])|50WalkHedge[01]|42Hedge|68QuayHedge|67DomeHedge-?1x[0-2])')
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

def remnants(name,p,c,u,t,rng,stats):
    # F035 and F353: the thinned crowns retain small groups of rusty
    # leaves around outer twig tips. Use only the original tree envelope.
    number=OCTOBER[name]
    take=np.flatnonzero((p[:,1]>2.068)&(np.linalg.norm(p[:,[0,2]],axis=1)>.33))
    roots=p[rng.choice(take,number)]
    height=rng.uniform(.29,.73,(number,1))
    if name=='ridgebare3':height*=1.27
    a=rng.uniform(0.,2*np.pi,(number,1))
    lean=rng.uniform(.12,.91,(number,1))
    axis=np.hstack([np.sin(a)*lean,1.-.74*lean,np.cos(a)*lean])
    tips=roots+axis*height
    half=np.hstack([np.cos(a),.127*np.sin(2.*a),-np.sin(a)])*height*rng.uniform(.137,.386,(number,1))
    hue=rng.uniform(0.,1.,(number,1))
    colour=np.array([74.,26.,8.])+hue*np.array([91.,73.,17.])
    v,rgb,uv,ix=cards(roots,tips,half,colour,rng)
    v=np.minimum(np.maximum(v,p.min(0)-.12),p.max(0)+.12)
    # A separate integer seed range leaves spring and winter unchanged.
    uv[:,0]+=32.
    stats['autumnSprays']+=number
    return add_cards(p,c,u,t,(v,rgb,uv,ix))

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
    c=(np.array([8.4,21.,7.7])+np.array([18.2,35.,8.7])*v[:,None])*mottling[:,None]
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
        curl=side*rng.uniform(-.083,.083,(len(q),1))*length[:,None]
        p[q[:,2]]=outer+.5*f*v+curl
        p[q[:,3]]=outer-.5*f*v-.53*curl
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

def sprays92(name,p,c,u,t,rng,stats):
    """Replace the conspicuous opaque polygons in each old crown.

    The orientations are in tree-local space, including oblique and near-
    horizontal sprays. No camera-facing transforms. Keep every bark and
    branch triangle; replace only closed connected crown components. The
    original index budget allows two to three sprays per remote cluster,
    rising to more layers at closer distances. Reverse index pairs are
    shared in the Web renderer.
    """
    clump=groups(t,len(p))
    keep=np.ones(len(p),bool)
    pieces=[]
    serial=0
    for n in (7,12,14,44):
        balls=clump(n,2*n-4)
        if not len(balls):continue
        old=p[balls]
        dye=c[balls]
        # Exclude cut wood, the stem caps and the vertical bark rings.
        ok=(old[:,0,1]<old[:,1,1])&(old[:,:,1].min(1)>.88)
        ok&=(np.ptp(old,axis=1).min(1)>.19)&(dye[:,:,1].mean(1)>1.11*dye[:,:,2].mean(1))
        if not np.any(ok):continue
        balls=balls[ok]
        old=old[ok]
        colour=dye[ok].mean(1)
        keep[balls]=False
        centre=(old.max(1)+old.min(1))*.5
        radii=np.ptp(old,axis=1)*.5
        # In the mid distance the existing branch tips outside the
        # cluster supply the last 25–40 cm of visible spread.
        gain=1.214 if n==7 else 1.244 if n==12 else 1.346 if n==14 else 1.41
        radii*=gain
        for j,(mid,rgb,r) in enumerate(zip(centre,colour,radii)):
            count=(2+j%2 if n==7 else 4 if n==12 else 5 if n==14 else 12)
            phase=rng.random()*2.*np.pi
            for k in range(count):
                a=phase+1.539*k+rng.uniform(-.169,.169)
                lean=(rng.uniform(.746,1.345) if k%3==2 else
                      rng.uniform(.187,.65)*(-1 if k%3==0 else 1))
                side=np.array([np.cos(a),0.,np.sin(a)])
                up=np.array([-np.sin(a)*np.sin(lean),np.cos(lean),np.cos(a)*np.sin(lean)])
                # Tilt of a whole branch, independent of wind flutter.
                roll=rng.uniform(-.674,.674)
                cs,sn=np.cos(roll),np.sin(roll)
                d=(cs*side+sn*up)
                v=(cs*up-sn*side)
                normal=np.cross(v,d)
                offset=normal*rng.uniform(-.39,.39) if count>3 else normal*rng.uniform(-.17,.17)
                size=rng.uniform(.817,1.046) if count>3 else rng.uniform(.958,1.062)
                quad=np.stack([-d-v,d-v,d+v,-d+v])*size
                # A lightly folded spray occludes less like a flat billboard
                # when walking past a tree. Reuse both faces of the same card.
                if name.startswith(('canopy','distant')):
                    bend=.082+.091*np.sin(phase+2.4*k)
                    quad+=np.array([1.,-1.,1.,-1.])[:,None]*normal*bend
                    quad[2:]-=.11*v
                verts=mid+(quad+offset)*r
                shade=np.clip(.944+.331*quad[:,1]+.089*quad[:,0]-.098*quad[:,2],.371,1.543)
                col=rgb[None,:]*shade[:,None]*rng.uniform(.806,1.056)
                shape=rng.integers(0,4)
                span=np.array([[.01,.0],[.99,.0],[.99,1.],[.01,1.]])
                span[:,0]+=64.+shape
                pieces.append((verts,col,span))
                serial+=1
        stats['clusterCores']+=len(balls)
    if not pieces:return p,c,u,t
    pts,col,st=map(np.vstack,zip(*pieces))
    # The level-of-detail test uses the original axis-aligned envelope.
    # Keep outer corners in that envelope without making zero-area faces.
    lower,upper=p.min(0)-.17,p.max(0)+.17
    for bound,sign in ((lower,-1.),(upper,1.)):
        delta=sign*(pts-bound)
        pts-=sign*np.where(delta>-.115,delta+.115-.115*np.tanh((delta+.115)/.115),0.)
    ids=np.arange(serial)[:,None,None]*4+np.array([[0,1,2],[0,2,3],[2,1,0],[3,2,0]])
    stay=t[keep[t[:,0]]]
    assert keep[stay].all()
    idx=(keep.cumsum()-1)[stay]
    stats['clusterSprays']+=serial
    return add_cards(p[keep],c[keep],u[keep],idx,(pts,col,st,ids.reshape(-1,3)))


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
            c[ids]=(color*np.array([.836,.984,1.19])*(.87+.135*lift+cloud*.61)[:,None]+np.array([2.,3.6,2.1]))[undo]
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

def stakes(p,c,t,stats):
    """Retain the three tied poles seen in IMG_8994/9006, and a pale trunk.

    Both instances use the same source kit. Move each foot and its metal cap
    as a unit. Keep the upper attachment and trunk finish in their own space.
    """
    subset=groups(t,len(p))
    for n,m in ((22,34),(23,35)):
        for ids in subset(n,m):
            leg=p[ids].copy()
            lo,hi=leg[:,1].min(),leg[:,1].max()
            if hi-lo<1.:continue
            foot=leg[leg[:,1]<.08].mean(0)
            top=leg[leg[:,1]>1.2].mean(0)
            f=np.clip((leg[:,1:2]-lo)/(hi-lo),0.,1.)
            axis=foot*(1.-f)+top*f
            leg[:,::2]=axis[:,::2]+.75*(leg-axis)[:,::2]-.22*foot[::2]*(1.-f)
            p[ids]=leg
            c[ids,:3]*=np.array([.71,.78,.86])
            stats['slimPoles']+=1
    for ids in subset(40,64):
        c[ids,:3]*=np.array([.53,.62,.7])
    return p,c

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
        import ab_court,entry_arcade
        with np.load('ab92.npz',allow_pickle=False) as data92:
            ab={k:data92[k] for k in data92.files}
        for node in model['nodes']:
            name=node['name']
            if name+'p' in ab or name in ab_court.TRIMS:
                prim,=model['meshes'][node['mesh']]['primitives']
                attr=prim['attributes']
                assert set(attr)=={'POSITION','COLOR_0'}
                if name+'p' in ab:
                    p,c,t=(ab[name+k] for k in 'pct')
                else:
                    p=array(attr['POSITION'])
                    t=array(prim['indices']).reshape(-1,3)
                    p,t=ab_court.retarget(name,p,t,float(ab['returnX']))
                    used,ids=np.unique(t,return_inverse=True)
                    p,c,t=p[used],array(attr['COLOR_0'])[used],ids.ravel()
                update(attr['POSITION'],p,True)
                update(attr['COLOR_0'],c)
                update(prim['indices'],t.ravel())
                continue
            if name in entry_arcade.TRIMS:
                prim,=model['meshes'][node['mesh']]['primitives']
                attr=prim['attributes']
                assert set(attr)=={'POSITION','COLOR_0'}
                p,t=entry_arcade.trim(name,array(attr['POSITION']),array(prim['indices']).reshape(-1,3))
                used,ids=np.unique(t,return_inverse=True)
                update(attr['POSITION'],p[used],True)
                update(attr['COLOR_0'],array(attr['COLOR_0'])[used])
                update(prim['indices'],ids.ravel())
                continue
            if name=='fw69Roots':
                from flight import soil
                part,=model['meshes'][node['mesh']]['primitives']
                key=part['attributes']['POSITION']
                update(key,soil(array(key)),True)
                continue
            if name in ('fw49NorthGlass','fw49LibraryBay','fw52Stairs','fw53Slot','fw49AbWells'):
                from flight import lake_front
                part,=model['meshes'][node['mesh']]['primitives']
                key=part['attributes']['POSITION']
                update(key,lake_front(name,array(key)),True)
                continue
            if name in ('fw44Sport','farfw44Sport'):
                from flight import court_lights
                part,=model['meshes'][node['mesh']]['primitives']
                key=part['attributes']['POSITION']
                update(key,court_lights(array(key),array(part['indices']).reshape(-1,3)),True)
                continue
            if name in ('fw79Hall','fw81015','fw81016','fw82017','fw82018','fw82019','fw82020','fw82022','fw82023'):
                # SC east. Shared datum for every sill, blind bracket,
                # perforated return and light, including the mixed pond kits.
                from flight import hall_height
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                p[:,1]=hall_height(p[:,1])
                from flight import SC_BAY,SC_VISION
                # Match the new glass width, excluding the separate
                # fountain hardware in 81016 and the profiles in 82020.
                if name=='fw82023':
                    p[:,0]=(p[:,0]+2.212)*(SC_VISION-.276-SC_BAY)/4.43+SC_BAY-340.493
                elif name in ('fw79Hall','fw81016','fw82020','fw82022'):
                    x0,z0={'fw79Hall':(356.51,-9.19),'fw81016':(356.517,1.013),
                           'fw82020':(356.514,-.869),'fw82022':(356.503,-9.675)}[name]
                    mask=p[:,2]+z0< -7.738
                    p[mask,0]+=(370.04-x0-p[mask,0])*(SC_VISION-342.987)/27.053
                update(key,p,True)
                continue
            if name in ('fw63Admin','fw69CornerAD','fw82082','fw81097'):
                from flight import office_face,office_band,office_level
                # Same offsets for the separate canopy drains, folded lip
                # and soffit. Fix only the AD piece of the shared door kit.
                x0,z0={'fw63Admin':(208,53),'fw69CornerAD':(206,72),'fw82082':(206.203,56.843),
                       'fw81097':(206.898,36.689)}[name]
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                x,z=p[:,0]+x0,p[:,2]+z0
                move=(x<208.831)&(z<85.)
                if name=='fw81097':
                    # The old gaskets follow the field rather than the door.
                    from flight import OFFICE_FIN,OFFICE_STEP
                    z=OFFICE_FIN+(z-29.38)*(OFFICE_STEP-OFFICE_FIN)/(44.-29.38)
                else:
                    z=office_band(z)
                p[:,2]=z-z0
                p[:,1]=office_level(p[:,1])
                p[move,0]=office_face(x[move],z[move],p[move,1],True)-x0
                update(key,p,True)
                continue
            if name=='fw82052':
                # The bridge apron pre-dates the western extension of the
                # basin. Trim the flanks and backing to the dry bridge width,
                # keeping the remaining tiles square and on the same joints.
                from flight import BASIN
                prim,=model['meshes'][node['mesh']]['primitives']
                attr=prim['attributes']
                p=array(attr['POSITION'])
                t=array(prim['indices']).reshape(-1,3)
                x=p[:,0]+123.311
                edge=119.719+5*.898
                assert edge<BASIN[0]-.18
                tile=p[:,1]>.083
                z=p[:,2]-8.913
                t=t[~np.any(tile[t] & ((x[t]>edge)|(x[t]<121.515)|(z[t]<-10.709)),axis=1)]
                p[~tile,0]=np.clip(x[~tile],121.515,edge)-123.311
                p[~tile,2]=np.maximum(z[~tile],-10.709)+8.913
                used,ids=np.unique(t,return_inverse=True)
                update(attr['POSITION'],p[used],True)
                for key in attr.keys()-{'POSITION'}:
                    update(attr[key],array(attr[key])[used])
                update(prim['indices'],ids.ravel())
                continue
            if name in ('fw44Basin','fw69PoolEdge','fw81063'):
                from flight import cc_water
                prim,=model['meshes'][node['mesh']]['primitives']
                attr=prim['attributes']
                p=array(attr['POSITION'])
                idx=array(prim['indices'])
                assert np.iinfo(idx.dtype).max>=2*len(p)-1
                update(prim['indices'],np.vstack((idx,idx+len(p))))
                update(attr['POSITION'],cc_water(name,p),True)
                for key in attr.keys()-{'POSITION'}:
                    a=array(attr[key])
                    update(attr[key],np.vstack((a,a)))
                continue
            if name=='fw68Reading':
                # F717/733/745/767. Retain the 16 bays, south return
                # and longitudinal fins above the door. The north end
                # is an open fold, detailed in axis87._library.
                from flight import LIB_SCREEN,LIB_FOLD,LIB_SOUTH,LIB_SILL
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                p[:,0]=LIB_SCREEN-123.+(p[:,0]-2.42)*(LIB_SCREEN-120.96)/6.78
                p[:,1]=LIB_SILL+(p[:,1]-.14)*((8.66-LIB_SILL)/8.52)
                p[:,2]=LIB_FOLD-68.+(p[:,2]+10.877)*(LIB_SOUTH-LIB_FOLD)/19.98
                # The old filled return and six cross panels projected
                # 61 cm past the fold after the span correction. Reject
                # those boxes by their extent, never by triangle order.
                groups=array(prim['indices']).reshape(-1,36)
                b=p[groups]+[123.,0.,68.]
                lo=b.min(1)
                cross=(b[:,:,2].max(1)<LIB_FOLD+.25)&(
                    (lo[:,2]<LIB_FOLD-.112)|(lo[:,0]<LIB_SCREEN-.09))
                assert cross.sum()==40
                # Stop the far end caps within the 0.275 m return of
                # the head. Only the originally projecting tips change.
                cap=p[:,2]>LIB_SOUTH-68.+.061
                p[cap,2]=LIB_SOUTH-68.+.061+.341*(p[cap,2]-(LIB_SOUTH-68.+.061))
                take,indices=np.unique(groups[~cross],return_inverse=True)
                for channel,k in prim['attributes'].items():
                    values=p if channel=='POSITION' else array(k)
                    update(k,values[take],channel=='POSITION')
                update(prim['indices'],indices.ravel())
                continue
            if name in ('fw63Library3','fw63Library2'):
                from flight import LIB_SCALE
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                x0=83. if name=='fw63Library3' else 85.
                if name=='fw63Library3':
                    # F700/778. The old 2.79 m porch extended beyond the
                    # shaded north glass. Keep a continuous slim cap flush
                    # with the uprights and retain all four ground benches.
                    mask=(p[:,1]>8.7)&(p[:,1]<8.92)
                    p[mask,2]*=.171
                upper=p[:,1]>9.3
                p[upper,0]=(p[upper,0]+x0-57.299)*LIB_SCALE+57.299-x0
                update(key,p,True)
                continue
            if name in ('fw63Library1','fw67Stacks1'):
                # F700-744. The tall slender fins meet the underside
                # of the cantilever behind the outer edge of the glass.
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                if name=='fw63Library1':
                    mask=(p[:,1]>8.70)&(p[:,1]<8.94)
                    p[mask,0]=.33+.451*(p[mask,0]-.33)
                    p[p[:,1]>9.3,0]+=LIB_REACH
                else:
                    # Move the two clipped hedges as whole runs before
                    # narrowing the fins. Don't move paving or portal trim.
                    indices=np.flatnonzero((p[:,0]>1.61)&(p[:,0]<3.53)&(p[:,1]<.91)&
                                          (abs(p[:,2])>5.38)&(abs(p[:,2])<14.78))
                    patches=[a for a in np.split(indices,np.flatnonzero(np.diff(indices)>1)+1)
                             if len(a)>100]
                    assert len(patches)==2
                    for row in patches:
                        p[row,0]+=(4.59 if p[row,2].mean()>0. else 3.79)
                        p[row,1]+=.142
                    mask=(p[:,1]>.076)&(p[:,1]<8.73)&(p[:,0]<1.93)
                    p[mask,0]=.223+.362*(p[mask,0]-.223)
                update(key,p,True)
                continue
            if name=='fw67Stacks3':
                # Recess the companion liners and strip lights together
                # with fw63Library3. The light fittings must remain
                # behind the new edge and above the four original benches.
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                plate=(p[:,1]>8.404)&(p[:,1]<8.668)
                p[plate,2]*=.21
                # Keep the tops and feet of the north end posts plumb.
                posts=abs(p[:,1]-8.6815)<.001
                p[posts,1]=8.685
                p[(p[:,1]>.25)&(p[:,1]<8.4)&(p[:,2]>-1.03)&(p[:,2]<-.623),2]*=.512
                p[posts,2]*=.512
                update(key,p,True)
                continue
            if name=='fw67ReadingLights':
                # The 44 bays line up with the extended north face. Keep
                # the dark return under the soffit flush at both corners.
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                upper=p[:,1]>9.
                p[upper,0]+=(p[upper,0]+90.-57.299)*LIB_REACH/65.761
                p[~upper,0]-=(p[~upper,0]+90.-57.299)*1.51/65.761
                update(key,p,True)
                continue
            if name=='fw81091':
                prim,=model['meshes'][node['mesh']]['primitives']
                key=prim['attributes']['POSITION']
                p=array(key)
                p[:,0]+=LIB_REACH
                update(key,p,True)
                continue
            if name in ('fw62East','fw82053','fw82054'):
                from flight import cc_face, CC_DELTA
                prim,=model['meshes'][node['mesh']]['primitives']
                attr=prim['attributes']
                p=array(attr['POSITION'])
                x0,z0={'fw62East':(172,-10),'fw82053':(173.877,-8.117),
                       'fw82054':(187.643,-2.416)}[name]
                panel=p[:,1]<15.5
                if name=='fw62East':
                    # Keep full-height posts plumb. Both transom heights
                    # are already set by south_east, including the returns.
                    faces=array(prim['indices']).reshape(-1,3)
                    crossing=faces[~np.all(panel[faces],axis=1)]
                    panel[np.unique(crossing)]=False
                if name=='fw82053':
                    # Keep the lower grate rigid. Upper louvres are in place.
                    p[p[:,1]<.3,0]+=CC_DELTA
                else:
                    if name=='fw82054':
                        # The new full forecourt supersedes a tiny sample
                        # diamond. Leave the actual window recesses intact.
                        ids=array(prim['indices']).reshape(-1,3)
                        small=(p[:,1]<.2)&(p[:,2]+z0> -4.)
                        ids=ids[~np.all(small[ids],axis=1)]
                        used,seq=np.unique(ids,return_inverse=True)
                        p=p[used]; panel=panel[used]
                        update(prim['indices'],seq.ravel())
                        update(attr['COLOR_0'],array(attr['COLOR_0'])[used])
                    p[panel,0]=cc_face(p[panel,0]+x0)-x0
                update(attr['POSITION'],p,True)
                continue
            if name in ('fw82069','fw66CedarSouth'):
                # F1107–1140: flush fittings within a continuous warm lining.
                # Keep the small entrance trim below the soffit unchanged.
                prim,=model['meshes'][node['mesh']]['primitives']
                if name=='fw82069':
                    pos=prim['attributes']['POSITION']
                    p=array(pos)
                    keep=p[:,1]>15.7
                    # The lighting survey has small downlights between
                    # timbers. The previous housings were larger than the
                    # slat spacing. Seat the trim on the 16.119 m face.
                    lens=keep&(p[:,1]<15.869)
                    x=np.rint(p[lens,0]/1.591)*1.591
                    z=np.where(p[lens,2]<0.,-.99,.99)
                    p[lens,0]=x+.387*(p[lens,0]-x)
                    p[lens,2]=z+.387*(p[lens,2]-z)
                    p[keep,1]=16.117+(p[keep,1]-15.765)*.18
                    update(pos,p,True)
                else:
                    key=prim['attributes']['COLOR_0']
                    rgba=array(key)
                    rgba[:,:3]=np.clip(rgba[:,:3]*[3.52,2.69,2.37],1,255)
                    update(key,rgba)
                continue
            if name=='fw81069':
                # Keep the folded end and screws on the new upper fascia.
                part,=model['meshes'][node['mesh']]['primitives']
                key=part['attributes']['POSITION']
                p=array(key)
                p[:,0]=AB_EDGE+58.+p[:,0]*.247
                p[:,1]=19.8+AB_RISE+(p[:,1]-19.8)*AB_DEPTH/.85
                update(key,p,True)
                continue
            if name=='fw82059':
                # Bolt pads at the central cross-beam. A variable lift keeps
                # all five grouped fixtures seated under the curved soffit.
                prim,=model['meshes'][node['mesh']]['primitives']
                pos=prim['attributes']['POSITION']
                p=array(pos)
                p[:,1]+=.365+AB_RISE*(np.maximum(0.,p[:,0]+1.496)/(AB_EDGE+68.82))**2
                update(pos,p,True)
                continue
            if name in ('fw68AB','fw56Academic'):
                # F895–F927. The older translucent-looking survey insert was
                # opaque and crossed every slot of the measured white roof.
                # Preserve the curved seal at the head of the glass, stone
                # coping near the island and the layered outer drip.
                prim,=model['meshes'][node['mesh']]['primitives']
                attr=prim['attributes']
                p=array(attr['POSITION'])
                if name=='fw68AB':
                    tri=array(prim['indices']).reshape(-1,3)
                    y=p[tri,1]
                    seal=np.all((np.abs(y-19.39)<.001)|(np.abs(y-19.66)<.001),axis=1)
                    keep=seal|(y.max(1)<1.)
                    assert seal.sum()>80 and keep.sum()<len(tri)
                    used,ids=np.unique(tri[keep],return_inverse=True)
                    p=p[used]
                    p[np.abs(p[:,1]-19.66)<.001,1]=19.8
                    high=p[:,1]>16.
                    p[high,2]-=ab_court.glass_shift(p[high,2]+8.)
                    update(attr['COLOR_0'],array(attr['COLOR_0'])[used])
                    update(prim['indices'],ids.ravel())
                else:
                    p[:,0]+=AB_EDGE+57.86
                    p[:,1]=19.8+AB_RISE+(p[:,1]-19.8)*AB_DEPTH/.85
                update(attr['POSITION'],p,True)
                continue
            if name in ('fwLime','fwFineTree'):
                prim,=model['meshes'][node['mesh']]['primitives']
                attr=prim['attributes']
                p=array(attr['POSITION']).astype(float)
                c=array(attr['COLOR_0']).astype(float)
                t=array(prim['indices']).reshape(-1,3)
                p,c=stakes(p,c,t,stats)
                update(attr['POSITION'],p,True)
                update(attr['COLOR_0'],np.rint(c))
                continue
            if not (name in OCTOBER or CROWN.fullmatch(name) or name in HEDGE|CLIPPED or ROW.fullmatch(name)):continue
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
            if name in OCTOBER:
                p,c,u,t=remnants(name,p,c,u,t,rng,stats)
            elif name in HEDGE:
                p,c,u,t=hedge(name.startswith('far'),rng,stats)
            elif name in CLIPPED or CROWN.fullmatch(name):
                p,c,u,t=branches(name,p,c,u,t,rng,stats)
                if CROWN.fullmatch(name):
                    p,c,u,t=sprays92(name,p,c,u,t,rng,stats)
                else:
                    # Round the clipped crown shoulders and vary growth along
                    # the rim. Identical deformation on the two visible LODs.
                    x,y,z=p.T
                    lift=np.clip((y-.98)/.48,0.,1.)
                    scale=1.+lift*(.061*np.sin(x*5.74+z*2.18)+.044*np.sin(y*7.4-z*6.17))
                    p[:,1]+=lift*(.055*np.cos(5.*x+3.*z)-.048*(x*x+z*z))
                    p[:,::2]*=scale[:,None]
            else:
                p,c,u,t=trim_row(name,p,c,u,t,stats)
            p=p.astype('<f4')
            assert np.isfinite(p).all() and np.isfinite(c).all() and np.isfinite(u).all()
            if name in OCTOBER:
                assert len(t)==oldcount+4*OCTOBER[name]
            else:
                assert len(t)<=oldcount
            assert len(p)==len(c)==len(u)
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
