extends SceneTree
func _initialize():
    var b=load("res://loop83.gd").new()
    root.add_child(b)
    assert(b.load_loop())
    print("Loop scene OK ",b.find_children("*","MeshInstance3D",true,false).size())
    quit()
