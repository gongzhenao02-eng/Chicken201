extends SceneTree
# On Linux run from the repo root with an isolated profile after native87.py:
# XDG_DATA_HOME="$(mktemp -d)" godot --headless --path build/native/app87 --script "$PWD/tests/native/v87/interiors91.gd"

func _initialize():
    call_deferred("run")

func run():
    if FileAccess.file_exists("user://visitor-v2.json") or FileAccess.file_exists("user://visitor-v2.json.bak"):
        push_error("An empty Godot user directory is required for this test.")
        quit(1)
        return
    var game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    if not game.initialized:game.select_language("zh",false)
    if not game.initialized:
        quit(1)
        return
    game.resume()
    game.set_physics_process(false)
    game.set_process(false)
    var s=game.s
    var seen={}
    var failed=[]
    var ids=game.data.scenes.campus.doors
    for id in ids:
        var door=s.doors[id]
        # Place the player at the mapped approach, then use the actual movement
        # and locking rules in both directions, including the release distance.
        s.scene="campus"
        s.last=""
        s.lock=""
        s.return_via={}
        s.x=door.outside.x
        s.y=door.outside.y
        var event=""
        for step in 180:
            event=s.step(-door.dx,-door.dy)
            if event:break
        if s.scene!=door.scene or event!=id or not s.clear(s.x,s.y):
            failed.append([id,"enter",s.scene,event])
            continue
        if not seen.has(s.scene):
            game.world.draw_world(1./60.,false)
            if not game.store.commit(s,game.j) or game.store.restore(s).scene!=s.scene:
                failed.append([id,"save",s.scene])
                continue
            seen[s.scene]=true
        for step in 180:
            s.step(-door.dx,-door.dy)
            if s.lock=="":break
        for step in 180:
            event=s.step(door.dx,door.dy)
            if event:break
        if s.scene!="campus" or event!=id or not s.clear(s.x,s.y):
            failed.append([id,"exit",s.scene,event])
    if not failed.is_empty() or ids.size()<66 or seen.size()<24 or seen.size()!=game.data.scenes.size()-1:
        push_error("Interior regression: %d doors, %d rooms, errors %s"%[ids.size(),seen.size(),failed])
        quit(1)
        return
    print("PASS Godot ",ids.size()," door round trips, ",seen.size()," interiors with save/restore")
    quit()
