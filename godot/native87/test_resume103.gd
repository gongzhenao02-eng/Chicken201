extends SceneTree
# Launch three separate Godot processes with the same isolated user directory.
# Set DKU_RESUME_STAGE to 1, 2, then 3. A fresh profile is required at stage 1.
var game
var issues=[]

func _initialize():run.call_deferred()

func check(condition,label):
    if not condition:
        issues.append(label)
        push_error(label)

func press(code):
    var event=InputEventKey.new()
    event.keycode=code
    event.pressed=true
    game._unhandled_input(event)

func run():
    var stage=int(OS.get_environment("DKU_RESUME_STAGE"))
    var marker="user://resume103-test"
    if stage not in [1,2,3] or (stage==1 and FileAccess.file_exists("user://visitor-v2.json")) or (stage>1 and not FileAccess.file_exists(marker)):
        push_error("Use stages 1, 2, 3 with the same temporary XDG_DATA_HOME.")
        quit(1)
        return
    if stage==1:FileAccess.open(marker,FileAccess.WRITE).close()
    game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    if not game.initialized:game.select_language("zh",false)
    game.set_process(false)
    game.set_physics_process(false)
    game.resume()
    var hall=game.gallery
    var door=game.s.doors[hall.DOOR]
    hall.tick(.02)
    if stage==1:
        check(not game.world.gallery_unlocked,"clean start")
        game.s.x=door.outside.x
        game.s.y=door.outside.y
        game.s.lock=hall.DOOR
        press(KEY_Q)
        hall.tick(.016)
        check(hall.room!=null,"F by Q")
        if hall.room:
            hall.pos=Vector2(2.1,-81.8)
            hall.align(-PI*.5)
            hall.view(.016)
            press(KEY_Q)
            press(KEY_END)
            press(KEY_2)
            check(hall.saved_choice and hall.choice==1 and hall.state=="play" and game.world.starry,"answer written without closing")
    elif stage==2:
        check(game.world.gallery_unlocked and game.world.starry and hall.choice==1,"unlock during reply survives restart")
        check(hall.room!=null and hall.pos.distance_to(Vector2(2.1,-81.8))<.05 and hall.state=="","F restored without replay")
        hall.leave()
        press(KEY_N)
        check(game.world.gallery_unlocked and not game.world.starry,"normal period leaves entitlement")
    else:
        check(game.world.gallery_unlocked and not game.world.starry and hall.choice==1,"inactive entitlement survives restart")
        check(not hall.room and game.s.last==door.id and game.s.scene=="campus","same campus landing")
        press(KEY_X)
        check(game.world.starry,"X works after cold start without repeating story")
    print("STAGE ",stage," choice=",hall.choice," unlocked=",game.world.gallery_unlocked," active=",game.world.starry," in_F=",hall.room!=null," issues=",issues)
    quit(0 if issues.is_empty() else 1)
