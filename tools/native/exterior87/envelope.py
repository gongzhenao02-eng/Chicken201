"""Fit the academic east sunshade and lawn to the 48 s flight.

The authoring file is read-only. Replace just the indexed primitives here in
the decoded GLB. Both renderers, the reflection pass and all visual modes then
share the same openings, including at grazing angles. World metres, +z south.
"""
import numpy as np
from .flight import CC_DELTA, AB_EDGE, AB_RISE, AB_DEPTH, LIB_SCALE, office_face


def sunshade():
    # F880/F910. A joint projection of the opening corners places the
    # leading edge near the outer edge of the basin. Eight broad bays
    # follow the bowed wall. The ribs fan out as the overhang deepens.
    back=-111.196
    low,high=-56.282,72.062
    east=AB_EDGE-3.32
    hinge=-68.82
    skin,roof,soffit,blades,lights=[],[],[],[],[]

    def point(x,z,top,dy=0.):
        # The wall-side cheek is visible as a narrow dark return in
        # all three low views. Keep the lower fold and close its upper
        # edge with the same slope on the lid and the cross members.
        if top and abs(x-west(z))<1.e-5:x+=.867
        u=max(0.,(x-hinge)/(AB_EDGE-hinge))
        return (x,19.8+top*.85+u*u*(AB_RISE+top*(AB_DEPTH-.85))+dy,z)

    def slab(parts,x1,x2,z1,z2,lower=0.,upper=0.,edges=(True,True,True,True),lean=None):
        sides,lid,base=parts
        plan=[(x1(z1),z1),(x1(z2),z2),(x2(z2),z2),(x2(z1),z1)]
        b=[point(x,z,0,lower) for x,z in plan]
        t=[point(x+(lean(z) if lean else 0.),z,1,upper) for x,z in plan]
        lid.append(t)
        base.append(b[::-1])
        for i,draw in enumerate(edges):
            if draw:
                j=(i+1)%4
                sides.append([b[i],b[j],t[j],t[i]])

    def fixed(x):
        return lambda z:x
    def west(z):
        # F868–890 and 893–927. The inner bevel reaches out above the
        # shoulders. This keeps the two long slots clear of the glass.
        a=abs(z-7.89)*np.pi/63.18
        return -68.362-3.8145*np.cos(.5*a)+.8176*np.sin(a)**3
    def rib(j,n):
        return lambda z:west(z)+(east-west(z))*j/n

    def blade(j,n):
        # F893, 910, 926. The lower greys are soffits, the bright
        # faces are the lit cheeks. Fit the clear widths from their
        # junctions rather than counting the (partly occluded) blue
        # strips. Use the same satin cheek on the hidden upper edge.
        offset=(1.-(j-1)/(n-2))*(.0 if n==4 else .368)
        pivot=rib(j,n)
        def axis(z):
            return pivot(z)-offset
        def lean(z):
            return min(.684,.083+.094*(east-axis(z)))
        return lambda z:axis(z)-.264,lambda z:axis(z)+.264,lean

    main=skin,roof,soffit
    # Independent ties to the curved curtain wall resolve the bay
    # ambiguity. Transfer the measured pitch across the central axis.
    stations=(-58.6,-43.95,-30.04,-14.044,0.,14.044,30.04,43.95,58.6)
    stops=[(7.89+a+1.107,7.89+b-1.107) for a,b in zip(stations,stations[1:])]
    for i,(a,b) in enumerate(stops):
        z0=stops[i-1][1] if i else low
        z1=high if i==7 else b
        parts=4+min(i,7-i)
        for j in range(3):
            # Coarse faceting of the rolled outer panel is visible
            # against the sky. Follow the same radius on its underside.
            left=fixed(east+(AB_EDGE-east)*j/3)
            right=fixed(east+(AB_EDGE-east)*(j+1)/3)
            slab(main,left,right,z0,z1,edges=(j==0,i==7,j==2,i==0))
        for u,v in [(z0,a),(a,b)]+([(b,high)] if i==7 else []):
            slab(main,fixed(back),west,u,v,edges=(True,v==high,u==a,u==low))
            if u==a:
                for j in range(1,parts):
                    left,right,lean=blade(j,parts)
                    slab((blades,)*3,left,right,u,v,.024,-.083,(True,False,True,False),lean)
                lights.append([point(west(z)-dx,z,0,-.018) for dx,z in
                               ((.284,u+.24),(.187,u+.24),(.187,v-.24),(.284,v-.24))])
            else:
                for j in range(parts):
                    slab(main,rib(j,parts),rib(j+1,parts),u,v,edges=(False,True,False,True))
    return skin,roof,soffit,blades,lights


def reading_trim(doc,raw):
    # The two old deep shelves interrupted the unbroken lower glass seen in
    # F700 and F733. Retain the silver members as shallow caps in the top
    # third of the curtain wall. Keep the separate mechanical screen.
    node,=[n for n in doc['nodes'] if n.get('name')=='LIBTrim']
    prim,=doc['meshes'][node['mesh']]['primitives']
    a=doc['accessors'][prim['attributes']['POSITION']]
    v=doc['bufferViews'][a['bufferView']]
    assert a['componentType']==5126 and a['type']=='VEC3'
    p=np.ndarray((a['count'],3),'<f4',raw,
                 8+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4))
    b=p[:,1]
    select=(b>9.5)&(b<15.2)
    assert select.sum()==1260
    for axis,x0,x1 in ((0,57.18,123.172),(2,28.202,76.868)):
        q=p[:,axis]
        ref=np.clip(q,x0,x1)
        q[select]=ref[select]+(q[select]-ref[select])*.212
    for low,new,d in [(9.61,15.686,.417),(13.98,13.237,.492)]:
        mask=(b>low-.04)&(b<low+1.12)
        k=np.round((b[mask]-low-.026)/.2425)
        b[mask]=new+d*k+(b[mask]-low-k*.2425)*.745
    upper=p[:,1]>9.33
    p[upper,0]=57.299+(p[upper,0]-57.299)*LIB_SCALE
    a.update(min=p.min(0).tolist(),max=p.max(0).tolist())


def research(doc,binary,put):
    from .flight import WDR_HEAD,WDR_LINTEL,WDR_SCREEN_X
    def unpack(index):
        a=doc['accessors'][index]
        size={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']]
        view=doc['bufferViews'][a['bufferView']]
        dtype={5126:'<f4',5123:'<u2'}[a['componentType']]
        assert view.get('byteStride',np.dtype(dtype).itemsize*size)==np.dtype(dtype).itemsize*size
        arr=np.frombuffer(binary,dtype,size*a['count'],view.get('byteOffset',0)+a.get('byteOffset',0))
        return arr.reshape(-1,size).copy()

    def drop(node,part,k):
        attr=part['attributes']
        origin,scale=np.asarray(node['translation']),np.asarray(node['scale'])
        assert 'rotation' not in node
        p=unpack(attr['POSITION'])
        x,y,z=(p*scale+origin).T
        q=p.copy()
        if k==720:
            if y.max()<.1:return
            # The north wing already ends at two edges between the open
            # court and its two notches. Duplicate only the shared roof
            # vertices so the east roof can step down without warping.
            t=unpack(part['indices']).reshape(-1,3)
            wing=(x[t].min(1)>-9.44)&(z[t].max(1)<97.65)
            assert wing.sum() in (14,7)
            shared=np.intersect1d(t[wing],t[~wing])
            if len(shared):
                assert len(shared)==4
                for i,index in enumerate(shared):
                    t[(t==index)&wing[:,None]]=len(p)+i
                for key,a in list(attr.items()):
                    arr=unpack(a)
                    arr=np.concatenate((arr,arr[shared]))
                    if key=='POSITION':q=arr
                    else:attr[key]=put(arr,doc['accessors'][a]['type'])
                part['indices']=put(t.ravel(),'SCALAR')
            top=np.unique(t[wing])
            top=top[q[top,1]*scale[1]+origin[1]>19.]
            q[top,1]-=(19.45-WDR_HEAD)/scale[1]
        elif k in (726,777,778,780):
            # Broaden only the enclosure behind the tall west gable,
            # including each vent rail and membrane lap. Stay off the void.
            on=(x< -9.81)&(x> -24.)&(z<116.)
            q[on,0]+=(x[on]+23.67)*((WDR_SCREEN_X+10.52)/13.15)/scale[0]
        elif k in (721,722,723,761,762,763,764,768,779):
            q[:,1]-=(14.2-WDR_LINTEL)*np.clip((y-3.425)/(13.68-3.425),0.,1.)/scale[1]
        else:
            on=z<99. if k in (772,773) else np.ones(len(p),bool)
            # The glazing breaks at the existing recess. Keep the
            # doors, thresholds, railings and ground-floor tracks fixed.
            new=np.interp(y[on],[0.,4.08,11.28,16.38,19.45],[0.,4.08,9.692,14.244,WDR_HEAD])
            q[on,1]+=(new-y[on])/scale[1]
        if not np.array_equal(p,q):attr['POSITION']=put(q,'VEC3',True)

    for k in (720,721,722,723,726,*range(759,766),768,772,773,777,778,779,780):
        node=doc['nodes'][k]
        assert node['extras']['Campus group']=='09 WHU-Duke Research Institute'
        for part in doc['meshes'][node['mesh']]['primitives']:
            drop(node,part,k)


def mesh_writer(doc,appended,base=0):
    def put(data,kind,position=False):
        start=base+len(appended)
        assert start%4==0
        raw=data.tobytes()
        appended.extend(raw)
        appended.extend(b'\0'*(-len(raw)%4))
        a=dict(bufferView=len(doc['bufferViews']),componentType=5123 if kind=='SCALAR' else 5126,
               count=len(data),type=kind)
        if position:
            a.update(min=data.min(0).tolist(),max=data.max(0).tolist())
        doc['bufferViews'].append(dict(buffer=0,byteOffset=start,byteLength=len(raw)))
        doc['accessors'].append(a)
        return len(doc['accessors'])-1
    return put


def reading_wall(doc,binary,extra):
    """F746, 767 and 775 resolve 34 frame centres, including both ends.

    Keep the entrance and the other elevations. Repartition the east
    sheet only. Each original glazed light has its own pair of triangles
    and keeps its assigned material. Generate the two UV channels from
    this final grid in facades46 along with the browser address table.
    """
    from .flight import LIB_BAYS, LIB_PITCH
    by_name={n['name']:n for n in doc['nodes'] if 'name' in n}
    put=mesh_writer(doc,extra,len(binary))
    # F700/F733 and F767 cross-register the upper corner, entry and
    # reflected underside. Project only the volume above the old plinth.
    # Keep the reading room return, entrance canopy, portal and interior.
    for name,node in by_name.items():
        if name.startswith(('LIB | Upper','LIB | Crown |','LIB | Roof | membrane',
                            'LIB | Interior | columns behind','LIB | Interior | luminous reading',
                            'FD2 | 11 | Flashing cover joints')):
            assert 'rotation' not in node
            node['translation'][0]=57.299+(node['translation'][0]-57.299)*LIB_SCALE
            node['scale'][0]*=LIB_SCALE

    top=76.795
    def unpack(k):
        a=doc['accessors'][k]
        n={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
        v=doc['bufferViews'][a['bufferView']]
        ty={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        assert not v.get('byteStride')
        return np.frombuffer(binary,ty,n*a['count'],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    for label,kind in [('Upper | individually glazed curtain wall','glass'),
                       ('Upper | curtain-wall frames','frame'),
                       ('Crown | vertical screen frames','crown')]:
        node=by_name['LIB | '+label]
        origin=np.array(node['translation'])
        scale=np.array(node['scale'])
        glass=kind=='glass'
        count=new=0
        for part in doc['meshes'][node['mesh']]['primitives']:
            attrs=part['attributes']
            xyz=unpack(attrs['POSITION'])*scale+origin
            indices=unpack(part['indices']).ravel()
            # The source stores separate faces per pane and post.
            groups=indices.reshape(-1,6 if glass else 36)
            b=xyz[groups]
            delta=np.ptp(b,axis=1)
            east=b[:,:,0].min(1)>(126.4 if glass else 126.39)
            if glass:
                east&=delta[:,2]>1.47
            else:
                east&=(delta[:,1]>3.)&(delta[:,2]<.09)
            count+=int(east.sum())
            slots=np.unique(groups[east])
            if glass:
                # Compress about the south end. The clearances stay
                # under the 49 mm visible aluminium cap.
                xyz[slots,2]=top+(xyz[slots,2]-top)*32/LIB_BAYS
                copy=east&(b[:,:,2].mean(1)<29.18)
            else:
                z=xyz[slots,2]
                station=np.round((top-z)*32/48.455)
                width=.636 if kind=='frame' else .91
                xyz[slots,2]=top-station*LIB_PITCH+(z-top+station*48.455/32)*width
                if kind=='frame':
                    # Slide just the two low rails behind the clear glass.
                    y=xyz[:,1]
                    rows=((abs(y-10.518)<.04)|(abs(y-11.609)<.04))&(xyz[:,0]>126.31)
                    assert rows.any()
                    xyz[rows,0]-=.244
                # The glazing ends at a separate north corner post.
                copy=east&(b[:,:,2].mean(1)<(30. if kind=='frame' else 28.45))
            new+=int(copy.sum())
            take,back=np.unique(groups[copy].ravel(),return_inverse=True)
            if len(take):
                assert len(xyz)+len(take)<65536
                extra=xyz[take].copy()
                extra[:,2]-=LIB_PITCH
                part['indices']=put(np.r_[indices,back.ravel()+len(xyz)].astype('<u2'),'SCALAR')
                xyz=np.vstack((xyz,extra))
                for key,k in list(attrs.items()):
                    if key=='POSITION':continue
                    a=unpack(k)
                    attrs[key]=put(np.vstack((a,a[take])),doc['accessors'][k]['type'])
            attrs['POSITION']=put(((xyz-origin)/scale).astype('<f4'),'VEC3',True)
        assert (count,new)==((32*9,9) if glass else (32 if kind=='frame' else 33,1)),(label,count,new)


def register(doc,binary):
    by_name = {n['name']:n for n in doc['nodes'] if 'name' in n}
    # The three lawns end together before the paved forecourt. Keep
    # the eastern grove in place, using the east ends of both walks as
    # scale references (F797/816/840/867, F986/1016/1046).
    from .flight import QUAD_HALF,QUAD_END,QUAD_DEPTH
    for title,east in (('middle',QUAD_END-QUAD_DEPTH*.5),('south',13.145),('north',12.619)):
        n=by_name['Academic Quad | '+title+' lawn']
        assert abs(n['translation'][0]-n['scale'][0]+36.289)<.01
        # These are the infill slabs in holes in the original ground
        # skin. Preserve support up to the paving at x=-36.289. Bind
        # the pavement/turf boundary to QUAD_WEST in the site map.
        n['translation'][0]=.5*(east-36.289)
        n['scale'][0]=.5*(east+36.289)
        if title=='middle':n['scale'][2]*=QUAD_HALF/15.512
    # A single large paving quad started 9 m inside the grass. Keep its east
    # corner tied to the existing plaza and the short return at the bench.
    paving=by_name['Academic Avenue | north and south joints']
    assert abs(paving['translation'][0]-70.52)<.001
    paving['translation'][0]=(122.04+28.278)/2
    paving['scale'][0]=(122.04-28.278)/2

    edge=by_name['AB | Roof | leading edge panel joints']
    edge['translation'][0]+=AB_EDGE+57.86
    edge['translation'][1]=19.8+AB_RISE+(edge['translation'][1]-19.8)*AB_DEPTH/.85
    edge['scale'][1]*=AB_DEPTH/.85

    appended=bytearray(binary)
    put=mesh_writer(doc,appended)

    # Carry the lower seal and its end plate with the recessed eastern
    # pavilion glass. Neither the west sill nor the deck edge moves.
    from pavilion69 import END,EAST_GLASS
    for part in ('sill and seal','lower anchor plates'):
        n=by_name['OC | Water | Glazing | '+part]
        item,=doc['meshes'][n['mesh']]['primitives']
        attr=item['attributes']
        acc=doc['accessors'][attr['POSITION']]
        buf=doc['bufferViews'][acc['bufferView']]
        assert acc['componentType']==5126 and buf.get('byteStride',12)==12
        xyz=np.frombuffer(binary,'<f4',acc['count']*3,
                          buf.get('byteOffset',0)+acc.get('byteOffset',0)).reshape(-1,3).copy()
        east=xyz[:,0]*n['scale'][0]+n['translation'][0]>-191.
        assert east.sum()==(24 if part=='sill and seal' else 48)
        xyz[east,0]-=(END-EAST_GLASS)/n['scale'][0]
        attr['POSITION']=put(xyz,'VEC3',True)

    from .relief import register as continents
    continents(doc,binary,put)
    research(doc,binary,put)
    from . import graduate
    graduate.shell(doc,binary,put)
    from .north_yard import roofs
    roofs(doc)
    from .dining import west as dining_west
    dining_west(doc,put)
    from .employee_courts import roof_datums
    roof_datums(doc,binary,put)
    from .entry_arcade import shell
    shell(doc,binary,put)

    # South entrance in F1088/95/1106 and the upward move from
    # F1107 through F1140. Extend the upper wings only, at the south end.
    from .flight import IB_EAST,IB_WEST
    for name,length,add in (
        ('East laboratory wing with slit windows',37.872,IB_EAST),
        ('West lecture wing',40.502,IB_WEST),
        ('FD2 | 03 | Stone head and plinth reveals',40.558,IB_WEST)):
        n=by_name[name]
        assert 'rotation' not in n
        n['scale'][2]*=1.+add/length
        n['translation'][2]+=add*.5

    # F1088–1106. The plant screen starts above the short pair of
    # high windows. Preserve its rear wall and the edge at the atrium.
    plant=by_name['West stepped plant floor']
    shift=3.126
    plant['translation'][0]+=shift*.5
    plant['scale'][0]*=1.-shift/17.358

    # F060, F093 and F1067. Register all three surfaces of the existing
    # podium with the glazed end bay, without touching the stair landing.
    from .ab_court import SETBACK,glass_shift
    from .flight import BAY_SETBACK
    node=by_name['Lake terrace podium']
    for part in doc['meshes'][node['mesh']]['primitives']:
        attr=part['attributes']
        a=doc['accessors'][attr['POSITION']]
        buf=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and buf.get('byteStride',12)==12
        p=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
        x=p[:,0]*node['scale'][0]+node['translation'][0]
        assert np.any(x< -170.)
        p[x< -170.,0]+=BAY_SETBACK/node['scale'][0]
        z=p[:,2]*node['scale'][2]+node['translation'][2]
        p[z>71.51,2]-=SETBACK/node['scale'][2]
        attr['POSITION']=put(p.astype('<f4'),'VEC3',True)

    # Southeast glass bay F868/880/890. Move the glass, internal
    # floors and structure together. The stone jamb remains on the
    # established planting line, creating the visible deep reveal.
    for i in (166,*range(182,187),191):
        node=doc['nodes'][i]
        assert node['name'].startswith(('AB | ','Bowed east atrium')) and 'rotation' not in node
        for part in doc['meshes'][node['mesh']]['primitives']:
            attr=part['attributes']
            a=doc['accessors'][attr['POSITION']]
            buf=doc['bufferViews'][a['bufferView']]
            assert a['componentType']==5126 and buf.get('byteStride',12)==12
            p=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
            z=p[:,2]*node['scale'][2]+node['translation'][2]
            p[:,2]-=glass_shift(z)/node['scale'][2]
            attr['POSITION']=put(p,'VEC3',True)
    for name in ('Limestone frame east pier','Limestone frame west pier','Limestone frame south lintel'):
        node=by_name[name]
        node['translation'][2]-=SETBACK*.5
        node['scale'][2]*=(.894+SETBACK)/.894
        if name.endswith('lintel'):
            node['translation'][1]-=.176
            node['scale'][1]*=.748/1.1

    # F1178, F1233 and F1294. The rear box on the east roof follows
    # the low roof. Trim only the west end of the high roof, with
    # its coping and the two bands above the glazing.
    from . import sports_west
    from .flight import SC_JOINT,SC_RISE
    n=by_name['Projecting perimeter fascia']
    x0=223.34
    n['translation'][0]=.5*(x0+SC_JOINT+sports_west.TAKE)
    n['scale'][0]=.5*(SC_JOINT-x0-sports_west.TAKE)
    n=by_name['West hall roof volume']
    assert abs(n['translation'][0]+n['scale'][0]-SC_JOINT)<.002
    n['translation'][0]+=.5*sports_west.TAKE
    n['scale'][0]-=.5*sports_west.TAKE
    by_name['Roof enclosure 1391-542']['translation'][1]-=SC_RISE
    # Shorten the continuous coping and shadow joint. New open-ended
    # sectors are emitted with the corresponding roof panels in hall69.
    for i in (260,261):
        node=doc['nodes'][i]
        assert node['name'].startswith(('SC | Roof | slim folded','FD2 | 12 | Facade head'))
        parts,=doc['meshes'][node['mesh']]['primitives']
        attr=parts['attributes']
        a=doc['accessors'][attr['POSITION']]
        buf=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and buf.get('byteStride',12)==12
        p=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
        origin=np.asarray(node['translation'])
        scale=np.asarray(node['scale'])
        xyz=p*scale+origin
        x,y,z=xyz.T
        # The high coping at 25.55 is a different set of four strips.
        lower=y<25.
        # A pair of short caps on the eastern end can follow the wing.
        # All longitudinal seams are shortened at their two open ends.
        size=24 if i==260 else 20
        east=np.repeat(x.reshape(-1,size).min(1)>381.43,size)
        assert east.sum()==(24 if i==260 else 40)
        y[east]-=SC_RISE
        x[lower&~east]=x0+(x[lower&~east]-x0)*(SC_JOINT-x0)/(381.56-x0)
        x+=sports_west.offset(x)
        attr['POSITION']=put(((xyz-origin)/scale).astype('<f4'),'VEC3',True)

    # F623, F640, F657. Along the south face of 15A one projecting
    # case to the west and five to the east flank the glazed stair. Their
    # shadows extend about a third of an opening. Keep the window plane,
    # rear return and all ground-floor entrances where surveyed. Extend
    # just the front loops of the existing 6 x 4 cases and drip edges.
    n=by_name['15A | projecting limestone window cases']
    for part,count in zip(doc['meshes'][n['mesh']]['primitives'],(192,192,192,96),strict=True):
        attr=part['attributes']
        a=doc['accessors'][attr['POSITION']]
        buf=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and buf.get('byteStride',12)==12
        xyz=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
        x,_,z=(xyz*n['scale']+n['translation']).T
        lip=(z>-71.34)&(x>212.)&(x<240.8)&((x<216.1)|(x>223.))
        assert lip.sum()==count
        xyz[lip,2]+=.607/n['scale'][2]
        attr['POSITION']=put(xyz,'VEC3',True)

    # F623–657 and F1294/1344/1354–1410. A and D have two taller
    # screens above the east courts. Anchor the backing on the deck,
    # extend the actual slats, and leave the centre of each well open.
    from .flight import A_SCREEN_TOP, D_SCREEN_TOP
    tops={578:A_SCREEN_TOP,618:D_SCREEN_TOP}
    for roof,trim,x0 in [(578,585,224.1),(618,625,222.)]:
        factor=(tops[roof]-23.05)/1.55
        screen=doc['nodes'][roof]
        assert screen['name'].startswith('Screened roof plant 3')
        screen['scale'][1]*=factor
        screen['translation'][1]=23.05+factor*(screen['translation'][1]-23.05)
        slats=doc['nodes'][trim]
        assert slats['name'].endswith('roof plant louver slats')
        for part in doc['meshes'][slats['mesh']]['primitives']:
            attr=part['attributes']
            a=doc['accessors'][attr['POSITION']]
            buf=doc['bufferViews'][a['bufferView']]
            assert a['componentType']==5126 and buf.get('byteStride',12)==12
            q=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
            x,y,z=slats['translation']
            sx,sy,sz=slats['scale']
            selected=q[:,0]*sx+x>x0
            assert selected.any() and (~selected).any()
            h=q[selected,1]*sy+y
            q[selected,1]=(23.05+factor*(h-23.05)-y)/sy
            attr['POSITION']=put(q,'VEC3',True)

    # F1354–1410. The top beyond the mechanical louver is open, with
    # low roof plant behind it. Recess the existing top polygon alone,
    # retaining the surrounding screened outline, jogs and side faces.
    for i in (576,577,578,598,599,600,616,617,618,670,671,672):
        node=doc['nodes'][i]
        assert node['name'].startswith('Screened roof plant ')
        mesh=doc['meshes'][node['mesh']]
        cap,=[p for p in mesh['primitives'] if doc['materials'][p['material']]['name']=='Aerial']
        attr=cap['attributes']
        a=doc['accessors'][attr['POSITION']]
        buf=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and buf.get('byteStride',12)==12
        p=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
        assert np.ptp(p[:,1])<.001
        recess=tops[i]-23.244 if i in tops else 1.356
        p[:,1]-=recess/node.get('scale',[1.,1.,1.])[1]
        attr['POSITION']=put(p,'VEC3',True)

    # F733: clear height below the first row of horizontal silver caps.
    # Stop the intermediate floor at the face of the podium. An old
    # strip of unpainted slab used to mask the mirror in the overhang.
    floor=by_name['LIB | Interior | slabs and warm wall depth']
    for part in doc['meshes'][floor['mesh']]['primitives']:
        key=part['attributes']['POSITION']
        a=doc['accessors'][key]
        buf=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and buf.get('byteStride',12)==12
        p=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
        scale=floor['scale'];offset=floor['translation']
        x=p[:,0]*scale[0]+offset[0];y=p[:,1]*scale[1]+offset[1]
        keep=(y>8.73)&(y<9.14)
        new=np.where(y>11.,57.299+(x-57.299)*LIB_SCALE,np.where(keep,np.minimum(x,121.52),x))
        p[:,0]=(new-offset[0])/scale[0]
        part['attributes']['POSITION']=put(p,'VEC3',True)

    # The old threshold and soffit joint were authored separately from
    # the two lobby pull bars. Move the east pair and seat the upper
    # joint against the soffit. A 36 mm strip otherwise hangs in air.
    seam=by_name['FD2 | 13 | Soffit panel joints']
    for part in doc['meshes'][seam['mesh']]['primitives']:
        attr=part['attributes']
        a=doc['accessors'][attr['POSITION']]
        buf=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and buf.get('byteStride',12)==12
        p=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
        scale=np.array(seam['scale'])
        xyz=p*scale+seam['translation']
        east=abs(xyz[:,0]-179.28)<.026
        high=east&(xyz[:,1]>3.2)
        assert east.sum()==40 and high.sum()==20
        p[east,0]+=CC_DELTA/scale[0]
        p[high,1]+=(11.223-3.351)/scale[1]
        p[high,2]+=(np.interp(xyz[high,2],[-10.673,-7.646],[-10.163,-7.523])-xyz[high,2])/scale[2]
        attr['POSITION']=put(p,'VEC3',True)

    # One mesh contains hardware for both the west and east lobbies.
    # Copy just the position streams so shared UV and normal views survive.
    entry=by_name['CC | Entry | recessed glazing and pull bars']
    for part in doc['meshes'][entry['mesh']]['primitives']:
        attr=part['attributes']
        a=doc['accessors'][attr['POSITION']]
        buf=doc['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and buf.get('byteStride',12)==12
        p=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).copy()
        shift=p[:,0]*entry['scale'][0]+entry['translation'][0]>150.
        assert shift.any() and (~shift).any()
        p[shift,0]+=CC_DELTA/entry['scale'][0]
        attr['POSITION']=put(p,'VEC3',True)

    # F454, F582, F1158. Narrow the individually modelled limestone
    # fronts and return depth while retaining their course and edge seals.
    # Keep the original door recess, head and the ends of all three banks.
    from .flight import (OFFICE_FIN,OFFICE_PITCH,OFFICE_RETURN,
                         office_band,office_level)
    for name,node in by_name.items():
        upper=name.startswith(('AD | North field | tall fins','AD | North field | lower continuations'))
        lower=name.startswith('AD | Central lower screen | short fins')
        end=name.startswith('AD | South end | mid-height fins')
        returns=name.startswith(('AD | West | stepping horizontal returns',
                                 'AD | North field | broad jamb',
                                 'AD | South end | solid end pier'))
        if not (upper or lower or end or returns):continue
        mesh=doc['meshes'][node['mesh']]
        origin=np.asarray(node['translation'])
        scale=np.asarray(node['scale'])
        for prim in mesh['primitives']:
            attr=prim['attributes']
            a=doc['accessors'][attr['POSITION']]
            buf=doc['bufferViews'][a['bufferView']]
            assert a['componentType']==5126 and buf.get('byteStride',12)==12
            v=np.frombuffer(binary,'<f4',a['count']*3,buf.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
            p=v*scale+origin
            # F1158. Match the measured intervals of all three banks.
            # Remove the surplus lower continuation and the end fin that
            # stood inside the stone end pier. Never touch the thresholds.
            if returns:
                p[:,2]=office_band(p[:,2])
            else:
                start,pitch=(27.45,1.51875) if upper else ((55.98,1.45636) if lower else (72.16,1.47))
                slot=np.rint((p[:,2]-start)/pitch)
                if 'lower continuations' in name or end:
                    ai=doc['accessors'][prim['indices']]
                    bi=doc['bufferViews'][ai['bufferView']]
                    assert ai['componentType']==5123 and ai['count']%3==0
                    faces=np.frombuffer(binary,'<u2',ai['count'],bi.get('byteOffset',0)+ai.get('byteOffset',0)).reshape(-1,3)
                    use=slot[faces].max(1)<(11 if upper else 8)
                    assert use.any() and not use.all()
                    prim['indices']=put(faces[use].ravel(),'SCALAR')
                delta=p[:,2]-(start+pitch*slot)
                if upper:
                    p[:,2]=OFFICE_FIN+slot*OFFICE_PITCH+delta*.742
                elif lower:
                    p[:,2]=55.98+slot*(OFFICE_RETURN-.108-55.98)/11.+delta*.674
                else:
                    p[:,2]=OFFICE_RETURN+.163+slot*1.482+delta*.668
            p[:,1]=office_level(p[:,1])
            p[:,0]=office_face(p[:,0],p[:,2],p[:,1])
            attr['POSITION']=put(np.asarray((p-origin)/scale,dtype='<f4'),'VEC3',True)
    # The canopy is a short recessed lip in the backlit frame. Leave its
    # step and the glazed inner door in their original positions.
    e=by_name['AD | Entry | thin projecting canopy']
    e['translation'][0]=210.47+(e['translation'][0]-210.47)*.59
    e['scale'][0]*=.59
    l=by_name['AD | Entry | recessed canopy light']
    l['translation'][0]=210.47+(l['translation'][0]-210.47)*.59

    # The raised joint patch formerly extended onto the lawn and
    # bisected the walk. F1158 shows a continuous slate walk here.
    walk=by_name['AD | Entry | staggered forecourt joints']
    walk['scale'][0]*=(202.228-198.581)/(202.228-194.56)
    walk['translation'][0]=.5*(202.228+198.581)
    walk['translation'][1]-=.044

    skin,roof,soffit,blades,lights=sunshade()
    for name,parts in [
        ('Projecting white roof with open sunshade bays',(skin,roof,soffit)),
        ('AB | Roof | transverse open-bay baffles',(blades,)),
        ('AB | Roof | recessed warm strips',(lights,))
    ]:
        node=by_name[name]
        mesh=doc['meshes'][node['mesh']]
        node['translation']=[0.,0.,0.]
        node['scale']=[1.,1.,1.]
        for part,blocks in zip(mesh['primitives'],parts,strict=True):
            faces=np.asarray(blocks,dtype='<f4')
            normal=np.cross(faces[:,1]-faces[:,0],faces[:,2]-faces[:,0])
            lengths=np.linalg.norm(normal,axis=1)
            assert lengths.min()>1.e-5 and len(faces)*4<65536
            normal=np.repeat(normal/lengths[:,None],4,axis=0)
            p=faces.reshape(-1,3)
            uv=p[:,(0,2)]-.5*normal[:,(0,2)]
            indices=np.arange(len(faces))[:,None]*4+[0,1,2,0,2,3]
            attrs=part['attributes']
            attrs['POSITION']=put(p,'VEC3',True)
            attrs['NORMAL']=put(normal,'VEC3')
            for key in ['TEXCOORD_0','TEXCOORD_1']:
                if key in attrs:
                    attrs[key]=put(uv,'VEC2')
            part['indices']=put(indices.astype('<u2').ravel(),'SCALAR')
            # The white folded soffit is a painted metal, not granite flags.
            if blocks is soffit:
                part['material']=mesh['primitives'][0]['material']
    # Surface revisions share the post-registration coordinate system.
    # Do this after research(), the AB canopy and the courtyard changes.
    from . import academic1227, east1227, homes1227, quad1227, residence_court
    for survey in (academic1227, east1227, homes1227, quad1227, residence_court):
        survey.reshape(doc,appended)
    return bytes(appended)
