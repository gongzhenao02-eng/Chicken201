# Recreate both views from the same station. Supply an empty absolute
# output path after -- and optionally a comma-separated list of names.
extends SceneTree
var game
func _initialize():run.call_deferred()
func shot(label,eye,aim,fov):
    var grade="low" if label.begins_with("eco") else "high"
    var walking=label.begins_with("play") or label.begins_with("eco")
    var hud=label.contains("hud")
    var x=aim.x
    var z=aim.z
    var gap=eye-aim
    var yaw=atan2(gap.x,gap.z)
    var angle=asin(gap.y/gap.length())
    var s=game.s
    var world=game.world
    game.j.view=4
    game.j.zoom=1.
    game.j.quiet=false
    game.hide_hud=not hud
    world.sight=null
    s.scene="campus"
    var anchor=s.data.anchor
    s.x=anchor[0]+(x-anchor[2])*s.data.meterScale
    s.y=anchor[1]+(z-anchor[3])*s.data.meterScale
    s.travel.reset()
    s.prefs.mode="gold" if label.ends_with("gold") else ("night" if label.ends_with("night") else "neutral")
    s.prefs.season="autumn" if label.contains("autumn") else ("winter" if label.contains("winter") else ("spring" if label.contains("spring") else "summer"))
    s.prefs.weather="drizzle" if label.contains("rain") else "clear"
    s.prefs.quality=grade
    game.climate.mix(0.)
    var o=world.orbit
    o.yaw=yaw
    o.goal=yaw
    o.tilt=angle-.255
    o.pitch=o.tilt
    game._process(.015)
    if not hud:
        game.hud.hide()
        game.caption.hide()
        game.ui.hide()
    world.phase=12.57
    world.focus=s.world(s.x,s.y)+Vector3.UP*(world.actor.ground(x,z)+1.42)
    world.actor.yaw=yaw+PI
    if not walking:
        world.sight={"bed":"path","light":s.prefs.mode,"aim":aim,"yaw":yaw,"angle":angle,"reach":gap.length(),"fov":fov,"season":-1,"overview":false}
    world.draw_world(0.,false)
    await process_frame
    await RenderingServer.frame_post_draw
    var result=[]
    for _frame in 1:
        world.draw_world(0.,false)
        await process_frame
        await RenderingServer.frame_post_draw
        result.append([root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME),root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME),root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_OBJECTS_IN_FRAME)])
    var img=root.get_texture().get_image()
    if img==null or img.is_empty():
        push_error("No rendered image")
        quit(1)
        return
    if img.save_png(OS.get_cmdline_user_args()[0]+"/"+label+"-"+grade+".png")!=OK:
        push_error("Capture failed")
        quit(1)
        return
    print("DKUBENCH ",JSON.stringify([label,grade,s.clear(s.x,s.y),result,img.get_width(),img.get_height(),str(world.camera.position),root.scaling_3d_scale]))
func run():
    var args=OS.get_cmdline_user_args()
    if args.is_empty() or not args[0].is_absolute_path() or DirAccess.make_dir_recursive_absolute(args[0])!=OK:
        push_error("Pass an output directory after --")
        quit(1)
        return
    if DirAccess.get_files_at(args[0]).size()>0:
        push_error("Use an empty output directory for captures")
        quit(1)
        return
    game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    await process_frame
    if game.chooser:game.select_language("zh",false)
    game.resume()
    game.set_process(false)
    game.set_physics_process(false)
    game.climate.mix(0.)
    game.j.avatar="01-qinghe"
    print("RENDERER ",RenderingServer.get_video_adapter_name())
    var spots=[
        ["01-Pool", [-55.5, 1.58, 40.2], [-71.52, 4.0, 24.2], 48],
        ["02-Lobby", [-43.9, 1.68, -20.22], [-72.32, 7.14, -20.9], 43],
        ["03-Stones", [-57.26, 1.52, -11.5], [-61.82, 1.9, 11.17], 47],
        ["04-South", [-74.7, 1.61, 87.81], [-74.75, 5.8, 71.29], 55],
        ["05-Across", [-63.23, 2.24, 73.94], [-62.7, 2.34, 43.69], 45],
        ["06-Lawn", [-12.6, 1.64, -47.6], [-73.77, 7.4, -11.86], 29],
        ["07-Plan", [-5.9, 106, 22], [-67.62, 0.0, 13.6], 47],
        ["08-Rim", [-55.5, 1.6, 3.61], [-73.56, 2.72, 19.32], 41],
        ["09-West", [-128.85, 1.65, 21.32], [-104.0, 4.6, 21.84], 48],
        ["10-Door", [-60.25, 2.13, -20.9], [-72.32, 2.85, -20.9], 36],
        ["11-Atrium", [-149.53, 1.71, 92.83], [-149.53, 7.88, 116.24], 44],
        ["12-IB", [-138.1, 1.71, 169.87], [-147.7, 5.31, 149.4], 56],
        ["13-Timber", [-155.93, 1.71, 110.89], [-130, 2.72, 112.52], 48],
        ["14-Sign", [-159.2, 1.68, 163.1], [-149.79, 3.3, 148.09], 43],
        ["15-Sport", [329.0, 1.7, 7.9], [338.8, 5.0, -10.9], 52],
        ["16-Centre", [163.0, 1.6, 12.5], [175.0, 5.75, -11.7], 50],
        ["17-Library", [135.1, 1.7, 56.2], [119.5, 4.5, 51.5], 52],
        ["18-Hall", [197.8, 1.67, -140.81], [207.1, 7.06, -152.24], 62],
        ["19-Sunset-gold", [-54.6, 1.65, 28.7], [-68.44, 4.3, 7.36], 46],
        ["20-Night-night", [-51.6, 1.58, -11.4], [-72.4, 4.22, -19.03], 45],
        ["21-Research", [-26.0, 1.68, 184.7], [-15.0, 5.8, 155.0], 45],
        ["22-Corner", [-62, 1.7, 88], [-74, 6.5, 68.6], 50],
        ["23-Pavement", [-58.6, 1.55, -9.6], [-47.7, 2.0, -36.4], 50],
        ["24-Rain-rain", [-56.52, 1.5, 56.71], [-66, 3.7, 29.5], 37],
        ["25-Court", [-53.4, 1.7, 9.5], [-72.52, 5.0, -18.2], 47],
        ["26-Near", [-58, 1.4, -15.4], [-69.92, 2.0, -14.11], 38],
        ["27-Cross", [-74.02, 2.33, 74.5], [-61.0, 1.7, 68.83], 45],
        ["28-Access", [-48.0, 1.63, -31.8], [-67.0, 2.5, -24.0], 47],
        ["29-WestWing", [-128.25, 1.65, 36.2], [-106, 3.88, 15.1], 48],
        ["30-Bridge", [-149.53, 1.68, 76.12], [-149.53, 4.6, 116.2], 40],
        ["31-Axis", [-54.12, 1.55, 48.52], [-68.69, 3.78, 16.55], 48],
        ["32-Steps", [-48.84, 1.16, -19.57], [-71.34, 5.29, -20.94], 47],
        ["33-Return", [-69.79, 1.52, 93.54], [-74.12, 6.4, 71.44], 54],
        ["34-Overhang", [-152.82, 2.04, 159.89], [-146.64, 3.59, 149.39], 49],
        ["35-Residence", [205.53, 1.53, -145.32], [205.52, 2.42, -153.121], 49],
        ["36-Sport", [335.73, 1.66, -1.55], [339.62, 2.816, -9.82], 48],
        ["37-East", [183.42, 1.61, 25.62], [184.88, 9.47, -10.39], 41],
        ["38-WDR", [-16.34, 1.54, 165.41], [-11.72, 3.55, 152.312], 48],
        ["39-Glass", [-61.53, 2.14, -15.82], [-70, 3.21, -17.54], 56],
        ["40-Horizon-gold", [-54.64, 1.41, 59.2], [-70.7, 4.41, 17.22], 39]
    ]
    for row in spots:
        if args.size()>1 and args[1]!="" and not args[1].split(",").has(row[0]):continue
        await shot(row[0],vec(row[1]),vec(row[2]),row[3])
    quit()

func vec(p):
    return Vector3(p[0],p[1],p[2])
