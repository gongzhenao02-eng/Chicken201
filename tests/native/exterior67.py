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
pole_keys=('fw42Light','fwWhiteLamp','lantern')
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
assert not any(126<x<381 and -10<z<24.4 for x,z in centres|poles)
assert all(len(mesh(key))>10 for key in ('fw67EventNorth','fw67EventSouth','fw67GuardAB'))
checks.extend((x,z,.085) for x,z in [(-353.61,-1.52),(-365.22,-1.09),(-273.1,-176.42),(-257.16,-176.42)])
for z in (-21,-39):
    x,_,b=road.pt(road.at(-333,z),4.073,0)
    checks.append((x,b,.092))
# Four double stripes in B07 each comprise two edges and a pale middle.
band_count=22+4*2
parking=[-85.46,77.994,0.,1.,2.27,2.4085]
assert data['paving67'].count(parking)==1
assert sum(p!=parking for p in data['paving67'])==68-22+band_count
# Cross-check the rendered atlas independently of the source polygons.
water=Image.open(root/'app/pack/estuary.png').getchannel(2)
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
assert not any(45.66<x<181.74 and -52.95<z<-49.75 for x,z in centres|poles)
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
    assert walk(x,z),(x,z,'invisible obstacle')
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
assert len(layout['fwGauge'])==3
p=mesh('fw62East')
for i in range(4):
    assert np.any((abs(p[:,1]-(11.127+1.153*i+.037))<.001)&(abs(p[:,0]-(179.28-4.3+20.971))<.002)),i
for key in layout:
    if key.startswith('fw67') and layout[key]:
        assert np.all(np.isfinite(verts(key)))
print('PASS',len(centres),'canopy roots,',len(poles),'standalone lights,',len(checks),'total sites,',
      len(layout['fwZebra'])+len(crossings),'crossing sections,',round(road.length,2),'m of ring road, 3 stairwells and 4 blades')
