"""2026-12 drawing corrections in metres from the 48.32 s south gate flight.

These operate on released instance names. No camera-dependent substitution,
reference images, journal ids or building transforms enter the runtime.
"""
from math import cos, sin, pi, hypot
from mesh83 import Frame, face, tint


from flight import NORTH_LAWN


def riverside(table):
    from terrace87 import river92
    # Opening two passes and 60..125. The two tall shoulders of the
    # landing continue along the south bank, with an open stair between.
    # Set absolute heights for both packages, including the outer belt.
    for kind in ('canopy0','canopy1','canopy3','canopy4','canopy5'):
        for row in table[kind]:
            x,y,z,k,angle=row
            dx=abs(x-160.62)
            if 13.<x<319. and 277.<z<313.:
                limit=round(river92(x)-1.02,4)
                if z>limit:
                    z=row[2]=limit
            if kind=='canopy3' and 152.<x<168. and 277.<z<281.:
                k=max(k,1.742 if x<156. else 1.324)
            wave=.43*sin(.923*x+.483*z)+.31*sin(.43*x-z)+.26*sin(.237*z+.775*x)
            # F004/035/058: intermittent orange row to the left of the
            # southern guard booth. Tops are lower than the grove behind.
            if kind=='canopy3' and 65.<x<67. and 176.<z<177.:k=1.207
            if kind=='canopy0' and 84.<x<112. and 162.61<z<168.13:
                k=min(1.34,1.294+.293*wave)
            # The low outer foliage is a separate layer, not another
            # row of 12 m crowns. Keep the crossing on the bank open.
            if kind=='canopy5' and z>275. and k<.91 and y==-.095:continue
            if 258.7<z<289. and 61.<x<281. and dx>19.5:
                if kind=='canopy0':
                    taper=max(0.,min(1.,(dx-43.)/39.))
                    peak=2.37+.276*wave-.536*taper
                    if z<267.:peak-=.287
                    if z>273.:peak+=.352
                    k=max(k,peak)
                elif kind=='canopy5':
                    k=max(k,2.71+.521*wave)
                elif kind in ('canopy4','canopy1'):
                    k=max(k,1.95+.207*wave)
            elif (x<66. and z>270.) or (x< -302. and 83.<z<211.):
                if kind in ('canopy0','canopy1','canopy4'):
                    k=max(k,2.08+.322*wave)
                if kind=='canopy5':k=max(k,2.42+.385*wave)
            elif x<74. and 205.<z<266.:
                if kind in ('canopy0','canopy1'):
                    k=max(k,1.81+.373*wave)
            # F004/035/058. The dark narrow group west of the bridge
            # overlaps the road; the opposite side shows three loose,
            # pendulous crowns. Do not place a stem inside the bridge.
            if kind=='canopy5' and 111.<x<128. and 214.<z<224.:
                k=2.348+.211*wave+.0138*(x-111.)
            if kind=='canopy3' and 143.1<x<145. and 265.<z<271.:
                k=max(k,1.947 if z<268. else 1.637)
            if kind=='canopy0' and 121.<x<141. and 261.<z<272.:
                k=max(k,2.533+.24*wave)
            if kind=='canopy0' and 176.<x<208. and 216.<z<230.:
                k=min(k,.964+.144*wave)
            # F1088..1106. The approach is open over the centre of
            # the island. Keep the existing trunk and the neighbours.
            if kind=='canopy0' and abs(x+147.189)<.001 and abs(z-213.271)<.001:
                k=min(k,1.062)
            # F266/294/320. Rounded evergreen on the outside of
            # the low net; the two eastern bands overlap behind it.
            if kind=='canopy0' and -282.31<x< -281.5 and 159.7<z<160.31:
                k=1.133
            if x< -302. and 91.<z<167. and kind in ('canopy0','canopy1'):
                k=min(k,1.58+.196*wave+.059*min(8.,abs(x+304.+.192*(147.-z))))
                if 149.<z<159. and x> -305.:k=min(k,1.026+.081*wave)
            if -310.<x< -305. and 146.<z<155. and kind=='canopy3':
                k=min(k,1.37)
            if -257.<x< -241. and 115.<z<153. and kind in ('canopy0','canopy3'):
                k=max(k,1.47+.36*wave)
            if -176.<x< -122. and 160.<z<167.61:
                if kind=='canopy3':k=max(k,1.356+.085*wave)
                if kind=='canopy4':k*=.798
                if kind=='canopy0' and x< -165.:k*=1.154
            # A second belt immediately behind the visitor centre.
            if x>247. and 177.<z<225. and kind=='canopy0':
                k=max(k,1.75+.46*wave)
            row[3]=round(k,4)
    for row in table['canopy0'][:]:
        x,y,z,k,a=row
        if 216.1<x<241. and 218.<z<226.:
            row[3]=round(1.66+.155*cos(.742*x),4)
            table['canopy0'].remove(row)
            table['canopy1'].append(row)
    # Keep whitewash and collars centred on the changed stems.
    stems={(x,z):k for n in ('canopy0','canopy1','canopy3','canopy4','canopy5')
           for x,_,z,k,_ in table[n] if z>205. or 84.<x<112. and 162.61<z<168.13
           or 65.<x<67. and 176.<z<177. or (x< -240. and z>83.) or (-176.<x< -122. and 160.<z<167.61)}
    for row in table['fw50Wash']:
        if 152.<row[0]<168. and 277.<row[2]<281.:
            row[3]=max(row[3],1.742 if row[0]<156. else 1.324)
        k=stems.get((row[0],row[2]))
        if k is not None:row[3]=k if (row[0]< -302. and 91.<row[2]<167. or -176.<row[0]< -122. and 160.<row[2]<167.61) else max(row[3],k)


def register(table):
    """Register existing items against continuous ground and aerial sightlines."""
    # The original seat straddled the missing tiles on the diagonal
    # walk. Keep the item and index, facing across the walk from its side.
    from flight import GROVE_BENCH,GROVE_YAW
    for seat in table['bench']:
        if (seat[0],seat[2]) in ((107.985,124.899),GROVE_BENCH):
            seat[0],seat[2]=GROVE_BENCH
            seat[4]=GROVE_YAW
    for name in ('canopy2','canopy4','fwFineTree','petals'):
        for p in table[name]:
            if (p[0],p[2]) in NORTH_LAWN:
                p[0],p[2],scale=NORTH_LAWN[p[0],p[2]]
                p[3]=scale*(.663 if name=='petals' else 1.)
    # F880-893. A continuous high crown along the stone return,
    # with the two thin garden trees left next to the ramp.
    for name in ('canopy0','canopy4'):
        for row in table[name]:
            x,_,z,k,_=row
            if -126.<x< -86. and 72.<z<82.3:
                row[3]=max(k,round(1.71+.164*cos(1.19*x),4))
            if -56.<x< -53. and 43.<z<71.:row[3]*=1.102
    # F672/778. More mature crowns along the gap between LIB and the
    # dining hall. The lower west group is distinct from this double row.
    for kind in ('canopy3','canopy4','fw50Wash','fwFineTree'):
        for row in table[kind]:
            x,_,z,k,_=row
            if 40.<x<119. and -6.983<z< -6.014:
                row[3]=round(k*(1.39+.121*sin(x*.83)),4)
    # The west bank stays green in F266..320. Taller tree groups hide
    # most of the water here, while the flank south of the bridge is clear.
    for key,items in table.items():
        if key.startswith('canopy') or key in ('fw50Wash','fwLime','fwFineTree'):
            for row in items:
                x,_,z,k,_=row
                # F1088-1106. The near trunk is beside the clipped
                # edge, no full-height crown crosses the south entrance.
                if -163.<x< -162. and 193.<z<194.:row[3]=.749
                if -171.<x< -170. and 184.<z<185.:row[3]=.797
                if -162.<x< -158. and 158.<z<160.:row[3]=1.13
                dx=x+276.045
                dz=z-128.975
                u,w=.9794*dx-.2018*dz,.2018*dx+.9794*dz
                if -38.<u< -30. and -52.<w<27.:
                    row[3]=round(min(2.187,k*1.19),4)
                if -23.5<u< -14.9 and abs(w)<22.:
                    row[3]=round(min(1.58,k*1.174),4)
    # F1095. The new west sidewalk includes two former tree positions.
    # Keep their companion groundcover at the foot, behind the edge.
    for name,items in table.items():
        if not (name.startswith(('canopy','v41Meadow57')) or name in
                ('grass','ginkgo','v38Ground','fw50Wash','fwLime','fwFineTree')):continue
        for row in items:
            x,_,z,k,_=row
            if -167.81<x< -164.26 and 182.<z<186.45:
                row[0],row[2]=round(x-2.284,4),round(z+1.718,4)
                if name=='canopy3':row[3]=.746
            if -164.19<x< -160.6 and 191.<z<194.64:
                row[0],row[2]=round(x-5.977,4),round(z-.692,4)
    # F1178–1227. Retain the same trunks and align the smaller crowns,
    # pale lower trunks and stakes. Do not move the verge.
    for key in ('canopy4','fw50Wash','fwLime','fwFineTree'):
        for row in table[key]:
            x,_,z,k,_=row
            if 278.<x<376. and (18.<z<20. or -6.9<z< -4.92):row[3]=round(k*.837,4)
    # F151/201: beyond the eastern perimeter a low bank sits behind
    # the seats. Retain the distinct trunks outside either end.
    for key,items in table.items():
        if key.startswith('canopy') or key in ('fw50Wash','fwLime','fwFineTree'):
            for row in items:
                x,_,z,k,_=row
                if x>396.98 and -206.79<z<-71.:
                    row[3]=round(min(k,.418+.117*sin(x*.4+z)),4)
    # F1048 to F1086. Sparse crowns at the bridge and north forecourt.
    # Preserve every stem and the separate wash around the foot.
    for name in ('canopy3','canopy4','fw50Wash','fwFineTree','fwLime'):
        for row in table[name]:
            x,_,z,k,_=row
            if -218.<x< -151. and -92.<z< -90.:row[3]=round(k*.683,4)
            if -218.<x< -205. and -56.<z< -46.:row[3]=round(k*.753,4)
    # F1354..1410: taller crowns, with the wrapping and tree props
    # sharing the same origins. Retain the bicycle racks and two openings.
    for key in ('canopy0','canopy2','canopy4','fwLime','fwFineTree'):
        for row in table[key]:
            x,_,z,k,_=row
            if 263.86<x<266.22 and -177.47<z<-103.1:
                row[3]=max(k,round((1.224 if key=='canopy0' or k>.691 else 1.073)+.069*cos(z*2.49),4))
    # The two tennis lights use their own transverse bracket. Preserve
    # the original socket and its inspection plate at the south court.
    poles=table['fw69TrackLamp']
    poles[:]=[r for r in poles if not (abs(r[0]-266.83)<.001 and abs(r[2]+82.26)<.001)]
    # Fly-through 797 and 986-1046: unbroken grass between the two walks.
    # Preserve the walk behind the short eastern edge and the two side paths.
    for kind, test in {
        # The east return of 15A now has its own cast windows. Drop
        # only the reveal overlays belonging to the cut end.
        'fwFineReveal9x11':lambda x,z:241.024<x<252.99 and -94.48<z< -71.18,
        'fwFineReveal8x11':lambda x,z:241.024<x<252.99 and -94.48<z< -71.18,
        # F206–263, F325–383 and F1413–1449: bare stone up to
        # the obelisk. Retain the memory, marker and attendant.
        'lantern':lambda x,z:(x,z)==(208.799,141.975) or 136.<x<197. and 145.5<z<147.,
        'bench':lambda x,z:136.<x<197. and 145.<z<147.,
        'fw81148':lambda x,z:(x,z)==(151.22,152.229),
        'bed0':lambda x,z:136.2<x<195.67 and 134.<z<144.96,
        'bed1':lambda x,z:136.2<x<195.67 and 134.<z<144.96,
        'bed2':lambda x,z:136.2<x<195.67 and 134.<z<144.96,
        'v38Ground':lambda x,z:179.1<x<185.11 and 137.21<z<140.1,
        'v41Meadow57Liriope':lambda x,z:179.1<x<185.11 and 137.21<z<140.1,
        'fwPath310':lambda x,z: x==21 and -10<=z<23,
        'fwPath350':lambda x,z: z==7 and 18<x<=28,
        'fwGrate':lambda x,z: (x==19.85 and -10<=z<24) or (x==23.5 and z==8.35),
        # 1088-1106: the canopy stem is inside the corrected oval, where
        # the top is visibly a low flat hedge. Keep all other trees.
        'canopy0':lambda x,z: (x,z)==(-148.427,190.185),
        'grass':lambda x,z: (x,z)==(-147.908,190.386)
    }.items():
        table[kind][:]=[p for p in table[kind] if not test(p[0],p[2])]
    # The west entrance, stone plinth, trees and posts identify the arcade.
    # Hedges flank the exterior edge, not the centre of the covered path.
    for key,x,z,depth in [('fw44Shrubs',233.025,142.75,146.82),
                          ('bed0',226.021,141.975,146.23)]:
        for row in table[key]:
            if row[0]==x and row[2]==z:
                row[2]=depth
                if key=='fw44Shrubs':
                    row[0]=223.11
                    row[1]=.21
                    row[3]=.487
    # F562–598. The dark hedge masks the outside of the stone
    # plinth and ends beside the short metal marker. Keep the panels
    # irregular without protruding through the steps or end ramp.
    for x,z,k,r in [(216.628,146.236,1.488,.037),(222.41,146.331,1.673,-.021),
                    (228.852,146.231,1.708,.023)]:
        table['v38Hedge'].append([x,.259,z,k,r])
        # The outside edge in F562/582 masks the soil strip. Keep
        # the glazing, clear stair and the sloping ends accessible.
        table['v38Hedge'].append([x-.143,.289,z+.542,k*.969,-r])
    for i in range(7):
        table['bed1' if i%2 else 'bed0'].append(
            [round(214.964+2.587*i,4),.284,146.761,.855+.056*((i*37)%5),-.042+.068*(i%3)])
    # F035, F353. Preserve stem locations and scale but use the narrow
    # tree family in the interior of the deciduous grove.
    for pt in table['canopy0'][:]:
        x,_,z,k,_=pt
        if 91.3<x<129.5 and 94.<z<145.3 and k>1.47:
            table['canopy0'].remove(pt)
            table['canopy3'].append(pt)
    # The entry transom and the overhang are visible in 717-745.
    # Put these two saplings in the outer end beds, off the entrance.
    for name,old,x,z in (('canopy0',(128.1,41.45),127.47,30.55),
                         ('canopy3',(127.059,36.753),127.16,68.02)):
        for row in table[name]:
            if (row[0],row[2])==old:
                row[0],row[2]=x,z
    # F1158. Retain the hedge and its fine twigs at the back of
    # the low planting strip. The V74 recovery walk is in front of it.
    for name,old in (('fw67Admin',206.),('fw82083',205.282)):
        for row in table[name]:
            if abs(row[0]-old)<.001:
                row[0]=round(old+1.854,4)
    for row in table['v38Ground']:
        if 220.<row[0]<251 and 144.23<row[2]<144.89:
            # Behind the stone cheek. The fronds used to penetrate the
            # inside face of the low wall in a seated or walking view.
            row[0]=round(214.56+(row[0]-222.45)*.639,4)
            row[2]=round(146.577+(row[2]-144.52)*1.273,4)
            row[1]=.381
            row[3]=round(row[3]*1.029,4)


def recovery(s, closed):
    # New obstacles, including the relocated pool, can cover old saves.
    # Encode new footprints in the existing journal rescue table. Loading
    # still gates recovery on a failed stand test, even for old releases.
    w=s['scenes']['campus']['w']
    rows=[]
    for cell in closed:
        z,x=divmod(cell,w)
        if rows and rows[-1][0]==z and rows[-1][2]+1==x:
            rows[-1][2]=x
        else:
            rows.append([z,x,x])
    seen={tuple(r) for r in s['siteRecovery77']}
    s['siteRecovery77'].extend(r for r in rows if tuple(r) not in seen)


# Two feet in front, the rear brace and the open branches of the white
# work in F672/776/778/786. The supporting plate sizes are estimates.
ART_ORIGIN=(120.83,8.50)
ART_FEET=((-0.384,.055,.775),(-.224,.055,-1.017),(-2.394,.055,-.164))


def art_tube(path,radius,colour,kind):
    """Sweep a continuous polygonal section, carrying the section normal."""
    import numpy as np
    def unit(t):
        return t/np.linalg.norm(t)
    raw=np.array(path,float)
    raw[:,0]+=ART_ORIGIN[0]
    raw[:,2]+=ART_ORIGIN[1]
    pos=[raw[0]]
    for j,(a,b) in enumerate(zip(raw,raw[1:])):
        n=1 if len(raw)==2 else max(2,round(3.2*np.linalg.norm(a-b)))
        m=(b-raw[max(0,j-1)])*.416
        q=(raw[min(len(raw)-1,j+2)]-a)*.416
        for i in range(1,n+1):
            t=i/n
            pos.append(a+(b-a)*t*t*(3-2*t)+t*(1-t)*(m*(1-t)-q*t))
    prev=None
    count=7 if radius>.018 else 4
    ring=[(cos(2*pi*i/count)*radius,sin(2*pi*i/count)*radius) for i in range(count)]
    for j,c in enumerate(pos):
        t=unit(pos[min(len(pos)-1,j+1)]-pos[max(0,j-1)])
        if prev is None:u=unit(np.cross(t,[0.,1.,0.] if abs(t[1])<.92 else [1.,0.,0.]))
        v=unit(np.cross(t,u))
        u=np.cross(v,t)
        rim=[c+x*u+z*v for x,z in ring]
        if prev is not None:
            for i in range(count):
                face([prev[i-1],prev[i],rim[i],rim[i-1]],colour,kind)
        if j in (0,len(pos)-1):
            cap=rim if j else rim[::-1]
            for i in range(1,count-1):face([cap[0],cap[i],cap[i+1],cap[0]],colour,kind)
        prev=rim


def sculpture():
    # Constrain shared welds in world space. The pale tubes turn away
    # from the avenue, unlike the dark plate work near the stadium.
    a,b,back=ART_FEET
    crest=(-.994,4.815,.747)
    hip=(-.604,.627,.81)
    ankle=(-.274,.442,-.971)
    arm=(-.244,.635,-1.31)
    cross=(-.474,1.454,.115)
    turn=(-.464,1.838,-.132)
    fork=(.046,2.697,-.141)
    neck=(-.014,3.53,.111)
    shoulder=(.176,3.131,.552)
    elbow=(-.684,.294,1.492)
    toe=(-1.074,.71,1.486)
    left=(-.534,3.468,1.626)
    right=(-.424,3.857,-.974)
    hinge=(.246,2.656,-1.241)
    for path,r,c in (
        ((a,hip,cross,turn,fork,neck,crest),.049,'ead9c1'),
        ((b,ankle,(-.224,.734,-.838)),.051,'eee8d2'),
        ((back,(-2.214,.472,-.164),(-1.443,1.05,-.031),cross),.039,'dfd6c5'),
        ((ankle,(-.244,.28,-1.234),arm,(-.324,.96,-.953),cross,
          (.356,2.395,.527),(.526,2.655,.634)),.052,'e7dece'),
        (((-.574,.276,1.835),elbow,hip),.048,'eee7cd'),
        (((-.184,2.207,2.1),shoulder,neck,(-.074,3.865,-.374),
          right,(-1.184,3.818,-1.779)),.055,'eee7d9'),
        ((elbow,toe,(-1.054,1.625,1.48)),.05,'e4dacd'),
        ((toe,(-.654,1.86,1.026),(-.274,2.787,1.038),left),.044,'d9c6b7'),
        (((.356,2.395,.527),(.27,2.81,.55),shoulder,(-.044,3.494,.577)),.048,'ebc2aa'),
        ((turn,(-.234,2.277,-.594),hinge,(.476,2.80,-1.772)),.048,'e5e1d4'),
        (((-.684,1.46,-1.3),hinge,(.356,3.55,-1.619),(.316,3.848,-1.545),
          right,(-.334,4.218,-.234)),.046,'f0eee4'),
        ((fork,(.066,3.403,-.249),(.176,4.468,-.04)),.047,'e6dccc'),
        ((arm,(.677,1.37,-1.843)),.049,'eee5d0')):
        art_tube(path,r,c,'L')
    for u,v in ((crest,left),(crest,right),(arm,(-.684,1.46,-1.3))):
        art_tube((u,v),.008,'afafa9','M')
    f=Frame(ART_ORIGIN,layer='M')
    for x,y,z in ART_FEET:
        f.post(x,z,.026,.049,.114,'6c7472',10)
        f.post(x,z,.063,.044,.073,'bdbdb2',9)
        for i in range(3):
            f.post(x+.091*cos(i*2*pi/3),z+.091*sin(i*2*pi/3),.075,.012,.009,'7a746b',6,layer='F')
    for u,v in ((crest,neck),(left,shoulder)):
        end=tuple(x+.094*(y-x) for x,y in zip(u,v))
        art_tube((u,end),.057,'b66456','L')


def forecourt():
    # F658-685: diagonal grey flags cover the open transverse plaza from
    # the reflecting basin to the lawn. Stay clear of the main portal.
    f=Frame((131.8,-1.70),layer='L')
    # Coarse modules. The stone shader adds the saw-cut grid in metres.
    w=2.99
    for i in range(22):
        for j in range(12):
            x=i*w;z=j*w
            a,b,c,d=(f.p(x+dx,.063,z+dz) for dx,dz in
                     ((.003,.003),(.003,w-.003),(w-.003,w-.003),(w-.003,.003)))
            if (i+j)%2:a,b,c,d=b,c,d,a
            k=1-.017*((i*7+j*3)%5)
            face([a,b,c,c],tint('939799',k),'L')
            face([a,c,d,d],tint('a7aaad',k),'L')
    for i in range(2):
        f.rect(32.89,35.98+i*.175,65.77,.141,.064,('bdbebe','778080')[i])


def side_court():
    # The blue border is also visible at the south end of the pair in the
    # wide shot (93). Use the four ground intersections from frame 294.
    # Flush surfacing only, no posts across the existing perimeter walk.
    f=Frame((-271.84,152.58),(.9794,-.2018),layer='L')
    f.rect(0,0,18.1,7.98,.071,'143557')
    f.rect(0,0,14.16,6.15,.077,'354940')
    for z in [-3.06,-2.36,2.36,3.06]:
        f.rect(0,z,14.16,.046,.086,'d3d6c3')
    for x in [-7.04,-6.23,-2.01,2.01,6.23,7.04]:
        f.rect(x,0,.046,6.13,.089,'dcdece')
    for s in (-1,1):
        f.rect(s*4.53,0,5.06,.047,.086,'d4d9c9')
    # Short linear drains along the outside edge.
    f.rect(0,-3.996,18.14,.084,.065,'40464a','M')


# F1354–1410. Low beds on the B side of the walk. Do not block
# the diagonal link by the small red room or narrow the east approach.
COURT_BEDS=((222.117,231.018,-138.911,2.796),(236.751,259.752,-139.247,2.517))


def tennis_lights():
    # F1383–1410. A pale pair of luminaires at either end of the
    # terrace, facing back over the court. Heights inferred from the
    # three window rows. Leave the low walk lights between them.
    for x,z in ((266.83,-82.26),(265.587,-204.262)):
        f=Frame((x,z),layer='L')
        f.post(0,0,.041,.296,.152,'acada5',10,.14)
        f.post(0,0,.337,9.126,.118,'f0efe6',10,.083)
        f.post(0,0,9.393,.122,.112,'d3d0c5',10,.106)
        f.box(-.128,9.326,0,.122,.127,1.19,'d7d9d3','eeeeea',True)
        for a in (-1.,1.):
            f.box(-.211,9.366,.456*a,.249,.284,.346,'c8c7bd','f8f6e6',True)
            f.box(-.346,9.374,.456*a,.037,.224,.286,'e3e5da','faf9e9')
            f.box(-.389,9.574,.456*a,.093,.052,.359,'d9dbd3',base=True)


def residence_walk():
    for left,right,z,w in COURT_BEDS:
        f=Frame(((left+right)/2,z),layer='L')
        length=right-left
        f.rect(0,0,length,w,.084,'41482a')
        for d in (-1,1):
            f.box(0,.061,d*w*.5,length+.078,.064,.086,'726958','928d7f')
            f.box(d*length*.5,.061,0,.082,.064,w-.027,'746d62','928e86')
        # Leave small gaps and irregular edges in the border. Taller
        # plants are instances with seasonal colour and actual shadows.
        for i in range(round(length/.852)):
            u=-length/2+.45+i*.844
            f.rect(u,.791*sin(3.*i),.789,.771,.086,'4c592d',layer='M')


def tree_court():
    # Cast square frames and gravel, flush with the dark setts. Retain
    # the existing drains on the approach to the library.
    for x,z in [(17.562,34.096),(25.19,33.89),(17.358,43.658),(26.826,44.184),
                (18.41,62.594),(26.3,62.594)]:
        f=Frame((x,z),layer='L')
        f.rect(0,0,1.722,1.722,.074,'554f44')
        f.rect(0,0,1.633,1.633,.076,'423e36')
        for j in range(4):
            g=f.sub(turn=j*pi*.5)
            g.box(0,.073,.823,1.529,.018,.108,'505050','686863',layer='M')
            for i in range(20):
                u=.103+.0291*i
                g.box(.419,.076,u,.652,.005,.009,'5e5c56',layer='F')
        f.post(0,0,.077,.022,.267,'473c31',11,layer='M')


def avenue():
    # F778. The coloured strip runs outside the clear six metre paths.
    # Both sides use the same fixing heights. Keep the crosswalk ends free.
    for side in (-1,1):
        f=Frame((33.2,7.5+side*12.75),layer='L')
        for i in range(10):
            x=9.3+8.03*i
            f.rect(x,side*1.04,7.97,1.27,.042,'46572d')
            for j in range(5):
                f.box(x-3.27+1.624*j,.034,side*.862,1.631,.324+.031*cos(x+j),.862,
                      tint('4b602d',.89+.093*sin(x+j)),'536634',layer='M')
        for x in (11.29,27.746,44.24,60.685,77.31):
            z=.534*side
            f.post(x,z,.012,3.346,.044,'c1c0ae',7,.032)
            f.box(x,3.27,z,.061,.053,.612,'95968e')
            for d in [-.238,.238]:
                f.box(x,2.94,z+d,.133,.326,.158,'cbc9b9','9b9d94')
                f.box(x,2.916,z+d,.148,.028,.169,'747574',layer='F')


# The spacing is constrained by the five post heads in F206, F353,
# F383 and F1431. No continuous crossbar over the pedestrian entrance.
BOLLARDS=([(129.398+2.287*i,155.919-.119*i) for i in range(5)]+
          [(193.105+2.211*i,154.902+.036*i) for i in range(5)])
GATE_LIGHTS=[(111.37,162.27),(212.46,164.33)]


def gateway():
    for x,z in BOLLARDS:
        f=Frame((x,z))
        f.post(0,0,.051,.128,.104,'646568',10,.099)
        f.post(0,0,.179,.462,.078,'cdd1cd',10,.076)
        f.post(0,0,.641,.048,.078,'848787',10)
        f.post(0,0,.689,.066,.08,'dddcd4',10,.073)
        f.post(0,0,.755,.009,.073,'a4a49f',10,.061)


def build():
    tennis_lights()
    residence_walk()
    gateway()
    avenue()
    tree_court()
    sculpture()
    forecourt()
    side_court()
