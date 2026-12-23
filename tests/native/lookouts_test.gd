extends SceneTree

func _initialize():
    run.call_deferred()

func run():
    var g=load("res://campus.tscn").instantiate()
    root.add_child(g)
    await process_frame
    if g.chooser:g.select_language("zh",false)
    await process_frame
    # The old dome and meridian must stay out of the distance culler.
    assert(g.data.shore.replace.size()==5 and g.world.retired==g.data.shore.replace.size())
    assert("OC | Water | Glazing | wrapped end mullions" in g.data.shore.replace)
    # The three empty parent transforms in shore.bin are not mesh instances.
    # The two observatory meshes are handled by the landmark layer.
    assert(g.world.shore_nodes.size()==47-2)
    assert(g.s.sites.installed and g.s.sites.details.size()==12)
    for row in g.world.shore_nodes:assert(str(row[0].name) not in ["Meridian","Observatory"])
    # The new granite panels stand 215 mm above the previous ground.
    var landing=g.s.world(490,572)
    var height=g.world.actor.ground(landing.x,landing.z)
    assert(height>=.204 and height<=.22)
    var v=g.lookout
    var before=[g.s.x,g.s.y,g.j.marker,g.j.progress.duplicate(),g.j.sky,g.s.prefs.mode,g.j.view]
    g.action("lookouts")
    assert(v.showing and not g.panel.visible)
    v.key(KEY_M)
    await process_frame
    assert(v.atlas_image.get_width()==1700)
    assert(v.pane.find_children("*","Button",true,false).size()==3+2*g.data.lookouts.size())
    v.key(KEY_B)
    assert(v.playing and not v.sheet and not v.air and not v.paired)
    for index in range(16,20):
        assert(v.index==index)
        v.update_view(10.1)
    assert(v.index==19 and not v.playing)
    v.jump(0)
    v.key(KEY_SPACE)
    for i in range(g.data.lookouts.size()):
        assert(v.index==i and g.world.sight.aim==v.vec(g.data.lookouts[i].at))
        assert(g.world.sight.fov>=24. and g.world.sight.fov<=78.)
        v.update_view(10.1)
    assert(not v.playing and v.index==g.data.lookouts.size()-1)
    v.key(KEY_V)
    for i in range(g.data.lookouts.size()):
        v.jump(i)
        assert(v.paired and g.world.sight.aim==v.vec(g.data.lookouts[i].pair.at))
        assert(g.world.sight.bed==g.data.lookouts[i].bed)
    v.key(KEY_L)
    v.key(KEY_L)
    assert(g.world.sight.light=="gold")
    v.key(KEY_HOME)
    assert(not v.paired and g.world.sight.aim==v.vec(g.data.lookouts[-1].at))
    v.key(KEY_L)
    v.key(KEY_L)
    v.key(KEY_T)
    v.next_light()
    v.key(KEY_H)
    assert(v.air and v.clean and g.world.sight.light=="neutral")
    v.key(KEY_ESCAPE)
    v.key(KEY_ESCAPE)
    assert(not v.showing and g.world.sight==null)
    assert(before==[g.s.x,g.s.y,g.j.marker,g.j.progress,g.j.sky,g.s.prefs.mode,g.j.view])
    g.lap.active=true
    v.open()
    assert(not v.showing)
    g.lap.active=false
    for i in g.data.lookouts.size():
        v.open(i)
        v.leave(true)
        assert(g.j.marker==g.data.lookouts[i].to)
        g.follow_route()
        assert(g.trip and g.trip.points.size()>0)
        assert(not g.collected(g.j.marker))
    assert(g.s.x==before[0] and g.s.y==before[1])
    print("PASS Godot gallery, atlas, reel, progress isolation and 20 routes")
    quit()
