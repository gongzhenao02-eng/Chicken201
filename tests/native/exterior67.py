"""Read the final web pack. Test physical road offsets and the exported geometry."""
from portal51_check import layout, data, mesh, verts, root
from PIL import Image
import numpy as np
import math
from ring49 import Drive
from landscape57 import RESIDENCE
from site50 import GROVE, LAMPOSTS
from fieldwork import MASTS
from survey37 import OBSOLETE_POLES, TREE_ROWS
from clearance67 import clear
from copy import deepcopy

assert not data['conference48']['moves']
assert not any(k.startswith(('v41Screen','fwSkyline')) for k in layout)
road=Drive()
width=np.interp(road.span,road.breakpoints,road.widths)
asphalt=Image.open(root/'public/site57.png').getchannel(1)
# No residual candidates if the final atlas and the actual run-time paths
# are passed into the compiler a second time.
check=deepcopy(data)
result=clear(check,asphalt)
assert not result,result
for key in ('fwLime','fwFineTree','fw50Wash','fw42Ring','fw43Grille','v38Clipped','grass'):
    assert check['iris']['campus'][key]==layout[key],key
centres={(x,z) for i in range(7) for x,y,z,*_ in layout['canopy'+str(i)]}
assert all((x,z) in centres for x,_,z,*_ in layout['fw43Grille'])
assert not set(TREE_ROWS).difference(centres)
assert set(TREE_ROWS)<={(x,z) for x,_,z,*_ in layout['fw50Wash']}
assert not (centres & {(73.231,-5.854),(67.859,-5.712),(202.854,55.865)})
assert data['ring49']['lamps']==0 and not any(k.startswith('fw49Verge') for k in layout)
assert not any(k in layout for k in ('fw45Clay','fw45Sage','fw48Way0'))
assert len(layout['fw67Directory'])==1
for key in ('bed0','bed1','bed2','bicycle','bicycleOchre','posters','bins','rack','lantern'):
    assert not any(abs(x-166.111)<7 and 211<z<269 for x,y,z,*_ in layout[key]),key
pole_keys=('fw42Light','fwWhiteLamp','fw69TrackLamp','fw69CollegeLamp','lantern')
poles={(p[0],p[2]) for k in pole_keys for p in layout[k]}
assert sum(len(layout[k]) for k in pole_keys)==len(poles)
assert not poles.intersection(OBSOLETE_POLES)
assert not any(-276<x<-245 and -156.17<z<-145.84 for x,z in poles)
# Use independent straight sections and circular trunk samples. Include
# the planted courtyards and lamps embedded in the larger static meshes.
checks=[(x,z,.145) for x,z in centres|poles]
checks.extend((x,z,.139) for x,z,*_ in RESIDENCE)
assert set(GROVE)<=centres
assert not any(-287.37<x<-287.35 and -68.15<z<-68.13 for x,z in centres)
assert not any(abs(x+121.56)<.01 and abs(z-35.989)<.01 for x,z in LAMPOSTS)
assert all(mesh('fw63Ring'+str(i))[:,1].max()<2.1 for i in range(4))
checks.extend((x,z,.129) for x,z in LAMPOSTS)
checks.extend((x,z,.27) for x,z in MASTS)
# The old four test posts and their two neighbours left with basin parts 12–15.
basin=mesh('fw44Basin')
assert basin[:,1].max()<.10 and basin[:,0].max()<172.42
from gymcourt69 import SITES
from plaza69 import TREE_LINE
assert set(TREE_LINE)<=centres
assert not (set(TREE_LINE)&poles)
assert len(SITES)==49
assert SITES <= centres|poles, SITES-(centres|poles)
for x,z in centres|poles:
    if 126<x<381 and -10<z<24.4:
        if (x,z) in TREE_LINE:
            assert (275.246<x<317.883 or 322.293<x<362.632) and 18.<z<20.
            continue
        assert (x,z) in SITES and x>=216.631 and z< -3.978,(x,z)
        assert not 271.076<x<294.04,(x,z)
    assert not (383.212<x<384.679 and -44<z< -3.978),(x,z)
assert all(len(mesh(key))>10 for key in ('fw67EventNorth','fw67EventSouth','fw67GuardAB'))
checks.extend((x,z,.085) for x,z in [(-353.61,-1.52),(-365.22,-1.09)])
p=mesh('fw64Parking')
tops=p[p[:,1]>4.89]
for x in (-266.954,-251.51):
    head=tops[abs(tops[:,0]-x)<.327]
    assert len(head)>10 and np.all(abs(head[:,2]+176.957)<.25)
    checks.append((x,-176.957,.095))
assert not np.any((p[:,1]>2.24)&(p[:,2]>-176.4))
for z in (-15.82,-39):
    x,_,b=road.pt(road.at(-333,z),4.073,0)
    checks.append((x,b,.092))
# Four double stripes in B07 each comprise two edges and a pale middle.
band_count=22+4*2
parking=[-85.46,77.994,0.,1.,2.27,2.4085]
assert data['paving67'].count(parking)==1
# Replace 6 superimposed west lanes, the continuous trellis apron,
# the old observatory path and the parking slab with localized walks.
# These centres are check points from the estate plan, independent of
# the generators. A missing or doubled paving footprint must fail.
replaced=[(-181.08,70.4),(-272.64,9.06),(-270.27,23.28),(-267.54,39.63),
          (-264.66,56.9),(-261.66,74.89),(-321.27,-22.6),(-310.74,-22.6),
          (-297.81,-22.6),(-285.8,-22.6),(-306.52,-58.83),(-282.37,-58.83),
          (151.,-228.49),(182.,-228.49),(213.,-228.49),(244.,-228.49),
          (31.96,52.86),(30.85,-185.05),(221.79,-226.28),(205.496,-226.142),(86.647,-218.105),
          (-275.05,-5.62),(-275.68,-16.74),(-278.34,-14.75),
          (250.444,-142.41),(234.36,-144.884),
          (127.361,-99.119),(169.2325,-103.335)]
for a,b in replaced:
    assert sum(abs(x-a)<.012 and abs(z-b)<.012 for x,z,*_ in data['paving67'])==1,(a,b)
# 3772. Both full stair widths are protected, with the same extents
# as their top treads. No obsolete buried pad under the side plantings.
for p in ([205.496,-226.142,0,-1,1.574,1.756],[86.647,-218.105,0,-1,1.536,3.713]):
    assert any(np.allclose(p,a,atol=.0001,rtol=0) for a in data['paving67'])
assert not any(abs(z+227.221)<.02 and abs(x-205.496)<.02 for x,z,*_ in data['paving67'])
assert len(set(map(tuple,data['paving67'])))==len(data['paving67'])
# 3953–3960. Six consecutive pieces on the east–west survey,
# six right-angle links, four aprons and a single approach to door 51.
walk=[p for p in data['paving67'] if 37<p[0]<208 and -65<p[1]<-33]
assert len(walk)==17
tiles=sorted((a-w,a+w) for a,b,_,_,w,d in walk if b==-56 and d>1.8)
assert len(tiles)==6 and abs(tiles[0][0]-37.551)<.01 and abs(tiles[-1][1]-206.989)<.01
assert all(0<=c-b<.004 for (_,b),(c,_) in zip(tiles,tiles[1:]))
for u,v in [(38.02,-58.91),(88.97,-58.15),(102.07,-61.23),(148.,-58.90),
            (121.34,-44.99),(159.69,-50.11),(60.,-44.994),(48.81,-39.58),
            (79.67,-39.99),(102.36,-39.13),(114.075,-40.07)]:
    assert sum(abs(u-a)<.012 and abs(v-b)<.012 for a,b,*_ in walk)==1,(u,v)
assert not any(37.55<x<207 and abs(z+56.)<.01 for x,_,z,*_ in layout['fwPath320'])
# 3741, 3745, 3749: north scooter strip, fan-shaped approach
# to the tennis court, and the short spur to the ramp.
for x,z in ((266.4425,-164.829),(259.4345,-181.857),(273.595,-221.129)):
    assert sum(abs(a-x)<.02 and abs(b-z)<.02 for a,b,*_ in data['paving67'])==1
# 3582, 3635 and 3641. Four rectangular apron patches were replaced
# by nine edge-to-edge paving areas, with a narrower run by the stair.
outside=[p for p in data['paving67'] if p[0]>378 and -197<p[1]<-78]
assert len(outside)==9
for x,z in ((379.851,-151.),(381.88,-140.),(379.856,-132.),(379.85,-120.),
            (382.912,-116.),(379.846,-115.),(380.646,-108.),
            (381.92,-92.),(380.252,-82.)):
    assert sum(abs(x-a)<d and abs(z-b)<w for a,b,nx,nz,w,d in outside)==1,(x,z)
assert not any(abs(a-382.196)<d+1.329 and abs(b+123.391)<w+5.892 for a,b,nx,nz,w,d in outside)
assert [219.469,-21.256,-1,0,2.219,2.837] in data['paving67']
assert [269.024,-11.976,0,1,3.727,2.336] in data['paving67']
# D: 11 dark runs, intervening pale slabs and the two pale ends. Other
# rectilinear walks replace three stretches of the old straight line.
bandsD=[p for p in data['paving67'] if p[2:4]==[1,0] and abs(p[1]+191.7345)<.002]
assert len(bandsD)==23
assert all(abs(p[4]-5.8375)<.001 for p in bandsD)
ends=sorted((a-h,a+h) for a,_,_,_,_,h in bandsD)
assert abs(ends[0][0]-181.982)<.001 and abs(ends[-1][1]-218.561)<.001
assert all(abs(a-b)<.001 for (_,a),(b,_) in zip(ends,ends[1:]))
assert sum(p!=parking for p in data['paving67'])==(
    68-22+band_count-10+len(replaced)-8+len(walk)+3-4+len(outside)-3+20+len(bandsD))
# Every slab across the bend is a single layer. Both sides touch the
# tennis path without a second raised or sunken strip underneath.
continuation=sorted((a-w,a+w) for a,b,nx,nz,w,d in data['paving67']
                    if abs(b+181.857)<.001 and nz==1 and a>218)
assert len(continuation)==3
assert abs(continuation[-1][1]-267.648)<.001
assert all(abs(a-b)<.001 for (_,a),(b,_) in zip(continuation,continuation[1:]))
assert not any(abs(x-195)<1 and abs(z+192.4)<1 for x,_,z,*_ in layout['fwCourt'])
# Cross-check the rendered atlas independently of the source polygons.
# estuary.png is an intermediate compiler input. Inspect the actual
# released field, including the edits to the deck and exterior ponds.
assert 'estuary.png' not in data['assets']
water=Image.open(root/'public/relief57.png').getchannel(2)
for x,z,wet in ((371,6,True),(374,8,True),(371,-2,False),(370,0,False),(371,11.64,False)):
    assert bool(water.getpixel((int(1280+3*x),int(960+3*z))))==wet,(x,z)
for x,z in centres|poles:
    for j in range(12):
        u=x+.2*math.cos(j*math.pi/6)
        v=z+.2*math.sin(j*math.pi/6)
        assert water.getpixel((int(1280+3*u),int(960+3*v)))==0,(x,z,'water')
    assert not (201<x<259 and 147<z<159)
    assert not (13<x<35 and 42.7<z<59.9)
    assert not (62.4<x<107 and -188.76<z<-172.36)
assert not any(87<x<108 and abs(z+175.02)<.01 for x,_,z,*_ in layout['fwBorder0'])
assert not any(-191<x<-71 and 92<z<112 for name in ('rushes','shoreIris','v40Wetland')
               for x,_,z,*_ in layout[name])
assert not any(abs(x-206.268)<.01 and abs(z+71.474)<.01 for x,_,z,*_ in layout['fwFineReveal9x11'])
for door in (41,48):
    assert mesh('fw67Court'+str(door))[:,1].max()<1.
bands=[(x,z,dx,dz,w,h) for x,z,dx,dz,w,h in data['paving67'] if 62<x<108 and abs(z+180.56)<.01]
assert len(bands)==band_count
assert sum(abs(h-.095)<1e-5 for *_,h in bands)==8
assert sum(abs(h-.154)<1e-5 for *_,h in bands)==4
assert all((dx,dz)==(1,0) and abs(w-8.21)<.001 for x,z,dx,dz,w,h in bands)
intervals=sorted((x-h,x+h) for x,_,_,_,_,h in bands)
assert abs(intervals[0][0]-62.4)<.001 and abs(intervals[-1][1]-107)<.001
assert all(abs(b[0]-a[1])<.001 for a,b in zip(intervals,intervals[1:]))
assert any(abs(x+149.547)<.001 and z+d>161.56 and abs(z-d-157.47)<.002
           for x,z,_,_,w,d in data['paving67'])
assert not any(row[0] in ('STOOL','TABLE') for row in data['garden'])
assert not any(-140<x<-115 and 88<z<93 for x,_,z,*_ in data['scenes']['campus']['boxes']['ad684b'])
assert not any(-225<x<-197 and -64<z<-42 for x,_,z,*_ in data['scenes']['campus']['boxes']['ffcb7b'])
# Check the whole length and width of the single path. Include a
# 25 cm trunk/pole margin and the wider tripod feet in the same test.
assert not any(37.55<x<207 and abs(z+56)<2.073 for x,z in centres|poles)
for tag in ('fwLime','fwFineTree'):
    for x,_,z,k,_ in layout[tag]:
        if 37.55<x<207:assert abs(z+56)>1.823+.86*k,(tag,x,z)
for i in (1,2,3,5):
    p=mesh('fw67NorthWalk'+str(i))
    assert np.count_nonzero(p[:,1]>.08)>=12
embedded=[(x,z,.225) for name,items in layout.items() if name.startswith('fw55Pennon')
          for x,_,z,*_ in items]
assert len(embedded)==8 and not {(x,z) for x,z,_ in embedded}.intersection(poles)
checks.extend(embedded)
# Embedded posts also have to clear the same paths, slabs and entrances
# as standalone ones. The outer ring and crossings are checked again below.
for x,z,r in checks:
    if (x,z) not in centres|poles:
        check['iris']['campus']['fwWhiteLamp'].append([x,0,z,1,0])
assert not clear(check,asphalt)
# Traverse the actual width and orientation of every ring crossing,
# in addition to the independent paths in the instance registry.
crossings=[(-333,-30),(-128,-155),(-49,-169),(148,-233),(351,-233),
           (390,-56),(390,9),(209,158),(122,158),(-49,176),(-149,175)]
assert len(crossings)==data['ring49']['crossings']
for u,v in crossings:
    t=road.at(u,v)
    a,b,dx,dz=road.frame(t)
    w=road.width(t)
    for x,z,r in checks:
        assert abs((x-a)*dx+(z-b)*dz)>1.87+r or abs((x-a)*dz-(z-b)*dx)>w+r,(x,z,u,v)
for x,z,r in checks:
    for a,b,nx,nz,w,d in data['paving67']:
        dx,dz=x-a,z-b
        assert abs(dx*nz-dz*nx)>w+r or abs(dx*nx+dz*nz)>d+r,(x,z,'paving',a,b)
    dist=np.hypot(road.pts[:,0]-x,road.pts[:,1]-z)
    assert (dist-width).min()>r,(x,z,'ring')
    for j in range(13):
        u=x+r*math.sin(j*math.pi/6)
        v=z+r*math.cos(j*math.pi/6)
        assert asphalt.getpixel((round(1024+u*2.5),round(768+v*2.5)))<128,(x,z,'asphalt')
    for a,_,b,k,t in layout['fwZebra']:
        u,v=x-a,z-b
        assert abs(u*math.cos(t)-v*math.sin(t))>k*4.75+r or abs(u*math.sin(t)+v*math.cos(t))>k*2.1+r
for key in ('fwLime','fwFineTree','fw50Wash'):
    for x,_,z,k,t in layout[key]:
        assert (x,z) in centres
# Recover the tread lips from their packed vertex positions.
north=mesh('fw67NorthEdge')
assert abs(north[:,1].max()-4.058)<.004
u,v,e,b=data['anchor']
k=data['meterScale']
grid=np.unpackbits(np.fromfile(root/'public/campus.stand',dtype=np.uint8),bitorder='little').reshape(-1,data['scenes']['campus']['w'])
def walk(x,z):
    return grid[round(v+(z-b)*k),round(u+(x-e)*k)]
for x,z in (*OBSOLETE_POLES,(194.4,17.736),(-86.2,80.2),(-121.56,35.989),(372.064,-245.386),
            (365.366,-245.386),(-352.718,.992),(178.55,214.71)):
    # Two retired poles fell entirely inside the measured stair wall and
    # the aligned scooter shelter in 3641/3582. The walk is on the west.
    if x in (249,297,321,345,369) and z==-6.45:
        # 3667–3698. The old lamps sat within the line of earth beds.
        # Check the kerb and both sides of the relocated through way.
        assert not walk(x,z) and not walk(x,-4.48)
        assert all(walk(x,q) for q in (-3.43,-1.711,.06)),(x,z)
        continue
    if x==383.7 and z in (-129,-99):
        assert not walk(x,z),(x,z,'stair or wheels')
        assert walk(379.8 if z==-129 else 381.88,z),(x,z,'outside passage')
        continue
    assert walk(x,z),(x,z,'invisible obstacle')
for z in np.arange(-134.85,-117.65,.131):
    for x in (379.4,379.94,380.35):assert walk(x,z),(x,z,'door to stair')
for z in np.arange(-108.92,-83.84,.131):
    for x in (381.334,381.893,382.264):assert walk(x,z),(x,z,'cycle aisle')
for x in np.arange(63.,107.,.2):
    for z in (-181.,-180.,-179.):assert walk(x,z),(x,z,'red court')
for x in np.arange(13.4,36.,.2):
    for z in (50.,51.,52.):assert walk(x,z),(x,z,'library')
for p in [(91.,-172.),(107.,-172.),(26.811,44.289),(26.2,52.615),(75.105,-176.608)]:
    assert walk(*p),p
for x in (-153.,-149.55,-146.):
    for z in np.arange(157.55,161.6,.16):assert walk(x,z),(x,z,'IB south apron')
for x in np.arange(359.,374.,.15):
    for z in (-202.,-201.,-200.):assert walk(x,z),(x,z,'side stair')
assert not walk(366,-203.5) and not walk(362,-208) and not walk(357,-213)
p=verts('fwGauge')
for j in range(12):
    y=.036-(j+1)*.168
    z=-2.29+j*.307
    assert np.any((abs(p[:,0]-1.295)<.001)&(abs(p[:,1]-y)<.001)&(abs(p[:,2]-z)<.055)),j
assert len(layout['fwGauge'])==1
cover=mesh('fw69StandStair')
for j in range(22):
    lip=(abs(cover[:,1]-(.054-.159*(j+1)))<.002)&(abs(cover[:,2]-(-123.391+3.805-j*.344))<.092)
    assert np.count_nonzero(lip)>=4,j
assert np.all([walk(379.757,z) for z in np.arange(-135.43,-115.1,.164)])
assert np.all([walk(381.82,z) for z in np.arange(-109.1,-81.37,.177)])
assert np.allclose(layout['fwGauge'][0],[369.41,0,-69.002,1,-math.pi/2],atol=.001)
assert layout['fw69StandStair']==layout['fw67GlassStand']==[[382.196,0,-123.391,1,0]]
assert layout['fw69FieldCover']==[[268.862,0,-71.804,1,0]]
for x,z in [(381.,-185.6),(382.,-92.3),(319.3,-205.9),(360.,-74.),(276.,-75.)]:
    assert walk(x,z),(x,z,'retired athletics footprint')
assert len(layout['fw69TrackHatch'])==1
assert layout['fw69TrackHatch']==layout['fw67GlassRoad']
assert layout['fw69TrackHatch'][0][:3]==[278.716,.408,-217.541]
p=mesh('fw62East')
# 0675–0684. All four blades cross the previous central pier. They
# terminate inside both returns and no blade intersects the portal.
for i in range(4):
    row=p[abs(p[:,1]-(16.38+1.053*i+.0385))<.001]
    assert np.isclose(row[:,0].min(),146.728,atol=.002)
    # The east return meets the south edge at 201.523 without overlap.
    assert np.isclose(row[:,0].max(),202.331,atol=.002)
    for x in (201.523,202.331):
        z=row[np.isclose(row[:,0],x,atol=.002,rtol=0),2]
        assert np.allclose([z.min(),z.max()],[-12.6925,-8.974],atol=.002)
assert not any(134<x<199 and abs(z+10.51)<.12 for x,_,z,*_ in layout['fwFin'])
p=mesh('fw47Community')
assert 11.87<p[:,1].max()<11.91
# 072. Four clear lites share three intermediate mullions.
# Check actual horizontal intervals and head heights, not just vertex count.
lites=mesh('fw67GuardAtriumCenter').reshape(-1,4,3)
assert len(lites)==4
assert np.allclose(lites[:,:,0].mean(1),179.28+np.arange(-1.5,2,1)*1.42,atol=.001)
assert np.allclose(np.ptp(lites[:,:,0],axis=1),1.372,atol=.001)
assert np.allclose(lites[:,:,1].min(1),3.591,atol=.001)
assert np.allclose(lites[:,:,1].max(1),10.936,atol=.001)
assert np.allclose(lites[:,:,2],-9.804,atol=.001)
for key in layout:
    if key.startswith('fw67') and layout[key]:
        assert np.all(np.isfinite(verts(key)))
print('PASS',len(centres),'canopy roots,',len(poles),'standalone lights,',len(checks),'total sites,',
      len(layout['fwZebra'])+len(crossings),'crossing sections,',round(road.length,2),'m of ring road, 4 stairwells and 4 blades')
