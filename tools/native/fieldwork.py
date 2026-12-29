"""DKU field survey, December 2026. Geometry is in local metres, +Z south.
Photo numbers document the visual model, not a metric survey. Shared by both
clients. Reapply the solid footprints with python3 tools/native/fieldwork.py.
"""
from survey_parts52 import tone, quad, box, tile
from math import pi, sin, cos, atan2, atan
from pathlib import Path
import hashlib, json, struct
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
GEOMETRY=ROOT/'server/src/main/resources/geometry'
BANKS=(-187.5,-170.5,-153.5,-126.5,-109.5,-92.5)
# Three connected bays on each side of the players' tunnel (IMG_3626).
SHELTER_GROUPS=((-185.,),(-169.,),(-156.,),(-124.,),(-114.,),(-97.,-90.86))
SHELTERS=tuple(z for group in SHELTER_GROUPS for z in group)
from oval69 import WEST_MAST,EAST_MAST
MASTS=((278,-205),(351,-211),WEST_MAST,EAST_MAST)
COURTS=((101,-176.8),(195,-192.4),(96,-97.8),(199.5,-105))
WOOD=('946044','b67a4d','c18b5e','a56e4d')
PAINT=('143574','23513e','447036','447036','23513e','143574')

def walkgrid(rules):
    q=rules['scenes']['campus']
    bits=np.unpackbits(np.fromfile(GEOMETRY/'campus.stand',dtype=np.uint8),bitorder='little')
    return bits[:q['w']*q['h']].reshape(q['h'],q['w'])

def bake():
    source=GEOMETRY/'index.json'
    data=json.loads(source.read_text())
    rules=json.loads((ROOT/'shared/campus/rules.json').read_text())
    mask=walkgrid(data)
    u,v,e,b=rules['anchor']
    k=rules['meterScale']
    z,x=np.ogrid[:mask.shape[0],:mask.shape[1]]
    x=(x-u)/k+e
    z=(z-v)/k+b
    # Invert exactly the .73 m pole stamps before applying the current
    # ground, stand, planting and building constraints in their usual order.
    import survey37
    for a,c in survey37.OBSOLETE_POLES:
        mask[(abs(x-a)<=.73)&(abs(z-c)<=.73)]=1
    mask[(x+121.56)**2+(z-35.989)**2<.688**2]=1
    mask[(abs(x+287.36)<1.341)&(abs(z+68.14)<1.252)]=1
    # Small isolated stamps from retired garden lights and the bollards
    # that were drawn as lamps. Only clear a complete isolated stamp. Never
    # remove a connected wall, planting bed, numbered gate, or shoreline.
    for a,c in ((-352.718,.992),(139.56,197.138),(162.523,201.922),
                (169.221,201.922),(178.55,214.71),(191.706,172.739),
                (202.793,-67.553),(365.366,-245.386),(372.064,-245.386),
                (-50.1,64.65)):
        col,row=round(u+(a-e)*k),round(v+(c-b)*k)
        area=mask[row-4:row+5,col-4:col+5]
        if area[4,4] or not (area[[0,-1],:].all() and area[:,[0,-1]].all()):continue
        j,i=np.nonzero(area==0)
        if (len(j) in (25,30,36) and len(j)==(np.ptp(j)+1)*(np.ptp(i)+1)
                and max(np.ptp(j),np.ptp(i))<=5):
            area[j,i]=1
    # 0490, 0495. Remove the old 5.10 by 1.62 m freestanding bench
    # footprints before applying the current entrance and planter masks.
    for a,c in ((215.,-196.),(84.,-92.7)):
        mask[(abs(x-a)<=2.55)&(abs(z-c)<=.81)]=1
    # 4988. The removed seat lay on the hardscape east of the approach.
    mask[(abs(x+129.454)<=1.34)&(abs(z-157.995)<=.733)]=1
    # Seats are solid. The roof across the central opening is high enough to walk under.
    dead=(x>=363.6)&(x<=378.8)&(abs(z+140)>=4.7)&(abs(z+140)<56.4)
    for a,c in MASTS:
        dead|=(x-a)**2+(z-c)**2<.84
    # Reset the narrow verge occupied by the earlier dugout modules.
    mask[(abs(x-362.81)<1.09)&(abs(z+140)<53)]=1
    for t in SHELTERS:
        dead|=(abs(x-362.81)<1.09)&(abs(z-t)<3.32)
    for t in (26,39,49):
        dead|=(abs(x+149)<.79)&(abs(z-t)<1.78)
    mask[dead]=0
    # Reopen the later survey's six seating aisles after stamping the
    # original solid grandstand. A court update must not close the stairs.
    survey37.aisles(mask,u,v,e,b,k)
    import field44
    field44.court_grid(mask,x,z)
    import waterfront45
    waterfront45.walkgrid(mask,x,z)
    import creek45
    creek45.walkgrid(mask,x,z)
    import court47
    court47.walkgrid(mask,x,z)
    import conference48
    conference48.walkgrid(mask,x,z)
    import west49
    west49.obstacles(mask,x,z)
    import site50
    site50.obstacles(mask,x,z)
    import ring49
    ring49.clear_lane(mask,x,z)
    import north52
    north52.walkgrid(mask,x,z)
    import studio53
    studio53.walkgrid(mask,x,z)
    import campus55
    campus55.obstacles(mask,x,z)
    import waters64
    waters64.obstacles(mask,x,z)
    import innovation65
    innovation65.obstacles(mask,x,z)
    import survey68
    survey68.obstacles(mask,x,z)
    import study69
    study69.blocks(mask,x,z)
    import north69
    north69.blocks(mask,x,z)
    import community69
    community69.blocks(mask,x,z)
    import northwalk69
    northwalk69.obstacles(mask,x,z)
    northwalk69.solids(mask,x,z)
    import courtyard69
    courtyard69.blocks(mask,x,z)
    import trackgarden69
    trackgarden69.blocks(mask,x,z)
    # The four lost stamps at the C walk and the shifted post in front
    # of B do not belong to the same row. Preserve solid pole bases.
    for cx,cz in survey37.POLES:
        if -180<cz<-72 and cx>264:
            mask[(x-cx)**2+(z-cz)**2<.443**2]=0
    mask[(x>365.18)&(x<378.07)&(abs(z+140.)<=3.03)]=1
    assert mask[(x>357)&(x<381)&(abs(z+142.5)<.45)].all()
    # IMG_3619. Solid raised planters leave an open passage to the
    # grandstand end. The rubber apron itself stays at grade.
    mask[(x>=362.27)&(x<=370.04)&(z>=-204.48)&(z<=-203.19)]=0
    mask[(x>=361.28)&(x<=362.62)&(z>=-211.59)&(z<=-204.22)]=0
    mask[(x>=353.14)&(x<=360.04)&(z>=-213.86)&(z<=-212.46)]=0
    mask[(x>=349.1)&(x<=353.78)&(z>=-212.41)&(z<=-209.62)&((x+z)<142.42)]=0
    # The former planters and benches left blocked cells in the input mask.
    # Only reopen the surveyed flush paving between the two residence wings
    # and in front of the library. Leave the recessed entrance walls intact.
    mask[(x>=62.4)&(x<=107)&(z>=-188.77)&(z<=-172.35)]=1
    mask[(x>=13.)&(x<=30.2)&(z>=42.638)&(z<=63.082)]=1
    mask[(x>=104.33)&(x<=109.62)&(z>=-172.39)&(z<=-171.12)]=1
    mask[(x>=88.44)&(x<=93.56)&(z>=-172.39)&(z<=-171.12)]=1
    # Solid entrance cheeks and furniture. Retain the centre through path.
    mask[(x>365.18)&(x<378.07)&(abs(z+140.)>3.03)&(abs(z+140.)<4.35)]=0
    # D07 / 072. Only the open paving between the two south facades
    # and the facing buildings. Stop before the two reflecting pools,
    # CCT steps, gallery planting beds and the apartment returns.
    mask[(x>139)&(x<201.25)&(z> -1.95)&(z<=-.9)]=1
    mask[(x>173.2)&(x<194)&(z> -5.45)&(z<=-1.95)]=1
    mask[(abs(x-179.28)<2.22)&(z> -9.25)&(z<=-5.45)]=1
    mask[(x>141.94)&(x<172.85)&(z> -10.39)&(z< -2.27)]=0
    from hall69 import SOUTH as hall
    mask[(abs(x-hall)<2.23)&(z> -9.1)&(z<-.8)]=1
    mask[(x>130.5)&(x<201.25)&(z>-.9)&(z<32.4)]=1
    mask[(x>201.2)&(x<364.1)&(z>-.9)&(z<23.7)]=1
    mask[(x>364)&(x<379.8)&(z>4.35)&(z<23.7)]=1
    mask[(x>221)&(x<362)&(z> -4.1)&(z<=-.9)]=1
    mask[(x>215)&(x<218.85)&(z> -48)&(z<-.85)]=1
    import gymcourt69
    gymcourt69.blocks(mask,x,z)
    import dcourt69
    dcourt69.blocks(mask,x,z)
    import courts67
    courts67.portal_feet(mask,x,z,data['doors'])
    north52.court_grid(mask,x,z)
    ring49.clear_lane(mask,x,z,return_only=True)
    path=GEOMETRY/'campus.stand'
    old=data['scenes']['campus']['sha256']
    assert old==hashlib.sha256(path.read_bytes()).hexdigest()
    body=np.packbits(mask.reshape(-1),bitorder='little').tobytes()
    path.write_bytes(body)
    source.write_text(source.read_text().replace(old,hashlib.sha256(body).hexdigest()))


def guard(s,x,y,z,length):
    for i in range(11):
        box(s,'8c9896',x,y+.53,z+length*(i/10-.5),.045,1.06,.045)
    for h in (.18,.64,1.04):
        box(s,'bdc4c1',x,y+h,z,.056,.055,length)

def grandstand(S,i,far):
    # IMG_3588, 3594, 3602, 3629, 3634. Local -X faces the playing field.
    s=S()
    box(s,'823a34',-6,.002,0,2.35,.008,16.99)
    box(s,'ada998',1.36,.958,0,10.99,1.916,16.99)
    # A continuous cast face under the walk, split only at the aisles.
    from athletics61 import face
    face(s,i,far)
    box(s,'b1aa9d',6.02,2.91,0,1.1,5.82,16.99)
    from arena80 import side_aisles
    if not far:side_aisles(s,i)
    for j in range(10):
        x=-3.63+j*.94
        y=2.38+j*.373
        box(s,'91887c' if j%2 else '968f84',x,(y+2.04)/2,0,.94,y-2.04,14.9)
        box(s,'70685e',x-.478,y-.062,0,.026,.121,14.9)
        # The shadow is under the shell, no bar crosses the seat.
        if not far:
            tile(s,'5d564c',x-.217,y+.004,0,.481,14.34)
        for sign in (-1,1):
            for h in range(2):
                top=y-(1-h)*.1865
                # A08. Joined halves share their inner edge, with a single
                # dark riser and light nosing continuous across the aisle.
                box(s,'aaa79e',x+(h-.5)*.47,(top+2.04)/2,sign*7.975,.47,top-2.04,1.05)
                if not far:
                    mid=x+(h-.5)*.47
                    box(s,'756d61',mid-.237,top-.087,sign*7.975,.01,.155,1.05)
                    tile(s,'bdb5aa',mid-.203,top+.004,sign*7.975,.049,1.05)
                    tile(s,'80796f',mid+.208,top+.003,sign*7.975,.037,1.05)
                    if i==2 and sign<0 and j in (2,3,5,8):
                        v=sign*(7.805+.064*(j%4))-.014*h
                        tile(s,'c8c2b7',mid,top+.006,v,.469,.147+h*.068)
                        box(s,'9a938a',mid-.244,top-.071,v,.006,.143,.146+h*.068)
        row=[]
        for q in range(24):
            # A19, 0086–0093. Resolve the U once per seat for both LODs.
            if i==5:
                white=(j<=1 and 6<=q<=17 or
                       j==2 and (5<=q<=8 or 15<=q<=18) or
                       3<=j<=8 and (4<=q<=6 or 17<=q<=19))
            # F151, F201. Both Ds have a square left edge and step back
            # two seats before the right arc. Match the weight of the U.
            elif i in (0,3):
                white=(1<=j<=8 and 5<=q<=8 or j in (1,2,7,8) and 8<=q<=15 or
                       j in (2,7) and 14<=q<=17 or 3<=j<=6 and 16<=q<=18)
            elif i in (1,4):
                white=(1<=j<=8 and (5<=q<=7 or abs(q-9-abs(4.55-j)*2.14)<=1.78))
            else:
                white=(1<=j<=2 and 6<=q<=17 or 2<=j<=8 and (5<=q<=7 or 16<=q<=18))
            row.append('e9e6dc' if white else PAINT[i])
        if far:
            start=0
            for end in range(1,25):
                if end==24 or row[end]!=row[start]:
                    l=start+(1 if j==9 and i==3 and start==0 else 0)
                    r=end-(1 if j==9 and i==2 and end==24 else 0)
                    if r>l:box(s,row[start],x-.196,y+.289,(l+r-24)*.2964,.571,.537,(r-l)*.5928-.011)
                    start=end
            continue
        for q,c in enumerate(row):
            z=(q-11.5)*.6
            if i==2 and q==0:z+=.067
            if i==3 and q==23:z-=.067
            # An open landing between the wall and the end chair.
            if i in (2,3) and j==9 and q==(23 if i==2 else 0):continue
            from precincts43 import shell
            shell(s,x-.218,y,z*.988,c,(i*137+j*43+q))
    return s

def shelter(S):
    s=S()
    from districts50 import shelter as dugout
    dugout(s)
    def point(t,b):
        return (.92*cos(t)-.05,1.39+.94*sin(t),b)
    for j in range(10):
        u,v=j*.202,(j+1)*.202
        for z in (-3,-1.5,0,1.5,3):s.reed('ccd4cf',point(u,z),point(v,z),.039,5)
    for z in (-3.,3.):
        box(s,'d3d8cf',.215,1.217,z,1.324,.044,.045)
        box(s,'315360',-.431,2.209,z,.082,.098,.087)
    for z in (-3,-1.5,0,1.5,3):
        box(s,'cad3cf',.87,.7,z,.08,1.4,.08)
    return s

def mast(S,far):
    s=S()
    s.disk('d6d8d1',0,11,0,.255,22,.129,n=10)
    if far:s.disk('a4aba9',0,.061,0,.61,.076,n=10)
    from athletics61 import floodlight
    floodlight(s,far)
    for j in range(3):
        box(s,'465557',0,21+j*.69,0,4.18,.074,.094)
        if far:
            # In F1294–1351 each tower still has three solid rows
            # of lamp housings against the sky. No bare lattice LOD.
            for i in range(6):
                x=(i-2.5)*.675
                y=21+j*.69
                box(s,'40484a',x,y,.126,.594,.533,.389)
                quad(s,'6a706f',[(x+u,y+v,.325-v*.181)
                     for u,v in ((-.236,-.204),(.236,-.204),(.236,.204),(-.236,.204))],both=True)
        else:
            for i in range(6):
                x=(i-2.5)*.675
                level=21+j*.69
                for side in (-1,1):
                    s.reed('4b5357',(x+side*.164,level,-.093),(x+side*.164,level-.182,.164),.023,5)
                box(s,'596266',x,level,-.065,.467,.32,.125)
                box(s,'535e62',x,level,.18,.59,.51,.34)
                box(s,'96a19f',x,21+j*.69,.37,.45,.39,.04)
    if not far:
        for side in (-1,1):box(s,'818e8e',side*.22,11.75,-.32,.042,17.5,.042)
        for i in range(41):box(s,'869190',0,3+i*.42,-.32,.45,.04,.04)
    return s


def panels(g,raw):
    # Derive the joint lines from the actual panes, preserving oblique elevations.
    start=28+struct.unpack_from('<I',raw,12)[0]
    for i in g['scenes'][0]['nodes']:
        n=g['nodes'][i]
        label=n.get('name','')
        red='red panelized courtyard lounge' in label
        if not label.startswith(('14','15')) or not (red or 'satin frames and glazing' in label):continue
        for prim in g['meshes'][n['mesh']]['primitives']:
            if 'glazing' not in g['materials'][prim['material']]['name'].lower():continue
            a=g['accessors'][prim['attributes']['POSITION']]
            base=start+g['bufferViews'][a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0)
            p=np.frombuffer(raw,'<f4',count=a['count']*3,offset=base).reshape(-1,3)
            p=p*n.get('scale',[1]*3)+n.get('translation',[0]*3)
            for corners in p.reshape(-1,4,3):
                dx,_,dz=corners[1]-corners[0]
                x,y,z=corners.mean(axis=0)
                yield i,red,x,y,z,atan2(-dz,dx),np.hypot(dx,dz),np.ptp(corners[:,1])

def windows(S,objects,add,g,raw):
    # IMG_3747, 3818, 3826, 3903: extruded reveals with a dark soffit, projecting
    # red lounge edges, silvery drainage cap and a low rail in front of glass.
    from fronts51 import CANTILEVERS
    tiers={}
    for n,red,x,y,z,angle,width,height in panels(g,raw):
        if red:
            key=(n,round(angle,3),round(y,1),round(x*sin(angle)+z*cos(angle),1))
            # The compressed pane edges on these three oblique fronts
            # straddle a rounding boundary. Project onto one measured axis
            # before sorting, so a single run does not get extra end posts.
            unit=g['nodes'][n]['name'].split(' | ')[0]
            if unit in ('15C','15F','15G'):
                bx,bz,az,_=CANTILEVERS[unit]
                if abs(angle-az)<.002 and abs((x-bx)*sin(az)+(z-bz)*cos(az))<.03:
                    angle=az
                    key=(n,az,round(y,1),bx*sin(az)+bz*cos(az))
            tiers.setdefault(key,[]).append((x*cos(angle)-z*sin(angle),width,height))
            continue
        if width<.95 or height<1.65 or y<4 or width>4:continue
        w,h=round(width*4),round(height*4)
        key=f'fwFineReveal{w}x{h}'
        if key not in objects:
            s=S()
            a,b=w/4,h/4
            # The imported satin frames already divide the glass. A second
            # grille at two different depths produced detached horizontal
            # strokes and doubled mullions at an oblique viewing angle.
            from precincts43 import sash
            sash(s,a,b)
            objects[key]=s
        add(key,x,z,angle=angle,y=y)
    # Read the outer boundaries as a continuous reveal. Floor divisions
    # stay dark and recessed, instead of banding the whole box in red.
    levels={}
    for n,az,cy,d in tiers:
        levels.setdefault((n,az,d),[]).append(cy)
    for (n,angle,y,along),panes in tiers.items():
        floors=levels[(n,angle,along)]
        bottom=y==min(floors)
        top=y==max(floors)
        panes.sort()
        chain=[]
        for i,(u,w,h) in enumerate(panes):
            chain.append((u,w,h))
            if i<len(panes)-1 and panes[i+1][0]-u<1.25+w:continue
            left=chain[0][0]-chain[0][1]/2
            span=u+w/2-left
            cx=left+span/2
            chain_width=round(span*10)
            height=round(h*10)
            key=f'fwRed{len(chain)}x{chain_width}x{height}b{int(bottom)}t{int(top)}'
            if key not in objects:
                s=S()
                for side in [-1,1]:
                    box(s,'aa1d29',side*(span/2+.145),0,.19,.296,h+.56,.82)
                    box(s,'d12531',side*(span/2+.145),0,.62,.294,h+.56,.053)
                    box(s,'792d2b',side*(span/2-.015),0,.27,.037,h,.58)
                if top:
                    box(s,'bd2030',0,h/2+.164,.25,span+.57,.34,.89)
                    box(s,'dd644f',0,h/2+.336,.25,span+.65,.037,.945)
                else:
                    box(s,'273439',0,h/2+.16,-.062,span,.124,.196)
                    box(s,'667279',0,h/2+.13,.435,span,.042,.033)
                if bottom:
                    box(s,'c61f2f',0,-h/2-.181,.22,span+.58,.37,.88)
                    box(s,'632b27',0,-h/2-.38,.17,span+.58,.032,.95)
                else:
                    box(s,'263339',0,-h/2-.079,-.071,span,.063,.172)
                for j in range(1,len(chain)):
                    # 3818, 3826, 3904: bright continuous pressure caps
                    # against the darker frame behind the projecting red rim.
                    u=span*(j/len(chain)-.5)
                    box(s,'363f41',u,0,.076,.062,h,.18)
                    box(s,'aab4b6',u,0,.173,.038,h,.028)
                for k in (.24,.99):
                    box(s,'9caaa6',0,-h/2+k,.21,span,.043,.045)
                from precincts43 import folded
                folded(s,span,h,top,bottom)
                objects[key]=s
            add(key,cx*cos(angle)+along*sin(angle),along*cos(angle)-cx*sin(angle),angle=angle,y=y)
            chain=[]

def stakes(S):
    s=S()
    s.disk('e4e1d4',0,.57,0,.182,1.14,.15,n=8)
    s.disk('906d4d',0,1.25,0,.205,.128,n=9)
    for i in range(3):
        t=i*2*pi/3
        s.reed('906945',(.86*sin(t),0,.86*cos(t)),(.12*sin(t),1.4,.12*cos(t)),.052,5)
    return s

def soffit(S,far):
    s=S()
    box(s,'976246',0,.071,0,7.99,.14,3.45)
    if far:return s
    for j in range(25):
        box(s,WOOD[(j*3+j//3)%4],0,-.029,(j-12)*.136,7.998,.067,.125)
    for k in (-1,1):
        box(s,'555c5d',0,.024,k*1.719,8,.231,.11)
        for u in (-2,2):
            s.disk('493c32',u,-.071,k*.96,.138,.026,n=12)
            s.disk('ffe9bf',u,-.089,k*.96,.096,.02,n=12)
    return s

def shade(S,far):
    s=S()
    for a in (-3.86,0,3.86):
        box(s,'515b60',a,0,.343,.09,.09,.78)
        if not far:s.reed('969f9e',(a,.47,0),(a,0,.71),.027)
    for j in range(6 if not far else 2):
        box(s,'aab0ad' if j%2==0 else '818d90',0,.083,(.107+j*.112) if not far else (.23+j*.37),
            7.96,.074,.085 if not far else .344)
    return s

def paving(S):
    s=S()
    for j in range(24):
        tile(s,('b4b2a8','c3bfb4','bdbbb2','888981')[j%4],j-11.5,.043,0,.983,10.95)
        for k in (-1,1):
            tile(s,'878880',j-11.5,.046,k*4.41,.99,.13)
    return s

def install(S,objects,add,layout,data,g,raw):
    old=('Spectator tier ','Seat ','Press box','Rear canopy ','FD2 | Athletics | Folded rooftop laps')
    data['fieldReplace']=[n['name'] for n in g['nodes'] if n.get('extras',{}).get('Campus group','').startswith('Athle')
                          and n.get('name','').startswith(old)]
    assert len(set(data['fieldReplace']))==20,data['fieldReplace']
    for j,z in enumerate(BANKS):
        key='fwTier'+str(j)
        for low in (False,True):
            objects[('far' if low else '')+key]=grandstand(S,j,low)
        add(key,371,z)
    from stands67 import tunnel,back_panel,pennant,shelter_glass
    objects['fwTunnel']=tunnel(S)
    objects['fw67PortalScreen']=back_panel(S)
    objects['fw67Banner']=pennant(S)
    for name in ('fw67PortalScreen','fw67Banner'):add(name,371,-140)
    objects['fw67Tint']=shelter_glass(S)
    for z in SHELTERS:add('fw67Tint',362.81,z)
    add('fwTunnel',371,-140)
    objects['fwShelter']=shelter(S)
    from revisions60 import meet
    objects['fwMeet']=meet(S)
    add('fwMeet',363.727,-162.31)
    for z in SHELTERS:add('fwShelter',362.81,z)
    for low in (False,True):
        prefix='farfw' if low else 'fw'
        objects[prefix+'Mast']=mast(S,low)
        objects[prefix+'Eave']=soffit(S,low)
        objects[prefix+'Fin']=shade(S,low)
    for x,z in MASTS:add('fwMast',x,z,angle=atan2(317-x,-140-z))
    windows(S,objects,add,g,raw)
    objects['fwCourt']=paving(S)
    # The northwest POI remains, but its pavers now span the entire forecourt.
    for x,z in COURTS[2:]:add('fwCourt',x,z)
    objects['fwFineTree']=stakes(S)
    for kind in range(4):
        for i,(x,y,z,k,a) in enumerate(layout['campus']['canopy'+str(kind)]):
            if i%3==0 and ((x>24 and z<32) or (-175<x<-95 and -33<z<144)):
                add('fwFineTree',x,z,min(1.1,max(.81,k)),a,y)
    for x in range(-136,-63,8):add('fwEave',x,114.41,y=4.72)
    for x in range(135,198,8):add('fwFin',x,-10.51,y=4.48)
    for z in range(-50,69,8):
        # The academic curtain wall bows west by six metres at its midpoint.
        # Follow the fitted arc and omit the recessed entrance canopy.
        if 25<z<47:continue
        x=-75.21+.00154*(z-6.)**2
        add('fwFin',x,z,angle=pi*.5+atan(.00308*(z-6.)),y=4.8)
    # Render slots are shared by the two clients and include far variants.
    def style(key):
        if key=='fw67PortalScreen':return 29
        if key.startswith('fwTier') or key=='fwTunnel':return 59
        if key=='fwCourt':return 37
        if key.startswith(('fwRed','fwFineReveal','fwFin','fwMast','fwShelter')):return 24
        if key=='fwEave':return 25
        if key=='fwTerrace':return 26
        if key=='fwFineTree':return 27
        return 28
    data['relief36']={k:style(k.removeprefix('far')) for k in objects if k.startswith(('fw','farfw'))}
    import survey37
    survey37.install(S,objects,add,layout,data)
    import vegetation38
    vegetation38.install(S,objects,add,layout,data)
    import landscape41
    landscape41.install(S,objects,add,layout,data)
    import lakeshore42
    lakeshore42.install(S,objects,add,layout,data)
    import precincts43
    precincts43.install(S,objects,add,layout,data)
    import field44
    field44.install(S,objects,add,layout,data,g)
    import waterfront45
    waterfront45.install(S,objects,add,layout,data)
    import creek45
    creek45.install(S,objects,add,layout,data)
    import court47
    court47.install(S,objects,add,layout,data)
    import survey81
    survey81.install(S,objects,add,layout,data)
    import survey82
    survey82.install(S,objects,add,layout,data)
    print('Survey',len(data['relief36']),'material slots',sum(len(v) for k,v in layout['campus'].items() if k.startswith('fw')),'objects')

# Descriptive in-game rendezvous, not official university room names.
STOPS=(
    ('stand-passage',371,-142.5,'东看台通道','East stand passage','看台下方的通道连接场边与东侧步道。','Walk under the seats from the track to the east path.'),
    ('team-shelter',361.5,-114,'替补席','Team shelter','从蓝色弧顶旁看向球场。','Face the field alongside the curved blue shelter.'),
    ('north-bend',317,-218,'北弯道','North bend','沿白色跑道线向东看是北侧看台。','Follow the lane markings east towards the northern seats.'),
    ('south-bend',321,-65,'南弯道','South bend','沿着弯道走向东侧直道。','Follow the curve towards the east straight.'),
    ('west-straight',268,-140,'西直道','West straight','在跑道西侧望向彩色看台。','Look across the field at the coloured seats.'),
    ('bay-walk',210,-101,'红框连廊','Red bay walk','抬头看悬挑窗框下的阴影。','Look up at the shadows cast by the projecting frames.'),
    ('nw-court',*COURTS[0],'宿舍西北庭','Northwest residence court','沿着灰色石带穿过西北庭。','Cross the northwest courtyard along the stone bands.'),
    ('ne-court',*COURTS[1],'宿舍东北庭','Northeast residence court','向东走可以前往运动区。','Continue east towards the athletics grounds.'),
    ('sw-court',*COURTS[2],'宿舍西南庭','Southwest residence court','在西南庭看两侧的窗格。','Compare the window bays on both sides of the court.'),
    ('se-court',*COURTS[3],'宿舍东南庭','Southeast residence court','沿庭院边缘找红色玻璃窗。','Find the red-framed windows along the edge of the court.'),
    ('ib-arcade',-123,114,'创新楼水廊','Innovation waterside arcade','站在木色檐底下看向北侧水庭。','Look north across the basin from beneath the timber soffit.'),
    ('east-terrace',-150,36,'湖畔露台','Lakeside terrace','在折起的伞旁望向湖心亭。','Look out at the pavilion beside the folded parasols.'),
    ('dome-south',-237,190,'天文台南径','Observatory south path','从南侧小径走近银色穹顶。','Approach the silver dome from the south.'),
    ('ab-east',-55,12,'学术楼东径','Academic east path','沿教学楼外墙往南走。','Follow the academic façade south.'),
    ('lake-north',-201,-52,'北岸花阶','North bank steps','向南看湖岸和亭子。','Face south towards the shoreline and pavilion.'),
    ('south-lawn',166,213,'南门草坪','South gate lawn','沿中轴向北走向校园中心。','Follow the central lawn north into campus.'),
    ('cct-walk',201,-3,'社区中心廊前','Community Center promenade','向东走可到体育馆。','Walk east towards the Sports Complex.'),
    ('spc-walk',308,-1.71,'体育馆南廊','Sports south walk','沿着遮阳片往东走。','Walk east along the sunshades.'),
    ('lib-south',90,80,'图书馆南径','Library south path','转向北面看图书馆。','Turn north to face the library.'),
    ('willow-bridge',-327.46,98.33,'西溪木桥','West creek footbridge','两段木阶横跨林间小河。向西下桥，沿木栏向北可到柳树下的河湾。','Cross the stepped footbridge and turn north on the west bank for the bend beneath the willows.'),
    ('willow-walk',-338.68,66.91,'柳岸栈道','Willow boardwalk','沿着木栏向南走到路口，左转上桥。','Follow the rail south and turn left at the junction to cross the creek.'),
    ('teahouse',-180.986,-23.633,'湖心亭东桥','Pavilion east bridge','沿石桥往西走，亭子北门就在桥边。','Follow the stone bridge west to the north doors of the pavilion.'),
    ('field-edge',336,-228,'田径场北径','Athletics north path','沿北侧外圈步道走向看台。','Follow the outer path towards the east stand.'),
)

def destinations(rules):
    u,v,e,b=rules['anchor']
    k=rules['meterScale']
    mask=walkgrid(rules)
    from survey37 import stops
    for slug,x,z,zh,en,desc,english in STOPS+stops():
        key='path:'+slug
        assert key not in rules['targets']
        px,py=round(u+(x-e)*k),round(v+(z-b)*k)
        cells=np.argwhere(mask[py-8:py+9,px-8:px+9]>0)-8
        assert len(cells),slug
        dy,dx=min(cells,key=lambda a: int(a@a))
        names=[zh,en.lower().replace(' ','')]
        if slug=='stand-passage':names.extend(['东看台','看台通道','运动场看台','grandstand'])
        if slug=='willow-bridge':names.extend(['木桥','小木桥','栈桥','西河','wooden bridge','creek'])
        if slug=='willow-walk':names.extend(['木栈道','河边','柳树','栈道','boardwalk'])
        if slug=='teahouse':names.extend(['湖心亭','水亭','东桥','bridge'])
        if slug=='bay-walk':names.extend(['红框','宿舍连廊'])
        if slug=='ib-arcade':names.append('水廊')
        rules['targets'][key]=dict(id=key,kind='LANDMARK',scene='campus',title=en,
                                    search=' '.join(names),x=int(px+dx),y=int(py+dy))
        rules['words']['target.'+key+'.title']=[zh,en]
        rules['words']['target.'+key+'.body']=[desc,english]
        rules['footways'].append([key,'LANDMARK','',names,[],''])

def ink_paths(ink,rules):
    # The original ground orthophoto is calibrated to the UVs of the campus
    # plane. Clip stone-coloured pixels to actual walkable cells. These marks
    # illustrate paving and never change the pathfinder.
    from io import BytesIO
    from PIL import Image,ImageDraw,ImageFilter
    raw=(ROOT/'build/native/app/campus.bin').read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    g=json.loads(raw[20:20+size])
    view=g['bufferViews'][g['images'][0]['bufferView']]
    start=28+size+view.get('byteOffset',0)
    aerial=Image.open(BytesIO(raw[start:start+view['byteLength']])).convert('RGB')
    mask=walkgrid(rules)
    u,v,e,b=rules['anchor']
    k=rules['meterScale']
    w,h=ink.size
    x=(np.arange(w)-w*.5)/2
    z=(np.arange(h)-h*.5)/2
    def valid(a,n):return np.clip(a.round().astype(int),0,n-1)
    paths=mask[np.ix_(valid(v+(z-b)*k,len(mask)),valid(u+(x-e)*k,mask.shape[1]))]
    rgb=np.asarray(aerial)[np.ix_(valid(z*4.665287+1484.598,aerial.height),valid(x*4.665267+1889.496,aerial.width))]
    stone=(np.ptp(rgb,axis=2)<31)&(rgb[:,:,0]>85)
    stone&=(abs(x[None,:])<400)&(abs(z[:,None])<263)
    stone&=~((x[None,:]>271)&(x[None,:]<362)&(z[:,None]>-221)&(z[:,None]<-57))
    paint=Image.fromarray(((paths>0)&stone).astype('uint8')*255).filter(ImageFilter.MedianFilter(3))
    ink.paste('#f3e7c6',(0,0,w,h),paint)
    draw=ImageDraw.Draw(ink)
    for i,t in enumerate(BANKS):
        a=round(h/2+2*t)
        draw.rectangle((w//2+729,a-15,w//2+755,a+15),fill='#'+PAINT[i])
    a=h//2-285
    draw.line((w//2+716,a,w//2+762,a),'#fff1c7',width=5)

if __name__=='__main__':
    bake()
