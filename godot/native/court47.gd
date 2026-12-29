extends RefCounted
# The reflected camera only sees the elevated architecture and its lettering.
# It shares the actual geometry, lighting and weather of the parent viewport.
const LAYER=4
var offscreen:SubViewport
var reflected:Camera3D
var sheet:ShaderMaterial
var height:float
var last_transform:Transform3D
var last_mode:=""
var last_fov=0.
var last_time=-1.
var wet_mesh:Node3D
var reprojecting:=false

func reproject(enable:bool):
    if reprojecting==enable:return
    reprojecting=enable
    sheet.set_shader_parameter("reproject47",enable)

func setup(world,data):
    height=data.level
    var removed=[]
    for node in world.stage.find_children("*","MeshInstance3D",true,false):
        var label=String(node.name).replace("_"," ")
        if label in data.retire:
            removed.append(label)
            node.layers=0
            node.visible=false
        elif label.begins_with("AB |") or label.begins_with("IB |") or label.begins_with("LIB |") or label in ["Projecting white roof with open sunshade bays","Bowed east atrium curtain wall","Lake terrace podium"]:
            node.layers|=LAYER
    if removed.size()!=data.retire.size():
        push_error("Water court node mismatch: "+str(removed))
        return false
    world.dome.layers|=LAYER
    for key in ["fwLetters","fw47Lobby","fw47South","fw47Clamps","fw47Board","fw47Gate"]:
        if world.flowers.group_nodes.has(key):world.flowers.group_nodes[key].layers|=LAYER
    wet_mesh=world.flowers.group_nodes["fwMirror"]
    offscreen=SubViewport.new()
    offscreen.size=Vector2i(16,10)
    offscreen.render_target_update_mode=SubViewport.UPDATE_DISABLED
    offscreen.gui_disable_input=true
    offscreen.world_3d=world.get_world_3d()
    world.add_child(offscreen)
    reflected=Camera3D.new()
    reflected.cull_mask=LAYER
    offscreen.add_child(reflected)
    reflected.current=true
    sheet=ShaderMaterial.new()
    sheet.shader=preload("res://court47.gdshader")
    sheet.set_shader_parameter("mirror47",offscreen.get_texture())
    wet_mesh.material_override=sheet
    return true

func update(camera,shown,quality,mode,clock,rain,lookout=false):
    if not shown or not wet_mesh.visible:
        offscreen.render_target_update_mode=SubViewport.UPDATE_DISABLED
        last_time=-1.
        return
    var eye=camera.global_position
    var forward=-camera.global_basis.z
    var active=camera.projection==Camera3D.PROJECTION_PERSPECTIVE and eye.y>height+.02 and eye.y<52. and abs(eye.x+66.)<95. and abs(eye.z-30.)<125.
    var sign47=Vector3(1.,-1.,1.)
    sheet.set_shader_parameter("time47",clock)
    sheet.set_shader_parameter("rain47",rain)
    sheet.set_shader_parameter("live47",active)
    if not active:
        last_time=-1.
        reproject(false)
        return
    var view=camera.get_viewport().get_visible_rect().size
    var scale=minf(1.,(1120. if quality=="high" else (480. if quality=="low" else 768.))/maxf(1.,view.x))
    var target=Vector2i(maxi(2,roundi(view.x*scale)),maxi(2,roundi(view.y*scale)))
    if last_time>=0. and last_mode==mode and target==offscreen.size:
        var still=last_transform.is_equal_approx(camera.global_transform) and is_equal_approx(last_fov,camera.fov)
        var delay=(.8 if camera.get_viewport().scaling_3d_scale<.8 else .43) if still else (.05 if quality=="high" else (.10 if quality=="low" else .067))
        # Anchor the cached view to the water plane for small steps. A
        # camera cut, explicit scenic shot or frozen clock gets a fresh view.
        if clock-last_time<delay and (still or (not lookout and clock>last_time and absf(camera.fov-last_fov)<1. and eye.distance_squared_to(last_transform.origin)<.49 and forward.dot(-last_transform.basis.z)>.998)):
            reproject(not still)
            return
    reproject(false)
    sheet.set_shader_parameter("source_view47",camera.get_camera_projection()*Projection(camera.global_transform.affine_inverse()))
    offscreen.size=target
    reflected.set_perspective(camera.fov,.055,460.)
    reflected.global_position=eye*sign47+Vector3.UP*(2.*height)
    reflected.look_at(reflected.global_position+forward*sign47,Vector3.UP)
    offscreen.render_target_update_mode=SubViewport.UPDATE_ONCE
    last_transform=camera.global_transform
    last_time=clock
    last_fov=camera.fov
    last_mode=mode
