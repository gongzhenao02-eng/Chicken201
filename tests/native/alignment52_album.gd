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
        ["Detail5047", [-155.95, 1.453, -21.726], [-157.65, 1.241, -25.623], 43],
        ["Detail3973", [10.457, 1.44, -91.021], [9.343, 0.546, -98.4], 47],
        ["Detail3969", [-1.36, 1.48, -91.214], [-5.55, 0.685, -93.991], 47],
        ["Detail3867", [228.388, 1.49, -147.416], [230.432, 1.288, -153.4], 48],
        ["Detail3838", [126.904, 1.587, -185.18], [129.558, 8.242, -172.6], 68],
        ["Grass", [14.1, 1.365, -92.27], [7.69, 0.751, -101.4], 35],
        ["Detail4151", [-278.515, 1.683, -59.269], [-286.15, 1.74, -59.246], 55],
        ["Dawn-gold", [11.73, 1.423, -91.17], [6.59, 0.9, -100.5], 40],
        ["Screen1", [-272.6, 2.13, -86.9], [-295.5, 2.23, -66.8], 49],
        ["Basin", [-275.2, 1.69, -76.8], [-282.3, 2.18, -64.1], 52],
        ["Walk", [-274.1, 1.71, -58.9], [-298, 1.9, -58.89], 53],
        ["Screen2", [38.45, 1.95, -89.45], [8, 1.31, -99.9], 49],
        ["Cloud", [17.54, 1.69, -91.6], [8.0, 0.94, -98.8], 48],
        ["P3971", [13.45, 1.67, -95.4], [13.6, 2.94, -85.34], 50],
        ["P3838", [127.42, 1.61, -181.28], [129.65, 3.648, -172.68], 56],
        ["P3867", [226.65, 1.65, -146.5], [230.8, 2.321, -153.84], 52],
        ["P3868", [229.28, 1.62, -146.8], [229.8, 3.76, -153.74], 56],
        ["P4091", [-60.82, 1.69, 127.3], [-63.5, 1.826, 121.04], 55],
        ["P4092", [-60.47, 1.68, 120.37], [-63.71, 1.738, 122.516], 56],
        ["P5047", [-152.35, 1.665, -19.25], [-158.91, 3.772, -27.64], 53],
        ["P5054", [-160.43, 1.65, -56.83], [-153.68, 3.161, -54.661], 56],
        ["Glass", [-154.93, 1.63, -21.89], [-156.98, 2.12, -27.64], 51],
        ["Corner", [23.0, 1.72, -95.7], [8, 2.87, -87.3], 52],
        ["P3970", [18.98, 1.68, -99.11], [19.46, 3.0, -85.37], 47],
        ["P3968", [24.66, 1.6, -93.92], [24.51, 2.52, -85.42], 51],
        ["Stone", [11.96, 1.587, -97.32], [6.34, 0.635, -102.22], 40],
        ["Inlet", [-280.63, 1.63, -62.15], [-281.31, 1.975, -73.08], 48],
        ["Lane", [28, 1.63, -92.28], [4.678, 3.163, -86.9], 49],
        ["P3838a", [129.39, 1.623, -179.65], [129.368, 2.366, -172.62], 50],
        ["P4091a", [-60.521, 1.662, 125.35], [-63.82, 1.938, 121.962], 54],
        ["Landing", [-60.628, 1.684, 124.466], [-63.698, 1.865, 121.996], 57],
        ["Closer", [-60.578, 1.72, 122.081], [-63.852, 1.785, 122.215], 64],
        ["Long", [-60.77, 1.72, 127.667], [-62.38, 1.838, 119.141], 54],
        ["playNorth", [-272.6, 2.713, -86.9], [-276, 1.39, -84], 48],
        ["playField", [38.48, 2.779, -89.49], [34, 1.35, -91], 49],
        ["Dusk-gold", [-274.41, 1.693, -77.78], [-282, 2.87, -62.61], 48],
        ["Lawn-gold", [20.56, 1.718, -91.6], [7.692, 1.82, -98.846], 45],
        ["Steps-night", [15.56, 1.69, -97.08], [13.618, 2.716, -85.8], 49],
        ["Pool-gold", [-120.74, 1.64, 39.528], [-109.65, 3.233, 49.01], 47],
        ["West-gold", [-281.57, 1.65, -8.61], [-270.78, 3.06, -6.25], 50]
    ]
    for row in spots:
        if args.size()>1 and args[1]!="" and not args[1].split(",").has(row[0]):continue
        await shot(row[0],vec(row[1]),vec(row[2]),row[3])
    quit()

func vec(p):
    return Vector3(p[0],p[1],p[2])
