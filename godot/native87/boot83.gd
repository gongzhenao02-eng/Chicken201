extends SceneTree
func _initialize():
    call_deferred("boot")
func boot():
    var scene=load("res://campus.tscn").instantiate()
    root.add_child(scene)
    if not scene.initialized:scene.select_language("zh",false)
    await process_frame
    print("DKU LOADED ",scene.initialized, " | Loop ",scene.data.loop83.meters," | 3D ",scene.world.stage.find_children("*","MeshInstance3D",true,false).size())
    quit()
