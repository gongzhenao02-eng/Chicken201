"""Final placement pass before shadows, contact textures, vegetation and LOD.
Keep physical footprints of the survey paths, not their bounding rectangles.
"""
from math import cos,sin,hypot
from collections import Counter
from ground41 import uv

def discard_sites(flat, blocked):
    """Retire the whole planting and its fittings at the original coordinates."""
    for key,rows in flat.items():
        if key.startswith(('canopy','fw43Root','fw43Grille','fw42Ring')) or key in (
                'fwLime','fwFineTree','fw50Wash','ginkgo','grass','petals','fwSedge',
                'fwWhiteLamp','lantern','fw42Light','fw69TrackLamp','fw69CollegeLamp'):
            rows[:]=[p for p in rows if not blocked(p[0],p[2])]


def entrance(x,z,r):
    # Same gate, entry and approach as terrain.ground in site.ts. Never
    # scatter into the raised road, its kerbs or the centre of the apron.
    if abs(x-166.1108)<6.91+r and abs(z-144.992)<6.50+r:return True
    d=abs(x-166.1)
    v=z-172.39
    if d<28.6+r and abs(v)<.43+r:return True
    if abs(x-166.06)<20.66+r and .34-r<v<21.87+r:return True
    if -10.89-r<v<39.87+r and d<47.46+r:
        u=d-22.33
        t=v-24.11
        if (u if t<=0 else t if u<=0 else hypot(u,t))<15.76+r:
            if u>=6.28-r or v>0 or t>=6.28-r:return True
        if d>38.09-r and -3.78-r<v<21.87+r and (d<40.76+r or v<10.78+r):return True
    return False

def facade_test(plans):
    """The outer ring and all courtyard cutouts use the plan's even-odd rule.
    Plan coordinates are east/north. Instances use east/south. Test each
    trunk against the nearest *segment*, including its end points.
    """
    shapes=[]
    for building in plans:
        edges=[]
        for ring in building['rings']:
            for (x,n),(u,v) in zip(ring,ring[1:]+ring[:1]):
                dx,dz=u-x,n-v
                length2=dx*dx+dz*dz
                if length2:
                    edges.append((x,-n,-v,dx,dz,1/length2))
        if not edges:continue
        xs=[p[0] for p in edges]
        zs=[p[1] for p in edges]
        shapes.append((min(xs),max(xs),min(zs),max(zs),edges))
    from exterior59 import WINGS
    arcades=[(l,r,z,n) for z,n,spans in WINGS.values() for l,r in spans]
    def obstructed(x,z,r):
        for left,right,back,front,edges in shapes:
            if x<left-r or x>right+r or z<back-r or z>front+r:continue
            inside=False
            for a,b,v,dx,dz,inv in edges:
                if (b>z)!=(v>z) and x<a+dx*(z-b)/dz:inside=not inside
                t=max(0.,min(1.,((x-a)*dx+(z-b)*dz)*inv))
                if (x-a-t*dx)**2+(z-b-t*dz)**2<r*r:return True
            if inside:return True
        # Roof projections beyond the wall footprint, including the
        # curved arcade at the visitor centre and the two east returns.
        if 223.-r<x<248.+r and 142.72-r<z<149.+r:return True
        if 259.4-r<x<261.28+r and -140.4-r<z<-136.72+r:return True
        if 276.829-r<x<280.136+r and -222.269-r<z<-214.316+r:return True
        return any(l-r<x<h+r and -.2-r<(z-base)*n<2.011+r for l,h,base,n in arcades)
    return obstructed


def clear(rules,roads):
    flat=rules['iris']['campus']
    from atmosphere import water_mask
    water,_=water_mask()
    removed=[]
    def within(x,z,p,q,r):
        dx,dz=q[0]-p[0],q[1]-p[1]
        t=max(0.,min(1.,((x-p[0])*dx+(z-p[1])*dz)/max(1e-6,dx*dx+dz*dz)))
        return hypot(x-p[0]-dx*t,z-p[1]-dz*t)<r
    # Door axes run between the real sill and the exterior interaction point.
    doors=[]
    for door in rules['doors']:
        if door['active']:
            x,_,z=door['localAnchor']
            nx,nz=door['normal']
            doors.append(((x,z),(x+4.96*nx,z+4.96*nz),1.18))
    paths=[((x,z),(u,v),w*.5) for _,x,z,u,v,w in rules['survey37']['segments']]
    strips=[(a,b,cos(t),sin(t),1.5*k,int(knd[6:])/200*k)
            for knd,rows in flat.items() if knd.startswith('fwPath') and knd[6:].isdigit()
            for a,_,b,k,t in rows]
    from survey68 import local,U,END,RIGHT,COUNT,RUN
    from crossing69 import on_turn
    def reason(x,z,r):
        if -330.1<x< -292. and -82.88<z< -75.15:return 'north-gallery'
        if -330.1<x< -298.33 and -75.15<=z< -61.92:return 'water-court'
        if 137<x<159 and -68<z<-57 and on_turn(x,z,r):return 'curve'
        if 25<x<36 and -178<z<-166:
            lateral,depth=local(x,z)
            if abs(lateral-U)<1.14+r and 0<depth<END+r:return 'slope'
            if U-r<lateral<RIGHT+COUNT*RUN+.33+r and 0<depth<4+r:return 'slope'
        if 118.7-r<x<126+r and 56.9-r<z<77.4+r:return 'library'

        if 201<x<259 and 147<z<159:return 'visitor'
        if 28.2<x<31.52 and -125.2<z<-116.22:return 'glazing'
        if -191<x<-144 and 90.83<z<94.2:return 'basin'
        if -145<x<-71 and 91.4<z<93.21:return 'basin'
        for a,b,nx,nz,w,d in rules['paving67']:
            u=x-a
            v=z-b
            if abs(u*nz-v*nx)<w+r and abs(u*nx+v*nz)<d+r:return 'paved'
        if entrance(x,z,r):return 'gate'
        if 47<x<140 and -181.93-r<z<-179.06+r:return 'college'
        if abs(x-12.507)<.02 and abs(z+100.355)<.02:return 'stone'
        if 214.3<x<217.7 and -72.2<z<-69.6:return 'dorm'
        if -278.05-r<x<-243.11+r and -176.1-r<z<-158.79+r:
            if not (abs(z+161.834)<.01 and any(abs(x-u)<.01 for u in (-264.9,-257.1))):return 'parking'
        if -376<x<-332.8 and -10.3-r<z<-2.64+r:return 'west'
        if -211.4-1.57-r<x<-211.4+1.57+r and -88<z<-24:return 'bridge'
        if -238.2<x<-156 and -24.42-r<z<-19.54+r:return 'bridge'
        if -61.39<x<-58.52 and 114.96<z<124.41:return 'ib_stairs'
        if -199.4<x<-64.4 and 112.43-r<z<115.85+r:return 'gallery'
        if -137<x<-115 and 88.76-r<z<103.34+r:return 'runnel'
        if -113.1<x<-110.7 and 15.47<z<33:return 'west_lobby'
        if -282<x<-255 and 1<z<87:
            from west69 import local as west_local
            u,d=west_local(x,z)
            if 8.31-r<u<90.91+r and 3.31-r<d<5.518+r:return 'window_walk'
        if -333.-r<x<-280.44+r and -23.48-r<z<-17.45+r:return 'west_drive'
        if 65.97<x<73.6 and -10.1<z<9.3:return 'community'
        if 193.4<x<208.83 and 48.65<z<57.31:return 'admin'
        if 365.18<x<383.9 and -143.24<z<-136.76:return 'underpass'
        if 145.2<x<151.4 and -228<z<-52:return 'spine'
        if -314.72<x<-290.6 and -60.33<z<-57.27:return 'pergola'
        for a,b,c,s,w,h in strips:
            dx,dz=x-a,z-b
            if abs(dx*c-dz*s)<w+r and abs(dx*s+dz*c)<h+r:return 'slab'
        for dx,dz in ((0.,0.),(r,0.),(-r,0.),(0.,r),(0.,-r)):
            u,v=map(round,uv(x+dx,z+dz))
            if 0<=u<roads.width and 0<=v<roads.height and roads.getpixel((u,v))>64:return 'road'
        if any(within(x,z,p,q,w+r) for p,q,w in paths):return 'path'
        if any(within(x,z,p,q,w+r) for p,q,w in doors):return 'entry'
        for a,_,b,k,t in flat['fwZebra']:
            dx,dz=x-a,z-b
            if abs(dx*cos(t)-dz*sin(t))<4.75*k+r and abs(dx*sin(t)+dz*cos(t))<2.1*k+r:return 'crossing'
        from concourse69 import MOUTH,SILL,AXIS,HALF
        if MOUTH-.3<x<SILL+.25 and abs(z-AXIS)<HALF+.324:return 'slope'
        if 270.83<x<294.41 and -9.85<z<-3.1:return 'sports'
        if 250.927<x<266.65 and -94.655<z<-64.197:return 'tennis'
        if 249.857<x<265.097 and -221.958<z<-186.218:return 'tennis'
        if 267.62<x<270.51 and -126.12<z<-67.9:return 'tennis'
        if -288.7<x<-245 and -161.06<z<-155.27:return 'parking'
        return None
    # Test the exact offset of the road section as well as the antialiased
    # colour mask. The latter smooths over some short ramps and junctions.
    import numpy as np
    from ring49 import Drive
    drive=Drive()
    widths=np.interp(drive.span,drive.breakpoints,drive.widths)
    def ring_hit(x,z,r):
        d=(drive.pts[:,0]-x)**2+(drive.pts[:,1]-z)**2
        i=d.argmin()
        extra=0.
        if abs(drive.span[i]-drive.bay-8.85)<14.:
            dx,dz=drive.axis[i]
            X,Z=drive.pts[i]
            if (z-Z)*dx-(x-X)*dz>0:extra=drive.layby(drive.span[i])
        return d[i]<(widths[i]+extra+r+.106)**2
    facade=facade_test(rules['plans'])
    old=set()
    from gymcourt69 import SITES
    from plaza69 import TREE_LINE
    sports_sites=SITES|set(TREE_LINE)
    lamps=('fwWhiteLamp','fw42Light','lantern','fw69TrackLamp','fw69CollegeLamp')
    for key,rows in flat.items():
        is_tree=key.startswith('canopy')
        if not (is_tree or key in lamps):continue
        kept=[]
        for row in rows:
            x,y,z,k,t=row
            radius=min(.48,.184*k+.121) if is_tree else .154
            # D07 / 072 and 048–049. Clear both legacy canopy imports and
            # later avenue plantings before shadow, trunk and LOD generation.
            plaza=((126<x<381 and -10<z<24.4) or (211<x<221 and -51<z<=-10)) and (x,z) not in sports_sites
            why='east-plaza' if plaza else reason(x,z,radius)
            if not why and facade(x,z,max(radius,.463) if is_tree else radius):why='facade'
            if not why and ring_hit(x,z,radius):why='ring'
            if not why and any(water.getpixel((int(1280+3*(x+du)),int(960+3*(z+dv))))
                               for du,dv in ((0.,0.),(radius,0.),(-radius,0.),(0.,radius),(0.,-radius))):
                why='basin'
            # Remove duplicate generic runs on top of the photographed fittings.
            if key=='fw42Light' and (z>94 or (-51<x<30 and z>65)):
                why=why or 'repeated'
            if key=='lantern' and (x<-114 or (-54<x<15 and -19<z<78) or
                                   (249<x<267 and -215<z<-45) or z>158):
                why=why or 'legacy'
            if key=='fwWhiteLamp' and (z==-87.21 or z==-87.33 or z==-87.39):
                why=why or 'repeated'
            if why:
                removed.append((key,x,z,why))
                if is_tree:old.add((x,z))
            else:kept.append(row)
        rows[:]=kept
    from survey37 import TREE_ROWS
    flat['fwSedge'][:]=[p for p in flat['fwSedge'] if (p[0],p[2]) not in TREE_ROWS]
    for key in ('fwLime','fwFineTree','fw50Wash','fw69SeatFork0','fw69SeatFork1','fw42Ring','fw43Grille',
                'fwSedge','ginkgo','grass','petals','fw43Root0','fw43Root1','fw43Root2','fw43Root3'):
        if key in flat:flat[key][:]=[p for p in flat[key] if (p[0],p[2]) not in old]
    # Do not retain a brace whose splayed foot extends onto a walking line.
    for key in ('fwLime','fwFineTree'):
        protected=[]
        for row in flat[key]:
            x,_,z,k,t=row
            if reason(x,z,.89*k) or ring_hit(x,z,.89*k):
                flat['fw50Wash'].append(row)
            else:protected.append(row)
        flat[key][:]=protected
    for key in ('grass','ginkgo','petals','v41GrassEdge','v38Grass','v38Hedge','fwBorder0',
                'fwBorder1','fwBorder2','fwBorder3','v38Ground','v38Clipped','fw43Root0',
                'fw43Root1','fw43Root2','fw43Root3'):
        if key in flat:
            radius=.36 if key in ('grass','ginkgo','petals') else .048
            flat[key][:]=[p for p in flat[key] if not reason(p[0],p[2],radius)
                         and not ring_hit(p[0],p[2],radius)]
    # Offset tufts in nature.arrange are not centred on their old tree.
    flat['grass'][:]=[row for row in flat['grass'] if not (126<row[0]<381 and -5<row[2]<24.4)]
    # The autumn and spring layers follow the final crown coordinates.
    # March flowers only occur under their own ornamental. December uses
    # neither overlay. The outer tip of the mulch mesh is <1.55 m at unit
    # scale. Shrink it beside paths and in the narrow raised beds.
    for cue,family,stride in (('ginkgo',3,4),('petals',2,1)):
        spots=[]
        for x,y,z,k,t in flat['canopy'+str(family)][::stride]:
            radius=min(1.22,k*1.03)
            for trial in (radius,.838,.649,.436):
                r=min(trial,radius)
                if reason(x,z,r) or ring_hit(x,z,r):continue
                spots.append([x,round(y+.012,3),z,round(r/1.61,3),t])
                break
        flat[cue]=spots
    report=rules['field44']
    # Some approach rows have already been retired with their original
    # verge. Report the final positions, not the intermediate import set.
    final={(x,z) for key,rows in flat.items() if key.startswith('canopy') for x,_,z,*_ in rows}
    report.setdefault('removedFromApproach',[]).extend(p for p in report['restoredTrees'] if tuple(p) not in final)
    report['restoredTrees']=[p for p in report['restoredTrees'] if tuple(p) in final]
    rules['vegetation38']['crownCounts']=[len(flat['canopy'+str(i)]) for i in range(7)]
    rules['vegetation38']['bracedTrees']=len(flat['fwFineTree'])+len(flat['fwLime'])
    rules['site50']['verges']['wash']=len(flat['fw50Wash'])
    for name in ('precincts43','lakeshore42'):
        for k in ('components','instances'):
            meta=rules[name].get(k)
            if isinstance(meta,dict):
                for key in meta:
                    if key in flat:meta[key]=len(flat[key])
    print('Exterior clearances',dict(Counter(row[-1] for row in removed)))
    return removed
