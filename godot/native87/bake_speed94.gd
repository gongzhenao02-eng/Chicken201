extends SceneTree
# Offline only. The runtime loads these templates through ResourceLoader's
# worker queue. Skeletons, animation clocks and gestures stay per instance.
const PACK="res://pack/"
func _initialize():
    run.call_deferred()

func run():
    var defaults=JSON.parse_string(FileAccess.get_file_as_string(PACK+"npc-defaults.json"))
    var seen={}
    for cfg in defaults.npcs:
        if seen.has(cfg.cast):continue
        if not bake(cfg.cast):
            push_error("NPC bake failed: "+cfg.cast)
            quit(1)
            return
        seen[cfg.cast]=true
    var sky=Image.new()
    if sky.load_webp_from_buffer(FileAccess.get_file_as_bytes(PACK+"starry93.webp.bytes"))!=OK:
        quit(1)
        return
    sky.generate_mipmaps()
    if ResourceSaver.save(sky,PACK+"starry94.res")!=OK:
        quit(1)
        return
    print("Baked ",seen.size()," independent NPC templates and mipmapped sky")
    quit()

func bake(key):
    var state=GLTFState.new()
    var doc=GLTFDocument.new()
    var data=FileAccess.get_file_as_bytes(PACK+"npc-"+key+".bytes")
    if data.is_empty() or doc.append_from_buffer(data,"",state)!=OK:return false
    var n=doc.generate_scene(state)
    if not n:return false
    root.add_child(n)
    var low=INF
    var high=-INF
    for node in n.find_children("*","MeshInstance3D",true,false):
        var box=node.get_aabb()
        for i in 8:
            var y=node.to_global(box.get_endpoint(i)).y
            low=minf(low,y)
            high=maxf(high,y)
    n.set_meta("bounds94",Vector2(low,high))
    var scn=PackedScene.new()
    if high-low<.01 or scn.pack(n)!=OK:return false
    var path=PACK+"npc-"+key+".scn"
    if ResourceSaver.save(scn,path,ResourceSaver.FLAG_COMPRESS)!=OK:return false
    var verified=ResourceLoader.load(path,"PackedScene",ResourceLoader.CACHE_MODE_IGNORE)
    if not verified:return false
    var test=verified.instantiate()
    for kind in ["MeshInstance3D","Skeleton3D","AnimationPlayer"]:
        if test.find_children("*",kind,true,false).size()!=n.find_children("*",kind,true,false).size():return false
    if test.get_meta("bounds94")!=Vector2(low,high):return false
    n.free()
    test.free()
    return true
