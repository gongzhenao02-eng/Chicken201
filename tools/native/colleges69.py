"""Exterior of the residence courts. Survey coordinates are east and south.

The angled study bays, inset entry doors and low red glass rooms have
different depths. Place the shoes and the tubes in the *bay* coordinates.
All dimensions are visual estimates from the exterior sequences.
"""
from math import pi, sin, cos
import numpy as np


def stream(doc, extra, array, elements=False):
    """Append only the changed stream. Accessors in the source are shared."""
    array=np.ascontiguousarray(array,dtype='<u2' if elements else '<f4')
    width=1 if elements else array.shape[1]
    data=array.reshape(-1,width)
    extra.extend(bytes(-len(extra)%4))
    doc['bufferViews'].append(dict(buffer=0,byteOffset=doc['buffers'][0]['byteLength']+len(extra),
                                   byteLength=data.nbytes,target=34963 if elements else 34962))
    extra.extend(data.tobytes())
    ix=len(doc['accessors'])
    doc['accessors'].append(dict(bufferView=len(doc['bufferViews'])-1,byteOffset=0,
        componentType=5123 if elements else 5126,type='SCALAR' if elements else 'VEC'+str(width),
        count=len(data),min=data.min(axis=0).tolist(),max=data.max(axis=0).tolist()))
    return ix


def supports(doc,extra,bays,flight=False):
    # 3814 to 3827 and 3903. The splay is greatest in side elevation.
    # The two tubes merge at the shoe, clear of the glass and its track.
    steel=len(doc['materials'])
    satin=[.388,.409,.419,1.] if flight else [.368,.296,.211,1.]
    doc['materials'].append(dict(name='Residence | satin stainless tube',doubleSided=True,
        pbrMetallicRoughness=dict(baseColorFactor=satin,metallicFactor=.74,roughnessFactor=.35),
        extras={'DKU facade finish':'brushed-metal'}))
    for unit,(x,z,t,w) in bays.items():
        suffix='ABCDEFGH'.index(unit[-1])
        for foot in (False,True):
            name=('FD2 | '+unit+' | Support foot connection collars' if foot
                  else 'Inclined courtyard bay supports'+(f'.{suffix:03d}' if suffix else ''))
            node,=[v for v in doc['nodes'] if v.get('name')==name]
            assert sum(o.get('mesh')==node['mesh'] for o in doc['nodes'])==1
            assert 'rotation' not in node and 'matrix' not in node
            pos=[]; normals=[]; uv=[]; indices=[]
            def place(u,y,d):
                return np.array((u*cos(t)+d*sin(t),y,d*cos(t)-u*sin(t)))
            def tube(base,top,radius,steps=24):
                delta=top-base
                axis=delta/np.linalg.norm(delta)
                a=np.cross(axis,[0,0,1])
                a/=np.linalg.norm(a)
                b=np.cross(axis,a)
                k=len(pos)
                for j in range(steps):
                    angle=j*2*pi/steps
                    n=a*cos(angle)+b*sin(angle)
                    for h,p in enumerate((base,top)):
                        pos.append(p+radius*n)
                        normals.append(n)
                        uv.append((j/steps,h))
                    i=k+2*j
                    u=k+2*((j+1)%steps)
                    indices.extend((i,u,i+1,i+1,u,u+1))
                for i in range(1,steps-1):
                    indices.extend((k,k+2*i+2,k+2*i,k+1,k+2*i+1,k+2*i+3))
            for q in (-1,1):
                u=q*(w*.5-.89)
                if foot:
                    tube(place(u,.037,-.837),place(u,.115,-.837),.344)
                    tube(place(u,.106,-.837),place(u,.139,-.837),.291)
                    continue
                for j in (-1,1):
                    base=place(u+j*q*.034,.087,-.837+j*.041)
                    top=place(u+j*q*.443,4.362,-.837+j*1.231)
                    tube(base,top,.226)
                    tube(base*.045+top*.955,top,.242)
            prim,=doc['meshes'][node['mesh']]['primitives']
            node.update(translation=[x,0,z],scale=[1,1,1])
            prim.update(attributes=dict(POSITION=stream(doc,extra,pos),NORMAL=stream(doc,extra,normals),
                                        TEXCOORD_0=stream(doc,extra,uv)),
                        indices=stream(doc,extra,indices,True),material=steel)


# Open bays measured in sequence, including the wing returns. Trade the
# original *outer* ground storey for a sheltered edge, not a row of
# opaque patches over the same glass. Each tuple is west, east, north, south.
# Leave the entrances at the sides of the student rooms in the middle.
OPEN={
    # 3922–3940. The low glazed room under the stone wing terminates
    # before the wrap-around corner and the view through to court A/B.
    'A':((158.48,166.06,-101.35,-71.13),(166.06,173.829,-101.35,-86.03),
         (179.07,187.807,-86.317,-71.13),(238.03,252.233,-94.45,-85.956)),
    # 3736, 3829, 3888–3893. End of the projecting three-by-three wing.
    'B':((248.13,263.536,-137.413,-102.227),),
    # 3860–3882. A turn past the stair to a path through the planting.
    'C':((250.186,265.196,-177.433,-153.312),),
    # 3785–3804. A second line of columns turns the corner, beyond the
    # service recess. Cut the full west return up to the entrance jamb.
    'D':((158.37,161.716,-225.22,-203.431),
         (159.317,172.533,-204.201,-195.733),
         (161.624,187.19,-209.643,-203.721),
         (174.64,183.973,-223.462,-209.43),
         (235.284,250.71,-198.373,-188.414),
         (235.238,239.381,-207.856,-198.033)),
    # 3943–3963. Keep both entrances and the blue stair on the street.
    'E':((108.447,121.495,-80.094,-64.302),(121.495,136.429,-77.35,-64.303),
         (121.277,136.571,-95.533,-87.403),(93.634,99.84,-69.818,-64.319),
         (42.913,57.569,-80.172,-64.252)),
}


def source_reader(doc,raw,offset):
    def read(index):
        a=doc['accessors'][index]
        view=doc['bufferViews'][a['bufferView']]
        size={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
        typ=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
        return np.ndarray((a['count'],size),typ,raw,offset+view.get('byteOffset',0)+a.get('byteOffset',0),
                          (view.get('byteStride',size*typ.itemsize),typ.itemsize))
    return read


def openings(doc,raw,offset,extra):
    """Trim paired vertical quads at the edges of the open bays.

    Work before pane registration. The glass compiler expects four
    independent corners per lite. Split along the horizontal axis, carrying
    normals and UVs with their vertices. Do not touch the floor or ceiling.
    """
    read=source_reader(doc,raw,offset)
    for node in doc['nodes']:
        name=node.get('name','')
        if name.startswith('Ground-floor common rooms'):
            tag='ABCDEFGH'[int(name.split('.')[1]) if '.' in name else 0]
        elif name.startswith('15') and name[3:]==' | ground-level curtain wall':
            tag=name[2]
        else:continue
        if tag not in OPEN:continue
        assert 'rotation' not in node and 'matrix' not in node
        scale=np.array(node.get('scale',[1.,1.,1.]))
        origin=np.array(node.get('translation',[0.]*3))
        for p in doc['meshes'][node['mesh']]['primitives']:
            attrs=p['attributes']
            parts={key:read(j) for key,j in attrs.items()}
            world=parts['POSITION']*scale+origin
            if np.ptp(world[:,1])<.01:continue
            # Recess the common room only after the end opening has
            # clipped both corners of each continuous ribbon. Adjusting
            # a single end in the original strip would skew the glazing.
            court=tag=='D' and np.any((world[:,0]>248.84)&(world[:,2]<-198.08))
            faces=read(p['indices']).reshape(-1,6)
            # Map the original winding back onto each of the new pieces.
            corners=[]; order=[]
            for face in faces:
                unique,index=np.unique(face,return_inverse=True)
                assert len(unique)==4
                corners.append(unique)
                order.append(index)
            corners=np.array(corners)
            order=np.array(order)
            pts=world[corners]
            lo=pts.min(1);hi=pts.max(1)
            sections=[]
            for j,(mn,mx) in enumerate(zip(lo,hi)):
                axis=0 if mx[0]-mn[0]>mx[2]-mn[2] else 2
                cross=2-axis
                centre=(mn[cross]+mx[cross])*.5
                i0,i1=mn[axis],mx[axis]
                pieces=[(i0,i1)]
                for l,r,b,f in OPEN[tag]:
                    if not ((l<centre<r) if cross==0 else (b<centre<f)):continue
                    left,right=(l,r) if axis==0 else (b,f)
                    if left>=i1 or right<=i0:continue
                    retained=[]
                    for start,end in pieces:
                        if end<=left or start>=right:
                            retained.append((start,end))
                            continue
                        if start<left-.022:retained.append((start,left))
                        if end>right+.022:retained.append((right,end))
                    pieces=retained
                for start,end in pieces:sections.append((j,axis,start,end))
            if not court and len(sections)==len(faces) and all(a==lo[j,i] and b==hi[j,i] for j,i,a,b in sections):continue
            assert sections,name
            rows=[s[0] for s in sections]
            ids=corners[rows]
            new=pts[rows].copy()
            for k,(j,i,left,right) in enumerate(sections):
                if left==lo[j,i] and right==hi[j,i]:continue
                t=(new[k,:,i]-lo[j,i])/max(.00001,hi[j,i]-lo[j,i])
                new[k,:,i]=left+(right-left)*t
            if court:
                x=new[:,:,0]
                z=new[:,:,2]
                edge=(z<-198.08)&(z>-224.843)&(x>248.84)
                x[edge]=np.interp(x[edge],[248.84,250.255,250.6],[248.84,249.282,249.627])
            assert len(new)*4<65536
            for key,values in parts.items():
                if key=='POSITION':
                    out=(new-origin)/scale
                else:out=values[ids]
                attrs[key]=stream(doc,extra,out.reshape(-1,out.shape[-1]))
            idx=order[rows]+4*np.arange(len(rows))[:,None]
            p['indices']=stream(doc,extra,idx,True)


# Rectangles meet along the actual end-wall jogs. Do not extend the
# soffit over the grass beyond an end wall. The clearance to the old
# upper storey floor is the thickness of the opaque backing.
SLABS={
 'E':((108.447,121.497,-79.819,-64.697),(121.497,134.932,-77.35,-64.697),
      (134.932,135.62,-77.35,-71.012),(121.494,136.23,-95.206,-87.403),
      (93.634,99.84,-69.818,-64.697),(43.99,56.89,-79.952,-64.697),
      (43.134,43.99,-79.952,-72.677)),
 'A':((158.854,173.574,-101.012,-86.383),(159.498,166.06,-86.383,-77.605),
      (160.141,166.06,-77.605,-71.529),(179.07,187.67,-86.126,-71.529),
      (238.03,251.968,-94.016,-86.31)),
 'B':((248.514,262.996,-120.43,-110.211),(250.412,261.58,-110.211,-102.591),
      (248.132,262.996,-136.23,-120.43)),
 'C':((250.487,264.559,-176.921,-168.885),(250.5,264.56,-168.885,-168.104),
      (250.713,263.659,-159.429,-153.744),(250.519,263.659,-161.69,-159.429),
      (250.519,264.561,-168.104,-161.69)),
}
# 3814, 3829, 3860, 3882 and 3942–46. Cylindrical piers behind
# the existing street-side row. The metre-wide openings are kept free.
PIERS={
 'E':((109.581,-71.686),(115.718,-71.686),(121.55,-71.686),(127.87,-71.686),
      (133.628,-71.686),(109.598,-78.777),(115.718,-78.777),(120.273,-78.777),
      (133.642,-65.892),(133.648,-76.209),(122.771,-88.696),(122.771,-94.014),
      (128.579,-94.014),(134.92,-94.014),(134.92,-88.696),
      (45.37,-66.06),(45.37,-72.437),(45.37,-78.658),(50.66,-78.658),(55.767,-78.658),
      (55.767,-72.437)),
 'A':((166.647,-99.673),(172.26,-99.673),
      (160.335,-93.453),(166.647,-93.453),(172.26,-93.453),
      (160.615,-87.556),(172.26,-87.556),(161.116,-81.272),(161.21,-73.036),
      (180.202,-84.881),(186.693,-84.881),(180.202,-78.138),(186.693,-78.138),
      (239.228,-92.777),(245.382,-92.777),(250.794,-92.777),(250.794,-87.639)),
 'B':((249.731,-117.435),(249.731,-111.531),(251.816,-103.882),(256.07,-103.882),
      (260.217,-103.882),(255.949,-111.514),(261.679,-111.514),(261.679,-117.565),
      (255.949,-117.565),(249.731,-123.815),(255.949,-123.815),(261.679,-123.815),
      (249.731,-129.286),(255.949,-129.286),(261.679,-129.286),
      (249.731,-134.95),(254.877,-134.95),(262.036,-135.347)),
 'C':((251.793,-175.546),(257.469,-175.546),(263.321,-175.546),
      (251.793,-169.43),(263.321,-169.43),(251.793,-163.757),(252.061,-158.151),(257.447,-158.151),
      (262.337,-158.151),(252.061,-154.981),(257.447,-154.981),(262.337,-154.981)),
}


def roof(s,l,r,b,f,panel=False):
    from survey_parts52 import box
    x,z=(l+r)*.5,(b+f)*.5
    w,h=r-l,f-b
    box(s,'171918',x,4.215,z,w,.198,h)
    box(s,'8f8c83',x,.016,z,w,.031,h)
    if panel:
        # The outer canopy has a dark louvre. Further in, the reverse
        # shot in 3882 shows flat pale panels terminating at a white wall.
        n,m=round(w/.955),round(h/1.365)
        for i in range(n):
            for j in range(m):
                box(s,'aaa69b',l+(i+.5)*w/n,4.069,b+(j+.5)*h/m,w/n-.014,.102,h/m-.014)
        return
    # Thin louvres read against the shadow above and terminate on a rail.
    count=max(1,round(w/.204))
    for i in range(count):
        u=l+(i+.5)*w/count
        box(s,'313334',u,4.06,z,.041,.151,h-.034)
    for t in (b+.026,f-.026):box(s,'575653',x,4.078,t,w,.183,.052)
    for t in (l+.027,r-.027):box(s,'3b3e3f',t,4.078,z,.051,.183,h)


def pier(s,x,z):
    s.disk('aaa9a3',x,2.02,z,.314,4.04,n=24)
    for y,r,h,c in ((.07,.333,.14,'81817c'),(.151,.322,.021,'565b59'),
                    (3.958,.339,.091,'737674'),(4.026,.351,.056,'3e4142')):
        s.disk(c,x,y,z,r,h,n=24)


def return_wall(s,x,z,nx,nz,width,doors=()):
    from survey_parts52 import Plane,joints
    a=Plane(s,x,z,nx,nz)
    joints(a,0,.011,.032,width,4.212,.178,'4a4a47',7,max(1,round(width/.975)))
    # 3838/3882. Plain utility leaves, one wider pair and a single leaf.
    for start,w,count in doors:
        a(start,1.225,.086,w+.079,2.431,.071,'252626')
        for j in range(count):
            u=start+((j+.5)/count-.5)*w
            a(u,1.222,.135,w/count-.016,2.347,.056,'d7d7cf')
            a(u,2.242,.204,.218,.061,.038,'9f9f98')
            a.line('aaa9a2',(u-.111,2.272,.223),(u-.161,2.38,.223),.012)
            a.line('a5a49c',(u-.161,2.38,.223),(u+.039,2.395,.191),.012)
            side=1 if j==0 else -1
            a(u+side*(w/count*.5-.097),1.069,.189,.066,.08,.058,'84847e')


def undercroft(S,put):
    from survey_parts52 import Plane,curtain,box
    for tag,areas in SLABS.items():
        s=S()
        for rect in areas:
            roof(s,*rect,panel=(tag=='C' and rect[2]>-160.) or (tag=='A' and rect[2]<-100.))
        for x,z in PIERS[tag]:pier(s,x,z)
        if tag=='E':
            return_wall(s,108.448,-72.277,1,0,15.386)
            return_wall(s,128.549,-77.35,0,1,14.337,((-2.106,1.418,2),(-.448,.942,1)))
            return_wall(s,128.863,-87.402,0,-1,14.809)
            return_wall(s,121.49,-78.583,-1,0,2.58)
            return_wall(s,96.737,-69.817,0,1,6.277)
            return_wall(s,93.632,-67.238,1,0,5.257)
            return_wall(s,99.84,-67.233,-1,0,5.268)
            return_wall(s,56.89,-72.277,-1,0,15.373)
            return_wall(s,50.181,-79.956,0,1,14.239,((-3.748,1.614,2),))
        elif tag=='A':
            # F623, 640 and 657. The uninterrupted glazed stair bay lies
            # east of the red lounge. Its outer jambs land in the stone
            # piers between the former four-storey window stacks.
            glass=Plane(s,219.964,-71.536,0,1)
            curtain(glass,0,.217,6.866,4,[.166,4.307,8.991,13.681,18.367,23.016],'afb7b1')
            for side in (-1,1):
                glass(side*3.445,11.569,.105,.086,22.992,.403,'a5a598')
                glass(side*3.402,11.561,.328,.029,22.986,.036,'e4e4da')
            glass(0,23.061,.12,7.019,.104,.482,'deded7')
            for y in (4.307,8.991,13.681,18.367):
                glass(0,y-.043,.27,6.837,.167,.042,'343b39')
            # North end of A seen first across the paving in 3838 and
            # then from the west in 3922. The two white service leaves
            # sit at the back of the overhang, not on the lawn edge.
            return_wall(s,162.567,-99.852,0,-1,6.549,((-.934,1.447,2),(1.309,.936,1)))
            # Light exposed aggregate ends at the planted strip and the
            # walkway. No new path along the west side of the wall.
            box(s,'c2bfb7',162.406,.028,-100.803,8.424,.074,1.974)
            box(s,'94918b',162.723,.068,-101.746,2.087,.008,.015)
            return_wall(s,159.322,-96.578,-1,0,6.631)
            return_wall(s,162.567,-93.29,0,1,6.549)
            return_wall(s,165.821,-96.578,1,0,6.631)
            for z in (-97.737,-95.17):
                g=Plane(s,159.32,z,-1,0)
                g(0,1.407,.148,1.134,2.794,.176,'b8b8ad')
                curtain(g,0,.245,.885,1,[.197,2.057,2.663])
            return_wall(s,166.059,-78.824,-1,0,14.694)
            return_wall(s,169.811,-86.071,0,-1,7.596)
            return_wall(s,179.073,-78.827,1,0,14.698)
            return_wall(s,187.681,-78.818,-1,0,14.677)
            return_wall(s,245.005,-86.293,0,-1,14.106,((1.493,1.503,2),))
            return_wall(s,238.047,-90.154,1,0,7.87)
            # The dark granite core stops short of both pillar lines.
            return_wall(s,167.817,-96.321,-1,0,5.315,((-.958,1.539,2),(1.12,.924,1)))
            return_wall(s,169.375,-96.321,1,0,5.315)
            return_wall(s,168.589,-93.694,0,1,1.588)
            return_wall(s,168.589,-98.948,0,-1,1.588)
        elif tag=='B':
            return_wall(s,248.13,-128.329,1,0,15.826,((.165,1.673,2),))
        else:
            return_wall(s,250.519,-164.141,1,0,9.531)
            return_wall(s,257.229,-159.429,0,1,13.088,((-1.854,1.49,2),(-.416,.927,1)))
            from survey_parts52 import joints
            joints(Plane(s,250.712,-156.548,1,0),0,.011,.032,5.791,4.212,.178,'aeada4',6,7)
        l,r,b,f=areas[0]
        put('fw69Undercroft'+tag,s,(l+r)*.5,(b+f)*.5,55)


# 3922–28 and 3941. Facing the east side of E the slit is on the
# left, facing the west side of A it is on the right. The red metal
# frames stop one floor short of the parapet. Coordinates follow the
# original side returns. Openings in each affected bay are replaced as
# whole lights, not hidden behind a second layer of glazing.
ENDS={
    'A':(159.395,-77.483,-1.,-80.327,-71.537),
    'E':(135.705,-71.267,1.,-74.118,-64.705),
}


def end_panes(doc,raw,offset,extra):
    read=source_reader(doc,raw,offset)
    for node in doc['nodes']:
        name=node.get('name','')
        if name[:3] not in ('15A','15E') or name[3:] not in (
                ' | projecting limestone window cases',' | satin frames and glazing'):continue
        tag=name[2]
        scale=np.array(node.get('scale',[1.]*3));origin=np.array(node.get('translation',[0.]*3))
        assert 'rotation' not in node and 'matrix' not in node
        for p in doc['meshes'][node['mesh']]['primitives']:
            attrs=p['attributes']
            parts={k:read(j) for k,j in attrs.items()}
            xyz=parts['POSITION']*scale+origin
            x,y,z=xyz.T
            if tag=='A':
                from trackside69 import JOINT
                cut=(x>JOINT['A'])|((x>159.06)&(x<160.36)&(z>-77.53)&(z<-71.73))
                # Whole units only. Test the original, unwelded triangle
                # stream below so no partial sash or reveal is orphaned.
                cut|=(x>216.45)&(x<223.46)&(z>-72.91)&(z<-70.21)
                # 3838. The short north return is solid except for
                # the vertical shadow slot over the service entrance.
                cut|=(x>158.87)&(x<173.526)&(z<-99.8)
                # The two narrow window columns left of the stair keep
                # their opening lights, jambs and drip edges together.
                side=(x>159.06)&(x<159.67)&(z>-86.32)&(z<-77.68)
                xyz[side,2]=-86.383+(z[side]+86.383)*.69
                parts['POSITION']=(xyz-origin)/scale
            else:
                cut=(x>134.69)&(x<135.95)&(z>-74.158)&(z<-64.873)
            if not cut.any():continue
            triangles=read(p['indices']).reshape(-1,3)
            remove=cut[triangles]
            assert not np.any(remove.any(1)!=remove.all(1)),name
            ids,local=np.unique(triangles[~remove.any(1)],return_inverse=True)
            assert len(ids)<65536
            for k,v in parts.items():attrs[k]=stream(doc,extra,v[ids])
            p['indices']=stream(doc,extra,local,True)


def end_reveals(flat):
    for key,v in flat.items():
        if not key.startswith('fwFineReveal'):continue
        v[:]=[row for row in v if not (
            216.45<row[0]<223.46 and -72.91<row[2]<-70.21 or
            159.06<row[0]<160.36 and -77.53<row[2]<-71.73 or
            134.69<row[0]<135.95 and -74.158<row[2]<-64.873 or
            158.87<row[0]<173.526 and -101.5<row[2]<-99.8)]
    wide=flat['fwFineReveal11x11']
    narrow=flat['fwFineReveal7x11']
    for row in wide[:]:
        x,y,z,size,angle=row
        if 159.06<x<159.67 and -86.32<z<-77.68:
            narrow.append([x,y,round(-86.383+(z+86.383)*.69,3),size,angle])
            wide.remove(row)


def stair_end(S,put,flat):
    from survey_parts52 import Plane,curtain,joints
    end_reveals(flat)
    # Seen from 3837 to 3839, with the same pair of doors as 3922.
    # The right half projects farther over the service path. A full
    # depth return on either side of the strip meets the sealed head.
    s=S()
    a=Plane(s,164.602,-101.012,0,-1)
    for left,right,depth,cols in ((-8.976,-.653,.372,7),(.653,5.774,1.104,5)):
        u=(left+right)/2
        joints(a,u,4.303,depth,right-left,18.741,depth+.109,'d2d1ca',23,cols)
        a(u,4.324,.5*depth,right-left,.138,depth+.053,'999891')
        a(u,23.067,.5*depth,right-left,.083,depth+.05,'999b9b')
        for i in range(1,23):
            a(left+.006 if left>0 else right-.006,4.303+18.741*i/23,.5*depth,.018,.018,depth,'888984')
    curtain(a,0,.104,1.318,1,[4.371,8.816,13.51,18.163,22.955],'585e5e')
    for h in (8.866,13.563,18.249):a(0,h,.247,1.316,.195,.056,'495556')
    a(0,22.983,.178,1.339,.157,.611,'717575')
    put('fw69StairNorthA',s,164.602,-101.012,38)
    for tag,(x,z,n,b,f) in ENDS.items():
        s=S();a=Plane(s,x,z,n,0)
        # A full return closes the offset between the end face and the
        # last side bay. The bottom bears directly on the slab.
        u=((b+f)*.5-z)*-n
        joints(a,u,4.304,.028,f-b,18.743,.819,'dddcd4',20,7)
        a(u,4.325,-.279,f-b,.091,.642,'b0aea4')
        for j in range(4):
            a(u,8.991+4.686*j,.035,f-b,.024,.018,'777772')
        # The 3941 corner has the narrow slot above the near jamb.
        # Mirror the asymmetric slot on A, as in 3925.
        curtain(a,-1.194*n,.084,1.106,1,[18.126,20.338,23.001],'656966')
        a(-1.194*n,20.371,.164,1.083,.393,.056,'4d5659')
        curtain(a,1.109*n,.106,1.944,2,[19.284,21.823,22.05],'747978')
        for q in (-1,1):
            a(1.109*n+q*1.052,20.661,.299,.158,3.045,.544,'bdbeb9')
            a(1.109*n,20.661+q*1.441,.299,2.263,.162,.542,'d9d8cf')
        # Stairwell curtain. Through the four vertical lights the landing
        # edges line up with the neighbouring floor slabs.
        width=5.494
        bottom=4.982
        top=18.153
        curtain(a,0,.121,width-.81,4,[5.301,7.031,8.926,11.171,13.598,15.644,17.869],'495256')
        for i in (8.961,13.639):
            a(0,i,.252,width-.79,.416,.044,'515d61')
            a(0,i+.167,.289,width-.784,.029,.027,'707978')
        for q in (-1,1):
            v=q*(width*.5-.222)
            a(v,(top+bottom)/2,.346,.447,top-bottom,.809,'8a2329')
            a(v,(top+bottom)/2,.759,.448,top-bottom,.034,'ba2736')
            a(v-q*.202,(top+bottom)/2,.424,.043,top-bottom-.79,.665,'6b2329')
            for j in range(1,12):
                a(v,bottom+(top-bottom)*j/12,.779,.444,.016,.012,'64222a')
        for q,h in ((1,top-.23),(-1,bottom+.23)):
            a(0,h,.345,width-.88,.461,.815,'882328')
            a(0,h,.757,width-.885,.463,.039,'b22834')
            a(0,h-q*.218,.429,width-.891,.033,.656,'70232c')
            for i in range(3):a((i-1)*1.151,h,.781,.015,.456,.012,'722328')
        put('fw69StairEnd'+tag,s,x,z,38)
