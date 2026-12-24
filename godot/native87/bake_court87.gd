extends SceneTree
# Filter only the low nets. This one-time export mirrors the Web region reader.
const OUT="res://pack/iris86.res"
const TEMP="res://pack/courts87.tmp.res"
func _initialize():
    call_deferred("run")
func run():
    var file:Resource=ResourceLoader.load(OUT,"Resource",ResourceLoader.CACHE_MODE_IGNORE)
    var table:Dictionary=file.get_meta("prototypes")
    for key in ["fw44Sport","farfw44Sport"]:
        var original:ArrayMesh=table[key]
        var a=original.surface_get_arrays(0)
        var vertices:PackedVector3Array=a[Mesh.ARRAY_VERTEX]
        var indices:PackedInt32Array=a[Mesh.ARRAY_INDEX]
        var drop:=PackedByteArray()
        for v in vertices:
            drop.append(int(absf(absf(.9794*v.x-.2018*v.z)-6.916)<.7 and absf(.174*v.x+.9845*v.z)<15.))
        var kept:=PackedInt32Array()
        for i in range(0,indices.size(),3):
            if drop[indices[i]] and drop[indices[i+1]] and drop[indices[i+2]]:continue
            kept.append(indices[i])
            kept.append(indices[i+1])
            kept.append(indices[i+2])
        print(key," old ",indices.size()/3," kept ",kept.size()/3)
        if kept.is_empty() or kept.size()<3000 or original.get_surface_count()!=1:
            quit(1)
            return
        if kept.size()==indices.size():continue
        var result:=ArrayMesh.new()
        a[Mesh.ARRAY_INDEX]=kept
        result.resource_name=original.resource_name
        result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
        result.surface_set_material(0,original.surface_get_material(0))
        table[key]=result
    file.set_meta("prototypes",table)
    if ResourceSaver.save(file,TEMP,ResourceSaver.FLAG_COMPRESS)!=OK:
        quit(1)
        return
    var check:Dictionary=ResourceLoader.load(TEMP,"Resource",ResourceLoader.CACHE_MODE_IGNORE).get_meta("prototypes")
    for k in table:
        if table[k].surface_get_array_index_len(0)!=check[k].surface_get_array_index_len(0):
            quit(1)
            return
    quit(DirAccess.rename_absolute(TEMP,OUT))
