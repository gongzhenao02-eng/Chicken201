"""Independent checks on unpacked client geometry and the rendered road atlas."""
from portal51_check import mesh,layout,verts,root,data
from PIL import Image
import numpy as np
from math import sin,cos
from creek45 import local as creek
from survey68 import local,HEAD,TOE,END,U
from ring49 import Drive

for key,material in dict(fw68G26=28,fw68Steel=24,fw63Service=28,fw64Ramp=28,
                        fw64North=28,fw68Seats=25,fw68QuayRail=24,fw68QuayHedge=27).items():
    for name in (key,'far'+key):
        if name==key or name in data['relief36']:
            assert data['relief36'][name]==material,name

# AB, photos 4959–4965. Check the actual deck, not the suggested camera.
sill=mesh('fw47Sill')
island=sill[(abs(sill[:,1]-.64)<.004)&(sill[:,0]<-66)&(sill[:,2]>10)&(sill[:,2]<45)]
assert np.allclose([island[:,2].min(),island[:,2].max(),island[:,0].max()],
                   [26.46,38.28,-67.42],atol=.005)
assert mesh('fw63Island')[:,1].max()<.7
cove=mesh('fw63Cove')
assert abs(cove[:,0]+114.42).max()<.06 and abs(cove[:,2]-49.1).min()>1.67
south=mesh('fw47South')
reveal=south[(abs(south[:,0]+81.28)<.283)&(abs(south[:,1]-5.82)<3.23)]
assert any(abs(reveal[:,2]-72.41)<.002)
for x,z in ((215,-196),(84,-92.7)):
    for k in ('fwSeatEdge','fw43SeatPlinth'):
        assert not any(abs(a-x)<1 and abs(c-z)<1 for a,_,c,*_ in layout[k])
assert not any(abs(a-266)<1 and abs(c+74)<1 for a,_,c,*_ in layout['fwStud'])

# Three parked vehicles in photo 4965. Keep the ramp clear.
parked=[(x,z) for k,v in layout.items() if k.startswith('fwScoot')
        for x,_,z,*_ in v if -89<x<-79 and 76<z<81]
assert len(parked)==3 and all(x<-83.5 for x,z in parked)
# Only the confirmed E20 face reaches the east bank. Verify both
# submerged joints and a projecting cap, leaving the central steps free.
well=mesh('fw67Wells1')
face=well[(well[:,0]>-198.53)&(abs(well[:,2]+46.65)<2.1)]
assert face[:,1].min()<-.25 and face[:,1].max()>.68
assert len(np.unique(face[face[:,1]>.3,2].round(2)))>10
# The integrated stone and wood edging is independent of the street furniture.
assert not layout.get('fw67Caution')
assert not any(abs(x+204.413)<.04 and abs(z+50.197)<.04
               for x,_,z,*_ in layout.get('bench',[]))
for name,rows in layout.items():
    if not name.startswith(('canopy','fw50Wash','fwLime','fwFineTree','grass')):continue
    for x,y,z,*_ in rows:
        u,d=local(x,z)
        assert not(abs(u-U)<1.09 and .06<d<8.15),(name,x,z)
        assert not(119<x<125.85 and 57.1<z<77.32),(name,x,z)
p=mesh('fw68G26')
u,d=local(p[:,0],p[:,2])
for q in (U-.92,U+.92):
    for z,height in ((HEAD,.67),(TOE,.033),(END,.004)):
        a=(abs(u-q)<.002)&(abs(d-z)<.002)
        assert np.any(a) and abs(p[a,1].max()-height)<.002
p=mesh('fw51Foyer')
assert not np.any(local(p[p[:,1]<.69,0],p[p[:,1]<.69,2])[1]>1.34)

# C04: the lower slab is recessed. Both long sides sit on the same seat.
p=mesh('fw63Drain')
assert .078<p[:,1].max()<.08
for j in range(23):
    z=-15.75+j*3.964
    drain=p[(abs(p[:,2]-z)<.243)&(abs(p[:,0]+58.987)<.136)]
    for sign in (-1,1):
        side=drain[abs(drain[:,0]+58.987-sign*.128)<.012]
        assert side[:,1].min()<.055 and side[:,1].max()>.078
    slots=drain[(abs(drain[:,0]+58.987)<.12)&(abs(drain[:,2]-z)<.22)]
    assert len(np.unique(slots[slots[:,1]>.077,2].round(4)))==22

# IMG_5012 faces south. Check that changing viewing distance cannot swap
# the five descending steps on the left with the three long ribs on the right.
assert layout['fwWeir']==[[-126,0,98.2,1,0]]
for key in ('fwWeir','farfwWeir'):
    points=verts(key)
    def corner(x,y,z):
        assert np.any(np.all(abs(points-[x,y,z])<.002,axis=1)),(key,x,y,z)
    for bay in (-4,0,4):
        corner(bay+.379,.2635,.5665)
        for j,top in enumerate((.075,.053,.031,.009,-.036)):
            corner(bay+1.7735,top,-5.145+j*.477)
        for j in range(3):
            for z in (-5.1485,5.1505):
                corner(bay-1.7235+j*.667,.124-.049*j,z)

# F16: use the full extent of each boulder, in the local frame of the platform.
for k in ('fw45Rock','farfw45Rock'):
    p=verts(k)
    for x,y,z,scale,angle in layout['fw45Rock']:
        a,b=creek(x+scale*(p[:,0]*cos(angle)+p[:,2]*sin(angle)),
                  z+scale*(p[:,2]*cos(angle)-p[:,0]*sin(angle)))
        assert b.max()<5.12 or b.min()>9.02 or a.max()<2.42 or a.min()>6.88,(k,x,z)

atlas=Image.open(root/'public/site57.png')
assert atlas.getpixel((1810,183))[:2]==(0,255),'R22'
assert mesh('fw61Corner')[:,0].max()<386.8
r=Drive()
x,_,z=r.pt(r.at(-333,-30)-9.6,0,0)
p=mesh('fw53Cross')
assert np.min(np.hypot(p[:,0]-x,p[:,2]-z))>1.48
for x in (-216.65,-206.42):
    for z in (-46.65,-55.1):
        def count(key):
            return sum(abs(a-x)<.002 and abs(b-z)<.002 for a,y,b,*_ in layout[key])
        assert count('canopy4')==count('fw50Wash')==1
        assert sum(count('canopy'+str(i)) for i in range(7))==1
        assert not (count('fwLime')+count('fwFineTree'))
print('PASS G26 ramp and landing, 23 C04 drains, F16 rocks near/far, R22, R27, R05, four E20 wells')

# Five six-metre parking bays at F20. Sweep each local road section
# with the full root and foot radius, including the edges of the bays.
t=r.at(-276,-153)
for key,rows in layout.items():
    if not key.startswith(('canopy','fwLime','fwFineTree','fw50Wash','fw43Root','fw42Light',
                            'fwWhiteLamp','fw69TrackLamp','fw69CollegeLamp','lantern','grass','fwBorder')):continue
    for x,_,z,k,angle in rows:
        if not (-282<x<-242 and -158<z<-140):continue
        radius=(.93 if key.startswith(('fwLime','fwFineTree')) else .38)*k
        for j in range(5):
            for station in np.linspace(t+j*6,t+j*6+6,31):
                a,b,dx,dz=r.frame(station)
                u=(z-b)*dx-(x-a)*dz
                v=(x-a)*dx+(z-b)*dz
                assert abs(v)>radius+.101 or u<3.19-radius or u>5.91+radius,(key,x,z,j)
print('PASS F20 five bay outlines, trees, braces, grass and standalone lights')
