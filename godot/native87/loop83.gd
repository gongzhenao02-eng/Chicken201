extends Node3D
var cover
var outline:Array[MeshInstance3D]=[]
var prior:bool=true
func set_outlook(shown:bool):
    if prior==shown:return
    prior=shown
    for mesh in outline:mesh.visible=shown

# Shared scene with the browser. Visibility ranges are measured from mesh bounds.
func load_loop() -> bool:
    var packed=ResourceLoader.load("res://pack/loop83.scn","PackedScene",ResourceLoader.CACHE_MODE_IGNORE)
    if not packed:return false
    var root=packed.instantiate()
    if not root:return false
    add_child(root)
    var stone=ShaderMaterial.new()
    stone.shader=preload("res://loop84.gdshader")
    stone.set_shader_parameter("relief57",cover)
    for block in root.find_children("*","MeshInstance3D",true,false):
        var group=String(block.name).left(1)
        var distance=220.0 if group=="L" else (102.0 if group=="M" else 51.0)
        block.visibility_range_end=block.get_aabb().size.length()*.5+distance
        block.visibility_range_end_margin=3.0
        if group=="H":
            block.visibility_range_end=0.
            block.visibility_range_end_margin=0.
            outline.append(block)
        block.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        for idx in range(block.mesh.get_surface_count()):
            var mat=block.mesh.surface_get_material(idx)
            if mat is StandardMaterial3D:
                if mat.albedo_texture==null and mat.albedo_color.a>.99 and cover:
                    block.set_surface_override_material(idx,stone)
                mat.vertex_color_use_as_albedo=true
                mat.cull_mode=BaseMaterial3D.CULL_DISABLED
    return true
