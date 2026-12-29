extends RefCounted

# Independent records keep import buffers local to one prototype. The payload
# is always a non-object Array of surface data (see bake_meshes85.gd).
const PATH := "res://pack/iris85.bin.bytes"
const MAGIC := "DKU85M01"
const LIMIT := 67108864

static func load_prototypes(path:String=PATH) -> Dictionary:
    var src := FileAccess.open(path,FileAccess.READ)
    if not src or src.get_buffer(8).get_string_from_ascii()!=MAGIC:return {}
    var n := src.get_32()
    if n<=0 or n>65535:return {}
    var meshes := {}
    var end := src.get_length()
    for i in n:
        var key := src.get_pascal_string()
        var size := src.get_32()
        var length := src.get_32()
        if key.is_empty() or meshes.has(key) or size<=0 or size>LIMIT:return {}
        if length<=0 or length>LIMIT or src.get_position()+length>end:return {}
        var block := src.get_buffer(length).decompress(size,FileAccess.COMPRESSION_ZSTD)
        if block.size()!=size:return {}
        var a=bytes_to_var(block)
        if not a is Array or a.size()!=Mesh.ARRAY_MAX:return {}
        if not a[Mesh.ARRAY_VERTEX] is PackedVector3Array or not a[Mesh.ARRAY_INDEX] is PackedInt32Array:return {}
        var mesh:=ArrayMesh.new()
        mesh.resource_name=key
        mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
        if mesh.get_surface_count()!=1:return {}
        meshes[key]=mesh
    if src.get_position()!=end:return {}
    return meshes
