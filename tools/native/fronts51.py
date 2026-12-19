"""Exterior panel schedule in metres, read from the public side.

A frame line is not evidence of a swinging leaf. Record the narrow side
windows and moving lights separately. Sliding tracks and handing are visual
estimates. A glazed bank does not add or remove a gameplay destination.
"""
from panels52 import (SILVER, CAP, SEAL, EDGE, STEEL, FILM, DARK, GLASS,
                      Bank, BANKS, FRONTS, front, joinery, metadata, glass, fittings)

def auditorium(add,centre,width,base,head,depth):
    # Seen in 4061 and 4066. Continuing mullions are visible all the
    # way to the paving. Do not place four unverified door pulls here.
    pitch=width/5
    for i in range(5):
        u=centre+(i-2)*pitch
        add(u,(base+head)/2,depth,pitch-.022,head-base,.055,GLASS)
        add(u,head-.406,depth+.063,pitch,.036,.093,STEEL)
        add(u,base+.028,depth+.063,pitch,.051,.087,EDGE)
    for i in range(6):
        u=centre+(i-2.5)*pitch
        add(u,(base+head)/2,depth+.057,.039,head-base,.083,STEEL)


# The angled lounge fronts are not on the cardinal axes. These are the
# centres of the lower run of the *existing* red bay meshes, in local metres.
# The three photographed approaches are matched to probable courtyards. All
# other bays retain their original glazing with no additional door leaves.
LOGGIAS={
    '15B':(221.46,-115.03,-.32,9.0),
    '15D':(210.66,-202.65,-.32,7.3),
    '15H':(84.39,-192.73,.44,7.7),
}

CANTILEVERS={
    **LOGGIAS,
    '15A':(213.25,-94.26,-2.76,7.5),
    '15E':(81.53,-88.93,2.68,8.4),
    '15C':(225.0995,-176.8035,-2.736738,7.04),
    '15F':(71.83,-110.1305,0.436588,7.74),
    '15G':(81.5595,-167.598,2.729203,8.21),
}

def realign(path):
    # Preserve the original processed mesh, vertex attributes and node IDs.
    # Move each inclined leg as a rigid group with its floor shoe, leaving
    # the space in the middle clear. Touch only the derived client model.
    import json,math,struct
    import numpy as np
    raw=bytearray(path.read_bytes())
    n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n])
    extra=bytearray()
    # The compressed source shares coordinates across courtyards. Copy
    # just the changed position streams so the remaining ones stay intact.
    original=doc['buffers'][0]['byteLength']
    extra.extend(b'\0'*(-original%4))
    for unit,(x,z,angle,w) in CANTILEVERS.items():
        c,s=math.cos(angle),math.sin(angle)
        for foot in (False,True):
            name=('FD2 | '+unit+' | Support foot connection collars' if foot
                  else 'Inclined courtyard bay supports'+{'15A':'','15B':'.001','15C':'.002','15D':'.003','15E':'.004','15F':'.005','15G':'.006','15H':'.007'}[unit])
            node,=[v for v in doc['nodes'] if v.get('name')==name]
            origin=np.array(node['translation'])
            size=np.array(node['scale'])
            assert np.linalg.norm(origin[[0,2]]-[x,z])<5 and 'rotation' not in node
            prim,=doc['meshes'][node['mesh']]['primitives']
            idx=prim['attributes']['POSITION']
            assert sum(o.get('mesh')==node['mesh'] for o in doc['nodes'])==1
            a=doc['accessors'][idx]
            view=doc['bufferViews'][a['bufferView']]
            assert a['type']=='VEC3' and a['componentType']==5126
            pts=np.ndarray((a['count'],3),'<f4',raw,28+n+view.get('byteOffset',0)+a.get('byteOffset',0),
                           (view.get('byteStride',12),4))
            # The imported supports are paired along the original X axis.
            local=pts*size
            positive=local[:,0]>0
            for sign in (-1,1):
                mask=positive if sign>0 else ~positive
                subset=local[mask]
                mid=(subset.min(axis=0)+subset.max(axis=0))*.5
                # Narrow the shoe pair and let the two legs fan apart as
                # they rise. Retain the surveyed support centroid.
                height=np.clip((subset[:,1]+origin[1]-.18)/4.,0,1)
                if foot:height*=0.
                u=sign*(w*.5-1.097)+(subset[:,0]-mid[0])*(.57+height*.9)
                d=subset[:,2]-mid[2]-.837
                local[mask,0]=u*c+d*s
                local[mask,2]=d*c-u*s
            if not foot:
                local[:,1]=(local[:,1]+origin[1])*(4.786/4.3)-origin[1]
            node['translation']=[x,float(origin[1]),z]
            pts=(local/size).astype('<f4')
            prim['attributes']['POSITION']=len(doc['accessors'])
            a=dict(a,bufferView=len(doc['bufferViews']),byteOffset=0)
            doc['accessors'].append(a)
            doc['bufferViews'].append(dict(buffer=0,byteOffset=original+len(extra),byteLength=pts.nbytes))
            extra.extend(pts.tobytes())
            a['min']=pts.min(axis=0).tolist()
            a['max']=pts.max(axis=0).tolist()
    # Both community entrance banks share a node. Shift only the west
    # vertices, including the threshold, canopy, glazing and pull bars.
    moved=set()
    for node in doc['nodes']:
        if not node.get('name','').startswith('CC | Entry | '):continue
        for prim in doc['meshes'][node['mesh']]['primitives']:
            idx=prim['attributes']['POSITION']
            if idx in moved:continue
            moved.add(idx)
            attr=doc['accessors'][idx]
            view=doc['bufferViews'][attr['bufferView']]
            off=28+n+view.get('byteOffset',0)+attr.get('byteOffset',0)
            pts=np.ndarray((attr['count'],3),'<f4',raw,off,(view.get('byteStride',12),4))
            scale=node.get('scale',[1]*3)[0]
            left=pts[:,0]*scale+node.get('translation',[0]*3)[0]<120
            pts[left,0]-=8.168/scale
            if node['name']=='CC | Entry | canopy and threshold':
                # The original 158 mm east plinth was hidden under a
                # second platform. Keep the west entrance and both roofs.
                y=pts[:,1]*scale+node['translation'][1]
                east=(~left)&(y<.18)
                pts[east,1]=(np.where(y[east]>.10,.014,-.02)-node['translation'][1])/scale
                pts[east,2]=np.minimum(pts[east,2],(-9.06-node['translation'][2])/scale)
            attr['min']=pts.min(axis=0).tolist()
            attr['max']=pts.max(axis=0).tolist()
    # Photos 30,32: both cross-links sit above the path. Move the
    # two concrete shells and their shared glazing before extracting panes.
    links=[a for a in doc['nodes'] if a.get('name') in (
        'East courtyard link','West courtyard link','05 | ground-level curtain wall')]
    assert len(links)==3
    for node in links:
        node['translation'][1]+=3.98
    # Pull the luminous strips behind the glazing on all four sides.
    # In the legacy mesh 0.79–0.93 m of the lights projected into open air.
    lights=[n for n in doc['nodes'] if n.get('name','').startswith('CC | ') and
            n['name'].endswith(' | visible warm ceiling lights')]
    assert len(lights)==2
    for node in lights:
        node['scale'][0]*=.963
        node['scale'][2]*=.905
    # The east plaza already has its own surface inside the hole in
    # Campus streets. Match the street level and end the older transverse
    # paving at the actual west edge, instead of 33 m inside the plaza.
    for node in doc['nodes']:
        name=node.get('name')
        if name=='Academic Avenue | community plaza':
            node['translation'][1]+=.00369
        elif name=='Academic Avenue | north and south joints':
            node['translation'][0]=(19.+122.04)/2
            node['scale'][0]=(122.04-19.)/2
        elif name in ('SC | Plaza | expansion-joint paving','SC | Plaza | timber seat ledges','CC | East plaza | small path lights',
                       'CC | East plaza | reflecting water','CC | East plaza | reflecting basin coping'):
            # fw44Basin already supplies the surveyed basin and coping.
            # The second basin ended at x=179.3, across the centre of the door.
            node.pop('mesh',None)
        elif name in ('SC | Main entry | recessed door frames',
                       'SC | Main entry | recessed door glazing',
                       'SC | Main entry | door pulls'):
            # IMG_3690. fw47SC owns both leaf pairs, including the open bay.
            node.pop('mesh',None)
        elif name=='SC | Main entry | canopy and landing':
            # V58 0317. Retain the overhead metalwork and lights. Retire
            # only the 215 mm plinth under the doorway.
            mesh=doc['meshes'][node['mesh']]
            assert sum(n.get('mesh')==node['mesh'] for n in doc['nodes'])==1
            mesh['primitives']=[p for p in mesh['primitives']
                                if not doc['materials'][p['material']]['name'].startswith('SC | gray granite pavers')]
    # The eight lounge roofs inherited the aerial-image material. Its
    # elevated surfaces become blue solar grids in surface.glsl. Preserve
    # the actual four roof corners and use the solid membrane finish.
    membrane=next(i for i,m in enumerate(doc['materials'])
                  if m['name'].startswith('Roof • roof-membrane'))
    for node in doc['nodes']:
        if not node.get('name','').startswith('Red-framed courtyard bay'):continue
        mesh=doc['meshes'][node['mesh']]
        for part in mesh['primitives']:
            if doc['materials'][part['material']]['name']=='Aerial':
                part['material']=membrane
    from survey68 import setbacks
    setbacks(doc,raw,n)
    doc['buffers'][0]['byteLength']=original+len(extra)
    header=json.dumps(doc,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    body=struct.pack('<I4s',original+len(extra),b'BIN\0')+raw[28+n:28+n+original]+extra
    path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,20+len(header)+len(body),len(header),b'JSON')+header+body)


def canopy(a,span,top):
    # No door hardware is visible in the available views of these bays.
    # Retain the passage and add only the missing soffit and foot drains.
    a(0,top-.207,-1.154,span+.221,.132,3.542,'762928')
    for i in range(-3,4):
        u=i*span/7
        a(u,top-.286,-1.142,.016,.028,3.492,'5a2b28')
        if i in (-2,0,2):a.s.disk('fff0cb',*a.p(u,top-.296,-1.35),.092,.031,n=12)
    for q in (-1,1):
        a(q*(span/2-.791),.04,-1.125,1.835,.06,2.821,'48494a')
        a(q*(span/2-.791),.081,-.826,.789,.021,.787,'6c6966')

def lobby(a,span,top):
    # IMG_3818, 3826, 3903. Two approach types. In both, the glazed
    # enclosure sits underneath the cantilever and behind the angled legs.
    w=span-.28
    offset=-.36 if span>8 else .18 if span>7.5 else .095
    back=-2.946
    a(0,top/2,back-.182,w+.196,top,.127,SEAL)
    a(0,top-.203,-1.128,w+.105,.16,3.459,'742326')
    for j in range(7):
        u=(j-3)*w/7
        a(u,top-.295,-1.181,.013,.036,3.324,'4c2c27')
        if j in (1,3,5):
            a.s.disk('fff0cb',*a.p(u,top-.31,-1.442),.089,.037,n=14)
    high=top-.325
    glass(a,'dorm',2.184,.097,2.826,high,back,centre=offset)
    for q in (-1,1):
        end=offset+q*1.092
        length=w*.5-q*end
        for i in range(2):
            u=end+q*length*(i+.5)/2
            a(u,high/2,back,length/2-.012,high-.051,.084,GLASS)
            a(u,1.184,back+.057,length/2-.031,.048,.028,FILM)
            a(u,2.864,back+.071,length/2,.05,.105,EDGE)
            a(u+q*length/4,high/2,back+.033,.055,high,.124,STEEL)
        a(q*(w/2+.075),high/2,back-.177,.15,high,.592,STEEL)
        a(q*(w/2+.108),high/2,back-1.816,.098,high,3.09,GLASS)
        a(q*(span/2-.791),.04,-1.594,1.886,.058,3.387,'48494a')
        # Drain channels in the dark aggregate at each foot.
        for i in range(13):
            a(q*(span/2-.791),.071,-.143-i*.235,1.78,.014,.014,'696765')
    a(0,.031,-1.509,w+.022,.067,3.068,'c4c1b4')
    a(offset,.083,-2.251,2.362,.045,1.227,'373734')
    for i in range(9):
        a(offset,.109,-2.763+i*.128,2.257,.012,.015,'55544f')
    a(offset+1.331,1.295,back+.108,.129,.216,.088,SEAL)
    a(offset+1.331,1.356,back+.165,.083,.023,.029,'9cc4b5')


def low_hall(a,side):
    # 3862–3864 and 3874–3877. A pair set to one side of a longer
    # reading-room window, with a red return and recessed downlights.
    # Mirror the return, not the entrance's position relative to the route.
    off=side*1.264
    width=7.326
    a(off,1.806,.181,width,3.61,.186,SEAL)
    glass(a,'red',2.134,.09,2.648,3.542,.883)
    for q in (-1,1):
        length=width/2-1.067+q*off
        count=3 if q==side else 1
        for j in range(count):
            u=q*(1.067+(j+.5)*length/count)
            a(u,1.826,.878,length/count-.021,3.421,.087,GLASS)
            a(u,1.188,.935,length/count-.063,.033,.021,FILM)
            a(u+q*length/(count*2),1.819,.936,.057,3.445,.159,STEEL)
            a(u,.142,.925,length/count,.129,.18,EDGE)
        u=off+q*(width/2+.128)
        a(u,2.028,.69,.275,4.026,1.627,'b33632')
        for y in (1.318,2.676):a(u,y,1.51,.278,.017,.028,'651f21')
    a(off,3.82,.72,width+.529,.538,1.612,'b93833')
    a(off,3.551,.744,width,.066,1.512,'692a28')
    for j in range(7):
        u=off+(j-3)*(width+.532)/7
        a(u+.562,3.81,1.531,.016,.537,.017,'802824')
        if j in (1,3,5):a.s.disk('ffebc4',*a.p(u,3.508,1.195),.087,.044,n=16)
    a(off,.037,1.101,width+.512,.061,1.922,'c1c0b6')
    if abs(a.x-205.496)<.04 and abs(a.z+153.744)<.04:
        from courts67 import media
        media(a)
    else:a(0,.081,1.46,2.314,.026,1.04,'393939')


def gym(a,north):
    # 3705 is recessed under a stair tower, 3720 sits at two low risers.
    if north:
        glass(a,'court',6.088,.322,2.987,3.473,.512)
        for j in range(2):
            h=.155*(2-j)
            a(-.457,h/2,1.721+j*.36,5.574+j*.24,h,2.743,'bcb9ac')
            a(-.457,h,3.011+j*.36,5.578+j*.24,.022,.057,EDGE)
        for j in range(6):
            a(-.457,.312,1.157+j*.329,5.542,.011,.014,'787b77')
        a(0,3.831,.332,6.357,.648,.81,'98998e')
        for i in range(9):
            h=.284+i*.394
            a(-5.294,h,.432,4.044,.349,.254,SEAL)
            a(-5.294,h+.128,.635,4.071,.121,.338,'b8b4a7')
        for i in range(3):
            u=3.907+i*1.624
            a(u,2.075,.321,1.624,3.948,.092,GLASS)
            a(u,1.389,.377,1.604,.046,.031,FILM)
            a(u-.808,2.04,.391,.034,3.993,.095,EDGE)
        a(0,4.339,.563,15.201,.395,1.231,'e4decb')
    else:
        glass(a,'gym',3.861,.099,2.734,3.771,.55)
        for q in (-1,1):
            a(q*2.155,4.601,.54,.381,9.212,1.479,'dedacd')
            for j in range(1,10):
                a(q*2.155,j*.927,1.286,.381,.014,.018,'918f88')
            a(q*1.954,1.887,.8,.037,3.784,.917,'908b7b')
        a(0,3.941,.58,4.075,.324,1.339,'ded9cc')
        for i in range(3):
            u=(i-1)*1.312
            a(u,6.522,.413,1.302,4.834,.128,GLASS)
            a(u+.656,6.512,.51,.042,4.811,.099,STEEL)
            for y in (5.409,7.95):a(u,y,.511,1.286,.071,.115,EDGE)
        a(0,.051,1.326,3.842,.094,2.024,'cecdbf')
        a(0,.103,1.111,1.991,.026,1.142,'454841')


def ramp(a):
    # 3727. Run the glazed balustrade parallel to the facade, with
    # concrete end blocks and two lines of continuous round tube.
    for j in range(9):
        u=-3.657+j*.91
        h=.135+.032*j
        a(u,h/2,2.083,.913,h,2.134,'c7c2b6')
        a(u,h+.443,3.116,.897,.853,.051,'7b9394')
        a(u-.453,h+.471,3.116,.043,.964,.062,STEEL)
    for y in (.693,.915):
        a.line(STEEL,(-4.131,.135+y,3.116),(4.012,.435+y,3.116),.031,10)
    for u,h in ((-4.13,1.051),(4.012,1.35)):
        a.line(STEEL,(u,.079,3.116),(u,h,3.116),.036,10)

def utility(a,foyer=False):
    # The survey places three opaque access panels on this edge. 4013
    # and the 4023/4024 walk show a cobalt return and a stone canopy.
    # Use existing opening axes. Attribution to this wing is estimated.
    if not foyer:
        a(0,1.716,.251,6.192,3.418,.269,'cbc8bd')
        a(-1.384,1.36,.501,.72,2.718,.601,'263b7a')
        glass(a,'staff',1.965,.285,2.708,2.748,.509)
        a(-.296,2.822,1.009,3.531,.141,1.812,'585c61')
        a(-.296,2.878,1.011,3.536,.043,1.83,STEEL)
        for q in (-1,1):
            x=-2.399 if q<0 else 2.067
            width=1.36 if q<0 else 2.018
            for j in range(5):
                a(x,.55+j*.562,.399,width,.014,.021,'a29c93')
        a(-.343,.14,.918,2.993,.278,1.452,'bcb9ac')
        for j in range(3):
            h=.091*(3-j)
            a(-.343,h/2,1.49+j*.351,3.274,h,.364,'bdb9ac')
        a(-.343,.129,1.169,3.28,.253,.419,EDGE)
    else:
        a(0,2.352,.376,5.618,4.624,.493,'393b3b')
        a(-3.642,2.364,.348,3.381,4.694,.803,'5c6264')
        glass(a,'foyer',4.18,.721,3.381,3.767,.714)
        for q in (-1,1):
            a(q*2.269,2.35,.904,.298,3.31,.804,'858b89')
        a(0,3.926,.897,4.824,.295,.809,'a2a19a')
        for i in range(4):
            u=3.275+i*1.59
            a(u,2.54,.538,1.579,3.663,.079,GLASS)
            a(u-.798,2.541,.601,.051,3.671,.121,STEEL)
            a(u,.781,.66,1.597,.104,.29,EDGE)
        a(1.854,4.758,1.403,14.349,.774,3.821,'dcd7c9')
        a(1.827,4.351,1.413,14.382,.056,3.742,'696b69')
        for j in range(12):
            u=-5.281+j*1.195
            a(u,4.774,3.324,.017,.75,.021,'99958e')
            if j%2:a.s.disk('f8ebd1',*a.p(u,4.32,2.241),.086,.04,n=14)
        # Ramp, steps and landing now use the same section as the walk grid
        # (survey68.service). The old 9.91 m solid staircase cut the ramp.

def install(S,put):
    from conference48 import Plane
    s=S()
    gym(Plane(s,239.84,-46.313,0,-1),True)
    ramp(Plane(s,247.692,-46.313,0,-1))
    put('fw51Sport',s,242.5,-46.33,38)
    for key,x,z,foyer in (('Cobalt',26.096,-185.114,False),('Foyer',26.622,-172.896,True)):
        s=S()
        utility(Plane(s,x,z,1,-.043),foyer)
        put('fw51'+key,s,x,z,38)


def inherited(a,i):
    # Only called for anchors that had the V46 infill. Use the same
    # profiles at the same sites, now in the reflective facade batches.
    if i in (17,18,19,20):
        a(0,1.234,.37,2.087,2.358,.079,SEAL)
        for q in (-1,1):
            u=q*.512
            a(u,1.215,.425,.995,2.249,.074,'7f8788')
            a(u,1.722,.475,.54,.485,.035,SEAL)
            a(u,1.722,.491,.474,.409,.031,'455e6a')
            a(u,.198,.461,.941,.175,.041,STEEL)
            a(q*.151,1.147,.484,.074,.165,.029,EDGE)
            a(q*.196,1.19,.538,.152,.037,.069,CAP)
            for y in (.317,1.991):a(q*1.014,y,.493,.032,.164,.067,STEEL)
        a(0,2.351,.461,2.12,.086,.147,EDGE)
        a(0,.099,.49,2.095,.044,.245,STEEL)
    elif i==12:
        glass(a,'twoPairs',3.226,.129,2.556,3.319,.366)
    elif i==15:
        glass(a,'twoPairs',4.536,.111,2.592,3.389,.375)
    elif i in (11,13,14,51,54,56,59,68):
        glass(a,'twoPairs',4.272,.093,2.518,3.177,.397)
    else:
        glass(a,'pair',2.47,.093,2.565,3.195,.398)


def rear_doors(s):
    # 3638, 3642. Shallow service recesses in the screen. No implied
    # interior or automatic travel is associated with a service door.
    from conference48 import Plane
    a=Plane(s,378.023,-170.5,1,0)
    for u,n in ((-2.125,2),(2.125,1)):
        a(u,1.469,.084,4.27,2.934,.152,'a29f94')
        s.disk('686e6e',378.547,2.905,-170.5-u,.154,.037,n=16)
        s.disk('fff6de',378.547,2.884,-170.5-u,.131,.013,n=16)
        a(u,.046,.292,4.282,.072,.786,'b5b2a7')
        for q in (-1,1):
            for y in (.567,1.956):a(u+q*1.592,y,.166,.027,.027,.016,'737876')
        for j in range(n):
            x=u+(j-(n-1)/2)*1.517
            a(x,1.253,.203,1.223,2.409,.136,'515656')
            a(x,1.276,.296,1.134,2.314,.076,'e0e1dc')
            a(x+.458,1.122,.361,.084,.163,.081,EDGE)
            a(x+.407,1.167,.434,.207,.034,.081,STEEL)
            for h in (.368,1.99):a(x-.57,h,.368,.034,.167,.041,EDGE)
            a(x-.284,2.317,.37,.297,.089,.074,'969d9c')
            a(x-.162,2.383,.413,.357,.024,.039,'686c6c')
        from wayfinding67 import text
        a(u+1.142,1.684,.179,.782,.315,.092,'244270')
        text(a,u+1.142,1.739,.231,'卫生间',.385,.102)
        text(a,u+1.142,1.625,.231,'RESTROOM',.512,.054)
        a(u+1.142,1.548,.23,.777,.032,.01,'339783')
        a(u+1.407,1.548,.239,.247,.032,.01,'edad4d')
