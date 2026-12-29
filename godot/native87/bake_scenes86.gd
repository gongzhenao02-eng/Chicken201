extends SceneTree
# Build native packs from the current Web or V85 Godot source meshes. Preserve
# all original imported transforms, UVs, skin bindings and texture materials.
const NAMES=["people05","cats05","atelier29","shore","horizon36","loop83"]
const OUT="res://pack/"
func _initialize():
    call_deferred("run")

var checked_images:Dictionary={}

func verify(src,dst) -> bool:
    if src.name!=dst.name or src.get_class()!=dst.get_class() or src.get_child_count()!=dst.get_child_count():return false
    if src is Node3D and not src.transform.is_equal_approx(dst.transform):return false
    if src is Skeleton3D:
        if src.get_bone_count()!=dst.get_bone_count():return false
        for i in src.get_bone_count():
            if (src.get_bone_name(i)!=dst.get_bone_name(i) or src.get_bone_parent(i)!=dst.get_bone_parent(i) or
                not src.get_bone_rest(i).is_equal_approx(dst.get_bone_rest(i)) or
                not src.get_bone_pose(i).is_equal_approx(dst.get_bone_pose(i))):return false
    if src is MeshInstance3D:
        if (src.skin==null)!=(dst.skin==null) or src.skeleton!=dst.skeleton:return false
        if src.skin:
            if src.skin.get_bind_count()!=dst.skin.get_bind_count():return false
            for i in src.skin.get_bind_count():
                if (src.skin.get_bind_name(i)!=dst.skin.get_bind_name(i) or src.skin.get_bind_bone(i)!=dst.skin.get_bind_bone(i)
                    or src.skin.get_bind_pose(i)!=dst.skin.get_bind_pose(i)):return false
        var m=src.mesh
        var n=dst.mesh
        if m.get_surface_count()!=n.get_surface_count() or m.get_aabb()!=n.get_aabb():return false
        for i in m.get_surface_count():
            if m.surface_get_format(i)!=n.surface_get_format(i) or m.surface_get_arrays(i)!=n.surface_get_arrays(i):return false
            var x=m.surface_get_material(i)
            var y=n.surface_get_material(i)
            if (x==null)!=(y==null):return false
            if x and (x.resource_name!=y.resource_name or x.albedo_color!=y.albedo_color or (x.albedo_texture==null)!=(y.albedo_texture==null)):return false
            if x and x.albedo_texture:
                if x.albedo_texture.get_size()!=y.albedo_texture.get_size():return false
                if not checked_images.has(x.albedo_texture):
                    var before=x.albedo_texture.get_image()
                    var after=y.albedo_texture.get_image()
                    if not before or not after or before.get_data()!=after.get_data():return false
                    checked_images[x.albedo_texture]=true
    for i in src.get_child_count():
        if not verify(src.get_child(i),dst.get_child(i)):
            print("Mismatch at ",src.get_child(i).name)
            return false
    return true

func bake(name86:String,data,folder:String) -> bool:
    var input=folder.path_join(name86+".bin")
    if not FileAccess.file_exists(input):input+=".bytes"
    if FileAccess.get_sha256(input)!=data.get("sourceAssets86",data.assets)[name86+".bin"].sha256:return false
    var raw=FileAccess.get_file_as_bytes(input)
    if name86 in ["shore","horizon36"]:
        raw=raw.decompress(int(data.shore.raw if name86=="shore" else data.lod36.raw),FileAccess.COMPRESSION_GZIP)
    var doc=GLTFDocument.new()
    var state=GLTFState.new()
    if doc.append_from_buffer(raw,"",state)!=OK:return false
    var original=doc.generate_scene(state)
    if not original:return false
    var packed=PackedScene.new()
    var temp=OUT+name86+".build.scn"
    if packed.pack(original)!=OK or ResourceSaver.save(packed,temp,ResourceSaver.FLAG_COMPRESS)!=OK:return false
    var restored=ResourceLoader.load(temp,"PackedScene",ResourceLoader.CACHE_MODE_IGNORE).instantiate()
    var ok=verify(original,restored)
    original.free()
    restored.free()
    if not ok or DirAccess.rename_absolute(temp,OUT+name86+".scn")!=OK:return false
    print("Verified ",name86)
    return true

func run():
    var args=OS.get_cmdline_user_args()
    var folder=args[0] if args.size()==1 else OUT
    var data=JSON.parse_string(FileAccess.get_file_as_string(OUT+"campus.json"))
    for key in NAMES:
        if not bake(key,data,folder):
            push_error("Failure while packing "+key)
            quit(1)
            return
    quit()
