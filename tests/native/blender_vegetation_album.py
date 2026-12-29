"""Offline V38 vegetation contact sheet from the shipped GLBs and instance data."""
import bpy
import json
import math
import os
import sys
from mathutils import Vector


args=sys.argv[sys.argv.index('--')+1:]
if len(args) not in (1,2):raise RuntimeError('Pass an output directory and optional shot name after --')
out=os.path.abspath(args[0])
only=args[1] if len(args)==2 else ''
os.makedirs(out,exist_ok=True)
root=os.getcwd()
data=json.load(open(os.path.join(root,'build/native/public/campus.json')))
plants_only=os.environ.get('PLANTS_ONLY')=='1'
transparent=os.environ.get('TRANSPARENT')=='1'

bpy.ops.wm.read_factory_settings(use_empty=True)
if not plants_only:
    bpy.ops.import_scene.gltf(filepath=os.path.join(root,'build/native/DKU-Campus-37.glb'))
base=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'build/native/V38-iris.glb'))
sources={o.name:o for o in bpy.context.scene.objects if o not in base and o.type=='MESH'}
for obj in sources.values():obj.hide_render=True

world=bpy.context.scene.world or bpy.data.worlds.new('V38 World')
bpy.context.scene.world=world
world.color=(0.72,0.8,0.9)

bpy.ops.object.light_add(type='SUN',location=(80,-120,160))
sun=bpy.context.object
sun.data.energy=2.1
sun.rotation_euler=(math.radians(28),math.radians(-18),math.radians(-32))
bpy.ops.object.light_add(type='AREA',location=(0,-20,70))
bpy.context.object.data.energy=850
bpy.context.object.data.shape='DISK'
bpy.context.object.data.size=80

bpy.ops.object.camera_add()
camera=bpy.context.object
bpy.context.scene.camera=camera

scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.light='STUDIO'
scene.display.shading.studio_light='paint.sl'
scene.display.shading.color_type='MATERIAL'
if plants_only:scene.display.shading.color_type='VERTEX'
scene.display.shading.show_shadows=True
scene.display.shading.show_cavity=True
scene.display.shading.cavity_type='WORLD'
scene.display.shading.curvature_ridge_factor=1.5
scene.display.shading.curvature_valley_factor=1.0
scene.display.shading.show_specular_highlight=True
scene.render.resolution_x=1200 if transparent else 960
scene.render.resolution_y=760 if transparent else 600
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=transparent
if plants_only and not transparent:
    bpy.ops.mesh.primitive_plane_add(size=900,location=(0,0,-.025))
    ground=bpy.context.object
    ground.name='V40 review ground'
    ground.color=(.23,.29,.22,1.)

flora=data['iris']['campus']
review_prefix=('canopy','v38','v40','fwLime','fwSedge','fwFluted','bed','grass','rushes','shoreIris')
instances=[]

def aim(eye,at):
    camera.location=Vector((eye[0],-eye[2],eye[1]))
    target=Vector((at[0],-at[2],at[1]))
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()

def populate(at,radius=74):
    for obj in instances:bpy.data.objects.remove(obj,do_unlink=True)
    instances.clear()
    ax,_,az=at
    for kind,rows in flora.items():
        if not kind.startswith(review_prefix):continue
        source=sources.get(kind)
        if source is None:continue
        for x,y,z,scale,turn in rows:
            if (x-ax)**2+(z-az)**2>radius*radius:continue
            obj=bpy.data.objects.new(kind,source.data)
            obj.location=(x,-z,y)
            obj.scale=(scale,scale,scale)
            obj.rotation_euler[2]=turn
            obj.hide_render=False
            bpy.context.collection.objects.link(obj)
            instances.append(obj)

shots=[
 ('V40-Academic-Avenue',(-236.7,1.68,124.),(-237.,.27,145.),43.),
 ('V40-Waterside',(-211.1,3.1,-37.5),(-211.4,1.6,-54.0),55.),
 ('V40-Observatory',(-236.7,3.0,122.0),(-237.0,1.2,151.0),49.),
 ('V40-Campus-Lawn',(35.17,1.53,-87.55),(29.3,.71,-81.8),49.),
 ('V40-Residence-Entry',(184.,1.7,-231.75),(190.1,2.5,-226.),51.),
 ('V40-South-Gate',(339.,1.85,-168.),(370.,3.8,-163.),32.),
]
for name,eye,at,fov in shots:
    if only and name!=only:continue
    populate(at)
    aim(eye,at)
    camera.data.lens=36/math.tan(math.radians(fov)*.5)/2
    scene.render.filepath=os.path.join(out,name+'.png')
    bpy.ops.render.render(write_still=True)
    print('SHOT',name,len(instances))
