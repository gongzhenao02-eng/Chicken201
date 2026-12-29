extends SceneTree
# Build a native scene once from the original campus file. Do not reimport
# the 63 MiB GLB and instantiate its retired seasonal-tree placeholders during
# each launch. Never renumber the architectural and district associations.
const TARGET="res://pack/campus86.scn"
const TEMP="res://pack/campus86.build.scn"

func _initialize():
    call_deferred("bake")

func abort86(message:String):
    push_error(message)
    quit(1)

func bake():
    var args:=OS.get_cmdline_user_args()
    var path:String=args[0] if args.size()==1 else "res://campus.bin"
    var source_hash=FileAccess.get_sha256(path)
    var campus=JSON.parse_string(FileAccess.get_file_as_string("res://pack/campus.json"))
    if source_hash!=campus.modelHash:
        abort86("Expected matching Web assets/dku-campus-geometry.glb")
        return
    var doc=GLTFDocument.new()
    var state=GLTFState.new()
    if doc.append_from_buffer(FileAccess.get_file_as_bytes(path),"",state)!=OK:
        abort86("Unable to parse campus geometry")
        return
    var root86=doc.generate_scene(state)
    var roots=state.get_root_nodes()
    if not root86 or roots.size()!=root86.get_child_count() or roots.size()!=int(campus.lod36.count):
        abort86("Campus root table mismatch")
        return
    var removed:=0
    var records=[]
    var indices=state.get_nodes()
    for i in roots.size():
        var id=roots[i]
        var obj=root86.get_child(i)
        var spec=state.json.nodes[id]
        records.append([int(id),indices[id].resource_name,spec.get("extras",{}).get("Campus group","")])
        if not String(spec.get("name","")).ends_with("campus tree instances"):continue
        for n in obj.get_children():
            if not n is MeshInstance3D or n.get_child_count()>0:continue
            var legacy:bool=n.mesh.get_surface_count()>0
            for k in n.mesh.get_surface_count():
                var m=n.mesh.surface_get_material(k)
                if not m or not m.resource_name.to_lower().begins_with("canopy"):legacy=false
            if legacy:
                n.free()
                removed+=1
    var materials=state.get_materials()
    # Save materials once in import order, including those no longer referenced
    # by geometry, so palette row numbers stay identical.
    root86.set_meta("campus86_hash",source_hash)
    root86.set_meta("campus86_roots",records)
    root86.set_meta("campus86_materials",materials)
    var packed:=PackedScene.new()
    var nodes=root86.find_children("*","MeshInstance3D",true,false)
    if packed.pack(root86)!=OK or ResourceSaver.save(packed,TEMP,ResourceSaver.FLAG_COMPRESS)!=OK:
        abort86("Failed to write scene")
        return
    var actual=ResourceLoader.load(TEMP,"PackedScene",ResourceLoader.CACHE_MODE_IGNORE).instantiate()
    var output=actual.find_children("*","MeshInstance3D",true,false)
    var restored=actual.get_meta("campus86_materials")
    var ok=actual.get_meta("campus86_roots")==records and restored.size()==materials.size() and nodes.size()==output.size() and actual.get_child_count()==roots.size()
    for k in materials.size():
        if not ok:break
        if materials[k].resource_name!=restored[k].resource_name:
            ok=false
            print("material ",k)
    var total=0
    for i in nodes.size():
        if not ok:break
        var a=nodes[i]
        var b=output[i]
        if a.name!=b.name or a.transform!=b.transform or a.mesh.get_surface_count()!=b.mesh.get_surface_count() or a.mesh.get_aabb()!=b.mesh.get_aabb():
            print("node ",a.name)
            ok=false
            break
        for j in a.mesh.get_surface_count():
            if (materials.find(a.mesh.surface_get_material(j))!=restored.find(b.mesh.surface_get_material(j)) or
                a.mesh.surface_get_format(j)!=b.mesh.surface_get_format(j) or a.mesh.surface_get_arrays(j)!=b.mesh.surface_get_arrays(j)):
                print("surface ",i,"/",j)
                ok=false
                break
            total+=1
    var count=nodes.size()
    root86.free()
    actual.free()
    if not ok or DirAccess.rename_absolute(TEMP,TARGET)!=OK:
        abort86("Scene round trip failed")
        return
    print("Verified ",count," meshes, ",total," surfaces, ",records.size()," roots, ",materials.size()," materials. Removed ",removed," obsolete child nodes.")
    quit()
