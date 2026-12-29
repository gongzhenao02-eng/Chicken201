# Original desktop candidate only. Run with isolated user data.
# Exercise the same controller without the optional gallery or sky renderer.
extends SceneTree
func _initialize():
    run.call_deferred()
func run():
    var g=load("res://campus.tscn").instantiate()
    root.add_child(g)
    await process_frame
    if g.chooser:g.select_language("zh",false)
    await process_frame
    g.resume()
    g.set_physics_process(false)
    g.set_process(false)
    assert(not g.gallery)
    assert(g.diag94.toggle())
    g._process(.01)
    g._process(.01)
    assert(g.diag94.toggle())
    assert(g.diag94.frames==2)
    assert(FileAccess.file_exists("user://diagnostics94.json"))
    print("PASS default diagnostic capture")
    var s=g.s
    var d=s.doors["door:library-east-1ujcrvu"]
    s.scene="campus"
    s.x=d.trigger.x
    s.y=d.trigger.y
    s.travel.reset()
    assert(g.available_door().id==d.id)
    g.sync_door()
    assert(g.door_prompt.visible and not g.commons_prompt.visible)
    assert(not g.use_commons())
    assert(g.use_door())
    assert(s.scene==d.scene)
    assert(is_equal_approx(g.world.orbit.yaw,wrapf(atan2(d.dx,d.dy),-PI,PI)))
    assert(g.available_door().id==d.id)
    g.sync_door()
    assert(g.door_prompt.visible and not g.commons_prompt.visible)
    assert(g.use_door())
    assert(s.scene=="campus")
    assert(is_equal_approx(g.world.orbit.yaw,wrapf(atan2(d.dx,d.dy)+PI,-PI,PI)))
    var before=g.j.sky
    g.action("sky")
    assert(int(g.j.sky)==(int(before)+1)%4 and g.lighting_until==0)
    print("PASS default library enter, exit, orientation, prompt visibility and sky")
    g.queue_free()
    await process_frame
    quit()
