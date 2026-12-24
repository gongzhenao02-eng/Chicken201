extends SceneTree
# Rebuild from the unchanged Web pack or the original Godot GLB. This tool is
# offline only. Validate every attribute and AABB through the runtime loader.
const Stream=preload("res://mesh_stream85.gd")

func _initialize():
    call_deferred("bake")

func bake():
    var args:=OS.get_cmdline_user_args()
    if args.size()!=1:
        push_error("godot --headless --script bake_meshes85.gd -- /absolute/path/to/iris.bin")
        quit(1)
        return
    var doc:=GLTFDocument.new()
    var state:=GLTFState.new()
    if doc.append_from_buffer(FileAccess.get_file_as_bytes(args[0]),"",state)!=OK:
        quit(1)
        return
    var source:=doc.generate_scene(state)
    if not source:
        quit(1)
        return
    var nodes:=source.find_children("*","MeshInstance3D",true,false)
    var out:=FileAccess.open(Stream.PATH+".tmp",FileAccess.WRITE)
    if not out:
        source.free()
        quit(1)
        return
    out.store_buffer(Stream.MAGIC.to_ascii_buffer())
    out.store_32(nodes.size())
    for n in nodes:
        var mesh=n.mesh
        if mesh.get_surface_count()!=1 or mesh.get_blend_shape_count()!=0 or mesh.surface_get_primitive_type(0)!=Mesh.PRIMITIVE_TRIANGLES:
            push_error("Unsupported mesh %s"%n.name)
            source.free()
            quit(1)
            return
        var raw=var_to_bytes(mesh.surface_get_arrays(0))
        var buf=raw.compress(FileAccess.COMPRESSION_ZSTD)
        out.store_pascal_string(String(n.name))
        out.store_32(raw.size())
        out.store_32(buf.size())
        out.store_buffer(buf)
    out.close()
    var restored=Stream.load_prototypes(Stream.PATH+".tmp")
    var ok=restored.size()==nodes.size()
    for n in nodes:
        var mesh=n.mesh
        var fresh=restored.get(String(n.name))
        if not fresh or fresh.get_aabb()!=mesh.get_aabb() or fresh.surface_get_format(0)!=mesh.surface_get_format(0) or fresh.surface_get_arrays(0)!=mesh.surface_get_arrays(0):
            push_error("Round-trip verification failed for %s"%n.name)
            ok=false
            break
    source.free()
    if not ok or DirAccess.rename_absolute(Stream.PATH+".tmp",Stream.PATH)!=OK:
        quit(1)
        return
    print("Validated and packed ",restored.size()," identical surfaces.")
    quit()
