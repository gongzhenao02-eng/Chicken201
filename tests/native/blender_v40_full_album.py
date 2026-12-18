"""Render review shots from the lightweight combined V40 web GLB."""
import bpy
import math
import os
import sys
from mathutils import Vector

args=sys.argv[sys.argv.index('--')+1:]
if len(args) not in (1,2):raise RuntimeError('Pass output directory and optional shot name')
out=os.path.abspath(args[0]);only=args[1] if len(args)==2 else ''
os.makedirs(out,exist_ok=True)
shots=[
 ('V40-Academic-Avenue',(-236.7,1.68,124.),(-237.,.27,145.),43.),
 ('V40-Waterside',(-211.1,3.1,-37.5),(-211.4,1.6,-54.0),55.),
 ('V40-Observatory',(-236.7,3.0,122.0),(-237.0,1.2,151.0),49.),
 ('V40-Campus-Lawn',(35.17,1.53,-87.55),(29.3,.71,-81.8),49.),
 ('V40-Residence-Entry',(184.,1.7,-231.75),(190.1,2.5,-226.),51.),
 ('V40-South-Gate',(339.,1.85,-168.),(370.,3.8,-163.),32.),
]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(os.environ.get('V40_SCENE','build/native/DKU-Campus-37.glb')))
vegetation_prefix=('canopy','v38','v40','fwLime','fwSedge','fwFluted','bed','grass','rushes','shoreIris','waterRose')
removed=0
for obj in list(bpy.context.scene.objects):
    low=obj.name.lower()
    tree_batch=any(tag in low for tag in ('campus tree instances','dku tree','dku canopy','rounded grove','spreading shade','upright grove'))
    leaf_material=obj.type=='MESH' and any(m and 'leaf sprays' in m.name.lower() for m in obj.data.materials)
    if obj.type=='MESH' and (low.startswith(tuple(x.lower() for x in vegetation_prefix)) or tree_batch or leaf_material):
        bpy.data.objects.remove(obj,do_unlink=True);removed+=1
print('REMOVED VEGETATION',removed)
if only:
    chosen=next(row for row in shots if row[0]==only)
    target=Vector((chosen[2][0],-chosen[2][2],chosen[2][1]))
    for obj in list(bpy.context.scene.objects):
        if obj.type!='MESH':continue
        corners=[obj.matrix_world @ Vector(c) for c in obj.bound_box]
        center=sum(corners,Vector())/8
        radius=max((c-center).length for c in corners)
        flat=((center.x-target.x)**2+(center.y-target.y)**2)**.5
        if flat>135+radius:bpy.data.objects.remove(obj,do_unlink=True)
    for block in (bpy.data.meshes,bpy.data.materials,bpy.data.images):
        for item in list(block):
            if item.users==0:block.remove(item)

world=bpy.context.scene.world or bpy.data.worlds.new('V40 daylight')
bpy.context.scene.world=world;world.color=(.72,.82,.9)
bpy.ops.object.light_add(type='SUN',location=(-190,-90,260))
sun=bpy.context.object;sun.data.energy=2.2;sun.rotation_euler=(math.radians(28),math.radians(-18),math.radians(-32))
bpy.ops.object.light_add(type='AREA',location=(0,-20,70))
bpy.context.object.data.energy=700;bpy.context.object.data.shape='DISK';bpy.context.object.data.size=100
bpy.ops.object.camera_add();camera=bpy.context.object;bpy.context.scene.camera=camera
scene=bpy.context.scene;scene.render.engine=os.environ.get('V40_RENDER','BLENDER_WORKBENCH')
if scene.render.engine=='BLENDER_EEVEE_NEXT':scene.render.image_settings.color_mode='RGBA'
scene.display.shading.light='STUDIO';scene.display.shading.studio_light='paint.sl'
scene.display.shading.color_type='TEXTURE';scene.display.shading.show_shadows=True
scene.display.shading.show_cavity=True;scene.display.shading.cavity_type='WORLD'
scene.display.shading.curvature_ridge_factor=1.35;scene.display.shading.curvature_valley_factor=1.0
scene.display.shading.show_specular_highlight=True
scene.render.resolution_x=1200;scene.render.resolution_y=760;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False

def aim(eye,at):
    camera.location=Vector((eye[0],-eye[2],eye[1]))
    target=Vector((at[0],-at[2],at[1]))
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()

for name,eye,at,fov in shots:
    if only and only!=name:continue
    aim(eye,at);camera.data.lens=36/math.tan(math.radians(fov)*.5)/2
    scene.render.filepath=os.path.join(out,name+'.png')
    bpy.ops.render.render(write_still=True);print('SHOT',name)
