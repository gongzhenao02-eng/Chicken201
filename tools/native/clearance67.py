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
                'fwWhiteLamp','lantern','fw42Light'):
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
    from survey68 import local,U,END,STAIRS
    def reason(x,z,r):
        if 25<x<36 and -178<z<-166:
            lateral,depth=local(x,z)
            if abs(lateral-U)<1.14+r and 0<depth<END+r:return 'slope'
            if U-r<lateral<STAIRS+1.91+r and 0<depth<4+r:return 'slope'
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
        if -280<x<-259 and 2<z<48:
            u=(x+270.708-(z+6.25)/6)/hypot(1,1/6)
            if -8.11-r<u<-3.31+r:return 'window_walk'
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
        if 367.6<x<381.4 and -52.23<z<-46.9:return 'slope'
        if 330.66<x<346.04 and -9.85<z<-3.1:return 'sports'
        if 250.927<x<266.65 and -94.655<z<-64.197:return 'tennis'
        if 249.857<x<265.097 and -221.958<z<-186.218:return 'tennis'
        if 267.62<x<270.51 and -126.12<z<-65.95:return 'tennis'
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
        return d[i]<(widths[i]+r+.106)**2
    old=set()
    lamps=('fwWhiteLamp','fw42Light','lantern')
    for key,rows in flat.items():
        is_tree=key.startswith('canopy')
        if not (is_tree or key in lamps):continue
        kept=[]
        for row in rows:
            x,y,z,k,t=row
            radius=min(.48,.184*k+.121) if is_tree else .154
            # D07 / 072 and 048–049. Clear both legacy canopy imports and
            # later avenue plantings before shadow, trunk and LOD generation.
            plaza=(126<x<381 and -10<z<24.4) or (211<x<221 and -51<z<=-10)
            why='east-plaza' if plaza else reason(x,z,radius)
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
    for key in ('fwLime','fwFineTree','fw50Wash','fw42Ring','fw43Grille',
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
    for name in ('grass','petals','ginkgo'):
        flat[name][:]=[row for row in flat[name] if not
                       (126<row[0]<381 and -5<row[2]<24.4)]
    report=rules['field44']
    report.setdefault('removedFromApproach',[]).extend(p for p in report['restoredTrees'] if tuple(p) in old)
    report['restoredTrees']=[p for p in report['restoredTrees'] if tuple(p) not in old]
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
