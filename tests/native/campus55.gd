extends SceneTree

func _initialize():
    var pack="res://pack/"
    var d=JSON.parse_string(FileAccess.get_file_as_string(pack+"campus.json"))
    var grids={}
    for scene in d.scenes:grids[scene]=FileAccess.get_file_as_bytes(pack+scene+".stand")
    var s=load("res://motion.gd").new(d,grids)
    for c in d.commons55.clubs:
        for offset in [-1,0,1]:
            s.x=c.x
            s.y=c.y+d.meterScale*offset
            assert(s.clear(s.x,s.y) and s.nearest()==c.id,c.id)
    for cat in d.targets.values():
        if cat.kind!="CAT":continue
        s.x=cat.x
        s.y=cat.y
        assert(s.clear(s.x,s.y) and s.nearest()==cat.id,cat.id)
    for p in d.commons55.passages:
        var door=s.doors[p.id]
        s.x=p.point.x
        s.y=p.point.y
        s.lock=""
        for i in range(10):
            if s.step(-p.nx,-p.nz)==p.id:break
        assert(s.scene==door.scene,p.id)
        for i in range(4):s.step(-door.dx,-door.dy)
        for i in range(10):
            if s.step(door.dx,door.dy)==p.id:break
        assert(s.scene=="campus" and Vector2(s.x,s.y).distance_to(Vector2(p.point.x,p.point.y))<.01,p.id)
    print("PASS Godot 42 club positions, 4 cat prompts, 2 round trips")
    quit()
