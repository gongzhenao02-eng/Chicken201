extends SceneTree
# Run against build/native/app in a fresh local profile, with a GPU and
# --resolution 1440x900. Supply an empty output path after --.
# Every image is an unedited frame from the production scene.
func _initialize():
    run.call_deferred()

func run():
    var args=OS.get_cmdline_user_args()
    if not args:
        quit(1)
        return
    var folder=args[0]
    DirAccess.make_dir_recursive_absolute(folder)
    var g=load("res://campus.tscn").instantiate()
    root.add_child(g)
    await process_frame
    if g.chooser:g.select_language("zh",false)
    await process_frame
    g.resume()
    g.hide_hud=true
    g.set_physics_process(false)
    g.set_process(false)
    g.ui.hide()
    g.hud.hide()
    g.s.prefs.quality="high"
    g.s.prefs.mode="neutral"
    g.s.prefs.weather="clear"
    g.s.prefs.season="summer"
    g.world.phase=3.
    g.climate.mix(0.)
    # Permit a native-resolution MSAA export on memory-limited renderers.
    # This leaves the production material and high quality LOD policy intact.
    if OS.get_environment("DKU_NATIVE_PIXELS")=="1":
        root.scaling_3d_scale=1.
    g.lookout.open()
    g.lookout.toggle_clean()
    var lights=[2,1,1,1,2,3,1,2,1,2,1,1,2,2,1,3,1,1,1,1]
    var seasons=[1,0,1,0,1,3,2,1,0,2,2,0,2,1,3,3,1,1,1,1]
    var count=lights.size()
    assert(seasons.size()==count and g.lookout.views.size()==count)
    for number in range(count+8):
        var tag="%02d"%(number+1)
        var i=number
        var season
        var light
        if number<count:
            season=seasons[i]
            light=lights[i]
        else:
            var court=number<count+4
            i=12 if court else 0
            season=(number-count)%4
            light=3 if number==count+7 else 1
            tag=("court" if court else "lake")+str(season)
        if args.size()>1 and not tag in args.slice(1):continue
        var path=folder.path_join(tag)
        if FileAccess.file_exists(path+".png"):continue
        g.lookout.go(i)
        g.lookout.light=light
        g.lookout.season=season
        g.lookout.update_view(0.)
        g.world.draw_world(.03,false)
        await process_frame
        await RenderingServer.frame_post_draw
        var frame=root.get_texture().get_image()
        if frame.save_png(path+".png")!=OK or frame.save_webp(path+".webp",true,.86)!=OK:
            push_error(path)
            quit(1)
            return
        print("SHOT ",tag," ",frame.get_size())
    g.lookout.leave()
    quit()
