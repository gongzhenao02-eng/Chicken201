extends SceneTree
# Bake only when the shared survey library changes. The runtime consumes
# native immutable mesh surfaces, not 1,632 glTF nodes or Variant streams.
const TARGET="res://pack/iris86.res"
const TEMP="res://pack/iris86.build.res"
const OLD=preload("res://mesh_stream85.gd")
var changed:=0
var before:=0
var after:=0

func _initialize():
    call_deferred("bake")

func fail86(message:String):
    push_error(message)
    quit(1)

# A sorted triple is collision-free for the uint16 index stream. Restrict
# this to the opaque two-sided survey pass, which derives its surface normal
# from derivatives. Keep the last occurrence and preserve original order.
func triple(a:int,b:int,c:int) -> int:
    var lo:=mini(a,mini(b,c))
    var hi:=maxi(a,maxi(b,c))
    return (lo<<32)|((a+b+c-lo-hi)<<16)|hi

func compact(mesh:ArrayMesh) -> ArrayMesh:
    var a=mesh.surface_get_arrays(0)
    var idx:PackedInt32Array=a[Mesh.ARRAY_INDEX]
    before+=idx.size()
    if a[Mesh.ARRAY_VERTEX].size()>65535:
        after+=idx.size()
        return mesh
    var seen:Dictionary[int,bool]={}
    var reduced:=PackedInt32Array()
    reduced.resize(idx.size())
    var cursor:=idx.size()
    for i in range(idx.size()-3,-1,-3):
        var key:=triple(idx[i],idx[i+1],idx[i+2])
        if seen.has(key):continue
        seen[key]=true
        cursor-=3
        reduced[cursor]=idx[i]
        reduced[cursor+1]=idx[i+1]
        reduced[cursor+2]=idx[i+2]
    after+=idx.size()-cursor
    if cursor==0:return mesh
    var result:=ArrayMesh.new()
    a[Mesh.ARRAY_INDEX]=reduced.slice(cursor)
    result.resource_name=mesh.resource_name
    result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
    # Ensure each original triangle is represented and no new face appears.
    var check:PackedInt32Array=result.surface_get_arrays(0)[Mesh.ARRAY_INDEX]
    for i in range(0,check.size(),3):
        if not seen.erase(triple(check[i],check[i+1],check[i+2])):return null
    if not seen.is_empty():return null
    changed+=1
    return result

func bake():
    var campus=JSON.parse_string(FileAccess.get_file_as_string("res://pack/campus.json"))
    var meshes:=OLD.load_prototypes()
    if meshes.is_empty():
        fail86("First rebuild the V85 intermediate using bake_meshes85.gd")
        return
    for key:String in meshes:
        if key.begins_with("fw67GuardAtrium") or not campus.relief36.has(key):continue
        var old:ArrayMesh=meshes[key]
        var fresh=compact(old)
        if not fresh or old.get_aabb()!=fresh.get_aabb() or old.surface_get_format(0)!=fresh.surface_get_format(0):
            fail86("Index compaction mismatch "+key)
            return
        meshes[key]=fresh
    var lib:=Resource.new()
    lib.set_meta("prototypes",meshes)
    if ResourceSaver.save(lib,TEMP,ResourceSaver.FLAG_COMPRESS)!=OK:
        fail86("Unable to save prototype resource")
        return
    var check=ResourceLoader.load(TEMP,"Resource",ResourceLoader.CACHE_MODE_IGNORE).get_meta("prototypes")
    if check.keys()!=meshes.keys():
        fail86("Prototype ordering mismatch")
        return
    for key in meshes:
        var original:ArrayMesh=meshes[key]
        var decoded:ArrayMesh=check[key]
        if decoded.get_aabb()!=original.get_aabb() or decoded.surface_get_format(0)!=original.surface_get_format(0) or decoded.surface_get_arrays(0)!=original.surface_get_arrays(0):
            fail86("Prototype mismatch after packing "+key)
            return
    if DirAccess.rename_absolute(TEMP,TARGET)!=OK:
        fail86("Unable to replace target")
        return
    print("Verified ",check.size()," prototypes, compacted ",changed,", opaque survey triangles ",before/3," -> ",after/3)
    quit()
