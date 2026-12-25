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

def align_community(doc,raw,n):
    import numpy as np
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
            attr['min']=pts.min(axis=0).tolist()
            attr['max']=pts.max(axis=0).tolist()


    return moved


def realign(path,flight=False):
    # Preserve the original processed mesh, vertex attributes and node IDs.
    # Leave the door centre clear. Touch only the derived client model.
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
    from colleges69 import supports, openings
    supports(doc,extra,CANTILEVERS)
    # Setbacks works on the original, independent GLB streams. The
    # corner cut must follow that operation, before rewriting the UVs.
    from survey68 import setbacks
    setbacks(doc,raw,n)
    openings(doc,raw,28+n,extra)
    # 3936–3963. On A and E the taller light is uninterrupted.
    # The short crossbar sits below the centre of the narrower sash.
    # Retain the two neighbouring quads of each existing silver frame,
    # including the jamb contact at their shared end. Work in its own
    # plane so the corner windows keep their original direction.
    for node in doc['nodes']:
        name=node.get('name','')
        if name[:3] not in CANTILEVERS or name[3:]!=' | satin frames and glazing':continue
        for prim in doc['meshes'][node['mesh']]['primitives']:
            if 'satin anodized' not in doc['materials'][prim['material']]['name']:continue
            idx=prim['attributes']['POSITION']
            attr=doc['accessors'][idx]
            view=doc['bufferViews'][attr['bufferView']]
            off=28+n+view.get('byteOffset',0)+attr.get('byteOffset',0)
            pts=np.ndarray((attr['count'],3),'<f4',raw,off,(view.get('byteStride',12),4))
            bars=pts.reshape(-1,8,3)
            rise=bars[:,2,1]-bars[:,0,1]
            assert np.all((bars[:,4,1]-bars[:,0,1])/rise>.54)
            cross=bars[:,4]-bars[:,5]
            # Bronze roller housings must not swallow either lower corner.
            t=.18*cross
            bars[:,:4]+=t[:,None,:]
            bars[:,5:7]+=t[:,None,:]
            bars[:,4:,1]-=.267*rise[:,None]
            attr['min']=pts.min(axis=0).tolist()
            attr['max']=pts.max(axis=0).tolist()
    moved=align_community(doc,raw,n)
    # Retain the diagonal survey lines at the shore. The two banks must
    # finish beneath the narrower crossing. Move land and water together.
    for node in doc['nodes']:
        name=node.get('name')
        if name not in ('Campus | grounds and street network',
                        'Water | south planted pond','Water | north reflecting pond'):continue
        shift=np.array(node.get('translation',[0.]*3))
        scale=np.array(node.get('scale',[1.]*3))
        for prim in doc['meshes'][node['mesh']]['primitives']:
            idx=prim['attributes']['POSITION']
            if idx in moved:continue
            moved.add(idx)
            attr=doc['accessors'][idx]
            view=doc['bufferViews'][attr['bufferView']]
            off=28+n+view.get('byteOffset',0)+attr.get('byteOffset',0)
            pts=np.ndarray((attr['count'],3),'<f4',raw,off,(view.get('byteStride',12),4))
            x,y,z=(pts*scale+shift).T
            south=(abs(z+19.46)<.035)&(x>-236.3)&(x<-158.72)
            north=(abs(z+24.72+.01295*(x+211.45))<.42)&(x>-238.4)&(x<-169.29)
            pts[south,2]=(-22.11-.006*(x[south]+236.17)-shift[2])/scale[2]
            pts[north,2]=(-23.42-.004*(x[north]+211.45)-shift[2])/scale[2]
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
        if name=='Deck above the water':
            node['scale'][1]*=.313
            node['translation'][1]=.40488
        elif name=='FD2 | Water | Facade head drip and edge joints':
            node['translation'][1]+=.275
        elif node.get('extras',{}).get('Campus group')=='Southwest basketball court' and name in (
                'Perimeter steel posts','Rooflight strips','Shallow pitched roof and entry canopy',
                'Sheltered playing surface','FD2 | Southwest | Soffit panel joints'):
            # 040, 045, 5127 (both turns) and 5130. The surveyed outdoor
            # deck, mesh and poles live in fw44Sport. Nothing spans the sky.
            node.pop('mesh',None)
        elif (name or '').startswith(('CC | East frames | ','CC | West frames | ')) or name in (
                'CC | Entry | canopy and threshold','CC | Bridge | upper grille'):
            # Both community entrances have individually recessed heads.
            # 074: the south blades run through the old central stone pier.
            node.pop('mesh',None)
        elif name=='Academic Avenue | community plaza':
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
    from colleges69 import end_panes
    end_panes(doc,raw,28+n,extra)
    import trackside69
    trackside69.trim(doc,raw,28+n,extra)
    from north69 import register_cases
    register_cases(doc,raw,28+n,extra)
    import hall69
    hall69.install(doc,extra)
    import employee69
    employee69.install(doc,raw,28+n,extra,flight=flight)
    if flight:
        # Update the panes before the shared Web / Godot UV export.
        from exterior87.envelope import reading_wall
        reading_wall(doc,memoryview(raw)[28+n:28+n+original],extra)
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
        # Flush paving. The old thin overlapping stripes on top of this
        # landing aliased strongly when seen from the side (3719).
        from survey_parts52 import quad
        for i in range(8):
            for j in range(4):
                u=-.457+(i-3.5)*.693
                z=.36+(j+.5)*.678
                quad(a.s,'c2c0b4',[a.p(u+x,.323,z+d) for x,d in
                    ((-.342,-.334),(-.342,.334),(.342,.334),(.342,-.334))],.93+.018*((i+j)%4))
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
            a(q*1.954,1.887,.8,.037,3.784,.917,'908b7b')
        a(0,3.941,.58,4.075,.324,1.339,'ded9cc')
        a(0,.051,1.326,3.842,.094,2.024,'cecdbf')
        a(0,.103,1.111,1.991,.026,1.142,'454841')
        from detail67 import paving
        paving(a,-.192,5.133,4.438,5.674,.027,.624,.922,False,'c8c6c0')
        # Single recessed leaf and camera beside the stair in 3704/05.
        a(-3.2,.095,2.014,1.791,.111,.186,'dedaca')
        a(-3.18,1.511,-.108,1.301,2.669,.067,'676865')
        a(-3.68,1.261,-.029,.033,.802,.129,'c4c6c3')
        for h in (.904,1.633):a(-3.68,h,-.067,.03,.034,.119,STEEL)
        a(-2.402,3.243,.328,.103,.358,.332,'c9cec7')
        a(-2.402,3.34,.651,.105,.088,.476,'d8d7d2')
        a.s.blob('e1e4e2',a.p(-2.402,3.262,.841),(.125,.114,.128),12,5)
        a.s.blob('2d3437',a.p(-2.402,3.19,.841),(.092,.083,.089),10,5)
        for q in (-1,1):
            a(q*1.848,.083,1.412,.072,.135,1.779,'ceccc4')


def utility(a,foyer=False):
    # The survey places three opaque access panels on this edge. 4013
    # and the 4023/4024 walk show a cobalt return and a stone canopy.
    # Use existing opening axes. Attribution to this wing is estimated.
    from campus69 import cobalt, lobby_corner
    if foyer:lobby_corner(a)
    else:cobalt(a)


def install(S,put):
    from conference48 import Plane
    s=S()
    gym(Plane(s,239.84,-46.313,0,-1),True)
    from gymcourt69 import north_ramp
    north_ramp(S,put)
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


def rear_doors(s,centre):
    # 3638, 3642. Shallow service recesses in the screen. No implied
    # interior or automatic travel is associated with a service door.
    from conference48 import Plane
    a=Plane(s,377.887,centre,1,0)
    for u,n in ((-2.125,2),(2.125,1)):
        a(u,1.469,.084,4.248,2.934,.152,'c8c6bc')
        s.disk('686e6e',378.543,2.909,centre-u,.111,.037,n=16)
        s.disk('fff6de',378.543,2.884,centre-u,.086,.013,n=16)
        a(u,.059,.452,4.19,.063,.697,'938f84')
        a(u,.091,.418,4.143,.017,.619,'ada799')
        for q in (-1,1):
            for y in (.567,1.956):a(u+q*1.592,y,.166,.027,.027,.016,'737876')
        for j in range(n):
            x=u+(j-(n-1)/2)*1.315-.215
            a(x,1.253,.197,1.129,2.409,.115,'555650')
            a(x,1.26,.249,1.071,2.333,.055,'fafbfb')
            # The door enamel is visibly cooler than the concrete reveal.
            from survey_parts52 import quad
            quad(s,'f8fcff',[a.p(x+t,1.26+h,.277) for t,h in
                  ((-.535,-1.164),(.535,-1.164),(.535,1.164),(-.535,1.164))],1.065,True)
            a(x,.101,.307,1.138,.015,.091,'343936')
            a(x+.453,1.094,.287,.054,.116,.035,'464949')
            a(x+.453,1.113,.321,.042,.046,.088,STEEL)
            a(x+.389,1.113,.362,.16,.027,.03,'4a5556')
            a(x+.453,.979,.29,.044,.04,.027,'515760')
            for h in (.318,1.079,2.113):
                a(x-.533,h,.272,.024,.119,.034,EDGE)
                s.disk(STEEL,*a.p(x-.535,h,.29),.017,.104,n=8)
            a(x-.284,2.317,.302,.269,.086,.07,'969d9c')
            a(x-.162,2.383,.338,.357,.024,.039,'686c6c')
        from wayfinding67 import text
        from arena80 import service
        service(a,u,n)
        off=u+1.257
        a(off,1.684,.179,.484,.267,.092,'12366b')
        text(a,off,1.734,.231,'卫生间',.286,.082)
        text(a,off,1.652,.231,'RESTROOM',.406,.041)
        a(off,1.581,.23,.481,.036,.01,'339783')
        a(off+.18,1.583,.239,.174,.032,.01,'edad4d')
