# Runs only when explicitly started with -- --arcade-test.
extends Node

var app
var output = OS.get_environment("ARCADE_REVIEW")
func run(client):
    app = client
    get_tree().create_timer(90).timeout.connect(func():get_tree().quit(2))
    if OS.get_environment("ARCADE_REPLAY"):
        await replay()
        return
    app.username.text = OS.get_environment("ARCADE_USER")
    app.password.text = OS.get_environment("ARCADE_PASSWORD")
    await app.login()
    if app.account.get("id",0)<1:
        fail("login "+app.toast.text)
        return
    print("Native login OK")
    await app.join_code(OS.get_environment("ARCADE_ROOM"))
    if app.room_code.is_empty():
        fail("join "+app.toast.text)
        return
    var ready = false
    var moved = false
    var start = 0
    var released = false
    var base_z = 0
    while true:
        await get_tree().process_frame
        var s = app.state
        if s.is_empty():
            continue
        if not ready and s.phase=="lobby":
            app.send("ready")
            ready = true
        if s.phase=="play":
            if start==0:
                start = s.tick
                for p in s.players:
                    if p.id==s.uid:
                        base_z=p.z
                var e = InputEventKey.new()
                e.pressed = true
                e.keycode = KEY_SPACE if s.game=="hop" else KEY_W
                Input.parse_input_event(e)
            if s.game=="hop" and s.tick>=start+18 and not released:
                var key = InputEventKey.new()
                key.keycode = KEY_SPACE
                key.pressed = false
                Input.parse_input_event(key)
                released = true
            for p in s.players:
                if p.id==s.uid and (abs(p.z-base_z)>0.7 or p.y>0.5):
                    moved = true
            if s.tick>start+40 and moved and s.players.size()>=2:
                if output:
                    await save("mixed" if s.game=="rush" else "mixed-"+s.game)
                print("PASS Godot entered same match, moved, received ",s.players.size()," players")
                var g = app.current_game
                app.leave()
                await get_tree().create_timer(0.6).timeout
                app.erase(g)
                if FileAccess.file_exists(app.filename(g)):
                    fail("erase")
                    return
                print("PASS native delete")
                get_tree().quit()
                return

func fail(msg):
    print("FAIL: ",msg)
    get_tree().quit(1)

func save(name):
    await RenderingServer.frame_post_draw
    var image = get_viewport().get_texture().get_image()
    var err = image.save_png(output+"/"+name+".png")
    if err!=OK:
        fail("save "+str(err))

func replay():
    var records = JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("ARCADE_REPLAY")))
    var bench = OS.get_environment("ARCADE_BENCH")=="1"
    if bench:
        get_window().size=Vector2i(1920,1080)
        DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
    for row in records:
        if bench and not row.name.ends_with("-group"):
            continue
        var snap = row.state
        var asset = OS.get_environment("ARCADE_PACKS")+"/"+snap.game+".gz"
        app.pack = JSON.parse_string(FileAccess.get_file_as_bytes(asset).decompress_dynamic(8388608,FileAccess.COMPRESSION_GZIP).get_string_from_utf8())
        app.stage.clear()
        app.hud()
        app.stage.zoom = row.zoom
        app.update_hud(snap)
        app.stage.draw(app.pack,snap,0.05,Vector2.ZERO)
        await get_tree().process_frame
        if bench:
            for quality in ["high","low"]:
                app.stage.sun.shadow_enabled = quality=="high"
                var start = Time.get_ticks_usec()
                for i in 150:
                    if i==30:
                        start = Time.get_ticks_usec()
                    app.stage.draw(app.pack,snap,0.016,Vector2.ZERO)
                    await get_tree().process_frame
                print("BENCH ",row.name," ",get_viewport().size," ",quality," ",snapped(120000000.0/(Time.get_ticks_usec()-start),0.1)," fps")
            continue
        await save(row.name)
        if OS.get_environment("MATCH_CAMERA")=="1" and snap.game=="rush":
            app.stage.clear()
            app.stage.lock_camera = true
            app.stage.draw(app.pack,snap,0.05,Vector2.ZERO)
            await get_tree().process_frame
            await save(row.name+"-locked")
            app.stage.lock_camera = false
        print(row.name)
    # Clear playing collision feedback and the last set of skinned meshes before exit.
    app.audio.stop()
    app.audio.stream = null
    app.stage.clear()
    await get_tree().process_frame
    await get_tree().process_frame
    get_tree().quit()
