"""Offline AB game build from an immutable authoring file. Materials are reduced only for the web copy."""
import bpy,sys,json,math,os
from pathlib import Path
from collections import defaultdict
assets=Path(__file__).resolve().parent
root=assets.parents[2]
out=root/'build'/'ab'
out.mkdir(exist_ok=True,parents=True)
scene=bpy.context.scene
# plan.mjs contains one static JSON value in metres, including the finish palette.
plan=(root/'dku-online/src/native/ab/plan.mjs').read_text(encoding='utf8')
cfg=json.loads(plan.split('export default ',1)[1].strip().removesuffix(';'))
meshes=[o for o in scene.objects if o.type=='MESH']
def bake_kind(o):
 n=o.name;k=o['finish']
 if n.startswith(('01 Floor','01 Central carpet','03 Plinth','05 L','05 Upper','06 Main piers','07 Soffit','07 Spine','07 Outer beams','14 Floor','14 Ceiling','14 Top','15 Envelope','15 Lintel','15 HRC','15 Gallery','15 West','15 Spandrel','15 Reveal','15 Rear','15 East','13 West canopy')):
  if k in ['Graphite','Night','Shadow','Steel','Glass','Vista','Glow']:return None
  if k=='Floor':return 'Terrazzo'
  if k=='Rug':return 'Rug'
  if k in ['Stripe','Check','Panel','Walnut']:return k
  if n.startswith('05 '):return 'Slab'
  return 'Wall'
 return None
selected=[o for o in meshes if bake_kind(o)]
def select(obs):
 for o in list(bpy.context.selected_objects):o.select_set(False)
 for o in obs:o.select_set(True)
 bpy.context.view_layer.objects.active=obs[0]
N=4096
def layout(obs):
 faces=[]
 for o in obs:
  kind=bake_kind(o)
  o.modifiers.clear()
  m=o.data.materials[0]
  if m.name!='Seed.'+kind:
   if not bpy.data.materials.get('Seed.'+kind):
    clone=m.copy();clone.name='Seed.'+kind
   o.data.materials[0]=bpy.data.materials['Seed.'+kind]
  uv=o.data.uv_layers.active or o.data.uv_layers.new(name='UVMap')
  uv.name='UVMap'
  for f in o.data.polygons:
   major=max(range(3),key=lambda i:abs(f.normal[i]));axes=[i for i in range(3) if i!=major]
   points=[o.data.vertices[o.data.loops[idx].vertex_index].co for idx in f.loop_indices]
   w,h=[max(q[i] for q in points)-min(q[i] for q in points) for i in axes]
   assert w*h>1.e-9
   if h>w:axes.reverse();w,h=h,w
   low=[min(q[i] for q in points) for i in axes]
   factor=1
   if kind in ('Panel','Wall','Walnut'):factor=.69
   if (kind in ['Panel','Wall','Walnut'] and f.normal.z>.95) or (o.name.startswith(('01 ','03 ')) and f.normal.z<-.97):factor=.09
   if o.name.startswith('14 Floor') and f.normal.z<-.95:factor=.6 if o.name.startswith('14 Floor 2') else .09
   if h<.27:factor=.39
   faces.append((w*factor,h*factor,[(idx,(p[axes[0]]-low[0])/w,(p[axes[1]]-low[1])/h) for idx,p in zip(f.loop_indices,points)],uv))
 faces.sort(key=lambda f:-f[1]);pad=6
 for density in range(52,5,-1):
  rows=[];y=0;pos=[]
  for w,h,coords,uv in faces:
   wi=max(4,math.ceil(w*density));hi=max(4,math.ceil(h*density))
   if wi+pad*2>=N:break
   for row in rows:
    if row[0]+wi+2*pad<N and row[2]>=hi:break
   else:
    row=[0,y,hi];rows.append(row);y+=hi+2*pad
   if y>=N:break
   pos.append((row[0]+pad,row[1]+pad,wi,hi));row[0]+=wi+2*pad
  if len(pos)==len(faces):break
 assert len(pos)==len(faces)
 print('UV',len(faces),density,N,flush=True)
 for (ww,hh,coords,uv),(x,y,w,h) in zip(faces,pos):
  for idx,u,v in coords:uv.data[idx].uv=((x+u*w)/N,(y+v*h)/N)
layout(selected)
stamp=out/('preview-light.jpg' if '--preview' in sys.argv else 'campus-light.jpg')
select(selected);bpy.ops.object.join()
shell=bpy.context.active_object
shell.name='AB | architecture'
if '--reuse-light' not in sys.argv or not stamp.exists():
 prefs=bpy.context.preferences.addons['cycles'].preferences
 backend=os.environ.get('AB_DEVICE','CPU').upper()
 if backend!='CPU':
  prefs.compute_device_type=backend
  prefs.refresh_devices()
  for dev in prefs.devices:dev.use=dev.type==backend
  if not any(dev.use for dev in prefs.devices):raise RuntimeError('No Cycles device for '+backend)
 scene.cycles.device='CPU' if backend=='CPU' else 'GPU'
 scene.render.engine='CYCLES';scene.cycles.samples=24 if '--preview' in sys.argv else 768
 scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=3;scene.cycles.transparent_max_bounces=10
 scene.cycles.use_denoising=False;scene.cycles.sample_clamp_indirect=2.1
 scene.cycles.use_adaptive_sampling=False
 # The removable tree casts no permanent shadow in the underlying light map.
 for o in scene.objects:
  if o.name.startswith('20 '):o.hide_render=True
 image=bpy.data.images.new('AB | indirect and direct lighting',width=N,height=N,alpha=False)
 for m in shell.data.materials:
  nodes=m.node_tree.nodes
  tex=nodes.new('ShaderNodeTexImage');tex.image=image;tex.select=True;nodes.active=tex
 print('Baking',len(shell.data.polygons),'surfaces',scene.cycles.samples,flush=True)
 bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR','DIRECT','INDIRECT'},margin=5,margin_type='EXTEND',use_clear=True)
 image.filepath_raw=str(stamp);image.file_format='JPEG';scene.render.image_settings.quality=93;image.save()
 print('Baked',stamp.stat().st_size,flush=True)
 for o in scene.objects:
  if o.name.startswith('20 '):o.hide_render=False
else:image=bpy.data.images.load(str(stamp))
for m in shell.data.materials:
 kind=m.name[5:];m.name='Lit.'+kind;m.use_nodes=True
 n=m.node_tree.nodes;l=m.node_tree.links;n.clear()
 bs=n.new('ShaderNodeBsdfPrincipled');end=n.new('ShaderNodeOutputMaterial');l.new(bs.outputs['BSDF'],end.inputs['Surface'])
 tex=n.new('ShaderNodeTexImage');tex.image=image;l.new(tex.outputs['Color'],bs.inputs['Base Color'])
 bs.inputs['Roughness'].default_value=.96
def batch(o):
 k=o['finish']
 if o is shell:return 'Baked'
 if o.name.startswith('20 '):return 'Event.'+k
 return k
groups=defaultdict(list)
for o in scene.objects:
 if o.type!='MESH':continue
 k=batch(o);o['ab_batch']=k;groups[k].append(o)
for key,objects in groups.items():
 if key in ['Baked','Graphics','Banners']:continue
 k=objects[0]['finish'];m=objects[0].data.materials[0]
 if key=='Event.Graphics':
  m=m.copy();m.name=key
  for o in objects:o.data.materials[0]=m
  continue
 if key.startswith('Event.'):
  m=m.copy();m.name=key
  for o in objects:o.data.materials[0]=m
 c,r,*met=cfg['palette'][k];m.use_nodes=True
 n=m.node_tree.nodes;l=m.node_tree.links;n.clear()
 bs=n.new('ShaderNodeBsdfPrincipled');end=n.new('ShaderNodeOutputMaterial');l.new(bs.outputs['BSDF'],end.inputs['Surface'])
 bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=met[0] if met else 0
 if k in ('Glow','GoldLight'):
  bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=1.4
 if k in ('Glass','Frit','CobaltGlass'):
  bs.inputs['Alpha'].default_value={'Glass':.124,'Frit':.506,'CobaltGlass':.586}[k];m.surface_render_method='BLENDED'
select([o for o in scene.objects if o.type=='MESH'])
bpy.ops.object.convert(target='MESH')
for key in groups:
 if key=='Baked':continue
 obs=[o for o in scene.objects if o.type=='MESH' and o.get('ab_batch')==key]
 if not obs:continue
 select(obs)
 if len(obs)>1:bpy.ops.object.join()
 bpy.context.active_object.name='AB '+key
bpy.context.view_layer.update()
objs=[o for o in scene.objects if o.type=='MESH'];select(objs)
if '--skip-ao' not in sys.argv:
 sys.path.insert(0,str(assets))
 from occlusion import occlusion
 occlusion(objs)
dest=out/('preview.glb' if '--preview' in sys.argv else 'academic-raw.glb')
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_cameras=False,export_lights=False,export_animations=False,export_extras=False,export_tangents=False,export_yup=True,export_texcoords=True,export_normals=True,export_materials='EXPORT',export_vertex_color='ACTIVE')
print('GLB',dest,dest.stat().st_size,'meshes',len(objs),flush=True)
