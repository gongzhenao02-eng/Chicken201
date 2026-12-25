extends SceneTree
# XDG_DATA_HOME="$(mktemp -d)" godot --headless --path build/native/app87 --script res://test_starry93.gd
var game
var errors=[]

func _initialize():
    run.call_deferred()

func check(ok,label):
    if not ok:errors.append(label)

func press(code,shift=false,echo=false,ctrl=false):
    var event=InputEventKey.new()
    event.keycode=code
    event.pressed=true
    event.shift_pressed=shift
    event.echo=echo
    event.ctrl_pressed=ctrl
    if game.lookout.showing:game._input(event)
    else:game._unhandled_input(event)
    game.world.draw_world(.016,false)

func run():
    if FileAccess.file_exists("user://visitor-v2.json") or FileAccess.file_exists("user://pond.cfg"):
        push_error("Run this test in an isolated empty user directory.")
        quit(1)
        return
    game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    if not game.initialized:game.select_language("zh",false)
    if not game.initialized:
        quit(1)
        return
    var world=game.world
    press(KEY_X)
    check(not world.starry and world.panorama==null,"modal input and lazy loading")
    game.resume()
    game.set_process(false)
    game.set_physics_process(false)
    press(KEY_X)
    press(KEY_J)
    press(KEY_J,true)
    world.set_starry(true)
    check(not world.starry and world.panorama==null,"no pre-unlock key or direct theme activation")
    var gallery=game.gallery
    check(gallery.enter(),"F west door available")
    if not gallery.room:
        push_error(str(errors))
        quit(1)
        return
    gallery.pos=Vector2(3.65,-80.)
    gallery.view(.016)
    gallery.activate()
    check(gallery.state=="talk","facing painter")
    press(KEY_ESCAPE)
    check(gallery.state=="" and not world.gallery_unlocked,"cancel before choice")
    gallery.view(.016)
    gallery.activate()
    press(KEY_END)
    press(KEY_1)
    check(world.starry and game.store.restore(game.s).gallery.answer==0,"first conversation and durable answer")
    press(KEY_ESCAPE)
    gallery.leave()
    press(KEY_X)
    game.climate.p.weather="drizzle"
    game.climate.p.mode="gold"
    var before=game.climate.p.duplicate()
    var sky=game.j.sky
    press(KEY_X)
    check(world.painted_night and world.light=="night" and world.rainfall==0.,"hidden light and dry sky")
    check(world.flowers.star_canopy and world.night_field!=null,"canopy and lighting atlas")
    var texture=world.panorama
    press(KEY_X,false,true)
    press(KEY_X,false,false,true)
    check(world.starry,"repeat and Ctrl+X ignored")
    press(KEY_X)
    check(not world.starry and world.light=="gold" and world.rainfall>0.,"return to dusk and rain")
    check(game.j.sky==sky and game.climate.p==before,"unchanged journal and settings")
    check(world.flowers.fireflies==null or world.flowers.fireflies.submitted==0,"no residual stars")
    game.action("reset")
    game.climate.p.bind="J"
    game.near=""
    press(KEY_J)
    check(not world.starry,"custom J interaction preserved")
    press(KEY_X)
    check(world.starry and texture==world.panorama,"X and texture reuse")
    press(KEY_N)
    check(not world.starry and game.j.sky==(int(sky)+1)%4,"N resumes the four normal periods")
    game.climate.p.bind="Q"
    game.lookout.open(0)
    press(KEY_X)
    check(world.painted_night,"lookout")
    press(KEY_L)
    check(not world.starry,"explicit lookout light")
    game.lookout.go(3)
    world.draw_world(.016,false)
    var court=world.courtyard
    var cam=world.camera
    court.update(cam,true,"dynamic","night",10.,0.)
    cam.position.x+=.09
    court.update(cam,true,"dynamic","night",10.016,0.)
    check(court.reprojecting and court.last_time==10.,"small water reflection step")
    cam.position.x+=1.8
    court.update(cam,true,"dynamic","night",10.032,0.)
    check(not court.reprojecting and court.last_time>10.,"reflection on camera cut")
    game.lookout.leave()
    game.j.quiet=true
    var phase=world.phase
    press(KEY_X)
    check(world.phase==phase and world.starry,"reduced motion")
    press(KEY_X)
    if errors:
        push_error("Starry Night: "+str(errors))
        quit(1)
    else:
        print("PASS Starry Night input, light, assets, reduced motion and restore")
        quit()
