"""Bake short-range contact light for rigid furniture in the GLB without per-frame screen-space effects."""
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np, math, time
def occlusion(meshes):
 start=time.perf_counter()
 coords=[];tris=[];process=[]
 # Do not permanently shade the carpet with removable decorations or turn glazing into an occluder.
 omit={'Frit','CobaltGlass','Glass','Vista','Glow','GoldLight','Graphics','Banners'}
 for obj in meshes:
  kind=obj.get('ab_batch','')
  if kind in omit or kind.startswith('Event.'):continue
  mesh=obj.data;matrix=obj.matrix_world
  base=len(coords)
  xyz=[matrix@v.co for v in mesh.vertices]
  coords.extend(xyz)
  mesh.calc_loop_triangles()
  tris.extend((base+a,base+b,base+c) for a,b,c in (p.vertices for p in mesh.loop_triangles))
  if kind not in {'Baked','Mosaic','Stripe'}:process.append((obj,xyz))
 surface=BVHTree.FromPolygons(coords,tris,all_triangles=True)
 print('Contact field',len(process),'finishes,',len(tris),'triangles',flush=True)
 samples=14;distance=.546;fKernel=[]
 for j in range(samples):
  theta=j*2.399963
  radius=math.sqrt((j+.5)/samples)
  fKernel.append((radius*math.cos(theta),radius*math.sin(theta),math.sqrt(1-radius**2)))
 total=0
 for obj,xyz in process:
  mesh=obj.data;mat=obj.matrix_world.to_3x3().inverted().transposed()
  colors=np.ones((len(mesh.loops),4),np.float32)
  ids=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',ids)
  normals=np.empty(len(mesh.loops)*3,np.float32)
  mesh.corner_normals.foreach_get('vector',normals)
  normals=normals.reshape(-1,3)
  sh={}
  for j,(k,normal) in enumerate(zip(ids,normals)):
   key=(int(k),*normal)
   if key not in sh:
    n=(mat@Vector(normal)).normalized()
    origin=xyz[k]+n*.0074
    u=n.orthogonal().normalized();v=n.cross(u)
    shade=0.
    for x,y,z in fKernel:
     hit=surface.ray_cast(origin,u*x+v*y+n*z,distance)[3]
     if hit is not None:shade+=1.-min(1.,hit/distance)**.63
    sh[key]=max(.378,min(1.,1.015-.727*shade/samples))
   colors[j,:3]=sh[key]
  attr=mesh.color_attributes.new(name='Contact',type='BYTE_COLOR',domain='CORNER')
  attr.data.foreach_set('color',colors.ravel())
  mesh.color_attributes.active_color=attr
  total+=len(sh)
 print('Contact field sampled',total,'corners in',round(time.perf_counter()-start,1),'s',flush=True)
