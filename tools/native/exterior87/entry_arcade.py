"""Visitor pavilion. F325–383 cross-check both cuts F562–598 and 599–622.

The seven front posts sit at successive *half* bays, one under each
rafter. A single post picks up the far end beyond the large clear span.
The western corner, stairs, planting and gate share the same axes.
"""
import numpy as np

if __package__:
    from . import sports_west
else:
    import sports_west

PITCH=3.06132
FIRST=213.68224
LAST=FIRST+6*PITCH
END=FIRST+12*PITCH
POST_Z=144.513
CAP=1.192
DOOR=214.61
DELTA=DOOR-217.41
GLASS=222.826
WALL=240.126
TRIM=217.78
SILL=.507
NORTH=119.766
# DKU square, 00:01.75–00:04.25. The open centre spans eleven bays.
# Leave the full-length rafters and their bearing lines in place. The
# matching east ends are batched with the roof profiles in east1227.
OPEN_START,OPEN_END=18,58
WEST_STOP=FIRST-.06


def level(y):
    # Keep the interior floor. The canopy is just above the door head.
    return np.interp(y,[0.,.5,.685,3.12,3.43,5.45,6.27,7.16,8.],
                        [0.,.5,.685,3.234,3.572,6.093,6.953,7.16,8.])


def posts(x):
    # Survey68 trimmed the two left-hand shoes at the old second column.
    # Remap each remaining connection to its own bay without squeezing it.
    u=np.rint((x-207.5596)/(2.*PITCH))
    return x-207.5596-u*2.*PITCH+FIRST+np.where(u>6.5,12.,u)*PITCH


def shore(doc,raw):
    # Work in the packed position view. Preserve both material channels,
    # normals, plate fasteners, soffit shadows and instancing metadata.
    removed=0
    for name in ('Pergola','Arrival'):
        node,=[n for n in doc['nodes'] if n.get('name')==name]
        prim,=doc['meshes'][node['mesh']]['primitives']
        a=doc['accessors'][prim['attributes']['POSITION']]
        v=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and a['type']=='VEC3' and 'translation' not in node
        p=np.ndarray((a['count'],3),'<f4',raw,
                     8+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4))
        x,y,z=p.T
        if name=='Arrival':
            x[x>220.]+=FIRST+.486-226.1
            y[x>FIRST]*=.856
            z[x>FIRST]+=1.623
        else:
            # The 107 narrow east-west blinds and 16 full-span rafters
            # are already in this batch. Two older overlapping arrays in
            # the base asset blocked all sky in a low view along the walk.
            blade=(abs(x-207.4975)<.002)|(abs(x-253.7225)<.002)
            assert blade.sum()==107*28
            span=(abs(z-114.713)<.002)|(abs(z-146.607)<.002)
            assert span.sum()==16*60
            joint=~blade&~span&((y<7.20)|(abs(y-7.128)<.006))&(z>144.)
            x[joint]=posts(x[joint])
            y[y<.35]+=CAP-.172
            z[span&(z<120.)]=NORTH
            # Keep the first and last blade inboard of the steel ends.
            step=(143.90-120.123)/106.
            k=np.rint((z[blade]-117.506)/((143.90-117.506)/106.))
            assert k.min()==0 and k.max()==106
            z[blade]=120.123+k*step+(z[blade]-117.506-k*((143.90-117.506)/106.))*2.106
            y[blade]=7.58+(y[blade]-7.314)*1.356
            # Each slat has its own end cap, so shorten both the top
            # and underside without breaking the closed end polygons.
            cut=120.123+(OPEN_END+.5)*step
            x[blade&(z>130.561)&(z<cut)&(x>230.)]=WEST_STOP
            # Positions 0–46 are the retained near-mesh IDs, 47–106
            # remain in this batch. Every intermediate blade occurs once.
            index=doc['accessors'][prim['indices']]
            view=doc['bufferViews'][index['bufferView']]
            assert index['componentType']==5123
            t=np.frombuffer(raw,'<u2',index['count'],8+view.get('byteOffset',0)+index.get('byteOffset',0)).reshape(-1,3)
            rest=t[~(blade&(z<130.561))[t].all(1)]
            removed=len(t)-len(rest)
            assert removed>0 and removed%47==0
            t[:len(rest)]=rest
            index['count']=rest.size
        a.update(min=p.min(0).tolist(),max=p.max(0).tolist())
    return removed


def shell(doc,binary,put):
    def stream(i):
        a=doc['accessors'][i]
        b=doc['bufferViews'][a['bufferView']]
        dtype={5126:'<f4',5123:'<u2'}[a['componentType']]
        width={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']]
        assert b.get('byteStride',np.dtype(dtype).itemsize*width)==np.dtype(dtype).itemsize*width
        return np.frombuffer(binary,dtype,a['count']*width,b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,width)

    nodes=doc['nodes']
    assert nodes[461]['name']=='Rounded perimeter arcade'
    assert nodes[470]['name']=='VC | South glass | mullions'
    for j in range(6):
        # Keep all 106 near-mesh identities within the existing LOD
        # group. The westernmost and easternmost batches each carry two
        # columns. Neither of the two retired transform nodes is revived.
        n=nodes[381+j]
        assert n['name'].startswith('Curved steel arcade post')
        n['translation'][0]=FIRST+(j+1)*PITCH
        if j not in (0,5):continue
        prim,=doc['meshes'][n['mesh']]['primitives']
        attr=prim['attributes']
        size=len(stream(attr['POSITION']))
        for name,index in list(attr.items()):
            src=stream(index)
            duplicate=src.copy()
            if name=='POSITION':
                duplicate[:,0]+=(-PITCH if j==0 else 6*PITCH)/n['scale'][0]
            attr[name]=put(np.vstack((src,duplicate)),'VEC2' if src.shape[1]==2 else 'VEC3',name=='POSITION')
        ids=stream(prim['indices']).ravel()
        prim['indices']=put(np.r_[ids,ids+size].astype('<u2'),'SCALAR')
    for i in range(387,487):
        n=nodes[i]
        assert n['extras']['Campus group']=='08 Visitor Center'
        if i==483:
            n['translation'][0]+=FIRST+.486-226.1
            n['translation'][1]*=.856
            n['scale'][1]*=.856
            n['translation'][2]+=1.623
            continue
        if i in (434,435,436,464,466,477,484,485):continue
        origin=np.array(n['translation'])
        scale=np.array(n['scale'])
        for prim in doc['meshes'][n['mesh']]['primitives']:
            attr=prim['attributes']
            p=stream(attr['POSITION'])*scale+origin
            x,y,z=p.T
            if 387<=i<=433:
                # Shading continues at a common pitch across the join.
                z[:]=120.123+(i-387)*(143.90-120.123)/106.+(z-z.mean())*1.015
                y[:]=7.58+(y-7.29)*.699
                if OPEN_START<=i-387<=OPEN_END:
                    x[x>230.]=WEST_STOP
            elif 437<=i<=452:
                # The narrow raised caps are visible across the top in
                # F325, F353 and F382; the underside carries the I beams.
                z[:]=NORTH+(z-114.7205)*(146.607-NORTH)/(146.386-114.7205)
                y[:]=7.566+(y-7.32)*1.004
                x[:]=origin[0]+(x-origin[0])*1.214
            elif i in (467,468):
                x[:]=.5*(204.75+FIRST-.312)+(x-216.99)*(FIRST-.312-204.75)/9.15
                y[:]=.007+y*.125/.13
                z[:]=144.125+(z-138.72)*.375/.46
            elif i==478:
                # The inside shoe and the one at the far end are the
                # same section. One was collapsed by an earlier trim.
                a=p.reshape(2,24,3)
                a[0]=a[1]
                for row,u,h in zip(a,(FIRST,END),(CAP,.429)):
                    row[:,0]=u+(row[:,0]-249.)*.78
                    row[:,1]*=h/.56
                    row[:,2]+=.051
            elif i==479:
                x[:]=(FIRST+LAST)*.5+(x-236.20)*(LAST-FIRST+.574)/29.
                z[:]=146.237+(z-144.5)*1.444
                y[:]=.006+(y-.025)*.406
            elif i==480:
                plates=p.reshape(8,24,3)
                plate=plates[-1].copy()
                for j,elem in enumerate(plates):
                    elem[:]=plate
                    elem[:,0]+=(FIRST+j*PITCH if j<7 else END)-250.414
            elif i in (481,482):
                x[:]=(204.75+FIRST-.312)*.5+(x-218.)*.784
                z[:]=145.934+(z-142.70)*.725
                y[:]+=.039
            elif i==461:
                # A complete former arch has 300 triangles. Resample
                # just that span six times and transform its normals.
                src=stream(prim['indices']).reshape(7,300,3)[2]
                used,order=np.unique(src,return_inverse=True)
                section=p[used].copy()
                section[:,0]=(section[:,0]-219.805)*.5
                section[:,1]=7.27+(section[:,1]-7.27)*.781
                p=np.vstack([section+[FIRST+k*PITCH,0.,0.] for k in range(6)])
                for key in ('NORMAL','TEXCOORD_0'):
                    channel=stream(attr[key])[used].copy()
                    if key=='NORMAL':
                        channel*=np.array([2.,1./.781,1.])
                        channel/=np.maximum(1.e-7,np.linalg.norm(channel,axis=1,keepdims=True))
                    attr[key]=put(np.tile(channel,(6,1)),'VEC3' if key=='NORMAL' else 'VEC2')
                ids=np.arange(6)[:,None]*len(used)+order.ravel()
                prim['indices']=put(ids.astype('<u2').ravel(),'SCALAR')
            elif i==486:
                x[:]=posts(x)
                y[:]+=np.where(x>240.,.397,CAP-.009)
            elif i in (462,463):
                # Preserve the opaque end and all individual courses,
                # including the narrow west reveal. Remove the old
                # opaque backing across the glazed corner and doorway.
                assert len(p)%24==0
                centres=p.reshape(-1,24,3).mean(1)
                back=(centres[:,0]<214.21)&(centres[:,2]>135.988)
                if back.any():
                    src=stream(prim['indices']).reshape(-1,3)
                    ids=src[~back[src//24].any(1)]
                    assert len(ids)>0
                    prim['indices']=put(ids.ravel(),'SCALAR')
                south=(z>135.783)&(x>219.)
                x[south]=np.interp(x[south],[220.58,224.72,245.63,249.38],
                                             [TRIM,GLASS,WALL,249.38])
                # The four end fins occupy the north half of the
                # west return only (F562, 582 and 598). Keep the
                # corner open through the last two full panes.
                if i==463:
                    row=centres[:,0]<211.61
                    west=row & (centres[:,2]<129.61)
                    stripes=p.reshape(-1,24,3)
                    a=stripes[west]
                    a[:,:,2]=122.52+(a[:,:,2]-122.52)*.754
                    stripes[west]=a
                y[:]=level(y)
            elif i in (469,470,471):
                main=x>222.
                x[~main]+=DELTA
                x[main]=GLASS+(x[main]-224.72)*(WALL-GLASS)/(245.63-224.72)
                if i==470:
                    # The outer catches are narrow aluminium caps.
                    m=p.reshape(-1,24,3)[:,:,0]
                    mid=m.mean(1,keepdims=True)
                    m[:]=mid+(m-mid)*.713
                    z[:]=136.236+(z-136.236)*.697
                if i==471:
                    r=p.reshape(-1,24,3)[:,:,1]
                    mid=r.mean(1,keepdims=True)
                    r[:]=mid+(r-mid)*.347
                y[:]=level(y)
            elif 472<=i<=475:
                x[:]+=DELTA
                if i==474:
                    x[x<DOOR]-=.978
                    x[x>DOOR]-=.529
                    z[z>137.]+=.118
                y[:]=level(y)
            else:
                assert i in (*range(453,461),465,476)
                y[:]=level(y)
            attr['POSITION']=put(np.asarray((p-origin)/scale,dtype='<f4'),'VEC3',True)


TRIMS={'fw48Bay08':(223.319,129.396),'fw68Arrival':(214.,136.),
       'fw48Bay15F':(66.035,-124.168),'fw48Bay15G':(107.95,-151.379),
       'fw48Bay15B':(224.131,-133.264),'fw48Bay15C':(227.691,-163.013),
       'fw59GalleryB':(175.,-136.31),'fw59GalleryC':(177.,-153.74),
       'fw52C':(229.78,-153.74),
       'fw81100':(215.986,134.97),'fw82087':(212.368,133.436),
       'fw48Bay14':(-17.558,-68.57),**sports_west.HARDWARE}


def trim(name,p,t):
    a,b=TRIMS[name]
    off=np.array([a,0.,b])
    q=p+off
    x,y,z=q.T
    if name in sports_west.HARDWARE:
        sports_west.trim(name,x,t)
    elif name.startswith('fw59Gallery'):
        # The original canopies continue beyond the low study rooms to
        # the track. Keep the last piers (including the stepping walk).
        start=248.13 if name=='fw59GalleryB' else 246.823
        t=t[x[t].max(1)>start]
        x[:]=np.maximum(start,x)
    elif name=='fw52C':
        # 3867: retain signed board, planted pockets, mat, door hardware,
        # lamp and head. Exchange only the old blue infill for clear panes.
        depth=p[t,2]
        pane=np.zeros(len(t),bool)
        # The clear leaves have separate full-height backing plates.
        for a0,a1 in ((.0515,.1545),(.165,.225),(.2935,.3665),(.400,.442)):
            pane|=np.all((abs(depth-a0)<.0001)|(abs(depth-a1)<.0001),axis=1)
        assert 0<pane.sum()<len(t)
        t=t[~pane]
        assert not ((np.ptp(p[t,0],axis=1)>.3)&(np.ptp(p[t,1],axis=1)>1.1)&
                    (p[t,2].max(1)<.46)).any()
    elif name=='fw48Bay15C':
        if __package__:
            from .east_court import media_front
        else:
            from east_court import media_front
        t=media_front(z,t)
    elif name in ('fw48Bay15F','fw48Bay15G','fw48Bay15B'):
        # Each vestibule batch owns three doors on different elevations.
        # Remove only the court-facing assembly (including its opaque
        # inner doors), now part of the recessed, glazed entrance.
        old={'fw48Bay15F':z< -131.,'fw48Bay15G':z> -146.,'fw48Bay15B':z< -141.}[name]
        assert old.any() and not old.all() and (old[t].any(1)==old[t].all(1)).all()
        t=t[~old[t].any(1)]
    elif name=='fw48Bay08':
        x[z>131.]+=DELTA
        # The old shallow entry under the canopy is buried by the
        # raised landing. Lift the recessed mat and its threshold grille.
        approach=z>131.
        y[approach]=np.interp(y[approach],[-.01,.08,.105,.248,.51,2.717,4.],
                                           [.397,.496,.512,.603,.739,3.209,4.14])
        high=approach&(y>.57)
        # Locate the two catches over the actual aluminium jambs.
        x[high]=DOOR+(x[high]-DOOR)*.774
        z[high]-=.341
    elif name=='fw48Bay14':
        # Both complete door assemblies share this batch. The south door
        # stays in place. Translate the full west surround and threshold
        # by the same distance as its contact plane, as one rigid piece.
        from graduate import shift,WEST_DOOR_Z
        west=x< -17.
        assert west.sum()==2280 and (west[t].any(1)==west[t].all(1)).all()
        x[west]+=shift(WEST_DOOR_Z)
    elif name=='fw68Arrival':
        # Preserve the four staggered west blades and all western glass.
        # The two old south panes now intersect the double doors.
        boxes=t.reshape(-1,12,3)
        assert len(boxes)==78
        # Retire whole glass sections and their backing, including
        # the two return faces. A centroid test leaves half a rear panel
        # in front of the recessed left door when viewed head on.
        sections=np.arange(len(boxes))
        use=(sections<37)|(sections==38)|(sections==39)|(sections>=62)
        # The visible transition at x=500 (F582) is the southern
        # edge of the fourth white fin, not the end of the glazing.
        # Extend the glass and its sill, move the four fins as units.
        # Use groups in the source mesh, before pruning the old doors.
        blades=np.unique(boxes[62:74])
        returns=np.unique(boxes[74:76])
        glass=np.unique(boxes[:37])
        assert len(blades)==12*24 and len(returns)==48
        z[blades]-=2.124
        z[glass]=136.27+(z[glass]-136.27)*(136.27-127.443)/(136.27-129.56)
        z[returns]=136.27+(z[returns]-136.27)*(136.27-127.318)/(136.27-129.38)
        t=boxes[use].reshape(-1,3)
        y[:]=level(y)
    elif name=='fw81100':
        # Return the channel drain at the foot of the new flight.
        m=z>139.
        x[m]-=7.754
        z[m]+=5.123
        lip=(z>136.312)&(y<.716)&~m
        x[lip]=210.461+(x[lip]-210.461)*.658
        y[:]=level(y)
    else:
        y[:]=level(y)
        # One short transom above each fixed sidelight. Pull the outer
        # edges back into the shallow glazing rebate.
        front=z>136.29
        right=front&(x>212.785)
        x[right]+=3.485
        x[front&~right]+=.138
        z[front]-=.149
        y[front]-=.178
    return q-off,t


def register(data):
    # Keep room id, interior anchors and stable public targets. This is
    # a change of the exterior sill only; never shift the north door.
    key='door:visitor-center-south-1ak4hgq'
    d=next(r for r in data['doors'] if r['id']==key)
    u,v,e,s=data['anchor']
    k=data['meterScale']
    cx=u+(DOOR-e)*k
    dx=cx-d['sill']['x']
    assert abs(dx-DELTA*k)<.001
    for field in ('sill','outside','trigger','worldSill'):
        d[field].update(x=cx,east=DOOR)
    d['localAnchor'][0]=DOOR
    for field in ('center','min','max'):
        d['model'][field][0]+=dx
    d['model']['max'][1]=3.23401
    for r in data['targets'].values():
        if key in (r.get('doors') or ()) and abs(r.get('x',0.)-cx+dx)<.005:r['x']=cx
    for r in data['scenes']['campus']['boxes']['638c89']:
        if abs(r[0]-217.41)<.001 and abs(r[2]-136.754)<.001:
            r[0]=DOOR
            r[1]=.525
    # Preserve the stable pair of gathering positions away from the passage.
    for q,x in zip(d['slots'],[209.285,219.317],strict=True):
        q['x']=round(u+(x-e)*k)


def clearance(grid,xx,zz):
    # These two stamp bands formerly blocked the central walk under the
    # canopy although the low hedge has been moved outside the steps.
    grid[np.ix_((zz>140.44)&(zz<143.7),(xx>217.86)&(xx<241.78))]=1
    grid[np.ix_((zz>143.555)&(zz<147.963),(xx>FIRST-.52)&(xx<LAST+.56))]=0
    grid[np.ix_((zz>144.042)&(zz<145.27),(abs(xx-END)<.534))]=0
