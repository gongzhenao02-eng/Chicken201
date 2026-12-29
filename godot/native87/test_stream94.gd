extends SceneTree
# Render-independent cache test. Entry into the tree, skeleton setup and
# gestures run on the main thread after the loader reports completion.
func _initialize():call_deferred("run")
func run():
    if FileAccess.file_exists("user://visitor-v2.json"):
        push_error("Use an isolated XDG_DATA_HOME")
        quit(1)
        return
    var game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    if not game.initialized:game.select_language("zh",false)
    game.set_process(false)
    game.set_physics_process(false)
    game.resume()
    var director=game.npc_director
    var seen={}
    for actor in director.actors.values():
        var key=actor.cfg.cast
        if seen.has(key):continue
        var path="res://pack/npc-"+key+".scn"
        var t=Time.get_ticks_usec()
        var limit=t+10000000
        while not director._prefetch94(path) and Time.get_ticks_usec()<limit:
            await process_frame
            director._drain94()
        if not director.templates94.has(path):
            push_error("Could not prefetch "+key)
            quit(1)
            return
        var ready=Time.get_ticks_usec()
        director._spawn(actor)
        if not actor.view or director.cost94>director.PREFETCH_LIMIT94:
            push_error("NPC placement failed "+key)
            quit(1)
            return
        print("READY_NPC ",key," load_ms=",(ready-t)*.001," attach_ms=",(Time.get_ticks_usec()-ready)*.001," cache_bytes=",director.cost94)
        var other=director._build(actor.cfg)
        director._spawn(other)
        var a=actor.view.find_children("*","Skeleton3D",true,false)
        var b=other.view.find_children("*","Skeleton3D",true,false)
        if a.size()!=b.size() or (a and a[0]==b[0]) or (actor.anim and actor.anim==other.anim):
            push_error("Shared live rig: "+key)
            quit(1)
            return
        other.view.free()
        actor.view.free()
        actor.view=null
        seen[key]=true
        await process_frame
    print("READY_NPC_TOTAL ",seen.size())
    quit(0 if seen.size()==11 else 1)
