"""Retessellate the *existing* relief above the south entrance tray.

F206, F236, F263, F325, F353, F383 and F1413–1449 constrain the
foreshortening. The old 35.20 m map cut through two plates at its edges.
Use its own closed edge loops as constraints, without an external map,
substitute image or new coastlines. Client incline() owns the overall slope.
"""
import base64
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import Delaunay

PLATES='DKU South Gate | raised stainless continents, Pacific-centred'


def _contour(p,t):
    # Each vertical return has just one triangle with both vertices on
    # the top edge. Its partner and the horizontal underside have none.
    top=p[t,1]>.19
    indices=t[top.sum(1)==2].ravel()
    xy=p[indices[p[indices,1]>.19]][:,(0,2)]
    pos,mask=np.unique(np.round(xy,5),axis=0,return_inverse=True)
    edges=mask.reshape(-1,2)
    graph=coo_matrix((np.ones(len(edges)),edges.T),shape=(len(pos),len(pos)))
    n,group=connected_components(graph,directed=False)
    east=np.zeros(n)
    np.maximum.at(east,group,pos[:,0])
    # The left edge contains the two halves cut from Greenland and
    # Brazil, plus the island east of Greenland. These join on the right.
    west=east[group]<151.11
    pos[west,0]+=35.2
    pos[np.abs(pos[:,0]-183.66)<.00012,0]=183.66
    pos,index=np.unique(pos,axis=0,return_inverse=True)
    edges=index.ravel()[edges]
    edges=edges[edges[:,0]!=edges[:,1]]
    # Quantised duplicate vertices and the cut edge of a closing
    # triangle can be less than a millimetre apart. Merge only these
    # sub-centimetre returns before assigning a top normal.
    from scipy.spatial import cKDTree
    weld=cKDTree(pos).query_pairs(.006,output_type='ndarray')
    if len(weld):
        welds=coo_matrix((np.ones(len(weld)),weld.T),shape=(len(pos),len(pos)))
        _,cluster=connected_components(welds,directed=False)
        pos=np.stack([np.bincount(cluster,weights=x)/np.bincount(cluster) for x in pos.T],1)
        edges=cluster[edges]
        edges=edges[edges[:,0]!=edges[:,1]]
    # Drop paired edges where the old wrap seam now closes.
    lines,cnt=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
    lines=lines[cnt%2==1]
    assert np.all(np.bincount(lines.ravel())%2==0)
    x,z=pos.T
    # Central registration in the tray. The small southern island
    # stays inside the original apron and clear of the nozzle row.
    a=x-166.06
    b=z-184.824
    u=164.426+.6312*a-.0031*a*b
    v=185.027+1.009*b+.0091*a
    v[z>189.24]-=.703
    return np.stack((u,v),1),lines


def _inside(test,edge_points):
    # Even-odd scan. Sort test rows before each pass to avoid allocating
    # one (triangles x segments) matrix over the whole tray.
    order=np.argsort(test[:,1])
    x,z=test[order].T
    inside=np.zeros(len(z),bool)
    for ((a,b),(c,d)) in edge_points:
        if b==d:continue
        i,j=np.searchsorted(z,[min(b,d),max(b,d)])
        inside[i:j]^=x[i:j]<a+(z[i:j]-b)*((c-a)/(d-b))
    out=np.empty_like(inside)
    out[order]=inside
    return out


def _caps(p,lines):
    # The former caps contained needle triangles over 15 m long,
    # producing bright horizontal streaks. Keep the shoreline, insert
    # an alternating grid inside, then bisect any unmet constraint.
    z,x=np.mgrid[180.9:189.49:.214,154.16:177.84:.249]
    x[1::2]+=.1245
    extra=np.stack((x.ravel(),z.ravel()),1)
    extra=extra[_inside(extra,p[lines])]
    pos=np.vstack((p,extra))
    for _ in range(12):
        tri=Delaunay(pos).simplices
        all_edges=np.vstack((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]))
        def ids(q):return np.min(q,1)*np.int64(len(pos))+np.max(q,1)
        split=~np.isin(ids(lines),ids(all_edges))
        if not split.any():break
        e=lines[split]
        mid=np.arange(len(e))+len(pos)
        pos=np.vstack((pos,pos[e].mean(1)))
        lines=np.vstack((lines[~split],np.stack((e[:,0],mid),1),np.stack((mid,e[:,1]),1)))
    else:raise ValueError('Unresolved coast edge')
    tri=tri[_inside(pos[tri].mean(1),pos[lines])]
    # Counterclockwise in the X,Z plane looks down. Reverse for +Y.
    tri=tri[:,::-1]
    all_edges=np.vstack((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]))
    _,idx,cnt=np.unique(ids(all_edges),return_index=True,return_counts=True)
    border=all_edges[idx[cnt==1]]
    assert cnt.max()==2 and np.array_equal(np.sort(ids(border)),np.sort(ids(lines)))
    return pos,tri,border


def _head(x,z):
    # Retain the existing 25..34 cm range. Shallow changes in curvature
    # are visible throughout the lateral move. The two components have
    # unequal periods so adjacent plates do not repeat a specular stripe.
    return (.296+.022*np.sin(2.36*x+2.94*z)+.013*np.sin(4.315*z-3.154*x)+
            .009*np.cos(5.88*x+.628*z))


def _unit(p):
    return p/np.maximum(np.linalg.norm(p,axis=1,keepdims=True),1.e-12)


def plates(p,t):
    plan,cap,rim=_caps(*_contour(p,t))
    x,z=plan.T
    top=_head(x,z)
    vertices=np.stack((x,top,z),1)
    dx=(_head(x+.001,z)-_head(x-.001,z))/.002
    dz=(_head(x,z+.001)-_head(x,z-.001))/.002
    normal=_unit(np.stack((-dx,np.ones_like(x),-dz),1))
    # Give each return a flat normal. A short band below the rim has
    # a rolled normal into the top, independent of the underside.
    front,back=rim.T
    a,b=vertices[front],vertices[back]
    mid_a,mid_b=a-[0,.019,0],b-[0,.019,0]
    base=vertices.copy()
    base[:,1]=.062
    tail=np.vstack((base,a,b,mid_a,mid_b,base[front],base[back]))
    down=np.zeros_like(base)
    down[:,1]=-1.
    side=_unit(np.cross(down[front],b-a))
    norm=np.vstack((down,_unit(side+normal[front]),_unit(side+normal[back]),side,side,side,side))
    row=np.arange(len(front))+len(base)
    def segment(*indices):return np.stack([row+i*len(row) for i in indices],1)
    walls=np.vstack((cap[:,::-1],segment(1,0,2),segment(1,2,3),
                     segment(3,2,4),segment(3,4,5)))
    assert vertices[:,2].max()<189.303 and len(tail)<65535
    return ((vertices,normal,cap),(tail,norm,walls))


def register(doc,binary,put):
    node,=[n for n in doc['nodes'] if n.get('name')==PLATES]
    centre=np.asarray(node['translation'])
    scale=np.asarray(node['scale'])
    parts=doc['meshes'][node['mesh']]['primitives']
    def get(index,dtype,n):
        a=doc['accessors'][index]
        buf=doc['bufferViews'][a['bufferView']]
        assert not buf.get('byteStride')
        size=3 if a['type']=='VEC3' else 1
        assert a['componentType']==(5126 if size==3 else 5123)
        return np.frombuffer(binary,dtype,a['count']*size,
                             buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    q=parts[1]
    p=get(q['attributes']['POSITION'],'<f4',3)*scale+centre
    t=get(q['indices'],'<u2',3)
    for dst,(p,n,t) in zip(parts,plates(p,t)):
        attr=dst['attributes']
        assert set(attr)=={'POSITION','NORMAL'}
        attr['POSITION']=put(((p-centre)/scale).astype('<f4'),'VEC3',True)
        attr['NORMAL']=put(_unit(n*scale).astype('<f4'),'VEC3')
        dst['indices']=put(t.astype('<u2').ravel(),'SCALAR')


def walking_sheet(model,meta):
    """Rasterise the installed triangles at the client sole sample spacing."""
    from .daylight import geometry
    from scipy.ndimage import gaussian_filter
    _,p,t=next(triple for triple in geometry(model) if triple[0]==PLATES)
    image=np.zeros((meta['h'],meta['w']),'f')
    points=(p[:,(0,2)]-[meta['left'],meta['top']])*meta['cells']
    assert (points>=1).all() and (points<[meta['w']-1,meta['h']-1]).all()
    for face in t:
        corners=points[face]
        i,j=np.ceil(corners.min(0)).astype(int)
        a,b=np.floor(corners.max(0)).astype(int)
        if i>a or j>b:continue
        z,x=np.mgrid[j:b+1,i:a+1]
        u,v,w=corners
        dx,dz=v-u
        ex,ez=w-u
        det=dx*ez-dz*ex
        if abs(det)<1.e-10:continue
        m=((x-u[0])*ez-(z-u[1])*ex)/det
        n=((z-u[1])*dx-(x-u[0])*dz)/det
        h,k,l=p[face,1]
        pts=(m>=-.00001)&(n>=-.00001)&(m+n<=1.00001)
        image[z[pts],x[pts]]=h+(k-h)*m[pts]+(l-h)*n[pts]
    # The same sub-cell roll-off applies to the walking surface and
    # to the outline of the reflected light on the stone beneath it.
    raw=np.rint(gaussian_filter(image,.532)*500.).clip(0,255).astype('u1')
    meta['values']=base64.b64encode(raw).decode('ascii')
