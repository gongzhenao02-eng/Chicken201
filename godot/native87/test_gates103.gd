extends SceneTree
# V103. Run in an empty XDG_DATA_HOME. Use DKU_ROOM_SHOTS for visual checks.
var game
var s
var hall
var issues=[]
var active_count=0
var retired_count=0
var side_count=0

func _initialize():run.call_deferred()

func check(ok,label):
    if not ok:
        push_error(label)
        issues.append(label)

func setup_gate(point):
    s.scene="campus"
    s.x=point.x
    s.y=point.y
    s.last=""
    s.lock=""
    s.return_via={}
    s.exit_via={}
    s.travel.reset()
    game.keys.clear()
    game.near=""

func at(point):
    return absf(s.x-point.x)<.001 and absf(s.y-point.y)<.001

func key(code,shift=false):
    var event=InputEventKey.new()
    event.keycode=code
    event.pressed=true
    event.shift_pressed=shift
    game._unhandled_input(event)

func drive(direction):
    for i in 180:
        var event=s.step(direction.x,direction.y)
        if event:return event
    return ""

func walk(d,alt={}):
    var p=alt.point if alt else d.outside
    setup_gate(p)
    var id=d.id
    var entry=Vector2(alt.nx,alt.nz) if alt else Vector2(d.dx,d.dy)
    var inside=Vector2(d.dx,d.dy)
    var tag="walk "+str(d.no)+(" side" if alt else "")
    check(drive(-entry)==id and at(d.inside) and s.scene==d.scene,tag+" in")
    check(not s.step(0,0) and s.scene==d.scene,tag+" no rebound")
    check(drive(inside)==id and at(p) and s.scene=="campus",tag+" out")
    check(drive(-entry)==id and s.scene==d.scene,tag+" back in")
    check(drive(inside)==id and at(p) and s.scene=="campus",tag+" out again")

func interact(d,alt={}):
    var p=alt.point if alt else d.outside
    setup_gate(p)
    var tag="interact "+str(d.no)+(" side" if alt else "")
    var id=d.id
    var normal=Vector2(alt.nx,alt.nz) if alt else Vector2(d.dx,d.dy)
    var label=game.title(id)
    game.sync_door()
    check(game.door_prompt.visible and game.available_door().get("id")==id,tag+" prompt "+label)
    check(not label.begins_with("target."),tag+" title")
    game.climate.p.bind="E" if alt else "Q"
    key(KEY_E if alt else KEY_Q)
    check(at(d.inside) and s.scene==d.scene,tag+" key in")
    check(game.world.orbit.intent(Vector2.UP).dot(Vector2(-d.dx,-d.dy))>.999,tag+" inward facing")
    if hall.queued=="dorm":
        # Test the shared physical threshold. The next suite enters the room.
        hall.queued=""
        hall.dorm.pending=-1
    if alt:
        check(game.save(),tag+" save")
        var loaded=game.store.restore(s)
        game.j.clear()
        game.j.merge(loaded)
        game.apply()
        check(s.return_via.get("id")==id,tag+" restored side")
    game.sync_door()
    check(game.door_prompt.visible and game.available_door().get("id")==id,tag+" indoor prompt")
    game.door_prompt.pressed.emit()
    check(at(p) and s.scene=="campus",tag+" click out")
    check(game.world.orbit.intent(Vector2.UP).dot(normal)>.999,tag+" outward facing")

func photo(name):
    var output=OS.get_environment("DKU_ROOM_SHOTS")
    if not output or DisplayServer.get_name()=="headless":return
    for i in 5:
        game._process(.016)
        await RenderingServer.frame_post_draw
    check(root.get_texture().get_image().save_png(output+"/"+name+".png")==OK,"capture "+name)

func run():
    if FileAccess.file_exists("user://visitor-v2.json"):
        push_error("Please run with an isolated empty XDG_DATA_HOME")
        quit(1)
        return
    game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    if not game.initialized:game.select_language("zh",false)
    game.resume()
    game.set_process(false)
    game.set_physics_process(false)
    s=game.s
    hall=game.gallery
    # Exercise all physical doors, including ordinary landings underlying
    # the private halls, before taking the eight private paths separately.
    s.gallery_gate=Callable()
    var room_keys=hall.dorm
    for door in game.data.doors:
        if not door.active:
            retired_count+=1
            setup_gate(door.outside)
            check(s.reachable_door().get("id")!=door.id,"retired "+door.id)
            continue
        active_count+=1
        var destination=game.graph.graph.get_point_position(game.graph.gate[door.id])
        setup_gate({"x":destination.x,"y":destination.y})
        check(s.reachable_door().get("id")==door.id,"navigation end "+str(door.no))
        walk(door)
        interact(door)
        hall.queued=""
        room_keys.pending=-1
    for alt in game.data.commons55.passages:
        side_count+=1
        var d=s.doors[alt.id]
        walk(d,alt)
        interact(d,alt)
    check(active_count==66 and side_count==2 and retired_count==6,"catalog counts")
    s.gallery_gate=hall.gate
    game.climate.p.bind="Q"
    for i in 8:
        var door=s.doors[room_keys.key(i)]
        setup_gate(door.outside)
        game.face_door(door,true)
        game.sync_door()
        var tag="15"+char(65+i)
        check(game.door_prompt.text.contains(tag),tag+" label")
        if i==5:await photo("gate-F")
        game.door_prompt.pressed.emit()
        hall.tick(.016)
        check(hall.room and (room_keys.current==i or (i==5 and room_keys.current==-1)),tag+" hall")
        hall.leave()
        check(s.scene=="campus" and at(door.outside) and s.last==door.id,tag+" exit")
        check(game.world.orbit.intent(Vector2.UP).dot(Vector2(door.dx,door.dy))>.999,tag+" exit orientation")
    var first=game.data.doors[0]
    setup_gate(first.outside)
    s.travel.vertical=1.
    check(not game.available_door(),"no airborne activation")
    s.travel.vertical=0.
    game.pond.room="test"
    check(not game.available_door(),"no local door action online")
    game.pond.room=""
    game.face_door(first,true)
    await photo("gate-outside")
    key(KEY_Q,true)
    await photo("gate-inside")
    key(KEY_Q,true)
    check(s.scene=="campus" and at(first.outside),"Q round trip")
    for t in game.data.targets.values():
        if t.kind=="CAT" and t.has("scene"):
            game.near=t.id
            game.sync_door()
            check(game.conversation_nearby() and game.door_prompt.text.begins_with("Shift+"),"separate cat and door prompts")
            key(KEY_Q)
            check(game.present==t.id and s.scene=="campus","Q prioritizes a conversation")
            game.resume()
            game.near=t.id
            key(KEY_Q,true)
            check(s.scene==first.scene,"Shift+Q prioritizes a door")
            print("PASS cat + gate priority ",t.id)
            break
    print("DOORS ",active_count," active + ",side_count," side + ",retired_count," retired. Walk, immediate reverse, key, click, yaw, alternate restore, private A-H. Issues ",issues)
    quit(0 if issues.is_empty() else 1)
