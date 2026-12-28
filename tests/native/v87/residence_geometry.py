"""Construction checks for the AB lawn and Web residence courts."""
from pathlib import Path
import sys
from unittest.mock import patch
import numpy as np
from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'tools/native/exterior87'))
import mesh83 as mesh
import banks87
import north_walk
import residence_court as west
import east_court as east
import residence_entries as outer


def check_ab_lawn():
    # Painted lines and net meshes can be visible without blocking a walk.
    mesh.groups.clear()
    north_walk.build()
    faces=[(key[0],quad) for key,rows in mesh.groups.items() for quad,_,_ in rows]
    x,y,z=np.array([p for _,p in faces]).reshape(-1,3).T
    inside=(x> -117.7)&(x< -56.4)&(z> -146.5)&(z< -94.68)
    assert not np.any(inside&(y>0)), 'Unexpected geometry on the open AB lawn'
    panels=np.array([p for tag,p in faces if tag=='M_LawnFence'])
    assert panels.shape==(6,4,3) and panels[:,:,1].max()<1.45
    assert np.all(np.ptp(panels[:,:,2],axis=1)==0)
    ends,counts=np.unique(panels[:,0,2],return_counts=True)
    assert np.allclose(ends,[-146.8,-94.4]) and np.array_equal(counts,[3,3])


def check_spine():
    # The ground masks are sampled at 40 cm intervals. Start once with
    # existing grass and asphalt and once with an empty site. The two
    # halves of the return must join without covering the tree wells.
    for initial in (0,255):
        layer=Image.new('L',(2048,1536),initial)
        turf,tar=map(np.asarray,east.ground_masks(layer,layer))
        def check(x0,z0,x1,z1,grass):
            i,j=np.rint(1024+np.array((x0,x1))*2.5).astype(int)
            k,l=np.rint(768+np.array((z0,z1))*2.5).astype(int)
            assert i<j and k<l
            assert not tar[k:l,i:j].any(),(x0,z0)
            assert (turf[k:l,i:j]==grass).all(),(x0,z0)
        check(146.,-140.,150.,-120.4,0)
        check(153.2,-140.,157.6,-120.4,0)
        check(150.,-140.,153.2,-136.4,0)
        check(150.,-122.4,153.2,-120.4,0)
        check(157.6,-139.6,169.6,-136.8,0)
        check(168.,-144.,169.6,-120.4,0)
        check(157.6,-136.4,168.,-120.4,255)
        check(140.,-137.6,146.,-128.4,255)
        check(*east.WEST_LAWN,255)
        check(*east.TREE_STRIP,255)
        check(*east.TREE_WELL,255)
        for x,z in east.WALK_TREES:
            assert turf[int(768+z*2.5),int(1024+x*2.5)]==255


def check_study(name,bounds,front,wall,edge,side,door):
    mesh.groups.clear()
    with patch.object(west,'stairs',side_effect=AssertionError('Stairs in study '+name)):
        west.pavilion(mesh.Frame((0,0),layer='L'),bounds,front,wall,edge,side,door)
    faces=[(key[0],quad,colors[0]) for key,rows in mesh.groups.items() for quad,colors,_ in rows]
    def tops(color,y):
        return np.array([p for _,p,c in faces if c==mesh.paint(color)
                         and all(abs(point[1]-y)<1.e-5 for point in p)])
    # Four work tables clear the door. The red perimeter and louvre inset
    # are separate roof planes with room for the folded leading edge.
    desks=tops('e2c29c',.848)
    assert len(desks)==4 and (door is None or abs(desks[:,:,0]-door).min()>1.35),name
    assert len(tops('bd394b',4.326))==5,name
    screen,=tops('515867',4.289)
    assert np.allclose([screen[:,0].min(),screen[:,0].max()],[bounds[0]+.63,bounds[1]-.63])
    assert np.isclose(abs(screen[:,2]-front).min(),1.64)
    glazing=np.array([p for tag,p,_ in faces if 'Glass' in tag])
    assert len(glazing) and np.allclose(glazing[:,:,2],front-side*west.INSET),name


check_ab_lawn()
check_spine()
check_study('F',west.F_EXTENT,west.F_FRONT,west.F_WALL,west.F_EDGE,-1,west.F_X)
check_study('G',west.G_EXTENT,west.G_FRONT,west.G_WALL,west.G_EDGE,1,None)
check_study('B',east.B_EXTENT,east.B_FRONT,east.B_WALL,east.B_EDGE,-1,east.B_X)
check_study('C',east.C_EXTENT,east.C_FRONT,east.C_WALL,-152.539,1,sum(east.C_EXTENT)/2)
mesh.groups.clear()
# The original track-side pass also draws the roof plant enclosures.
# Assemble it with the pavilions to catch anything covering their grilles.
banks87.residence()
west.build()
east.build()
outer.build()
points=np.array([p for rows in mesh.groups.values() for p,_,_ in rows])
assert np.isfinite(points).all()
low,high=points.min(axis=1),points.max(axis=1)
for name,bounds,front,edge in (
        ('B',east.B_EXTENT,east.B_FRONT,east.B_EDGE),
        ('C',east.C_EXTENT,east.C_FRONT,-152.539),
        ('F',west.F_EXTENT,west.F_FRONT,west.F_EDGE),
        ('G',west.G_EXTENT,west.G_FRONT,west.G_EDGE)):
    # Check the exposed roof area, away from the window cases at the back.
    a,b=sorted((front,np.sign(front-edge)*.95+edge))
    over=(high[:,0]>bounds[0]+.1)&(low[:,0]<bounds[1]-.1)&(high[:,2]>a+.1)&(low[:,2]<b-.1)
    assert not np.any(over&(low[:,1]>4.33)&(high[:,1]<5)), 'Roof overlay on '+name
normal=np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0])
assert np.all(np.linalg.norm(normal,axis=1)>1.e-8)
columns=west.COLUMNS+east.COLUMNS
assert len(columns)==len(set(columns))==88
for x,z in columns:
    assert not any(a-.24<x<b+.24 and abs(z-v)<.7 for a,b,v in west.HEDGES+east.HEDGES)
for x,north in ((55.5,False),(105.44,False),(59.6,True),(114.6,True),
                (190.68,True),(189.74,False),(232.65,False)):
    for a,b,z in west.HEDGES+east.HEDGES:
        if (z<(-147 if x>150 else -140))==north:
            assert x<a-.48 or x>b+.48,(x,z)
for name in outer.APRON:
    p=np.array(outer.landing(name))
    # Both halves of the splayed landing must face up, even on the
    # shorter corner where the path approaches nearly tangentially.
    for i,j in ((1,2),(2,3)):
        assert np.linalg.det(p[[i,j]]-p[0])<0,name
print('PASS open AB lawn, 4 glazed studies, 88 columns, 7 garden openings, 8 angled bays,',len(points),'faces')
