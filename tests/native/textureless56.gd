extends SceneTree

func _initialize():
    run.call_deferred()

func run():
    var game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    await process_frame
    if game.chooser!=null:
        var first=game.chooser.find_child("Chinese",true,false)
        if first==null:
            push_error("language gate")
            quit(1)
            return
        first.pressed.emit()
    for i in range(8):await process_frame
    if game.world.model_count!=2850 or game.world.districts.clusters.size()!=28:
        push_error("texture-free world did not load")
        quit(1)
        return
    for shader in ["surface.gdshader","horizon.gdshader","lacquer.gdshader"]:
        var source=FileAccess.get_file_as_string("res://"+shader)
        var fields=[]
        for line in source.split("\n"):
            if "uniform sampler2D" in line:
                fields.append(line.strip_edges().get_slice(" ",2))
        if fields!=(["site57","relief57"] if shader=="surface.gdshader" else []):
            push_error("unexpected control fields in "+shader)
            quit(1)
            return
    print("PASS Godot V57 procedural materials and stripped geometry")
    game.queue_free()
    await process_frame
    # Allow the mixer to release the last WAV playback on the dummy driver.
    await create_timer(.16).timeout
    quit()
