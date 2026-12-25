extends SceneTree
func _initialize():call_deferred("run")
func run():
    if FileAccess.file_exists("user://visitor-v2.json"):
        push_error("Use an isolated temporary XDG_DATA_HOME")
        quit(1)
        return
    var game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    if not game.initialized:game.select_language("zh",false)
    game.set_process(false)
    game.set_physics_process(false)
    var side=RegEx.create_from_string("^(?:far)?(?:planter|fw.*(?:Fluted|Bed|Hedge|Shrub|Plant|Sedge|Wells|Border|Bush|Reeds|Meadow|BrookRow|BrookTips|Garden|Grass|81107))")
    var libs=game.world.flowers.groups
    var n=0
    var masked=0
    var mixed=0
    var clear=0
    var other=0
    for key in libs:
        if not (key.begins_with("fw") or key.begins_with("farfw") or key=="planter"):continue
        var mesh:Mesh=libs[key].mesh
        var mat=mesh.surface_get_material(0)
        var chosen=side.search(key)!=null
        if chosen!=(mat.get_shader_parameter("borderPlants94")==true):
            push_error("Material class mismatch "+key)
            quit(1)
            return
        if not chosen:
            other+=1
            continue
        var colors=mesh.surface_get_arrays(0)[Mesh.ARRAY_COLOR]
        var hits=0
        for c:Color in colors:
            if c.g>maxf(c.r*1.075,c.b*1.17):hits+=1
        if key in ["fwFluted","fw67Wells-1","fw81107","fwSedge","fwBorder0","fw42Planter"]:
            print(key," green=",hits," unpainted=",colors.size()-hits)
        masked+=hits
        clear+=colors.size()-hits
        if hits>0 and hits<colors.size():mixed+=1
        n+=1
    print("MIXED_MATERIALS ",n," distinct color sets=",mixed," green vertices=",masked," untouched=",clear," other survey batches=",other)
    quit(0 if masked>0 and clear>0 and mixed>0 else 1)
